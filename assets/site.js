/* Vila Jubarte — consentimento (LGPD + Google Consent Mode v2), Tag Manager e eventos de clique.
   Para ligar a medição, preencha GTM_ID com o ID do contêiner (GTM-XXXXXXX).
   GA4, Google Ads e Pixel da Meta são configurados dentro do Tag Manager. */
(function () {
  var GTM_ID = 'GTM-5XKW7VC7';
  var CHAVE = 'vj_consent_v1';

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  var salvo = null;
  try { salvo = localStorage.getItem(CHAVE); } catch (e) {}

  // Padrão: tudo negado até a pessoa aceitar (opt-in, como pede a LGPD).
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', true);

  function aplicar(v) {
    var s = v === 'sim' ? 'granted' : 'denied';
    gtag('consent', 'update', {
      ad_storage: s, ad_user_data: s, ad_personalization: s, analytics_storage: s
    });
    dataLayer.push({ event: 'consentimento', consentimento: v });
  }
  if (salvo) aplicar(salvo);

  if (GTM_ID) {
    (function (w, d, s, l, i) {
      w[l] = w[l] || []; w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var f = d.getElementsByTagName(s)[0], j = d.createElement(s);
      j.async = true; j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i;
      f.parentNode.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', GTM_ID);
  }

  function banner() {
    if (salvo) return;
    var b = document.createElement('div');
    b.className = 'vj-cookies';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Cookies');
    b.innerHTML = '<p>Usamos cookies para medir visitas e melhorar nossos anúncios. ' +
      '<a href="/privacidade/">Saiba mais</a></p>' +
      '<div><button type="button" data-c="nao">Recusar</button>' +
      '<button type="button" data-c="sim" class="ok">Aceitar</button></div>';
    b.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-c');
      if (!v) return;
      try { localStorage.setItem(CHAVE, v); } catch (err) {}
      salvo = v; aplicar(v); b.remove();
    });
    document.body.appendChild(b);
  }

  // Eventos de clique: cada link com data-ev vira um evento no dataLayer.
  function cliques() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-ev]');
      if (!a) return;
      dataLayer.push({ event: a.getAttribute('data-ev'), link_url: a.href || '', local: a.getAttribute('data-local') || '' });
    });
  }

  // Reabrir a escolha de cookies (link no rodapé e na política).
  window.vjCookies = function () {
    try { localStorage.removeItem(CHAVE); } catch (e) {}
    salvo = null; banner();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { banner(); cliques(); });
  } else { banner(); cliques(); }
})();
