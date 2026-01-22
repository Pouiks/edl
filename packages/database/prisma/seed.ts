import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seed() {
    console.log('🌱 Seeding database...');

    // Create default organization
    const org = await prisma.organization.upsert({
        where: { code: 'default' },
        update: {},
        create: {
            name: 'Agence Immobilière Demo',
            code: 'default',
            isActive: true,
            photoRetentionDays: 365,
            pdfRetentionDays: 3650
        }
    });
    console.log('✅ Organization created:', org.name);

    // Create default template
    const template = await prisma.template.upsert({
        where: { id: '00000000-0000-0000-0000-000000000001' },
        update: {},
        create: {
            id: '00000000-0000-0000-0000-000000000001',
            organizationId: org.id,
            name: 'Template Standard',
            version: '1.0',
            isDefault: true,
            roomsDefinition: JSON.stringify([
                { type: 'ENTRANCE', name: 'Entrée', sortOrder: 0 },
                { type: 'LIVING_ROOM', name: 'Séjour', sortOrder: 1 },
                { type: 'KITCHEN', name: 'Cuisine', sortOrder: 2 },
                { type: 'BEDROOM', name: 'Chambre', sortOrder: 3 },
                { type: 'BATHROOM', name: 'Salle de bain', sortOrder: 4 },
                { type: 'TOILET', name: 'WC', sortOrder: 5 }
            ]),
            checklistsDefinition: JSON.stringify([
                { category: 'Nettoyage', item: 'Sols', isRequired: true },
                { category: 'Nettoyage', item: 'Vitres', isRequired: true },
                { category: 'Nettoyage', item: 'Cuisine', isRequired: true },
                { category: 'Nettoyage', item: 'Salle de bain', isRequired: true }
            ])
        }
    });
    console.log('✅ Template created:', template.name);

    // Create sample property
    const property = await prisma.property.create({
        data: {
            organizationId: org.id,
            address: {
                line1: '15 Rue de la Paix',
                postalCode: '75002',
                city: 'Paris',
                country: 'France'
            },
            type: 'T2',
            surfaceArea: 45,
            floor: 3,
            numberOfRooms: 2,
            heatingType: 'INDIVIDUAL_ELECTRIC',
            hotWaterType: 'INDIVIDUAL_ELECTRIC',
            hasBalcony: true,
            balconyArea: 5
        }
    });
    console.log('✅ Property created');

    console.log('🎉 Seed completed!');
    console.log('\nYou can now start the API with: pnpm --filter @edl/api dev');
}

seed()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
