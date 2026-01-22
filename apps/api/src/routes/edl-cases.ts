import { FastifyPluginAsync } from 'fastify';
import { prisma } from '@edl/database/client';
import {
    webhookCreateEdlSchema,
    edlCaseUpdateSchema,
    edlCaseFinalizeSchema,
    signatureCreateSchema
} from '@edl/shared/schemas';
import { EDL_STATUSES, STATUS_TRANSITIONS } from '@edl/shared/constants';
import { nanoid } from 'nanoid';
import { webhookAuth, wizardAuth } from '../plugins/auth.js';
import { NotFoundError, ConflictError, ValidationError } from '../plugins/error-handler.js';
import { config } from '../config/index.js';
import { EdlCaseService } from '../services/edl-case.service.js';
import { AuditService } from '../services/audit.service.js';

export const edlCasesRoutes: FastifyPluginAsync = async (fastify) => {
    const edlCaseService = new EdlCaseService();
    const auditService = new AuditService();

    // POST /api/v1/edl-cases/validate-token - Validate wizard token
    fastify.post('/validate-token', {
        schema: {
            tags: ['EDL Cases'],
            summary: 'Validate wizard access token',
            body: {
                type: 'object',
                required: ['token'],
                properties: {
                    token: { type: 'string' }
                }
            },
            response: {
                200: {
                    type: 'object',
                    properties: {
                        edlCaseId: { type: 'string' },
                        type: { type: 'string' },
                        caseNumber: { type: 'string' },
                        status: { type: 'string' },
                        accessToken: { type: 'string' },
                        token: { type: 'string' }
                    }
                }
            }
        }
    }, async (request, reply) => {
        const { token } = request.body as { token: string };

        const edlCase = await prisma.edlCase.findUnique({
            where: { accessToken: token }
        });

        if (!edlCase) {
            throw new NotFoundError('Token not found');
        }

        // Check expiration
        if (edlCase.tokenExpiresAt < new Date()) {
            throw new ValidationError('Token expired');
        }

        // Generate fresh JWT for session
        const wizardJwt = await fastify.jwt.sign(
            {
                edlCaseId: edlCase.id,
                organizationId: edlCase.organizationId,
                type: 'wizard'
            },
            { expiresIn: config.jwtWizardTtl }
        );

        return {
            edlCaseId: edlCase.id,
            type: edlCase.type,
            caseNumber: edlCase.caseNumber,
            status: edlCase.status,
            accessToken: edlCase.accessToken,
            token: wizardJwt
        };
    });

    // POST /api/v1/edl-cases - Create EDL case (webhook from CRM)
    fastify.post('/', {
        preHandler: webhookAuth,
        schema: {
            tags: ['EDL Cases'],
            summary: 'Create a new EDL case (CRM webhook)',
            security: [{ hmacAuth: [] }],
            headers: {
                type: 'object',
                required: ['x-hmac-signature', 'x-idempotency-key'],
                properties: {
                    'x-hmac-signature': { type: 'string' },
                    'x-idempotency-key': { type: 'string' }
                }
            },
            body: {
                type: 'object',
                // Will be validated by Zod
            },
            response: {
                201: {
                    type: 'object',
                    properties: {
                        id: { type: 'string' },
                        caseNumber: { type: 'string' },
                        wizardUrl: { type: 'string' },
                        status: { type: 'string' }
                    }
                }
            }
        }
    }, async (request, reply) => {
        const idempotencyKey = request.headers['x-idempotency-key'] as string;
        const data = webhookCreateEdlSchema.parse(request.body);

        // Check idempotency
        const existing = await prisma.edlCase.findUnique({
            where: { idempotencyKey }
        });

        if (existing) {
            return reply.status(200).send({
                id: existing.id,
                caseNumber: existing.caseNumber,
                wizardUrl: existing.wizardUrl,
                status: existing.status
            });
        }

        // Get or create default organization (simplified for MVP)
        let organization = await prisma.organization.findFirst({
            where: { isActive: true }
        });

        if (!organization) {
            organization = await prisma.organization.create({
                data: {
                    name: 'Default Organization',
                    code: 'default'
                }
            });
        }

        // Create property
        const property = await prisma.property.create({
            data: {
                organizationId: organization.id,
                address: data.property.address,
                type: data.property.type,
                surfaceArea: data.property.surfaceArea,
                floor: data.property.floor,
                lotNumber: data.property.lotNumber,
                buildingName: data.property.buildingName,
                numberOfRooms: data.property.numberOfRooms,
                heatingType: data.property.heatingType,
                hotWaterType: data.property.hotWaterType,
                hasCellar: data.property.hasCellar,
                hasParking: data.property.hasParking,
                hasBalcony: data.property.hasBalcony,
                hasTerrace: data.property.hasTerrace,
                hasGarden: data.property.hasGarden,
                crmProductId: data.crmReference.productId,
                crmResidenceId: data.crmReference.residenceId
            }
        });

        // Generate case number and access token
        const caseNumber = `EDL-${new Date().getFullYear()}-${nanoid(8).toUpperCase()}`;
        const accessToken = nanoid(32);
        const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        // Generate wizard URL with JWT
        const wizardJwt = await fastify.jwt.sign(
            {
                edlCaseId: 'placeholder', // Will be updated after creation
                organizationId: organization.id,
                type: 'wizard'
            },
            { expiresIn: config.jwtWizardTtl }
        );

        // Create EDL case
        const edlCase = await prisma.edlCase.create({
            data: {
                organizationId: organization.id,
                caseNumber,
                type: data.type,
                status: 'DRAFT',
                scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : null,
                accessToken,
                tokenExpiresAt,
                crmReference: data.crmReference,
                idempotencyKey,
                entryEdlCaseId: data.entryEdlCaseId,
                templateId: data.templateId,
                propertyId: property.id,
                parties: {
                    create: data.parties.map((party, index) => ({
                        role: party.role,
                        sortOrder: party.sortOrder ?? index,
                        civility: party.civility,
                        firstName: party.firstName,
                        lastName: party.lastName,
                        companyName: party.companyName,
                        email: party.email,
                        phone: party.phone,
                        address: party.address,
                        presence: party.presence,
                        proxyName: party.proxyName,
                        crmContactId: party.crmContactId
                    }))
                }
            }
        });

        // Update JWT with actual case ID
        const finalWizardJwt = await fastify.jwt.sign(
            {
                edlCaseId: edlCase.id,
                organizationId: organization.id,
                type: 'wizard'
            },
            { expiresIn: config.jwtWizardTtl }
        );

        const wizardUrl = `${config.webBaseUrl}/c/${accessToken}?token=${finalWizardJwt}`;

        // Update with wizard URL
        await prisma.edlCase.update({
            where: { id: edlCase.id },
            data: { wizardUrl }
        });

        // Audit log
        await auditService.log({
            edlCaseId: edlCase.id,
            action: 'CREATED',
            correlationId: request.correlationId,
            ipAddress: request.ip,
            additionalData: { crmReference: data.crmReference }
        });

        reply.status(201);
        return {
            id: edlCase.id,
            caseNumber: edlCase.caseNumber,
            wizardUrl,
            status: edlCase.status
        };
    });

    // GET /api/v1/edl-cases/:id - Get EDL case details
    fastify.get('/:id', {
        preHandler: wizardAuth,
        schema: {
            tags: ['EDL Cases'],
            summary: 'Get EDL case details',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { id } = request.params as { id: string };

        // Verify access
        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const edlCase = await prisma.edlCase.findUnique({
            where: { id },
            include: {
                property: true,
                parties: { orderBy: { sortOrder: 'asc' } },
                meters: { orderBy: { sortOrder: 'asc' } },
                keysAccess: { orderBy: { sortOrder: 'asc' } },
                rooms: {
                    orderBy: { sortOrder: 'asc' },
                    include: {
                        elements: { orderBy: { sortOrder: 'asc' } },
                        equipment: { orderBy: { sortOrder: 'asc' } },
                        defects: {
                            orderBy: { sortOrder: 'asc' },
                            include: { photos: true }
                        },
                        photos: { orderBy: { sortOrder: 'asc' } }
                    }
                },
                signatures: true,
                documents: { orderBy: { createdAt: 'desc' } }
            }
        });

        if (!edlCase) {
            throw new NotFoundError('EDL Case', id);
        }

        return edlCase;
    });

    // PATCH /api/v1/edl-cases/:id - Update EDL case (autosave)
    fastify.patch('/:id', {
        preHandler: wizardAuth,
        schema: {
            tags: ['EDL Cases'],
            summary: 'Update EDL case (autosave)',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { id } = request.params as { id: string };
        const data = edlCaseUpdateSchema.parse(request.body);

        // Verify access
        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const edlCase = await prisma.edlCase.findUnique({
            where: { id }
        });

        if (!edlCase) {
            throw new NotFoundError('EDL Case', id);
        }

        // Check if case is locked
        if (edlCase.status === 'LOCKED' || edlCase.status === 'ARCHIVED') {
            throw new ConflictError('Cannot update a locked or archived case');
        }

        // Update case
        const updated = await edlCaseService.update(id, data, request.correlationId);

        // Update status to IN_PROGRESS if still DRAFT
        if (edlCase.status === 'DRAFT') {
            await prisma.edlCase.update({
                where: { id },
                data: { status: 'IN_PROGRESS' }
            });

            await auditService.log({
                edlCaseId: id,
                action: 'STATUS_CHANGED',
                correlationId: request.correlationId,
                ipAddress: request.ip,
                additionalData: {
                    oldStatus: 'DRAFT',
                    newStatus: 'IN_PROGRESS'
                }
            });
        }

        return updated;
    });

    // POST /api/v1/edl-cases/:id/sign - Add signature
    fastify.post('/:id/sign', {
        preHandler: wizardAuth,
        schema: {
            tags: ['EDL Cases'],
            summary: 'Add signature to EDL case',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { id } = request.params as { id: string };
        const data = signatureCreateSchema.parse(request.body);

        // Verify access
        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const edlCase = await prisma.edlCase.findUnique({
            where: { id },
            include: { parties: true, signatures: true }
        });

        if (!edlCase) {
            throw new NotFoundError('EDL Case', id);
        }

        // Validate party exists
        const party = edlCase.parties.find(p => p.id === data.partyId);
        if (!party) {
            throw new ValidationError('Party not found');
        }

        // Check if party already signed
        if (party.signatureId) {
            throw new ConflictError('Party has already signed');
        }

        // Create signature
        const signature = await prisma.signature.create({
            data: {
                edlCaseId: id,
                type: data.type,
                signatureData: data.signatureData,
                proof: data.proof,
                comment: data.comment
            }
        });

        // Link to party
        await prisma.party.update({
            where: { id: data.partyId },
            data: { signatureId: signature.id }
        });

        // Update status based on signatures
        const updatedCase = await prisma.edlCase.findUnique({
            where: { id },
            include: { parties: true, signatures: true }
        });

        const requiredSigners = updatedCase!.parties.filter(
            p => p.role === 'TENANT' || p.role === 'OWNER' || p.role === 'MANAGER'
        );
        const signedCount = requiredSigners.filter(p => p.signatureId).length;

        let newStatus = edlCase.status;
        if (signedCount > 0 && signedCount < requiredSigners.length) {
            newStatus = 'SIGNED_PARTIAL';
        } else if (signedCount === requiredSigners.length && requiredSigners.length > 0) {
            newStatus = 'SIGNED_COMPLETE';
        }

        if (newStatus !== edlCase.status) {
            await prisma.edlCase.update({
                where: { id },
                data: { status: newStatus }
            });

            await auditService.log({
                edlCaseId: id,
                action: 'STATUS_CHANGED',
                correlationId: request.correlationId,
                ipAddress: request.ip,
                additionalData: {
                    oldStatus: edlCase.status,
                    newStatus
                }
            });
        }

        await auditService.log({
            edlCaseId: id,
            action: 'SIGNED',
            correlationId: request.correlationId,
            ipAddress: request.ip,
            additionalData: {
                partyId: data.partyId,
                signatureId: signature.id
            }
        });

        return signature;
    });

    // POST /api/v1/edl-cases/:id/finalize - Finalize and generate PDF
    fastify.post('/:id/finalize', {
        preHandler: wizardAuth,
        schema: {
            tags: ['EDL Cases'],
            summary: 'Finalize EDL case and generate PDF',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { id } = request.params as { id: string };
        const options = edlCaseFinalizeSchema.parse(request.body || {});

        // Verify access
        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const edlCase = await prisma.edlCase.findUnique({
            where: { id },
            include: { signatures: true, parties: true }
        });

        if (!edlCase) {
            throw new NotFoundError('EDL Case', id);
        }

        // Validate status
        if (edlCase.status !== 'SIGNED_COMPLETE') {
            throw new ValidationError('Case must be fully signed before finalizing');
        }

        // Lock the case
        await prisma.edlCase.update({
            where: { id },
            data: {
                status: 'LOCKED',
                finalizedAt: new Date(),
                finalizedBy: request.ip
            }
        });

        await auditService.log({
            edlCaseId: id,
            action: 'LOCKED',
            correlationId: request.correlationId,
            ipAddress: request.ip
        });

        // Queue PDF generation job
        if (options.generatePdf) {
            const { pdfQueue } = await import('../jobs/queues.js');
            await pdfQueue.add('generate-pdf', {
                correlationId: request.correlationId,
                edlCaseId: id,
                data: { sendEmails: options.sendEmails, callbackCrm: options.callbackCrm }
            });
        }

        return {
            id: edlCase.id,
            status: 'LOCKED',
            message: 'EDL case finalized. PDF generation queued.'
        };
    });

    // GET /api/v1/edl-cases/:id/documents - List documents
    fastify.get('/:id/documents', {
        preHandler: wizardAuth,
        schema: {
            tags: ['EDL Cases'],
            summary: 'List documents for EDL case',
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: { type: 'string', format: 'uuid' }
                }
            }
        }
    }, async (request) => {
        const { id } = request.params as { id: string };

        if (request.wizardToken?.edlCaseId !== id) {
            throw new NotFoundError('EDL Case', id);
        }

        const documents = await prisma.document.findMany({
            where: { edlCaseId: id },
            orderBy: { createdAt: 'desc' }
        });

        return documents;
    });
};
