# Launch readiness checklist

This document separates implemented application behavior from configuration and business decisions that must be supplied before real sales.

## University-demo scope (implemented or under automated verification)

- The project uses fictional sample data and does not require real payment-provider or shipping-company credentials.
- `educational-v1` calculates metal value from weight, 18k reference rate and karat, then adds labor, configurable profit, display tax and rounding. The default demo settings are stored in MySQL and editable from the admin panel.
- Five fictional jewelry products with existing project photos, two delivery methods and initial inventory movements are seeded into MySQL; product CRUD persists through PHP APIs.
- The simulated payment page supports success, failure and cancellation outcomes. Payment attempts and idempotency keys are persisted; successful simulation updates the order server-side. No real money is moved.
- Shipping methods, fees and estimated delivery windows are stored in MySQL and manageable by the administrator; marking an eligible order shipped generates a demo tracking code and timestamp, and completion stores the delivery timestamp. No carrier is connected.

## Implemented in the development branch

- React storefront routes for home, shop, product detail, cart, checkout, customer account, and order history.
- Customer order history shows purchased item snapshots and provides a direct path to resume payment for unpaid reservations; successful sign-in preserves the requested checkout/payment destination.
- Shared UI primitives for buttons, inputs, selects, textareas, checkboxes, form fields, and icon buttons.
- PHP APIs for products, categories, customer registration/login/session, order creation/history, administrator login/session, product/category/customer/order management, and dashboard metrics.
- A shared React administrator route guard validates the admin session before protected screens load; unauthenticated deep links return to the requested page after login.
- MySQL schema, seed categories, and upgrade migrations.
- Server-side price and stock validation when creating orders; product rows are locked in a stable order.
- Stock reservation movements, a 30-minute unpaid-order window, automatic cancellation/release, and a CLI expiry script.
- A maximum of three simultaneous unpaid orders per customer.
- Storefront favorites persist in the current browser's local storage; they are not yet synchronized to customer accounts.
- The about page links to the real customer account flow instead of displaying a non-functional registration form or collecting unnecessary personal fields.
- Active catalog products must have a positive sale price; zero-priced drafts remain possible.
- Product creation and image upload are handled as separate recoverable steps so an image failure does not create duplicate products on retry; the admin form previews selected and existing images.
- Uploaded product files are served from a dedicated directory with directory listing and CGI/script execution disabled by Apache rules; CI verifies the upload-directory protections.
- Large product images are resized to a 1600px maximum edge and converted to WebP in the browser when supported; the server still validates MIME, dimensions, and file size.
- Category deactivation is blocked while active products or active child categories remain; parent-cycle validation is enforced by the API.
- The administrator can review the latest 200 inventory movements, including initial stock, adjustments, order reservations, and releases.
- All administrator data screens, including pricing and shipping settings, provide a retry action when initial data loading fails; table actions meet the 44px minimum touch-target height.
- Order management supports combined status filtering and text search across order number, customer, phone, tracking code and purchased product names.
- Administrator/customer session checks, CSRF protection, login rate limiting, upload validation, and baseline API security headers.
- Gold-rate endpoint with clearly labeled database-backed demo rate by default and an optional Talasanj server proxy.
- CI checks for PHP syntax, fresh database setup, legacy database migration, repeatable demo seeds, API integration (including authentication/CSRF including oversized login input, pricing persistence and numeric-overflow rejection, simulated payment idempotency/ownership, shipping CRUD and malformed-ID rejection, catalog input bounds, paid-order transition protection, inventory audit and category hierarchy), unit tests, and React production build.

## Owner decisions and credentials still required only for real commerce

- **Payment provider:** choose the Iranian gateway and supply merchant credentials, callback/return URL and production HTTPS domain. The university demo uses a simulated gateway and never collects money.
- **Gold price formula:** approve the commercial formula and statutory tax policy before real sales. `educational-v1` is deliberately a configurable academic example, not a claim about current legal tax rules.
- **Shipping rules:** confirm real fees, serviceable areas, carrier, delivery methods and return/cancellation policy. The demo uses database-backed fictional delivery methods.
- **Gold-price API:** add the Talasanj API key to the server-side `backend/.env` for production use; never put it in Vite variables or source control.
- **Production environment:** set the real `ROZHIN_PUBLIC_URL`, `ROZHIN_ALLOWED_ORIGIN`, database credentials, HTTPS, and backup policy.

## Before a university demonstration

- Run the fresh-schema or upgrade instructions in `backend/README.md`, including both demo seed files.
- Create an administrator with the CLI script and configure the local API origin.
- Verify product creation/edit/archive, price settings, shipping-method management, customer registration, checkout and all three simulated payment outcomes.
- Confirm that products, settings, orders, inventory movements and payment attempts persist in MySQL.
- Clearly label the rate, products, taxes, shipping and payment as simulated in the presentation.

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

The development branch is being prepared as a university demo with database-backed sample products, educational pricing, simulated shipping and simulated payment. It is not a production payment-enabled store. Keep the pull request in draft and do not merge to `main` until the automated checks, WAMP integration test and UI review pass.
