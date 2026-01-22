import { PrismaClient } from '@prisma/client';
import { nanoid } from 'nanoid';

const prisma = new PrismaClient();

async function createDemoCase() {
    console.log('🚀 Creating DEMO case...');

    // Get org and property from seed
    const org = await prisma.organization.findUnique({ where: { code: 'default' } });
    if (!org) {
        console.error('❌ Organization not found. Run regular seed first.');
        return;
    }

    const property = await prisma.property.findFirst({ where: { organizationId: org.id } });
    if (!property) {
        console.error('❌ Property not found.');
        return;
    }

    // Create token
    const token = nanoid(32);

    const edlCase = await prisma.edlCase.create({
        data: {
            organizationId: org.id,
            caseNumber: `EDL-DEMO-${Date.now()}`,
            type: 'ENTRY',
            status: 'DRAFT', // Using DRAFT instead of NEW/initial
            propertyId: property.id,
            accessToken: token,
            tokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
            scheduledDate: new Date(),
            parties: {
                create: [
                    {
                        role: 'TENANT',
                        firstName: 'Thomas',
                        lastName: 'Anderson',
                        email: 'neo@matrix.com',
                        presence: 'PRESENT'
                    },
                    {
                        role: 'MANAGER',
                        firstName: 'Smith',
                        lastName: 'Agent',
                        email: 'agent@matrix.com',
                        companyName: 'Matrix Immo',
                        presence: 'PRESENT'
                    }
                ]
            },
            meters: {
                create: [
                    { type: 'ELECTRICITY', meterNumber: 'LINKY-123456', indexValue: 12500, unit: 'kWh' },
                    { type: 'COLD_WATER', meterNumber: 'WATER-789', indexValue: 450, unit: 'm3' }
                ]
            },
            keysAccess: {
                create: [
                    { type: 'DOOR_KEY', description: 'Clés porte entrée', quantity: 2 },
                    { type: 'MAILBOX_KEY', description: 'Clé boîte aux lettres', quantity: 1 }
                ]
            },
            rooms: {
                create: [
                    { type: 'ENTRANCE', name: 'Entrée', sortOrder: 0 },
                    { type: 'LIVING_ROOM', name: 'Séjour', sortOrder: 1 },
                    { type: 'KITCHEN', name: 'Cuisine', sortOrder: 2 },
                    { type: 'BEDROOM', name: 'Chambre 1', sortOrder: 3 },
                    { type: 'BATHROOM', name: 'Salle de bain', sortOrder: 4 }
                ]
            }
        }
    });

    console.log('\n✨ DEMO READY! Click here to start:');
    console.log(`\x1b[36mhttp://localhost:3000/c/${token}\x1b[0m\n`);
}

createDemoCase()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
