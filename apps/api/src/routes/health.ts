import { FastifyPluginAsync } from 'fastify';

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
    fastify.get('/health', {
        schema: {
            tags: ['Health'],
            summary: 'Health check',
            response: {
                200: {
                    type: 'object',
                    properties: {
                        status: { type: 'string' },
                        timestamp: { type: 'string' },
                        version: { type: 'string' }
                    }
                }
            }
        }
    }, async () => {
        return {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            version: '1.0.0'
        };
    });

    fastify.get('/health/ready', {
        schema: {
            tags: ['Health'],
            summary: 'Readiness check'
        }
    }, async (request, reply) => {
        try {
            // Check database connection
            const { prisma } = await import('@edl/database/client');
            await prisma.$queryRaw`SELECT 1`;

            return {
                status: 'ready',
                checks: {
                    database: 'ok'
                }
            };
        } catch (error) {
            reply.status(503);
            return {
                status: 'not_ready',
                checks: {
                    database: 'error'
                }
            };
        }
    });
};
