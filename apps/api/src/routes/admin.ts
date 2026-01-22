import { FastifyPluginAsync } from 'fastify';
import { prisma } from '@edl/database/client';
import { apiKeyAuth } from '../plugins/auth.js';

export const adminRoutes: FastifyPluginAsync = async (fastify) => {

    // GET /api/v1/admin/organizations
    fastify.get('/organizations', {
        preHandler: apiKeyAuth,
        schema: {
            tags: ['Admin'],
            summary: 'List organizations',
            security: [{ apiKey: [] }]
        }
    }, async () => {
        return prisma.organization.findMany({
            where: { isActive: true },
            select: {
                id: true,
                name: true,
                code: true,
                createdAt: true,
                photoRetentionDays: true,
                pdfRetentionDays: true
            }
        });
    });

    // GET /api/v1/admin/templates
    fastify.get('/templates', {
        preHandler: apiKeyAuth,
        schema: {
            tags: ['Admin'],
            summary: 'List templates',
            security: [{ apiKey: [] }]
        }
    }, async (request) => {
        return prisma.template.findMany({
            where: {
                organizationId: request.organizationId!,
                isActive: true,
                deletedAt: null
            },
            select: {
                id: true,
                name: true,
                version: true,
                isDefault: true,
                propertyType: true,
                createdAt: true
            }
        });
    });

    // GET /api/v1/admin/stats
    fastify.get('/stats', {
        preHandler: apiKeyAuth,
        schema: {
            tags: ['Admin'],
            summary: 'Get statistics',
            security: [{ apiKey: [] }]
        }
    }, async (request) => {
        const orgId = request.organizationId!;

        const [totalCases, byStatus, last30Days] = await Promise.all([
            prisma.edlCase.count({ where: { organizationId: orgId } }),
            prisma.edlCase.groupBy({
                by: ['status'],
                where: { organizationId: orgId },
                _count: true
            }),
            prisma.edlCase.count({
                where: {
                    organizationId: orgId,
                    createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
                }
            })
        ]);

        return {
            totalCases,
            byStatus: Object.fromEntries(byStatus.map(s => [s.status, s._count])),
            last30Days
        };
    });

    // POST /api/v1/admin/retention/run
    fastify.post('/retention/run', {
        preHandler: apiKeyAuth,
        schema: {
            tags: ['Admin'],
            summary: 'Trigger retention cleanup',
            security: [{ apiKey: [] }]
        }
    }, async (request) => {
        const { cleanupQueue } = await import('../jobs/queues.js');

        await cleanupQueue.add('run-retention', {
            correlationId: request.correlationId,
            organizationId: request.organizationId
        });

        return { message: 'Retention cleanup job queued' };
    });
};
