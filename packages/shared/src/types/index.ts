// Re-export all types from constants and schemas
export * from '../constants/index.js';
export type {
    Address,
    CrmReference,
    SignatureProof,
    PartyCreate,
    PropertyCreate,
    MeterData,
    KeyAccessData,
    RoomElementData,
    EquipmentData,
    RoomCreate,
    DefectCreate,
    MediaPrepareUpload,
    MediaConfirm,
    SignatureCreate,
    EdlCaseCreate,
    EdlCaseUpdate,
    EdlCaseFinalize,
    WebhookCreateEdl,
    EdlCaseResponse,
    ErrorResponse
} from '../schemas/index.js';

// Additional utility types

export interface PaginationParams {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export interface ApiContext {
    correlationId: string;
    organizationId: string;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
}

export interface JobPayload<T = unknown> {
    correlationId: string;
    edlCaseId: string;
    data: T;
    createdAt: string;
}

export interface SignedUrlResponse {
    uploadUrl: string;
    mediaId: string;
    expiresAt: string;
}

export interface DynamicsCallbackPayload {
    edlCaseId: string;
    caseNumber: string;
    type: string;
    status: string;
    wizardUrl: string;
    documentUrl?: string;
    crmReference: Record<string, string | undefined>;
    completedAt?: string;
}

export interface DynamicsPullPackage {
    edlCase: {
        id: string;
        caseNumber: string;
        type: string;
        status: string;
        completedDate?: string;
        crmReference: Record<string, string | undefined>;
    };
    documents: Array<{
        id: string;
        type: string;
        fileName: string;
        downloadUrl: string;
        sha256Hash: string;
    }>;
    media: Array<{
        id: string;
        category: string;
        fileName: string;
        downloadUrl: string;
        sha256Hash: string;
    }>;
}
