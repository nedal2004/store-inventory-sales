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
- `docs/DEMO.md` — 5–7 minute demo video walkthrough script

No secrets, real passwords or service keys belong in this repository.

---

# Implementation guide (MVP app)

## What is implemented

- **apps/api** — NestJS 10 + TypeScript
  - Global prefix `/api`, CORS from `CORS_ORIGIN`, request logging middleware, global `ValidationPipe` (whitelist + transform), global exception filter returning `{ statusCode, message, fields? }`.
  - **SQL (TypeORM)**: `users`, `categories`, `suppliers`, `products`, `customers`, `invoices`, `invoice_items`, `stock_movements`, `purchase_drafts`, `purchase_draft_items`. SQLite file by default (zero-setup local dev); PostgreSQL when `DATABASE_URL` is set.
  - **MongoDB (Mongoose)**: `notifications`, `activity_logs`, `user_preferences`, `import_jobs`.
  - **Auth**: JWT + bcrypt, roles `ADMIN` / `CASHIER` / `ACCOUNTANT`, server-side guards (401 / 403).
  - **Modules**: auth, profile, preferences, products (+ CSV import preview / confirm / template), categories, suppliers, customers, invoices (transactional sale, cancel with stock restore, invoice email), dashboard, stock reports, reorder draft, exchange-rate integration, notifications, activity log, users admin.
  - **Tests (Jest)**: invoice calculation/rounding, insufficient stock rollback, cancel restore, reorder rule, CSV validation.

- **apps/web** — React 18 + Vite + TypeScript + React Router v6, custom CSS with variables (light/dark themes), responsive down to 375px.
  - Pages: `/login`, `/dashboard`, `/products` (URL-synced search, filter, sort, pagination), `/products/new`, `/products/:id`, `/products/:id/edit`, `/import`, `/categories`, `/suppliers`, `/customers`, `/customers/:id`, `/sales/new`, `/invoices`, `/invoices/:id` (print view, email, cancel, second currency), `/reports/stock`, `/notifications`, `/activity`, `/profile`, `/users`.
  - Shared components: `AppLayout`, `DataTable`, `FilterBar`, `Pagination`, `FormField`, `ConfirmDialog`, `Toast`, `StatusBadge`, `Money` (second currency with rate + stale note), `DateText`, `EmptyState`, `LoadingState`, `ErrorState`.
  - Context for auth user, preferences (theme applied live, page size, display currency) and unread notifications count.

## Exact setup and run commands

Prerequisites: Node.js 18+ and npm, and MongoDB (local install or Docker). For local dev the API uses SQLite automatically, so only MongoDB is needed.

### 1. Start MongoDB (Docker, quickest)

```bash
docker compose up -d mongo
```

(or use your own local MongoDB and set `MONGODB_URI` in `apps/api/.env`.)

### 2. Install dependencies

```bash
npm run install:all
# same as:
npm --prefix apps/api install
npm --prefix apps/web install
```

### 3. Configure environment

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

`apps/web/.env` must contain `VITE_API_URL=http://localhost:3000/api`.

### 4. Seed demo data (3 accounts, 5 categories, 6 suppliers, 30 products, 10 customers, 15 invoices, notifications)

```bash
npm run seed
# same as: npm --prefix apps/api run seed
```

The seed script **clears the SQL tables and the four MongoDB collections** (`notifications`, `activity_logs`, `user_preferences`, `import_jobs`) before inserting demo data. Run it only on a dev/demo database.

### 5. Run the API and the web client (two terminals)

```bash
npm run api     # http://localhost:3000/api   (NestJS watch mode)
npm run web     # http://localhost:5173       (Vite dev server)
```

### 6. Run the API tests

```bash
npm test        # same as: npm --prefix apps/api test
```

### 7. Production build

```bash
npm run build   # builds apps/api to dist/ and apps/web to dist/
npm --prefix apps/web run typecheck   # optional TypeScript check for the web app
```

## Demo accounts

All three accounts use the same demo-only password: **`Demo@1234`** by default, or the value of `SEED_PASSWORD` when you run the seed script. Passwords are hashed with bcrypt by the seed script; nothing is stored in the repo.

| Email | Role |
|---|---|
| `admin@demo.local` | Admin |
| `cashier@demo.local` | Cashier |
| `accountant@demo.local` | Accountant |

## API scripts (`apps/api`)

| Command | What it does |
|---|---|
| `npm run start:dev` | NestJS in watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start` | Run compiled `dist/main.js` |
| `npm test` | Jest unit tests |
| `npm run seed` | Build and run the seed script |

## Key business rules

- **Invoice totals** are computed on the server in one transaction. Rounding rule: every monetary step is rounded to cents, half away from zero (`roundMoney`): line total = round(qty × unit price), subtotal = round(sum of line totals), discount = round(subtotal × discount% / 100), taxable = round(subtotal − discount), tax = round(taxable × tax% / 100), total = round(taxable + tax).
- **Stock**: a sale above available quantity is rejected with `409` and the whole transaction rolls back. Successful sales decrement stock and write `stock_movements` (`SALE`) rows. Invoice items keep the product name and unit price at sale time.
- **Cancel invoice (admin)**: status becomes `CANCELLED`, stock is restored, `CANCEL` movements are logged; a second cancel returns `409`.
- **Low stock**: after a sale, each product at or below its minimum quantity creates (or refreshes) an unread notification for every active admin.
- **Product DELETE**: products referenced by invoice items are deactivated (`isActive = false`); products with no invoice history are deleted with their stock movements.
- **Category / supplier DELETE**: refused with `409` while products still reference them.
- **CSV import**: template download → preview (valid / duplicate / error per row) → explicit confirm with duplicate strategy `skip` or `update` → summary saved to MongoDB `import_jobs`. Missing categories and suppliers are created automatically.
- **Reorder draft**: low/out-of-stock products (quantity ≤ minimum) grouped by supplier, `suggestedQty = max(0, 2 × minQuantity − quantity)`, saved to `purchase_drafts` + `purchase_draft_items`.
- **Exchange rate**: fetched from `EXCHANGE_RATE_URL` (default `https://open.er-api.com/v6/latest/USD`, rate for ILS) with a 3-second timeout and 1-hour cache; on failure it returns the cached rate marked `stale` (or the configured fallback rate marked `stale`). Rate and fetch time are saved on each invoice.
- **Email**: invoice email uses nodemailer when `SMTP_HOST` is set; otherwise the email is simulated and logged by the API (`simulated: true`).

## Docker Compose (optional, PostgreSQL + MongoDB + API + Web)

```bash
docker compose up --build -d
docker compose exec api node dist/seed.js   # seed demo data inside the API container
```

Then open http://localhost:5173 (API at http://localhost:3000/api).

## Environment variables (`apps/api/.env`)

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 3000) |
| `CORS_ORIGIN` | Comma-separated allowed web origins (default `http://localhost:5173`) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token secret and lifetime |
| `DATABASE_URL` | PostgreSQL URL; leave empty to use SQLite |
| `SQLITE_PATH` | SQLite file path (default `data/store.sqlite`) |
| `MONGODB_URI` | MongoDB connection string |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Invoice email; leave `SMTP_HOST` empty to simulate |
| `EXCHANGE_RATE_URL`, `EXCHANGE_FALLBACK_RATE` | Exchange-rate source and offline fallback |
| `SEED_PASSWORD` | Demo account password used by the seed script (default `Demo@1234`) |
