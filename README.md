# AL BARAKA · marque online — Operations Manual

High-converting RTL Arabic COD landing pages hosted on **GitHub Pages**, powered by a shared zero-dependency checkout engine (`shared/cod-engine.js`) and a single zero-loss **Google Apps Script** order pipeline (`backend/Code.gs` → Google Sheets + Telegram + Meta CAPI + Marque Online / COD Solutions).

---

## 1. Live Landing Pages & Folder Map

Base URL: `https://wassimcreator.github.io/al-baraka-cosmetique/`

| Folder | Product / Offer | Live URL | `product` Key | Prices (MAD) | Google Sheet / Flow |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`pack/`** | Pack Beauté & Sommeil (Collagène + Mélatonine Gummies) | [`/pack/`](https://wassimcreator.github.io/al-baraka-cosmetique/pack/) | `bundle` | **279 DH** (1 Pack) / **500 DH** (2 Packs) | `Pack_Collagene_Melatonine_Orders` · Sheets + Telegram + CAPI + Marque Online |
| **`pack-sleep-vitc/`** | Pack Sommeil & Énergie (Sleep Melatonin 10mg + Vitamine C) | [`/pack-sleep-vitc/`](https://wassimcreator.github.io/al-baraka-cosmetique/pack-sleep-vitc/) | `sleep_vitc_pack` | **239 DH** (1 Pack) / **429 DH** (2 Packs) | `Pack_Sleep_VitC_Orders` · Sheets + Telegram + CAPI + Marque Online |
| **`collagene/`** | Collagène Gummies | [`/collagene/`](https://wassimcreator.github.io/al-baraka-cosmetique/collagene/) | `collagene` | **195 DH** (1) / **350 DH** (2) | `Commandes Collagène` · Sheets + Telegram + CAPI + Marque Online |
| **`melatonine/`** | Mélatonine Gummies | [`/melatonine/`](https://wassimcreator.github.io/al-baraka-cosmetique/melatonine/) | `melatonine` | **195 DH** (1) / **350 DH** (2) | `Melatonine_Orders` · Sheets + Telegram + CAPI + Marque Online |
| **`bathroom/`** | AL BARAKA ELECTRO — Pack التعقيم الذكي للحمام (2 في 1) | [`/bathroom/`](https://wassimcreator.github.io/al-baraka-cosmetique/bathroom/) | `bathroom` | **249 DH** | `Bathroom_Orders` · Sheets + Telegram + CAPI + COD Solutions |
| **`/`** (root) | Boutique AL BARAKA + FOCUS | [`/`](https://wassimcreator.github.io/al-baraka-cosmetique/) | — | **199 / 349 / 479 DH** | WhatsApp COD |
| **`hormones/`** | Hormones Féminines (60 كبسولة) | [`/hormones/`](https://wassimcreator.github.io/al-baraka-cosmetique/hormones/) | — | **180 DH** | WhatsApp COD |
| **`toux/`** | Pack سيروب الكحة + Arrêter de fumer | [`/toux/`](https://wassimcreator.github.io/al-baraka-cosmetique/toux/) | — | **229 DH** | WhatsApp COD |

### Core Architecture Folders

| Folder | Purpose |
| :--- | :--- |
| **`_template/`** | Copy-paste starter kit (`config.js`, `index.html`, `styles.css`) for launching any new COD product page in 5 minutes. |
| **`shared/`** | Reusable checkout engine (`shared/cod-engine.js`) — phone normalization, 80+ Moroccan city autocomplete, 1x auto-retry, WhatsApp fallback, honeypot, and deduplicated Meta Pixel `Lead` + `Purchase` tracking. |
| **`backend/`** | Canonical Google Apps Script (`backend/Code.gs`) and step-by-step deployment guide ([`backend/DEPLOY_GUIDE.md`](./backend/DEPLOY_GUIDE.md)). |
| **`_ads/`** | Ad creatives, videos, and ad copy/captions. |

---

## 2. 5-Minute Checklist: Launching a New Product Landing Page

Every new product landing page uses `_template/` + `../shared/cod-engine.js` so you never have to touch checkout JS again.

### Step 1 — Copy `_template/`
Duplicate the `_template/` folder and rename it to a clean lowercase slug (e.g. `omega3/` or `pack-moringa/`).

### Step 2 — Edit `<new-folder>/config.js`
Update `window.ALB_CONFIG` (single source of truth for pricing, WhatsApp, Meta Pixel, and Apps Script routing):
- `product`: unique `snake_case` key (e.g. `'omega3_pack'`)
- `contentId`: `kebab-case` Meta catalog ID (e.g. `'omega3-pack'`)
- `name`: display name for Meta Pixel & orders
- `packs`: exact prices & labels for `1` and `2` (must match the radio cards in `index.html`)
- `whatsapp`: `212706828446` (or product-specific number)
- `metaPixel`: `1521469313162842` (or campaign dataset ID)
- `defaultWaMsg`: prefilled Arabic WhatsApp help message

### Step 3 — Add Product Images
Create `<new-folder>/assets/` and add:
- `hero.jpg` (main product visual, ~1024×720)
- `thumb.jpg` (square thumbnail for order summary box, ~160×160)
- `benefit-1.jpg` and `benefit-2.jpg` (640×640 cards)
- `label-back.jpg` *(optional — uncomment inside `#composition` in `index.html`)*

### Step 4 — Customize Copy & Theme
- Open `<new-folder>/index.html` and search for **`<!-- EDIT HERE`** to update:
  - `<title>`, `<meta description>`, and Open Graph URLs/images
  - Hero headline, subtitle, price block, and CTA price
  - Benefits cards, ONSSA badge number, composition table rows, offer cards, usage steps, and FAQs
- *(Optional)* Open `<new-folder>/styles.css` and swap the `:root` CSS variables at the top (3 ready-made brand presets are included in comments).

### Step 5 — Push Live & Test
1. Commit and push to `main` — GitHub Pages publishes to `https://wassimcreator.github.io/al-baraka-cosmetique/<new-folder>/` within ~60 seconds.
2. Submit a test order with a real Moroccan phone format (`06...`) and confirm:
   - Inline Thank-You card appears
   - Row lands in Google Sheets
   - Telegram alert arrives immediately

### Step 6 — Optional Apps Script Registration (Zero-Loss Guarantee)
> **Guaranteed zero lost orders:** Even if you do **not** touch Google Apps Script, `backend/Code.gs` automatically routes any unknown `product` key to a safe fallback Sheet (with `LockService` protection) using `pack_name` & `price` from `config.js` and **always fires a Telegram alert**.

Only register the new `product` key in `backend/Code.gs` when you want:
- A dedicated Google Sheet tab name, or
- Automatic syncing to a specific Marque Online product ID.

---

## 3. Backend, Google Apps Script & Telegram Alerts

All COD landing pages POST to the single canonical Apps Script Web App (`backend/Code.gs`).

- **Deployment & Script Properties Guide:** See **[`backend/DEPLOY_GUIDE.md`](./backend/DEPLOY_GUIDE.md)** for the exact 5-step process to deploy updates, configure `TG_BOT_TOKEN`, `TG_CHAT_ID`, `MO_API_KEY`, and `META_CAPI_TOKEN`, and verify Telegram delivery.
- **1-Click Health Check:** Open the Web App URL with `?action=health` in your browser to verify that Telegram, Marque Online, and Meta CAPI properties are active (never exposes secrets):
  ```text
  https://script.google.com/macros/s/AKfycbw9bqHm5sMdjRlY6XCopMk5S5Fnhsn74mLirwllox8x_ef28kxWh0Ja46yyI-K9q96yYA/exec?action=health
  ```
- **Standardized Order Payload (`shared/cod-engine.js` → `backend/Code.gs`):**
  `product`, `pack_name`, `price`, `q`, `id`, `event_id`, `purchase_event_id`, `nom`, `tel`, `ville`, `adresse`, `src`, `alb_hp_url`, `fbp`, `fbc`, `event_source_url`, `user_agent`.
