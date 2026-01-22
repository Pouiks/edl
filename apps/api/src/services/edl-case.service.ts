import { prisma } from '@edl/database/client';
import type { EdlCaseUpdate } from '@edl/shared/schemas';

export class EdlCaseService {
    async update(id: string, data: EdlCaseUpdate, correlationId: string) {
        const updateData: any = {};

        // Simple fields
        if (data.scheduledDate !== undefined) updateData.scheduledDate = new Date(data.scheduledDate);
        if (data.generalNotes !== undefined) updateData.generalNotes = data.generalNotes;
        if (data.globalReserves !== undefined) updateData.globalReserves = data.globalReserves;
        if (data.reservesDeadline !== undefined) updateData.reservesDeadline = new Date(data.reservesDeadline);
        if (data.cleaningDone !== undefined) updateData.cleaningDone = data.cleaningDone;
        if (data.cleaningNotes !== undefined) updateData.cleaningNotes = data.cleaningNotes;
        if (data.cleaningRating !== undefined) updateData.cleaningRating = data.cleaningRating;

        // Update main case
        const updated = await prisma.edlCase.update({
            where: { id },
            data: updateData
        });

        // Handle meters
        if (data.meters) {
            // Delete existing and recreate
            await prisma.meter.deleteMany({ where: { edlCaseId: id } });
            await prisma.meter.createMany({
                data: data.meters.map((m, i) => ({
                    edlCaseId: id,
                    type: m.type,
                    meterNumber: m.meterNumber,
                    indexValue: m.indexValue,
                    unit: m.unit,
                    readingDate: m.readingDate ? new Date(m.readingDate) : new Date(),
                    comment: m.comment,
                    photoMediaId: m.photoMediaId,
                    sortOrder: m.sortOrder ?? i
                }))
            });
        }

        // Handle keys and access
        if (data.keysAccess) {
            await prisma.keyAccess.deleteMany({ where: { edlCaseId: id } });
            await prisma.keyAccess.createMany({
                data: data.keysAccess.map((k, i) => ({
                    edlCaseId: id,
                    type: k.type,
                    description: k.description,
                    quantity: k.quantity,
                    condition: k.condition,
                    comment: k.comment,
                    photoMediaId: k.photoMediaId,
                    sortOrder: k.sortOrder ?? i
                }))
            });
        }

        // Handle rooms (complex nested update)
        if (data.rooms) {
            // Get existing room IDs
            const existingRooms = await prisma.room.findMany({
                where: { edlCaseId: id },
                select: { id: true }
            });

            // Delete existing rooms and related data
            await prisma.defect.deleteMany({
                where: { roomId: { in: existingRooms.map(r => r.id) } }
            });
            await prisma.equipment.deleteMany({
                where: { roomId: { in: existingRooms.map(r => r.id) } }
            });
            await prisma.roomElement.deleteMany({
                where: { roomId: { in: existingRooms.map(r => r.id) } }
            });
            await prisma.room.deleteMany({ where: { edlCaseId: id } });

            // Create new rooms with nested data
            for (let i = 0; i < data.rooms.length; i++) {
                const roomData = data.rooms[i]!;
                const room = await prisma.room.create({
                    data: {
                        edlCaseId: id,
                        type: roomData.type,
                        name: roomData.name,
                        sortOrder: roomData.sortOrder ?? i,
                        overallCondition: roomData.overallCondition,
                        cleanlinessRating: roomData.cleanlinessRating,
                        generalNotes: roomData.generalNotes
                    }
                });

                // Create elements
                if (roomData.elements?.length) {
                    await prisma.roomElement.createMany({
                        data: roomData.elements.map((e, j) => ({
                            roomId: room.id,
                            type: e.type,
                            material: e.material,
                            color: e.color,
                            condition: e.condition,
                            description: e.description,
                            sortOrder: e.sortOrder ?? j
                        }))
                    });
                }

                // Create equipment
                if (roomData.equipment?.length) {
                    await prisma.equipment.createMany({
                        data: roomData.equipment.map((e, j) => ({
                            roomId: room.id,
                            name: e.name,
                            category: e.category,
                            brand: e.brand,
                            model: e.model,
                            serialNumber: e.serialNumber,
                            condition: e.condition,
                            isWorking: e.isWorking,
                            comment: e.comment,
                            tags: e.tags,
                            sortOrder: e.sortOrder ?? j
                        }))
                    });
                }
            }
        }

        return updated;
    }

    async getFullCase(id: string) {
        return prisma.edlCase.findUnique({
            where: { id },
            include: {
                organization: true,
                property: true,
                template: true,
                entryEdlCase: true,
                parties: { orderBy: { sortOrder: 'asc' } },
                meters: {
                    orderBy: { sortOrder: 'asc' },
                    include: { photoMedia: true }
                },
                keysAccess: {
                    orderBy: { sortOrder: 'asc' },
                    include: { photoMedia: true }
                },
                rooms: {
                    orderBy: { sortOrder: 'asc' },
                    include: {
                        elements: { orderBy: { sortOrder: 'asc' } },
                        equipment: {
                            orderBy: { sortOrder: 'asc' },
                            include: { photos: true }
                        },
                        defects: {
                            orderBy: { sortOrder: 'asc' },
                            include: { photos: true }
                        },
                        photos: { orderBy: { sortOrder: 'asc' } }
                    }
                },
                signatures: true,
                documents: { orderBy: { createdAt: 'desc' } },
                media: { orderBy: { sortOrder: 'asc' } }
            }
        });
    }
}
