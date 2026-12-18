# Vetrivel-EBook release report

Measured on December 18, 2026. The changes are in the working tree. Production application code, database records and Storage objects were left untouched.

## Storefront and admin changes

- Restored Privacy and Terms and removed the setup instruction from customer-facing descriptions. The migration also removes it from saved product copy.
- Normalized Indian WhatsApp numbers to the 91 country code, repaired the category order link, unified INR formatting and fixed damaged text and singular counts.
- Kept the WhatsApp purchase flow and added idempotent order creation. Retries for the same submission reuse the order, receipt link and price snapshot. Opening WhatsApp creates no offer redemption.
- Added the Coming Soon badge for empty categories. The Offers page now shows published books with a lower current price, alongside eligible configured offers. Published reviews and comments appear with the book, including store replies and verified purchase labels when available.
- Limited the homepage to three catalogue queries in parallel on regeneration. The five-minute public cache is invalidated after relevant admin changes. The carousel uses responsive, separately selected mobile and desktop assets. The image optimizer serves AVIF or WebP from the public buckets. Category uploads generate compact thumbnails when needed. The sample uses the browser PDF viewer on demand.
- Moved admin analytics to the server, with reporting done in Postgres. Orders, customers, reviews, comments, payments and logs load one page at a time. Admin sign-in and authorization remain server-verified on protected routes. UPI verification and the related order status update now commit together.

## Mobile performance

One Lighthouse 13.9 run per environment with the same default mobile throttling. The baseline ran against public Vercel production. The candidate ran against a local Next.js 15.5.31 production build backed by the live public catalogue. Local hosting and cache state affect timing, so these measurements indicate the size of the image savings and do not predict deployed response times.

| Measurement | Production baseline | Local candidate |
| --- | ---: | ---: |
| Lighthouse performance | 73 | 91 |
| Largest Contentful Paint | 16.53 s | 3.31 s |
| Cumulative Layout Shift | 0.000 | 0.005 |
| Lighthouse document response time | 26 ms | 37 ms |
| Speed Index | 3.26 s | 1.80 s |
| Time to Interactive | 16.59 s | 3.60 s |
| Total Blocking Time | 1 ms | 20 ms |
| Total transfer | 9.23 MB | 564 kB |
| Image transfer | 8.75 MB | 83 kB |
| JavaScript transfer | 115 kB | 122 kB |
| Requests counted in Lighthouse resource summary | 28 | 27 |

- The candidate build reports 116 kB of first-load JavaScript for the homepage. The measured network JavaScript increased by 7 kB.
- A separate production HTTP probe took 2.03 s to first byte and 2.04 s overall. That request was a Vercel cache miss. Lighthouse recorded a different request and cache state.
- The baseline source performed four homepage data calls, including two settings reads. The candidate made three Supabase REST requests on a local regeneration and zero additional REST requests across five warm homepage requests.
- Fixture sign-in took 1.13 s and dashboard-to-orders navigation took 0.80 s under the slow network simulation. A comparable authenticated production baseline and field INP were unavailable.

Local Lighthouse artifacts are in .next-ui-review/lighthouse-production.json and .next-ui-review/lighthouse-final.json.

## Verification

- The existing lint command, which runs TypeScript no-emit checks, passed. The production build passed.
- Headless Chrome checked the homepage, category page, book page and admin login at 320, 360, 390, 430, 768, 1024, 1366, 1440 and 1920 px. All 36 checks had no horizontal overflow. The slow-mobile run selected the mobile banner without requesting the desktop banner.
- The browser and fixture API checks covered the three-book carousel, category navigation, #order, Tamil search, approved feedback, removed setup copy, signed preview redirect, marked-down Offers listing, legal routes, admin redirect and sign-in, and signed-download denial for an unpaid order. Three simultaneous repeats saved one fixture order and returned the same prefilled WhatsApp message.
- PostgreSQL 17 ran all seven migrations on an isolated fixture. Assertions covered missing-PDF publication rejection, publication with both files, anonymous feedback visibility, private order and PDF protection, the delivery audit and atomic verification with dashboard aggregation. The fixture transaction rolled back. No production orders were created and no WhatsApp messages were sent.

