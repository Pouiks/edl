import { z } from 'zod';
import {
    EDL_TYPES,
    EDL_STATUSES,
    PARTY_ROLES,
    PARTY_PRESENCE,
    CIVILITIES,
    PROPERTY_TYPES,
    HEATING_TYPES,
    HOT_WATER_TYPES,
    METER_TYPES,
    ACCESS_DEVICE_TYPES,
    ROOM_TYPES,
    ELEMENT_TYPES,
    CONDITION_RATINGS,
    DEFECT_TYPES,
    DEFECT_SEVERITIES,
    DEFECT_RESPONSIBILITIES,
    DEFECT_CATEGORIES,
    SIGNATURE_TYPES,
    MEDIA_CATEGORIES
} from '../constants/index.js';

// =============================================================================
// Base Schemas
// =============================================================================

export const addressSchema = z.object({
    line1: z.string().min(1),
    line2: z.string().optional(),
    line3: z.string().optional(),
    postalCode: z.string().min(1),
    city: z.string().min(1),
    country: z.string().default('France'),
    latitude: z.number().optional(),
    longitude: z.number().optional()
});

export const crmReferenceSchema = z.object({
    correlationId: z.string().optional(),
    contactId: z.string().optional(),
    productId: z.string().optional(),
    residenceId: z.string().optional(),
    residenceName: z.string().optional(),
    contractId: z.string().optional(),
    opportunityId: z.string().optional(),
    externalId: z.string().optional()
});

export const signatureProofSchema = z.object({
    timestamp: z.string().datetime(),
    ipAddress: z.string(),
    userAgent: z.string(),
    consentTextVersion: z.string(),
    consentText: z.string(),
    geolocationLat: z.string().optional(),
    geolocationLon: z.string().optional(),
    signatureHash: z.string()
});

// =============================================================================
// Party Schemas
// =============================================================================

export const partyCreateSchema = z.object({
    role: z.enum(PARTY_ROLES),
    sortOrder: z.number().int().default(0),
    civility: z.enum(CIVILITIES).optional(),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    companyName: z.string().optional(),
    birthDate: z.string().datetime().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    address: addressSchema.optional(),
    presence: z.enum(PARTY_PRESENCE).default('PRESENT'),
    proxyName: z.string().optional(),
    proxyDocument: z.string().optional(),
    crmContactId: z.string().optional()
});

export const partyUpdateSchema = partyCreateSchema.partial();

// =============================================================================
// Property Schemas
// =============================================================================

export const propertyCreateSchema = z.object({
    address: addressSchema,
    type: z.enum(PROPERTY_TYPES),
    surfaceArea: z.number().positive().optional(),
    floor: z.number().int().optional(),
    lotNumber: z.string().optional(),
    buildingName: z.string().optional(),
    stairNumber: z.string().optional(),
    numberOfRooms: z.number().int().positive().optional(),
    orientation: z.string().optional(),
    heatingType: z.enum(HEATING_TYPES).optional(),
    hotWaterType: z.enum(HOT_WATER_TYPES).optional(),
    ventilationType: z.string().optional(),
    hasInternet: z.boolean().optional(),
    internetProvider: z.string().optional(),
    hasFiber: z.boolean().optional(),
    individualWaterMeter: z.boolean().default(true),
    individualElectricityMeter: z.boolean().default(true),
    individualGasMeter: z.boolean().default(false),
    hasCellar: z.boolean().default(false),
    cellarNumber: z.string().optional(),
    hasParking: z.boolean().default(false),
    parkingNumber: z.string().optional(),
    hasGarage: z.boolean().default(false),
    garageNumber: z.string().optional(),
    hasBalcony: z.boolean().default(false),
    balconyArea: z.number().positive().optional(),
    hasTerrace: z.boolean().default(false),
    terraceArea: z.number().positive().optional(),
    hasGarden: z.boolean().default(false),
    gardenArea: z.number().positive().optional(),
    hasBikeRoom: z.boolean().default(false),
    generalCondition: z.enum(CONDITION_RATINGS).optional(),
    crmProductId: z.string().optional(),
    crmResidenceId: z.string().optional()
});

