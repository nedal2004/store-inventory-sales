# API contract (draft)

Base URL: `/api`. JSON. Dates in ISO 8601. Money as decimal numbers.

## Conventions
- List response: `{ items, page, pageSize, totalItems, totalPages }`
- List params: `search, categoryId, stockStatus, sortBy, sortDir, page, pageSize`
- Success: 200 read/update, 201 create.
- Error shape: `{ statusCode, message, fields?: { field: message } }`
- Statuses: 400 bad data · 401 not logged in · 403 forbidden · 404 not found · 409 conflict (duplicate SKU, insufficient stock)
- Auth: bearer token on every protected request.

## Endpoints

### Auth & profile
| Method & path | Purpose | Allowed |
|---|---|---|
| POST /auth/login | login, returns user, role, token | public |
| GET /auth/me | current user | logged in |
| POST /auth/logout | end session | logged in |
| GET/PATCH /profile | own profile | any |
| GET/PATCH /preferences | theme, pageSize, displayCurrency | own account |

### Products & categories
| Method & path | Purpose | Allowed |
|---|---|---|
| GET /products | list with search, filter, sort, pages | all |
| GET /products/:id | details + recent movements | all |
| POST /products · PATCH /products/:id | create/edit, validate SKU, prices, quantity | admin |
| DELETE /products/:id | deactivate safely or refuse with reason if linked | admin |
| POST /products/import/preview | parse CSV, return valid rows and errors | admin |
| POST /products/import/confirm | run import, save job summary | admin |
| GET/POST/PATCH/DELETE /categories | manage categories | read all, write admin |

### Suppliers & customers
| GET/POST/PATCH/DELETE /suppliers | read all, write admin |
| GET/POST/PATCH /customers · GET /customers/:id | create: admin & cashier |

### Sales, invoices, reports
| POST /invoices | create from customer + items + discount; server computes and checks stock | admin, cashier |
| GET /invoices · GET /invoices/:id | list by date/status/search; full details | all |
| POST /invoices/:id/cancel | cancel, return stock, log movement | admin |
| POST /invoices/:id/send-email | send invoice by email | admin, cashier |
| GET /dashboard/summary | KPI, 7-day chart, recent invoices, low stock | all (by role) |
| GET /reports/stock | low/out, stock value, best sellers | admin, accountant |
| POST /reports/reorder-draft | compute suggestion, save draft | admin |
| GET /integrations/exchange-rate | fetch rate with date, fallback on failure | logged in |

### NoSQL-backed
| GET /notifications · PATCH /notifications/:id/read | own notifications |
| GET /activity | activity log with filters | admin, accountant |
| GET/POST/GET/:id/PATCH /users | users and roles | admin |

## Business rules
- No sale above available quantity; final check on the server in one transaction.
- Invoice, items, stock decrement and stock movements succeed or fail together.
- Cancel invoice returns quantities and logs a movement; history is never deleted.
- Product/category linked to invoices or products is deactivated or refused with an explanation.
- After any sale, a product at or below its minimum quantity creates a notification for the admin.
