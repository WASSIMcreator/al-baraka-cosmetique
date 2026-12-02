/**
 * AL BARAKA ELECTRO · Smart Bathroom UV Bundle Backend Module (COD Solutions + Sheet + Meta CAPI)
 *
 * How to connect inside your existing Google Apps Script project (zero breakage to Collagène & Mélatonine):
 *   1. Add a new script file in Apps Script (e.g. `BathroomCodSolutions.gs`) and paste this entire file.
 *   2. Fill in the 3 constants below (OR set Script Properties: COD_SOLUTIONS_API_KEY, SKU_TOILET, SKU_TOOTHBRUSH).
 *   3. In your existing `doPost(e)`, add these 3 lines right at the top after `o = JSON.parse(...)`:
 *        if (String(o.product || '').toLowerCase() === 'bathroom') {
 *          return handleBathroomPost_(o);
 *        }
 *   4. In your existing `handleStatusEdit(e)`, add `Bathroom_Orders` support:
 *        if (name === BATH_SHEET_NAME) {
 *          // call bathStatusRow_(sh, headerMap_(sh), r); inside the row loop
 *        }
 *   5. Deploy -> Manage deployments -> Edit -> New version -> Deploy (keeps the exact same /exec URL).
 */

// ==========================================
// 1. الإعدادات (عمر غير هاد 3 سطور — أو حطهم فـ Script Properties)
// ==========================================
var COD_SOLUTIONS_URL = 'https://apis.codsolutions.ma/api/v1/seller-api/orders';
var COD_SOLUTIONS_API_KEY = 'حط_هنا_الـ_API_KEY_ديالك';

// جيب هاد جوج كودات (SKU) من صفحة المنتجات ديالك فـ COD Solutions
var SKU_TOILET = 'حط_هنا_SKU_معقم_المرحاض';
var SKU_TOOTHBRUSH = 'حط_هنا_SKU_معقم_الفرش';

// Sheet & Offer configuration (server-authoritative pricing)
var BATH_SHEET_NAME = 'Bathroom_Orders';
var BATH_DEFAULT_SOURCE_URL = 'https://wassimcreator.github.io/al-baraka-cosmetique/bathroom/';
var BATH_HEAD = [
  'Timestamp', 'Full Name', 'Phone', 'City', 'Offer/Pack', 'Price', 'Status', 'Source/Notes',
  'Address', 'Ref', 'CAPI_Status', 'external_reference', 'fbp', 'fbc', 'user_agent',
  'event_source_url', 'lead_sent', 'purchase_sent', 'purchase_sent_at', 'COD_Solutions_Status'
];

var BATH_PACKS = {
  pack_1: { name: 'معقم وعاء المرحاض الذكي (بوحدو)', total: 178, qty: 1 },
  pack_2: { name: 'معقم فرش الأسنان وموزع المعجون (بوحدو)', total: 198, qty: 1 },
  pack_3: { name: 'الباقة الكاملة للتعقيم الذكي (2 في 1: معقم الفرش + معقم المرحاض)', total: 249, qty: 2 },
  pack_4: { name: 'باقة العائلة (لـ 2 حمامات: 2 معقم فرش + 2 معقم مرحاض)', total: 399, qty: 4 }
};

function getCodSolutionsConfig_() {
  var props = PropertiesService.getScriptProperties();
  return {
    apiKey: (props.getProperty('COD_SOLUTIONS_API_KEY') || COD_SOLUTIONS_API_KEY || '').trim(),
    skuToilet: (props.getProperty('SKU_TOILET') || SKU_TOILET || '').trim(),
    skuToothbrush: (props.getProperty('SKU_TOOTHBRUSH') || SKU_TOOTHBRUSH || '').trim()
  };
}

function isPlaceholder_(val) {
  return !val || val.indexOf('حط_هنا') === 0;
}

