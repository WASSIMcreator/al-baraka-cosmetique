(function () {
  'use strict';

  /* ========================================================================
     1. LIVE AL BARAKA REPO CONFIGURATION (Inherited — Zero Hardcoded Dummies)
     ======================================================================== */
  var CONFIG = {
    product: 'bathroom',
    contentId: 'smart-bathroom-uv-bundle-2in1',
    productTitle: 'باقة التعقيم الذكي للحمام (2 في 1) - AL BARAKA ELECTRO',
    whatsappRaw: '212706828446',
    metaPixelId: '1521469313162842',
    clarityId: 'zjbldc735u',
    endpoint: 'https://script.google.com/macros/s/AKfycbw9bqHm5sMdjRlY6XCopMk5S5Fnhsn74mLirwllox8x_ef28kxWh0Ja46yyI-K9q96yYA/exec',
    requestTimeoutMs: 20000,
    cooldownMs: 30000
  };

  var PACKS = {
    pack_3: {
      id: 'pack_3',
      qty: 2,
      shortName: 'الباقة الكاملة (2 في 1)',
      name: 'الباقة الكاملة للتعقيم الذكي (2 في 1: معقم الفرش + معقم المرحاض)',
      price: 249,
      shipping: 0,
      total: 249,
      shippingLabel: 'مجاني ✅',
      stickyMeta: '249 درهم · توصيل مجاني'
    },
    pack_4: {
      id: 'pack_4',
      qty: 4,
      shortName: 'باقة العائلة (لـ 2 حمامات)',
      name: 'باقة العائلة (لـ 2 حمامات: 2 معقم فرش + 2 معقم مرحاض)',
      price: 399,
      shipping: 0,
      total: 399,
      shippingLabel: 'مجاني ✅',
      stickyMeta: '399 درهم · توصيل مجاني'
    }
  };

  /* ========================================================================
     2. SAFE STORAGE & NORMALIZATION HELPERS (IAB + iOS Hardened)
     ======================================================================== */
  function safeStorageGet(storeName, key) {
    try {
      var store = window[storeName];
      return store ? store.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(storeName, key, val) {
    try {
      var store = window[storeName];
      if (store) store.setItem(key, String(val));
    } catch (e) {
      // Restricted WebView / IAB — ignore silently
    }
  }

  function toWesternDigits(str) {
    return String(str || '')
      .replace(/[\u0660-\u0669]/g, function (d) {
        return String(d.charCodeAt(0) - 0x0660);
      })
      .replace(/[\u06F0-\u06F9]/g, function (d) {
        return String(d.charCodeAt(0) - 0x06F0);
      });
  }

  function normalizeWhatsAppNumber(num) {
    var cleaned = toWesternDigits(num)
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\s\-().+]/g, '')
      .replace(/\D/g, '');

    if (cleaned.indexOf('00212') === 0) {
      cleaned = '212' + cleaned.slice(5);
    } else if (/^0[567]\d{8}$/.test(cleaned)) {
      cleaned = '212' + cleaned.slice(1);
    } else if (/^2120[567]\d{8}$/.test(cleaned)) {
      cleaned = '212' + cleaned.slice(4);
    } else if (/^[567]\d{8}$/.test(cleaned)) {
      cleaned = '212' + cleaned;
    }
    return cleaned;
  }

  function normalizeMoroccanPhone(raw) {
    var s = toWesternDigits(raw)
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u00a0\s.\-()]/g, '')
      .replace(/[^\d+]/g, '');

    if (s.indexOf('00212') === 0) {
      s = s.slice(5);
    } else if (s.indexOf('+212') === 0) {
      s = s.slice(4);
    } else if (s.indexOf('212') === 0 && s.length >= 12) {
      s = s.slice(3);
    }

    s = s.replace(/\D/g, '');
    if (s.length === 9 && /^[567]/.test(s)) {
      s = '0' + s;
    }

    var isValid = /^0[567]\d{8}$/.test(s);
    return {
      ok: isValid,
      local: s
    };
  }

  var WHATSAPP_NUMBER = normalizeWhatsAppNumber(CONFIG.whatsappRaw);

  function buildWhatsAppUrl(message) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  function getCookie(name) {
    try {
      var match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return match ? decodeURIComponent(match[1]) : '';
    } catch (e) {
      return '';
    }
  }

  var urlParams = new URLSearchParams(window.location.search);
  var fallbackFbp = '';

  function getFbp() {
    var existing = getCookie('_fbp');
    if (existing) return existing;
    if (!fallbackFbp) {
      fallbackFbp = 'fb.1.' + Date.now() + '.' + Math.floor(1000000000 + Math.random() * 9000000000);
    }
    return fallbackFbp;
  }

  function getFbc() {
    var existing = getCookie('_fbc');
    if (existing) return existing;
    var fbclid = urlParams.get('fbclid');
    return fbclid ? 'fb.1.' + Date.now() + '.' + fbclid : '';
  }

  function getUtmSource() {
    return ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']
      .map(function (k) { return urlParams.get(k); })
      .filter(Boolean)
      .join(' / ');
  }

  function generateEventId(prefix) {
    return (prefix || 'lead') + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }

  function trackPixel(eventName, payload, options) {
    try {
      if (typeof window.fbq === 'function') {
        if (options) {
          window.fbq('track', eventName, payload || {}, options);
        } else {
          window.fbq('track', eventName, payload || {});
        }
      }
    } catch (e) {
      // Never let analytics block UX
    }
  }

  function navigateToWhatsApp(waUrl, packName) {
    var contactEventId = generateEventId('contact');
    trackPixel('Contact', {
      content_name: packName || CONFIG.productTitle,
      content_ids: [CONFIG.contentId],
      content_type: 'product'
    }, { eventID: contactEventId });

    // Wait 200ms so Pixel beacon flushes reliably, then same-tab redirect (IAB-safe, never window.open)
    window.setTimeout(function () {
      window.location.href = waUrl;
    }, 200);
  }

  /* ========================================================================
     3. DOM REFERENCES & STATE
     ======================================================================== */
  var currentPackKey = 'pack_3';
  var icFired = false;
  var isSubmitting = false;

  var form = document.getElementById('codForm');
  var orderSection = document.getElementById('order-form');
  var heroSection = document.getElementById('hero');
  var stickyBar = document.getElementById('stickyBar');
  var stickyPackLabel = document.getElementById('stickyPackLabel');
  var stickyPackPrice = document.getElementById('stickyPackPrice');

  var fullNameInput = document.getElementById('full_name');
  var phoneInput = document.getElementById('phone');
  var cityInput = document.getElementById('city');
  var addressInput = document.getElementById('address');
  var hpInput = document.getElementById('website_url');

  var hiddenPackId = document.getElementById('pack_id');
  var hiddenPackName = document.getElementById('pack_name');
  var hiddenPackPrice = document.getElementById('pack_price');
  var hiddenPackShipping = document.getElementById('pack_shipping');
  var hiddenPackTotal = document.getElementById('pack_total');

  var summaryPackName = document.getElementById('summaryPackName');
  var summarySubtotal = document.getElementById('summarySubtotal');
  var summaryShipping = document.getElementById('summaryShipping');
  var summaryTotal = document.getElementById('summaryTotal');

  var submitBtn = document.getElementById('submitBtn');
  var submitBtnLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
  var formAlert = document.getElementById('formAlert');
  var waFallbackBox = document.getElementById('waFallbackBox');
  var waFallbackBtn = document.getElementById('waFallbackBtn');
  var waHelpFormLink = document.getElementById('waHelpFormLink');
  var waHelpFaqLink = document.getElementById('waHelpFaqLink');

  var thankYouCard = document.getElementById('thankYouCard');
  var tyName = document.getElementById('tyName');
  var tyPhone = document.getElementById('tyPhone');
  var tyCity = document.getElementById('tyCity');
  var tyPack = document.getElementById('tyPack');
  var tyTotal = document.getElementById('tyTotal');
  var tyWaBtn = document.getElementById('tyWaBtn');
  var newOrderBtn = document.getElementById('newOrderBtn');

  var errFullName = document.getElementById('err_full_name');
  var errPhone = document.getElementById('err_phone');
  var errCity = document.getElementById('err_city');

  /* ========================================================================
     4. HERO GALLERY SLIDER
     ======================================================================== */
  (function initGallery() {
    var slides = Array.prototype.slice.call(document.querySelectorAll('.gallery-slide'));
    var thumbs = Array.prototype.slice.call(document.querySelectorAll('.thumb-btn'));
    var prevBtn = document.getElementById('galleryPrev');
    var nextBtn = document.getElementById('galleryNext');
    if (!slides.length) return;

    var activeIdx = 0;

    function goTo(index) {
      activeIdx = (index + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        s.classList.toggle('is-active', i === activeIdx);
      });
      thumbs.forEach(function (t, i) {
        var active = i === activeIdx;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    thumbs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-slide'), 10);
        if (!isNaN(idx)) goTo(idx);
      });
    });

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(activeIdx - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(activeIdx + 1); });
  })();

  /* ========================================================================
     5. FAQ ACCORDION
     ======================================================================== */
  (function initFaq() {
    var buttons = document.querySelectorAll('.faq-q');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var expanded = btn.getAttribute('aria-expanded') === 'true';
        var answer = btn.nextElementSibling;
        btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        if (answer) answer.hidden = expanded;
      });
    });
  })();

  /* ========================================================================
     6. BUNDLE SELECTOR & DYNAMIC SUMMARY + WHATSAPP LINKS
     ======================================================================== */
  function getSelectedPack() {
    return PACKS[currentPackKey] || PACKS.pack_3;
  }

  function buildHelpMessage(pack) {
    return 'السلام عليكم AL BARAKA ELECTRO، بغيت نستفسر على ' + pack.name + ' (' + pack.total + ' درهم).';
  }

  function buildOrderWhatsAppMessage(order) {
    var lines = [
      'السلام عليكم AL BARAKA ELECTRO، بغيت نأكد طلبي:',
      'الاسم: ' + order.fullName,
      'الهاتف: ' + order.phone,
      'المدينة: ' + order.city
    ];
    if (order.address) {
      lines.push('العنوان: ' + order.address);
    }
    lines.push('العرض: ' + order.pack.name);
    lines.push('المجموع عند الاستلام: ' + order.pack.total + ' درهم' + (order.pack.shipping === 0 ? ' (توصيل مجاني)' : ' (شامل 29 درهم توصيل)'));
    return lines.join('\n');
  }

  function updatePackUI(packKey) {
    if (!PACKS[packKey]) return;
    currentPackKey = packKey;
    var pack = PACKS[packKey];

    // Update cards active state
    document.querySelectorAll('.pack-card').forEach(function (card) {
      var isSelected = card.getAttribute('data-pack') === packKey;
      card.classList.toggle('is-selected', isSelected);
      var radio = card.querySelector('input[type="radio"]');
      if (radio) radio.checked = isSelected;
    });

    // Update hidden inputs
    if (hiddenPackId) hiddenPackId.value = pack.id;
    if (hiddenPackName) hiddenPackName.value = pack.name;
    if (hiddenPackPrice) hiddenPackPrice.value = String(pack.price);
    if (hiddenPackShipping) hiddenPackShipping.value = String(pack.shipping);
    if (hiddenPackTotal) hiddenPackTotal.value = String(pack.total);

    // Update summary box
    if (summaryPackName) summaryPackName.textContent = pack.name;
    if (summarySubtotal) summarySubtotal.textContent = pack.price + ' درهم';
    if (summaryShipping) {
      summaryShipping.textContent = pack.shippingLabel;
      summaryShipping.classList.toggle('text-green', pack.shipping === 0);
    }
    if (summaryTotal) summaryTotal.textContent = pack.total + ' درهم';

    // Update submit CTA
    if (submitBtnLabel && !isSubmitting) {
      submitBtnLabel.textContent = 'تأكيد الطلب الآن — ' + pack.total + ' درهم';
    }

    // Update sticky bar
    if (stickyPackLabel) stickyPackLabel.textContent = pack.shortName;
    if (stickyPackPrice) stickyPackPrice.textContent = pack.stickyMeta;

    // Update WhatsApp help links dynamically
    var helpUrl = buildWhatsAppUrl(buildHelpMessage(pack));
    if (waHelpFormLink) waHelpFormLink.href = helpUrl;
    if (waHelpFaqLink) waHelpFaqLink.href = helpUrl;
  }

  function fireInitiateCheckoutOnce() {
    if (icFired) return;
    icFired = true;
    var pack = getSelectedPack();
    trackPixel('InitiateCheckout', {
      content_ids: [CONFIG.contentId],
      content_name: pack.name,
      content_type: 'product',
      num_items: pack.qty,
      value: pack.total,
      currency: 'MAD'
    });
  }

  document.querySelectorAll('.pack-card input[type="radio"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      updatePackUI(radio.value);
      fireInitiateCheckoutOnce();
    });
  });

  document.querySelectorAll('.js-scroll-order').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      fireInitiateCheckoutOnce();
      if (orderSection) {
        orderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Intercept WhatsApp links so Contact event flushes 200ms before same-tab redirect
  function bindWhatsAppLink(el) {
    if (!el) return;
    el.addEventListener('click', function (e) {
      var href = el.getAttribute('href');
      if (!href || href === '#') return;
      e.preventDefault();
      navigateToWhatsApp(href, getSelectedPack().name);
    });
  }

  bindWhatsAppLink(waHelpFormLink);
  bindWhatsAppLink(waHelpFaqLink);
  bindWhatsAppLink(tyWaBtn);
  bindWhatsAppLink(waFallbackBtn);

  /* ========================================================================
     7. STICKY BOTTOM BAR vs HERO, #order-form & iOS VIRTUAL KEYBOARD
     ======================================================================== */
  (function initStickyBarControl() {
    if (!stickyBar) return;

    var pastHero = false;
    var orderInView = false;
    var inputFocused = false;
    var keyboardOpen = false;
    var baseViewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;

    function syncStickyBar() {
      var shouldHide = orderInView || inputFocused || keyboardOpen;
      var shouldShow = pastHero && !shouldHide;

      stickyBar.classList.toggle('is-visible', shouldShow);
      stickyBar.classList.toggle('is-hidden', shouldHide);
      stickyBar.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
    }

    if ('IntersectionObserver' in window) {
      if (heroSection) {
        new IntersectionObserver(function (entries) {
          pastHero = !entries[0].isIntersecting;
          syncStickyBar();
        }, { threshold: 0.05 }).observe(heroSection);
      }

      if (orderSection) {
        new IntersectionObserver(function (entries) {
          orderInView = entries[0].isIntersecting;
          syncStickyBar();
        }, { threshold: 0.05 }).observe(orderSection);
      }
    } else {
      window.addEventListener('scroll', function () {
        pastHero = window.scrollY > 420;
        syncStickyBar();
      }, { passive: true });
    }

    // Immediate hide on ANY input/textarea/select focus
    document.addEventListener('focusin', function (e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
        inputFocused = true;
        syncStickyBar();
        if (form && form.contains(e.target)) {
          fireInitiateCheckoutOnce();
        }
      }
    });

    document.addEventListener('focusout', function () {
      window.setTimeout(function () {
        var active = document.activeElement;
        inputFocused = !!(active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
        syncStickyBar();
      }, 60);
    });

    // iOS Safari / IAB virtual keyboard height detection
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () {
        var currentH = window.visualViewport.height;
        if (currentH > baseViewportHeight) {
          baseViewportHeight = currentH;
        }
        keyboardOpen = (baseViewportHeight - currentH) > 120;
        syncStickyBar();
      });
    }

    syncStickyBar();
  })();

  /* ========================================================================
     8. FORM VALIDATION, SUBMISSION & CAPI DEDUPLICATION
     ======================================================================== */
  function clearFieldErrors() {
    [fullNameInput, phoneInput, cityInput].forEach(function (el) {
      if (el) el.classList.remove('is-invalid');
    });
    if (errFullName) errFullName.textContent = '';
    if (errPhone) errPhone.textContent = '';
    if (errCity) errCity.textContent = '';
    if (formAlert) {
      formAlert.textContent = '';
      formAlert.hidden = true;
    }
    if (waFallbackBox) waFallbackBox.hidden = true;
  }

  function showFormAlert(message) {
    if (!formAlert) return;
    formAlert.textContent = message;
    formAlert.hidden = false;
  }

  function setLoadingState(loading) {
    isSubmitting = loading;
    if (!submitBtn) return;
    submitBtn.disabled = loading;
    submitBtn.classList.toggle('is-loading', loading);
    if (submitBtnLabel) {
      var pack = getSelectedPack();
      submitBtnLabel.textContent = loading
        ? 'جاري تسجيل طلبك...'
        : 'تأكيد الطلب الآن — ' + pack.total + ' درهم';
    }
  }

  // Normalize Arabic numerals in real-time when user leaves phone field
  if (phoneInput) {
    phoneInput.addEventListener('blur', function () {
      var parsed = normalizeMoroccanPhone(phoneInput.value);
      if (parsed.ok) {
        phoneInput.value = parsed.local;
        phoneInput.classList.remove('is-invalid');
        if (errPhone) errPhone.textContent = '';
      }
    });
  }

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (isSubmitting) return;

      clearFieldErrors();
      fireInitiateCheckoutOnce();

      var fullName = fullNameInput ? fullNameInput.value.trim() : '';
      var phoneParsed = normalizeMoroccanPhone(phoneInput ? phoneInput.value : '');
      var city = cityInput ? cityInput.value.trim() : '';
      var address = addressInput ? addressInput.value.trim() : '';
      var honeypot = hpInput ? hpInput.value.trim() : '';
      var pack = getSelectedPack();

      // Client-side validation
      var firstInvalid = null;

      if (fullName.length < 2) {
        if (fullNameInput) fullNameInput.classList.add('is-invalid');
        if (errFullName) errFullName.textContent = 'المرجو إدخال الاسم الكامل.';
        firstInvalid = firstInvalid || fullNameInput;
      }

      if (!phoneParsed.ok) {
        if (phoneInput) phoneInput.classList.add('is-invalid');
        if (errPhone) errPhone.textContent = 'المرجو إدخال رقم هاتف مغربي صحيح من 10 أرقام (يبدأ بـ 06 أو 07 أو 05).';
        firstInvalid = firstInvalid || phoneInput;
      } else if (phoneInput) {
        phoneInput.value = phoneParsed.local;
      }

      if (city.length < 2) {
        if (cityInput) cityInput.classList.add('is-invalid');
        if (errCity) errCity.textContent = 'المرجو كتابة اسم مدينتك.';
        firstInvalid = firstInvalid || cityInput;
      }

      if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      // Client-side rate-limit cooldown (IAB-safe storage)
      var lastOrderTs = parseInt(safeStorageGet('sessionStorage', 'albaraka_bathroom_last_order') || '0', 10);
      if (lastOrderTs && (Date.now() - lastOrderTs) < CONFIG.cooldownMs) {
        showFormAlert('تم استلام طلبك للتو. المرجو الانتظار قليلاً قبل إرسال طلب جديد، أو التواصل معنا عبر الواتساب.');
        return;
      }

      var orderId = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      var leadEventId = 'lead_' + orderId;
      var purchaseEventId = 'pur_' + orderId;
      var utmSrc = getUtmSource();
      var fbp = getFbp();
      var fbc = getFbc();

      var orderSummaryObj = {
        fullName: fullName,
        phone: phoneParsed.local,
        city: city,
        address: address,
        pack: pack
      };

      var waOrderUrl = buildWhatsAppUrl(buildOrderWhatsAppMessage(orderSummaryObj));

      // Payload compatible with AL BARAKA's live Google Apps Script + CAPI deduplication
      var payload = {
        product: CONFIG.product,
        id: orderId,
        event_id: leadEventId,
        purchase_event_id: purchaseEventId,
        nom: fullName,
        full_name: fullName,
        tel: phoneParsed.local,
        phone: phoneParsed.local,
        ville: city,
        city: city,
        adresse: address || city,
        address: address,
        q: pack.qty,
        pack_id: pack.id,
        pack_name: pack.name,
        price: pack.price,
        shipping: pack.shipping,
        total: pack.total,
        total_price: pack.total,
        src: utmSrc,
        hp: honeypot,
        website_url: honeypot,
        fbp: fbp,
        fbc: fbc,
        event_source_url: window.location.href,
        user_agent: navigator.userAgent
      };

      setLoadingState(true);

      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timeoutId = controller
        ? window.setTimeout(function () { controller.abort(); }, CONFIG.requestTimeoutMs)
        : null;

      var submittedOk = false;

      try {
        var response = await fetch(CONFIG.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          signal: controller ? controller.signal : undefined,
          body: JSON.stringify(payload)
        });

        var result = null;
        try {
          result = await response.json();
        } catch (parseErr) {
          result = null;
        }

        if (response.ok && result && result.ok === true) {
          submittedOk = true;
        }
      } catch (networkErr) {
        submittedOk = false;
      } finally {
        if (timeoutId) window.clearTimeout(timeoutId);
      }

      if (!submittedOk) {
        setLoadingState(false);
        showFormAlert('وقع مشكل مؤقت في الاتصال. يمكنك المحاولة مرة أخرى أو إرسال طلبك مباشرة عبر الواتساب:');
        if (waFallbackBtn) waFallbackBtn.href = waOrderUrl;
        if (waFallbackBox) waFallbackBox.hidden = false;
        if (formAlert) formAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      // Valid submission succeeded: save cooldown + fire deduplicated Lead + Purchase
      safeStorageSet('sessionStorage', 'albaraka_bathroom_last_order', String(Date.now()));
      safeStorageSet('localStorage', 'albaraka_bathroom_last_event_id', leadEventId);

      if (!honeypot) {
        trackPixel('Lead', {
          content_ids: [CONFIG.contentId],
          content_name: pack.name,
          content_type: 'product',
          num_items: pack.qty,
          value: Number(pack.total),
          currency: 'MAD'
        }, { eventID: leadEventId });

        trackPixel('Purchase', {
          value: Number(pack.total),
          currency: 'MAD',
          content_ids: [CONFIG.contentId],
          content_name: pack.name,
          content_type: 'product',
          num_items: pack.qty
        }, { eventID: purchaseEventId });
      }

      setLoadingState(false);

      // Populate & reveal inline Thank-You card
      if (tyName) tyName.textContent = fullName;
      if (tyPhone) tyPhone.textContent = phoneParsed.local;
      if (tyCity) tyCity.textContent = city + (address ? ' — ' + address : '');
      if (tyPack) tyPack.textContent = pack.name;
      if (tyTotal) tyTotal.textContent = pack.total + ' درهم' + (pack.shipping === 0 ? ' (توصيل مجاني)' : ' (شامل التوصيل)');
      if (tyWaBtn) tyWaBtn.href = waOrderUrl;

      form.hidden = true;
      if (thankYouCard) {
        thankYouCard.hidden = false;
        thankYouCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  if (newOrderBtn && form && thankYouCard) {
    newOrderBtn.addEventListener('click', function () {
      form.reset();
      updatePackUI('pack_3');
      clearFieldErrors();
      thankYouCard.hidden = true;
      form.hidden = false;
    });
  }

  // Handle bfcache back-navigation cleanly
  window.addEventListener('pageshow', function () {
    setLoadingState(false);
    updatePackUI(currentPackKey);
  });

  // Initial render
  updatePackUI(currentPackKey);

  // Expose pure helpers for verification & diagnostics
  window.AlBarakaBathroom = {
    normalizeWhatsAppNumber: normalizeWhatsAppNumber,
    normalizeMoroccanPhone: normalizeMoroccanPhone,
    getSelectedPack: getSelectedPack,
    config: CONFIG
  };
})();
