# Commerce implementation audit

## Reference review

The supplied Trendora URL did not load in the available web or browser tools. Its customer pages, admin console, vendor console, and authenticated workflows could not be inspected. No Trendora-specific behavior is claimed as verified.

The project already includes a broad Supabase marketplace schema and SQL workflows in its existing managed migration. Per `AGENTS.md`, this implementation did not change the database schema, generated types, credentials, or migrations.

## Existing versus added

| Area | Existing project | Added in this implementation | Remaining work |
| --- | --- | --- | --- |
| Storefront | Editorial home page, local demo products, local cart and wishlist | Marketplace link from the home page | The home page’s existing demo cards are not mapped to database products; `/shop` is the live catalog. |
| Customer access | Supabase Auth integration existed | `/auth`: password sign in, registration, forgot password, password reset | Verify email/OAuth settings in the connected Supabase project. |
| Catalog | Database products, variants, inventory, brands and categories existed | `/shop`: approved products, category filter, name search, price sort, stock-aware add to persistent cart, persistent wishlist writes | Product detail page, gallery/zoom, variant chooser, brand/price/size/color filters, pagination, compare and recommendations. |
| Checkout | Database `place_order` and coupon validation functions existed | `/checkout`: address selection, cart quantity edits, standard/express shipping, coupon preview and COD order placement | Razorpay configuration, server-side payment creation and signature/webhook verification. |
| Customer account | Profiles, addresses, orders, notifications and return tables existed | `/account`: profile and address CRUD; `/account/orders`: order history, cancellation, shipment tracking and return request | Invoice download, exchange workflow, refund tracking UI, reviews, notification center and support tickets. |
| Vendor onboarding | Vendor, KYC, document and approval tables existed | `/vendor/register`: application, business/KYC/bank details, agreement checkbox, status display and optional document upload | Private `vendor-documents` storage bucket and owner/admin storage policies must exist for uploads. |
| Vendor operations | Vendor products, inventory, orders, commissions, payouts and returns existed | `/vendor`: live overview; `/vendor/products`: create/list/delete; `/vendor/orders`: fulfillment and tracking; `/vendor/returns`: review return requests | Product edit/bulk import, full store settings, payout history UI, support and notification center. |
| Admin | Admin RPC, marketplace tables and role policies existed | `/admin`: live stats; `/admin/vendors`: approve/reject/request documents/suspend; `/admin/products`: approve/reject; `/admin/orders`: order fulfillment and return decisions | Customer management, catalog taxonomy/brands, coupons, banners/CMS, finance/refunds/payouts, shipping/settings, reports and audit logs. |
| Access control | Supabase RLS, `admin`/`vendor`/`customer` roles and database ownership functions existed | Role-gated portal routes, authenticated Supabase operations, vendor-scoped data queries | There is no `super_admin` role in the managed schema; permission delegation and admin role management need a Lovable-managed schema change. |

## Route list

- `/` — existing storefront.
- `/auth` — customer sign in, sign up, password reset.
- `/admin/login` and `/vendor/login` — role-specific sign-in, password reset and role validation; the storefront account icon opens `/auth`.
- `/shop` — live approved-product catalog.
- `/checkout` — address, coupon, shipping, COD checkout.
- `/account` and `/account/orders` — profile, addresses, orders, cancellation, return request.
- `/vendor/register`, `/vendor`, `/vendor/products`, `/vendor/orders`, `/vendor/returns` — seller application and operations.
- `/admin`, `/admin/vendors`, `/admin/products`, `/admin/orders` — admin metrics and workflow screens.

## Role and data access

| Role | Intended access | Enforcement |
| --- | --- | --- |
| Customer | Own profile, cart, addresses, wishlist, orders and returns | Supabase Auth plus existing RLS; checkout uses the database `place_order` RPC. |
| Vendor | Own store, products, order items, inventory and returns | Existing vendor ownership RLS and vendor-scoped queries; unapproved vendors are redirected to application status. |
| Admin | Marketplace overview and review/fulfillment tools | Existing `admin` role check and RLS/RPC authorization. |
| Super Admin | Not available | Requires a managed schema/API addition; not represented by the current role enum. |

## Integration and verification

- Database reads/writes use the connected Supabase client and existing tables/RPCs. No production success is simulated for online payments or bank payouts.
- COD orders use `place_order`, which validates inventory and applies coupon/order rules in the database transaction.
- Private vendor document upload expects a private `vendor-documents` storage bucket and matching Storage policies; these were not present in repository-managed schema and were not created here.
- Local tests and build cannot confirm the connected Supabase project has applied the existing migration or configured Auth and Storage.
- `npx tsc --noEmit`: passed.
- `npm test`: passed (1 test file, 1 test).
- ESLint on the changed feature files: passed. Repository-wide `npm run lint` still fails on pre-existing formatting errors in untouched generated Supabase files and other untouched files; generated files were left unchanged as required by `AGENTS.md`.
- `npm run build`: passed. Vite reported the existing large client chunk warning and plugin/configuration notices; these did not fail the build.
- The three sign-in pages use the same navy-and-white portal styling; admin/vendor dashboards use the dark navy workspace sidebar and database-backed notifications.
