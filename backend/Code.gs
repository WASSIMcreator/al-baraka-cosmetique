/**
 * =====================================================================================
 * AL BARAKA · Canonical Multi-Product COD Backend (Google Apps Script)
 * Single Source of Truth: backend/Code.gs
 * =====================================================================================
 *
 * Supported products (routed via JSON payload `product` field):
 *   - 'collagene' (or omitted) -> "Commandes Collagène"             (195 / 350 DH · Marque Online + CAPI + Telegram)
 *   - 'melatonine'             -> "Melatonine_Orders"               (195 / 350 DH · optional MO via MEL_PRODUCT_ID + CAPI + Telegram)
 *   - 'bundle'                 -> "Pack_Collagene_Melatonine_Orders" (279 / 500 DH · optional MO via BUNDLE_PRODUCT_ID + CAPI + Telegram)
 *   - 'sleep_vitc_pack'        -> "Pack_Sleep_VitC_Orders"          (239 / 429 DH · optional MO via SLEEP_VITC_PRODUCT_ID + CAPI + Telegram)
 *   - 'bathroom'               -> "Bathroom_Orders"                 (178/198/249/399 DH · COD Solutions + CAPI + Telegram)
 *   - 'confort_maman'          -> "Confort_Maman_Orders"            (199 / 329 DH · CAPI + Telegram · 3-field COD)
 *   - ANY other `product` key  -> "Other_Orders"                    (client pack_name & price · CAPI + Telegram · zero lost orders!)
 *
 * Zero-Loss Architecture:
 *   1. Sheet-first guaranteed backup (LockService protected) BEFORE any external API call.
 *   2. Moroccan phone validation (05/06/07/+212), uniform honeypot (`hp` / `alb_hp_url` / `website_url`)
 *      SPAM? logging, and per-phone (6h) + hourly rate-limit LIMITE logging.
 *   3. Meta Conversions API (Pixel 4547426528828820):
 *      - New order (doPost)             -> LEAD only (deduped via shared event_id).
 *      - Status set to Confirmé / Livré -> PURCHASE once per row (handleStatusEdit).
 *   4. Unified Telegram alerts (`notifyTelegram_`):
 *      - Uses `sendTelegramMsgAlbaraka_` if TelegramNotify.js is present, with automatic fallback
 *        to Script Properties `TG_BOT_TOKEN` + `TG_CHAT_ID`.
 *      - Delivery status is logged to the Sheet (`TG_Status` / `tg_status`) and console — never silent.
 *   5. 1-click Health Check: GET `<WEB_APP_URL>?action=health` (returns boolean config status, zero secrets).
 */

var BACKEND_VERSION = '2.4.0';

// =====================================================================================
// 1. GLOBAL CONFIGURATION
// =====================================================================================
var API = 'https://api.codmarqueonline.ma/api/merchant-api';
var PRODUCT_ID = '2d07949a-cfb2-4710-91c4-1f41ddd29e5c'; // كولاجين بحري Collagène Marin 25 gommes
var PRICES = { 1: 195, 2: 350 };                        // server-authoritative pricing (Collagène)
var SHEET_NAME = 'Commandes Collagène';
// CAPI_Status (column 12) = last Meta answer for the row. On rows made by the OLD script it starts
// with "OK": that old script already sent a Purchase at order time, so those rows never send another.
var HEAD = ['Date', 'Réf', 'Nom', 'Téléphone', 'Ville', 'Adresse', 'Boîtes', 'Total DH', 'Source', 'Marque Online', 'Détail', 'CAPI_Status'];
// Tracking columns, added after the last used column when missing (existing columns never move).
var TRACK_COLS = ['external_reference', 'statut', 'fbp', 'fbc', 'user_agent', 'event_source_url', 'lead_sent', 'purchase_sent', 'purchase_sent_at', 'tg_status'];

// Melatonine Gummies configuration
var MEL_SHEET_NAME = 'Melatonine_Orders';
var MEL_PRICES = { 1: 195, 2: 350 };
var MEL_HEAD = [
  'Timestamp', 'Full Name', 'Phone', 'City', 'Offer/Pack', 'Price', 'Status', 'Source/Notes',
  'Address', 'Ref', 'CAPI_Status', 'external_reference', 'fbp', 'fbc', 'user_agent',
  'event_source_url', 'lead_sent', 'purchase_sent', 'purchase_sent_at', 'TG_Status'
];
var MEL_DEFAULT_SOURCE_URL = 'https://wassimcreator.github.io/al-baraka-cosmetique/melatonine/';

// Duo Packs configuration
var PACK_GUMMIES_SHEET = 'Pack_Collagene_Melatonine_Orders';
var PACK_SLEEP_VITC_SHEET = 'Pack_Sleep_VitC_Orders';
var PACK_CONFIGS = {
  bundle: {
    sheetName: PACK_GUMMIES_SHEET,
    prices: { 1: 279, 2: 500 },
    refPrefix: 'ALB-PACK-',
    contentId: 'pack-collagene-melatonine',
    contentName: 'Pack Beauté & Sommeil (Collagène + Mélatonine Gummies)',
    label1: '1 Pack (كولاجين + ميلاتونين غوميز)',
    label2: '2 Packs (2 كولاجين + 2 ميلاتونين غوميز)',
    tgTitle: '✨ NOUVELLE COMMANDE PACK COLLAGÈNE + MÉLATONINE',
    moProp: 'BUNDLE_PRODUCT_ID',
    defaultUrl: 'https://wassimcreator.github.io/al-baraka-cosmetique/pack/'
  },
  sleep_vitc_pack: {
    sheetName: PACK_SLEEP_VITC_SHEET,
    prices: { 1: 239, 2: 429 },
    refPrefix: 'ALB-SLV-',
    contentId: 'pack-sleep-melatonine-vitc',
    contentName: 'Pack Sommeil & Énergie (Sleep Melatonin 10mg + Vitamine C)',
    label1: '1 Pack (Sleep Melatonin + Vitamine C)',
    label2: '2 Packs (2 Sleep Melatonin + 2 Vitamine C)',
    tgTitle: '🌙 NOUVELLE COMMANDE PACK SLEEP MELATONIN + VIT C',
    moProp: 'SLEEP_VITC_PRODUCT_ID',
    moRef: 'PRD-J5MLZU8J',
    defaultUrl: 'https://wassimcreator.github.io/al-baraka-cosmetique/pack-sleep-vitc/'
  }
};

// Confort Maman™ 3-in-1 Maternity Support Belt configuration
var CONFORT_MAMAN_SHEET = 'Confort_Maman_Orders';
var CONFORT_MAMAN_PRICES = { 1: 199, 2: 329 };
var CONFORT_MAMAN_DEFAULT_SOURCE_URL = 'https://wassimcreator.github.io/confort-maman/';
var CONFORT_MAMAN_DEFAULT_SIZE_NOTE = 'مقاس قابل للتعديل بالـ Velcro (3–10 أشهر وبعد الولادة)';
// Isolated TajerCOD Google Sheet (privacy-first: zero site URLs, zero other products)
var TAJERCOD_CM_SHEET_ID = '1CoWPUmZzD2TsmOqy5_ymYh05b8krqfNQa1uHwRcQZMs';
var TAJERCOD_CM_TAB_NAME = 'orders';
var TAJERCOD_CM_SKU = 'ceinture-de-grossesse';

// Future-proof generic fallback sheet
var OTHER_SHEET_NAME = 'Other_Orders';
var OTHER_HEAD = [
  'Timestamp', 'Full Name', 'Phone', 'City', 'Offer/Pack', 'Price', 'Status', 'Source/Notes',
  'Address', 'Ref', 'CAPI_Status', 'external_reference', 'fbp', 'fbc', 'user_agent',
  'event_source_url', 'lead_sent', 'purchase_sent', 'purchase_sent_at', 'TG_Status', 'Product'
];

// Bathroom UV Bundle (AL BARAKA ELECTRO · COD Solutions)
var COD_SOLUTIONS_URL = 'https://apis.codsolutions.ma/api/v1/seller-api/orders';
var SKU_TOILET = '67600A8445DAE';
var SKU_TOOTHBRUSH = '676C9D93CA278';
var BATH_SHEET_NAME = 'Bathroom_Orders';
var BATH_DEFAULT_SOURCE_URL = 'https://wassimcreator.github.io/al-baraka-cosmetique/bathroom/';
var BATH_HEAD = [
  'Timestamp', 'Full Name', 'Phone', 'City', 'Offer/Pack', 'Price', 'Status', 'Source/Notes',
  'Address', 'Ref', 'CAPI_Status', 'external_reference', 'fbp', 'fbc', 'user_agent',
  'event_source_url', 'lead_sent', 'purchase_sent', 'purchase_sent_at', 'COD_Solutions_Status', 'TG_Status'
];
var BATH_PACKS = {
  pack_1: { name: 'معقم وعاء المرحاض الذكي (بوحدو)', total: 178, qty: 1 },
  pack_2: { name: 'معقم فرش الأسنان وموزع المعجون (بوحدو)', total: 198, qty: 1 },
  pack_3: { name: 'الباقة الكاملة للتعقيم الذكي (2 في 1: معقم الفرش + معقم المرحاض)', total: 249, qty: 2 },
  pack_4: { name: 'باقة العائلة (لـ 2 حمامات: 2 معقم فرش + 2 معقم مرحاض)', total: 399, qty: 4 }
};

// Statuses, Rate Limits & Meta CAPI
var PURCHASE_STATUTS = ['confirmé', 'confirme', 'livré', 'livre'];
var CAPI_EVENTS = ['Lead', 'Purchase'];
var STATUTS = ['Nouveau', 'Confirmé', 'Expédié', 'Livré', 'Retour', 'Annulé'];
var MAX_PER_PHONE = 999999; // anti-spam phone block disabled (never block real customers or owner tests)
var MAX_PER_HOUR = 999999;  // hourly cap disabled (zero dropped/blocked orders)
var META_PIXEL_ID = '4547426528828820';
var DZ_META_PIXEL_ID = '1521469313162842';
var META_GRAPH_VER = 'v21.0';
var DEFAULT_SOURCE_URL = 'https://wassimcreator.github.io/al-baraka-cosmetique/collagene/';

