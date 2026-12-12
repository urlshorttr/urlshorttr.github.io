/* Home page: send the link to our own link service, then draw the QR code in the browser. */
(function () {
  'use strict';
  var T = window.T || {}, API = window.URLSHORT_API || '';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('shortenForm'); if (!form) return;
  var input = $('longUrl'), alias = $('alias'), status = $('status'), btn = $('shortenBtn');
  var result = $('result'), shortLink = $('shortLink'), resLong = $('resLong'), canvas = $('qrCanvas');
  var copyBtn = $('copyBtn'), openLink = $('openLink');
  var recentBox = $('recent'), recentList = $('recentList'), clearRecent = $('clearRecent');
  var STORE = 'urlshort:v2', current = null, tsId = null, tsToken = '', TS = window.URLSHORT_TS || '';
  // Cloudflare Turnstile (human check). It starts by itself right after the page has loaded, so the token is normally
  // ready before anyone has finished typing. If it is not ready yet, the form waits quietly instead of showing an error.
  var ERR7 = 'Please complete the human check and try again.';
  var tsStarted = false, pending = null, tsWait = null, keepErr = false;
  function onToken(t) {
    tsToken = t;
    if (!keepErr && status.className.indexOf('err') > -1 && status.textContent === (T.err7 || ERR7)) say('');
    if (pending) { var p = pending; pending = null; clearTimeout(tsWait); p(); }
  }
  function tsFail() {   // the human check could not start (blocked or offline)
    if (!pending) return;
    pending = null; clearTimeout(tsWait); finish(false); say(T.err7 || ERR7, 'err');
  }
  function initTS() {
    if (!TS || !$('ts') || tsStarted) return;
    tsStarted = true;
    var sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true;
    sc.onload = function () {
      if (!window.turnstile) return;
      tsId = window.turnstile.render('#ts', { sitekey: TS, appearance: 'interaction-only', callback: onToken,
        'expired-callback': function () { tsToken = ''; }, 'error-callback': function () { tsToken = ''; tsFail(); } });
    };
    sc.onerror = function () { tsStarted = false; tsFail(); };
    document.head.appendChild(sc);
  }
  function resetTS() { tsToken = ''; try { if (tsId !== null && window.turnstile) window.turnstile.reset(tsId); } catch (e) {} }

  function say(msg, kind) { status.textContent = msg || ''; status.className = 'status' + (kind ? ' ' + kind : ''); }

  function normalise(raw) {
    var s = String(raw || '').trim();
    if (!s) return { error: T.paste_first };
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
    var u;
    try { u = new URL(s); } catch (e) { return { error: T.not_address }; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return { error: T.only_http };
    if (u.hostname.indexOf('.') < 1) return { error: T.incomplete };
    return { url: u.href };
  }
  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || { cache: {}, recent: [] }; } catch (e) { return { cache: {}, recent: [] }; } }
  function save(d) { try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} }

  function apiOrigin() { try { return new URL(API).origin; } catch (e) { return ''; } }
  function request(longUrl, custom) {
    if (!API) return Promise.reject({ code: 'setup' });
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
    var body = JSON.stringify({ url: longUrl, alias: custom || '', token: tsToken });
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: body, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (d) { clearTimeout(timer); if (d && d.shorturl && String(d.shorturl).indexOf(apiOrigin() + '/') === 0) return d.shorturl; throw { code: d && d.errorcode }; },
            function () { clearTimeout(timer); throw { code: 'net' }; });
  }
  function explain(e) {
    var c = e && e.code;
    if (c === 'setup') return T.setup;
    if (c === 7) return T.err7 || 'Please complete the human check and try again.';
    if (c === 1) return T.err1; if (c === 2) return T.err2; if (c === 3) return T.err3; if (c === 4) return T.err4;
    return T.net;
  }

  function drawQR(u) {
    try { QRTool.draw(canvas, u, { size: 480, level: 'M', fg: '#0e1320', bg: '#ffffff' }); canvas.style.visibility = 'visible'; }
    catch (e) { canvas.style.visibility = 'hidden'; }
  }
  function show(longUrl, shortUrl) {
    current = shortUrl;
    shortLink.textContent = shortUrl.replace(/^https?:\/\//, '');
    shortLink.href = shortUrl; openLink.href = shortUrl;
    resLong.textContent = longUrl; resLong.title = longUrl;
    drawQR(shortUrl); result.hidden = false; copyBtn.textContent = T.copy;
  }
  function renderRecent() {
    var r = load().recent; recentList.innerHTML = ''; recentBox.hidden = !r.length;
    r.forEach(function (it) {
      var li = document.createElement('li'), a = document.createElement('a'), sp = document.createElement('span'), b = document.createElement('button');
      a.href = it.short; a.target = '_blank'; a.rel = 'noopener'; a.textContent = it.short.replace(/^https?:\/\//, '');
      sp.textContent = it.long; sp.title = it.long; sp.dir = 'ltr';
      b.type = 'button'; b.textContent = T.show_qr;
      b.addEventListener('click', function () { show(it.long, it.short); result.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
      li.appendChild(a); li.appendChild(sp); li.appendChild(b); recentList.appendChild(li);
    });
  }
  function remember(longUrl, shortUrl, custom) {
    var d = load();
    d.cache[longUrl + '|' + (custom || '')] = shortUrl;
    d.recent = [{ long: longUrl, short: shortUrl }].concat(d.recent.filter(function (x) { return x.short !== shortUrl; })).slice(0, 5);
    var keys = Object.keys(d.cache); if (keys.length > 60) delete d.cache[keys[0]];
    save(d); renderRecent();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = normalise(input.value);
    if (n.error) { say(n.error, 'err'); input.focus(); return; }
    var custom = alias ? alias.value.trim() : '';
    if (custom && !/^[A-Za-z0-9_]{5,30}$/.test(custom)) { say(T.alias_bad, 'err'); alias.focus(); return; }
    var hit = load().cache[n.url + '|' + custom];
    if (hit) { show(n.url, hit); say(T.seen_before, 'ok'); return; }
    keepErr = false;
    send(n, custom, false);
  });

  function finish(reset) { btn.disabled = false; btn.textContent = T.btn_shorten; if (reset !== false) resetTS(); }
  function send(n, custom, retried) {
    if (TS && !tsToken) {   // token not ready yet: wait for it quietly, then carry on by itself
      initTS(); btn.disabled = true; btn.textContent = T.shortening; say(T.contacting);
      pending = function () { send(n, custom, retried); };
      clearTimeout(tsWait);
      tsWait = setTimeout(function () { if (!pending) return; pending = null; finish(true); say(T.err7 || ERR7, 'err'); }, 20000);
      return;
    }
    btn.disabled = true; btn.textContent = T.shortening; say(T.contacting);
    request(n.url, custom).then(function (u) { show(n.url, u); remember(n.url, u, custom); say(T.done, 'ok'); finish(); },
      function (err) {
        if (err && err.code === 7 && !retried) { resetTS(); send(n, custom, true); return; }   // token expired or already used: get a fresh one and try once more, silently
        keepErr = true; say(explain(err), 'err'); finish();   // keepErr: the message stays until the next try
      });
  }

  copyBtn.addEventListener('click', function () {
    if (!current) return;
    function done() { copyBtn.textContent = T.copied; say(T.link_copied, 'ok'); }
    function fallback() {
      var t = document.createElement('textarea'); t.value = current; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { say(T.press_copy + current); } document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(current).then(done, fallback); else fallback();
  });
  var dlo = { size: 1024, level: 'M', fg: '#000000', bg: '#ffffff' };
  $('dlPng').addEventListener('click', function () { if (current) QRTool.downloadPNG(current, dlo, 'urlshort-qr.png'); });
  $('dlSvg').addEventListener('click', function () { if (current) QRTool.downloadSVG(current, dlo, 'urlshort-qr.svg'); });
  if (clearRecent) clearRecent.addEventListener('click', function () { save({ cache: {}, recent: [] }); renderRecent(); });
  renderRecent();
  function later() { if (window.requestIdleCallback) window.requestIdleCallback(initTS, { timeout: 3000 }); else setTimeout(initTS, 1500); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  input.addEventListener('focus', initTS, { once: true });
})();
