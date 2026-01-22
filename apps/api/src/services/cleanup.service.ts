import { prisma } from '@edl/database/client';
import { getStorageService } from './storage.service.js';

export class CleanupService {
    private storage = getStorageService();

    async runRetention(organizationId?: string) {
        let mediaDeleted = 0;
        let documentsDeleted = 0;

        const organizations = await prisma.organization.findMany({
            where: organizationId ? { id: organizationId } : { isActive: true }
        });

        for (const org of organizations) {
            const photoCutoff = new Date();
            photoCutoff.setDate(photoCutoff.getDate() - org.photoRetentionDays);

            const mediaToDelete = await prisma.media.findMany({
                where: {
                    edlCase: { organizationId: org.id },
                    createdAt: { lt: photoCutoff }
                }
            });

            for (const media of mediaToDelete) {
                try {
                    await this.storage.deleteFile(media.storagePath);
                    await prisma.media.delete({ where: { id: media.id } });
                    mediaDeleted++;
                } catch (error) {
                    console.error(`Failed to delete media ${media.id}:`, error);
                }
            }
        }

        return { mediaDeleted, documentsDeleted };
    }
}
