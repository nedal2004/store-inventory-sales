# Store Inventory & Sales

Framework-based cloud application for a small computer & phone accessories store: products, stock, customers, invoices and reports in one place, with server-side roles.

Course: Software Development Frameworks (SDEV 3308 / MOBC 4314) — Islamic University of Gaza.
Deadline: Thursday 7 January 2027, 11:59 pm.

## Stack

- **Frontend:** React (Vite) + React Router, custom CSS (no Bootstrap, no Tailwind), a small state/requests layer.
- **Backend:** NestJS + TypeScript, guards for roles, DTO validation, TypeORM on SQL (PostgreSQL, SQLite for local dev).
- **NoSQL:** MongoDB (Mongoose) for notifications, activity log, user preferences and import job summaries.
- **Integrations:** email (invoice email / low-stock alert) and exchange rates (invoice total in a second currency, with fetch time and a cached fallback).

## Repository layout

```
apps/api      NestJS server (SQL + NoSQL)
apps/web      React client
packages/     shared types and constants (optional)
docs/         requirements, decisions, API contract, data model
```

## Team

| Member | Owns |
|---|---|
| Nedal | React interface: layout, shared components, screens, forms, state, dashboard, preferences, responsive, wiring to the API |
| Colleague | NestJS server: modules, auth, roles, validation, both databases, business rules, search & pagination, integrations |
| Colleague | Quality & integration: requirements checklist, test cases, demo data, repo & README, deployment, video |

## Getting started

```bash
# 1. API
cd apps/api
npm install
cp .env.example .env      # fill database URLs and service keys; never commit .env
npm run start:dev

# 2. Web
cd apps/web
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:3000/api
npm run dev
```

Seed data and demo accounts are described in `docs/DECISIONS.md`.

## Docs

- `docs/REQUIREMENTS.md` — the 13 functional requirements and the framework capabilities to show
- `docs/DECISIONS.md` — team decisions: roles, modules, data, integrations, seed accounts
- `docs/API_CONTRACT.md` — endpoints, permissions, inputs, responses, error cases

No secrets, real passwords or service keys belong in this repository.
