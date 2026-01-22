import { FastifyPluginAsync } from 'fastify';
import { prisma } from '@edl/database/client';
import { mediaPrepareUploadSchema, mediaConfirmSchema } from '@edl/shared/schemas';
import { wizardAuth } from '../plugins/auth.js';
import { NotFoundError, ValidationError } from '../plugins/error-handler.js';
import { getStorageService, generateStoragePath } from '../services/storage.service.js';
import { AuditService } from '../services/audit.service.js';
import { nanoid } from 'nanoid';

export const mediaRoutes: FastifyPluginAsync = async (fastify) => {
    const auditService = new AuditService();
    const storage = getStorageService();

    // POST /api/v1/edl-cases/:id/media:prepare-upload
    fastify.post('/edl-cases/:id/media\\:prepare-upload', {
        preHandler: wizardAuth,
        schema: {
            tags: ['Media'],
            summary: 'Prepare media upload (get signed URL)',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { id } = request.params as { id: string };
        const data = mediaPrepareUploadSchema.parse(request.body);

        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const edlCase = await prisma.edlCase.findUnique({
            where: { id }
        });

        if (!edlCase) {
            throw new NotFoundError('EDL Case', id);
        }

        // Generate storage path
        const storagePath = generateStoragePath(
            edlCase.organizationId,
            id,
            data.category.toLowerCase(),
            data.fileName
        );

        // Get signed upload URL
        const uploadUrl = await storage.getSignedUploadUrl(storagePath, data.mimeType);

        // Create media record (pending upload)
        const media = await prisma.media.create({
            data: {
                edlCaseId: id,
                category: data.category,
                fileName: data.fileName,
                mimeType: data.mimeType,
                fileSize: data.fileSize,
                storagePath,
                sha256Hash: '', // Will be set on confirm
                isUploaded: false,
                isConfirmed: false,
                roomId: data.roomId,
                defectId: data.defectId,
                equipmentId: data.equipmentId,
                description: data.description
            }
        });

        return {
            mediaId: media.id,
            uploadUrl,
            storagePath,
            expiresAt: new Date(Date.now() + 3600 * 1000).toISOString()
        };
    });

    // POST /api/v1/edl-cases/:id/media/:mediaId:confirm
    fastify.post('/edl-cases/:id/media/:mediaId\\:confirm', {
        preHandler: wizardAuth,
        schema: {
            tags: ['Media'],
            summary: 'Confirm media upload',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id', 'mediaId'],
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    mediaId: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { id, mediaId } = request.params as { id: string; mediaId: string };
        const data = mediaConfirmSchema.parse(request.body);

        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const media = await prisma.media.findFirst({
            where: { id: mediaId, edlCaseId: id }
        });

        if (!media) {
            throw new NotFoundError('Media', mediaId);
        }

        if (media.isConfirmed) {
            throw new ValidationError('Media already confirmed');
        }

        // Update media record
        const updated = await prisma.media.update({
            where: { id: mediaId },
            data: {
                sha256Hash: data.sha256Hash,
                width: data.width,
                height: data.height,
                takenAt: data.takenAt ? new Date(data.takenAt) : null,
                exifStripped: data.exifStripped,
                isUploaded: true,
                isConfirmed: true,
                uploadedAt: new Date()
            }
        });

        await auditService.log({
            edlCaseId: id,
            action: 'MEDIA_UPLOADED',
            entityType: 'Media',
            entityId: mediaId,
            correlationId: request.correlationId,
            ipAddress: request.ip,
            additionalData: {
                category: media.category,
                fileName: media.fileName,
                sha256Hash: data.sha256Hash
            }
        });

        return updated;
    });

    // GET /api/v1/edl-cases/:id/media
    fastify.get('/edl-cases/:id/media', {
        preHandler: wizardAuth,
        schema: {
            tags: ['Media'],
            summary: 'List media for EDL case',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { id } = request.params as { id: string };

        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const media = await prisma.media.findMany({
            where: { edlCaseId: id, isConfirmed: true },
            orderBy: { sortOrder: 'asc' }
        });

        // Add download URLs
        const mediaWithUrls = await Promise.all(
            media.map(async (m) => ({
                ...m,
                downloadUrl: await storage.getSignedDownloadUrl(m.storagePath)
            }))
        );

        return mediaWithUrls;
    });

    // DELETE /api/v1/edl-cases/:id/media/:mediaId
    fastify.delete('/edl-cases/:id/media/:mediaId', {
        preHandler: wizardAuth,
        schema: {
            tags: ['Media'],
            summary: 'Delete media',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id', 'mediaId'],
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    mediaId: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request, reply) => {
        const { id, mediaId } = request.params as { id: string; mediaId: string };

        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const edlCase = await prisma.edlCase.findUnique({
            where: { id }
        });

        if (!edlCase || edlCase.status === 'LOCKED' || edlCase.status === 'ARCHIVED') {
            throw new ValidationError('Cannot delete media from locked case');
        }

        const media = await prisma.media.findFirst({
            where: { id: mediaId, edlCaseId: id }
        });

        if (!media) {
            throw new NotFoundError('Media', mediaId);
        }

        // Delete from storage
        try {
            await storage.deleteFile(media.storagePath);
        } catch {
            // Log but don't fail
            request.log.warn({ mediaId, storagePath: media.storagePath }, 'Failed to delete file from storage');
        }

        // Delete record
        await prisma.media.delete({ where: { id: mediaId } });

        reply.status(204);
        return;
    });
};
