import Dexie, { Table } from 'dexie';

interface EdlCaseLocal {
    id: string;
    data: any;
    updatedAt: number;
}

interface SyncQueueItem {
    id?: number;
    type: 'UPDATE' | 'MEDIA_UPLOAD';
    edlCaseId: string;
    data: any;
    timestamp: number;
    retries: number;
}

interface MediaQueueItem {
    id?: number;
    edlCaseId: string;
    mediaId: string;
    file: Blob;
    metadata: any;
    timestamp: number;
    status: 'pending' | 'uploading' | 'done' | 'error';
}

class EdlDatabase extends Dexie {
    edlCases!: Table<EdlCaseLocal, string>;
    syncQueue!: Table<SyncQueueItem, number>;
    mediaQueue!: Table<MediaQueueItem, number>;

    constructor() {
        super('edl-offline');

        this.version(1).stores({
            edlCases: 'id, updatedAt',
            syncQueue: '++id, edlCaseId, type, timestamp',
            mediaQueue: '++id, edlCaseId, status, timestamp'
        });
    }

    async getEdlCase(id: string): Promise<any | null> {
        const record = await this.edlCases.get(id);
        return record?.data || null;
    }

    async saveEdlCase(data: any): Promise<void> {
        await this.edlCases.put({
            id: data.id,
            data,
            updatedAt: Date.now()
        });
    }

    async queueSync(item: Omit<SyncQueueItem, 'retries'>): Promise<void> {
        await this.syncQueue.add({ ...item, retries: 0 });
    }

    async processSyncQueue(): Promise<void> {
        const items = await this.syncQueue.toArray();

        for (const item of items) {
            try {
                // Process sync item
                await this.processItem(item);
                await this.syncQueue.delete(item.id!);
            } catch (error) {
                // Increment retry count
                await this.syncQueue.update(item.id!, {
                    retries: item.retries + 1
                });
            }
        }
    }

    private async processItem(item: SyncQueueItem): Promise<void> {
        const token = localStorage.getItem('wizardToken');

        if (item.type === 'UPDATE') {
            await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/v1/edl-cases/${item.edlCaseId}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(item.data)
                }
            );
        }
    }

    async queueMediaUpload(item: Omit<MediaQueueItem, 'status'>): Promise<void> {
        await this.mediaQueue.add({ ...item, status: 'pending' });
    }

    async getPendingMedia(): Promise<MediaQueueItem[]> {
        return this.mediaQueue.where('status').equals('pending').toArray();
    }
}

export const db = new EdlDatabase();

// Background sync when online
if (typeof window !== 'undefined') {
    window.addEventListener('online', async () => {
        console.log('Back online, processing sync queue...');
        await db.processSyncQueue();
    });
}
