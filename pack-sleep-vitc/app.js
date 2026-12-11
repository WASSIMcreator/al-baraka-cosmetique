(function () {
  'use strict';

  window.ALB_CONFIG = {
    product: 'sleep_vitc_pack',
    contentId: 'pack-sleep-melatonine-vitc',
    name: 'Pack Sommeil & Énergie (Sleep Melatonin 10mg + Vitamine C)',
    whatsapp: '212706828446',
    metaPixel: '1521469313162842',
    script: 'https://script.google.com/macros/s/AKfycbw9bqHm5sMdjRlY6XCopMk5S5Fnhsn74mLirwllox8x_ef28kxWh0Ja46yyI-K9q96yYA/exec',
    packs: {
      1: { q: 1, label: '1 Pack (ميلاتونين + فيتامين C)', price: 239 },
      2: { q: 2, label: '2 Packs (2 ميلاتونين + 2 فيتامين C)', price: 429 }
    },
    defaultWaMsg: 'سلام، بغيت نعرف كثر أو نطلب باك النوم العميق والنشاط (Sleep Melatonin + Vitamine C · 239 درهم) من AL BARAKA'
  };

  if (window.AlBarakaCOD && typeof window.AlBarakaCOD.init === 'function') {
    window.AlBarakaCOD.init(window.ALB_CONFIG);
    return;
  }

  var s = document.createElement('script');
  s.src = '../shared/cod-engine.js?v=1';
  s.defer = true;
  document.head.appendChild(s);
})();
