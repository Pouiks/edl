import { z } from 'zod';

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    API_PORT: z.coerce.number().default(3001),
    API_BASE_URL: z.string().default('http://localhost:3001'),
    WEB_BASE_URL: z.string().default('http://localhost:3000'),

    DATABASE_URL: z.string(),
    REDIS_URL: z.string().default('redis://localhost:6379'),

    JWT_SECRET: z.string().min(32),
    JWT_WIZARD_TTL: z.string().default('24h'),
    JWT_ISSUER: z.string().default('edl-app'),

    WEBHOOK_HMAC_SECRET: z.string().min(32),
    WEBHOOK_ALLOWED_IPS: z.string().default('127.0.0.1,::1'),

    STORAGE_PROVIDER: z.enum(['minio', 'azure']).default('minio'),
    STORAGE_ENDPOINT: z.string().default('http://localhost:9000'),
    STORAGE_ACCESS_KEY: z.string(),
    STORAGE_SECRET_KEY: z.string(),
    STORAGE_BUCKET: z.string().default('edl-files'),
    STORAGE_REGION: z.string().default('us-east-1'),
    STORAGE_SIGNED_URL_EXPIRES: z.coerce.number().default(3600),

    SMTP_HOST: z.string().default('localhost'),
    SMTP_PORT: z.coerce.number().default(1025),
    SMTP_SECURE: z.coerce.boolean().default(false),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    EMAIL_FROM_ADDRESS: z.string().default('noreply@edl-app.local'),
    EMAIL_FROM_NAME: z.string().default('EDL Application'),

    DYNAMICS_ENABLED: z.coerce.boolean().default(false),
    DYNAMICS_ENDPOINT: z.string().optional(),
    DYNAMICS_CLIENT_ID: z.string().optional(),
    DYNAMICS_CLIENT_SECRET: z.string().optional(),
    DYNAMICS_TENANT_ID: z.string().optional(),

    RETENTION_PHOTOS_DAYS: z.coerce.number().default(365),
    RETENTION_PDF_DAYS: z.coerce.number().default(3650),

    FEATURE_ESIGNATURE_ENABLED: z.coerce.boolean().default(false),
    ESIGNATURE_PROVIDER: z.string().optional(),
    ESIGNATURE_API_KEY: z.string().optional(),

    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

    PLAYWRIGHT_HEADLESS: z.coerce.boolean().default(true)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error('❌ Invalid environment variables:');
    console.error(JSON.stringify(parsed.error.format(), null, 2));
    process.exit(1);
}

const env = parsed.data;

export const config = {
    nodeEnv: env.NODE_ENV,
    apiPort: env.API_PORT,
    apiBaseUrl: env.API_BASE_URL,
    webBaseUrl: env.WEB_BASE_URL,
    corsOrigins: env.NODE_ENV === 'development'
        ? ['http://localhost:3000', 'http://localhost:3001']
        : [env.WEB_BASE_URL],

    databaseUrl: env.DATABASE_URL,
    redisUrl: env.REDIS_URL,

    jwtSecret: env.JWT_SECRET,
    jwtWizardTtl: env.JWT_WIZARD_TTL,
    jwtIssuer: env.JWT_ISSUER,

    webhookHmacSecret: env.WEBHOOK_HMAC_SECRET,
    webhookAllowedIps: env.WEBHOOK_ALLOWED_IPS.split(',').map(ip => ip.trim()),

    storage: {
        provider: env.STORAGE_PROVIDER,
        endpoint: env.STORAGE_ENDPOINT,
        accessKey: env.STORAGE_ACCESS_KEY,
        secretKey: env.STORAGE_SECRET_KEY,
        bucket: env.STORAGE_BUCKET,
        region: env.STORAGE_REGION,
        signedUrlExpires: env.STORAGE_SIGNED_URL_EXPIRES
    },

    smtp: {
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        user: env.SMTP_USER,
        pass: env.SMTP_PASS
    },
    emailFrom: {
        address: env.EMAIL_FROM_ADDRESS,
        name: env.EMAIL_FROM_NAME
    },

    dynamics: {
        enabled: env.DYNAMICS_ENABLED,
        endpoint: env.DYNAMICS_ENDPOINT,
        clientId: env.DYNAMICS_CLIENT_ID,
        clientSecret: env.DYNAMICS_CLIENT_SECRET,
        tenantId: env.DYNAMICS_TENANT_ID
    },

    retention: {
        photoDays: env.RETENTION_PHOTOS_DAYS,
        pdfDays: env.RETENTION_PDF_DAYS
    },

    features: {
        eSignatureEnabled: env.FEATURE_ESIGNATURE_ENABLED,
        eSignatureProvider: env.ESIGNATURE_PROVIDER,
        eSignatureApiKey: env.ESIGNATURE_API_KEY
    },

    logLevel: env.LOG_LEVEL,
    playwrightHeadless: env.PLAYWRIGHT_HEADLESS
} as const;

export type Config = typeof config;