## Database changes

- supabase/migrations/0006_production_reliability.sql checks Storage associations before publication, cleans seed text, exposes approved feedback through limited views and adds an admin-only delivery metadata audit. Adds indexes for published books by category, customer order history, pending payments and per-product feedback while reusing existing slug and date indexes.
- supabase/migrations/0007_admin_metrics.sql adds invoker-security reporting views, uses India’s calendar day for weekly revenue and adds the administrator-only UPI verification function.

## Remaining production items

- The sole published title, Ayyappan Tamil Devotional eBook, has a sample but no linked paid PDF. The private ebook bucket inventory was empty. The original customer-delivery PDF was unavailable in the workspace. Upload that file through Admin → Products and save the product so its private Storage path is linked.
- The live Offers table has zero active records. There is no first-18 offer or redemption configuration to verify. Confirm the eligible product, price and eligibility rules before introducing a limited redemption policy.
- The live homepage identified Vercel compute in iad1, Washington, D.C. Supabase did not expose its database region in the available responses. Check the Supabase project dashboard and compare it with the Vercel Function Region setting before any region change. [Vercel Function Regions](https://vercel.com/docs/functions/configuring-functions/region)
- Production admin CRUD and native phone keyboard behavior still need a staging or physical-device check. The validations here used PostgreSQL and browser fixtures.

## Deployment

1. Apply pending Supabase migrations in filename order, including 0006 and 0007, to staging. Validate publication and payment verification there first.
2. Upload and associate the original Ayyappan paid PDF. From an authenticated admin context, check the admin_product_delivery_audit view or confirm both files in the product editor. Review the Privacy and Terms copy for the store's policies.
3. Apply the pending migrations to production, then deploy the Next.js changes through Vercel. Preserve the existing Supabase environment settings and order token secret so older order links continue to resolve.
4. Smoke-test the legal routes, Offers, category order link, sample preview and admin analytics. Complete any test payment and signed paid download using a staging test order. Re-run Lighthouse on the deployed preview or release.

## Files changed

- Routing and configuration — next.config.ts, next-env.d.ts, middleware.ts (moved to src/middleware.ts).
- Public data and formatting — src/lib/supabase.ts, src/lib/format.ts, src/lib/public-catalogue.ts.
- Storefront — src/app/layout.tsx, src/app/page.tsx, src/app/category-grid.tsx, src/app/latest-books-carousel.tsx, src/app/store-image.tsx, src/app/categories/[slug]/page.tsx, src/app/categories/[slug]/category-art.tsx, src/app/categories/[slug]/category-books.tsx, src/app/products/page.tsx, src/app/products/[slug]/page.tsx, src/app/products/[slug]/order-form.tsx, src/app/offers/page.tsx, src/app/orders/page.tsx, src/app/wishlist/saved-books.tsx, src/app/privacy/page.tsx, src/app/terms/page.tsx, src/app/globals.css, src/app/responsive.css.
- Admin and orders — src/lib/supabase/admin.ts, src/app/admin/page.tsx, src/app/admin/[section]/page.tsx, src/app/admin/analytics.tsx, src/app/admin/catalogue-action.ts, src/app/admin/workspace.tsx, src/app/admin/loading.tsx, src/app/admin/shell.tsx, src/app/admin/category-image-uploader.tsx, src/app/admin/forgot-password/recovery-form.tsx, src/app/api/orders/route.ts.
- Database and report — supabase/migrations/0006_production_reliability.sql, supabase/migrations/0007_admin_metrics.sql, PERFORMANCE_REPORT.md.
## Follow-up fix for saved product media

The admin editor now previews the saved cover, banners and gallery and marks linked PDFs as attached. Saving an existing book updates the row and sends asset columns only for selected replacements. The form displays the database error and keeps the entered values when a save fails.

Apply supabase/migrations/0008_allow_legacy_product_edits.sql after the previous migrations. It lets administrators repair a previously published book one file at a time and still requires the cover, sample, paid PDF and WhatsApp configuration when publishing a book. Existing asset links and product records are preserved. The PostgreSQL regression fixture tested ordinary edits, cover replacement, invalid PDF replacement, incomplete publication and successful repair.