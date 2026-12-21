# Vetrivel-EBook implementation and release checks

## Catalogue and orders

The storefront treated each product row as a book. The published catalogue had 52 rows. Grouping found 25 pairs and two standalone books. Identity uses primary category and an exact language-suffixed slug that agrees with the language field. Two legacy Tamil slugs are mapped explicitly in `src/lib/books.ts`. Ambiguous groups stay separate. Moving an edition to a different primary category or renaming a paired slug can split the group. Use additional categories for cross-listing. For new books, create one product and set the language of the attached PDF.

Existing IDs and slugs remain valid. Cards and wishlists use the Tamil record when both exist. Both IDs participate in reviews and saved-book lookup. The admin product list groups before filtering and pagination. Edit Book shows Tamil and English sample uploads together. Legacy edition settings inside the editor retain access to each paid file and price. Paired records use their own sample paths. The two records save sequentially and the editor reports a partial save if the second update fails. The admin list now reads all matching rows in batches to keep editions together. This will need server-side grouping if the catalogue grows substantially. Public reads retain the configured Supabase row limit.

The old order route accepted only a product ID. The shared form now asks for an edition, changes price, discount, pages and sample, and passes the displayed price for server verification. The server checks publication, edition and price, stores the edition ID and language in the title snapshot, and keeps the request ID retry guard. Missing editions and missing paid file references generate an enquiry without inserting an order. A stored reference does not prove every paid file is readable. Private objects were not downloaded.

## Interface

Carousel content previously expanded a minimum height. The track now has a viewport-dependent slide height and reserved text rows. The cover ratio, clamped captions and bottom actions are shared across listings. Category badges have reserved room. Empty categories omit filters. The header synchronizes active links and closes the mobile menu on navigation and Escape. The footer retains its existing branding and legal content. Page padding accounts for the fixed navigation and safe area.

Search previously used literal substrings. It now normalizes Unicode and checks both editions and spelling aliases. The offers page uses the request-cached catalogue for markdowns, eliminating one product query. Product details now read the catalogue to locate siblings. No bundle-size or speed improvement was measured.

## Release sequence

1. Apply `supabase/migrations/0010_additional_categories.sql` after 0009 using the Supabase SQL editor or your existing migration process. It adds an empty UUID array under existing product RLS. There is no backfill. The code falls back to primary categories without the column. Additional category IDs have no foreign key and deleted category IDs no longer match an active category.
2. Apply `supabase/migrations/0011_alternate_sample.sql` after 0010 for optional second-language previews on a single product. It keeps the existing sample column and validates alternate files in the private samples bucket. In staging, test one product creation and editing, file uploads, an extra category, authenticated admin tables and payment verification. Select Children's Stories for Little Tales only if the store wants that assignment. No live assignments changed.
3. Run `npm.cmd run lint`, `node --test tests/catalogue.test.cjs` and `npm.cmd run build`. The local .env now sets NEXT_DIST_DIR=.next. Leave production configuration unchanged.
4. Use the existing Vercel preview workflow. Test a real-device handoff without sending and a staging payment and download before promoting the reviewed revision. Roll back by redeploying the prior application if required. The extra column can stay in place.

## Scope and evidence

The project lint command runs TypeScript with --noEmit. There was no separate lint engine or existing package test script. The six Node tests passed, including the order route against an in-memory database. The production build succeeded. No real order, payment, message or deployment was made.

Chrome viewport checks covered 320×568, 360×800, 375×812, 390×844, 412×915, 768×1024, 1024×768, 1280×800, 1366×768, 1440×900 and 1920×1080. The legacy URL sweep ran on the first build. The revised build checked home, catalogue, 13 categories, offers, wishlist, Little Tales, search, legal pages, missing page, login, forgot password, reset password and the products login redirect. /orders redirects to the configured external WhatsApp site. The external page is outside storefront layout coverage.

The final sweep logged no storefront horizontal overflow, browser exceptions, console errors or All Books row mismatches. Manual slide changes kept category offsets stable at every width. At 360 px, three automatic slides kept the category top at 504 px. A simulated cover error kept the same 224 px image slot. All Books showed 27 cards, Offers showed 24, and Ganesha and விநாயகர் each found one book.

The dialog, missing selection warning, Escape, saved-book persistence and removal, Nagamma ₹21/₹31 switch and the English enquiry on a Tamil-only title passed. Both Little Tales sample routes returned signed redirects followed by PDF range responses. An invalid paid download token returned 404. No authenticated dashboard audit, live upload, valid paid token, native WhatsApp handoff, physical iPhone or Android testing was performed. The migration was not executed.

[Local screenshot comparison](.next-ui-review/comparison.html) and [mobile dialog](.next-ui-review/dialog.png) are in the ignored QA directory. They stay local.

## Files

New files include the shared product card, grouping and search helpers, message builder, migration, tests and this report.

- `src/app/admin/analytics.tsx`
- `src/app/admin/page.tsx`
- `src/app/admin/workspace.tsx`
- `src/app/api/orders/route.ts`
- `src/app/categories/[slug]/category-books.tsx`
- `src/app/categories/[slug]/page.tsx`
- `src/app/latest-books-carousel.tsx`
- `src/app/layout.tsx`
- `src/app/mobile-bottom-navigation.tsx`
- `src/app/offers/page.tsx`
- `src/app/page.tsx`
- `src/app/products/[slug]/order-form.tsx`
- `src/app/products/[slug]/page.tsx`
- `src/app/products/page.tsx`
- `src/app/responsive.css`
- `src/app/wishlist/bookmark-button.tsx`
- `src/app/wishlist/saved-books.tsx`
- `src/lib/supabase.ts`
- `src/app/product-card.tsx`
- `src/lib/books.ts`
- `src/lib/whatsapp.ts`
- `supabase/migrations/0010_additional_categories.sql`
- `tests/catalogue.test.cjs`
- `STOREFRONT_QA.md`