// =============================================================================
// Meter Schemas
// =============================================================================

export const meterSchema = z.object({
    type: z.enum(METER_TYPES),
    meterNumber: z.string().optional(),
    indexValue: z.number().nonnegative(),
    unit: z.string().default('kWh'),
    readingDate: z.string().datetime().optional(),
    comment: z.string().optional(),
    photoMediaId: z.string().uuid().optional(),
    sortOrder: z.number().int().default(0)
});

// =============================================================================
// Keys & Access Schemas
// =============================================================================

export const keyAccessSchema = z.object({
    type: z.enum(ACCESS_DEVICE_TYPES),
    description: z.string().min(1),
    quantity: z.number().int().positive().default(1),
    condition: z.enum(CONDITION_RATINGS).default('GOOD'),
    comment: z.string().optional(),
    photoMediaId: z.string().uuid().optional(),
    sortOrder: z.number().int().default(0)
});

// =============================================================================
// Room Schemas
// =============================================================================

export const roomElementSchema = z.object({
    type: z.enum(ELEMENT_TYPES),
    material: z.string().optional(),
    color: z.string().optional(),
    condition: z.enum(CONDITION_RATINGS).default('GOOD'),
    description: z.string().optional(),
    sortOrder: z.number().int().default(0)
});

export const equipmentSchema = z.object({
    name: z.string().min(1),
    category: z.string().optional(),
    brand: z.string().optional(),
    model: z.string().optional(),
    serialNumber: z.string().optional(),
    condition: z.enum(CONDITION_RATINGS).default('GOOD'),
    isWorking: z.boolean().default(true),
    comment: z.string().optional(),
    tags: z.array(z.string()).default([]),
    sortOrder: z.number().int().default(0)
});

export const roomCreateSchema = z.object({
    type: z.enum(ROOM_TYPES),
    name: z.string().min(1),
    sortOrder: z.number().int().default(0),
    overallCondition: z.enum(CONDITION_RATINGS).optional(),
    cleanlinessRating: z.enum(CONDITION_RATINGS).optional(),
    generalNotes: z.string().optional(),
    elements: z.array(roomElementSchema).default([]),
    equipment: z.array(equipmentSchema).default([])
});

// =============================================================================
// Defect Schemas
// =============================================================================

export const defectCreateSchema = z.object({
    roomId: z.string().uuid().optional(),
    roomElementId: z.string().uuid().optional(),
    equipmentId: z.string().uuid().optional(),
    type: z.enum(DEFECT_TYPES),
    severity: z.enum(DEFECT_SEVERITIES),
    category: z.enum(DEFECT_CATEGORIES).default('AESTHETIC'),
    description: z.string().min(1),
    preciseLocation: z.string().optional(),
    responsibility: z.enum(DEFECT_RESPONSIBILITIES).default('UNDETERMINED'),
    responsibilityComment: z.string().optional(),
    estimatedCost: z.number().positive().optional(),
    currency: z.string().default('EUR'),
    tags: z.array(z.string()).default([]),
    existedAtEntry: z.boolean().default(false),
    entryDefectId: z.string().uuid().optional(),
    comparisonNotes: z.string().optional(),
    sortOrder: z.number().int().default(0)
});

// =============================================================================
// Media Schemas
// =============================================================================

export const mediaPrepareUploadSchema = z.object({
    fileName: z.string().min(1),
    mimeType: z.string().min(1),
    fileSize: z.number().int().positive(),
    category: z.enum(MEDIA_CATEGORIES),
    roomId: z.string().uuid().optional(),
    defectId: z.string().uuid().optional(),
    equipmentId: z.string().uuid().optional(),
    description: z.string().optional()
});

export const mediaConfirmSchema = z.object({
    sha256Hash: z.string().min(1),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    takenAt: z.string().datetime().optional(),
    exifStripped: z.boolean().default(false)
});

// =============================================================================
// Signature Schemas
// =============================================================================

