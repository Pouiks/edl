// =============================================================================
// EDL Constants - Enums and Static Values
// =============================================================================

export const EDL_TYPES = ['ENTRY', 'EXIT'] as const;
export type EdlType = typeof EDL_TYPES[number];

export const EDL_STATUSES = [
    'DRAFT',
    'IN_PROGRESS',
    'READY_TO_SIGN',
    'SIGNED_PARTIAL',
    'SIGNED_COMPLETE',
    'LOCKED',
    'ARCHIVED',
    'CANCELLED'
] as const;
export type EdlStatus = typeof EDL_STATUSES[number];

export const PARTY_ROLES = [
    'TENANT',
    'CO_TENANT',
    'GUARANTOR',
    'OWNER',
    'MANAGER',
    'WITNESS'
] as const;
export type PartyRole = typeof PARTY_ROLES[number];

export const PARTY_PRESENCE = ['PRESENT', 'ABSENT', 'REPRESENTED'] as const;
export type PartyPresence = typeof PARTY_PRESENCE[number];

export const CIVILITIES = ['MR', 'MS', 'MRS', 'OTHER'] as const;
export type Civility = typeof CIVILITIES[number];

export const PROPERTY_TYPES = [
    'STUDIO',
    'T1',
    'T2',
    'T3',
    'T4',
    'T5_PLUS',
    'HOUSE',
    'DUPLEX',
    'OTHER'
] as const;
export type PropertyType = typeof PROPERTY_TYPES[number];

export const HEATING_TYPES = [
    'INDIVIDUAL_ELECTRIC',
    'INDIVIDUAL_GAS',
    'COLLECTIVE',
    'HEAT_PUMP',
    'FUEL_OIL',
    'OTHER'
] as const;
export type HeatingType = typeof HEATING_TYPES[number];

export const HOT_WATER_TYPES = [
    'INDIVIDUAL_ELECTRIC',
    'INDIVIDUAL_GAS',
    'COLLECTIVE',
    'OTHER'
] as const;
export type HotWaterType = typeof HOT_WATER_TYPES[number];

export const METER_TYPES = [
    'COLD_WATER',
    'HOT_WATER',
    'ELECTRICITY',
    'GAS',
    'COLLECTIVE_HEATING',
    'OTHER'
] as const;
export type MeterType = typeof METER_TYPES[number];

export const ACCESS_DEVICE_TYPES = [
    'DOOR_KEY',
    'MAILBOX_KEY',
    'CELLAR_KEY',
    'BADGE',
    'REMOTE',
    'INTERCOM',
    'PARKING_GATE',
    'OTHER'
] as const;
export type AccessDeviceType = typeof ACCESS_DEVICE_TYPES[number];

export const ROOM_TYPES = [
    'ENTRANCE',
    'LIVING_ROOM',
    'KITCHEN',
    'BEDROOM',
    'BATHROOM',
    'TOILET',
    'CORRIDOR',
    'CELLAR',
    'PARKING',
    'GARAGE',
    'BALCONY',
    'TERRACE',
    'GARDEN',
    'BIKE_ROOM',
    'LAUNDRY',
    'STORAGE',
    'DRESSING',
    'OTHER'
] as const;
export type RoomType = typeof ROOM_TYPES[number];

export const ELEMENT_TYPES = [
    'FLOOR',
    'WALLS',
    'CEILING',
    'WINDOWS',
    'DOORS',
    'SHUTTERS',
    'BLINDS',
    'ELECTRICITY',
    'HEATING',
    'VENTILATION',
    'PLUMBING',
    'FURNITURE',
    'APPLIANCES',
    'CLEANLINESS',
    'OTHER'
] as const;
export type ElementType = typeof ELEMENT_TYPES[number];

export const CONDITION_RATINGS = [
    'VERY_GOOD',
    'GOOD',
    'FAIR',
    'POOR',
    'VERY_POOR',
    'NOT_APPLICABLE'
] as const;
export type ConditionRating = typeof CONDITION_RATINGS[number];

export const DEFECT_TYPES = [
    'STAIN',
    'CRACK',
    'HOLE',
    'BREAKAGE',
    'HUMIDITY',
    'MOLD',
    'SCRATCH',
    'WEAR',
    'BURN',
    'DISCOLORATION',
    'MISSING',
    'MALFUNCTION',
    'OTHER'
] as const;
export type DefectType = typeof DEFECT_TYPES[number];