// Arabic -> Marque Online Latin city aliases (top Moroccan cities + common spellings)
var AR_CITIES = {
  'الدار البيضاء': 'CASABLANCA', 'دار البيضاء': 'CASABLANCA', 'كازا': 'CASABLANCA', 'كازابلانكا': 'CASABLANCA',
  'الرباط': 'RABAT', 'رباط': 'RABAT',
  'سلا': 'SALE', 'سلا الجديدة': 'SALA AL JADIDA',
  'طنجة': 'TANGER', 'طنجه': 'TANGER',
  'مراكش': 'MARRAKECH',
  'فاس': 'FES',
  'مكناس': 'MEKNES',
  'اكادير': 'AGADIR', 'اڭادير': 'AGADIR', 'اغادير': 'AGADIR',
  'وجدة': 'OUJDA', 'وجده': 'OUJDA',
  'القنيطرة': 'KENITRA', 'قنيطرة': 'KENITRA', 'القنيطره': 'KENITRA', 'قنيطره': 'KENITRA',
  'تطوان': 'TETOUAN',
  'المحمدية': 'MOHAMMEDIA', 'محمدية': 'MOHAMMEDIA', 'المحمديه': 'MOHAMMEDIA',
  'اسفي': 'SAFI', 'اصفي': 'SAFI',
  'الجديدة': 'EL JADIDA', 'جديدة': 'EL JADIDA', 'الجديده': 'EL JADIDA',
  'بني ملال': 'BENI MELLAL',
  'الناظور': 'NADOR', 'ناظور': 'NADOR', 'الناضور': 'NADOR', 'ناضور': 'NADOR',
  'تازة': 'TAZA', 'تازه': 'TAZA',
  'سطات': 'SETTAT',
  'برشيد': 'BERRECHID',
  'خريبكة': 'KHOURIBGA', 'خريبكه': 'KHOURIBGA', 'خريبڭة': 'KHOURIBGA',
  'العيون': 'LAAYOUNE', 'عيون': 'LAAYOUNE',
  'الداخلة': 'DAKHLA', 'داخلة': 'DAKHLA', 'الداخله': 'DAKHLA',
  'العرائش': 'LARACHE', 'عرائش': 'LARACHE',
  'القصر الكبير': 'KSAR EL KEBIR', 'قصر الكبير': 'KSAR EL KEBIR',
  'الحسيمة': 'AL HOCEIMA', 'حسيمة': 'AL HOCEIMA', 'الحسيمه': 'AL HOCEIMA',
  'تارودانت': 'TAROUDANT',
  'انزكان': 'INEZGANE', 'انزڭان': 'INEZGANE',
  'ايت ملول': 'AIT MELLOUL',
  'تمارة': 'TEMARA', 'تماره': 'TEMARA',
  'الصويرة': 'ESSAOUIRA', 'صويرة': 'ESSAOUIRA', 'الصويره': 'ESSAOUIRA',
  'ورزازات': 'OUARZAZATE',
  'الراشيدية': 'ERRACHIDIA', 'راشيدية': 'ERRACHIDIA', 'الرشيدية': 'ERRACHIDIA', 'الراشيديه': 'ERRACHIDIA',
  'كلميم': 'GUELMIM', 'ڭلميم': 'GUELMIM',
  'تيزنيت': 'TIZNIT', 'تزنيت': 'TIZNIT',
  'شفشاون': 'CHEFCHAOUEN', 'الشاون': 'CHEFCHAOUEN', 'شاون': 'CHEFCHAOUEN',
  'تاوريرت': 'TAOURIRT',
  'بركان': 'BERKANE',
  'سيدي قاسم': 'SIDI KACEM',
  'سيدي سليمان': 'SIDI SLIMANE',
  'اليوسفية': 'YOUSSOUFIA', 'يوسفية': 'YOUSSOUFIA', 'اليوسفيه': 'YOUSSOUFIA',
  'بن جرير': 'BENGUERIR', 'بنجرير': 'BENGUERIR', 'بن ڭرير': 'BENGUERIR',
  'قلعة السراغنة': 'EL KELAA DES SRAGHNA', 'قلعه السراغنه': 'EL KELAA DES SRAGHNA',
  'خنيفرة': 'KHENIFRA', 'خنيفره': 'KHENIFRA',
  'الفقيه بن صالح': 'FQUIH BEN SALAH', 'فقيه بن صالح': 'FQUIH BEN SALAH',
  'سيدي بنور': 'SIDI BENNOUR',
  'اولاد تايمة': 'OULAD TEIMA', 'ولاد تايمة': 'OULAD TEIMA', 'اولاد تايمه': 'OULAD TEIMA',
  'تيفلت': 'TIFLET',
  'الخميسات': 'KHEMISSET', 'خميسات': 'KHEMISSET',
  'افران': 'IFRANE',
  'ازرو': 'AZROU',
  'صفرو': 'SEFROU',
  'وزان': 'OUAZZANE',
  'الفنيدق': 'FNIDEQ', 'فنيدق': 'FNIDEQ',
  'المضيق': 'MDIQ', 'مضيق': 'MDIQ',
  'مرتيل': 'MARTIL',
  'اصيلة': 'ASILAH', 'اصيله': 'ASILAH',
  'بوزنيقة': 'BOUZNIKA', 'بوزنيقه': 'BOUZNIKA',
  'الصخيرات': 'SKHIRAT', 'صخيرات': 'SKHIRAT',
  'بنسليمان': 'BENSLIMANE',
  'السمارة': 'SMARA', 'سمارة': 'SMARA', 'السماره': 'SMARA',
  'طانطان': 'TAN TAN', 'طان طان': 'TAN TAN',
  'زاكورة': 'ZAGORA', 'زاڭورة': 'ZAGORA', 'زاكوره': 'ZAGORA',
  'تنغير': 'TINGHIR',
  'ميدلت': 'MIDELT',
  'جرسيف': 'GUERCIF', 'ڭرسيف': 'GUERCIF',
  'الدريوش': 'DRIOUCH', 'دريوش': 'DRIOUCH',
  'العروي': 'EL AROUI', 'عروي': 'EL AROUI',
  'ازمور': 'AZEMMOUR',
  'وادي زم': 'OUED ZEM', 'واد زم': 'OUED ZEM',
  'ابي الجعد': 'BEJAAD', 'بجعد': 'BEJAAD',
  'ازيلال': 'AZILAL',
  'دمنات': 'DEMNATE',
  'شيشاوة': 'CHICHAOUA', 'شيشاوه': 'CHICHAOUA',
  'بيوكرى': 'BIOUGRA', 'بيوڭرى': 'BIOUGRA', 'بيوكري': 'BIOUGRA',
  'الدشيرة': 'DCHEIRA', 'دشيرة': 'DCHEIRA',
  'بوسكورة': 'BOUSKOURA', 'بوسكوره': 'BOUSKOURA',
  'دار بوعزة': 'DAR BOUAZZA', 'دار بوعزه': 'DAR BOUAZZA',
  'سوق الاربعاء': 'SOUK EL ARBAA',
  'سيدي يحيى الغرب': 'SIDI YAHYA EL GHARB', 'سيدي يحيي الغرب': 'SIDI YAHYA EL GHARB'
};

// =====================================================================================
// 2. HTTP ENTRY POINTS (doGet & doPost)
// =====================================================================================
function doGet(e) {
  var action = (e && e.parameter && String(e.parameter.action || '').toLowerCase()) || '';
  if (action === 'cities') {
    return out({ ok: true, cities: cities_().map(function (c) { return c.name; }) });
  }
  if (action === 'health') {
    return out(getHealthStatus_());
  }
  if (action === 'resolve_products') {
    var dbg = {};
    var svId = resolveMoProductId_(PACK_CONFIGS.sleep_vitc_pack.moProp, PACK_CONFIGS.sleep_vitc_pack.moRef, dbg);
    return out({
      ok: true,
      sleep_vitc_pack: {
        ref: PACK_CONFIGS.sleep_vitc_pack.moRef,
        resolved: !!svId,
        prices: PACK_CONFIGS.sleep_vitc_pack.prices,
        debug: dbg
      }
    });
  }
  return out({ ok: true, version: BACKEND_VERSION });
}

function doPost(e) {
  var o = null;
  var raw = (e && e.postData && e.postData.contents) || '';
  if (raw && raw.trim().charAt(0) === '{') {
    try {
      o = JSON.parse(raw);
    } catch (_) {
      o = null;
    }
  }
  if (!o && e && e.parameter && Object.keys(e.parameter).length > 0) {
    o = e.parameter;
  }
  if (!o) {
    try {
      o = JSON.parse(raw || '{}');
    } catch (_) {
      return out({ ok: false, error: 'bad json' });
    }
  }
  var prod = String(o.product || '').trim().toLowerCase();

  // Explicit routing for all known products
  if (!prod || prod === 'collagene') {
    return handleCollagenePost_(o);
  }
  if (prod === 'melatonine') {
    return handleMelatoninePost_(o);
  }
  if (prod === 'bundle' || prod === 'sleep_vitc_pack') {
    return handlePackPost_(o, prod);
  }
  if (prod === 'bathroom') {
    return handleBathroomPost_(o);
  }
  if (prod === 'confort_maman') {
    return handleConfortMamanPost_(o);
  }

  // Future-proof generic fallback: NEVER drop or misroute unknown future products to Collagène
  return handleGenericPost_(o, prod);
}

function getHealthStatus_() {
  var props = PropertiesService.getScriptProperties();
  var hasMoKey = !!String(props.getProperty('MO_API_KEY') || '').trim();
  var hasMetaToken = !!String(props.getProperty('META_CAPI_TOKEN') || '').trim();
  var hasDzMetaToken = !!String(props.getProperty('DZ_META_CAPI_TOKEN') || '').trim();
  var hasMetaTest = !!String(props.getProperty('META_TEST_EVENT_CODE') || '').trim();
  var hasCodSolutionsKey = !!String(props.getProperty('COD_SOLUTIONS_API_KEY') || '').trim();
  var hasTgFn = (typeof sendTelegramMsgAlbaraka_ === 'function');
  var hasTgProps = !!(
    String(props.getProperty('TG_BOT_TOKEN') || props.getProperty('TELEGRAM_BOT_TOKEN') || '').trim() &&
    String(props.getProperty('TG_CHAT_ID') || props.getProperty('TELEGRAM_CHAT_ID') || '').trim()
  );
  var hasTelegram = hasTgFn || hasTgProps;
  var tgMode = hasTgFn ? (hasTgProps ? 'TelegramNotify.js+script_properties' : 'TelegramNotify.js')
    : (hasTgProps ? 'script_properties' : 'not_configured');

  return {
    ok: true,
    service: 'al-baraka-cod-backend',
    version: BACKEND_VERSION,
    timestamp: new Date().toISOString(),
    hasMoKey: hasMoKey,
    hasMetaToken: hasMetaToken,
    hasDzMetaToken: hasDzMetaToken,
    metaTestMode: hasMetaTest,
    hasTelegram: hasTelegram,
    telegramMode: tgMode,
    hasCodSolutionsKey: hasCodSolutionsKey,
    hasTajerCodConfortMaman: !!String(props.getProperty('TAJERCOD_CM_SHEET_ID') || TAJERCOD_CM_SHEET_ID || '').trim(),
    optionalProductIds: {
      melatonine: !!String(props.getProperty('MEL_PRODUCT_ID') || '').trim(),
      bundle: !!String(props.getProperty('BUNDLE_PRODUCT_ID') || '').trim(),
      sleep_vitc_pack: !!String(props.getProperty('SLEEP_VITC_PRODUCT_ID') || '').trim()
    },
    supportedProducts: [
      'collagene',
      'melatonine',
      'bundle',
      'sleep_vitc_pack',
      'bathroom',
      'confort_maman',
      '* (Other_Orders generic fallback)'
    ]
  };
}

// =====================================================================================
// 3. UNIFIED TELEGRAM NOTIFICATION HELPER (Never silent on failure)
// =====================================================================================
function notifyTelegram_(msg) {
  var fnErr = '';
  // 1) Try companion TelegramNotify.js helper if present
  if (typeof sendTelegramMsgAlbaraka_ === 'function') {
    try {
      sendTelegramMsgAlbaraka_(msg);
      return { ok: true, via: 'TelegramNotify.js', status: 'OK (TelegramNotify)' };
    } catch (e) {
      fnErr = String(e || 'error').slice(0, 120);
      console.warn('sendTelegramMsgAlbaraka_ failed, falling back to Script Properties: ' + fnErr);
    }
  }

  // 2) Direct Bot API via Script Properties (TG_BOT_TOKEN + TG_CHAT_ID)
  var p = PropertiesService.getScriptProperties();
  var token = (p.getProperty('TG_BOT_TOKEN') || p.getProperty('TELEGRAM_BOT_TOKEN') || '').trim();
  var chatId = (p.getProperty('TG_CHAT_ID') || p.getProperty('TELEGRAM_CHAT_ID') || '').trim();
  if (!token || !chatId) {
    var skipMsg = fnErr
      ? 'ERR TelegramNotify (' + fnErr + ') & no TG_BOT_TOKEN/TG_CHAT_ID'
      : 'SKIP (no TG_BOT_TOKEN/TG_CHAT_ID)';
    console.warn('Telegram not sent: ' + skipMsg);
    return { ok: false, via: 'none', status: skipMsg };
  }

  try {
    var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify({ chat_id: chatId, text: msg })
    });
    var code = res.getResponseCode();
    var body = res.getContentText();
    var parsedOk = false;
    try { parsedOk = JSON.parse(body).ok === true; } catch (_) {}
    if (code >= 200 && code < 300 && parsedOk) {
      return { ok: true, via: 'bot_api', status: 'OK' };
    }
    var errText = 'ERR ' + code + ': ' + String(body || '').slice(0, 140);
    console.error('Telegram API error: ' + errText);
    return { ok: false, via: 'bot_api', status: errText };
  } catch (netErr) {
    var netMsg = 'ERR NET: ' + String(netErr || '').slice(0, 140);
    console.error('Telegram network error: ' + netMsg);
    return { ok: false, via: 'bot_api', status: netMsg };
  }
}

function isHoneypot_(o) {
  // Disabled: mobile browsers (Chrome/Samsung/iOS Password & Address Autofill) frequently
  // populate hidden inputs, which previously caused orders to be logged as SPAM? without Telegram.
  return false;
}

