/**
 * AL BARAKA · marque online — Shared Zero-Dependency COD Checkout Engine
 * Configure on any landing page via `window.ALB_CONFIG` before loading this script.
 *
 * Expected window.ALB_CONFIG shape:
 * {
 *   product: 'bundle',                  // Apps Script routing key
 *   contentId: 'pack-collagene-melatonine',
 *   name: 'Pack Beauté & Sommeil',
 *   whatsapp: '212706828446',
 *   metaPixel: '1521469313162842',
 *   script: 'https://script.google.com/macros/s/.../exec',
 *   packs: {
 *     1: { q: 1, label: '1 Pack (...)', price: 279 },
 *     2: { q: 2, label: '2 Packs (...)', price: 500 }
 *   },
 *   defaultWaMsg: 'سلام، بغيت نطلب ...',
 *   brandName: 'AL BARAKA',             // optional
 *   firePurchaseOnSubmit: true          // optional (default true)
 * }
 */
(function (global) {
  'use strict';

  var DEFAULT_SCRIPT = 'https://script.google.com/macros/s/AKfycbw9bqHm5sMdjRlY6XCopMk5S5Fnhsn74mLirwllox8x_ef28kxWh0Ja46yyI-K9q96yYA/exec';

  // 82 Moroccan cities (French canonical name, Arabic name, common Darja/spelling variants)
  var AR_CITY_LIST = [
    ['Casablanca', 'الدار البيضاء', ['دار البيضاء', 'كازا', 'كازابلانكا']],
    ['Rabat', 'الرباط', ['رباط']],
    ['Salé', 'سلا', []],
    ['Sala Al Jadida', 'سلا الجديدة', []],
    ['Tanger', 'طنجة', ['طنجه']],
    ['Marrakech', 'مراكش', []],
    ['Fès', 'فاس', []],
    ['Meknès', 'مكناس', []],
    ['Agadir', 'أكادير', ['اكادير', 'أڭادير', 'اغادير']],
    ['Oujda', 'وجدة', ['وجده']],
    ['Kénitra', 'القنيطرة', ['قنيطرة', 'القنيطره', 'قنيطره']],
    ['Tétouan', 'تطوان', []],
    ['Mohammedia', 'المحمدية', ['محمدية', 'المحمديه']],
    ['Safi', 'آسفي', ['اسفي', 'اصفي']],
    ['El Jadida', 'الجديدة', ['جديدة', 'الجديده']],
    ['Beni Mellal', 'بني ملال', []],
    ['Nador', 'الناظور', ['ناظور', 'الناضور', 'ناضور']],
    ['Taza', 'تازة', ['تازه']],
    ['Settat', 'سطات', []],
    ['Berrechid', 'برشيد', []],
    ['Khouribga', 'خريبكة', ['خريبكه', 'خريبڭة']],
    ['Laâyoune', 'العيون', ['عيون']],
    ['Dakhla', 'الداخلة', ['داخلة', 'الداخله']],
    ['Larache', 'العرائش', ['عرائش']],
    ['Ksar El Kebir', 'القصر الكبير', ['قصر الكبير']],
    ['Al Hoceima', 'الحسيمة', ['حسيمة', 'الحسيمه']],
    ['Taroudant', 'تارودانت', []],
    ['Inezgane', 'إنزكان', ['انزكان', 'انزڭان']],
    ['Ait Melloul', 'آيت ملول', ['ايت ملول']],
    ['Témara', 'تمارة', ['تماره']],
    ['Essaouira', 'الصويرة', ['صويرة', 'الصويره']],
    ['Ouarzazate', 'ورزازات', []],
    ['Errachidia', 'الراشيدية', ['راشيدية', 'الرشيدية', 'الراشيديه']],
    ['Guelmim', 'كلميم', ['ڭلميم']],
    ['Tiznit', 'تيزنيت', ['تزنيت']],
    ['Chefchaouen', 'شفشاون', ['الشاون', 'شاون']],
    ['Taourirt', 'تاوريرت', []],
    ['Berkane', 'بركان', []],
    ['Sidi Kacem', 'سيدي قاسم', []],
    ['Sidi Slimane', 'سيدي سليمان', []],
    ['Youssoufia', 'اليوسفية', ['يوسفية', 'اليوسفيه']],
    ['Benguerir', 'بن جرير', ['بنجرير', 'بن ڭرير']],
    ['El Kelaa Des Sraghna', 'قلعة السراغنة', ['قلعه السراغنه']],
    ['Khénifra', 'خنيفرة', ['خنيفره']],
    ['Fquih Ben Salah', 'الفقيه بن صالح', ['فقيه بن صالح']],
    ['Sidi Bennour', 'سيدي بنور', []],
    ['Oulad Teima', 'أولاد تايمة', ['اولاد تايمة', 'ولاد تايمة', 'اولاد تايمه']],
    ['Tiflet', 'تيفلت', []],
    ['Khémisset', 'الخميسات', ['خميسات']],
    ['Ifrane', 'إفران', ['افران']],
    ['Azrou', 'أزرو', ['ازرو']],
    ['Sefrou', 'صفرو', []],
    ['Ouazzane', 'وزان', []],
    ['Fnideq', 'الفنيدق', ['فنيدق']],
    ["M'diq", 'المضيق', ['مضيق']],
    ['Martil', 'مرتيل', []],
    ['Asilah', 'أصيلة', ['اصيلة', 'اصيله']],
    ['Bouznika', 'بوزنيقة', ['بوزنيقه']],
    ['Skhirat', 'الصخيرات', ['صخيرات']],
    ['Benslimane', 'بنسليمان', []],
    ['Smara', 'السمارة', ['سمارة', 'السماره']],
    ['Tan-Tan', 'طانطان', ['طان طان']],
    ['Zagora', 'زاكورة', ['زاڭورة', 'زاكوره']],
    ['Tinghir', 'تنغير', []],
    ['Midelt', 'ميدلت', []],
    ['Guercif', 'جرسيف', ['ڭرسيف']],
    ['Driouch', 'الدريوش', ['دريوش']],
    ['El Aroui', 'العروي', ['عروي']],
    ['Azemmour', 'أزمور', ['ازمور']],
    ['Oued Zem', 'وادي زم', ['واد زم']],
    ['Bejaad', 'أبي الجعد', ['ابي الجعد', 'بجعد']],
    ['Azilal', 'أزيلال', ['ازيلال']],
    ['Demnate', 'دمنات', []],
    ['Chichaoua', 'شيشاوة', ['شيشاوه']],
    ['Biougra', 'بيوكرى', ['بيوڭرى', 'بيوكري']],
    ['Dcheira', 'الدشيرة', ['دشيرة']],
    ['Bouskoura', 'بوسكورة', ['بوسكوره']],
    ['Dar Bouazza', 'دار بوعزة', ['دار بوعزه']],
    ['Souk El Arbaa', 'سوق الأربعاء', ['سوق الاربعاء']],
    ['Sidi Yahya El Gharb', 'سيدي يحيى الغرب', ['سيدي يحيي الغرب']],
    ['Had Soualem', 'حد السوالم', ['السوالم', 'سوالم']],
    ['Tamesna', 'تامسنا', []]
  ];

  // =========================================================================
  // Shared Normalization & Safe WebView Helpers
  // =========================================================================
  function safeCookieGet(name) {
    try {
      var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (_) { return ''; }
  }
  function safeStorageGet(k) { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } }
  function safeStorageSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function safeSessionGet(k) { try { return sessionStorage.getItem(k) || ''; } catch (_) { return ''; } }
  function safeSessionSet(k, v) { try { sessionStorage.setItem(k, v); } catch (_) {} }

  function normAr(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normLat(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, ' ')
      .trim();
  }

  function normDigits(s) {
    return String(s || '')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
  }

  function parsePhone(raw) {
    var d = normDigits(raw)
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u00a0\s\-.()]/g, '')
      .replace(/[^\d+]/g, '');
    if (d.startsWith('+')) d = d.slice(1);
    if (d.startsWith('00212')) d = '212' + d.slice(5);
    d = d.replace(/\D/g, '');
    if (/^2120[5-7]\d{8}$/.test(d)) d = '212' + d.slice(4);
    var e164 = '';
    if (/^212[5-7]\d{8}$/.test(d)) e164 = d;
    else if (/^0[5-7]\d{8}$/.test(d)) e164 = '212' + d.slice(1);
    else if (/^[5-7]\d{8}$/.test(d)) e164 = '212' + d;
    var ok = /^212[5-7]\d{8}$/.test(e164);
    return {
      ok: ok,
      e164: ok ? e164 : '',
      local: ok ? '0' + e164.slice(3) : ''
    };
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // Engine Initialization
  // =========================================================================
  var initialized = false;

  function init(userConfig) {
    if (initialized) return;
    var cfg = userConfig || global.ALB_CONFIG;
    if (!cfg || !cfg.packs) return;
    initialized = true;

    var CONFIG = {
      product: String(cfg.product || 'other'),
      contentId: String(cfg.contentId || cfg.product || 'product'),
      name: String(cfg.name || 'AL BARAKA'),
      whatsapp: String(cfg.whatsapp || '212706828446').replace(/\D/g, ''),
      metaPixel: String(cfg.metaPixel || ''),
      script: String(cfg.script || DEFAULT_SCRIPT),
      packs: cfg.packs,
      defaultWaMsg: String(cfg.defaultWaMsg || ('سلام، بغيت نعرف كثر أو نطلب ' + (cfg.name || 'المنتوج') + ' من AL BARAKA')),
      brandName: String(cfg.brandName || 'AL BARAKA'),
      firePurchaseOnSubmit: cfg.firePurchaseOnSubmit !== false,
      timeoutMs: Number(cfg.timeoutMs) || 25000,
      retryDelayMs: Number(cfg.retryDelayMs) || 900
    };

    var track = function (ev, data, opts) {
      try {
        if (global.fbq) {
          if (opts) global.fbq('track', ev, data || {}, opts);
          else global.fbq('track', ev, data || {});
        }
      } catch (_) {}
    };

    var qs = new URLSearchParams(global.location.search);
    // Early fbclid capture (survives reloads even if _fbc cookie is blocked in IG/FB IAB)
    var initialFbclid = qs.get('fbclid');
    if (initialFbclid) {
      var earlyFbc = 'fb.1.' + Date.now() + '.' + initialFbclid;
      safeSessionSet('_fbc', earlyFbc);
      safeStorageSet('_fbc', earlyFbc);
    }
    var src = [qs.get('utm_source'), qs.get('utm_campaign'), qs.get('utm_content')].filter(Boolean).join(' / ');
    var waLink = function (text) {
      return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text);
    };

    // =======================================================================
    // 1. Hero Gallery (optional)
    // =======================================================================
    var slides = Array.from(document.querySelectorAll('#gallerySlides .gallery-slide'));
    var thumbs = Array.from(document.querySelectorAll('#galleryThumbs .thumb-btn'));
    var curSlide = 0;

    var setSlide = function (idx) {
      if (!slides.length) return;
      curSlide = (idx + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === curSlide); });
      thumbs.forEach(function (t, i) {
        var active = i === curSlide;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
    };

    var galleryPrev = document.getElementById('galleryPrev');
    var galleryNext = document.getElementById('galleryNext');
    if (galleryPrev) galleryPrev.addEventListener('click', function () { setSlide(curSlide - 1); });
    if (galleryNext) galleryNext.addEventListener('click', function () { setSlide(curSlide + 1); });
    thumbs.forEach(function (btn) {
      btn.addEventListener('click', function () { setSlide(Number(btn.dataset.slide || 0)); });
    });

    // =======================================================================
    // 2. FAQ Accordion (optional)
    // =======================================================================
    document.querySelectorAll('#faqList .faq-q').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var expanded = btn.getAttribute('aria-expanded') === 'true';
        var panel = btn.nextElementSibling;
        btn.setAttribute('aria-expanded', String(!expanded));
        if (panel) panel.hidden = expanded;
      });
    });

    // =======================================================================
    // 3. Pack Selection, Summary & WhatsApp Prefill
    // =======================================================================
    var form = document.getElementById('codForm');
    var packCards = Array.from(document.querySelectorAll('.pack-card'));
    var submitBtn = document.getElementById('submitBtn');
    var submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
    var summaryPackName = document.getElementById('summaryPackName');
    var summarySubtotal = document.getElementById('summarySubtotal');
    var summaryTotal = document.getElementById('summaryTotal');
    var stickyPackLabel = document.getElementById('stickyPackLabel');
    var stickyPackPrice = document.getElementById('stickyPackPrice');
    var waFormDirectBtn = document.getElementById('waFormDirectBtn');
    var cartCounts = Array.from(document.querySelectorAll('.cart-count'));

    var isSubmitting = false;
    var getFirstPackKey = function () {
      var keys = Object.keys(CONFIG.packs);
      return keys.length ? keys[0] : 1;
    };
    var getQty = function () {
      var checked = form ? form.querySelector('input[name="q"]:checked') : null;
      return Number(checked ? checked.value : getFirstPackKey());
    };
    var getPack = function (q) {
      return CONFIG.packs[q] || CONFIG.packs[String(q)] || CONFIG.packs[getFirstPackKey()];
    };

    var syncPackUI = function () {
      var q = getQty();
      var pack = getPack(q);
      if (!pack) return;
      packCards.forEach(function (card) {
        card.classList.toggle('is-selected', Number(card.dataset.q) === q);
      });
      cartCounts.forEach(function (el) { el.textContent = String(q); });
      if (summaryPackName) summaryPackName.textContent = pack.label;
      if (summarySubtotal) summarySubtotal.textContent = pack.price + ' درهم';
      if (summaryTotal) summaryTotal.textContent = pack.price + ' درهم';
      if (stickyPackLabel) stickyPackLabel.textContent = pack.label;
      if (stickyPackPrice) stickyPackPrice.textContent = pack.price + ' درهم · توصيل مجاني';
      if (submitLabel && !isSubmitting) submitLabel.textContent = 'تأكيد الطلب الآن — ' + pack.price + ' درهم';
      var waOrderMsg = 'سلام، بغيت نطلب ' + pack.label + ' (' + pack.price + ' درهم · توصيل مجاني) من ' + CONFIG.brandName;
      if (waFormDirectBtn) waFormDirectBtn.href = waLink(waOrderMsg);
    };

    if (form) {
      form.querySelectorAll('input[name="q"]').forEach(function (r) {
        r.addEventListener('change', syncPackUI);
      });
    }

    ['waHeaderLink', 'waHeroBtn', 'waHelpFormLink', 'waHelpFaqLink', 'waFooterLink', 'waStickyBtn', 'waFloatDesktop'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.href = waLink(CONFIG.defaultWaMsg);
    });

    // Track InitiateCheckout once per page load & Contact on WhatsApp clicks
    var icFired = false;
    var fireInitiateCheckout = function () {
      if (icFired) return;
      icFired = true;
      var q = getQty();
      var pack = getPack(q);
      if (!pack) return;
      track('InitiateCheckout', {
        value: Number(pack.price),
        currency: 'MAD',
        num_items: Number(pack.q || q),
        content_ids: [CONFIG.contentId],
        content_type: 'product'
      });
    };

    document.querySelectorAll('.js-scroll-order').forEach(function (el) {
      el.addEventListener('click', fireInitiateCheckout);
    });

    if (form) {
      form.addEventListener('focusin', function (e) {
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.id !== 'hpField') {
          fireInitiateCheckout();
        }
      });
      form.addEventListener('input', function (e) {
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.id !== 'hpField') {
          fireInitiateCheckout();
        }
      });
    }

    document.querySelectorAll('.js-wa-track').forEach(function (el) {
      el.addEventListener('click', function () { track('Contact'); });
    });

    // =======================================================================
    // 4. Smart Sticky Bar
    // =======================================================================
    var stickyBar = document.getElementById('stickyBar');
    var heroCta = document.getElementById('heroCta');
    var orderSection = document.getElementById('order-form');
    var isInputFocused = false;
    var isKeyboardOpen = false;
    var isHeroVisible = !!heroCta;
    var isFormVisible = false;

    var syncSticky = function () {
      if (!stickyBar) return;
      var shouldShow = !isInputFocused && !isKeyboardOpen && !isHeroVisible && !isFormVisible;
      stickyBar.classList.toggle('is-visible', shouldShow);
      stickyBar.classList.toggle('is-hidden', !shouldShow);
      stickyBar.setAttribute('aria-hidden', String(!shouldShow));
    };

    if (global.visualViewport) {
      global.visualViewport.addEventListener('resize', function () {
        isKeyboardOpen = global.visualViewport.height < global.innerHeight * 0.78;
        syncSticky();
      });
    }

    if (form) {
      form.addEventListener('focusin', function (e) {
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) {
          isInputFocused = true;
          syncSticky();
        }
      });
      form.addEventListener('focusout', function () {
        setTimeout(function () {
          var ae = document.activeElement;
          isInputFocused = !!(ae && form.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName));
          syncSticky();
        }, 120);
      });
    }

    if ('IntersectionObserver' in global) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.target === heroCta) isHeroVisible = en.isIntersecting;
          if (en.target === orderSection) isFormVisible = en.isIntersecting;
        });
        syncSticky();
      }, { threshold: 0.05 });
      if (heroCta) io.observe(heroCta);
      if (orderSection) io.observe(orderSection);
    }

    // =======================================================================
    // 5. Moroccan City Autocomplete & Resolver (80+ cities + Apps Script sync)
    // =======================================================================
    var arByLat = Object.create(null);
    var latByAr = Object.create(null);
    AR_CITY_LIST.forEach(function (entry) {
      var fr = entry[0], ar = entry[1], alts = entry[2] || [];
      var k = normLat(fr);
      arByLat[k] = ar;
      [ar].concat(alts).forEach(function (a) {
        var na = normAr(a);
        if (!na) return;
        latByAr[na] = fr;
        latByAr[na.replace(/^ال/, '')] = fr;
      });
    });

    var cityItems = AR_CITY_LIST.map(function (entry) {
      var fr = entry[0], ar = entry[1], alts = entry[2] || [];
      return {
        fr: fr,
        ar: ar,
        lat: normLat(fr),
        arTerms: [ar].concat(alts).map(normAr).filter(Boolean)
      };
    });

    function mergeCities(names) {
      var byLat = new Map();
      cityItems.forEach(function (it) { byLat.set(it.lat, it); });
      (names || []).forEach(function (name) {
        var lat = normLat(name);
        if (!lat) return;
        if (byLat.has(lat)) {
          byLat.get(lat).fr = name;
        } else {
          var ar = arByLat[lat] || '';
          byLat.set(lat, { fr: name, ar: ar, lat: lat, arTerms: ar ? [normAr(ar)] : [] });
        }
      });
      cityItems = Array.from(byLat.values());
    }

    try {
      var cachedCities = safeSessionGet('alb_cities');
      if (cachedCities) mergeCities(JSON.parse(cachedCities));
    } catch (_) {}

    fetch(CONFIG.script + '?action=cities', { redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && Array.isArray(d.cities) && d.cities.length) {
          safeSessionSet('alb_cities', JSON.stringify(d.cities));
          mergeCities(d.cities);
        }
      }).catch(function () {});

    var villeInput = document.getElementById('ville');
    var cityList = document.getElementById('cityList');

    function searchCities(q) {
      var qLat = normLat(q);
      var qAr = normAr(q);
      var qArNoAl = qAr.replace(/^ال/, '');
      if (!qLat && !qAr) return cityItems.slice(0, 12);

      var scored = [];
      for (var i = 0; i < cityItems.length; i++) {
        var it = cityItems[i];
        var score = 0;
        if (qLat) {
          if (it.lat === qLat) score = 100;
          else if (it.lat.startsWith(qLat)) score = 80;
          else if (it.lat.indexOf(qLat) !== -1) score = 50;
        }
        if (!score && qAr) {
          for (var j = 0; j < it.arTerms.length; j++) {
            var t = it.arTerms[j];
            var tNoAl = t.replace(/^ال/, '');
            if (t === qAr || (qArNoAl && tNoAl === qArNoAl)) { score = 100; break; }
            if (t.startsWith(qAr) || (qArNoAl && tNoAl.startsWith(qArNoAl))) score = Math.max(score, 80);
            else if (t.indexOf(qAr) !== -1 || (qArNoAl && tNoAl.indexOf(qArNoAl) !== -1)) score = Math.max(score, 50);
          }
        }
        if (score) scored.push([score, it]);
      }
      scored.sort(function (a, b) { return b[0] - a[0] || a[1].fr.length - b[1].fr.length; });
      return scored.slice(0, 12).map(function (x) { return x[1]; });
    }

    function resolveCity(raw) {
      var v = String(raw || '').trim();
      if (!v) return '';
      var qAr = normAr(v);
      var qArNoAl = qAr.replace(/^ال/, '');
      var aliasFr = latByAr[qAr] || latByAr[qArNoAl];
      var targetLat = normLat(aliasFr || v);
      if (targetLat) {
        var exact = cityItems.find(function (it) { return it.lat === targetLat; });
        if (exact) return exact.fr;
        var compact = targetLat.replace(/\s+/g, '');
        var soft = cityItems.find(function (it) { return it.lat.replace(/\s+/g, '') === compact; });
        if (soft) return soft.fr;
      }
      return aliasFr || v;
    }

    var cityInteracting = false;
    var cityTouchStart = null;

    var closeCityList = function () {
      if (cityList) cityList.hidden = true;
      if (villeInput) villeInput.setAttribute('aria-expanded', 'false');
    };

    var renderCities = function (q) {
      if (!cityList || !villeInput) return;
      var items = searchCities(q);
      if (!items.length) {
        closeCityList();
        return;
      }
      cityList.innerHTML = items.map(function (it) {
        var label = escapeHtml(it.ar || it.fr);
        var val = escapeHtml(it.ar || it.fr);
        var lat = it.ar ? '<small class="lat">' + escapeHtml(it.fr) + '</small>' : '';
        return '<li role="option" data-v="' + val + '"><span>' + label + '</span>' + lat + '</li>';
      }).join('');
      cityList.hidden = false;
      villeInput.setAttribute('aria-expanded', 'true');
    };

    if (villeInput && cityList) {
      villeInput.addEventListener('focus', function () { renderCities(villeInput.value); });
      villeInput.addEventListener('input', function () { renderCities(villeInput.value); });
      villeInput.addEventListener('blur', function () {
        setTimeout(function () { if (!cityInteracting) closeCityList(); }, 180);
      });
      cityList.addEventListener('pointerdown', function (e) {
        cityInteracting = true;
        cityTouchStart = { x: e.clientX, y: e.clientY };
        if (e.pointerType === 'mouse') e.preventDefault();
      });
      cityList.addEventListener('pointercancel', function () {
        cityInteracting = false;
        cityTouchStart = null;
      });
      cityList.addEventListener('click', function (e) {
        var li = e.target.closest('li[data-v]');
        cityInteracting = false;
        if (!li) return;
        if (cityTouchStart && Math.hypot(e.clientX - cityTouchStart.x, e.clientY - cityTouchStart.y) > 12) return;
        villeInput.value = li.dataset.v;
        clearFieldErr('ville');
        closeCityList();
      });
    }

    // =======================================================================
    // 6. Meta Attribution, Validation & Resilient Form Submit (with 1x Retry)
    // =======================================================================
    var getFbp = function () {
      var c = safeCookieGet('_fbp');
      if (c) { safeStorageSet('_fbp', c); return c; }
      return safeStorageGet('_fbp');
    };

    var getFbc = function () {
      var c = safeCookieGet('_fbc');
      if (c) { safeSessionSet('_fbc', c); safeStorageSet('_fbc', c); return c; }
      var sess = safeSessionGet('_fbc');
      if (sess) return sess;
      var fbclid = qs.get('fbclid');
      if (fbclid) {
        var val = 'fb.1.' + Date.now() + '.' + fbclid;
        safeSessionSet('_fbc', val);
        safeStorageSet('_fbc', val);
        return val;
      }
      return safeStorageGet('_fbc');
    };

    var newOrderId = function () {
      return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    };
    var orderId = newOrderId();

    function clearFieldErr(id) {
      var el = document.getElementById(id);
      var errEl = document.getElementById('err_' + id);
      if (el) el.classList.remove('is-invalid');
      if (errEl) errEl.textContent = '';
    }

    ['nom', 'tel', 'ville', 'adresse'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var onEdit = function () { clearFieldErr(id); };
      el.addEventListener('input', onEdit);
      el.addEventListener('change', onEdit);
    });

    function clearErrors() {
      ['nom', 'tel', 'ville', 'adresse'].forEach(clearFieldErr);
      var alertEl = document.getElementById('formAlert');
      if (alertEl) { alertEl.hidden = true; alertEl.textContent = ''; }
      var fbBox = document.getElementById('waFallbackBox');
      if (fbBox) fbBox.hidden = true;
    }

    function setFieldErr(id, msg) {
      var el = document.getElementById(id);
      var errEl = document.getElementById('err_' + id);
      if (el) el.classList.add('is-invalid');
      if (errEl) errEl.textContent = msg;
      return el;
    }

    async function postOrderOnce(payload) {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var abortTimer = ctrl ? setTimeout(function () { ctrl.abort(); }, CONFIG.timeoutMs) : null;
      try {
        var r = await fetch(CONFIG.script, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          redirect: 'follow',
          signal: ctrl ? ctrl.signal : undefined,
          body: JSON.stringify(payload)
        });
        if (!r.ok) return { ok: false, error: 'network', transient: true };
        var j = await r.json();
        if (j && j.ok === true) return { ok: true, error: '', transient: false };
        var errCode = j && j.error ? String(j.error) : 'server';
        var isTransient = errCode === 'busy' || errCode === 'server';
        return { ok: false, error: errCode, transient: isTransient };
      } catch (_) {
        return { ok: false, error: 'network', transient: true };
      } finally {
        if (abortTimer) clearTimeout(abortTimer);
      }
    }

    async function postOrderWithRetry(payload) {
      var res = await postOrderOnce(payload);
      if (res.ok || !res.transient) return res;
      if (isSubmitting && submitLabel) submitLabel.textContent = 'جاري إعادة المحاولة…';
      await wait(CONFIG.retryDelayMs);
      return postOrderOnce(payload);
    }

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (isSubmitting) return;
        clearErrors();

        var nom = form.nom.value.trim();
        var phone = parsePhone(form.tel.value);
        var villeRaw = form.ville.value.trim();
        var adresse = form.adresse.value.trim();

        var firstBad = null;
        if (nom.length < 2) firstBad = firstBad || setFieldErr('nom', 'المرجو إدخال الاسم الكامل.');
        if (!phone.ok) firstBad = firstBad || setFieldErr('tel', 'المرجو إدخال رقم هاتف مغربي صحيح (06/07…).');
        if (villeRaw.length < 2) firstBad = firstBad || setFieldErr('ville', 'المرجو إدخال المدينة.');
        if (adresse.length < 3) firstBad = firstBad || setFieldErr('adresse', 'المرجو إدخال العنوان الكامل.');

        if (firstBad) {
          firstBad.focus();
          firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        var ville = resolveCity(villeRaw);
        var q = getQty();
        var pack = getPack(q);
        var leadEventId = 'lead_' + orderId;
        var purchaseEventId = 'pur_' + orderId;

        isSubmitting = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.classList.add('is-loading');
        }
        if (submitLabel) submitLabel.textContent = 'جاري تسجيل طلبك…';

        var waMsg = [
          'طلب جديد · ' + CONFIG.brandName,
          'العرض: ' + pack.label,
          'المجموع: ' + pack.price + ' درهم (توصيل مجاني · الدفع عند الاستلام)',
          'الاسم: ' + nom,
          'الهاتف: ' + phone.local,
          'المدينة: ' + ville,
          'العنوان: ' + adresse,
          src ? 'المصدر: ' + src : ''
        ].filter(Boolean).join('\n');

        var hpEl = document.getElementById('hpField') || form.querySelector('[name="alb_hp_url"]');
        var payload = {
          product: CONFIG.product,
          pack_name: pack.label,
          price: Number(pack.price),
          q: q,
          id: orderId,
          event_id: leadEventId,
          purchase_event_id: purchaseEventId,
          nom: nom,
          tel: phone.local,
          ville: ville,
          adresse: adresse,
          src: src,
          alb_hp_url: hpEl ? hpEl.value : '',
          fbp: getFbp(),
          fbc: getFbc(),
          event_source_url: global.location.href,
          user_agent: navigator.userAgent
        };

        var slowTimer = setTimeout(function () {
          if (isSubmitting && submitLabel) submitLabel.textContent = 'جاري تأكيد الطلب، لحظات فقط…';
        }, 6000);

        var result;
        try {
          result = await postOrderWithRetry(payload);
        } finally {
          clearTimeout(slowTimer);
        }

        if (!result.ok) {
          isSubmitting = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.classList.remove('is-loading');
          }
          if (submitLabel) submitLabel.textContent = 'تأكيد الطلب الآن — ' + pack.price + ' درهم';

          var serverErr = result.error;
          var alertEl = document.getElementById('formAlert');
          if (alertEl) {
            if (serverErr === 'too many' || serverErr === 'too many orders this hour') {
              alertEl.textContent = 'وصلتي للحد المسموح من الطلبات دابا. تقدري تكمّلي الطلب مباشرة عبر الواتساب:';
            } else if (serverErr === 'missing fields') {
              alertEl.textContent = 'عافاك تأكدي من المعلومات (الاسم، رقم هاتف مغربي صحيح، المدينة والعنوان) وعاودي الإرسال.';
            } else if (serverErr === 'busy') {
              alertEl.textContent = 'السيرفر مشغول شوية دابا، عاودي الضغط على الزر بعد ثواني أو اطلبي عبر الواتساب.';
            } else {
              alertEl.textContent = 'وقع مشكل فالاتصال أو انتهت المهلة. عاودي المحاولة ولا صيفطي الطلب مباشرة فواتساب:';
            }
            alertEl.hidden = false;
          }
          var fbBox = document.getElementById('waFallbackBox');
          var fbBtn = document.getElementById('waFallbackBtn');
          if (fbBtn) fbBtn.href = waLink(waMsg);
          if (fbBox) fbBox.hidden = false;
          if (alertEl) alertEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        // Fire deduplicated browser Lead (+ optional Purchase) matched with server CAPI
        track('Lead', {
          currency: 'MAD',
          value: Number(pack.price),
          content_ids: [CONFIG.contentId],
          content_name: CONFIG.name,
          content_type: 'product',
          num_items: q
        }, { eventID: leadEventId });

        if (CONFIG.firePurchaseOnSubmit) {
          track('Purchase', {
            value: Number(pack.price),
            currency: 'MAD',
            content_ids: [CONFIG.contentId],
            content_name: CONFIG.name,
            content_type: 'product',
            num_items: q
          }, { eventID: purchaseEventId });
        }

        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
        }
        orderId = newOrderId();

        var tyName = document.getElementById('tyName');
        var tyPhone = document.getElementById('tyPhone');
        var tyCity = document.getElementById('tyCity');
        var tyPack = document.getElementById('tyPack');
        var tyTotal = document.getElementById('tyTotal');
        var tyWaBtn = document.getElementById('tyWaBtn');
        if (tyName) tyName.textContent = nom;
        if (tyPhone) tyPhone.textContent = phone.local;
        if (tyCity) tyCity.textContent = ville;
        if (tyPack) tyPack.textContent = pack.label;
        if (tyTotal) tyTotal.textContent = pack.price + ' درهم (توصيل مجاني)';
        if (tyWaBtn) tyWaBtn.href = waLink(waMsg);

        form.hidden = true;
        var tyCard = document.getElementById('thankYouCard');
        if (tyCard) {
          tyCard.hidden = false;
          tyCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }

    var newOrderBtn = document.getElementById('newOrderBtn');
    if (newOrderBtn && form) {
      newOrderBtn.addEventListener('click', function () {
        var tyCard = document.getElementById('thankYouCard');
        if (tyCard) tyCard.hidden = true;
        form.reset();
        clearErrors();
        syncPackUI();
        form.hidden = false;
      });
    }

    // Re-enable submit button & sync prices if returning via bfcache
    global.addEventListener('pageshow', function () {
      isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('is-loading');
      }
      syncPackUI();
    });

    syncPackUI();
  }

  global.AlBarakaCOD = {
    init: init,
    parsePhone: parsePhone,
    AR_CITY_LIST: AR_CITY_LIST
  };

  // Auto-init if window.ALB_CONFIG is already defined
  if (global.ALB_CONFIG) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(global.ALB_CONFIG); });
    } else {
      init(global.ALB_CONFIG);
    }
  }
})(window);
