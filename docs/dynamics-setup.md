# Dynamics 365 Integration Guide

Ce guide explique comment configurer l'intégration EDL avec Microsoft Dynamics 365.

## Prérequis

- Accès administrateur à Dynamics 365
- Power Automate ou Custom API configurée
- Clé HMAC partagée

## Configuration Webhook

### 1. Générer la clé HMAC

```bash
# Générer une clé secrète
openssl rand -hex 32
```

Ajoutez cette clé dans:
- `.env` côté EDL: `WEBHOOK_HMAC_SECRET=<votre_clé>`
- Dynamics/Power Automate: variable sécurisée

### 2. Calculer la signature

```javascript
// Côté CRM (pseudo-code)
const crypto = require('crypto');
const payload = JSON.stringify(body);
const signature = crypto
  .createHmac('sha256', HMAC_SECRET)
  .update(payload)
  .digest('hex');

// Ajouter header: X-HMAC-Signature: <signature>
```

### 3. Idempotency Key

Chaque appel doit inclure un header `X-Idempotency-Key` unique:

```
X-Idempotency-Key: dynamics-edl-{contractId}-{timestamp}
```

## Payload Création EDL

```json
{
  "type": "ENTRY",
  "scheduledDate": "2026-01-25T10:00:00Z",
  "crmReference": {
    "correlationId": "dynamics-123",
    "contactId": "contact-guid",
    "productId": "product-guid",
    "residenceId": "residence-guid",
    "residenceName": "Résidence Les Lilas",
    "contractId": "contract-guid"
  },
  "property": {
    "address": {
      "line1": "15 Rue de la Paix",
      "postalCode": "75002",
      "city": "Paris",
      "country": "France"
    },
    "type": "T2",
    "surfaceArea": 45,
    "floor": 3
  },
  "parties": [
    {
      "role": "TENANT",
      "firstName": "Jean",
      "lastName": "Dupont",
      "email": "jean.dupont@example.com",
      "phone": "+33612345678",
      "crmContactId": "contact-guid"
    },
    {
      "role": "MANAGER",
      "firstName": "Marie",
      "lastName": "Martin",
      "email": "marie.martin@agence.fr",
      "companyName": "Agence Immobilière"
    }
  ]
}
```

## Mode PUSH (EDL → Dynamics)

Après finalisation, EDL envoie un callback à l'endpoint configuré:

```json
{
  "edlCaseId": "uuid",
  "caseNumber": "EDL-2026-XXXXXXXX",
  "type": "ENTRY",
  "status": "LOCKED",
  "completedAt": "2026-01-25T12:00:00Z",
  "crmReference": { ... },
  "documentUrl": "https://storage/signed-url-pdf"
}
```

## Mode PULL (Dynamics → EDL)

Dynamics peut récupérer le package complet:

```
GET /api/v1/integrations/dynamics/pull/{edlCaseId}/package
```

Réponse:
```json
{
  "edlCase": {
    "id": "uuid",
    "caseNumber": "EDL-2026-XXXXXXXX",
    "type": "ENTRY",
    "status": "LOCKED"
  },
  "documents": [
    {
      "id": "doc-uuid",
      "type": "EDL_REPORT",
      "fileName": "EDL_2026-01-25.pdf",
      "downloadUrl": "https://signed-url",
      "sha256Hash": "abc123..."
    }
  ],
  "media": [
    {
      "id": "media-uuid",
      "category": "ROOM_PHOTO",
      "downloadUrl": "https://signed-url"
    }
  ]
}
```

## Stockage SharePoint

Pour déposer les documents dans SharePoint via Dynamics:

1. Power Automate récupère le package via endpoint PULL
2. Télécharge le PDF et les photos
3. Upload vers SharePoint document library
4. Lie les documents à l'entité CRM (Contract, Contact, Product)

## Retry Policy

- Retries automatiques: 5 tentatives
- Backoff exponentiel: 5s, 10s, 20s, 40s, 80s
- Dead letter queue après échecs