// =====================================================================================
// 4. COLLAGÈNE MARIN ORDER HANDLER -> "Commandes Collagène"
// =====================================================================================
function handleCollagenePost_(o) {
  var nom = clean_(o.nom || o.full_name, 80);
  var phone = normPhone_(o.tel || o.phone);
  var ville = clean_(o.ville || o.city, 60);
  var adresse = clean_(o.adresse || o.address, 200) || ville;
  var src = clean_(o.src, 120);
  var q = o.q == 2 ? 2 : 1;
  var total = PRICES[q];
  var rawId = String(o.id || '').replace(/[^\w-]/g, '').slice(0, 30);
  var ref = 'ALB-' + (rawId || ('auto_' + Date.now().toString(36)));
  var eventId = clean_(o.event_id, 80).replace(/[^\w-]/g, '') || ('lead_' + ref);
  var fbp = clean_(o.fbp, 120), fbc = clean_(o.fbc, 300);
  var userAgent = clean_(o.user_agent || o.client_user_agent, 500);
  var sourceUrl = clean_(o.event_source_url, 500) || DEFAULT_SOURCE_URL;

  // Honeypot triggered: log to Sheet as SPAM? (never silently lose a real autofilled order), skip MO, CAPI & Telegram
  if (isHoneypot_(o)) {
    try {
      var hpLock = LockService.getScriptLock();
      if (hpLock.tryLock(10000)) {
        try {
          sheet_().appendRow([new Date(), ref || 'ALB-hp', safe_(nom), "'" + phone.local, safe_(ville), safe_(adresse), q, total, safe_(src), 'SPAM?', 'Honeypot rempli (à vérifier)', 'SKIP (honeypot)']);
        } finally { hpLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: true });
  }

  if (nom.length < 1 || !phone.valid || !ville) {
    return out({ ok: false, error: 'missing fields' });
  }

  var cache = CacheService.getScriptCache();
  var done = cache.get('ref:' + ref);
  if (done) return out({ ok: true, order: done, dedup: true });

  // Rate limits: per normalized phone (6h) + global hourly safety cap (log as LIMITE so no order is lost)
  var phoneKey = 'tel:' + phone.e164;
  var hourKey = 'hr:' + Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyyMMddHH');
  var nPhone = +(cache.get(phoneKey) || 0);
  var nHour = +(cache.get(hourKey) || 0);
  if (nPhone >= MAX_PER_PHONE || nHour >= MAX_PER_HOUR) {
    var limitErr = nPhone >= MAX_PER_PHONE ? 'too many' : 'too many orders this hour';
    try {
      var limLock = LockService.getScriptLock();
      if (limLock.tryLock(10000)) {
        try {
          sheet_().appendRow([new Date(), ref, safe_(nom), "'" + phone.local, safe_(ville), safe_(adresse), q, total, safe_(src), 'LIMITE', limitErr, 'SKIP (limite)']);
        } finally { limLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: false, error: limitErr });
  }
  cache.put(phoneKey, String(nPhone + 1), 21600);
  cache.put(hourKey, String(nHour + 1), 3600);

  // Resolve Marque Online city safely (never throw)
  var city = null;
  try { city = findCity_(ville); } catch (_) { city = null; }
  var displayCity = city ? city.name : ville;

  // 1) GUARANTEED BACKUP FIRST: write the row to Google Sheet BEFORE any external call
  var rowIndex = 0;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out({ ok: false, error: 'busy' });
  try {
    var sh = sheet_();
    sh.appendRow([new Date(), ref, safe_(nom), "'" + phone.local, safe_(displayCity), safe_(adresse), q, total, safe_(src), 'EN COURS', '', '']);
    rowIndex = sh.getLastRow();
    try {
      var c = trackCols_(sh);
      sh.getRange(rowIndex, c.statut).setDataValidation(statutRule_()).setValue('Nouveau');
      setCells_(sh, rowIndex, c, {
        external_reference: ref, fbp: safe_(fbp), fbc: safe_(fbc), user_agent: safe_(userAgent),
        event_source_url: safe_(sourceUrl), lead_sent: false, purchase_sent: false, tg_status: 'PENDING'
      });
    } catch (trackErr) { console.warn('collagene tracking columns: ' + trackErr); }
  } finally {
    lock.releaseLock();
  }

  // 2) Send order to COD Marque Online (wrapped in try/catch so a timeout/network error never loses the row)
  var status = '', detail = '', orderNumber = '';
  if (key_()) {
    try {
      var res = UrlFetchApp.fetch(API + '/orders', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + key_() },
        payload: JSON.stringify({
          externalReference: ref, fullName: nom, phoneNumber: phone.local, city: displayCity || ville,
          address: adresse, customerAmount: total, requiresConfirmation: true,
          note: (q === 2 ? 'Offre 2 boîtes = 350 DH' : '1 boîte = 195 DH') + (src ? ' · ' + src : ''),
          items: [{ productId: PRODUCT_ID, quantity: q }]
        })
      });
      var code = res.getResponseCode(), body = res.getContentText();
      if (code >= 200 && code < 300) {
        try { orderNumber = JSON.parse(body).orderNumber || 'OK'; } catch (_) { orderNumber = 'OK'; }
        status = 'ENVOYÉE';
        detail = orderNumber;
      } else {
        status = 'ERREUR ' + code;
        detail = String(body || '').slice(0, 400);
      }
    } catch (err) {
      status = 'ERREUR RÉSEAU';
      detail = String(err || '').slice(0, 400);
    }
  } else {
    status = 'SHEET ONLY';
    detail = 'MO_API_KEY manquante';
  }

  // 3) Server-side LEAD to Meta CAPI (same event_id as browser Lead)
  var lead = sendCapi_('Lead', {
    eventId: eventId, externalId: ref, nom: nom, phoneE164: phone.e164, city: displayCity, q: q, total: total,
    fbp: fbp, fbc: fbc, userAgent: userAgent, sourceUrl: sourceUrl,
    contentId: 'collagene-25',
    contentName: 'Collagène marin · 25 gommes'
  });

  // 4) Instant Telegram alert (unified helper; status logged to Sheet)
  var tg = { ok: false, status: 'ERR' };
  try {
    var tgColMsg =
      '💗 NOUVELLE COMMANDE COLLAGÈNE MARIN\n\n' +
      '👤 Nom: ' + nom + '\n' +
      '📞 Tél: ' + phone.local + '\n' +
      '📍 Ville: ' + (displayCity || ville) + (adresse ? ' (' + adresse + ')' : '') + '\n' +
      '📦 Offre: ' + (q === 2 ? '2 Boîtes Collagène' : '1 Boîte Collagène') + ' — 💰 ' + total + ' DH\n' +
      '🚚 Marque Online: ' + (status || 'N/A') + (orderNumber ? ' (' + orderNumber + ')' : '') + '\n' +
      '📲 Source: ' + (src || 'Direct') + '\n' +
      '🔖 Réf: ' + ref;
    tg = notifyTelegram_(tgColMsg);
  } catch (tgErr) {
    tg = { ok: false, status: 'ERR: ' + String(tgErr).slice(0, 120) };
    console.warn('collagene telegram: ' + tgErr);
  }

  // 5) Update the exact Sheet row with Marque Online + CAPI + Telegram status
  if (rowIndex > 1) {
    var lock2 = LockService.getScriptLock();
    try {
      if (!lock2.tryLock(20000)) throw new Error('lock2 busy');
      var sh2 = sheet_();
      if (String(sh2.getRange(rowIndex, 2).getValue()) !== ref) rowIndex = findRow_(sh2, ref);
      if (rowIndex > 1) {
        sh2.getRange(rowIndex, 10, 1, 3).setValues([[status, detail, 'Lead ' + lead.text]]);
        setCells_(sh2, rowIndex, trackCols_(sh2), { lead_sent: lead.ok, tg_status: tg.status });
      }
    } catch (rowErr) {
      console.warn('collagene row update: ' + rowErr);
    } finally {
      try { lock2.releaseLock(); } catch (_) {}
    }
  }

  cache.put('ref:' + ref, orderNumber || status, 21600);
  return out({ ok: true, order: orderNumber || ref, sheet: SHEET_NAME, sent: status === 'ENVOYÉE', capi: lead.ok, telegram: tg.ok });
}

// =====================================================================================
// 5. MÉLATONINE GUMMIES ORDER HANDLER -> "Melatonine_Orders"
// =====================================================================================
function handleMelatoninePost_(o) {
  var nom = clean_(o.nom || o.full_name, 80);
  var phone = normPhone_(o.tel || o.phone);
  var ville = clean_(o.ville || o.city, 60);
  var adresse = clean_(o.adresse || o.address, 200) || ville;
  var src = clean_(o.src, 120);
  var q = o.q == 2 ? 2 : 1;
  var total = MEL_PRICES[q];
  var offerLabel = q === 2 ? '2 Boîtes · Mélatonine Gummies' : '1 Boîte · Mélatonine Gummies';
  var rawId = String(o.id || '').replace(/[^\w-]/g, '').slice(0, 30);
  var ref = 'ALB-MEL-' + (rawId || ('auto_' + Date.now().toString(36)));
  var eventId = clean_(o.event_id, 80).replace(/[^\w-]/g, '') || ('lead_' + ref);
  var fbp = clean_(o.fbp, 120), fbc = clean_(o.fbc, 300);
  var userAgent = clean_(o.user_agent || o.client_user_agent, 500);
  var sourceUrl = clean_(o.event_source_url, 500) || MEL_DEFAULT_SOURCE_URL;
  var notesParts = [];
  if (src) notesParts.push('UTM: ' + src);
  if (adresse) notesParts.push('Adresse: ' + adresse);
  var sourceNotes = notesParts.join(' | ') || 'Direct';

  // Honeypot triggered
  if (isHoneypot_(o)) {
    try {
      var hpLock = LockService.getScriptLock();
      if (hpLock.tryLock(10000)) {
        try {
          melSheet_().appendRow([
            new Date(), safe_(nom), "'" + phone.local, safe_(ville), offerLabel, total, 'SPAM?',
            'Honeypot rempli (à vérifier) | ' + sourceNotes, safe_(adresse), ref || 'ALB-MEL-hp',
            'SKIP (honeypot)', ref || 'ALB-MEL-hp', '', '', '', safe_(sourceUrl), false, false, '', 'SKIP (honeypot)'
          ]);
        } finally { hpLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: true });
  }

  if (nom.length < 1 || !phone.valid || !ville) {
    return out({ ok: false, error: 'missing fields' });
  }

  var cache = CacheService.getScriptCache();
  var done = cache.get('ref:' + ref);
  if (done) return out({ ok: true, order: done, dedup: true });

  // Rate limits
  var phoneKey = 'tel:mel:' + phone.e164;
  var hourKey = 'hr:mel:' + Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyyMMddHH');
  var nPhone = +(cache.get(phoneKey) || 0);
  var nHour = +(cache.get(hourKey) || 0);
  if (nPhone >= MAX_PER_PHONE || nHour >= MAX_PER_HOUR) {
    var limitErr = nPhone >= MAX_PER_PHONE ? 'too many' : 'too many orders this hour';
    try {
      var limLock = LockService.getScriptLock();
      if (limLock.tryLock(10000)) {
        try {
          melSheet_().appendRow([
            new Date(), safe_(nom), "'" + phone.local, safe_(ville), offerLabel, total, 'LIMITE',
            limitErr + ' | ' + sourceNotes, safe_(adresse), ref, 'SKIP (limite)',
            ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'SKIP (limite)'
          ]);
        } finally { limLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: false, error: limitErr });
  }
  cache.put(phoneKey, String(nPhone + 1), 21600);
  cache.put(hourKey, String(nHour + 1), 3600);

  var city = null;
  try { city = findCity_(ville); } catch (_) { city = null; }
  var displayCity = city ? city.name : ville;

  // 1) GUARANTEED BACKUP FIRST: write row to "Melatonine_Orders" BEFORE any external call
  var rowIndex = 0;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out({ ok: false, error: 'busy' });
  try {
    var sh = melSheet_();
    sh.appendRow([
      new Date(), safe_(nom), "'" + phone.local, safe_(displayCity), offerLabel, total,
      'Nouveau', safe_(sourceNotes), safe_(adresse), ref, '',
      ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'PENDING'
    ]);
    rowIndex = sh.getLastRow();
    try { sh.getRange(rowIndex, 7).setDataValidation(statutRule_()); } catch (valErr) { console.warn('mel validation: ' + valErr); }
  } finally {
    lock.releaseLock();
  }

  // 2) Optional COD Marque Online submission (when MEL_PRODUCT_ID is configured)
  var moOrderNumber = '', moNote = '';
  var melProductId = (PropertiesService.getScriptProperties().getProperty('MEL_PRODUCT_ID') || '').trim();
  if (melProductId && key_()) {
    try {
      var res = UrlFetchApp.fetch(API + '/orders', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + key_() },
        payload: JSON.stringify({
          externalReference: ref, fullName: nom, phoneNumber: phone.local, city: displayCity || ville,
          address: adresse, customerAmount: total, requiresConfirmation: true,
          note: (q === 2 ? 'Offre 2 boîtes = 350 DH' : '1 boîte = 195 DH') + (src ? ' · ' + src : ''),
          items: [{ productId: melProductId, quantity: q }]
        })
      });
      var code = res.getResponseCode(), body = res.getContentText();
      if (code >= 200 && code < 300) {
        try { moOrderNumber = JSON.parse(body).orderNumber || 'OK'; } catch (_) { moOrderNumber = 'OK'; }
        moNote = 'MO: ' + moOrderNumber;
      } else {
        moNote = 'MO ERR ' + code;
      }
    } catch (moErr) {
      moNote = 'MO ERR RÉSEAU';
    }
  }

  // 3) Server-side LEAD to Meta CAPI
  var lead = sendCapi_('Lead', {
    eventId: eventId, externalId: ref, nom: nom, phoneE164: phone.e164, city: displayCity, q: q, total: total,
    fbp: fbp, fbc: fbc, userAgent: userAgent, sourceUrl: sourceUrl,
    contentId: 'melatonine-gummies',
    contentName: 'Mélatonine Gummies · Sommeil & Récupération'
  });

  // 4) Instant Telegram alert via unified notifyTelegram_
  var tg = { ok: false, status: 'ERR' };
  try {
    var tgMsg =
      '🌙 NOUVELLE COMMANDE MÉLATONINE GUMMIES\n\n' +
      '👤 Nom: ' + nom + '\n' +
      '📞 Tél: ' + phone.local + '\n' +
      '📍 Ville: ' + displayCity + ' (' + adresse + ')\n' +
      '📦 Offre: ' + offerLabel + ' — 💰 ' + total + ' DH\n' +
      '🔖 Réf: ' + ref + '\n' +
      '📲 Source: ' + (src || 'Direct') +
      (moNote ? '\n🚚 ' + moNote : '');
    tg = notifyTelegram_(tgMsg);
    if (tg.ok && rowIndex > 1) {
      PropertiesService.getScriptProperties().setProperty('LAST_TG_ROW_MEL', String(rowIndex));
    }
  } catch (tgErr) {
    tg = { ok: false, status: 'ERR: ' + String(tgErr).slice(0, 120) };
    console.warn('mel telegram: ' + tgErr);
  }

  // 5) Update exact row with CAPI + optional MO + Telegram status
  if (rowIndex > 1) {
    var lock2 = LockService.getScriptLock();
    try {
      if (!lock2.tryLock(20000)) throw new Error('lock2 busy');
      var sh2 = melSheet_();
      if (String(sh2.getRange(rowIndex, 10).getValue()) !== ref) rowIndex = findRowInCol_(sh2, 10, ref);
      if (rowIndex > 1) {
        if (moNote) sh2.getRange(rowIndex, 8).setValue(safe_(moNote + ' | ' + sourceNotes));
        sh2.getRange(rowIndex, 11).setValue('Lead ' + lead.text);
        sh2.getRange(rowIndex, 17).setValue(lead.ok);
        sh2.getRange(rowIndex, ensureCol_(sh2, 'TG_Status')).setValue(tg.status);
      }
    } catch (rowErr) {
      console.warn('mel row update: ' + rowErr);
    } finally {
      try { lock2.releaseLock(); } catch (_) {}
    }
  }

  cache.put('ref:' + ref, moOrderNumber || 'OK', 21600);
  return out({ ok: true, order: moOrderNumber || ref, sheet: MEL_SHEET_NAME, capi: lead.ok, telegram: tg.ok });
}

