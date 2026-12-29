/* Vila Jubarte — consentimento (LGPD + Google Consent Mode v2), Tag Manager e eventos de clique.
   Para ligar a medição, preencha GTM_ID com o ID do contêiner (GTM-XXXXXXX).
   GA4, Google Ads e Pixel da Meta são configurados dentro do Tag Manager. */
(function () {
  var GTM_ID = 'GTM-T9NBSHQK';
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
    var L = { en: ['We use cookies to measure visits and improve our ads.', 'Learn more', 'Decline', 'Accept'], es: ['Usamos cookies para medir visitas y mejorar nuestros anuncios.', 'Más información', 'Rechazar', 'Aceptar'],
      fr: ['Nous utilisons des cookies pour mesurer les visites et améliorer nos annonces.', 'En savoir plus', 'Refuser', 'Accepter'], de: ['Wir verwenden Cookies, um Besuche zu messen und unsere Anzeigen zu verbessern.', 'Mehr erfahren', 'Ablehnen', 'Akzeptieren'],
      it: ['Usiamo i cookie per misurare le visite e migliorare i nostri annunci.', 'Scopri di più', 'Rifiuta', 'Accetta'], nl: ['We gebruiken cookies om bezoeken te meten en onze advertenties te verbeteren.', 'Meer informatie', 'Weigeren', 'Accepteren'],
      zh: ['我们使用 Cookie 统计访问并改进广告。', '了解更多', '拒绝', '接受'], ja: ['アクセス計測と広告改善のためにCookieを使用します。', '詳細', '拒否', '同意する'] }[(document.documentElement.lang || '').slice(0, 2)] || ['Usamos cookies para medir visitas e melhorar nossos anúncios.', 'Saiba mais', 'Recusar', 'Aceitar'];
    b.innerHTML = '<p>' + L[0] + ' <a href="/privacidade/">' + L[1] + '</a></p>' +
      '<div><button type="button" data-c="nao">' + L[2] + '</button>' +
      '<button type="button" data-c="sim" class="ok">' + L[3] + '</button></div>';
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

  // ---------- Pop-up antes do WhatsApp: grava nome + WhatsApp + UTM na planilha "Lead Vila Jubarte" ----------
  var LEAD_URL = 'https://script.google.com/macros/s/AKfycbwsY4CRfDOlPs9l8Fs6_WrOCE6F2CrkcZCq_d2YDP8-aIi_ZDfO-VNSgzQf_YHIeTFc/exec'; // Apps Script "Leads Vila Jubarte"
  var ZAP = '5512997064975';
  var CH_LEAD = 'vj_lead_v1', CH_UTM = 'vj_utm_v1';
  var CAMPOS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];

  // Guarda a origem da 1ª página da visita (vale também se a pessoa for para o cardápio).
  (function () {
    var q = new URLSearchParams(location.search), achou = {}, tem = false;
    CAMPOS.forEach(function (k) { var v = q.get(k); if (v) { achou[k] = v; tem = true; } });
    try {
      if (tem) sessionStorage.setItem(CH_UTM, JSON.stringify(achou));
      else if (!sessionStorage.getItem(CH_UTM) && document.referrer && document.referrer.indexOf(location.host) < 0)
        sessionStorage.setItem(CH_UTM, JSON.stringify({ utm_source: new URL(document.referrer).hostname, utm_medium: 'referral' }));
    } catch (e) {}
  })();
  function utm() { try { return JSON.parse(sessionStorage.getItem(CH_UTM)) || {}; } catch (e) { return {}; } }

  function linkZap(nome, original) {
    var txt = 'Olá, Vila Jubarte!';
    try { var t = new URL(original).searchParams.get('text'); if (t) txt = t.replace(/ Aqui é .*$/, ''); } catch (e) {}
    if (nome) txt += ' Aqui é ' + nome.split(' ')[0] + '.';
    return 'https://wa.me/' + ZAP + '?text=' + encodeURIComponent(txt);
  }
  function mascara(v) {
    v = v.replace(/\D/g, '').slice(0, 11);
    if (v.length > 6) return '(' + v.slice(0, 2) + ') ' + v.slice(2, v.length - 4) + '-' + v.slice(-4);
    if (v.length > 2) return '(' + v.slice(0, 2) + ') ' + v.slice(2);
    return v.length ? '(' + v : '';
  }

  var modal, ultimo;
  function abrirLead(href, origem) {
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'vj-lead';
      var IC = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4.5a11.5 11.5 0 0 0-9.9 17.3L4.5 27.5l5.9-1.5A11.5 11.5 0 1 0 16 4.5z"/></svg>';
      modal.innerHTML =
        '<div class="vj-lead-fundo" data-x></div>' +
        '<form class="vj-lead-box" role="dialog" aria-modal="true" aria-labelledby="vjLeadT" novalidate>' +
        '<button type="button" class="vj-lead-x" data-x aria-label="Fechar">&times;</button>' +
        '<div class="vj-lead-ic">' + IC + '</div>' +
        '<p class="vj-lead-k">Tire sua dúvida</p>' +
        '<h3 id="vjLeadT">Como podemos te chamar?</h3>' +
        '<p class="vj-lead-s">Deixe seu nome e WhatsApp: a gente te responde por lá.</p>' +
        '<input name="nome" autocomplete="name" placeholder="Seu nome" aria-label="Seu nome" required maxlength="80">' +
        '<input name="tel" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="(12) 99999-9999" aria-label="Seu WhatsApp com DDD" required>' +
        '<p class="vj-lead-erro" aria-live="polite"></p>' +
        '<button type="submit" class="vj-lead-ok">' + IC + 'Continuar no WhatsApp</button>' +
        '<p class="vj-lead-p">Seus dados ficam só com a Vila Jubarte.</p>' +
        '</form>';
      document.body.appendChild(modal);
      var tel = modal.querySelector('[name=tel]');
      tel.addEventListener('input', function () { tel.value = mascara(tel.value); });
      modal.addEventListener('click', function (e) { if (e.target.hasAttribute('data-x')) fechar(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('on')) fechar(); });
      modal.querySelector('form').addEventListener('submit', enviar);
    }
    modal.dataset.href = href; modal.dataset.origem = origem;
    modal.querySelector('.vj-lead-erro').textContent = '';
    ultimo = document.activeElement;
    modal.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
    setTimeout(function () { modal.querySelector('[name=nome]').focus(); }, 50);
  }
  function fechar() {
    modal.classList.remove('on');
    document.documentElement.style.overflow = '';
    if (ultimo && ultimo.focus) ultimo.focus();
  }
  function enviar(e) {
    e.preventDefault();
    var f = e.target, nome = f.nome.value.trim(), tel = f.tel.value.replace(/\D/g, '');
    var erro = f.querySelector('.vj-lead-erro');
    if (nome.length < 2) { erro.textContent = 'Informe seu nome.'; f.nome.focus(); return; }
    if (tel.length < 10) { erro.textContent = 'Informe o WhatsApp com DDD.'; f.tel.focus(); return; }
    var d = utm();
    var dados = { nome: nome, telefone: '55' + tel, origem: modal.dataset.origem, page: location.href.split('#')[0] };
    CAMPOS.forEach(function (k) { dados[k] = d[k] || ''; });
    if (LEAD_URL) {
      try {
        fetch(LEAD_URL, { method: 'POST', mode: 'no-cors', keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(dados) });
      } catch (err) {}
    }
    try { localStorage.setItem(CH_LEAD, nome); } catch (err) {}
    dataLayer.push({ event: 'generate_lead', local: modal.dataset.origem, lead_origem: 'popup_whatsapp' });
    var destino = linkZap(nome, modal.dataset.href);
    fechar();
    setTimeout(function () { location.href = destino; }, 150);
  }
  // Intercepta todo link de WhatsApp do site. Quem já preencheu vai direto.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (!a || e.ctrlKey || e.metaKey) return;
    var ja = null; try { ja = localStorage.getItem(CH_LEAD); } catch (err) {}
    if (ja) { a.href = linkZap(ja, a.href); return; }
    e.preventDefault();
    abrirLead(a.href, a.getAttribute('data-local') || 'whatsapp');
  });

  var css = document.createElement('style');
  css.textContent =
    '.vj-lead{position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;padding:16px}' +
    '.vj-lead.on{display:flex}' +
    '.vj-lead-fundo{position:absolute;inset:0;background:rgba(11,30,54,.5);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}' +
    '.vj-lead-box{position:relative;width:100%;max-width:400px;background:#F7F3EC;border-radius:28px;padding:30px 26px 22px;text-align:center;box-shadow:0 24px 60px rgba(11,30,54,.3);font-family:Archivo,system-ui,sans-serif;animation:vjIn .2s ease-out}' +
    '@keyframes vjIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}' +
    '.vj-lead-ic{width:60px;height:60px;margin:0 auto 14px;border-radius:50%;background:#25D366;box-shadow:0 0 0 8px rgba(37,211,102,.16);display:flex;align-items:center;justify-content:center}' +
    '.vj-lead-ic svg{width:30px;height:30px;fill:none;stroke:#fff;stroke-width:2.2}' +
    '.vj-lead-k{margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#C9732A}' +
    '.vj-lead-box h3{margin:0 0 8px;font-size:24px;line-height:1.2;color:#123258;font-weight:750;font-variation-settings:"wdth" 108}' +
    '.vj-lead-s{margin:0 auto 20px;max-width:30ch;font-size:15px;line-height:1.45;color:#44566C}' +
    '.vj-lead-box input{display:block;width:100%;box-sizing:border-box;margin:0 0 12px;height:52px;border:1px solid #E6DCCB;border-radius:16px;padding:0 16px;font:16px Archivo,system-ui,sans-serif;color:#0B1E36;background:#fff;text-align:left}' +
    '.vj-lead-box input::placeholder{color:#8A97A6}' +
    '.vj-lead-box input:focus{outline:none;border-color:#123258;box-shadow:0 0 0 3px rgba(18,50,88,.12)}' +
    '.vj-lead-erro{min-height:16px;margin:-4px 0 6px;font-size:13px;color:#B3261E;text-align:left}' +
    '.vj-lead-ok{width:100%;height:54px;border:0;border-radius:999px;background:#25D366;color:#fff;font:700 16px Archivo,system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 10px 24px rgba(37,211,102,.28)}' +
    '.vj-lead-ok svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2.4}' +
    '.vj-lead-p{margin:14px 0 0;font-size:13px;color:#6B7A8A}' +
    '.vj-lead-x{position:absolute;top:14px;right:14px;width:36px;height:36px;border:0;border-radius:50%;background:#EDE3D3;font-size:22px;line-height:1;color:#123258;cursor:pointer}';
  document.head.appendChild(css);

  // Reabrir a escolha de cookies (link no rodapé e na política).
  window.vjCookies = function () {
    try { localStorage.removeItem(CHAVE); } catch (e) {}
    salvo = null; banner();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { banner(); cliques(); });
  } else { banner(); cliques(); }
})();
