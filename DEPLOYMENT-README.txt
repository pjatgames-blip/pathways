PODAR PATHWAYS - CPANEL DEPLOYMENT

This archive contains the built frontend, Laravel application, migrations, and
installed PHP dependencies. It does not contain a production .env file or a
database dump.

DEPLOY
1. Back up the current website files and database.
2. Extract the archive into an application folder outside public_html when your
   hosting plan allows it. Prefer setting the domain document root to that
   folder's public directory. If the host requires the application folder itself
   as the document root, use the included root .htaccess and index.php files;
   Apache rewrite rules must be enabled and allowed by the host.
3. Copy .env.example to .env in the application folder. Set APP_URL, database
   credentials, SMTP credentials, and a unique random ADMIN_KEY. Keep APP_DEBUG
   false. Generate APP_KEY with `php artisan key:generate` from the application
   folder. Do not upload the .env file into the public directory.
4. Ensure PHP 8.2 or newer, PDO MySQL, OpenSSL, Mbstring, Tokenizer, XML, Ctype,
   JSON, and Fileinfo extensions are enabled. Give storage and bootstrap/cache
   write access to PHP.
5. Keep the existing production database and its records. Back it up before any
   migration. Review `php artisan migrate:status` before applying migrations;
   run `php artisan migrate --force` only after confirming it is appropriate
   for that database. Do not run `db:seed` on production.
6. After deployment, check the home page and `/api/health`. Auth API requests
   should reach Laravel and return JSON.

SECURITY
- This archive intentionally excludes .env files, database dumps, logs, and
  local development dependencies.
- Never share a filled-in .env file or a database backup publicly.
- If HTML from the live site still includes a script from
  cdn.jsinit.directfwd.com, ask the hosting provider to inspect the account's
  document root, redirect settings, and injected scripts. That script is not
  part of this project.