// =====================================================================================
// 6. DUO PACKS ORDER HANDLER ('bundle' & 'sleep_vitc_pack')
// =====================================================================================
function handlePackPost_(o, prodKey) {
  var cfg = PACK_CONFIGS[prodKey] || PACK_CONFIGS.bundle;
  var nom = clean_(o.nom || o.full_name, 80);
  var phone = normPhone_(o.tel || o.phone);
  var ville = clean_(o.ville || o.city, 60);
  var adresse = clean_(o.adresse || o.address, 200) || ville;
  var src = clean_(o.src, 120);
  var q = o.q == 2 ? 2 : 1;
  var total = cfg.prices[q];
  var offerLabel = q === 2 ? cfg.label2 : cfg.label1;
  var rawId = String(o.id || '').replace(/[^\w-]/g, '').slice(0, 30);
  var ref = cfg.refPrefix + (rawId || ('auto_' + Date.now().toString(36)));
  var eventId = clean_(o.event_id, 80).replace(/[^\w-]/g, '') || ('lead_' + ref);
  var fbp = clean_(o.fbp, 120), fbc = clean_(o.fbc, 300);
  var userAgent = clean_(o.user_agent || o.client_user_agent, 500);
  var sourceUrl = clean_(o.event_source_url, 500) || cfg.defaultUrl;
  var sourceNotes = src || 'Direct';

  if (isHoneypot_(o)) {
    try {
      var hpLock = LockService.getScriptLock();
      if (hpLock.tryLock(10000)) {
        try {
          packSheet_(cfg.sheetName).appendRow([
            new Date(), safe_(nom), "'" + phone.local, safe_(ville), offerLabel, total,
            'SPAM?', 'Honeypot rempli (à vérifier) | ' + sourceNotes, safe_(adresse), ref || (cfg.refPrefix + 'hp'),
            'SKIP (honeypot)', ref, '', '', '', safe_(sourceUrl), false, false, '', 'SKIP (honeypot)'
          ]);
        } finally { hpLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: true });
  }

  if (nom.length < 1 || !phone.valid || !ville) {
    return out({ ok: false, error: 'missing fields' });
  }

  var cache = CacheService.getScriptCache();
  var done = cache.get('ref:' + ref);
  if (done) return out({ ok: true, order: done, dedup: true });

  var phoneKey = 'tel:' + prodKey + ':' + phone.e164;
  var hourKey = 'hr:' + prodKey + ':' + Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyyMMddHH');
  var nPhone = +(cache.get(phoneKey) || 0);
  var nHour = +(cache.get(hourKey) || 0);
  if (nPhone >= MAX_PER_PHONE || nHour >= MAX_PER_HOUR) {
    var limitErr = nPhone >= MAX_PER_PHONE ? 'too many' : 'too many orders this hour';
    try {
      var limLock = LockService.getScriptLock();
      if (limLock.tryLock(10000)) {
        try {
          packSheet_(cfg.sheetName).appendRow([
            new Date(), safe_(nom), "'" + phone.local, safe_(ville), offerLabel, total,
            'LIMITE', limitErr + ' | ' + sourceNotes, safe_(adresse), ref, 'SKIP (limite)',
            ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'SKIP (limite)'
          ]);
        } finally { limLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: false, error: limitErr });
  }
  cache.put(phoneKey, String(nPhone + 1), 21600);
  cache.put(hourKey, String(nHour + 1), 3600);

  var city = null;
  try { city = findCity_(ville); } catch (_) { city = null; }
  var displayCity = city ? city.name : ville;

  // 1) Sheet-first guaranteed backup
  var rowIndex = 0;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out({ ok: false, error: 'busy' });
  try {
    var sh = packSheet_(cfg.sheetName);
    sh.appendRow([
      new Date(), safe_(nom), "'" + phone.local, safe_(displayCity), offerLabel, total,
      'Nouveau', safe_(sourceNotes), safe_(adresse), ref, '',
      ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'PENDING'
    ]);
    rowIndex = sh.getLastRow();
    try { sh.getRange(rowIndex, 7).setDataValidation(statutRule_()); } catch (_) {}
  } finally {
    lock.releaseLock();
  }

  // 2) COD Marque Online forwarding (auto-resolves UUID from moRef e.g. PRD-J5MLZU8J & caches in Script Properties)
  var moStatus = 'SHEET ONLY', moOrderNumber = '';
  var moProdId = resolveMoProductId_(cfg.moProp, cfg.moRef);
  if (moProdId && key_()) {
    try {
      var res = UrlFetchApp.fetch(API + '/orders', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + key_() },
        payload: JSON.stringify({
          externalReference: ref, fullName: nom, phoneNumber: phone.local,
          city: displayCity || ville, address: adresse, customerAmount: total,
          requiresConfirmation: true,
          note: offerLabel + ' = ' + total + ' DH' + (src ? ' · ' + src : ''),
          items: [{ productId: moProdId, quantity: q }]
        })
      });
      var code = res.getResponseCode(), body = res.getContentText();
      if (code >= 200 && code < 300) {
        try { moOrderNumber = JSON.parse(body).orderNumber || 'OK'; } catch (_) { moOrderNumber = 'OK'; }
        moStatus = 'ENVOYÉE (' + moOrderNumber + ')';
      } else {
        moStatus = 'ERREUR ' + code;
      }
    } catch (err) {
      moStatus = 'ERREUR RÉSEAU';
    }
  }

  // 3) Server-side Meta CAPI Lead + instant Purchase on Pixel 1521469313162842 (deduped via event_id & purchase_event_id)
  var packPurEventId = clean_(o.purchase_event_id, 80).replace(/[^\w-]/g, '') || ('pur_' + (rawId || ref));
  var isPackTest = isTestOrder_(o, nom, src);
  var packCapiBase = {
    pixelId: DZ_META_PIXEL_ID,
    externalId: ref, nom: nom, phoneE164: phone.e164,
    city: displayCity, q: q, total: total, fbp: fbp, fbc: fbc,
    userAgent: userAgent, sourceUrl: sourceUrl,
    contentId: cfg.contentId, contentName: cfg.contentName
  };
  var lead = isPackTest
    ? { ok: false, text: 'SKIP (test order)' }
    : sendCapi_('Lead', Object.assign({ eventId: eventId }, packCapiBase));
  var purchase = isPackTest
    ? { ok: false, text: 'SKIP (test order)' }
    : sendCapi_('Purchase', Object.assign({ eventId: packPurEventId }, packCapiBase));

  // 4) Instant Telegram alert via unified notifyTelegram_
  var tg = { ok: false, status: 'ERR' };
  try {
    var tgMsg =
      cfg.tgTitle + '\n\n' +
      '👤 Nom: ' + nom + '\n' +
      '📞 Tél: ' + phone.local + '\n' +
      '📍 Ville: ' + (displayCity || ville) + (adresse ? ' (' + adresse + ')' : '') + '\n' +
      '📦 Offre: ' + offerLabel + ' — 💰 ' + total + ' DH\n' +
      '🚚 Marque Online: ' + moStatus + '\n' +
      '📲 Source: ' + (src || 'Direct') + '\n' +
      '🔖 Réf: ' + ref;
    tg = notifyTelegram_(tgMsg);
  } catch (tgErr) {
    tg = { ok: false, status: 'ERR: ' + String(tgErr).slice(0, 120) };
    console.warn('pack telegram: ' + tgErr);
  }

  // 5) Update Sheet row with CAPI + MO + Telegram status
  if (rowIndex > 1) {
    var lock2 = LockService.getScriptLock();
    try {
      if (lock2.tryLock(20000)) {
        var sh2 = packSheet_(cfg.sheetName);
        if (String(sh2.getRange(rowIndex, 10).getValue()) !== ref) rowIndex = findRowInCol_(sh2, 10, ref);
        if (rowIndex > 1) {
          if (moStatus !== 'SHEET ONLY') sh2.getRange(rowIndex, 8).setValue(safe_('MO: ' + moStatus + ' | ' + sourceNotes));
          sh2.getRange(rowIndex, 11).setValue('Lead ' + lead.text + ' | Purchase ' + purchase.text);
          sh2.getRange(rowIndex, 17).setValue(lead.ok);
          if (purchase.ok) {
            sh2.getRange(rowIndex, 18).setValue(true);
            sh2.getRange(rowIndex, 19).setValue(new Date());
          }
          sh2.getRange(rowIndex, ensureCol_(sh2, 'TG_Status')).setValue(tg.status);
        }
      }
    } catch (rowErr) {
      console.warn('pack row update: ' + rowErr);
    } finally {
      try { lock2.releaseLock(); } catch (_) {}
    }
  }

  cache.put('ref:' + ref, moOrderNumber || ref, 21600);
  return out({ ok: true, order: moOrderNumber || ref, sheet: cfg.sheetName, capi: lead.ok, telegram: tg.ok });
}

