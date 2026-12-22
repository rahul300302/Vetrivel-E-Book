# Vetrivel-EBook storefront and sample reader

The public storefront uses existing cover images and banners. The book model in `src/app/bound-book.tsx` uses CSS perspective with separate cover, page block and rear board surfaces. The hero stops rotating when the reader opens, when offscreen, or when reduced motion is enabled. The storefront theme lives in `src/app/atelier.css`. The illustrated homepage and mobile category rail use `src/app/spotlight.css`.

## Reading a sample

Use Read sample on the hero, the book icon on a card, or Preview sample pages on the product page or order dialog. For a specific language, choose it on the product page or in the order dialog before opening the preview. The selection survives closing the reader. On a narrow display swipe horizontally. On desktop use the arrows or keyboard. Zoom shows a single scrollable page. The PDF link in the toolbar remains available for the browser's native viewer, text selection and assistive tools. The canvas itself has page labels and no selectable text layer.

The existing sample API still checks publication and signs the requested sample. The hero query converts the sample path to a boolean on the server. The reader does not use the paid file bucket. No migration, checkout change or new API route is required.

## Performance and maintenance

The PDF renderer and its matching worker are loaded on demand. The reader draws one or two PDF pages at a time with a raster budget of 3.2 million pixels per page. During a turn the two sides of the sheet are projected in strips around the gutter. The animation stops on close or resize, and reduced motion switches pages directly. No animation engine or external document viewer is required.

The production build reported 119 kB first-load JavaScript for the homepage. This is a Next.js build estimate. Image sizes, network conditions and PDF complexity will affect actual load times.

## Homepage refinement

The cover sits beside full-colour artwork. The mobile category row scrolls horizontally, and View all opens the full directory. The updated hero was checked at 14 widths between 320 and 1920 px. [Phone](.next-ui-review/design-phone0.jpg) · [Desktop](.next-ui-review/design-1366.jpg)

## Results

The production build, TypeScript check and six catalogue and order tests passed. The Chrome reader test passed with both Tamil and English sample PDFs. A separate storefront sweep covered the home carousel, all 13 categories, product listings and details, search, offers, saved books, legal pages and public admin screens at 11 widths from 320 to 1920 px. It logged no horizontal page overflow, console errors or mismatched catalogue rows. Three manual carousel transitions kept the hero height, category position and main action position fixed at each width. Chrome also verified the hover effect, wishlist persistence, variant price switch and availability enquiry. No production order or database change was made.

## Verification

Use the existing install and Vercel workflow with the checked-in npm lockfile. Testing used Node 24 and Chrome on Windows. PDF.js 6.5.438 declares Node 22.13 or newer on the 22.x line, or Node 24 and up. Run the following from the project root.

```
npm run lint
node --test tests/catalogue.test.cjs
npm run build
npm run start -- --port 3078 --hostname 127.0.0.1
```

With the local server running, execute this command from a second terminal.

```
node tests/reader.browser.cjs http://127.0.0.1:3078
```

Set `CHROME_PATH` if Chrome is installed elsewhere. The browser test expects a multi-page featured sample and a bilingual first catalogue item with an English sample. It uses a dedicated browser profile and sends no orders. It checks delayed worker loading, page turns, arrow keys, zoom, touch swipes, reduced motion, the return to the order dialog and the reader layout across 12 viewports. The [local screenshot gallery](.next-ui-review/bookstore.html) is stored outside version control.

Physical iOS and Android devices, Safari and Firefox were not tested. Before publishing, check PDF availability and cross-origin redirects on a Vercel preview. The full PDF link provides a fallback when a browser does not support the interactive renderer.

## Design references

- [Stripe Press](https://press.stripe.com/) informed the staging of individual editions.
- [Codrops hardcover study](https://tympanus.net/codrops/2013/07/11/animated-books-with-css-3d-transforms/) informed the layered cover construction.
- [Open Library's BookReader](https://openlibrary.org/dev/docs/bookreader) and [DearFlip page modes](https://joomla.dearflip.com/demo/64-page-modes-single-double) informed the responsive reading controls.
- [PDF.js examples](https://mozilla.github.io/pdf.js/examples/) informed the worker and canvas rendering.
- [MDN accessibility media queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using_for_accessibility) informed reduced-motion handling.
