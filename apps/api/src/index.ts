import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

import { config } from './config/index.js';
import { prisma } from '@edl/database/client';
import { correlationIdPlugin } from './plugins/correlation-id.js';
import { errorHandlerPlugin } from './plugins/error-handler.js';
import { edlCasesRoutes } from './routes/edl-cases.js';
import { mediaRoutes } from './routes/media.js';
import { integrationsRoutes } from './routes/integrations.js';
import { adminRoutes } from './routes/admin.js';
import { healthRoutes } from './routes/health.js';

const app = Fastify({
    logger: {
        level: config.logLevel,
        transport: config.nodeEnv === 'development'
            ? { target: 'pino-pretty', options: { colorize: true } }
            : undefined
    },
    genReqId: () => crypto.randomUUID()
});

// Register plugins
await app.register(cors, {
    origin: config.corsOrigins,
    credentials: true
});

await app.register(helmet);

await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute'
});

await app.register(jwt, {
    secret: config.jwtSecret
});

await app.register(correlationIdPlugin);
await app.register(errorHandlerPlugin);

// OpenAPI/Swagger
await app.register(swagger, {
    openapi: {
        openapi: '3.0.3',
        info: {
            title: 'EDL API',
            description: 'État des Lieux (Property Inspection) API',
            version: '1.0.0'
        },
        servers: [
            { url: config.apiBaseUrl, description: 'API Server' }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                },
                hmacAuth: {
                    type: 'apiKey',
                    in: 'header',
                    name: 'X-HMAC-Signature'
                }
            }
        }
    }
});

await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
        docExpansion: 'list',
        deepLinking: true
    }
});

// Register routes
await app.register(healthRoutes, { prefix: '/api/v1' });
await app.register(edlCasesRoutes, { prefix: '/api/v1/edl-cases' });
await app.register(mediaRoutes, { prefix: '/api/v1' });
await app.register(integrationsRoutes, { prefix: '/api/v1/integrations' });
await app.register(adminRoutes, { prefix: '/api/v1/admin' });

// Graceful shutdown
const signals = ['SIGINT', 'SIGTERM'];
signals.forEach(signal => {
    process.on(signal, async () => {
        app.log.info(`Received ${signal}, shutting down gracefully`);
        await app.close();
        await prisma.$disconnect();
        process.exit(0);
    });
});

// Start server
try {
    await app.listen({ port: config.apiPort, host: '0.0.0.0' });
    app.log.info(`Server running at http://localhost:${config.apiPort}`);
    app.log.info(`API docs at http://localhost:${config.apiPort}/docs`);
} catch (err) {
    app.log.error(err);
    process.exit(1);
}

export { app };