// =====================================================================================
// 7. BATHROOM UV BUNDLE ORDER HANDLER -> "Bathroom_Orders" (COD Solutions)
// =====================================================================================
function getCodSolutionsConfig_() {
  var props = PropertiesService.getScriptProperties();
  return {
    apiKey: (props.getProperty('COD_SOLUTIONS_API_KEY') || '').trim(),
    skuToilet: (props.getProperty('SKU_TOILET') || SKU_TOILET || '').trim(),
    skuToothbrush: (props.getProperty('SKU_TOOTHBRUSH') || SKU_TOOTHBRUSH || '').trim()
  };
}

function toTitleCaseCity_(str) {
  return String(str || '').toLowerCase().replace(/\b\w/g, function (ch) { return ch.toUpperCase(); });
}

function normalizeCityForCodSolutions_(rawCity) {
  var cleaned = clean_(rawCity, 60);
  if (!cleaned) return '';
  var normAr = normAr_(cleaned);
  var noAl = normAr.replace(/^ال/, '');
  var mapped = AR_CITIES[normAr] || AR_CITIES[noAl] || '';
  if (mapped) return toTitleCaseCity_(mapped);
  return cleaned;
}

function sendToCodSolutions_(order) {
  var cfg = getCodSolutionsConfig_();
  if (!cfg.apiKey || !cfg.skuToilet || !cfg.skuToothbrush) {
    return { ok: false, status: 0, skipped: true, body: 'COD_SOLUTIONS_API_KEY missing in Script Properties' };
  }

  var items = [];
  switch (order.pack_id) {
    case 'pack_1':
      items = [{ product_sku: cfg.skuToilet, quantity: 1, total_price: Number(order.total_price) || 178 }];
      break;
    case 'pack_2':
      items = [{ product_sku: cfg.skuToothbrush, quantity: 1, total_price: Number(order.total_price) || 198 }];
      break;
    case 'pack_3':
      items = [
        { product_sku: cfg.skuToothbrush, quantity: 1, total_price: 139 },
        { product_sku: cfg.skuToilet, quantity: 1, total_price: 110 }
      ];
      break;
    case 'pack_4':
      items = [
        { product_sku: cfg.skuToothbrush, quantity: 2, total_price: 219 },
        { product_sku: cfg.skuToilet, quantity: 2, total_price: 180 }
      ];
      break;
    default:
      throw new Error('Unknown pack_id: ' + order.pack_id);
  }

  var frenchCity = normalizeCityForCodSolutions_(order.city);
  var payload = {
    recipient_name: String(order.full_name || '').trim().slice(0, 255),
    recipient_phone: String(order.phone || '').trim().slice(0, 15),
    recipient_address: String(order.address || frenchCity || '').trim(),
    city_name: frenchCity.slice(0, 240),
    seller_note: 'AL BARAKA ELECTRO - ' + (order.pack_name || order.pack_id),
    items: items
  };

  var response = UrlFetchApp.fetch(COD_SOLUTIONS_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'X-API-Key': cfg.apiKey, 'Accept': 'application/json' },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  var code = response.getResponseCode();
  var body = response.getContentText();
  return { ok: code >= 200 && code < 300, status: code, body: body };
}

