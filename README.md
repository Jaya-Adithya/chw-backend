# CENTERED Backend API

Longitudinal care orchestration backend. Modular monolith built with Express, Prisma, PostgreSQL, and Redis.

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js**: v20 or higher
- **Docker Desktop**: For running PostgreSQL and Redis

### 2. Initial Setup
```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
```

### 3. Infrastructure & Database
We use Docker to spin up the required services and Prisma for database management.

```bash
# 1. Start PostgreSQL and Redis
docker compose up -d

# 2. Run database migrations (sets up tables)
npm run db:migrate

# 3. Seed the database with demo data
npm run db:seed
```

### 4. Start Servers
```bash
# Start the API server (http://localhost:3001)
npm run dev

# Start the background workers
npm run dev:workers
```

---

## 🛠 Features

- **Auth**: JWT + refresh tokens, argon2 password hashing.
- **Identity Mapping**: Enforced sole-writer pattern.
- **Rule Engine**: Pure function evaluator for care plan templates.
- **Monitoring**: Automated evaluator with windows and trend operators.
- **Integrations**: Adapters for Athena (EHR), Keragon (wearables), and Spruce (comm).
- **Outbox**: Transactional outbox pattern for reliable event publishing.
- **SSE**: Server-Sent Events for real-time UI synchronization.

---

## 🔑 Demo Accounts
All accounts use the password: `password`

| Account | Email | Role |
| :--- | :--- | :--- |
| **Patient** | `sarah@centered.health` | Sarah M. |
| **Champion** | `champion@centered.health` | Care Coordinator |
| **Provider** | `provider@centered.health` | Clinical review |

---

## 🛠 Troubleshooting

**Prisma Client Issues?**
If you see errors related to the database client, regenerate it:
```bash
npm run db:generate
```

**Reset Database?**
To drop all data and re-run migrations + seed:
```bash
npx prisma migrate reset --force
```

---

## 📡 Webhook Endpoints

```
POST /api/v1/webhooks/athena
POST /api/v1/webhooks/keragon
POST /api/v1/webhooks/spruce
```
All endpoints are idempotent via `WebhookDelivery` tracking.
