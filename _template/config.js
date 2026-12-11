/**
 * ============================================================================
 * AL BARAKA / marque online — Landing Page Configuration
 * ============================================================================
 * Copy the entire `_template/` folder to a new product folder (e.g. `omega3/`),
 * then edit ONLY the values below + your images in `./assets/` and the
 * `<!-- EDIT HERE -->` blocks in `index.html`.
 *
 * Loaded BEFORE `../shared/cod-engine.js` by `index.html`.
 * Zero-loss guarantee: even if you don't register `product` in `backend/Code.gs`
 * yet, orders are automatically saved to Google Sheets + sent to Telegram!
 * ============================================================================
 */
window.ALB_CONFIG = {
  // 1. Unique product key sent to Google Apps Script (lowercase_snake_case, no spaces)
  product: 'new_product_pack',

  // 2. Meta Pixel / CAPI content ID (lowercase-kebab-case)
  contentId: 'new-product-pack',

  // 3. Product display name (used in Meta Pixel events & order metadata)
  name: 'Pack Produit Exemple — marque online · AL BARAKA',

  // 4. WhatsApp number in international format without "+" or spaces
  whatsapp: '212706828446',

  // 5. Meta Pixel Dataset ID (AL BARAKA Main Dataset)
  metaPixel: '1521469313162842',

  // 6. Canonical Google Apps Script Web App URL (do not change unless redeployed)
  script: 'https://script.google.com/macros/s/AKfycbw9bqHm5sMdjRlY6XCopMk5S5Fnhsn74mLirwllox8x_ef28kxWh0Ja46yyI-K9q96yYA/exec',

  // 7. Offers / Packs (keys MUST match data-q / input[name="q"] values in index.html)
  packs: {
    1: {
      q: 1,
      label: '1 Pack (عرض البداية)',
      price: 199
    },
    2: {
      q: 2,
      label: '2 Packs (عرض التوفير)',
      price: 349
    }
  },

  // 8. Default WhatsApp message for header/footer/FAQ/floating help buttons
  defaultWaMsg: 'سلام، بغيت نعرف كثر أو نطلب عرض marque online · AL BARAKA (199 درهم · توصيل مجاني)'
};