function handleBathroomPost_(o) {
  var fullName = clean_(o.full_name || o.nom, 80);
  var phone = normPhone_(o.phone || o.tel);
  var rawCity = clean_(o.city || o.ville, 60);
  var city = normalizeCityForCodSolutions_(rawCity);
  var address = clean_(o.address || o.adresse, 200) || city;
  var src = clean_(o.src, 120);
  var packId = String(o.pack_id || 'pack_3').trim();
  var packInfo = BATH_PACKS[packId] || BATH_PACKS.pack_3;
  var total = packInfo.total;
  var offerLabel = packInfo.name;

  var rawId = String(o.id || '').replace(/[^\w-]/g, '').slice(0, 30);
  var ref = 'ALB-BATH-' + (rawId || ('auto_' + Date.now().toString(36)));
  var eventId = clean_(o.event_id, 80).replace(/[^\w-]/g, '') || ('lead_' + ref);
  var fbp = clean_(o.fbp, 120), fbc = clean_(o.fbc, 300);
  var userAgent = clean_(o.user_agent || o.client_user_agent, 500);
  var sourceUrl = clean_(o.event_source_url, 500) || BATH_DEFAULT_SOURCE_URL;
  var sourceNotes = [src ? ('UTM: ' + src) : '', 'Pack: ' + packId].filter(Boolean).join(' | ');

  if (isHoneypot_(o)) {
    try {
      var hpLock = LockService.getScriptLock();
      if (hpLock.tryLock(10000)) {
        try {
          bathSheet_().appendRow([
            new Date(), safe_(fullName), "'" + phone.local, safe_(city), offerLabel, total, 'SPAM?',
            'Honeypot | ' + sourceNotes, safe_(address), ref || 'ALB-BATH-hp', 'SKIP (honeypot)',
            ref || 'ALB-BATH-hp', '', '', '', safe_(sourceUrl), false, false, '', 'SKIP', 'SKIP (honeypot)'
          ]);
        } finally { hpLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: true });
  }

  if (fullName.length < 2 || !phone.valid || city.length < 2) {
    return out({ ok: false, error: 'missing fields' });
  }

  var cache = CacheService.getScriptCache();
  var done = cache.get('ref:' + ref);
  if (done) return out({ ok: true, order: done, dedup: true });

  var phoneKey = 'tel:bath:' + phone.e164;
  var hourKey = 'hr:bath:' + Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyyMMddHH');
  var nPhone = +(cache.get(phoneKey) || 0);
  var nHour = +(cache.get(hourKey) || 0);
  if (nPhone >= MAX_PER_PHONE || nHour >= MAX_PER_HOUR) {
    var limitErr = nPhone >= MAX_PER_PHONE ? 'too many' : 'too many orders this hour';
    try {
      var limLock = LockService.getScriptLock();
      if (limLock.tryLock(10000)) {
        try {
          bathSheet_().appendRow([
            new Date(), safe_(fullName), "'" + phone.local, safe_(city), offerLabel, total, 'LIMITE',
            limitErr + ' | ' + sourceNotes, safe_(address), ref, 'SKIP (limite)',
            ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'SKIP (limite)', 'SKIP (limite)'
          ]);
        } finally { limLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: false, error: limitErr });
  }
  cache.put(phoneKey, String(nPhone + 1), 21600);
  cache.put(hourKey, String(nHour + 1), 3600);

  // 1) Sheet-first guaranteed backup
  var rowIndex = 0;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out({ ok: false, error: 'busy' });
  try {
    var sh = bathSheet_();
    sh.appendRow([
      new Date(), safe_(fullName), "'" + phone.local, safe_(city), offerLabel, total,
      'Nouveau', safe_(sourceNotes), safe_(address), ref, '',
      ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'PENDING', 'PENDING'
    ]);
    rowIndex = sh.getLastRow();
    try { sh.getRange(rowIndex, 7).setDataValidation(statutRule_()); } catch (_) {}
  } finally {
    lock.releaseLock();
  }

  // 2) Forward order to COD Solutions API
  var csStatus = 'SKIP';
  try {
    var csRes = sendToCodSolutions_({
      full_name: fullName, phone: phone.local, city: city, address: address,
      pack_id: packId, pack_name: offerLabel, total_price: total
    });
    if (csRes.skipped) csStatus = 'NOT CONFIGURED (set COD_SOLUTIONS_API_KEY in Script Properties)';
    else if (csRes.ok) csStatus = 'OK (' + csRes.status + ')';
    else csStatus = 'ERR ' + csRes.status + ': ' + String(csRes.body || '').slice(0, 120);
  } catch (csErr) {
    csStatus = 'ERR: ' + String(csErr).slice(0, 120);
  }

  // 3) Server-side Meta CAPI LEAD + instant PURCHASE on Pixel 1521469313162842
  var bathPurEventId = clean_(o.purchase_event_id, 80).replace(/[^\w-]/g, '') || ('pur_' + (rawId || ref));
  var isBathTest = isTestOrder_(o, fullName, src);
  var bathCapiBase = {
    pixelId: DZ_META_PIXEL_ID,
    externalId: ref, nom: fullName, phoneE164: phone.e164, city: city,
    q: packInfo.qty, total: total, fbp: fbp, fbc: fbc, userAgent: userAgent, sourceUrl: sourceUrl,
    contentId: 'smart-bathroom-uv-bundle-2in1', contentName: offerLabel
  };
  var lead = isBathTest
    ? { ok: false, text: 'SKIP (test order)' }
    : sendCapi_('Lead', Object.assign({ eventId: eventId }, bathCapiBase));
  var purchase = isBathTest
    ? { ok: false, text: 'SKIP (test order)' }
    : sendCapi_('Purchase', Object.assign({ eventId: bathPurEventId }, bathCapiBase));

  // 4) Instant Telegram alert via unified notifyTelegram_
  var tg = { ok: false, status: 'ERR' };
  try {
    var tgMsg =
      '🚿 NOUVELLE COMMANDE AL BARAKA ELECTRO\n\n' +
      '👤 Nom: ' + fullName + '\n' +
      '📞 Tél: ' + phone.local + '\n' +
      '📍 Ville: ' + city + (address && address !== city ? ' (' + address + ')' : '') + '\n' +
      '📦 Offre: ' + offerLabel + ' — 💰 ' + total + ' DH\n' +
      '🚚 COD Solutions: ' + csStatus + '\n' +
      '📲 Source: ' + (src || 'Direct') + '\n' +
      '🔖 Réf: ' + ref;
    tg = notifyTelegram_(tgMsg);
  } catch (tgErr) {
    tg = { ok: false, status: 'ERR: ' + String(tgErr).slice(0, 120) };
    console.warn('bathroom telegram: ' + tgErr);
  }

  // 5) Update Bathroom_Orders row with CAPI + COD Solutions + Telegram status
  if (rowIndex > 1) {
    var lock2 = LockService.getScriptLock();
    try {
      if (lock2.tryLock(20000)) {
        var sh2 = bathSheet_();
        if (String(sh2.getRange(rowIndex, 10).getValue()) !== ref) rowIndex = findRowInCol_(sh2, 10, ref);
        if (rowIndex > 1) {
          sh2.getRange(rowIndex, 11).setValue('Lead ' + lead.text + ' | Purchase ' + purchase.text);
          sh2.getRange(rowIndex, 17).setValue(lead.ok);
          if (purchase.ok) {
            sh2.getRange(rowIndex, 18).setValue(true);
            sh2.getRange(rowIndex, 19).setValue(new Date());
          }
          sh2.getRange(rowIndex, 20).setValue(csStatus);
          sh2.getRange(rowIndex, ensureCol_(sh2, 'TG_Status')).setValue(tg.status);
        }
      }
    } catch (rowErr) {
      console.warn('bathroom row update: ' + rowErr);
    } finally {
      try { lock2.releaseLock(); } catch (_) {}
    }
  }

  cache.put('ref:' + ref, ref, 21600);
  return out({ ok: true, order: ref, sheet: BATH_SHEET_NAME, codSolutions: csStatus, capi: lead.ok, telegram: tg.ok });
}

// =====================================================================================
// 7B. CONFORT MAMAN™ ORDER HANDLER -> "Confort_Maman_Orders" (3-field COD · 199/329 DH)
// =====================================================================================
function handleConfortMamanPost_(o) {
  var nom = clean_(o.full_name || o.nom, 80);
  var phone = normPhone_(o.phone || o.tel);
  var ville = clean_(o.city || o.ville, 60);
  var src = clean_(o.src, 120);
  var rawPack = String(o.pack || o.pack_name || '');
  var q = (o.q == 2 || /2x|قطعتين/.test(rawPack) || Number(o.price) >= 300) ? 2 : 1;
  var total = CONFORT_MAMAN_PRICES[q];
  var offerLabel = q === 2
    ? 'قطعتين (2x) · Confort Maman 3-in-1'
    : 'قطعة واحدة (1x) · Confort Maman 3-in-1';
  var sizeNote = clean_(o.size_note, 160) || CONFORT_MAMAN_DEFAULT_SIZE_NOTE;
  var rawId = String(o.order_id || o.id || '').replace(/[^\w-]/g, '').slice(0, 40);
  var ref = rawId ? (rawId.indexOf('CM-') === 0 ? rawId : 'CM-' + rawId) : ('CM-auto_' + Date.now().toString(36));
  var eventId = clean_(o.event_id || rawId, 80).replace(/[^\w-]/g, '') || ('lead_' + ref);
  var fbp = clean_(o.fbp, 120), fbc = clean_(o.fbc, 300);
  var userAgent = clean_(o.user_agent || o.client_user_agent, 500);
  var sourceUrl = clean_(o.event_source_url || o.source_url, 500) || CONFORT_MAMAN_DEFAULT_SOURCE_URL;
  var sourceNotes = ['المقاس: ' + sizeNote, src ? ('UTM: ' + src) : ''].filter(Boolean).join(' | ');

  if (isHoneypot_(o)) {
    try {
      var hpLock = LockService.getScriptLock();
      if (hpLock.tryLock(10000)) {
        try {
          confortMamanSheet_().appendRow([
            new Date(), safe_(nom), "'" + phone.local, safe_(ville), offerLabel, total, 'SPAM?',
            'Honeypot | ' + sourceNotes, '', ref || 'CM-hp', 'SKIP (honeypot)',
            ref || 'CM-hp', '', '', '', safe_(sourceUrl), false, false, '', 'SKIP (honeypot)'
          ]);
        } finally { hpLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: true });
  }

  if (nom.length < 1 || !phone.valid || ville.length < 1) {
    return out({ ok: false, error: 'missing fields' });
  }

  var cache = CacheService.getScriptCache();
  if (cache.get('ref:' + ref)) {
    return out({ ok: true, order: ref, sheet: CONFORT_MAMAN_SHEET, dedup: true });
  }

  var city = null;
  try { city = findCity_(ville); } catch (_) { city = null; }
  var displayCity = city ? city.name : ville;

  // 1) Atomic lock: dedup (Cache + Sheet Ref col) BEFORE appending -> zero duplicates, zero rate-limit blocks
  var rowIndex = 0;
  var isDup = false;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return out({ ok: false, error: 'busy' });
  try {
    if (cache.get('ref:' + ref)) {
      isDup = true;
    } else {
      var sh = confortMamanSheet_();
      if (findRowInCol_(sh, 10, ref) > 1) {
        cache.put('ref:' + ref, ref, 21600);
        isDup = true;
      } else {
        cache.put('ref:' + ref, ref, 21600);
        sh.appendRow([
          new Date(), safe_(nom), "'" + phone.local, safe_(displayCity), offerLabel, total,
          'Nouveau', safe_(sourceNotes), '', ref, '',
          ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'PENDING'
        ]);
        rowIndex = sh.getLastRow();
        try { sh.getRange(rowIndex, 7).setDataValidation(statutRule_()); } catch (_) {}
      }
    }
  } finally {
    lock.releaseLock();
  }

  if (isDup) {
    return out({ ok: true, order: ref, sheet: CONFORT_MAMAN_SHEET, dedup: true });
  }

  // 2) Server-side Meta CAPI Lead + instant Purchase on Pixel 1521469313162842 (skipped on owner test orders)
  var purchaseEventId = clean_(o.purchase_event_id, 80).replace(/[^\w-]/g, '') || ('pur_' + (rawId || ref));
  var isTest = isTestOrder_(o, nom, src);
  var cmCapiBase = {
    pixelId: DZ_META_PIXEL_ID,
    externalId: ref, nom: nom, phoneE164: phone.e164,
    city: displayCity, q: q, total: total, fbp: fbp, fbc: fbc,
    userAgent: userAgent, sourceUrl: sourceUrl,
    contentId: 'confort-maman-belt-3in1',
    contentName: 'Confort Maman 3-in-1 Maternity Support Belt'
  };
  var lead = isTest
    ? { ok: false, text: 'SKIP (test order — Meta algorithm protected)' }
    : sendCapi_('Lead', Object.assign({ eventId: eventId }, cmCapiBase));
  var purchase = isTest
    ? { ok: false, text: 'SKIP (test order — Meta algorithm protected)' }
    : sendCapi_('Purchase', Object.assign({ eventId: purchaseEventId }, cmCapiBase));

  // 2B) Sync real orders to isolated TajerCOD Google Sheet (skipped on owner test orders)
  var tajer = syncConfortMamanToTajerCod_({
    isTest: isTest,
    ref: ref,
    nom: nom,
    phoneLocal: phone.local,
    city: displayCity || ville,
    q: q,
    total: total,
    sizeNote: sizeNote
  });

  // 3) Instant Telegram alert via unified notifyTelegram_
  var tg = { ok: false, status: 'ERR' };
  try {
    var tgMsg =
      '🌸 NOUVELLE COMMANDE CONFORT MAMAN™\n\n' +
      '👤 Nom: ' + nom + '\n' +
      '📞 Tél: ' + phone.local + '\n' +
      '📍 Ville: ' + (displayCity || ville) + '\n' +
      '📦 Offre: ' + offerLabel + ' — 💰 ' + total + ' DH\n' +
      '📏 المقاس: ' + sizeNote + '\n' +
      '🚚 TajerCOD: ' + tajer.status + '\n' +
      '💬 WhatsApp: https://wa.me/' + phone.e164 + '\n' +
      '📲 Source: ' + (src || 'Direct') + '\n' +
      '🔖 Réf: ' + ref;
    tg = notifyTelegram_(tgMsg);
  } catch (tgErr) {
    tg = { ok: false, status: 'ERR: ' + String(tgErr).slice(0, 120) };
    console.warn('confort_maman telegram: ' + tgErr);
  }

  // 4) Update Sheet row with CAPI (Lead + Purchase) + TajerCOD + Telegram status (purchase_sent=true prevents onEdit duplicate)
  if (rowIndex > 1) {
    var lock2 = LockService.getScriptLock();
    try {
      if (lock2.tryLock(20000)) {
        var sh2 = confortMamanSheet_();
        if (String(sh2.getRange(rowIndex, 10).getValue()) !== ref) rowIndex = findRowInCol_(sh2, 10, ref);
        if (rowIndex > 1) {
          sh2.getRange(rowIndex, 11).setValue('Lead ' + lead.text + ' | Purchase ' + purchase.text);
          sh2.getRange(rowIndex, 17).setValue(lead.ok);
          if (purchase.ok) {
            sh2.getRange(rowIndex, 18).setValue(true);
            sh2.getRange(rowIndex, 19).setValue(new Date());
          }
          sh2.getRange(rowIndex, ensureCol_(sh2, 'TG_Status')).setValue(tg.status);
          sh2.getRange(rowIndex, ensureCol_(sh2, 'TajerCOD_Status')).setValue(tajer.status);
        }
      }
    } catch (rowErr) {
      console.warn('confort_maman row update: ' + rowErr);
    } finally {
      try { lock2.releaseLock(); } catch (_) {}
    }
  }

  return out({ ok: true, order: ref, sheet: CONFORT_MAMAN_SHEET, capi: lead.ok, purchaseCapi: purchase.ok, tajercod: tajer.ok, telegram: tg.ok });
}

function syncConfortMamanToTajerCod_(order) {
  try {
    if (order && order.isTest) {
      return { ok: false, status: 'SKIP (test order)' };
    }
    var props = PropertiesService.getScriptProperties();
    var sheetId = String(props.getProperty('TAJERCOD_CM_SHEET_ID') || TAJERCOD_CM_SHEET_ID || '').trim();
    var tabName = String(props.getProperty('TAJERCOD_CM_TAB_NAME') || TAJERCOD_CM_TAB_NAME || 'orders').trim();
    var sku = String(props.getProperty('TAJERCOD_CM_SKU') || TAJERCOD_CM_SKU || 'ceinture-de-grossesse').trim();
    if (!sheetId) return { ok: false, status: 'SKIP (no sheet ID)' };

    var extSs = SpreadsheetApp.openById(sheetId);
    var extSh = extSs.getSheetByName(tabName) || extSs.getSheets()[0];
    if (!extSh) return { ok: false, status: 'ERR (tab missing)' };

    var dateStr = Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyy-MM-dd HH:mm:ss');
    extSh.appendRow([
      dateStr,
      safe_(order.nom),
      "'" + String(order.phoneLocal || ''),
      safe_(order.city),
      sku,
      Number(order.q) || 1,
      Number(order.total) || 199,
      safe_(String(order.sizeNote || '') + ' | Ref: ' + String(order.ref || '')),
      'توصيل مجاني - الدفع عند الاستلام'
    ]);
    return { ok: true, status: 'OK (' + sku + ')' };
  } catch (err) {
    console.warn('tajercod sync error: ' + err);
    return { ok: false, status: 'ERR: ' + String(err || '').slice(0, 120) };
  }
}

// =====================================================================================
// 8. FUTURE-PROOF GENERIC FALLBACK HANDLER -> "Other_Orders"
//    Any unknown `product` key (e.g. 'omega3_pack') is NEVER dropped or misrouted.
// =====================================================================================
function handleGenericPost_(o, prodKey) {
  var cleanProd = clean_(prodKey, 60).replace(/[^\w\-]/g, '_') || 'unknown';
  var nom = clean_(o.nom || o.full_name, 80);
  var phone = normPhone_(o.tel || o.phone);
  var ville = clean_(o.ville || o.city, 60);
  var adresse = clean_(o.adresse || o.address, 200) || ville;
  var src = clean_(o.src, 120);
  var q = Math.max(1, parseInt(o.q, 10) || 1);
  var parsedPrice = Number(String(o.price != null ? o.price : (o.total != null ? o.total : 0)).replace(',', '.').replace(/[^\d.]/g, '')) || 0;
  var total = parsedPrice > 0 ? parsedPrice : 0;
  var offerLabel = clean_(o.pack_name || o.offer, 160) || (cleanProd + ' (x' + q + ')');
  var rawId = String(o.id || '').replace(/[^\w-]/g, '').slice(0, 30);
  var ref = 'ALB-OTH-' + (rawId || ('auto_' + Date.now().toString(36)));
  var eventId = clean_(o.event_id, 80).replace(/[^\w-]/g, '') || ('lead_' + ref);
  var fbp = clean_(o.fbp, 120), fbc = clean_(o.fbc, 300);
  var userAgent = clean_(o.user_agent || o.client_user_agent, 500);
  var sourceUrl = clean_(o.event_source_url, 500) || 'https://wassimcreator.github.io/al-baraka-cosmetique/';
  var sourceNotes = ['Product: ' + cleanProd, src ? ('UTM: ' + src) : ''].filter(Boolean).join(' | ');

  if (isHoneypot_(o)) {
    try {
      var hpLock = LockService.getScriptLock();
      if (hpLock.tryLock(10000)) {
        try {
          otherSheet_().appendRow([
            new Date(), safe_(nom), "'" + phone.local, safe_(ville), safe_(offerLabel), total, 'SPAM?',
            'Honeypot | ' + sourceNotes, safe_(adresse), ref || 'ALB-OTH-hp', 'SKIP (honeypot)',
            ref || 'ALB-OTH-hp', '', '', '', safe_(sourceUrl), false, false, '', 'SKIP (honeypot)', cleanProd
          ]);
        } finally { hpLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: true });
  }

  if (nom.length < 2 || !phone.valid || ville.length < 2) {
    return out({ ok: false, error: 'missing fields' });
  }

  var cache = CacheService.getScriptCache();
  var done = cache.get('ref:' + ref);
  if (done) return out({ ok: true, order: done, dedup: true });

  var phoneKey = 'tel:oth:' + phone.e164;
  var hourKey = 'hr:oth:' + Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyyMMddHH');
  var nPhone = +(cache.get(phoneKey) || 0);
  var nHour = +(cache.get(hourKey) || 0);
  if (nPhone >= MAX_PER_PHONE || nHour >= MAX_PER_HOUR) {
    var limitErr = nPhone >= MAX_PER_PHONE ? 'too many' : 'too many orders this hour';
    try {
      var limLock = LockService.getScriptLock();
      if (limLock.tryLock(10000)) {
        try {
          otherSheet_().appendRow([
            new Date(), safe_(nom), "'" + phone.local, safe_(ville), safe_(offerLabel), total, 'LIMITE',
            limitErr + ' | ' + sourceNotes, safe_(adresse), ref, 'SKIP (limite)',
            ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'SKIP (limite)', cleanProd
          ]);
        } finally { limLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: false, error: limitErr });
  }
  cache.put(phoneKey, String(nPhone + 1), 21600);
  cache.put(hourKey, String(nHour + 1), 3600);

  var city = null;
  try { city = findCity_(ville); } catch (_) { city = null; }
  var displayCity = city ? city.name : ville;

  // 1) Sheet-first guaranteed backup to "Other_Orders"
  var rowIndex = 0;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out({ ok: false, error: 'busy' });
  try {
    var sh = otherSheet_();
    sh.appendRow([
      new Date(), safe_(nom), "'" + phone.local, safe_(displayCity), safe_(offerLabel), total,
      'Nouveau', safe_(sourceNotes), safe_(adresse), ref, '',
      ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'PENDING', cleanProd
    ]);
    rowIndex = sh.getLastRow();
    try { sh.getRange(rowIndex, 7).setDataValidation(statutRule_()); } catch (_) {}
  } finally {
    lock.releaseLock();
  }

  // 2) Server-side Meta CAPI Lead (only if price > 0)
  var lead = total > 0
    ? sendCapi_('Lead', {
        eventId: eventId, externalId: ref, nom: nom, phoneE164: phone.e164,
        city: displayCity, q: q, total: total, fbp: fbp, fbc: fbc,
        userAgent: userAgent, sourceUrl: sourceUrl,
        contentId: cleanProd, contentName: offerLabel
      })
    : { ok: false, text: 'SKIP (price 0)' };

  // 3) ALWAYS fire Telegram alert so no new product order is ever missed
  var tg = { ok: false, status: 'ERR' };
  try {
    var tgMsg =
      '📦 NOUVELLE COMMANDE (' + cleanProd.toUpperCase() + ')\n\n' +
      '👤 Nom: ' + nom + '\n' +
      '📞 Tél: ' + phone.local + '\n' +
      '📍 Ville: ' + (displayCity || ville) + (adresse && adresse !== displayCity ? ' (' + adresse + ')' : '') + '\n' +
      '📦 Offre: ' + offerLabel + (total > 0 ? ' — 💰 ' + total + ' DH' : '') + '\n' +
      '📲 Source: ' + (src || 'Direct') + '\n' +
      '🔖 Réf: ' + ref;
    tg = notifyTelegram_(tgMsg);
  } catch (tgErr) {
    tg = { ok: false, status: 'ERR: ' + String(tgErr).slice(0, 120) };
    console.warn('generic telegram: ' + tgErr);
  }

  // 4) Update Other_Orders row with CAPI + Telegram status
  if (rowIndex > 1) {
    var lock2 = LockService.getScriptLock();
    try {
      if (lock2.tryLock(20000)) {
        var sh2 = otherSheet_();
        if (String(sh2.getRange(rowIndex, 10).getValue()) !== ref) rowIndex = findRowInCol_(sh2, 10, ref);
        if (rowIndex > 1) {
          sh2.getRange(rowIndex, 11).setValue('Lead ' + lead.text);
          sh2.getRange(rowIndex, 17).setValue(lead.ok);
          sh2.getRange(rowIndex, ensureCol_(sh2, 'TG_Status')).setValue(tg.status);
        }
      }
    } catch (rowErr) {
      console.warn('generic row update: ' + rowErr);
    } finally {
      try { lock2.releaseLock(); } catch (_) {}
    }
  }

  cache.put('ref:' + ref, ref, 21600);
  return out({ ok: true, order: ref, sheet: OTHER_SHEET_NAME, product: cleanProd, capi: lead.ok, telegram: tg.ok });
}

function isTestOrder_(o, nom, src) {
  if (o && (o.is_test === true || o.is_test === 'true' || o.is_test === '1')) return true;
  if (/^(live_test|test)$/i.test(String(src || '').trim())) return true;
  if (/(^|\s)(test|تيست)(\s|$)/i.test(String(nom || '').trim())) return true;
  return false;
}

// =====================================================================================
// 9. META CONVERSIONS API (Lead & Purchase)
// =====================================================================================
function sendCapi_(eventName, info) {
  try {
    if (CAPI_EVENTS.indexOf(eventName) < 0) return { ok: false, text: 'ERR bad event ' + eventName };
    if (info && /(^|\s)(test|تيست)(\s|$)/i.test(String(info.nom || '').trim())) {
      return { ok: false, text: 'SKIP (test order — Meta algorithm protected)' };
    }
    var props = PropertiesService.getScriptProperties();
    var pixelId = String((info && info.pixelId) || META_PIXEL_ID);
    var token = (info && info.capiToken) ||
      (pixelId === DZ_META_PIXEL_ID
        ? (props.getProperty('DZ_META_CAPI_TOKEN') || props.getProperty('META_CAPI_TOKEN'))
        : props.getProperty('META_CAPI_TOKEN'));
    if (!token) return { ok: false, text: 'SKIP (no CAPI token for ' + pixelId + ')' };
    if (!/^212[5-7]\d{8}$/.test(String(info.phoneE164 || ''))) return { ok: false, text: 'ERR phone' };
    if (!(+info.total > 0)) return { ok: false, text: 'ERR value' };
    var testCode = (props.getProperty('META_TEST_EVENT_CODE') || '').trim();

    var ev = {
      event_name: eventName,
      event_time: Math.floor(Date.now() / 1000),
      event_id: String(info.eventId),
      action_source: info.userAgent ? 'website' : 'system_generated',
      event_source_url: info.sourceUrl || DEFAULT_SOURCE_URL,
      user_data: userData_(info),
      custom_data: {
        currency: 'MAD',
        value: +info.total,
        content_ids: [info.contentId || 'collagene-25'],
        content_name: info.contentName || 'Collagène marin · 25 gommes',
        content_type: 'product',
        num_items: +info.q || 1
      }
    };
    var payload = { data: [ev] };
    if (testCode) payload.test_event_code = testCode;

    var url = 'https://graph.facebook.com/' + META_GRAPH_VER + '/' + pixelId + '/events?access_token=' + encodeURIComponent(token);
    var res = UrlFetchApp.fetch(url, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify(payload)
    });
    var code = res.getResponseCode();
    var when = Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyy-MM-dd HH:mm');
    if (code === 200) return { ok: true, text: 'OK' + (testCode ? ' (test ' + testCode + ')' : '') + ' ' + when };
    return { ok: false, text: 'ERR ' + code + ' ' + when + ': ' + String(res.getContentText() || '').slice(0, 200) };
  } catch (err) {
    return { ok: false, text: 'ERR: ' + String(err || '').slice(0, 200) };
  }
}

function userData_(info) {
  var words = String(info.nom || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  var ud = { ph: [sha256_(info.phoneE164)], country: [sha256_('ma')] };
  var xid = String(info.externalId || '').trim().toLowerCase();
  if (xid) ud.external_id = [sha256_(xid)];
  if (words.length) ud.fn = [sha256_(words[0])];
  if (words.length > 1) ud.ln = [sha256_(words.slice(1).join(' '))];
  var ct = norm_(info.city).toLowerCase().replace(/\s+/g, '');
  if (ct) ud.ct = [sha256_(ct)];
  if (info.fbp) ud.fbp = String(info.fbp);
  if (info.fbc) ud.fbc = String(info.fbc);
  if (info.userAgent) ud.client_user_agent = String(info.userAgent);
  return ud;
}

// =====================================================================================
// 10. INSTALLABLE "ON EDIT" TRIGGER -> META CAPI PURCHASE (Confirmé / Livré)
//     Supports ALL sheets: Collagène, Mélatonine, Packs, Bathroom, and Other_Orders.
// =====================================================================================
function handleStatusEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  var name = sh.getName();
  var isStandard = (
    name === MEL_SHEET_NAME ||
    name === PACK_GUMMIES_SHEET ||
    name === PACK_SLEEP_VITC_SHEET ||
    name === CONFORT_MAMAN_SHEET ||
    name === OTHER_SHEET_NAME
  );
  var isBath = (name === BATH_SHEET_NAME);
  var isCol = (name === SHEET_NAME);
  if (!isCol && !isStandard && !isBath) return;

  var c = isCol ? trackCols_(sh) : headerMap_(sh);
  var col = isCol ? c.statut : (c['Status'] || 7);
  if (!col || e.range.getColumn() > col || e.range.getLastColumn() < col) return;

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { console.warn('handleStatusEdit: busy, set the statut again'); return; }
  try {
    for (var r = Math.max(2, e.range.getRow()); r <= e.range.getLastRow(); r++) {
      try {
        if (isBath) bathStatusRow_(sh, c, r);
        else if (isStandard) standardStatusRow_(sh, c, r, name);
        else statusRow_(sh, c, r);
      } catch (err) { console.warn('statut row ' + r + ': ' + err); }
    }
  } finally {
    lock.releaseLock();
  }
}

function standardStatusRow_(sh, c, r, sheetName) {
  var v = sh.getRange(r, 1, 1, sh.getLastColumn()).getValues()[0];
  var get = function (name) { return c[name] ? v[c[name] - 1] : ''; };
  if (!isPurchaseStatut_(get('Status'))) return;
  if (isTrue_(get('purchase_sent'))) return;
  var ref = String(get('external_reference') || get('Ref') || '').trim();
  var phone = normPhone_(String(get('Phone')).replace(/^'/, ''));
  var total = +String(get('Price')).replace(',', '.').replace(/[^\d.]/g, '');
  var offerText = String(get('Offer/Pack') || '');
  var q = /2/.test(offerText) ? 2 : 1;
  var capiCol = c['CAPI_Status'] || 11;
  if (!ref || !phone.valid || !(total > 0)) {
    sh.getRange(r, capiCol).setValue('Purchase ERR: Ref, Phone ou Price invalide. Corrigez puis remettez Status');
    return;
  }

  var contentId = 'melatonine-gummies';
  var contentName = 'Mélatonine Gummies · Sommeil & Récupération';
  var defaultUrl = MEL_DEFAULT_SOURCE_URL;
  var rowPixelId = META_PIXEL_ID;
  if (sheetName === PACK_GUMMIES_SHEET) {
    contentId = PACK_CONFIGS.bundle.contentId;
    contentName = PACK_CONFIGS.bundle.contentName;
    defaultUrl = PACK_CONFIGS.bundle.defaultUrl;
    rowPixelId = DZ_META_PIXEL_ID;
  } else if (sheetName === PACK_SLEEP_VITC_SHEET) {
    contentId = PACK_CONFIGS.sleep_vitc_pack.contentId;
    contentName = PACK_CONFIGS.sleep_vitc_pack.contentName;
    defaultUrl = PACK_CONFIGS.sleep_vitc_pack.defaultUrl;
    rowPixelId = DZ_META_PIXEL_ID;
  } else if (sheetName === CONFORT_MAMAN_SHEET) {
    contentId = 'confort-maman-belt-3in1';
    contentName = 'Confort Maman 3-in-1 Maternity Support Belt';
    defaultUrl = CONFORT_MAMAN_DEFAULT_SOURCE_URL;
    rowPixelId = DZ_META_PIXEL_ID;
  } else if (sheetName === OTHER_SHEET_NAME) {
    contentId = String(get('Product') || 'other-product');
    contentName = offerText || contentId;
    defaultUrl = 'https://wassimcreator.github.io/al-baraka-cosmetique/';
  }

  var res = sendCapi_('Purchase', {
    pixelId: rowPixelId,
    eventId: 'purchase_' + ref, externalId: ref,
    nom: get('Full Name'), phoneE164: phone.e164, city: get('City'), q: q, total: total,
    fbp: String(get('fbp') || ''), fbc: String(get('fbc') || ''),
    userAgent: String(get('user_agent') || ''), sourceUrl: String(get('event_source_url') || defaultUrl),
    contentId: contentId, contentName: contentName
  });
  sh.getRange(r, capiCol).setValue('Purchase ' + res.text);
  if (res.ok) setCells_(sh, r, c, { purchase_sent: true, purchase_sent_at: new Date() });
}

function statusRow_(sh, c, r) {
  var v = sh.getRange(r, 1, 1, sh.getLastColumn()).getValues()[0];
  var get = function (name) { return c[name] ? v[c[name] - 1] : ''; };
  if (!isPurchaseStatut_(get('statut'))) return;
  if (isTrue_(get('purchase_sent'))) return;
  if (/^OK/.test(String(get('CAPI_Status')))) {
    setCells_(sh, r, c, { purchase_sent_at: 'déjà envoyé à la commande (ancien script)' });
    return;
  }
  var ref = String(get('external_reference') || get('Réf') || '').trim();
  var phone = normPhone_(String(get('Téléphone')).replace(/^'/, ''));
  var total = +String(get('Total DH')).replace(',', '.').replace(/[^\d.]/g, '');
  if (!ref || !phone.valid || !(total > 0)) {
    sh.getRange(r, 12).setValue('Purchase ERR: Réf, Téléphone ou Total DH invalide. Corrigez puis remettez le statut');
    return;
  }
  var res = sendCapi_('Purchase', {
    eventId: 'purchase_' + ref, externalId: ref,
    nom: get('Nom'), phoneE164: phone.e164, city: get('Ville'), q: get('Boîtes'), total: total,
    fbp: String(get('fbp') || ''), fbc: String(get('fbc') || ''),
    userAgent: String(get('user_agent') || ''), sourceUrl: String(get('event_source_url') || ''),
    contentId: 'collagene-25',
    contentName: 'Collagène marin · 25 gommes'
  });
  sh.getRange(r, 12).setValue('Purchase ' + res.text);
  if (res.ok) setCells_(sh, r, c, { purchase_sent: true, purchase_sent_at: new Date() });
}

function bathStatusRow_(sh, c, r) {
  var v = sh.getRange(r, 1, 1, sh.getLastColumn()).getValues()[0];
  var get = function (name) { return c[name] ? v[c[name] - 1] : ''; };
  if (!isPurchaseStatut_(get('Status'))) return;
  if (isTrue_(get('purchase_sent'))) return;
  var ref = String(get('external_reference') || get('Ref') || '').trim();
  var phone = normPhone_(String(get('Phone')).replace(/^'/, ''));
  var total = +String(get('Price')).replace(',', '.').replace(/[^\d.]/g, '');
  var capiCol = c['CAPI_Status'] || 11;
  if (!ref || !phone.valid || !(total > 0)) {
    sh.getRange(r, capiCol).setValue('Purchase ERR: Ref, Phone ou Price invalide');
    return;
  }
  var res = sendCapi_('Purchase', {
    pixelId: DZ_META_PIXEL_ID,
    eventId: 'purchase_' + ref, externalId: ref,
    nom: get('Full Name'), phoneE164: phone.e164, city: get('City'),
    q: total >= 399 ? 4 : (total >= 249 ? 2 : 1), total: total,
    fbp: String(get('fbp') || ''), fbc: String(get('fbc') || ''),
    userAgent: String(get('user_agent') || ''), sourceUrl: String(get('event_source_url') || BATH_DEFAULT_SOURCE_URL),
    contentId: 'smart-bathroom-uv-bundle-2in1',
    contentName: String(get('Offer/Pack') || 'AL BARAKA ELECTRO · Bathroom UV Bundle')
  });
  sh.getRange(r, capiCol).setValue('Purchase ' + res.text);
  if (res.ok) setCells_(sh, r, c, { purchase_sent: true, purchase_sent_at: new Date() });
}

// =====================================================================================
// 11. SHEET & UTILITY HELPERS
// =====================================================================================
function isPurchaseStatut_(v) {
  return PURCHASE_STATUTS.indexOf(String(v == null ? '' : v).normalize('NFC').trim().toLowerCase()) >= 0;
}
function isTrue_(v) { return v === true || /^(true|vrai)$/i.test(String(v).trim()); }

function headerMap_(sh) {
  var last = Math.max(sh.getLastColumn(), 1);
  var names = sh.getRange(1, 1, 1, last).getValues()[0].map(function (n) { return String(n).trim(); });
  var c = {};
  names.forEach(function (n, i) { if (n && !c[n]) c[n] = i + 1; });
  return c;
}

function ensureCol_(sh, colName) {
  var c = headerMap_(sh);
  if (c[colName]) return c[colName];
  var nextCol = Math.max(sh.getLastColumn(), 1) + 1;
  sh.getRange(1, nextCol).setValue(colName).setFontWeight('bold');
  return nextCol;
}

function trackCols_(sh) {
  var last = Math.max(sh.getLastColumn(), HEAD.length);
  var names = sh.getRange(1, 1, 1, last).getValues()[0].map(function (n) { return String(n).trim(); });
  var missing = TRACK_COLS.filter(function (n) { return names.indexOf(n) < 0; });
  if (missing.length) {
    sh.getRange(1, last + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
    names = names.concat(missing);
  }
  var c = {};
  names.forEach(function (n, i) { if (n && !c[n]) c[n] = i + 1; });
  return c;
}

function setCells_(sh, r, c, values) {
  Object.keys(values).forEach(function (k) { if (c[k]) sh.getRange(r, c[k]).setValue(values[k]); });
}

function statutRule_() { return SpreadsheetApp.newDataValidation().requireValueInList(STATUTS, true).setAllowInvalid(false).build(); }

function safe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }

function findRow_(sh, ref) { return findRowInCol_(sh, 2, ref); }

function findRowInCol_(sh, col, ref) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var refs = sh.getRange(2, col, last - 1, 1).getValues();
  for (var i = refs.length - 1; i >= 0; i--) if (String(refs[i][0]) === ref) return i + 2;
  return 0;
}

function sha256_(s) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s || ''), Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = (bytes[i] + 256) % 256;
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return hex;
}

function toAsciiDigits_(s) {
  return String(s || '')
    .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
    .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
}

function normPhone_(raw) {
  var s = toAsciiDigits_(raw)
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u00a0\s\-.()]/g, '')
    .replace(/[^\d+]/g, '');
  if (s.indexOf('00212') === 0) s = '+212' + s.slice(5);
  var d = s.replace(/\D/g, '');
  if (/^2120[5-7]\d{8}$/.test(d)) d = '212' + d.slice(4);
  var e164 = '';
  if (/^212[5-7]\d{8}$/.test(d)) e164 = d;
  else if (/^0[5-7]\d{8}$/.test(d)) e164 = '212' + d.slice(1);
  else if (/^[5-7]\d{8}$/.test(d)) e164 = '212' + d;
  return {
    valid: /^212[5-7]\d{8}$/.test(e164),
    e164: e164,
    local: e164 ? '0' + e164.slice(3) : s.slice(0, 15)
  };
}

function cities_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('cities');
  if (hit) return JSON.parse(hit);
  if (!key_()) return [];
  var res = UrlFetchApp.fetch(API + '/cities/options', { headers: { Authorization: 'Bearer ' + key_() }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return [];
  var list = JSON.parse(res.getContentText());
  if (list && list.data) list = list.data;
  cache.put('cities', JSON.stringify(list), 21600);
  return list;
}

function normAr_(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function findCity_(name) {
  var raw = String(name || '').trim();
  var arKey = normAr_(raw);
  var mapped = AR_CITIES[arKey] || AR_CITIES[arKey.replace(/^ال/, '')] || raw;
  var n = norm_(mapped);
  if (!n) return null;
  var list = cities_();
  for (var i = 0; i < list.length; i++) if (norm_(list[i].name) === n) return list[i];
  var nCompact = n.replace(/\s+/g, '');
  for (var j = 0; j < list.length; j++) if (norm_(list[j].name).replace(/\s+/g, '') === nCompact) return list[j];
  return null;
}

function norm_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
}
function clean_(s, max) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, max); }
function key_() { return (PropertiesService.getScriptProperties().getProperty('MO_API_KEY') || '').trim(); }

function sheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    return sh;
  }
  if (sh.getLastColumn() < HEAD.length || sh.getRange(1, HEAD.length).getValue() !== HEAD[HEAD.length - 1]) {
    sh.getRange(1, HEAD.length).setValue(HEAD[HEAD.length - 1]);
  }
  return sh;
}

function melSheet_() {
  return ensureStandardSheet_(MEL_SHEET_NAME, MEL_HEAD);
}

function packSheet_(sheetName) {
  return ensureStandardSheet_(sheetName, MEL_HEAD);
}

function bathSheet_() {
  return ensureStandardSheet_(BATH_SHEET_NAME, BATH_HEAD);
}

function confortMamanSheet_() {
  return ensureStandardSheet_(CONFORT_MAMAN_SHEET, MEL_HEAD);
}

function otherSheet_() {
  return ensureStandardSheet_(OTHER_SHEET_NAME, OTHER_HEAD);
}

function ensureStandardSheet_(sheetName, headers) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    return sh;
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.setFrozenRows(1);
  }
  return sh;
}

