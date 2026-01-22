import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../config/index.js';

// Create Redis connection
const connection = new IORedis(config.redisUrl, {
    maxRetriesPerRequest: null
});

// Define queues
export const pdfQueue = new Queue('pdf-generation', { connection });
export const emailQueue = new Queue('email-send', { connection });
export const crmCallbackQueue = new Queue('crm-callback', { connection });
export const cleanupQueue = new Queue('media-cleanup', { connection });

// PDF Generation Worker
new Worker('pdf-generation', async (job: Job) => {
    const { edlCaseId, data } = job.data;
    console.log(`[PDF] Generating PDF for case ${edlCaseId}`);

    try {
        // Lazy import to avoid circular dependencies
        const pdfModule = await import('../services/pdf.service.js');
        const pdfService = new pdfModule.PdfService();
        await pdfService.generateEdlPdf(edlCaseId);

        if (data.sendEmails) {
            await emailQueue.add('send-edl-emails', {
                correlationId: job.data.correlationId,
                edlCaseId
            });
        }

        if (data.callbackCrm) {
            await crmCallbackQueue.add('notify-crm', {
                correlationId: job.data.correlationId,
                edlCaseId
            });
        }

        return { success: true };
    } catch (error) {
        console.error(`[PDF] Error generating PDF for case ${edlCaseId}:`, error);
        throw error;
    }
}, { connection, concurrency: 2 });

// Email Worker
new Worker('email-send', async (job: Job) => {
    const { edlCaseId } = job.data;
    console.log(`[Email] Sending emails for case ${edlCaseId}`);

    try {
        const emailModule = await import('../services/email.service.js');
        const emailService = new emailModule.EmailService();
        await emailService.sendEdlEmails(edlCaseId);
        return { success: true };
    } catch (error) {
        console.error(`[Email] Error sending emails for case ${edlCaseId}:`, error);
        throw error;
    }
}, {
    connection,
    concurrency: 5,
    limiter: {
        max: 10,
        duration: 1000
    }
});

// CRM Callback Worker
new Worker('crm-callback', async (job: Job) => {
    const { edlCaseId } = job.data;
    console.log(`[CRM] Sending callback for case ${edlCaseId}`);

    try {
        const dynamicsModule = await import('../adapters/dynamics.adapter.js');
        const adapter = new dynamicsModule.DynamicsAdapter();
        await adapter.notifyCompletion(edlCaseId);
        return { success: true };
    } catch (error) {
        console.error(`[CRM] Error sending callback for case ${edlCaseId}:`, error);
        throw error;
    }
}, {
    connection,
    concurrency: 3
});

// Cleanup Worker
new Worker('media-cleanup', async (job: Job) => {
    const { organizationId } = job.data;
    console.log(`[Cleanup] Running retention cleanup for org ${organizationId}`);

    try {
        const cleanupModule = await import('../services/cleanup.service.js');
        const cleanupService = new cleanupModule.CleanupService();
        const result = await cleanupService.runRetention(organizationId);
        return result;
    } catch (error) {
        console.error(`[Cleanup] Error running retention:`, error);
        throw error;
    }
}, { connection, concurrency: 1 });

console.log('✅ BullMQ workers initialized');
