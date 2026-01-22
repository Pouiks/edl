import { prisma } from '@edl/database/client';
import { config } from '../config/index.js';

export interface DynamicsAdapter {
    notifyCompletion(edlCaseId: string): Promise<void>;
    uploadDocument(edlCaseId: string, documentId: string): Promise<string>;
}

export class MockDynamicsAdapter implements DynamicsAdapter {
    async notifyCompletion(edlCaseId: string): Promise<void> {
        console.log(`[MockDynamics] Notifying completion for case ${edlCaseId}`);

        const edlCase = await prisma.edlCase.findUnique({
            where: { id: edlCaseId },
            include: { documents: { take: 1, orderBy: { createdAt: 'desc' } } }
        });

        if (!edlCase) return;

        // Simulate callback
        const payload = {
            edlCaseId,
            caseNumber: edlCase.caseNumber,
            type: edlCase.type,
            status: edlCase.status,
            crmReference: edlCase.crmReference,
            completedAt: edlCase.finalizedAt?.toISOString()
        };

        console.log('[MockDynamics] Callback payload:', JSON.stringify(payload, null, 2));

        await prisma.edlCase.update({
            where: { id: edlCaseId },
            data: {
                crmCallbackSent: true,
                crmCallbackSentAt: new Date()
            }
        });
    }

    async uploadDocument(edlCaseId: string, documentId: string): Promise<string> {
        console.log(`[MockDynamics] Uploading document ${documentId} for case ${edlCaseId}`);
        return `mock-crm-doc-${documentId}`;
    }
}

export class DynamicsAdapter {
    private adapter: MockDynamicsAdapter;

    constructor() {
        // In production, would switch based on config.dynamics.enabled
        this.adapter = new MockDynamicsAdapter();
    }

    async notifyCompletion(edlCaseId: string) {
        return this.adapter.notifyCompletion(edlCaseId);
    }

    async uploadDocument(edlCaseId: string, documentId: string) {
        return this.adapter.uploadDocument(edlCaseId, documentId);
    }
}
