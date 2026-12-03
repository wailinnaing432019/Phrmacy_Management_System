# HelixPharma — Pharmacy Management, POS & E-Commerce API

![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20)
![PHP](https://img.shields.io/badge/PHP-8.2+-777BB4)
![React](https://img.shields.io/badge/React-19-61DAFB)
![Inertia](https://img.shields.io/badge/Inertia.js-v2-9553E9)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8)
![Database](https://img.shields.io/badge/MySQL%20%7C%20TiDB%20%7C%20PostgreSQL-supported-4479A1)
![License](https://img.shields.io/badge/License-MIT-green)

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Roles & Access Control](#roles--access-control)
- [Showcase Demo Seeder & Credentials](#showcase-demo-seeder--credentials)
- [Database Schema](#database-schema)
- [Project Structure](#project-structure)
- [Installation & Local Setup](#installation--local-setup)
- [Database Configuration (MySQL, TiDB Cloud, PostgreSQL)](#database-configuration-mysql-tidb-cloud-postgresql)
- [Deployment (Docker / Render)](#deployment-docker--render)
- [API Endpoints (Storefront v1)](#api-endpoints-storefront-v1)
- [Screenshots](#screenshots)
- [Testing & Code Formatting](#testing--code-formatting)
- [License](#license)

---

## Overview

**HelixPharma** is a full-stack pharmacy operations, inventory, and point-of-sale (POS) platform built with **Laravel 12**, **Inertia.js v2**, **React 19**, and **TypeScript**. It separates **Back-Office Administration**, **Cashier POS Terminals**, and a **Customer Storefront API (`/api/v1`)** consumed by the decoupled frontend (`pharmacy-client-fe`).

Core operational design focuses on real-world pharmacy workflows in Myanmar:
- **Expiry-aware FEFO inventory** (First-Expiry-First-Out batch deduction; expired batches are never sold).
- **Hardware barcode scanner gun optimization** (auto-focus fast scan at POS, rapid burst overwrite on rescan in medicine forms, Code-128 sticker sheets 5-per-row A4 PDF).
- **Cashier Shift & Drawer Reconciliation** with opening cash floats, cash in/out logs, and printable **80mm Thermal Z-Reports** (for cashiers) or **A4 Shift Audit Reports** (for admins).
- **Multi-channel & Split Payments** (Cash, KBZPay, WavePay, AYA Pay, CB Pay) with on-screen QR modals and transaction reference tracking.

---

## Key Features

### Back-Office Management (Admin)
- **Operational Analytics Dashboard**: Date range presets (`Today`, `Yesterday`, `This Week`, `This Month`, `Last Month`, `Custom Range`), CSV/Excel export (`/dashboard/export`), Live Active Shift monitor, Payment Channel split, Daily Sales Velocity chart, Top 5 Medicines, and real-time **Inventory Alerts & Expiry Watchlist** (matching true sellable stock).
- **Medicine Inventory & Multi-Pack Units**:
  - Full CRUD with UUID routing, category & supplier linking, and manufacturer barcode auto-overwrite on rescan.
  - **Multi-Pack Conversion (`medicine_units`)**: Sell by base unit (`Tablet`, `Capsule`, `Bottle`) or multi-pack (`Strip = 10`, `Box = 100`) with independent pricing and barcodes.
  - Post-creation confirmation dialog prompting whether to print Code-128 barcode stickers and in what quantity (5 stickers per row, full-width A4 PDF).
- **Batch Management, Expiry & Waste Write-Off (`/inventory/expiry`)**:
  - Track `mfd_date` and `exp_date` per purchase batch (`purchased_items`).
  - Edit batches with live available-stock recalculation, or write off expired/damaged/lost inventory (`stock_movements` waste entries).
- **Payment Methods & Storefront CMS**:
  - Manage active payment channels, account numbers, instructions, and QR code images (`/payment-methods`).
  - Manage storefront About, Mission, Vision, Contact, Stats, and Core Values content (`/site-content`).
- **Financial & Audit Reports (`/reports`)**: Period & per-cashier filtering, daily sales trends, cashier shift discrepancy summaries, top/slow-moving medicines, returns by reason, CSV export, and A4 print stylesheet.
- **Online Order Management (`/orders`)**: Manage storefront orders (`pending`, `completed`, `cancelled`), 24-hour stock reservation holds, automatic expiry release (`orders:release-expired`), and A4 PDF invoices.
- **Admin Isolation**: Admins manage inventory, users, shifts, and reports without accessing the cashier POS terminal (`/cashier/pos` is restricted to `cashier` role).

### Cashier POS & Shift Operations
- **Fast Barcode-Gun POS (`/cashier/pos`)**:
  - Auto-focused fast-scan bar supporting USB/wireless barcode scanner guns and manual lookup (`/cashier/pos/lookup/{barcode}`), resolving both base barcodes and multi-pack unit barcodes.
  - **Quick Small-Change Substitute Bar**: One-click buttons for `100`–`500 MMK` counter items (lozenges, prep pads, plasters, masks) to resolve missing small change cleanly with full stock tracking.
  - **FEFO Batch Indicator & Pack Switcher**: Live display of earliest-expiry FEFO batch and available sellable units; switch between base unit and strips/boxes per cart line.
  - **Single & Split Payments with On-Screen QR**: Split bills across Cash + Digital Wallets with `Fill Rem`, per-line **QR Code Modal** previews, and transaction reference capture.
- **Shift Lifecycle & Reconciliation (`/cashier/shifts`)**:
  - Mandatory Open Shift modal with starting cash float.
  - Record `Cash In` / `Cash Out` drawer adjustments during shift.
  - Logout guard prompts cashiers with an active shift to **Close Shift First** (`/cashier/shifts/{uuid}?close=1`), opening the drawer reconciliation modal directly without forcing an unwanted print dialog; cashiers can choose **Close Shift** or **Close & Print Z-Report**.
- **Returns & Refunds (`/returns`)**:
  - Partial per-line returns from completed invoices with batch-level restocking (or opt-out for damaged/opened goods).
  - **Editable Refund Amount** with `100% Full` and `50% Half` presets (capped by remaining refundable balance), adjustment tracking, and printable A4 PDF credit notes (`/returns/{saleReturn}/pdf`).
- **Responsive Dark & Light Theme**: Semantic Tailwind v4 color tokens and a responsive mobile navigation dropdown on narrow viewports.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Laravel 12, PHP 8.2+ |
| Databases Supported | MySQL 8, TiDB Cloud Serverless (TLS/SSL), PostgreSQL (`pgsql`) |
| Frontend (Staff Portal) | Inertia.js v2, React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Radix UI), Lucide Icons |
| Charts | Recharts |
| Barcodes & PDF | `picqer/php-barcode-generator` (Code 128), `barryvdh/laravel-dompdf` |
| Exports & Auth | `maatwebsite/excel`, Laravel Breeze, Laravel Sanctum, Laravel Socialite (Google OAuth), Spatie Activitylog |
| Storefront API | RESTful `/api/v1/*` with Sanctum stateful SPA cookies + token support |

> Backend layering (`Controllers → Services → Repositories → Resources`) is documented in [`docs/architecture.md`](docs/architecture.md).

---

## Roles & Access Control

Staff and storefront customers use separate tables and authentication guards:
- **Staff (`users` table, `web` guard)** — `role` is enforced by `RoleMiddleware` (`admin` or `cashier`):
  - **Admin**: Full back-office management (dashboard, medicines, batches, expiry watchlist, categories, suppliers, payment methods, site content, orders, sales, returns, shifts audit + A4 reports, financial reports, staff users). Blocked from `/cashier/pos`.
  - **Cashier**: POS terminal (`/cashier/pos`), cashier dashboard, own sale records & receipts (`/cashier/sale`), shift management & 80mm Z-Reports (`/cashier/shifts`), and returns/refunds (`/returns`).
- **Customers (`customers` table, `customer` / `sanctum` guard)** — Storefront registration, login, catalog browsing, cart checkout, and order history via `/api/v1/*`.

---

## Showcase Demo Seeder & Credentials

Running the default seeder (`DatabaseSeeder` → [`DemoShowcaseSeeder.php`](database/seeders/DemoShowcaseSeeder.php)) populates a complete, idempotent showcase dataset (safe to run under `composer install --no-dev` without Faker):

- **Staff & Customer Accounts** (password for all demo accounts: `password`):
  - **Admin (Super Admin):** `admin@helixpharma.com`
  - **Cashier 1 (with an active open shift today):** `cashier@helixpharma.com`
  - **Cashier 2 (no active shift; demonstrates Open Shift flow):** `cashier2@helixpharma.com`
  - **Storefront Customers:** `customer@helixpharma.com`, `minthant@example.com`
- **Catalog & Alerts**: 8 categories, 4 suppliers, and **21 medicines** including multi-pack units, **Low Stock**, **Out of Stock**, **Near Expiry**, **Expired** batches, and **5 small-change items (`100`–`500 MMK`)**.
- **Operations Data**: Closed shifts + 1 active shift with drawer movements, multi-channel & split POS sales across last month/this month/today, 2 sale returns, 3 storefront orders, reconciled `stock_movements`, and `sequences`.

```bash
php artisan db:seed
```

*(To create a clean production admin without demo data, use `php artisan app:create-admin` instead of `DemoShowcaseSeeder`.)*

---

## Database Schema

| Table | Purpose |
| --- | --- |
| `users` | Staff accounts (`admin`, `cashier`, `is_super_admin`, `email_verified_at`). |
| `customers` | Storefront customer accounts (`customer` auth guard & Sanctum). |
| `categories` | Medicine categories (including `trending` flag for storefront). |
| `suppliers`, `medicine_suppliers` | Pharmaceutical suppliers and preferred-supplier unit pricing. |
| `medicines` | Core catalog (`uuid`, `name`, `base_unit`, `selling_price`, `qty`, `stock_limit`, `medicine_barcode`, `status`). |
| `medicine_units` | Multi-pack definitions (`unit_name`, `conversion_factor`, `selling_price`, `barcode`). |
| `purchased_items` | Batch ledger (`qty`, `sold_qty`, `unit_price`, `mfd_date`, `exp_date`). |
| `cashier_shifts`, `cashier_shift_movements` | Register shifts (`uuid`, `shift_number`, float, expected/actual cash, discrepancy) & `cash_in`/`cash_out` logs. |
| `payment_methods` | Configurable POS payment channels (Cash, KBZPay, WavePay, AYA Pay, CB Pay) with QR images. |
| `sales`, `sale_items`, `sale_payments` | POS invoices (`INVC-YYYY-MMDDNN`), FEFO batch links, packaging units, and split payment records. |
| `sale_returns`, `sale_return_items` | Credit notes (`RET-YYYY-MMDDNN`), editable refund totals, and batch restock tracking. |
| `orders`, `order_items`, `order_item_stocks` | Online customer orders (`ORD-YYYY-NNNNNN`) with 24-hour reservation holds and batch restore links. |
| `stock_movements` | Append-only audit ledger (`purchase`, `sale`, `order`, `order_reserved`, `order_cancelled`, `order_expired`, `sale_returned`, `adjustment`, `waste`). |
| `sequences` | Atomic per-day/per-year counters for invoices, orders, returns, and shifts. |
| `site_contents` | Key-value JSON store for storefront CMS sections. |

---

## Installation & Local Setup

```bash
# 1. Copy environment file
cp .env.example .env

# 2. Install dependencies
composer install
npm install

# 3. Generate application key & storage symlink
php artisan key:generate
php artisan storage:link

# 4. Run migrations & optional showcase demo seeder
php artisan migrate
php artisan db:seed

# 5. Start development servers (Laravel + queue + Vite)
composer dev
```

Or run servers separately:

```bash
php artisan serve
npm run dev
```

For production asset compilation:

```bash
npm run build
```

---

## Database Configuration (MySQL, TiDB Cloud, PostgreSQL)

Migrations and repository queries are written to run on **MySQL**, **TiDB Cloud Serverless**, and **PostgreSQL (`pgsql`)**.

### Local MySQL 8
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=pharmacy_db
DB_USERNAME=root
DB_PASSWORD=
```

### TiDB Cloud Serverless (TLS/SSL Required)
TiDB Cloud prohibits insecure connections and runs on port `4000`. Set `MYSQL_ATTR_SSL_CA` to your system CA bundle:

- **Windows / Laragon (`.env`)**:
  ```env
  DB_CONNECTION=mysql
  DB_HOST=gateway01.ap-southeast-1.prod.aws.tidbcloud.com
  DB_PORT=4000
  DB_DATABASE=pharmacy_db
  DB_USERNAME=your_tidb_user
  DB_PASSWORD=your_tidb_password
  MYSQL_ATTR_SSL_CA=C:\laragon\etc\ssl\cacert.pem
  ```
- **Linux / Render Docker (`Environment Variables`)**:
  ```env
  DB_CONNECTION=mysql
  DB_PORT=4000
  MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt
  ```

### PostgreSQL (`pgsql`)
```env
DB_CONNECTION=pgsql
DB_HOST=your-postgres-host
DB_PORT=5432
DB_DATABASE=pharmacy_db
DB_USERNAME=your_pg_user
DB_PASSWORD=your_pg_password
```

*(Note: After editing `.env`, run `php artisan config:clear`.)*

---

## Deployment (Docker / Render)

The repository includes [`Dockerfile`](Dockerfile) and [`start.sh`](start.sh) configured for container platforms such as Render:
- Builds PHP 8.3 CLI with `pdo_mysql`, `pdo_pgsql`, `bcmath`, `gd`, `zip`, `mbstring`, `exif`, `pcntl`.
- Installs production Composer dependencies (`--no-dev --optimize-autoloader`) and builds Vite assets (`npm run build`).
- [`start.sh`](start.sh) runs migrations, creates the storage link, caches config/routes, and serves on `0.0.0.0:${PORT:-10000}`.
- To automatically seed demo showcase data on fresh deployments, uncomment `php artisan db:seed --force` in [`start.sh`](start.sh).
- For customer SPA authentication across separate domains (e.g., Vercel frontend → Render backend), set:
  ```env
  SANCTUM_STATEFUL_DOMAINS=your-frontend-domain.com,your-backend-domain.com
  ```

### Scheduled Tasks
Pending online orders automatically release reserved stock after `ORDER_RESERVATION_HOURS` (default `24`):

```bash
php artisan orders:release-expired
```

Cron entry:
```cron
* * * * * cd /path/to/pharmacy-app && php artisan schedule:run >> /dev/null 2>&1
```

---

## API Endpoints (Storefront v1)

Defined in [`routes/api.php`](routes/api.php) under `/api/v1`:
- **Public Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password`
- **Public Catalog & Content**: `GET /site-content`, `GET /products`, `GET /products/{medicine}`, `GET /categories`
- **Customer Authenticated (`auth:sanctum`)**: `POST /auth/logout`, `GET /auth/me`, `GET /orders`, `GET /orders/{order}`, `POST /orders`

---

## Screenshots

### Admin Dashboard & Inventory
![Admin Analytics Dashboard](screenshots/dashboard.png)

![Medicine Inventory](screenshots/medicines.png)

![Add / Restock Medicine](screenshots/add-medicine.png)

![Printable Barcode Labels](screenshots/barcodes.png)

### Sales & Online Orders
![Shop Sales](screenshots/sales.png)

![Online Orders](screenshots/orders.png)

### Cashier POS & Storefront
![Cashier POS](screenshots/pos.png)

![Customer Storefront](screenshots/storefront.png)

![Product Detail](screenshots/product-detail.png)

---

## Testing & Code Formatting

```bash
# Run Pest test suite (uses pharmacy_test database)
composer test

# Format PHP codebase with Laravel Pint
./vendor/bin/pint

# Check TypeScript types & build frontend
npx tsc --noEmit
npm run build
```

---

## License

HelixPharma is open-sourced software licensed under the [MIT License](https://opensource.org/licenses/MIT).
