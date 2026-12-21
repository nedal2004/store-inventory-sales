# Demo video walkthrough (5–7 minutes)

Target length: about 6 minutes. Record at 1280×720 or larger; keep the browser zoom at 100%. Have the API and web app running and the seed script already executed (`npm run seed`).

Demo password for all accounts: `Demo@1234` (or your `SEED_PASSWORD`).

---

## 0:00 — Intro (20 seconds)

- Show the README and the stack: NestJS + TypeScript API, React + Vite + TypeScript web client, SQL (TypeORM, SQLite locally / PostgreSQL in Docker) + MongoDB (Mongoose), custom CSS without any UI framework.
- One sentence on the store: a small computer & phone accessories shop that needs accurate stock and proper invoices.

## 0:20 — Login and three roles (40 seconds)

- Log in as **cashier@demo.local** / `Demo@1234`.
- Point out the sidebar modules and the top bar (notifications count, user + role, logout).
- **Forbidden action on the server:** open the browser dev tools or address bar and call `http://localhost:3000/api/users` with the cashier token (or navigate to `/users`). The page shows "Access denied", and the direct API call returns `403 { "statusCode": 403, "message": "You do not have permission to perform this action" }`. Hiding buttons is UX only; the server enforces roles.
- Log out and log in as **admin@demo.local** for the rest of the demo.

## 1:00 — Products: search, filter, sort, pagination (50 seconds)

- Open **Products**. The URL shows the filters (`?search=...&categoryId=...&stockStatus=...&sortBy=...&page=...`) and they survive a page refresh.
- Type `cable` in search — the list updates from the server (debounced).
- Filter **Stock = Low stock**, then **Out of stock** (the out-of-stock cable and mini power bank appear).
- Sort by **Price** descending, clear filters.
- Change rows per page in **Profile & settings** if needed (10 / 20 / 50) and show the pager at the bottom.
- Open one product (e.g. a low-stock item) to show details and recent stock movements.

## 1:50 — Full sale: invoice, stock decrease, low-stock notification (70 seconds)

- Note the stock of **USB-C to Lightning Cable 1m** (or the product you pick) on its detail page.
- Go to **New sale**. Choose a customer; show the **Quick add customer** form (add one).
- Search a product, click it to add it to the cart, set quantity (the input is limited to available stock). Add a second product.
- Enter discount 10% and tax 5% — show the live totals updating.
- Click **Complete sale**. The invoice page opens with items, totals, and the second-currency line.
- **Insufficient stock handling:** open two sale tabs, sell all stock in one, then submit the other and show the 409 banner. Nothing is saved and stock stays correct.
- Return to the product page: stock is lower and a **SALE** movement is recorded.
- Log in as admin: **Notifications** shows a low-stock alert for the product that dropped to/below its minimum.

## 3:00 — CSV import with preview and confirm (50 seconds)

- Open **Products → Import CSV**.
- Click **Download CSV template**.
- Paste a CSV with: one new valid product, one duplicate SKU (existing product), and one invalid row (negative price / missing name).
- Click **Preview import**: show the table with valid / duplicate / error rows and the per-row error messages.
- Choose **Update existing products** (or **Skip duplicates**), then **Confirm import**.
- Show the result summary (rows, created, updated, skipped, errors). Open **Products** and find the new product.
- Mention the summary is stored in MongoDB `import_jobs` and logged in **Activity log**.

## 3:50 — Stock report and reorder draft (40 seconds)

- Open **Stock reports** (admin or accountant). Show stock value at cost and retail, low-stock and out-of-stock tables, and best sellers.
- Click **Generate reorder draft**. The draft is grouped by supplier with suggested quantities.
- Point out the formula on screen: `suggestedQty = max(0, 2 × minQuantity − quantity)`.
- Mention the accountant can view drafts but only admin can generate them (server guard).

## 4:30 — Invoice email and second currency (40 seconds)

- Open an invoice from **Invoices**.
- Show the second-currency line (ILS) with the saved rate and fetch time (if SMTP/network is offline it shows the cached fallback rate).
- Click **Send email** (the customer email is prefilled). With `SMTP_HOST` empty the toast says the email was simulated; show the API terminal log line `[email simulated] to=...` and the **INVOICE_EMAILED** activity entry.

## 5:10 — Cancel invoice (admin only) (25 seconds)

- On a completed invoice click **Cancel invoice** → confirm. Status becomes Cancelled, stock is restored, a CANCEL movement is logged. A second cancel attempt returns 409.

## 5:35 — Preferences, theme and mobile layout (40 seconds)

- Open **Profile & settings**.
- Switch theme to **Dark** and save — the whole UI updates immediately.
- Switch display currency to **Second currency (ILS)** and save — totals across the app show USD plus the ILS equivalent.
- Change rows per page to 20.
- Open the browser responsive mode at **375px** width: show the mobile drawer menu, stacked forms, scrollable tables and the dashboard KPI cards.

## 6:15 — Automated tests and wrap-up (25 seconds)

- In the terminal run `npm test` (in `apps/api`). Show the passing suites: invoice calculation/rounding, insufficient stock rollback, cancel restore, reorder rule, CSV validation.
- One line on what is stored where: SQL for relational data and transactions, MongoDB for notifications, activity log, preferences and import jobs.
- End.