// ==========================================
// 2. دالة إرسال الطلب لـ COD Solutions
// ==========================================
function sendToCodSolutions_(order) {
  var cfg = getCodSolutionsConfig_();
  if (isPlaceholder_(cfg.apiKey) || isPlaceholder_(cfg.skuToilet) || isPlaceholder_(cfg.skuToothbrush)) {
    return { ok: false, status: 0, skipped: true, body: 'COD Solutions API key / SKUs not configured yet' };
  }

  var items = [];
  switch (order.pack_id) {
    case 'pack_1': // معقم المرحاض بوحدو (149 + 29 توصيل = 178)
      items = [
        { product_sku: cfg.skuToilet, quantity: 1, total_price: Number(order.total_price) || 178 }
      ];
      break;

    case 'pack_2': // معقم الفرش بوحدو (169 + 29 توصيل = 198)
      items = [
        { product_sku: cfg.skuToothbrush, quantity: 1, total_price: Number(order.total_price) || 198 }
      ];
      break;

    case 'pack_3': // الباقة 2 في 1 (المجموع = 249 درهم، توصيل مجاني)
      items = [
        { product_sku: cfg.skuToothbrush, quantity: 1, total_price: 139 },
        { product_sku: cfg.skuToilet, quantity: 1, total_price: 110 }
      ];
      break;

    case 'pack_4': // باقة العائلة 2 من كل منتج (المجموع = 399 درهم، توصيل مجاني)
      items = [
        { product_sku: cfg.skuToothbrush, quantity: 2, total_price: 219 },
        { product_sku: cfg.skuToilet, quantity: 2, total_price: 180 }
      ];
      break;

    default:
      throw new Error('Pack غير معروف: ' + order.pack_id);
  }

  var payload = {
    recipient_name: String(order.full_name || '').trim().slice(0, 255),
    recipient_phone: String(order.phone || '').trim().slice(0, 15),
    recipient_address: String(order.address || order.city || '').trim(),
    city_name: String(order.city || '').trim().slice(0, 240),
    seller_note: 'AL BARAKA ELECTRO - ' + (order.pack_name || order.pack_id),
    items: items
  };

  var response = UrlFetchApp.fetch(COD_SOLUTIONS_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'X-API-Key': cfg.apiKey,
      'Accept': 'application/json'
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  var code = response.getResponseCode();
  var body = response.getContentText();

  return {
    ok: code >= 200 && code < 300,
    status: code,
    body: body
  };
}

// ==========================================
// 3. Sheet-first Bathroom Order Handler (doPost -> Bathroom_Orders -> COD Solutions -> CAPI Lead)
// ==========================================
function bathSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(BATH_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(BATH_SHEET_NAME);
    sh.appendRow(BATH_HEAD);
    sh.setFrozenRows(1);
  }
  return sh;
}

