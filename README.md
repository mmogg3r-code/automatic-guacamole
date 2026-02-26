# Centralized Ethereum Casino Platform Blueprint (Node.js)

This repository contains a runnable **Node.js web application** that presents an implementation-ready, production-grade architecture for a **centralized custodial Ethereum casino** where Ethereum is only used as the payment rail.

> Hard constraints enforced in design:
> 1. Minimum deposit: **0.04 ETH**
> 2. Withdrawal unlock: wager **10x cumulative deposits**
> 3. Withdrawals are **manual/admin-approved**
> 4. All balances/accounting are **off-chain**
> 5. No smart contracts / no on-chain game logic

## Stack included

- **Frontend:** Next.js App Router, TailwindCSS, Framer Motion, Zustand, WebSocket client, React Three Fiber.
- **Backend:** Node.js + Express, WebSocket event engine, Zod validation.
- **Blockchain integration shape:** Ethers.js-compatible service boundaries (designed in blueprint endpoints).
- **Infra:** Docker Compose and Nginx gateway skeleton.

## Repository structure

- `apps/frontend` – premium UI shell + blueprint rendering + live event feed.
- `apps/backend` – API endpoints delivering system architecture, withdrawal unlock calculator, websocket events.
- `infra/nginx/default.conf` – API gateway routing.
- `docker-compose.yml` – local container orchestration.

---

## How to operate locally

### 1) Prerequisites
- Node.js 20+
- npm 10+
- (Optional) Docker + Docker Compose

### 2) Install dependencies

```bash
npm install
npm install -w apps/backend
npm install -w apps/frontend
```

### 3) Start both services in development mode

```bash
npm run dev
```

Services:
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000`
- Backend WebSocket: `ws://localhost:4000/ws/events`

### 4) Production build and start

```bash
npm run build
npm run start
```

---


## Hostinger deployment compatibility

This project is aligned with Hostinger-supported frameworks:

- **Frontend:** Next.js (supported)
- **Backend:** Express (supported)

### Deploy pattern on Hostinger

1. Deploy `apps/frontend` as the Next.js app service.
2. Deploy `apps/backend` as a separate Node.js (Express) app service.
3. Set frontend env var `NEXT_PUBLIC_API_BASE_URL` to your backend public URL.
4. Configure your custom domain and SSL in Hostinger for both services.
5. Optionally place Cloudflare in front for WAF/rate-limiting and route `/api` + `/ws` through your gateway.

Recommended production start commands:

- Frontend: `npm run build -w apps/frontend && npm run start -w apps/frontend`
- Backend: `npm run start -w apps/backend`

---

## Docker operation

```bash
docker compose up --build
```

Endpoints:
- Nginx gateway: `http://localhost:8080`
- Frontend direct: `http://localhost:3000`
- Backend direct: `http://localhost:4000`

---

## API endpoints

### GET `/health`
Simple health check.

### GET `/api/blueprint`
Returns the full 15-part implementation blueprint in structured JSON for frontend rendering.

### POST `/api/withdrawal/progress`
Calculates unlock progress against `10x` wagering rule.

Example payload:

```json
{
  "lifetimeDepositsEth": 1.25,
  "eligibleWagerVolumeEth": 8.1
}
```

### GET `/ws/events` (WebSocket)
Publishes synthetic real-time events (`global_bet`, `win_ticker`) with sequence IDs to demonstrate event model.

---

## What this app demonstrates

- Full architecture blueprint covering:
  - service boundaries
  - financial-grade ledger model
  - deposit indexing reliability
  - wager unlock engine
  - manual withdrawal operations
  - provably fair off-chain RNG
  - real-time scaling strategy
  - premium UX system
  - trust/retention/growth layers
  - admin control center
  - security, observability, deployment, phased roadmap, trade-offs

- A concrete starter implementation your senior team can extend into production services.

---

## Suggested next implementation steps

1. Add PostgreSQL migrations for immutable double-entry ledger tables.
2. Implement Redis-backed session + pub/sub/streams with replay logic.
3. Add ethers.js deposit indexer worker with confirmations/reorg handling.
4. Implement RBAC + admin 2FA + audit exports.
5. Build real game modules using deterministic bet resolution contracts.
6. Add reconciliation workers and SLO-backed alerting.
