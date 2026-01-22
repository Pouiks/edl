import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';

declare module 'fastify' {
    interface FastifyRequest {
        correlationId: string;
    }
}

const correlationIdPluginImpl: FastifyPluginAsync = async (fastify) => {
    fastify.addHook('onRequest', async (request) => {
        const correlationId =
            (request.headers['x-correlation-id'] as string) ||
            (request.headers['x-request-id'] as string) ||
            request.id;

        request.correlationId = correlationId;
    });

    fastify.addHook('onSend', async (request, reply) => {
        reply.header('X-Correlation-ID', request.correlationId);
    });
};

export const correlationIdPlugin = fp(correlationIdPluginImpl, {
    name: 'correlation-id'
});
