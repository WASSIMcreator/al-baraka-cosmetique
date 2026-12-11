# AL BARAKA · Google Apps Script Deploy Guide

Single source of truth for **all** AL BARAKA landing pages: [`backend/Code.gs`](./Code.gs).

Live Web App URL (kept unchanged when deploying a New Version):
```
https://script.google.com/macros/s/AKfycbw9bqHm5sMdjRlY6XCopMk5S5Fnhsn74mLirwllox8x_ef28kxWh0Ja46yyI-K9q96yYA/exec
```

---

## 5-Step Deployment Checklist

### Step 1 — Open Google Apps Script
1. Open your **AL BARAKA Orders** Google Sheet.
2. Go to **Extensions → Apps Script**.

### Step 2 — Paste `backend/Code.gs`
1. Open [`backend/Code.gs`](./Code.gs) and copy the entire file.
2. In Apps Script, select all code in `Code.gs` and replace it with the copied contents.
3. Click **Save** (`Ctrl+S`).
   - *Note:* If you previously added `BathroomCodSolutions.gs` as a separate file, delete it so there are no duplicate function names — `backend/Code.gs` already includes Bathroom, Collagène, Mélatonine, Packs, and the generic `Other_Orders` fallback.
   - If you have `TelegramNotify.js`, you may keep it or rely directly on `TG_BOT_TOKEN` + `TG_CHAT_ID` in Script Properties (`notifyTelegram_` supports both automatically).

### Step 3 — Verify Script Properties
Go to **Project Settings (gear icon) → Script Properties → Edit script properties** and verify:

| Property | Required? | Purpose |
| :--- | :---: | :--- |
| `TG_BOT_TOKEN` | **Yes** | Telegram Bot token from `@BotFather` (enables instant order alerts for ALL products) |
| `TG_CHAT_ID` | **Yes** | Your Telegram chat or group ID (e.g. `123456789` or `-100...`) |
| `MO_API_KEY` | **Yes** | COD Marque Online Merchant API Bearer token (Collagène + city list) |
| `META_CAPI_TOKEN` | **Yes** | Meta Conversions API token for Pixel `4547426528828820` |
| `COD_SOLUTIONS_API_KEY` | Optional | COD Solutions API key (for `bathroom` orders) |
| `MEL_PRODUCT_ID` | Optional | Marque Online product UUID to auto-forward `melatonine` orders |
| `BUNDLE_PRODUCT_ID` | Optional | Marque Online product UUID to auto-forward `bundle` orders |
| `SLEEP_VITC_PRODUCT_ID` | Optional | Marque Online product UUID to auto-forward `sleep_vitc_pack` orders |
| `META_TEST_EVENT_CODE` | Optional | Set only while testing Meta Events Manager; delete to go live |

Click **Save script properties**.

*(Optional quick test in Editor)*: Select `testTelegram` in the top dropdown and click **Run** — you should receive a test message on Telegram immediately.

### Step 4 — Deploy a New Version (Keep the Same `/exec` URL!)
1. Click **Deploy → Manage deployments** (top right).
2. Click the **Edit (pencil icon)** next to your active Web App deployment.
3. Under **Version**, select **New version** (description e.g. `v2.0.0 unified backend + Telegram`).
4. Ensure **Execute as:** `Me` and **Who has access:** `Anyone`.
5. Click **Deploy**.

> **Important:** Never create a brand-new deployment unless you want a new URL — always edit the existing deployment and choose **New version** so all live landing pages stay connected automatically.

### Step 5 — Verify Live Health Check (1-Click Test)
Open this URL in your browser:
```
https://script.google.com/macros/s/AKfycbw9bqHm5sMdjRlY6XCopMk5S5Fnhsn74mLirwllox8x_ef28kxWh0Ja46yyI-K9q96yYA/exec?action=health
```

Expected response (no secrets are ever exposed):
```json
{
  "ok": true,
  "service": "al-baraka-cod-backend",
  "version": "2.0.0",
  "hasMoKey": true,
  "hasMetaToken": true,
  "metaTestMode": false,
  "hasTelegram": true,
  "telegramMode": "script_properties",
  "hasCodSolutionsKey": true,
  "supportedProducts": [
    "collagene",
    "melatonine",
    "bundle",
    "sleep_vitc_pack",
    "bathroom",
    "* (Other_Orders generic fallback)"
  ]
}
```

If `hasTelegram` is `false`, double-check `TG_BOT_TOKEN` and `TG_CHAT_ID` in **Step 3** (no extra spaces).

---

## Troubleshooting Telegram & Orders
- Every order row now records its Telegram delivery result in the **`TG_Status`** (or **`tg_status`** on `Commandes Collagène`) column:
  - `OK` or `OK (TelegramNotify)` → Telegram delivered.
  - `SKIP (no TG_BOT_TOKEN/TG_CHAT_ID)` → Add both Script Properties in Step 3.
  - `ERR 400` / `ERR 401` → Invalid `TG_CHAT_ID` or `TG_BOT_TOKEN` (make sure you sent `/start` to your bot first).
- **Zero-Loss Guarantee:** Orders are always written to the Google Sheet **first** under `LockService` before Marque Online, COD Solutions, Meta CAPI, or Telegram are called.