export const signatureCreateSchema = z.object({
    partyId: z.string().uuid(),
    type: z.enum(SIGNATURE_TYPES),
    signatureData: z.string().optional(), // Base64 PNG for canvas
    proof: signatureProofSchema,
    comment: z.string().optional()
});

// =============================================================================
// EDL Case Schemas
// =============================================================================

export const edlCaseCreateSchema = z.object({
    type: z.enum(EDL_TYPES),
    scheduledDate: z.string().datetime().optional(),
    crmReference: crmReferenceSchema.optional(),
    idempotencyKey: z.string().optional(),
    entryEdlCaseId: z.string().uuid().optional(),
    templateId: z.string().uuid().optional(),
    property: propertyCreateSchema,
    parties: z.array(partyCreateSchema).min(1)
});

export const edlCaseUpdateSchema = z.object({
    scheduledDate: z.string().datetime().optional(),
    generalNotes: z.string().optional(),
    globalReserves: z.string().optional(),
    reservesDeadline: z.string().datetime().optional(),
    cleaningDone: z.boolean().optional(),
    cleaningNotes: z.string().optional(),
    cleaningRating: z.enum(CONDITION_RATINGS).optional(),
    meters: z.array(meterSchema).optional(),
    keysAccess: z.array(keyAccessSchema).optional(),
    rooms: z.array(roomCreateSchema).optional()
});

export const edlCaseFinalizeSchema = z.object({
    generatePdf: z.boolean().default(true),
    sendEmails: z.boolean().default(true),
    callbackCrm: z.boolean().default(true)
});

// =============================================================================
// Webhook Schemas
// =============================================================================

export const webhookCreateEdlSchema = z.object({
    type: z.enum(EDL_TYPES),
    scheduledDate: z.string().datetime().optional(),
    crmReference: crmReferenceSchema,
    property: propertyCreateSchema,
    parties: z.array(partyCreateSchema).min(1),
    templateId: z.string().uuid().optional(),
    entryEdlCaseId: z.string().uuid().optional()
});

// =============================================================================
// Response Schemas
// =============================================================================

export const edlCaseResponseSchema = z.object({
    id: z.string().uuid(),
    caseNumber: z.string(),
    type: z.enum(EDL_TYPES),
    status: z.enum(EDL_STATUSES),
    wizardUrl: z.string().url(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime()
});

export const errorResponseSchema = z.object({
    type: z.string().url(),
    title: z.string(),
    status: z.number().int(),
    detail: z.string().optional(),
    instance: z.string().optional(),
    correlationId: z.string().optional(),
    errors: z.record(z.array(z.string())).optional()
});

// =============================================================================
// Type exports
// =============================================================================

export type Address = z.infer<typeof addressSchema>;
export type CrmReference = z.infer<typeof crmReferenceSchema>;
export type SignatureProof = z.infer<typeof signatureProofSchema>;
export type PartyCreate = z.infer<typeof partyCreateSchema>;
export type PropertyCreate = z.infer<typeof propertyCreateSchema>;
export type MeterData = z.infer<typeof meterSchema>;
export type KeyAccessData = z.infer<typeof keyAccessSchema>;
export type RoomElementData = z.infer<typeof roomElementSchema>;
export type EquipmentData = z.infer<typeof equipmentSchema>;
export type RoomCreate = z.infer<typeof roomCreateSchema>;
export type DefectCreate = z.infer<typeof defectCreateSchema>;
export type MediaPrepareUpload = z.infer<typeof mediaPrepareUploadSchema>;
export type MediaConfirm = z.infer<typeof mediaConfirmSchema>;
export type SignatureCreate = z.infer<typeof signatureCreateSchema>;
export type EdlCaseCreate = z.infer<typeof edlCaseCreateSchema>;
export type EdlCaseUpdate = z.infer<typeof edlCaseUpdateSchema>;
export type EdlCaseFinalize = z.infer<typeof edlCaseFinalizeSchema>;
export type WebhookCreateEdl = z.infer<typeof webhookCreateEdlSchema>;
export type EdlCaseResponse = z.infer<typeof edlCaseResponseSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
