# Hostinger hPanel Deployment Guide — Lineage

This guide prepares **Lineage** for deployment to a PHP/MySQL Hostinger plan using pre-built Vite assets (no permanent Node.js server required). Do not execute production deployment, DNS changes, or live data migrations without separate authorization.

---

## 0. Verify Hostinger Plan Prerequisites

Before provisioning, confirm the chosen Hostinger plan supports:

| Requirement | Target | Notes / Conditional Action |
| --- | --- | --- |
| PHP Version | PHP 8.3+ (8.4/8.5 preferred) | Select in **hPanel → Advanced → PHP Configuration**. |
| PHP Extensions | `pdo_mysql`, `gd`, `zip`, `fileinfo`, `mbstring`, `openssl`, `curl`, `bcmath`, `intl` | Enable in **PHP Extensions** if any are unchecked (`gd` strips EXIF and builds thumbnails; `zip` powers Full Archive export/restore). |
| Database | MySQL 8.0+ / MariaDB 10.6+ | Create in **hPanel → Databases**. |
| Document Root | Custom document root (`public/`) or fixed `public_html/` | See Step 1 below for both options. |
| SSH & Composer | Included on Business/Cloud/VPS plans | If SSH is unavailable (e.g., Single/Starter Shared), build `vendor/` and `public/build/` locally or in CI with matching PHP version and upload via SFTP/Git. |
| Upload Limits | `upload_max_filesize >= 16M`, `post_max_size >= 64M`, `memory_limit >= 256M` | Configure in **PHP Options** to support 10 MB media uploads and 50 MB backup archives. |
| SMTP | Hostinger Email SMTP or external transactional SMTP | Required for password reset emails. |
| Cron Jobs | Optional | Lineage defaults to `QUEUE_CONNECTION=sync` so persistent queue workers are not required. |

> **Plan Flag**: If your Hostinger plan does not provide SSH access or `zip`/`gd` PHP extensions, Full Archive `.zip` export/restore and automatic EXIF-stripped thumbnails will require enabling those extensions or upgrading to a plan that includes them.

---

## 1. Create Staging Subdomain, Database, and Document Root

1. In **hPanel → Domains → Subdomains**, create a staging subdomain (e.g., `staging.yourfamilydomain.com`) and enable **Force HTTPS / Free SSL**.
2. In **hPanel → Databases → Management**, create a dedicated MySQL database and user with a strong password. Record the host (usually `127.0.0.1` or `localhost`), database name, username, and password.
3. **Option A — Configurable Document Root (Recommended)**:
   - Upload or clone the repository to `/home/<user>/domains/staging.yourfamilydomain.com/lineage-app`.
   - Point the subdomain's document root directly to `.../lineage-app/public`.
   - Confirm `public/.htaccess` is present so Apache `mod_rewrite` routes all requests to `index.php`.
4. **Option B — Fixed `public_html` Web Root**:
   - Keep the entire Laravel application, `.env`, `storage/`, and `vendor/` **outside** `public_html` (e.g., `/home/<user>/lineage-app`).
   - Copy **only** the contents of `public/` into `public_html/`.
   - Update `public_html/index.php` paths to point to the private application directory:
     ```php
     require __DIR__.'/../lineage-app/vendor/autoload.php';
     $app = require_once __DIR__.'/../lineage-app/bootstrap/app.php';
     ```
   - Never place `.env`, `storage/app/private`, or `vendor/` inside `public_html/`.

---

## 2. Build Frontend Assets & Production PHP Dependencies

Build frontend assets locally or in CI so Hostinger never needs to run a Node server:

```bash
npm ci
npm run build
```

Verify `public/build/manifest.json` and `public/build/assets/*` are included in the release artifact (including local Playfair Display and Inter `.woff2` fonts).

Install locked production PHP dependencies:

```bash
composer install --no-dev --optimize-autoloader --no-interaction
```

> **If server SSH/Composer is unavailable**: Run `composer install --no-dev --optimize-autoloader` locally using the exact same PHP minor version configured in hPanel, verify `composer.lock` is in sync, and upload the packaged release archive (`app/`, `bootstrap/`, `config/`, `database/`, `public/build/`, `resources/`, `routes/`, `vendor/`, `artisan`, `composer.json`, `composer.lock`).

---

## 3. Configure Production `.env` and Permissions

Start from the sanitized `.env.example` in this repository and set production values:

```ini
APP_NAME=Lineage
APP_ENV=production
APP_KEY=base64:...   # Generate ONCE for a brand-new installation; preserve across releases!
APP_DEBUG=false
APP_URL=https://staging.yourfamilydomain.com

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=<hpanel_db_name>
DB_USERNAME=<hpanel_db_user>
DB_PASSWORD=<strong_password>

SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_SECURE_COOKIE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=lax

FILESYSTEM_DISK=local
QUEUE_CONNECTION=sync
CACHE_STORE=database

MAIL_MAILER=smtp
MAIL_HOST=smtp.hostinger.com
MAIL_PORT=465
MAIL_SCHEME=smtps
MAIL_USERNAME=<your_smtp_email>
MAIL_PASSWORD=<your_smtp_password>
MAIL_FROM_ADDRESS="noreply@yourfamilydomain.com"
MAIL_FROM_NAME="Lineage"
```

- Generate `APP_KEY` **once** on a fresh installation (`php artisan key:generate --force`) and **never regenerate it** on subsequent releases (regenerating invalidates encrypted cookies/sessions).
- Set least-privilege permissions:
  ```bash
  chmod -R 755 storage bootstrap/cache
  chmod 600 .env
  ```
- Confirm `storage/app/private` is writable by the PHP process and inaccessible via HTTP.

---

## 4. Database Backup, Migration, and Cache Refresh

Before any release migration:

1. **Back up database & private media**:
   ```bash
   mysqldump -u <user> -p <db_name> > ~/backups/lineage_db_$(date +%F_%H%M).sql
   tar -czf ~/backups/lineage_media_$(date +%F_%H%M).tar.gz storage/app/private/lineage
   ```
2. **Run migrations (authorized release only)**:
   ```bash
   php artisan down --retry=60
   php artisan migrate --force
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   php artisan up
   ```
3. **Never** run `migrate:fresh`, `migrate:reset`, or `FamilyDatabaseSeeder` in staging with real data or in production.
4. **Optional Cron Job** (in hPanel → Advanced → Cron Jobs, once per minute):
   ```bash
   * * * * * cd /home/<user>/lineage-app && /usr/bin/php artisan schedule:run >> /dev/null 2>&1
   ```
   (Because `QUEUE_CONNECTION=sync` is configured by default, no persistent queue daemon is required.)

---

## 5. Staging Smoke Tests & Operations Runbook

### Staging Smoke Test Checklist

- [ ] **HTTPS & Headers**: Visiting `http://` redirects to `https://`; cookies have `Secure` and `HttpOnly` flags.
- [ ] **Auth & Password Reset**: Register an account, sign out, sign in, and trigger a password reset email via SMTP.
- [ ] **Primary Journey**: Create a tree ("Start with me"), add a parent, upload a photo tagged to both, reload page, and confirm persistence.
- [ ] **Deep Links & Back**: Open a bookmarkable `/trees/{id}/tree?person={pid}` link and confirm Back closes the profile cleanly.
- [ ] **Access Control**: Confirm a second account gets `403 Forbidden` on direct tree URLs and `/trees/{id}/media/{mid}/file`; verify guest share link masks living relatives and returns `404` immediately after revocation.
- [ ] **Map Tiles**: Open the Map view in light and dark mode and verify tiles load with attribution and location list works.
- [ ] **Backup & Restore**: Download a Full Archive `.zip` from Tree Settings and restore it into a new private tree from `/dashboard`.

### Logs & Backup Schedule

- **Application Logs**: `storage/logs/laravel.log` (check via SSH or hPanel File Manager).
- **Recommended Backup Schedule**: Weekly automated Hostinger DB + file backup plus monthly owner-downloaded Lineage Full Archive `.zip` stored off-site. Periodically verify restore by importing a `.zip` into a temporary staging tree.

### Rollback Procedure

1. **Put app in maintenance mode**: `php artisan down`
2. **Restore previous code release**: Switch release symlink or re-upload previous release directory and run `php artisan optimize:clear`.
3. **Restore database (if schema/data changed)**:
   ```bash
   mysql -u <user> -p <db_name> < ~/backups/lineage_db_<timestamp>.sql
   ```
4. **Restore private media (if needed)**:
   ```bash
   tar -xzf ~/backups/lineage_media_<timestamp>.tar.gz -C /home/<user>/lineage-app
   ```
5. **Bring app back online**: `php artisan up` and verify `/up` health check returns `200 OK`.
