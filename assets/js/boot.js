/* Loaded first on every page. Reads the page data (translations, languages, API address) from the JSON block. */
(function () {
  'use strict';
  try {
    var el = document.getElementById('boot');
    var b = JSON.parse(el ? el.textContent : '{}');
    window.T = b.T || {};
    window.LANGS = b.LANGS || [];
    if (b.API) window.URLSHORT_API = b.API;
    if (typeof b.TS === 'string') window.URLSHORT_TS = b.TS;
  } catch (e) {}
})();
