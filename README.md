# Panduan Penjualan AMG

A sales guide for agents of a memorial garden, built with Laravel 13, React (Inertia), and PostgreSQL. Agents use it without signing in; administrators maintain the content from an authenticated dashboard.

**Agent pages:** price calculator (cash, seven-day cash, installments, packages, optional services), WhatsApp quick replies whose prices come from the same pricing data, FAQ, important links with embedded videos, and a gallery of Google Drive images.

**Administration:** products, reusable pricelists with CSV/XLSX import and export, promotion periods that activate by date, additional services, quick-reply templates with variables, FAQs with Word import, links, gallery with bulk entry and import, and user accounts (Super Admin and Admin).

## Sample data only

This repository contains **no real business data**. Seeders and tests use fake sample data (`database/seeders/data/*-sample.json`). Real prices, message texts, and links live only in a private database.

## Run it locally

```sh
cp .env.example .env          # then set the PostgreSQL connection (DB_*)
composer install
npm install
php artisan key:generate
php artisan migrate
php artisan db:seed --class=PricingSampleSeeder
php artisan db:seed --class=ContentSampleSeeder
php artisan db:seed --class=GallerySampleSeeder
php artisan amg:create-super-admin
npm run build                 # or npm run dev
php artisan serve
```

A Docker development stack is in `compose.yaml`; the production stack (`compose.production.yaml`, `Dockerfile`, `docker/nginx.conf`) is documented in `docs/DEPLOYMENT.md`.

## Checks

```sh
php artisan test              # Pest, isolated in-memory SQLite
node --test tests/js/*.test.mts
composer lint:check && composer types:check
npm run check && npm run types:check
```

Project documentation (requirements, business rules, architecture, security, testing, deployment) is in `docs/`.
