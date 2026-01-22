import { chromium } from 'playwright';
import { prisma } from '@edl/database/client';
import crypto from 'crypto';
import { config } from '../config/index.js';
import { getStorageService, generateStoragePath } from './storage.service.js';
import { EdlCaseService } from './edl-case.service.js';
import fs from 'fs/promises';
import path from 'path';

export class PdfService {
    private edlCaseService = new EdlCaseService();
    private storage = getStorageService();

    async generateEdlPdf(edlCaseId: string): Promise<string> {
        // Get full case data
        const edlCase = await this.edlCaseService.getFullCase(edlCaseId);
        if (!edlCase) {
            throw new Error(`EDL Case ${edlCaseId} not found`);
        }

        // Generate HTML
        const html = await this.generateHtml(edlCase);

        // Launch browser and generate PDF
        const browser = await chromium.launch({
            headless: config.playwrightHeadless
        });

        try {
            const page = await browser.newPage();
            await page.setContent(html, { waitUntil: 'networkidle' });

            const pdfBuffer = await page.pdf({
                format: 'A4',
                margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' },
                printBackground: true
            });

            // Calculate hash
            const sha256Hash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

            // Generate filename
            const fileName = `EDL_${edlCase.caseNumber}_${new Date().toISOString().split('T')[0]}.pdf`;
            const storagePath = generateStoragePath(
                edlCase.organizationId,
                edlCaseId,
                'documents',
                fileName
            );

            // Upload to storage (simplified - in production use stream upload)
            const tempPath = path.join('/tmp', fileName);
            await fs.writeFile(tempPath, pdfBuffer);

            // For now, we'll save locally - in production, upload to S3/MinIO
            // await this.storage.upload(storagePath, pdfBuffer);

            // Create document record
            const document = await prisma.document.create({
                data: {
                    edlCaseId,
                    type: 'EDL_REPORT',
                    fileName,
                    mimeType: 'application/pdf',
                    fileSize: pdfBuffer.length,
                    storagePath,
                    sha256Hash,
                    version: 1,
                    generatedAt: new Date()
                }
            });

            // Update case with PDF hash
            await prisma.edlCase.update({
                where: { id: edlCaseId },
                data: { finalPdfHash: sha256Hash }
            });

            // Cleanup temp file
            await fs.unlink(tempPath).catch(() => { });

            return document.id;
        } finally {
            await browser.close();
        }
    }

