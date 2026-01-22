# EDL - État des Lieux Application

Application complète de gestion des états des lieux immobiliers avec wizard multi-étapes, prise de photos, signatures électroniques et intégration CRM Dynamics 365.

## 🚀 Quick Start

```bash
# 1. Cloner et installer
cd c:\EDL
pnpm install

# 2. Copier la configuration
cp .env.example .env

# 3. Démarrer l'infrastructure
docker compose up -d

# 4. Initialiser la base de données
pnpm db:generate
pnpm db:push
pnpm db:seed

# 5. Démarrer l'application
pnpm dev
```

**URLs:**
- Frontend: http://localhost:3000
- API: http://localhost:3001
- API Docs: http://localhost:3001/docs
- MinIO Console: http://localhost:9001 (minioadmin/minioadmin)
- MailHog: http://localhost:8025

## 📦 Architecture

```
edl/
├── apps/
│   ├── api/          # Fastify backend (Node.js)
│   └── web/          # Next.js 14 frontend (PWA)
├── packages/
│   ├── database/     # Prisma schema + migrations
│   └── shared/       # Types, Zod schemas, constants
└── docker-compose.yml
```

## 🔑 Stack Technique

| Composant | Technologie |
|-----------|-------------|
| Monorepo | Turborepo + pnpm |
| API | Fastify + Zod + OpenAPI |
| ORM | Prisma + PostgreSQL |
| Jobs | BullMQ + Redis |
| PDF | Playwright (HTML→PDF) |
| Storage | S3 (MinIO local) |
| Email | Nodemailer + MailHog |
| Frontend | Next.js 14 + Tailwind |
| PWA | next-pwa + IndexedDB |

## 🔄 Flux CRM

### Création EDL (Webhook)

```bash
curl -X POST http://localhost:3001/api/v1/edl-cases \
  -H "Content-Type: application/json" \
  -H "X-HMAC-Signature: <hmac_sha256_signature>" \
  -H "X-Idempotency-Key: crm-unique-id-123" \
  -d '{
    "type": "ENTRY",
    "crmReference": {
      "correlationId": "CRM-001",
      "contactId": "contact-123",
      "productId": "product-456"
    },
    "property": {
      "address": {
        "line1": "15 Rue de la Paix",
        "postalCode": "75002",
        "city": "Paris"
      },
      "type": "T2",
      "surfaceArea": 45
    },
    "parties": [
      {
        "role": "TENANT",
        "firstName": "Jean",
        "lastName": "Dupont",
        "email": "jean.dupont@example.com"
      }
    ]
  }'
```

**Réponse:**
```json
{
  "id": "uuid",
  "caseNumber": "EDL-2026-XXXXXXXX",
  "wizardUrl": "http://localhost:3000/c/token?token=jwt",
  "status": "DRAFT"
}
```

### Mode PULL (CRM récupère)

```bash
curl http://localhost:3001/api/v1/integrations/dynamics/pull/{edlCaseId}/package \
  -H "X-HMAC-Signature: <signature>" \
  -H "X-Idempotency-Key: pull-001"
```

## 📋 Endpoints API

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/v1/edl-cases` | Créer EDL (webhook CRM) |
| GET | `/api/v1/edl-cases/{id}` | Détails EDL |
| PATCH | `/api/v1/edl-cases/{id}` | Mise à jour (autosave) |
| POST | `/api/v1/edl-cases/{id}/media:prepare-upload` | URL signée upload |
| POST | `/api/v1/edl-cases/{id}/media/{mediaId}:confirm` | Confirmer upload |
| POST | `/api/v1/edl-cases/{id}/sign` | Ajouter signature |
| POST | `/api/v1/edl-cases/{id}/finalize` | Finaliser + PDF |
| GET | `/api/v1/edl-cases/{id}/documents` | Liste documents |
| POST | `/api/v1/integrations/dynamics/callback` | Callback CRM |
| GET | `/api/v1/integrations/dynamics/pull/{id}/package` | Package CRM |
| GET | `/api/v1/health` | Health check |

## 🔐 Sécurité

- **Wizard**: JWT signé (24h TTL) dans l'URL
- **Webhooks**: HMAC-SHA256 + allowlist IP + idempotency key
- **Audit**: Toutes les actions sont tracées

## 📱 PWA Offline

L'application fonctionne hors-ligne grâce à:
- Service Worker (cache assets)
- IndexedDB (données formulaire)
- Queue de synchronisation (uploads différés)

## 🧪 Tests

```bash
pnpm test        # Unit tests
pnpm typecheck   # TypeScript
pnpm lint        # ESLint
pnpm build       # Production build
```

## 📝 License

MIT
