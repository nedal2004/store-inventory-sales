# Team decisions (draft to confirm)

## Store
Small computer & phone accessories shop; problem: inaccurate stock counts and manual invoices.

## Roles
Admin, Cashier, Accountant (server-side guards).

## Modules
Dashboard, Products, Categories, Suppliers, Customers, Sales (new sale), Invoices, Stock reports, Notifications & activity, Profile.

## Saved operation
Invoice: items + discount + tax + total; stock decreased in one transaction; invoice items keep the product name and unit price at sale time.

## Bulk operation
CSV product import: download template, upload, preview (valid / duplicate / error per row), explicit confirm, result summary saved to NoSQL.

## Second advanced operation
Reorder draft for low-stock products grouped by supplier, suggested quantity formula shown on screen (e.g. to twice the minimum), saved as a draft.

## Integrations
- Send: invoice email to the customer (or low-stock alert to the admin).
- Fetch: exchange rate; invoice total shown in a second currency, with rate and fetch time saved.

## Databases
- SQL (PostgreSQL): users, categories, suppliers, products, customers, invoices, invoice_items, stock_movements, purchase_drafts + items.
- NoSQL (MongoDB): notifications, activity_logs, user_preferences, import_jobs.

## Preferences (3)
Theme (light/dark), page size (10/20/50), display currency (base or second currency).

## Demo accounts (no real passwords in the repo; seeded by script)
- admin@demo.local — Admin
- cashier@demo.local — Cashier
- accountant@demo.local — Accountant
Passwords are set by the seed script from env; documented in README as demo only.

## Deployment
Web + API + both databases with public URLs; CORS allows only the web origin; all URLs and keys from environment variables.
