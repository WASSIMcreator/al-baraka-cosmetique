(function () {
  'use strict';

  const CONFIG = {
    product: 'sleep_vitc_pack',
    whatsapp: '212706828446',
    metaPixel: '1521469313162842',
    contentId: 'pack-sleep-melatonine-vitc',
    name: 'Pack Sommeil & Énergie (Sleep Melatonin 10mg + Vitamine C)',
    packs: {
      1: { q: 1, label: '1 Pack (ميلاتونين + فيتامين C)', price: 239 },
      2: { q: 2, label: '2 Packs (2 ميلاتونين + 2 فيتامين C)', price: 429 }
    },
    script: 'https://script.google.com/macros/s/AKfycbw9bqHm5sMdjRlY6XCopMk5S5Fnhsn74mLirwllox8x_ef28kxWh0Ja46yyI-K9q96yYA/exec'
  };

  const AR_CITY_LIST = [
    ['Casablanca','الدار البيضاء',['دار البيضاء','كازا','كازابلانكا']],
    ['Rabat','الرباط',['رباط']],
    ['Salé','سلا',[]],
    ['Sala Al Jadida','سلا الجديدة',[]],
    ['Tanger','طنجة',['طنجه']],
    ['Marrakech','مراكش',[]],
    ['Fès','فاس',[]],
    ['Meknès','مكناس',[]],
    ['Agadir','أكادير',['اكادير','أڭادير','اغادير']],
    ['Oujda','وجدة',['وجده']],
    ['Kénitra','القنيطرة',['قنيطرة','القنيطره','قنيطره']],
    ['Tétouan','تطوان',[]],
    ['Mohammedia','المحمدية',['محمدية','المحمديه']],
    ['Safi','آسفي',['اسفي','اصفي']],
    ['El Jadida','الجديدة',['جديدة','الجديده']],
    ['Beni Mellal','بني ملال',[]],
    ['Nador','الناظور',['ناظور','الناضور','ناضور']],
    ['Taza','تازة',['تازه']],
    ['Settat','سطات',[]],
    ['Berrechid','برشيد',[]],
    ['Khouribga','خريبكة',['خريبكه','خريبڭة']],
    ['Laâyoune','العيون',['عيون']],
    ['Dakhla','الداخلة',['داخلة','الداخله']],
    ['Larache','العرائش',['عرائش']],
    ['Ksar El Kebir','القصر الكبير',['قصر الكبير']],
    ['Al Hoceima','الحسيمة',['حسيمة','الحسيمه']],
    ['Taroudant','تارودانت',[]],
    ['Inezgane','إنزكان',['انزكان','انزڭان']],
    ['Ait Melloul','آيت ملول',['ايت ملول']],
    ['Témara','تمارة',['تماره']],
    ['Essaouira','الصويرة',['صويرة','الصويره']],
    ['Ouarzazate','ورزازات',[]],
    ['Errachidia','الراشيدية',['راشيدية','الرشيدية','الراشيديه']],
    ['Guelmim','كلميم',['ڭلميم']],
    ['Tiznit','تيزنيت',['تزنيت']],
    ['Chefchaouen','شفشاون',['الشاون','شاون']],
    ['Taourirt','تاوريرت',[]],
    ['Berkane','بركان',[]],
    ['Sidi Kacem','سيدي قاسم',[]],
    ['Sidi Slimane','سيدي سليمان',[]],
    ['Youssoufia','اليوسفية',['يوسفية','اليوسفيه']],
    ['Benguerir','بن جرير',['بنجرير','بن ڭرير']],
    ['El Kelaa Des Sraghna','قلعة السراغنة',['قلعه السراغنه']],
    ['Khénifra','خنيفرة',['خنيفره']],
    ['Fquih Ben Salah','الفقيه بن صالح',['فقيه بن صالح']],
    ['Sidi Bennour','سيدي بنور',[]],
    ['Oulad Teima','أولاد تايمة',['اولاد تايمة','ولاد تايمة','اولاد تايمه']],
    ['Tiflet','تيفلت',[]],
    ['Khémisset','الخميسات',['خميسات']],
    ['Ifrane','إفران',['افران']],
    ['Azrou','أزرو',['ازرو']],
    ['Sefrou','صفرو',[]],
    ['Ouazzane','وزان',[]],
    ['Fnideq','الفنيدق',['فنيدق']],
    ['M\'diq','المضيق',['مضيق']],
    ['Martil','مرتيل',[]],
    ['Asilah','أصيلة',['اصيلة','اصيله']],
    ['Bouznika','بوزنيقة',['بوزنيقه']],
    ['Skhirat','الصخيرات',['صخيرات']],
    ['Benslimane','بنسليمان',[]],
    ['Smara','السمارة',['سمارة','السماره']],
    ['Tan-Tan','طانطان',['طان طان']],
    ['Zagora','زاكورة',['زاڭورة','زاكوره']],
    ['Tinghir','تنغير',[]],
    ['Midelt','ميدلت',[]],
    ['Guercif','جرسيف',['ڭرسيف']],
    ['Driouch','الدريوش',['دريوش']],
    ['El Aroui','العروي',['عروي']],
    ['Azemmour','أزمور',['ازمور']],
    ['Oued Zem','وادي زم',['واد زم']],
    ['Bejaad','أبي الجعد',['ابي الجعد','بجعد']],
    ['Azilal','أزيلال',['ازيلال']],
    ['Demnate','دمنات',[]],
    ['Chichaoua','شيشاوة',['شيشاوه']],
    ['Biougra','بيوكرى',['بيوڭرى','بيوكري']],
    ['Dcheira','الدشيرة',['دشيرة']],
    ['Bouskoura','بوسكورة',['بوسكوره']],
    ['Dar Bouazza','دار بوعزة',['دار بوعزه']],
    ['Souk El Arbaa','سوق الأربعاء',['سوق الاربعاء']],
    ['Sidi Yahya El Gharb','سيدي يحيى الغرب',['سيدي يحيي الغرب']]
  ];

  // Safe WebView cookie & storage wrappers
  const safeCookieGet = (name) => {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (e) { return ''; }
  };
  const safeStorageGet = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const safeStorageSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const safeSessionGet = (k) => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const safeSessionSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };

  const track = (ev, data, opts) => {
    try {
      if (window.fbq) opts ? window.fbq('track', ev, data || {}, opts) : window.fbq('track', ev, data || {});
    } catch (e) {}
  };

  const qs = new URLSearchParams(window.location.search);
  // Early fbclid capture (survives in-page reloads even if _fbc cookie is blocked in IG/FB IAB)
  const initialFbclid = qs.get('fbclid');
  if (initialFbclid) {
    const earlyFbc = 'fb.1.' + Date.now() + '.' + initialFbclid;
    safeSessionSet('_fbc', earlyFbc);
    safeStorageSet('_fbc', earlyFbc);
  }
  const src = [qs.get('utm_source'), qs.get('utm_campaign'), qs.get('utm_content')].filter(Boolean).join(' / ');
  const waLink = (text) => 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text);

  // =========================================================================
  // 1. Hero Gallery
  // =========================================================================
  const slides = Array.from(document.querySelectorAll('#gallerySlides .gallery-slide'));
  const thumbs = Array.from(document.querySelectorAll('#galleryThumbs .thumb-btn'));
  let curSlide = 0;

  const setSlide = (idx) => {
    if (!slides.length) return;
    curSlide = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('is-active', i === curSlide));
    thumbs.forEach((t, i) => {
      const active = i === curSlide;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
  };

  document.getElementById('galleryPrev')?.addEventListener('click', () => setSlide(curSlide - 1));
  document.getElementById('galleryNext')?.addEventListener('click', () => setSlide(curSlide + 1));
  thumbs.forEach((btn) => btn.addEventListener('click', () => setSlide(Number(btn.dataset.slide || 0))));

  // =========================================================================
  // 2. FAQ Accordion
  // =========================================================================
  document.querySelectorAll('#faqList .faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      const panel = btn.nextElementSibling;
      btn.setAttribute('aria-expanded', String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  });

  // =========================================================================
  // 3. Pack Selection, Summary & WhatsApp Prefill
  // =========================================================================
  const form = document.getElementById('codForm');
  const packCards = Array.from(document.querySelectorAll('.pack-card'));
  const submitBtn = document.getElementById('submitBtn');
  const submitLabel = submitBtn?.querySelector('.btn-label');
  const summaryPackName = document.getElementById('summaryPackName');
  const summarySubtotal = document.getElementById('summarySubtotal');
  const summaryTotal = document.getElementById('summaryTotal');
  const stickyPackLabel = document.getElementById('stickyPackLabel');
  const stickyPackPrice = document.getElementById('stickyPackPrice');
  const waFormDirectBtn = document.getElementById('waFormDirectBtn');

  let isSubmitting = false;
  const getQty = () => Number(form?.querySelector('input[name="q"]:checked')?.value || 1);

  const syncPackUI = () => {
    const q = getQty();
    const pack = CONFIG.packs[q] || CONFIG.packs[1];
    packCards.forEach((card) => card.classList.toggle('is-selected', Number(card.dataset.q) === q));
    if (summaryPackName) summaryPackName.textContent = pack.label;
    if (summarySubtotal) summarySubtotal.textContent = pack.price + ' درهم';
    if (summaryTotal) summaryTotal.textContent = pack.price + ' درهم';
    if (stickyPackLabel) stickyPackLabel.textContent = pack.label;
    if (stickyPackPrice) stickyPackPrice.textContent = pack.price + ' درهم · توصيل مجاني';
    if (submitLabel && !isSubmitting) submitLabel.textContent = 'تأكيد الطلب الآن — ' + pack.price + ' درهم';
    const waOrderMsg = 'سلام، بغيت نطلب ' + pack.label + ' (' + pack.price + ' درهم · توصيل مجاني) من AL BARAKA';
    if (waFormDirectBtn) waFormDirectBtn.href = waLink(waOrderMsg);
  };

  form?.querySelectorAll('input[name="q"]').forEach((r) => r.addEventListener('change', syncPackUI));

  const waDefaultMsg = 'سلام، بغيت نعرف كثر أو نطلب باك النوم العميق والنشاط (Sleep Melatonin + Vitamine C · 239 درهم) من AL BARAKA';
  ['waHeaderLink', 'waHeroBtn', 'waHelpFormLink', 'waHelpFaqLink', 'waFooterLink', 'waStickyBtn', 'waFloatDesktop'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = waLink(waDefaultMsg);
  });

  // Track InitiateCheckout (once per page load: first scroll-CTA click OR first form interaction) & Contact
  let icFired = false;
  const fireInitiateCheckout = () => {
    if (icFired) return;
    icFired = true;
    const pack = CONFIG.packs[getQty()] || CONFIG.packs[1];
    track('InitiateCheckout', {
      value: pack.price,
      currency: 'MAD',
      num_items: pack.q,
      content_ids: [CONFIG.contentId],
      content_type: 'product'
    });
  };

  document.querySelectorAll('.js-scroll-order').forEach((el) => {
    el.addEventListener('click', fireInitiateCheckout);
  });

  form?.addEventListener('focusin', (e) => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.id !== 'hpField') {
      fireInitiateCheckout();
    }
  });
  form?.addEventListener('input', (e) => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.id !== 'hpField') {
      fireInitiateCheckout();
    }
  });

  document.querySelectorAll('.js-wa-track').forEach((el) => {
    el.addEventListener('click', () => track('Contact'));
  });

  // =========================================================================
  // 4. Smart Sticky Bar (auto-hide on input focus, iOS keyboard, hero in view, or form in view)
  // =========================================================================
  const stickyBar = document.getElementById('stickyBar');
  const heroCta = document.getElementById('heroCta');
  const orderSection = document.getElementById('order-form');
  let isInputFocused = false, isKeyboardOpen = false, isHeroVisible = true, isFormVisible = false;

  const syncSticky = () => {
    if (!stickyBar) return;
    const shouldShow = !isInputFocused && !isKeyboardOpen && !isHeroVisible && !isFormVisible;
    stickyBar.classList.toggle('is-visible', shouldShow);
    stickyBar.classList.toggle('is-hidden', !shouldShow);
    stickyBar.setAttribute('aria-hidden', String(!shouldShow));
  };

  if (window.visualViewport) {
    const syncViewport = () => {
      isKeyboardOpen = window.visualViewport.height < window.innerHeight * 0.78;
      syncSticky();
    };
    window.visualViewport.addEventListener('resize', syncViewport);
  }

  form?.addEventListener('focusin', (e) => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) {
      isInputFocused = true;
      syncSticky();
    }
  });
  form?.addEventListener('focusout', () => {
    setTimeout(() => {
      const ae = document.activeElement;
      isInputFocused = !!(ae && form.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName));
      syncSticky();
    }, 120);
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.target === heroCta) isHeroVisible = en.isIntersecting;
        if (en.target === orderSection) isFormVisible = en.isIntersecting;
      });
      syncSticky();
    }, { threshold: 0.05 });
    if (heroCta) io.observe(heroCta);
    if (orderSection) io.observe(orderSection);
  }

  // =========================================================================
  // 5. Moroccan City Autocomplete & Resolver
  // =========================================================================
  const normAr = (s) => String(s || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  const normLat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();

  const cityIndex = new Map();
  AR_CITY_LIST.forEach(([fr, ar, alts]) => cityIndex.set(fr, { fr, ar, keys: [normLat(fr), normAr(ar), ...(alts || []).map(normAr)] }));
  try {
    const cached = safeSessionGet('alb_cities');
    if (cached) JSON.parse(cached).forEach((fr) => { if (!cityIndex.has(fr)) cityIndex.set(fr, { fr, ar: '', keys: [normLat(fr)] }); });
  } catch (e) {}

  fetch(CONFIG.script + '?action=cities', { redirect: 'follow' })
    .then((r) => r.json())
    .then((d) => {
      if (d && Array.isArray(d.cities) && d.cities.length) {
        safeSessionSet('alb_cities', JSON.stringify(d.cities));
        d.cities.forEach((fr) => { if (!cityIndex.has(fr)) cityIndex.set(fr, { fr, ar: '', keys: [normLat(fr)] }); });
      }
    }).catch(() => {});

  const villeInput = document.getElementById('ville');
  const cityList = document.getElementById('cityList');

  const resolveCity = (raw) => {
    const v = String(raw || '').trim();
    const kAr = normAr(v), kLat = normLat(v);
    for (const [, it] of cityIndex) {
      if (it.keys.includes(kLat) || it.keys.includes(kAr)) return it.fr;
    }
    return v;
  };

  const renderCities = (q) => {
    if (!cityList || !villeInput) return;
    const kAr = normAr(q), kLat = normLat(q);
    const items = [];
    for (const [, it] of cityIndex) {
      if (!q || it.keys.some((k) => k.includes(kAr) || k.includes(kLat))) items.push(it);
      if (items.length >= 12) break;
    }
    cityList.innerHTML = '';
    if (!items.length) {
      cityList.hidden = true;
      villeInput.setAttribute('aria-expanded', 'false');
      return;
    }
    items.forEach((it) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.innerHTML = '<span>' + (it.ar || it.fr) + '</span>' + (it.ar ? '<small class="lat">' + it.fr + '</small>' : '');
      li.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        villeInput.value = it.ar || it.fr;
        cityList.hidden = true;
        villeInput.setAttribute('aria-expanded', 'false');
      });
      cityList.appendChild(li);
    });
    cityList.hidden = false;
    villeInput.setAttribute('aria-expanded', 'true');
  };

  villeInput?.addEventListener('focus', () => renderCities(villeInput.value));
  villeInput?.addEventListener('input', () => renderCities(villeInput.value));
  villeInput?.addEventListener('blur', () => setTimeout(() => {
    if (cityList) cityList.hidden = true;
    villeInput.setAttribute('aria-expanded', 'false');
  }, 150));

  // =========================================================================
  // 6. Phone Normalization & Form Submit (WebView-Safe)
  // =========================================================================
  const normDigits = (s) => String(s || '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));

  const parsePhone = (raw) => {
    let d = normDigits(raw).replace(/[\s\-.()]/g, '').replace(/[^\d+]/g, '');
    if (d.startsWith('+')) d = d.slice(1);
    if (d.startsWith('00212')) d = '212' + d.slice(5);
    d = d.replace(/\D/g, '');
    let e164 = '';
    if (/^212[5-7]\d{8}$/.test(d)) e164 = d;
    else if (/^0[5-7]\d{8}$/.test(d)) e164 = '212' + d.slice(1);
    else if (/^[5-7]\d{8}$/.test(d)) e164 = '212' + d;
    return { ok: /^212[5-7]\d{8}$/.test(e164), local: e164 ? '0' + e164.slice(3) : '' };
  };

  const getFbp = () => safeCookieGet('_fbp') || safeStorageGet('_fbp');
  const getFbc = () => {
    const c = safeCookieGet('_fbc');
    if (c) return c;
    const sess = safeSessionGet('_fbc');
    if (sess) return sess;
    const fbclid = qs.get('fbclid');
    if (fbclid) {
      const val = 'fb.1.' + Date.now() + '.' + fbclid;
      safeSessionSet('_fbc', val);
      safeStorageSet('_fbc', val);
      return val;
    }
    return safeStorageGet('_fbc');
  };

  const newOrderId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let orderId = newOrderId();

  const clearFieldErr = (id) => {
    const el = document.getElementById(id);
    const errEl = document.getElementById('err_' + id);
    if (el) el.classList.remove('is-invalid');
    if (errEl) errEl.textContent = '';
  };

  // Live validation feedback for typing & mobile autofill (input + change)
  ['nom', 'tel', 'ville', 'adresse'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const onFieldEdit = () => clearFieldErr(id);
    el.addEventListener('input', onFieldEdit);
    el.addEventListener('change', onFieldEdit);
  });

  const clearErrors = () => {
    ['nom', 'tel', 'ville', 'adresse'].forEach(clearFieldErr);
    const alertEl = document.getElementById('formAlert');
    if (alertEl) { alertEl.hidden = true; alertEl.textContent = ''; }
    const fbBox = document.getElementById('waFallbackBox');
    if (fbBox) fbBox.hidden = true;
  };

  const setFieldErr = (id, msg) => {
    const el = document.getElementById(id);
    const errEl = document.getElementById('err_' + id);
    if (el) el.classList.add('is-invalid');
    if (errEl) errEl.textContent = msg;
    return el;
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    clearErrors();

    const nom = form.nom.value.trim();
    const phone = parsePhone(form.tel.value);
    const villeRaw = form.ville.value.trim();
    const adresse = form.adresse.value.trim();

    let firstBad = null;
    if (nom.length < 2) firstBad = firstBad || setFieldErr('nom', 'المرجو إدخال الاسم الكامل.');
    if (!phone.ok) firstBad = firstBad || setFieldErr('tel', 'المرجو إدخال رقم هاتف مغربي صحيح (06/07…).');
    if (villeRaw.length < 2) firstBad = firstBad || setFieldErr('ville', 'المرجو إدخال المدينة.');
    if (adresse.length < 3) firstBad = firstBad || setFieldErr('adresse', 'المرجو إدخال العنوان الكامل.');

    if (firstBad) {
      firstBad.focus();
      firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const ville = resolveCity(villeRaw);
    const q = getQty();
    const pack = CONFIG.packs[q] || CONFIG.packs[1];
    const leadEventId = 'lead_' + orderId;
    const purchaseEventId = 'pur_' + orderId;

    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');
    if (submitLabel) submitLabel.textContent = 'جاري تسجيل طلبك…';

    const waMsg = [
      'طلب جديد · AL BARAKA',
      'العرض: ' + pack.label,
      'المجموع: ' + pack.price + ' درهم (توصيل مجاني · الدفع عند الاستلام)',
      'الاسم: ' + nom,
      'الهاتف: ' + phone.local,
      'المدينة: ' + ville,
      'العنوان: ' + adresse,
      src ? 'المصدر: ' + src : ''
    ].filter(Boolean).join('\n');

    let ok = false, serverErr = '';
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const slowTimer = setTimeout(() => {
      if (isSubmitting && submitLabel) submitLabel.textContent = 'جاري تأكيد الطلب، لحظات فقط…';
    }, 6000);
    const abortTimer = ctrl ? setTimeout(() => ctrl.abort(), 30000) : null;
    const hpEl = document.getElementById('hpField');

    try {
      const r = await fetch(CONFIG.script, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({
          product: CONFIG.product,
          id: orderId,
          event_id: leadEventId,
          purchase_event_id: purchaseEventId,
          nom,
          tel: phone.local,
          ville,
          adresse,
          q,
          src,
          alb_hp_url: hpEl ? hpEl.value : '',
          fbp: getFbp(),
          fbc: getFbc(),
          event_source_url: window.location.href,
          user_agent: navigator.userAgent
        })
      });
      const j = await r.json();
      ok = !!(j && j.ok === true);
      if (!ok && j && j.error) serverErr = String(j.error);
    } catch (_) {
      serverErr = 'network';
    } finally {
      clearTimeout(slowTimer);
      if (abortTimer) clearTimeout(abortTimer);
    }

    if (!ok) {
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-loading');
      if (submitLabel) submitLabel.textContent = 'تأكيد الطلب الآن — ' + pack.price + ' درهم';

      const alertEl = document.getElementById('formAlert');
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
      const fbBox = document.getElementById('waFallbackBox');
      const fbBtn = document.getElementById('waFallbackBtn');
      if (fbBtn) fbBtn.href = waLink(waMsg);
      if (fbBox) fbBox.hidden = false;
      alertEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // Fire deduplicated browser Lead + Purchase (matched with server CAPI via distinct eventIDs)
    track('Lead', {
      currency: 'MAD',
      value: Number(pack.price),
      content_ids: [CONFIG.contentId],
      content_name: CONFIG.name,
      content_type: 'product',
      num_items: q
    }, { eventID: leadEventId });

    track('Purchase', {
      value: Number(pack.price),
      currency: 'MAD',
      content_ids: [CONFIG.contentId],
      content_name: CONFIG.name,
      content_type: 'product',
      num_items: q
    }, { eventID: purchaseEventId });

    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.classList.remove('is-loading');
    orderId = newOrderId();

    document.getElementById('tyName').textContent = nom;
    document.getElementById('tyPhone').textContent = phone.local;
    document.getElementById('tyCity').textContent = ville;
    document.getElementById('tyPack').textContent = pack.label;
    document.getElementById('tyTotal').textContent = pack.price + ' درهم (توصيل مجاني)';
    const tyWaBtn = document.getElementById('tyWaBtn');
    if (tyWaBtn) tyWaBtn.href = waLink(waMsg);

    form.hidden = true;
    const tyCard = document.getElementById('thankYouCard');
    if (tyCard) {
      tyCard.hidden = false;
      tyCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  document.getElementById('newOrderBtn')?.addEventListener('click', () => {
    const tyCard = document.getElementById('thankYouCard');
    if (tyCard) tyCard.hidden = true;
    form.reset();
    clearErrors();
    syncPackUI();
    form.hidden = false;
  });

  syncPackUI();
})();