function handleBathroomPost_(o) {
  var fullName = clean_(o.full_name || o.nom, 80);
  var phone = normPhone_(o.phone || o.tel);
  var city = clean_(o.city || o.ville, 60);
  var address = clean_(o.address || o.adresse, 200) || city;
  var src = clean_(o.src, 120);
  var packId = String(o.pack_id || 'pack_3').trim();
  var packInfo = BATH_PACKS[packId] || BATH_PACKS.pack_3;
  var total = packInfo.total;
  var offerLabel = packInfo.name;

  var ref = 'ALB-BATH-' + String(o.id || '').replace(/[^\w-]/g, '').slice(0, 30);
  var eventId = clean_(o.event_id, 80).replace(/[^\w-]/g, '') || ('lead_' + ref);
  var fbp = clean_(o.fbp, 120);
  var fbc = clean_(o.fbc, 300);
  var userAgent = clean_(o.user_agent || o.client_user_agent, 500);
  var sourceUrl = clean_(o.event_source_url, 500) || BATH_DEFAULT_SOURCE_URL;
  var sourceNotes = [src ? ('UTM: ' + src) : '', 'Pack: ' + packId].filter(Boolean).join(' | ');

  // Honeypot spam trap: log as SPAM? without calling COD Solutions or CAPI
  if (o.hp || o.website_url) {
    try {
      var hpLock = LockService.getScriptLock();
      if (hpLock.tryLock(10000)) {
        try {
          bathSheet_().appendRow([
            new Date(), fullName, "'" + phone.local, city, offerLabel, total, 'SPAM?',
            'Honeypot | ' + sourceNotes, address, ref || 'ALB-BATH-hp', 'SKIP (honeypot)',
            ref || 'ALB-BATH-hp', '', '', '', safe_(sourceUrl), false, false, '', 'SKIP'
          ]);
        } finally { hpLock.releaseLock(); }
      }
    } catch (_) {}
    return out({ ok: true });
  }

  if (fullName.length < 2 || !phone.valid || city.length < 2 || ref.length < 10) {
    return out({ ok: false, error: 'missing fields' });
  }

  var cache = CacheService.getScriptCache();
  var done = cache.get('ref:' + ref);
  if (done) return out({ ok: true, order: done, dedup: true });

  // Rate limits (6h per phone + global hourly cap)
  var phoneKey = 'tel:bath:' + phone.e164;
  var hourKey = 'hr:bath:' + Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyyMMddHH');
  var nPhone = +(cache.get(phoneKey) || 0);
  var nHour = +(cache.get(hourKey) || 0);
  if (nPhone >= MAX_PER_PHONE || nHour >= MAX_PER_HOUR) {
    return out({ ok: false, error: nPhone >= MAX_PER_PHONE ? 'too many' : 'too many orders this hour' });
  }
  cache.put(phoneKey, String(nPhone + 1), 21600);
  cache.put(hourKey, String(nHour + 1), 3600);

  // 1) GUARANTEED BACKUP FIRST: write row to Bathroom_Orders BEFORE external calls
  var rowIndex = 0;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out({ ok: false, error: 'busy' });
  try {
    var sh = bathSheet_();
    sh.appendRow([
      new Date(), safe_(fullName), "'" + phone.local, safe_(city), offerLabel, total,
      'Nouveau', safe_(sourceNotes), safe_(address), ref, '',
      ref, safe_(fbp), safe_(fbc), safe_(userAgent), safe_(sourceUrl), false, false, '', 'PENDING'
    ]);
    rowIndex = sh.getLastRow();
    try {
      sh.getRange(rowIndex, 7).setDataValidation(statutRule_());
    } catch (_) {}
  } finally {
    lock.releaseLock();
  }

  // 2) Push to COD Solutions API
  var csStatus = 'SKIP';
  try {
    var csRes = sendToCodSolutions_({
      full_name: fullName,
      phone: phone.local,
      city: city,
      address: address,
      pack_id: packId,
      pack_name: offerLabel,
      total_price: total
    });
    if (csRes.skipped) {
      csStatus = 'NOT CONFIGURED';
    } else if (csRes.ok) {
      csStatus = 'OK (' + csRes.status + ')';
    } else {
      csStatus = 'ERR ' + csRes.status + ': ' + String(csRes.body || '').slice(0, 120);
    }
  } catch (csErr) {
    csStatus = 'ERR: ' + String(csErr).slice(0, 120);
  }

  // 3) Server-side Meta CAPI LEAD (deduped via same event_id as browser Lead)
  var lead = sendCapi_('Lead', {
    eventId: eventId,
    externalId: ref,
    nom: fullName,
    phoneE164: phone.e164,
    city: city,
    q: packInfo.qty,
    total: total,
    fbp: fbp,
    fbc: fbc,
    userAgent: userAgent,
    sourceUrl: sourceUrl,
    contentId: 'smart-bathroom-uv-bundle-2in1',
    contentName: offerLabel
  });

  // 4) Update row with CAPI & COD Solutions status
  if (rowIndex > 1) {
    var lock2 = LockService.getScriptLock();
    try {
      if (lock2.tryLock(20000)) {
        var sh2 = bathSheet_();
        if (String(sh2.getRange(rowIndex, 10).getValue()) !== ref) rowIndex = findRowInCol_(sh2, 10, ref);
        if (rowIndex > 1) {
          sh2.getRange(rowIndex, 11).setValue('Lead ' + lead.text);
          sh2.getRange(rowIndex, 17).setValue(lead.ok);
          sh2.getRange(rowIndex, 20).setValue(csStatus);
        }
      }
    } catch (_) {
    } finally {
      try { lock2.releaseLock(); } catch (_) {}
    }
  }

  // 5) Optional Telegram alert (reuses existing helper if present)
  try {
    if (typeof sendTelegramMsgAlbaraka_ === 'function') {
      var tgMsg =
        '🚿 NOUVELLE COMMANDE AL BARAKA ELECTRO\n\n' +
        '👤 Nom: ' + fullName + '\n' +
        '📞 Tél: ' + phone.local + '\n' +
        '📍 Ville: ' + city + (address && address !== city ? ' (' + address + ')' : '') + '\n' +
        '📦 Offre: ' + offerLabel + ' — 💰 ' + total + ' DH\n' +
        '🚚 COD Solutions: ' + csStatus + '\n' +
        '🔖 Réf: ' + ref;
      sendTelegramMsgAlbaraka_(tgMsg);
    }
  } catch (_) {}

  cache.put('ref:' + ref, ref, 21600);
  return out({ ok: true, order: ref, sheet: BATH_SHEET_NAME, codSolutions: csStatus, capi: lead.ok });
}

// ==========================================
// 4. Status Edit -> Meta CAPI Purchase (Confirmé / Livré)
// ==========================================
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
    eventId: 'purchase_' + ref,
    externalId: ref,
    nom: get('Full Name'),
    phoneE164: phone.e164,
    city: get('City'),
    q: total >= 399 ? 4 : 2,
    total: total,
    fbp: String(get('fbp') || ''),
    fbc: String(get('fbc') || ''),
    userAgent: String(get('user_agent') || ''),
    sourceUrl: String(get('event_source_url') || BATH_DEFAULT_SOURCE_URL),
    contentId: 'smart-bathroom-uv-bundle-2in1',
    contentName: String(get('Offer/Pack') || 'AL BARAKA ELECTRO · Bathroom UV Bundle')
  });
  sh.getRange(r, capiCol).setValue('Purchase ' + res.text);
  if (res.ok) setCells_(sh, r, c, { purchase_sent: true, purchase_sent_at: new Date() });
}
