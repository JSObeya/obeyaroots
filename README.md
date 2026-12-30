# Lineage — Interactive Family Genealogy & Heritage Web App

Lineage is a private-by-default family genealogy and heritage archive built with **Laravel 13**, **Inertia.js**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Leaflet / React Leaflet**, and **MySQL**.

## Core Features

- **Private-by-Default Multi-Tree Architecture**: Every registered user can own multiple family trees and collaborate on shared trees with role-based access (`Owner`, `Editor`, `Viewer`) plus optional, revocable read-only guest links that mask living relatives and exclude private media, stories, and precise locations.
- **Five Connected Workspace Views** (consistent order on desktop header and mobile bottom bar):
  1. **Tree** — Interactive SVG family canvas with horizontal partners, children beneath parents, drag/pinch/wheel/button zoom, Fit tree, Go to root, branch collapse/expand, lineage Focus/Clear focus, and an accessible List view alternative.
  2. **Gallery** — Private Heirloom Vault with drag-and-drop uploads (JPEG, PNG, WebP, PDF up to 10 MB), EXIF/GPS metadata stripping on display copies, multi-person tagging, album/type/decade/person filters, and keyboard-accessible fullscreen lightbox.
  3. **Map** — Lazy-loaded Leaflet migration map with theme-aware tiles, proximity clustering, solid chronological migration paths, distinct dashed parent–child birthplace comparison lines, and a synchronized location list preserving records without coordinates.
  4. **Timeline** — Chronological family timeline merging canonical births, marriages, deaths, and life events without duplicates, displaying approximate dates honestly and grouping undated events separately.
  5. **Directory** — Sortable desktop table and mobile cards with live heritage statistics (member count, generations spanned, living members, earliest birth year, common surnames & birthplaces) and print styles (`@media print`).
- **Shared Person Profile Drawer**: Accessible from all five views with bookmarkable `?person={id}` links, browser Back preservation, inline portrait upload, story and event management, relationship linking/unlinking, duplicate detection, and root reassignment on deletion.
- **Global Tree Search (`Ctrl/Cmd + K`)**: Keyboard-navigable search across people (including maiden/former surnames and nicknames), stories, and media.
- **Portable Backups & Restore**: Owner-only versioned JSON backup and full ZIP archive (with `manifest.json`, `lineage.json`, and media binaries), plus preview validation and transactional restore into a new private tree with remapped IDs.

## Local Development Setup

### Prerequisites

- PHP 8.3+ (tested on PHP 8.5) with `pdo_mysql`, `gd`, `zip`, `fileinfo`, `mbstring`, `openssl`, `curl`
- Composer 2.x
- Node.js 20+ & npm
- MySQL 8.0+ (or MariaDB 10.6+)

### Installation

```bash
# 1. Install PHP and JavaScript dependencies
composer install
npm ci

# 2. Configure environment
cp .env.example .env
php artisan key:generate
```

Update `.env` with your local MySQL credentials (`DB_DATABASE=lineage_web_app`, `DB_USERNAME=root`, `DB_PASSWORD=`). Create both the development and testing databases:

```sql
CREATE DATABASE IF NOT EXISTS lineage_web_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS lineage_web_app_testing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Run migrations and the development-only demo seeder:

```bash
# Development / disposable database only — never run in production
php artisan migrate:fresh --seed
```

### Demo Accounts (Development Seeder Only)

- **Owner**: `elena@lineage.test` / `password` (owns *The Mercer–Okafor Heritage* — 18 people across 4 generations — and *The Chen Family Chronicle*)
- **Collaborator (Editor)**: `marcus@lineage.test` / `password` (has editor access to *The Mercer–Okafor Heritage*, no access to *The Chen Family Chronicle*)

### Running Locally

```bash
# Build production frontend assets
npm run build

# Or run Vite dev server alongside Laravel
npm run dev
php artisan serve
```

### Verification Commands

```bash
# TypeScript type checking
npx tsc --noEmit

# Production Vite build
npm run build

# Laravel PHPUnit test suite (runs against MySQL lineage_web_app_testing)
php artisan test
```

## Production Deployment

See [HOSTINGER_DEPLOYMENT.md](./HOSTINGER_DEPLOYMENT.md) for the complete Hostinger hPanel staging & production deployment checklist, security configuration, backup procedures, and rollback runbook.