export const DEFECT_SEVERITIES = ['MINOR', 'MODERATE', 'MAJOR'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITIES[number];

export const DEFECT_RESPONSIBILITIES = [
    'NORMAL_WEAR',
    'TENANT',
    'OWNER',
    'UNDETERMINED',
    'PRE_EXISTING'
] as const;
export type DefectResponsibility = typeof DEFECT_RESPONSIBILITIES[number];

export const DEFECT_CATEGORIES = ['AESTHETIC', 'FUNCTIONAL', 'SECURITY'] as const;
export type DefectCategory = typeof DEFECT_CATEGORIES[number];

export const SIGNATURE_TYPES = ['CANVAS', 'E_SIGNATURE', 'PAPER'] as const;
export type SignatureType = typeof SIGNATURE_TYPES[number];

export const DOCUMENT_TYPES = [
    'EDL_REPORT',
    'PHOTO_ANNEX',
    'COMPARISON_REPORT',
    'SIGNED_DOCUMENT'
] as const;
export type DocumentType = typeof DOCUMENT_TYPES[number];

export const MEDIA_CATEGORIES = [
    'ROOM_PHOTO',
    'DEFECT_PHOTO',
    'METER_PHOTO',
    'KEY_PHOTO',
    'GENERAL_PHOTO',
    'SIGNATURE',
    'DOCUMENT'
] as const;
export type MediaCategory = typeof MEDIA_CATEGORIES[number];

// Status transition rules
export const STATUS_TRANSITIONS: Record<EdlStatus, EdlStatus[]> = {
    DRAFT: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['READY_TO_SIGN', 'DRAFT', 'CANCELLED'],
    READY_TO_SIGN: ['SIGNED_PARTIAL', 'IN_PROGRESS', 'CANCELLED'],
    SIGNED_PARTIAL: ['SIGNED_COMPLETE', 'READY_TO_SIGN', 'CANCELLED'],
    SIGNED_COMPLETE: ['LOCKED'],
    LOCKED: ['ARCHIVED'],
    ARCHIVED: [],
    CANCELLED: []
};

// Labels (French)
export const EDL_TYPE_LABELS: Record<EdlType, string> = {
    ENTRY: "État des lieux d'entrée",
    EXIT: "État des lieux de sortie"
};

export const EDL_STATUS_LABELS: Record<EdlStatus, string> = {
    DRAFT: 'Brouillon',
    IN_PROGRESS: 'En cours',
    READY_TO_SIGN: 'Prêt à signer',
    SIGNED_PARTIAL: 'Partiellement signé',
    SIGNED_COMPLETE: 'Signé',
    LOCKED: 'Finalisé',
    ARCHIVED: 'Archivé',
    CANCELLED: 'Annulé'
};

export const PARTY_ROLE_LABELS: Record<PartyRole, string> = {
    TENANT: 'Locataire',
    CO_TENANT: 'Co-locataire',
    GUARANTOR: 'Garant',
    OWNER: 'Propriétaire',
    MANAGER: 'Gestionnaire',
    WITNESS: 'Témoin'
};

export const CONDITION_RATING_LABELS: Record<ConditionRating, string> = {
    VERY_GOOD: 'Très bon état',
    GOOD: 'Bon état',
    FAIR: 'État passable',
    POOR: 'Mauvais état',
    VERY_POOR: 'Très mauvais état',
    NOT_APPLICABLE: 'Sans objet'
};

export const DEFECT_SEVERITY_LABELS: Record<DefectSeverity, string> = {
    MINOR: 'Léger',
    MODERATE: 'Modéré',
    MAJOR: 'Important'
};

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
    ENTRANCE: 'Entrée',
    LIVING_ROOM: 'Séjour',
    KITCHEN: 'Cuisine',
    BEDROOM: 'Chambre',
    BATHROOM: 'Salle de bain',
    TOILET: 'WC',
    CORRIDOR: 'Couloir',
    CELLAR: 'Cave',
    PARKING: 'Parking',
    GARAGE: 'Garage',
    BALCONY: 'Balcon',
    TERRACE: 'Terrasse',
    GARDEN: 'Jardin',
    BIKE_ROOM: 'Local vélo',
    LAUNDRY: 'Buanderie',
    STORAGE: 'Rangement',
    DRESSING: 'Dressing',
    OTHER: 'Autre'
};

export const DEFECT_TYPE_LABELS: Record<DefectType, string> = {
    STAIN: 'Tache',
    CRACK: 'Fissure',
    HOLE: 'Trou',
    BREAKAGE: 'Casse',
    HUMIDITY: 'Humidité',
    MOLD: 'Moisissure',
    SCRATCH: 'Rayure',
    WEAR: 'Usure',
    BURN: 'Brûlure',
    DISCOLORATION: 'Décoloration',
    MISSING: 'Manquant',
    MALFUNCTION: 'Dysfonctionnement',
    OTHER: 'Autre'
};

export const METER_LABELS: Record<MeterType, string> = {
    COLD_WATER: 'Eau froide',
    HOT_WATER: 'Eau chaude',
    ELECTRICITY: 'Électricité',
    GAS: 'Gaz',
    COLLECTIVE_HEATING: 'Chauffage collectif',
    OTHER: 'Autre'
};

// Aliases for frontend consistency
export const ROOM_LABELS = ROOM_TYPE_LABELS;

