import { prisma } from '@edl/database/client';
import type { AuditAction } from '@edl/database';

interface AuditLogParams {
    edlCaseId: string;
    action: AuditAction;
    entityType?: string;
    entityId?: string;
    fieldName?: string;
    oldValue?: string;
    newValue?: string;
    diff?: Record<string, unknown>;
    userId?: string;
    userName?: string;
    ipAddress?: string;
    userAgent?: string;
    correlationId?: string;
    additionalData?: Record<string, unknown>;
}

export class AuditService {
    async log(params: AuditLogParams) {
        return prisma.auditLog.create({
            data: {
                edlCaseId: params.edlCaseId,
                action: params.action,
                entityType: params.entityType,
                entityId: params.entityId,
                fieldName: params.fieldName,
                oldValue: params.oldValue,
                newValue: params.newValue,
                diff: params.diff,
                userId: params.userId,
                userName: params.userName,
                ipAddress: params.ipAddress,
                userAgent: params.userAgent,
                correlationId: params.correlationId,
                additionalData: params.additionalData
            }
        });
    }

    async getLogsForCase(edlCaseId: string, limit = 100) {
        return prisma.auditLog.findMany({
            where: { edlCaseId },
            orderBy: { createdAt: 'desc' },
            take: limit
        });
    }
}