    private async generateHtml(edlCase: any): Promise<string> {
        const typeLabel = edlCase.type === 'ENTRY' ? "État des Lieux d'Entrée" : "État des Lieux de Sortie";
        const property = edlCase.property;
        const address = property.address as any;

        return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>${typeLabel} - ${edlCase.caseNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 10pt; line-height: 1.4; color: #333; }
    .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 15px; margin-bottom: 20px; }
    .header h1 { color: #2563eb; font-size: 18pt; margin-bottom: 5px; }
    .header .case-number { color: #666; font-size: 11pt; }
    .section { margin-bottom: 20px; page-break-inside: avoid; }
    .section-title { background: #2563eb; color: white; padding: 8px 12px; font-size: 11pt; font-weight: bold; margin-bottom: 10px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
    .field { margin-bottom: 8px; }
    .field-label { font-weight: bold; color: #555; font-size: 9pt; }
    .field-value { margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 9pt; }
    th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
    th { background: #f3f4f6; font-weight: bold; }
    .condition-good { color: #16a34a; }
    .condition-fair { color: #ca8a04; }
    .condition-poor { color: #dc2626; }
    .signature-box { border: 1px solid #ccc; padding: 15px; margin-top: 10px; min-height: 80px; }
    .signature-label { font-weight: bold; margin-bottom: 5px; }
    .footer { margin-top: 30px; padding-top: 15px; border-top: 1px solid #ddd; font-size: 8pt; color: #666; }
    .page-break { page-break-before: always; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${typeLabel}</h1>
    <div class="case-number">Dossier N° ${edlCase.caseNumber}</div>
    <div>Date: ${new Date(edlCase.finalizedAt || new Date()).toLocaleDateString('fr-FR')}</div>
  </div>

  <div class="section">
    <div class="section-title">Logement</div>
    <div class="grid">
      <div class="field">
        <div class="field-label">Adresse</div>
        <div class="field-value">${address.line1}<br>${address.postalCode} ${address.city}</div>
      </div>
      <div class="field">
        <div class="field-label">Type</div>
        <div class="field-value">${property.type} - ${property.surfaceArea || 'N/A'} m²</div>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Parties</div>
    <table>
      <tr>
        <th>Qualité</th>
        <th>Nom</th>
        <th>Email</th>
        <th>Présence</th>
      </tr>
      ${edlCase.parties.map((p: any) => `
      <tr>
        <td>${p.role}</td>
        <td>${p.firstName} ${p.lastName}</td>
        <td>${p.email || '-'}</td>
        <td>${p.presence}</td>
      </tr>
      `).join('')}
    </table>
  </div>

  ${edlCase.meters.length > 0 ? `
  <div class="section">
    <div class="section-title">Compteurs</div>
    <table>
      <tr>
        <th>Type</th>
        <th>Numéro</th>
        <th>Index</th>
        <th>Unité</th>
      </tr>
      ${edlCase.meters.map((m: any) => `
      <tr>
        <td>${m.type}</td>
        <td>${m.meterNumber || '-'}</td>
        <td>${m.indexValue}</td>
        <td>${m.unit}</td>
      </tr>
      `).join('')}
    </table>
  </div>
  ` : ''}

  ${edlCase.rooms.map((room: any, idx: number) => `
  <div class="section ${idx > 0 ? 'page-break' : ''}">
    <div class="section-title">${room.name}</div>
    <p><strong>État général:</strong> <span class="condition-${room.overallCondition?.toLowerCase() || 'fair'}">${room.overallCondition || 'N/A'}</span></p>
    ${room.generalNotes ? `<p>${room.generalNotes}</p>` : ''}
    
    ${room.elements.length > 0 ? `
    <table style="margin-top: 10px;">
      <tr>
        <th>Élément</th>
        <th>Matériau</th>
        <th>État</th>
        <th>Observations</th>
      </tr>
      ${room.elements.map((el: any) => `
      <tr>
        <td>${el.type}</td>
        <td>${el.material || '-'}</td>
        <td class="condition-${el.condition?.toLowerCase() || 'fair'}">${el.condition}</td>
        <td>${el.description || '-'}</td>
      </tr>
      `).join('')}
    </table>
    ` : ''}
    
    ${room.defects.length > 0 ? `
    <div style="margin-top: 10px;">
      <strong>Défauts constatés:</strong>
      <ul>
        ${room.defects.map((d: any) => `
        <li><strong>${d.type}</strong> (${d.severity}): ${d.description}</li>
        `).join('')}
      </ul>
    </div>
    ` : ''}
  </div>
  `).join('')}

  <div class="section page-break">
    <div class="section-title">Signatures</div>
    ${edlCase.signatures.map((sig: any) => {
            const party = edlCase.parties.find((p: any) => p.signatureId === sig.id);
            return `
      <div class="signature-box">
        <div class="signature-label">${party ? `${party.firstName} ${party.lastName} (${party.role})` : 'Signataire'}</div>
        <p>Signé le: ${new Date(sig.createdAt).toLocaleString('fr-FR')}</p>
        ${sig.signatureData ? `<img src="${sig.signatureData}" style="max-height: 60px;">` : ''}
      </div>
      `;
        }).join('')}
  </div>

  <div class="footer">
    <p>Document généré le ${new Date().toLocaleString('fr-FR')} - Hash: ${edlCase.finalPdfHash || 'pending'}</p>
    <p>Ce document a valeur contractuelle. Toute modification est interdite.</p>
  </div>
</body>
</html>
    `;
    }
}
