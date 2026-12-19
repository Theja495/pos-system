# POS System

A standalone point-of-sale platform. It does not depend on an external POS API.

## Technology stack
- **Web Back Office:** React
- **Backend API:** Laravel 12 + Sanctum
- **Central database:** Supabase PostgreSQL
- **Android POS:** Flutter
- **Offline billing:** SQLite

## Repository structure
- `src/` — React Back Office
- `backend/` — Laravel API
- `mobile/` — Flutter Android application (planned)
- `docs/` — architecture and implementation notes

## Backend API

The Laravel API lives in `backend/`. Current endpoints:
- `GET /up` — Laravel service health check
- `GET /api/health` — API health check
- `POST /api/auth/login` — issue a Sanctum bearer token
- `GET /api/auth/me` — current authenticated user
- `POST /api/auth/logout` — revoke current token
- `apiResource /api/shops` — owner/admin shop CRUD; DELETE deactivates a shop instead of removing its record
- `POST /api/media/image` — upload an authorized product or category image (max 2 MB)
- `apiResource /api/categories` — authenticated category CRUD
- `apiResource /api/products` — authenticated product CRUD
- `apiResource /api/customers` — authenticated customer CRUD
- `GET /api/sales` and `GET /api/sales/{sale}` — authenticated sales history and receipt details
- `POST /api/sales` — authenticated checkout; accepts customer, payment method and product/variant quantities, while the API calculates prices and totals
- `GET /api/inventory/movements` — authenticated stock movement history
- `POST /api/inventory/adjustments` — owner/admin/manager stock adjustments, with non-negative stock validation

All business endpoints require `Authorization: Bearer <token>`. Authenticated users can read catalogue and customer records. Only `owner` and `admin` roles can create, update, or delete categories, products, and customers; other roles receive HTTP 403. Login is rate-limited. Inactive users cannot sign in. CORS origins are configured using `CORS_ALLOWED_ORIGINS`; set this to the exact Back Office origin(s), separated by commas.

### Local backend setup

Requirements: PHP 8.3+, Composer 2+, PostgreSQL PDO extension.

1. Copy `backend/.env.example` to `backend/.env`.
2. Configure the Supabase PostgreSQL connection values in `.env`. Use the project's connection details from Supabase Dashboard → Connect. Keep the database password private; never commit `.env`.
3. From `backend/`, install dependencies and generate an app key:
   ```bash
   composer install
   php artisan key:generate
   php artisan migrate
   php artisan storage:link
   php artisan pos:make-admin
   php artisan serve
   ```
4. The admin command asks for a name, email and password interactively. Use a strong password of at least 12 characters. It creates or updates that email as the `owner` role. Do not place credentials in source control.
5. API base URL locally: `http://127.0.0.1:8000/api`.

The initial database schema has already been provisioned in the `pos-system` Supabase project. The first Laravel migration checks for the existing `users` table and skips recreating the schema when it is already present, then Laravel records the migration in its own migration ledger.

### Login example

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "owner@example.com",
  "password": "your-private-password"
}
```

The response contains a bearer token and user profile. Send the token in the Authorization header for protected routes. Never send tokens or passwords to public logs or commit them.

### Deployment notes

The `backend/Dockerfile` builds the Laravel API for a container host such as Render. Configure secrets as environment variables in the host dashboard:
- `APP_KEY` — generate with `php artisan key:generate --show`
- `APP_ENV=production`
- `APP_DEBUG=false`
- `APP_URL` — deployed HTTPS API URL
- `DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSLMODE=require`
- `CORS_ALLOWED_ORIGINS=https://theja495.github.io`

Use Supabase's recommended connection method for the selected host and region. Do not commit credentials, service-role keys, or the database password. Free Render services may sleep when idle and have cold-start delays; do not rely on the free tier for uninterrupted production checkout.

## Data ownership

Products, categories, customers, shops, users, roles, sales, payments, inventory and settings are managed by this POS platform's own database.

## Development status

The database core (users, categories, products, customers and Sanctum tokens), RLS protections, Laravel API routes, token login/logout, CORS config, admin bootstrap command and container build foundation are in place. Sales checkout/history and inventory adjustments/movement history are implemented in the Back Office and API. Shop registry management (create, edit, activate/deactivate) is implemented. Branch-level data isolation and shop assignment for users, products, inventory and sales are not implemented yet. Flutter POS/offline sync, backups and production readiness checks are still pending. Do not use this project for production billing until these are completed.

## React local development

Set `VITE_API_BASE_URL` in a local `.env` file (for example `http://127.0.0.1:8000/api`). For the Tailscale server use `http://100.91.202.1/api`; each device using that URL must be connected to Tailscale. The value is embedded in the public frontend build, so it must never contain credentials or secrets. The default is the Tailscale URL above.

The catalog form migrations add category type/parent/color/image fields and product price/quantity controls, stock tracking, product options, color, image path, and SKU-based product variants with option values such as `Size: L/M/S`. Variant option combinations are stored with individual SKUs and price/cost/stock values; the parent product retains its own SKU. Apply new migrations on the API server with `php artisan migrate` after pulling the code. Run `php artisan storage:link` once so uploaded catalog images are served from `/storage`.

**GitHub Pages and Tailscale HTTPS:** The Pages workflow builds against `https://thejan-optiplex-390.tailb7723d.ts.net/api`. The Ubuntu host must run Tailscale Serve proxying HTTPS to its local Nginx API. Serve keeps the API reachable only by authorized tailnet devices; do not use Funnel. Enable HTTPS certificates/MagicDNS in the Tailscale admin console, then run `tailscale serve --bg http://127.0.0.1:80` on the POS host. Add `https://theja495.github.io` to `CORS_ALLOWED_ORIGINS` on the API host and refresh Laravel's config cache. Any phone or computer using the GitHub Pages Back Office must be connected to the same tailnet. The HTTPS API health check should return `status: ok` before using the hosted frontend.

Install Node.js, then run:
```bash
npm install
npm run dev
```
