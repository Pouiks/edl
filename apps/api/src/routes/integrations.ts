import { FastifyPluginAsync } from 'fastify';
import { prisma } from '@edl/database/client';
import { webhookAuth } from '../plugins/auth.js';
import { NotFoundError } from '../plugins/error-handler.js';
import { getStorageService } from '../services/storage.service.js';
import { AuditService } from '../services/audit.service.js';

export const integrationsRoutes: FastifyPluginAsync = async (fastify) => {
    const auditService = new AuditService();
    const storage = getStorageService();

    // POST /api/v1/integrations/dynamics/callback - CRM callback (PUSH mode)
    fastify.post('/dynamics/callback', {
        preHandler: webhookAuth,
        schema: {
            tags: ['Integrations'],
            summary: 'Dynamics 365 callback endpoint (PUSH mode)',
            security: [{ hmacAuth: [] }]
        }
    }, async (request) => {
        const { edlCaseId, action } = request.body as { edlCaseId: string; action: string };

        const edlCase = await prisma.edlCase.findUnique({
            where: { id: edlCaseId }
        });

        if (!edlCase) {
            throw new NotFoundError('EDL Case', edlCaseId);
        }

        // Log the callback
        await auditService.log({
            edlCaseId,
            action: 'CRM_CALLBACK',
            correlationId: request.correlationId,
            ipAddress: request.ip,
            additionalData: { action, body: request.body }
        });

        return { received: true, edlCaseId, action };
    });

    // GET /api/v1/integrations/dynamics/pull/:edlCaseId/package - PULL mode
    fastify.get('/dynamics/pull/:edlCaseId/package', {
        preHandler: webhookAuth,
        schema: {
            tags: ['Integrations'],
            summary: 'Get EDL package for Dynamics (PULL mode)',
            security: [{ hmacAuth: [] }],
            params: {
                type: 'object',
                required: ['edlCaseId'],
                properties: {
                    edlCaseId: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { edlCaseId } = request.params as { edlCaseId: string };

        const edlCase = await prisma.edlCase.findUnique({
            where: { id: edlCaseId },
            include: {
                documents: { where: { type: 'EDL_REPORT' }, orderBy: { createdAt: 'desc' }, take: 1 },
                media: { where: { isConfirmed: true } }
            }
        });

        if (!edlCase) {
            throw new NotFoundError('EDL Case', edlCaseId);
        }

        // Generate download URLs for documents and media
        const documents = await Promise.all(
            edlCase.documents.map(async (doc) => ({
                id: doc.id,
                type: doc.type,
                fileName: doc.fileName,
                downloadUrl: await storage.getSignedDownloadUrl(doc.storagePath),
                sha256Hash: doc.sha256Hash,
                generatedAt: doc.generatedAt.toISOString()
            }))
        );

        const media = await Promise.all(
            edlCase.media.map(async (m) => ({
                id: m.id,
                category: m.category,
                fileName: m.fileName,
                downloadUrl: await storage.getSignedDownloadUrl(m.storagePath),
                sha256Hash: m.sha256Hash,
                uploadedAt: m.uploadedAt?.toISOString()
            }))
        );

        await auditService.log({
            edlCaseId,
            action: 'ACCESSED',
            correlationId: request.correlationId,
            ipAddress: request.ip,
            additionalData: { accessType: 'dynamics-pull' }
        });

        return {
            edlCase: {
                id: edlCase.id,
                caseNumber: edlCase.caseNumber,
                type: edlCase.type,
                status: edlCase.status,
                completedDate: edlCase.completedDate?.toISOString(),
                crmReference: edlCase.crmReference
            },
            documents,
            media
        };
    });
};
