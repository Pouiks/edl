import { FastifyPluginAsync, FastifyError } from 'fastify';
import fp from 'fastify-plugin';
import { ZodError } from 'zod';

interface ProblemDetails {
    type: string;
    title: string;
    status: number;
    detail?: string;
    instance?: string;
    correlationId?: string;
    errors?: Record<string, string[]>;
}

export class AppError extends Error {
    constructor(
        public statusCode: number,
        public code: string,
        message: string,
        public details?: Record<string, unknown>
    ) {
        super(message);
        this.name = 'AppError';
    }
}

export class NotFoundError extends AppError {
    constructor(resource: string, id?: string) {
        super(404, 'NOT_FOUND', id ? `${resource} with ID ${id} not found` : `${resource} not found`);
    }
}

export class ValidationError extends AppError {
    constructor(message: string, errors?: Record<string, string[]>) {
        super(400, 'VALIDATION_ERROR', message, { errors });
    }
}

export class ConflictError extends AppError {
    constructor(message: string) {
        super(409, 'CONFLICT', message);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized') {
        super(401, 'UNAUTHORIZED', message);
    }
}

export class ForbiddenError extends AppError {
    constructor(message = 'Forbidden') {
        super(403, 'FORBIDDEN', message);
    }
}

const errorHandlerPluginImpl: FastifyPluginAsync = async (fastify) => {
    fastify.setErrorHandler((error: FastifyError | AppError | ZodError, request, reply) => {
        const correlationId = request.correlationId || request.id;

        let problemDetails: ProblemDetails;

        if (error instanceof ZodError) {
            const errors: Record<string, string[]> = {};
            error.errors.forEach(err => {
                const path = err.path.join('.');
                if (!errors[path]) errors[path] = [];
                errors[path].push(err.message);
            });

            problemDetails = {
                type: 'https://edl-app.local/errors/validation',
                title: 'Validation Error',
                status: 400,
                detail: 'One or more validation errors occurred',
                instance: request.url,
                correlationId,
                errors
            };
        } else if (error instanceof AppError) {
            problemDetails = {
                type: `https://edl-app.local/errors/${error.code.toLowerCase()}`,
                title: error.code.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
                status: error.statusCode,
                detail: error.message,
                instance: request.url,
                correlationId,
                errors: error.details?.errors as Record<string, string[]> | undefined
            };
        } else {
            const statusCode = (error as FastifyError).statusCode || 500;

            problemDetails = {
                type: 'https://edl-app.local/errors/internal',
                title: statusCode >= 500 ? 'Internal Server Error' : 'Error',
                status: statusCode,
                detail: statusCode >= 500 ? 'An unexpected error occurred' : error.message,
                instance: request.url,
                correlationId
            };

            if (statusCode >= 500) {
                request.log.error({ err: error, correlationId }, 'Unhandled error');
            }
        }

        reply
            .status(problemDetails.status)
            .header('Content-Type', 'application/problem+json')
            .send(problemDetails);
    });
};

export const errorHandlerPlugin = fp(errorHandlerPluginImpl, {
    name: 'error-handler'
});
