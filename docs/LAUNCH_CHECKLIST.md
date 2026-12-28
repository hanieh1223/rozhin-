# Launch readiness checklist

This document separates implemented application behavior from configuration and business decisions that must be supplied before real sales.

## Implemented in the development branch

- React storefront routes for home, shop, product detail, cart, checkout, customer account, and order history.
- Shared UI primitives for buttons, inputs, selects, textareas, checkboxes, form fields, and icon buttons.
- PHP APIs for products, categories, customer registration/login/session, order creation/history, administrator login/session, product/category/customer/order management, and dashboard metrics.
- MySQL schema, seed categories, and upgrade migrations.
- Server-side price and stock validation when creating orders; product rows are locked in a stable order.
- Stock reservation movements, a 30-minute unpaid-order window, automatic cancellation/release, and a CLI expiry script.
- A maximum of three simultaneous unpaid orders per customer.
- Storefront favorites persist in the current browser's local storage; they are not yet synchronized to customer accounts.
- The about page links to the real customer account flow instead of displaying a non-functional registration form or collecting unnecessary personal fields.
- Active catalog products must have a positive sale price; zero-priced drafts remain possible.
- Product creation and image upload are handled as separate recoverable steps so an image failure does not create duplicate products on retry.
- Large product images are resized to a 1600px maximum edge and converted to WebP in the browser when supported; the server still validates MIME, dimensions, and file size.
- Category deactivation is blocked while active products or active child categories remain; parent-cycle validation is enforced by the API.
- The administrator can review the latest 200 inventory movements, including initial stock, adjustments, order reservations, and releases.
- Administrator data screens provide a retry action when initial data loading fails; table actions meet the 44px minimum touch-target height.
- Administrator/customer session checks, CSRF protection, login rate limiting, upload validation, and baseline API security headers.
- Gold-price proxy with server-side caching and source attribution.
- CI checks for PHP syntax, fresh database setup, legacy database migration, API integration (including authentication/CSRF, catalog input bounds, active product price rules, inventory audit and category hierarchy), unit tests, and React production build.

## Owner decisions and credentials still required

- **Payment provider:** choose the Iranian gateway and supply its merchant credentials, callback/return URL, and production HTTPS domain. No payment is collected by the current checkout.
- **Gold price formula:** confirm the exact calculation policy for weight, purity, daily rate, labor fee, seller profit, tax, rounding, and any fixed fees. The current product price is stored manually; no unapproved formula is applied.
- **Shipping rules:** confirm shipping fees, serviceable areas, delivery methods, and what happens on returns/cancellations.
- **Gold-price API:** add the Talasanj API key to the server-side `backend/.env` for production use; never put it in Vite variables or source control.
- **Production environment:** set the real `ROZHIN_PUBLIC_URL`, `ROZHIN_ALLOWED_ORIGIN`, database credentials, HTTPS, and backup policy.

## Before the first real order

- Use PHP 8.3+ and MySQL 8.0+ or MariaDB 10.6+ with PDO MySQL, cURL, and fileinfo enabled.
- On Apache, enable `mod_rewrite` and allow `.htaccess`; verify direct refresh on React routes after deploying the Vite `dist` output.
- Apply database migrations in the order documented in `backend/README.md`; do not rerun one-time migrations.
- Create the first administrator through the CLI script in a private terminal.
- Configure Windows Task Scheduler or cron to run `php backend/scripts/expire_unpaid_orders.php` every 5–10 minutes.
- Verify the live gold-price timestamp and attribution on the storefront.
- Complete payment callback verification, idempotency, reconciliation, and refund handling before enabling paid order statuses.
- Run the local WAMP checklist only after the remaining provider and business settings have been supplied.

## Current release boundary

The development branch is suitable for the next local integration test after configuration. It is not yet a production payment-enabled store. Keep the pull request in draft and do not merge to `main` until the owner decisions above are resolved and the WAMP test passes.
