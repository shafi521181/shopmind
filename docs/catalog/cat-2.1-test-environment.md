# CAT-2.1 test environment

Shared development database name: `shopmind ai`.
Isolated database name: `shopmind_cat21`.
The two names are different. No username or password is recorded here.

## Identity check

A one-off provision script read the existing backend environment only to open the local MySQL server. It printed:

- `shared_database=shopmind ai`
- `target_database=shopmind_cat21`
- `same=no`
- `created=yes`
- `password_printed=no`

It refused to continue if the shared name was empty or equal to the target. The database was created with `CREATE DATABASE IF NOT EXISTS shopmind_cat21` and charset `utf8mb4_unicode_ci`.

`backend/.env` was not edited. `phpunit.xml` still forces sqlite `:memory:` for the normal suite.

## How the isolated database was used

- Migrations: `php artisan migrate --force` only after the process reported connection `mysql` and database `shopmind_cat21`.
- PHPUnit: `backend/phpunit.cat21.xml` sets `DB_CONNECTION=mysql` and `DB_DATABASE=shopmind_cat21`. It does not contain a username or password.
- Command used for the functional run: `vendor\bin\phpunit -c phpunit.cat21.xml --group cat21-functional`
- API process: `php -d variables_order=EGPCS -S 127.0.0.1:8011` from `backend/public`, with `DB_DATABASE=shopmind_cat21`. `variables_order=EGPCS` was required because `Env::disablePutenv()` makes Laravel prefer `$_ENV`, and an earlier `php -S` without it served the shared catalog. That process was stopped. The corrected process returned an empty public catalog and did not include the Pistachio saree.
- Admin dev server: Vite on `127.0.0.1:5175` with `VITE_API_BASE_URL=http://127.0.0.1:8011/api/v1`.
- Storefront dev server: Next.js on `127.0.0.1:3012` with `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8011/api/v1`.
- Shared API `127.0.0.1:8001`, storefront `127.0.0.1:3000`, and admin `127.0.0.1:5174` were not retargeted.

## Safety result

PASS for the isolated MySQL database. Destructive commands in this checkpoint ran against `shopmind_cat21` only. The protected saree was not updated.
