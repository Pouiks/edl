import nodemailer from 'nodemailer';
import { prisma } from '@edl/database/client';
import { config } from '../config/index.js';
import { getStorageService } from './storage.service.js';

export class EmailService {
    private transporter: nodemailer.Transporter;
    private storage = getStorageService();

    constructor() {
        this.transporter = nodemailer.createTransport({
            host: config.smtp.host,
            port: config.smtp.port,
            secure: config.smtp.secure,
            auth: config.smtp.user ? {
                user: config.smtp.user,
                pass: config.smtp.pass
            } : undefined
        });
    }

    async sendEdlEmails(edlCaseId: string): Promise<void> {
        const edlCase = await prisma.edlCase.findUnique({
            where: { id: edlCaseId },
            include: {
                parties: true,
                documents: {
                    where: { type: 'EDL_REPORT' },
                    orderBy: { createdAt: 'desc' },
                    take: 1
                }
            }
        });

        if (!edlCase) {
            throw new Error(`EDL Case ${edlCaseId} not found`);
        }

        const document = edlCase.documents[0];
        if (!document) {
            throw new Error(`No PDF document found for case ${edlCaseId}`);
        }

        const typeLabel = edlCase.type === 'ENTRY'
            ? "État des Lieux d'Entrée"
            : "État des Lieux de Sortie";

        // Get parties that need emails
        const recipients = edlCase.parties.filter(p =>
            p.email && (p.role === 'TENANT' || p.role === 'OWNER' || p.role === 'MANAGER')
        );

        // Generate download URL for PDF
        const pdfUrl = await this.storage.getSignedDownloadUrl(document.storagePath);

        for (const party of recipients) {
            try {
                await this.sendEmail({
                    to: party.email!,
                    subject: `${typeLabel} - ${edlCase.caseNumber}`,
                    html: this.generateEmailHtml({
                        recipientName: `${party.firstName} ${party.lastName}`,
                        caseNumber: edlCase.caseNumber,
                        typeLabel,
                        pdfUrl,
                        completedDate: edlCase.completedDate || new Date()
                    })
                });

                // Update send status
                if (party.role === 'TENANT') {
                    await prisma.edlCase.update({
                        where: { id: edlCaseId },
                        data: { tenantEmailSent: true }
                    });
                } else {
                    await prisma.edlCase.update({
                        where: { id: edlCaseId },
                        data: { ownerEmailSent: true }
                    });
                }

                // Create audit log
                await prisma.auditLog.create({
                    data: {
                        edlCaseId,
                        action: 'EMAIL_SENT',
                        additionalData: {
                            recipient: party.email,
                            role: party.role,
                            documentId: document.id
                        }
                    }
                });

            } catch (error) {
                console.error(`Failed to send email to ${party.email}:`, error);
                // Don't throw - continue with other recipients
            }
        }
    }

    private async sendEmail(options: { to: string; subject: string; html: string }) {
        return this.transporter.sendMail({
            from: `"${config.emailFrom.name}" <${config.emailFrom.address}>`,
            to: options.to,
            subject: options.subject,
            html: options.html
        });
    }

    private generateEmailHtml(data: {
        recipientName: string;
        caseNumber: string;
        typeLabel: string;
        pdfUrl: string;
        completedDate: Date;
    }): string {
        return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background: #f9fafb; }
    .button { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; margin: 20px 0; }
    .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${data.typeLabel}</h1>
    </div>
    <div class="content">
      <p>Bonjour ${data.recipientName},</p>
      <p>Votre ${data.typeLabel.toLowerCase()} a été finalisé le ${data.completedDate.toLocaleDateString('fr-FR')}.</p>
      <p><strong>Numéro de dossier:</strong> ${data.caseNumber}</p>
      <p>Vous pouvez télécharger le document PDF en cliquant sur le bouton ci-dessous:</p>
      <a href="${data.pdfUrl}" class="button">Télécharger le PDF</a>
      <p><small>Ce lien est valable pendant 24 heures.</small></p>
    </div>
    <div class="footer">
      <p>Ce message a été envoyé automatiquement. Merci de ne pas y répondre.</p>
    </div>
  </div>
</body>
</html>
    `;
    }
}
