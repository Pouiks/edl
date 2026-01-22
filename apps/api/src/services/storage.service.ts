import { Client } from 'minio';
import { config } from '../config/index.js';
import { nanoid } from 'nanoid';

export interface SignedUrlResult {
    uploadUrl: string;
    downloadUrl: string;
    storagePath: string;
}

export interface StorageService {
    getSignedUploadUrl(path: string, contentType: string): Promise<string>;
    getSignedDownloadUrl(path: string): Promise<string>;
    deleteFile(path: string): Promise<void>;
}

class MinioStorageService implements StorageService {
    private client: Client;
    private bucket: string;

    constructor() {
        const endpoint = new URL(config.storage.endpoint);
        this.client = new Client({
            endPoint: endpoint.hostname,
            port: parseInt(endpoint.port) || 9000,
            useSSL: endpoint.protocol === 'https:',
            accessKey: config.storage.accessKey,
            secretKey: config.storage.secretKey
        });
        this.bucket = config.storage.bucket;
    }

    async getSignedUploadUrl(path: string, contentType: string): Promise<string> {
        return this.client.presignedPutObject(
            this.bucket,
            path,
            config.storage.signedUrlExpires
        );
    }

    async getSignedDownloadUrl(path: string): Promise<string> {
        return this.client.presignedGetObject(
            this.bucket,
            path,
            config.storage.signedUrlExpires
        );
    }

    async deleteFile(path: string): Promise<void> {
        await this.client.removeObject(this.bucket, path);
    }
}

// Factory function to get storage service
let storageInstance: StorageService | null = null;

export function getStorageService(): StorageService {
    if (!storageInstance) {
        if (config.storage.provider === 'minio') {
            storageInstance = new MinioStorageService();
        } else {
            // Azure Blob implementation would go here
            storageInstance = new MinioStorageService();
        }
    }
    return storageInstance;
}

export function generateStoragePath(
    organizationId: string,
    edlCaseId: string,
    category: string,
    fileName: string
): string {
    const ext = fileName.split('.').pop() || 'bin';
    const uniqueId = nanoid(12);
    return `${organizationId}/${edlCaseId}/${category}/${uniqueId}.${ext}`;
}
