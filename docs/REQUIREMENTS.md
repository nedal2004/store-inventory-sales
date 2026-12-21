# Requirements (from the course guide)

## Domain
Small store selling computer and phone accessories: imprecise stock counts and manual invoices.

## Functional requirements (13)

1. Real domain: small store tracking products and sales, with defined users and roles.
2. Login and 3 roles: Admin, Cashier, Accountant. The server enforces permissions (401 / 403); hiding a button is not protection.
3. At least 7 modules in the main navigation, each leading to real work.
4. Full CRUD for the entities that need it; deleting a product with invoices means deactivating it.
5. SQL and NoSQL together: SQL for related data and transactions, NoSQL for activity log, notifications, preferences, import summaries.
6. At least two advanced operations, one of them bulk with preview, confirm and a result message.
7. A meaningful saved business operation: invoice with items, discount, tax, total, stock decrease, stock movements.
8. Search, filter, sort and pagination on the server.
9. Two external integrations: send (invoice email / low-stock alert) and fetch (exchange rate used in the invoice total in a second currency).
10. Responsive mobile: navigation, tables, lists, forms and dashboard.
11. Dashboard computed from the app's own data.
12. Validation in the UI and on the server, with useful error messages.
13. Profile and at least 3 real preferences: theme, page size, display currency.

## Framework capabilities to demonstrate

- Project architecture and layered structure (routes/pages, reusable components, services, data access, config).
- Routing and request lifecycle, including a dynamic route with a parameter (`/products/:id`, `/invoices/:id`).
- Reusable components and layouts (layout, table, filter bar, pagination, form field, confirm dialog, toast, status badge, money/date).
- State management: local, shared (auth user, preferences, notifications count), server state.
- Forms and validation on both sides.
- Data access abstraction (ORM/repository) separated from presentation.
- REST API consumed by the client, with consistent status codes and error shape.
- Middleware / request pipeline: authentication, role guard, logging.
- Dependencies and configuration: lockfile in repo, env-based config.
- IoC and dependency injection (NestJS providers).
- Error handling and logging.
- Automated tests for important business logic and API behaviour, plus manual end-to-end testing.
- Extensibility without editing the core: at least 3 meaningful customizations through supported extension points.

## Roles and permissions

| Action | Admin | Cashier | Accountant |
|---|---|---|---|
| View dashboard, products, invoices | yes | yes | yes |
| Create/edit product, category, supplier | yes | no | no |
| Create/edit customer | yes | yes | no |
| Create sale / invoice | yes | yes | no |
| Cancel invoice or manual stock adjustment | yes | no | no |
| Bulk import & reorder draft | yes | no | view draft only |
| Reports, stock value, activity log | yes | summary | yes |
| Email invoice | yes | yes | no |
| Manage users and roles | yes | no | no |
| Own profile, preferences, notifications | yes | yes | yes |

## Forbidden by the course rules
Laravel, ASP.NET Core, jQuery, Bootstrap, Tailwind CSS, React alone, Vue alone, plain JS or PHP without a framework, HTML/CSS alone, Express alone, Flask, Firebase or Supabase alone, WordPress/CMS, no-code/low-code platforms.