function out(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

// =====================================================================================
// 12. EDITOR DIAGNOSTIC & SETUP HELPERS (Run manually from Apps Script Editor)
// =====================================================================================

/** Run ONCE from the editor: adds tracking columns & status dropdowns across all sheets. */
function setupTracking() {
  var sh = sheet_(), c = trackCols_(sh), last = sh.getLastRow();
  if (last >= 2) sh.getRange(2, c.statut, last - 1, 1).setDataValidation(statutRule_());

  var stdSheets = [MEL_SHEET_NAME, PACK_GUMMIES_SHEET, PACK_SLEEP_VITC_SHEET, BATH_SHEET_NAME, CONFORT_MAMAN_SHEET, OTHER_SHEET_NAME];
  var ss = SpreadsheetApp.getActive();
  stdSheets.forEach(function (name) {
    var s = ss.getSheetByName(name);
    if (s) {
      ensureCol_(s, 'TG_Status');
      var l = s.getLastRow();
      if (l >= 2) s.getRange(2, 7, l - 1, 1).setDataValidation(statutRule_());
    }
  });
  Logger.log('Setup OK: ' + JSON.stringify(getHealthStatus_()));
}

/** Run once from the editor to authorize writing to the isolated TajerCOD Google Sheet. */
function authorizeTajerCod() {
  var ss = SpreadsheetApp.openById(TAJERCOD_CM_SHEET_ID);
  Logger.log('TajerCOD sheet OK: ' + ss.getName());
}

/** Run once from the editor to verify MO_API_KEY. */
function testKey() { CacheService.getScriptCache().remove('cities'); Logger.log(cities_().length + ' villes'); }

/** Run once from the editor to verify Telegram delivery (TG_BOT_TOKEN + TG_CHAT_ID or TelegramNotify.js). */
function testTelegram() {
  var res = notifyTelegram_('✅ Test AL BARAKA Backend v' + BACKEND_VERSION + ' — Telegram connecté avec succès !');
  Logger.log('Telegram test: ' + JSON.stringify(res));
}

/** Run once from the editor to verify META_CAPI_TOKEN + META_TEST_EVENT_CODE. */
function testCapi() {
  var status = sendCapi_('Lead', {
    eventId: 'lead_test_' + Date.now(),
    externalId: 'ALB-test',
    nom: 'Test AlBaraka',
    phoneE164: '212612345678',
    city: 'Casablanca',
    q: 1,
    total: 195,
    fbp: '',
    fbc: '',
    sourceUrl: DEFAULT_SOURCE_URL,
    userAgent: 'AppsScript-Test'
  });
  Logger.log(status.text);
}


// =====================================================================================
// Auto-resolve COD Marque Online product UUID by reference (e.g. PRD-J5MLZU8J)
// Caches the resolved UUID in ScriptProperties so subsequent orders are instant.
// =====================================================================================
function resolveMoProductId_(propName, refCode, debugOut) {
  var props = PropertiesService.getScriptProperties();
  var existing = String(props.getProperty(propName) || '').trim();
  if (existing) {
    if (debugOut) debugOut.source = 'cached';
    return existing;
  }
  if (!refCode || !key_()) {
    if (debugOut) debugOut.err = 'missing ref or key';
    return '';
  }
  var target = String(refCode).trim().toUpperCase();
  var urls = [
    API + '/products/options',
    API + '/products',
    API + '/products?search=' + encodeURIComponent(target)
  ];
  for (var u = 0; u < urls.length; u++) {
    try {
      var res = UrlFetchApp.fetch(urls[u], {
        method: 'get',
        muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + key_() }
      });
      var code = res.getResponseCode();
      var txt = res.getContentText() || '';
      if (debugOut && u === 0) {
        debugOut.firstStatus = code;
        debugOut.firstSnippet = txt.slice(0, 220);
      }
      if (code < 200 || code >= 300) continue;
      var data = JSON.parse(txt || '{}');
      var list = Array.isArray(data)
        ? data
        : (data.data && Array.isArray(data.data) ? data.data
          : (data.data && Array.isArray(data.data.products) ? data.data.products
          : (data.data && Array.isArray(data.data.items) ? data.data.items
          : (data.products || data.items || data.results || []))));
      if (!Array.isArray(list)) continue;
      if (debugOut) debugOut['count_' + u] = list.length;
      for (var i = 0; i < list.length; i++) {
        var p = list[i] || {};
        if (JSON.stringify(p).toUpperCase().indexOf(target) !== -1) {
          var foundId = String(p.id || p._id || p.productId || '').trim();
          if (foundId) {
            props.setProperty(propName, foundId);
            if (debugOut) debugOut.matchedUrl = urls[u];
            return foundId;
          }
        }
      }
    } catch (err) {
      if (debugOut) debugOut['err_' + u] = String(err).slice(0, 120);
    }
  }
  return '';
}
