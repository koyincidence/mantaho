# Mantaho

A web-based **Point of Sale, Inventory Management, and Sales Reporting System with Online Ordering** for a taho (soy pudding) vendor, built as a capstone project.

Mantaho replaces paper records with one system: the vendor records walk-in sales, tracks ingredient stock, monitors expenses and sales reports, and customers can order online for pick-up or delivery.

## Features

**Customers**
- Browse the menu with photos, sizes (Munti, Sulit, Malaki), and flavors
- Online ordering with a cart, for pick-up or delivery (delivery pin on a map, limited to Pangasinan)
- Pay by Cash or GCash
- View order history and receipts, cancel a pending order
- Notification when an order is completed

**Staff**
- Dashboard with today's sales
- Record walk-in sales (POS), with loyalty-card discount and payment method
- Manage online orders (pending, preparing, completed, cancelled)
- Inventory view with low-stock alerts, restock, and stock adjustments

**Admin (vendor)**
- Everything staff can do, plus:
- Product, size, flavor, and recipe management
- Expense tracking by category
- Sales and profit reports, with export
- Turn online ordering on or off
- Dashboard trends and notifications for ingredient additions, restocks, and low stock

Completing an online order records it in Sales and deducts the ingredients used.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Laravel 13, PHP 8.5 |
| Frontend | React + TypeScript, Inertia.js v2 |
| Styling | Tailwind CSS v4 |
| Build tool | Vite |
| Database | MySQL |
| Maps | Leaflet |

## Requirements

- PHP 8.2 or newer (the project was developed on PHP 8.5)
- Composer
- Node.js and npm
- MySQL (XAMPP works fine)

## Installation

```bash
# 1. Clone the repository
git clone https://github.com/koyincidence/mantaho.git
cd mantaho

# 2. Install dependencies
composer install
npm install

# 3. Create the environment file
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
php artisan key:generate
```

Open `.env` and set your database (create an empty database named `mantaho` first):

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306          # use 3307 if your MySQL runs on that port
DB_DATABASE=mantaho
DB_USERNAME=root
DB_PASSWORD=
```

Also set the timezone in `.env`: `APP_TIMEZONE=Asia/Manila`

```bash
# 4. Create the tables
php artisan migrate

# 5. Run the app (two terminals)
php artisan serve
npm run dev
```

Open http://127.0.0.1:8000.

For a production build, run `npm run build` instead of `npm run dev`.

## Creating the first admin

New accounts are registered as **customer** by default. After registering, promote your account to admin:

```bash
php artisan tinker --execute="App\Models\User::where('email','you@example.com')->update(['role'=>'admin']);"
```

Use `'staff'` instead of `'admin'` for a staff account.

## Roles and access

| Role | Access |
|---|---|
| `admin` | Dashboard, Sales, Products, Inventory, Online Orders, Expenses, Reports, Profile |
| `staff` | Dashboard, Sales, Inventory, Online Orders, Profile |
| `customer` | Menu, My Orders, Profile |

## Useful commands

```bash
php artisan migrate:status     # check which migrations have run
php artisan route:list         # list all routes
php artisan test               # run the tests
npx tsc --noEmit               # type-check the frontend
npm run build                  # production build
```

## Project structure

```
app/Http/Controllers/     Controllers (Sales, Orders, Products, Ingredients, Reports, ...)
app/Models/               Eloquent models
database/migrations/      Database schema
resources/js/pages/       Inertia pages (React + TypeScript)
resources/js/Layouts/     AppLayout (admin/staff), CustomerLayout
resources/js/Components/  Shared UI components
routes/web.php            Application routes
```

## Authors

| Name | Role |
|---|---|
| Jiane Carlo T. Lorenzo | Project Leader, Lead Programmer, Front-End |
| Marjorie M. Aquino | Back-End |
| Alexis M. Membrere | UI/UX |
| Alyssa Daus | UI/UX |
| Justine R. Salinas | System Analyst, Documentation |
| Jushler Molina | System Analyst, Documentation |

*Development of Mantaho: A Web-Based Point-of-Sale, Inventory Management, and Sales Reporting System with Online Ordering for a Taho Vendor.*