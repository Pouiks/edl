import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import crypto from 'crypto';
import { config } from '../config/index.js';
import { UnauthorizedError, ForbiddenError } from './error-handler.js';

declare module 'fastify' {
    interface FastifyRequest {
        organizationId?: string;
        userId?: string;
        wizardToken?: {
            edlCaseId: string;
            organizationId: string;
            exp: number;
        };
    }
}

// HMAC verification for webhooks
export function verifyHmac(payload: string, signature: string, secret: string): boolean {
    const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(payload)
        .digest('hex');

    return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
    );
}

// IP allowlist check
export function checkIpAllowed(ip: string, allowedIps: string[]): boolean {
    // Simple check - could be extended with CIDR support
    const clientIp = ip.replace('::ffff:', ''); // Handle IPv6-mapped IPv4
    return allowedIps.some(allowed => {
        const allowedIp = allowed.replace('::ffff:', '');
        return clientIp === allowedIp || allowed === '*';
    });
}

// Webhook authentication hook
export async function webhookAuth(request: FastifyRequest) {
    const signature = request.headers['x-hmac-signature'] as string;
    const idempotencyKey = request.headers['x-idempotency-key'] as string;

    if (!signature) {
        throw new UnauthorizedError('Missing HMAC signature');
    }

    if (!idempotencyKey) {
        throw new UnauthorizedError('Missing idempotency key');
    }

    // Check IP allowlist
    const clientIp = request.ip;
    if (!checkIpAllowed(clientIp, config.webhookAllowedIps)) {
        throw new ForbiddenError(`IP ${clientIp} not allowed`);
    }

    // Verify HMAC
    const payload = JSON.stringify(request.body);
    if (!verifyHmac(payload, signature, config.webhookHmacSecret)) {
        throw new UnauthorizedError('Invalid HMAC signature');
    }
}

// Wizard JWT authentication hook
export async function wizardAuth(request: FastifyRequest) {
    const authHeader = request.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
        throw new UnauthorizedError('Missing authorization token');
    }

    const token = authHeader.substring(7);

    try {
        const decoded = await request.jwtVerify<{
            edlCaseId: string;
            organizationId: string;
            type: 'wizard';
        }>();

        if (decoded.type !== 'wizard') {
            throw new UnauthorizedError('Invalid token type');
        }

        request.wizardToken = {
            edlCaseId: decoded.edlCaseId,
            organizationId: decoded.organizationId,
            exp: (decoded as any).exp
        };
        request.organizationId = decoded.organizationId;
    } catch {
        throw new UnauthorizedError('Invalid or expired token');
    }
}

// API key authentication (for admin routes)
export async function apiKeyAuth(request: FastifyRequest) {
    const apiKey = request.headers['x-api-key'] as string;

    if (!apiKey) {
        throw new UnauthorizedError('Missing API key');
    }

    // In production, look up the API key in the database
    // For now, we'll validate format and set organization
    // This should be replaced with actual database lookup

    // Placeholder implementation
    request.organizationId = 'default-org';
}

export const authPlugin: FastifyPluginAsync = async (fastify) => {
    // Decorators are already added by other plugins
};
