// Anonymous visit counting for glensgames.com, sent to TelemetryDeck (app "Glens Web", EU-hosted).
// No cookies and nothing stored: each page load gets a fresh random id, so a visit can't be linked to the next one.
// Signals: Web.pageview, Web.storeClick (which button, campaign), Web.demo (first try of each game demo),
// Web.langSwitch and Web.reachedEnd (scrolled to the last section).
(() => {
  const APP_ID = '11EFEB41-2833-4881-9E1B-D60FA772A24E';
  const URL_ = 'https://nom.telemetrydeck.com/v3/com.glens/';
  const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const visit = rand();
  const test = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:';
  const params = new URLSearchParams(location.search);
  const clean = s => String(s || '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 40);
  const ct = clean(params.get('ct')) || 'none';
  const ua = navigator.userAgent;
  const device = /iPhone|iPod/.test(ua) ? 'iphone' : /iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'ipad'
    : /Android/.test(ua) ? 'android' : /Mobi/.test(ua) ? 'mobile-other' : 'desktop';
  let ref = 'direct';
  try { if (document.referrer) { const h = new URL(document.referrer).hostname.replace(/^www\.|^m\.|^l\.|^lm\./, ''); ref = h === location.hostname ? 'internal' : h; } } catch (e) {}
  const lang = () => document.documentElement.lang || 'en';
  const page = location.pathname.replace(/index\.html$/, '') || '/';

  const send = (type, payload = {}) => {
    const body = [{
      appID: APP_ID, clientUser: visit, sessionID: visit, type, isTestMode: test ? 'true' : 'false',
      receivedAt: new Date().toISOString(),
      'Web.page': page, 'Web.ct': ct, 'Web.ref': ref, 'Web.device': device, 'Web.lang': lang(),
      ...payload,
    }];
    try {
      fetch(URL_, {method: 'POST', mode: 'cors', keepalive: true, headers: {'Content-Type': 'application/json; charset=utf-8'}, body: JSON.stringify(body)})
        .catch(() => {});
    } catch (e) {}
  };

  // Wait a tick so the page's own script has set the language from ?lang / the saved choice.
  setTimeout(() => send('Web.pageview'), 0);

  const once = new Set();
  const demoOnce = demo => { if (!once.has(demo)) { once.add(demo); send('Web.demo', {'Web.demo': demo}); } };
  const stores = [...document.querySelectorAll('a.store')];
  const where = a => {
    if (a.closest('.top')) return 'top';
    if (stores.length === 1) return 'page';
    return stores.filter(x => !x.closest('.top')).indexOf(a) === 0 ? 'hero' : 'bottom';
  };

  document.addEventListener('click', e => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const store = t.closest('a.store');
    if (store) {
      let linkCt = ct;
      try { linkCt = clean(new URL(store.href, location.href).searchParams.get('ct')) || ct; } catch (err) {}
      send('Web.storeClick', {'Web.where': where(store), 'Web.linkCt': linkCt});
      return;
    }
    const langBtn = t.closest('.lang button');
    if (langBtn) { send('Web.langSwitch', {'Web.to': langBtn.dataset.lang || ''}); return; }
    if (t.closest('#phone, #turn, .controls .chip')) { demoOnce('cards'); return; }
    const tab = t.closest('#tabs [id^="tab-"]');
    if (tab) { demoOnce(tab.id.slice(4)); return; }
    if (t.closest('#panel button')) {
      const sel = document.querySelector('#tabs [aria-selected="true"]');
      demoOnce(sel ? sel.id.slice(4) : 'panel');
      return;
    }
    if (t.closest('#cast-row button, #cast-row > *')) demoOnce('cast');
  }, true);

  const last = [...document.querySelectorAll('main section, section')].pop();
  if (last && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(x => x.isIntersecting)) { io.disconnect(); send('Web.reachedEnd'); }
    });
    io.observe(last);
  }
})();
