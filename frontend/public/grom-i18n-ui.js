/*
 * Code that works with the dictionaries: translates English texts left on the page (GROM_UI_TR) and keeps the
 * wallet button label. Loaded after the dictionaries. The build replaces grom-i18n-extra / -more / -referral
 * with one file per language (scripts/lang-packs.mjs), so this code must not live in them.
 */
(function () {
  'use strict';
  if (window.__gromUiTr) return;
  window.__gromUiTr = true;
  var UI = window.GROM_UI_TR || { exact: {}, patterns: [] };
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, PRE: 1, OPTION: 0 };
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  var reList = null;
  function lang() {
    try { return (typeof window.getGromLang === 'function' && window.getGromLang()) || localStorage.getItem('grom_lang') || 'en'; }
    catch (_) { return 'en'; }
  }
  function tr(text, l) {
    var hit = UI.exact[text];
    if (hit) return hit[l] || null;
    if (!reList) reList = (UI.patterns || []).map(function (p) { return [new RegExp('^' + p[0] + '$'), p[1]]; });
    for (var i = 0; i < reList.length; i++) {
      var m = text.match(reList[i][0]);
      if (m && reList[i][1][l]) return reList[i][1][l].replace(/\$(\d)/g, function (_, k) { return m[+k] != null ? m[+k] : ''; });
    }
    return null;
  }
  function skipEl(el) {
    for (var e = el, d = 0; e && d < 6; e = e.parentElement, d++) {
      if (SKIP[e.tagName]) return true;
      if (e.isContentEditable || (e.hasAttribute && e.hasAttribute('data-no-tr'))) return true;
    }
    return false;
  }
  function doText(node, l) {
    var v = node.nodeValue;
    if (!v || node.__grTr === v) return;
    var core = v.trim();
    if (core.length < 2 || core.length > 240 || !/[A-Za-z]/.test(core)) return;
    var p = node.parentElement;
    if (!p || skipEl(p)) return;
    var out = tr(core.replace(/\s+/g, ' '), l);
    if (out == null || out === core) return;
    var nv = v.replace(core, out);
    node.__grEn = v; node.__grTr = nv; node.nodeValue = nv;
  }
  function doAttr(el, a, l) {
    var v = el.getAttribute(a);
    if (!v || el['__grTr_' + a] === v) return;
    var core = v.trim();
    if (core.length < 2 || !/[A-Za-z]/.test(core)) return;
    var out = tr(core.replace(/\s+/g, ' '), l);
    if (out == null || out === core) return;
    el['__grEn_' + a] = v; el['__grTr_' + a] = out; el.setAttribute(a, out);
  }
  function each(root, fnText, fnEl) {
    if (!root) return;
    if (root.nodeType === 3) { fnText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) fnEl(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) fnText(n); else fnEl(n); }
  }
  function translate(root, l) {
    if (l === 'en') return;
    each(root, function (t) { doText(t, l); }, function (el) {
      for (var i = 0; i < ATTRS.length; i++) if (el.hasAttribute && el.hasAttribute(ATTRS[i])) doAttr(el, ATTRS[i], l);
    });
  }
  function revert(root) {
    each(root, function (t) {
      if (t.__grEn != null && t.nodeValue === t.__grTr) t.nodeValue = t.__grEn;
      t.__grEn = null; t.__grTr = null;
    }, function (el) {
      for (var i = 0; i < ATTRS.length; i++) {
        var a = ATTRS[i];
        if (el['__grEn_' + a] != null && el.getAttribute(a) === el['__grTr_' + a]) el.setAttribute(a, el['__grEn_' + a]);
        el['__grEn_' + a] = null; el['__grTr_' + a] = null;
      }
    });
  }
  var cur = null, mo = null;
  function start() {
    if (!document.body) return;
    cur = lang();
    translate(document.body, cur);
    if (mo) return;
    mo = new MutationObserver(function (ms) {
      var l = cur;
      if (l === 'en') return;
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) translate(m.addedNodes[j], l); }
        else if (m.type === 'characterData') doText(m.target, l);
        else if (m.type === 'attributes' && m.target.nodeType === 1) doAttr(m.target, m.attributeName, l);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  window.addEventListener('grom:lang-change', function () {
    var l = lang();
    if (l === cur) return;
    revert(document.body);
    cur = l;
    reList = null; /* another language may have brought its own patterns */
    translate(document.body, l);
  });
  window.gromUiTranslate = function (root) { translate(root || document.body, lang()); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

(function () {
  function refreshAuthLoginLabel() {
    try { if (localStorage.getItem('grom_jwt')) return; } catch (_) {}
    var el = document.getElementById('walletLabel');
    if (el && typeof window.t === 'function') el.textContent = window.t('auth_login');
  }
  window.refreshAuthLoginLabel = refreshAuthLoginLabel;
  refreshAuthLoginLabel();
  if (typeof window.applyI18n === 'function') window.applyI18n();
})();
