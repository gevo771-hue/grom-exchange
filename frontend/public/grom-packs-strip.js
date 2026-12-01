/* GROM · Gacha pack strip — a light renderer for packs outside the Gacha page (Main page banner, landing).
 * Same foil art as grom-packs.js (tiers and series), its own scoped CSS (.gps), no wallet code.
 * A tile click opens that pack on the Gacha page (grom-packs.js reads sessionStorage "gp_open"). */
(function () {
  'use strict';
  if (window.gromPackStrip) return;
  var CSS = ".gps .gp-foil{--f-bg:linear-gradient(160deg,#fff 0%,#cfe6f5 20%,#7f9fb8 46%,#e8f4fb 68%,#5b7891 100%);--f-glow:rgba(127,227,255,.45);\n  position:relative;width:100%;aspect-ratio:.58;transform-style:preserve-3d;\n  transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .45s cubic-bezier(.2,.8,.2,1)}\n.gps .gp-foil-in{position:absolute;inset:0;border-radius:9px;overflow:hidden;background:var(--f-bg);\n  box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),inset 0 -30px 60px rgba(0,0,0,.25),0 22px 40px rgba(0,0,0,.5),0 0 46px var(--f-glow);\n  -webkit-mask:radial-gradient(circle at 4px 0,#0000 3px,#000 3.6px) 0 0/8px 51% repeat-x,radial-gradient(circle at 4px 100%,#0000 3px,#000 3.6px) 0 100%/8px 51% repeat-x;\n          mask:radial-gradient(circle at 4px 0,#0000 3px,#000 3.6px) 0 0/8px 51% repeat-x,radial-gradient(circle at 4px 100%,#0000 3px,#000 3.6px) 0 100%/8px 51% repeat-x}\n.gps .gp-foil-in::before{content:\"\";position:absolute;inset:0;opacity:.35;mix-blend-mode:overlay;\n  background:repeating-linear-gradient(115deg,rgba(255,255,255,.0) 0 14px,rgba(255,255,255,.55) 15px 16px,rgba(255,255,255,0) 17px 30px)}\n.gps .gp-crimp{position:absolute;left:0;right:0;height:7.5%;z-index:3;\n  background:repeating-linear-gradient(90deg,rgba(255,255,255,.55) 0 2px,rgba(0,0,0,.22) 2px 5px);opacity:.75}\n.gps .gp-crimp.top{top:0;transform-origin:30% 100%;transition:transform .7s cubic-bezier(.3,1.4,.4,1),opacity .7s}\n.gps .gp-crimp.bot{bottom:0}\n.gps .gp-emb{position:absolute;left:50%;top:40%;width:66%;aspect-ratio:1;transform:translate(-50%,-50%);z-index:2;filter:drop-shadow(0 1px 0 rgba(255,255,255,.35))}\n.gps .gp-emb svg{width:100%;height:100%}\n.gps .gp-foil-brand{position:absolute;left:0;right:0;top:12%;z-index:2;display:flex;align-items:center;justify-content:center;gap:3px;\n  font-family:Oxanium,\"Plus Jakarta Sans\",sans-serif;font-weight:800;font-size:clamp(6px,5.6cqw,12px);letter-spacing:.3em;color:rgba(10,14,22,.62)}\n.gps .gp-foil-brand svg{width:1.2em;height:1.2em;fill:currentColor}\n.gps .gp-foil-cat{position:absolute;left:0;right:0;bottom:21%;z-index:2;text-align:center;font-family:\"Plus Jakarta Sans\",sans-serif;font-weight:800;\n  font-size:clamp(5px,4.6cqw,10px);letter-spacing:.18em;text-transform:uppercase;color:rgba(10,14,22,.6)}\n.gps .gp-foil-name{position:absolute;left:5%;right:5%;bottom:11%;z-index:2;text-align:center;font-family:Oxanium,\"Plus Jakarta Sans\",sans-serif;font-weight:800;font-style:italic;\n  font-size:clamp(9px,12.5cqw,34px);line-height:.95;letter-spacing:-.01em;text-transform:uppercase;color:rgba(10,14,22,.86);\n  text-shadow:0 1px 0 rgba(255,255,255,.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.gps .t-copper .gp-foil-name,.gps .t-ruby .gp-foil-name,.gps .t-mythic .gp-foil-name,.gps .t-emerald .gp-foil-name{color:rgba(10,14,22,.82)}\n.gps .gp-foil{container-type:inline-size}\n.gps .gp-sheen,.gps .gp-holo{position:absolute;inset:0;pointer-events:none;z-index:4}\n.gps .gp-sheen{background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.7) 46%,rgba(255,255,255,0) 60%);background-size:260% 100%;\n  background-position:var(--mx,120%) 0;mix-blend-mode:soft-light;opacity:.9}\n.gps .gp-holo{background:repeating-linear-gradient(105deg,rgba(255,80,170,.0) 0%,rgba(255,92,180,.55) 6%,rgba(255,226,110,.55) 12%,rgba(100,255,200,.55) 18%,rgba(100,180,255,.55) 24%,rgba(190,120,255,.55) 30%,rgba(255,80,170,0) 36%);\n  background-size:320% 320%;background-position:var(--mx,50%) var(--my,50%);mix-blend-mode:color-dodge;opacity:.16;transition:opacity .3s}\n.gps .t-copper{--f-bg:linear-gradient(160deg,#ffe0c2 0%,#e39258 22%,#8f4320 48%,#f0a86f 70%,#5e2810 100%);--f-glow:rgba(255,150,90,.35)}\n.gps .t-frost{--f-bg:linear-gradient(160deg,#ffffff 0%,#d7ecfa 20%,#7f9fb8 46%,#eef8ff 68%,#5b7891 100%);--f-glow:rgba(127,227,255,.4)}\n.gps .t-emerald{--f-bg:linear-gradient(160deg,#dcfff0 0%,#45e0a0 22%,#0d6646 48%,#8ff3c8 70%,#08402b 100%);--f-glow:rgba(70,230,160,.38)}\n.gps .t-gold{--f-bg:linear-gradient(160deg,#fff6d1 0%,#ffcb52 22%,#9c650c 48%,#ffe390 70%,#5f3c05 100%);--f-glow:rgba(255,200,80,.45)}\n.gps .t-ruby{--f-bg:linear-gradient(160deg,#ffd9e3 0%,#ff5a83 22%,#860e31 48%,#ff8fab 70%,#52081f 100%);--f-glow:rgba(255,90,130,.4)}\n.gps .t-platinum{--f-bg:linear-gradient(160deg,#ffffff 0%,#e4ebf7 18%,#8796b6 44%,#f7f9ff 64%,#a9c4ff 78%,#56668a 100%);--f-glow:rgba(170,200,255,.5)}\n.gps .t-mythic{--f-bg:linear-gradient(160deg,#f3e2ff 0%,#b874ff 22%,#47148c 48%,#dcb0ff 70%,#25084e 100%);--f-glow:rgba(190,120,255,.5)}\n.gps .t-prism{--f-bg:conic-gradient(from 210deg at 50% 45%,#ff9ad5,#ffd36b,#8ef0c0,#7fd8ff,#b28dff,#ff9ad5);--f-glow:rgba(255,190,240,.5)}\n.gps .t-prism .gp-foil-in::before{opacity:.55}\n.gps .t-sapphire{--f-bg:linear-gradient(160deg,#e2ecff 0%,#5d8cff 22%,#16348f 48%,#8fb2ff 70%,#0b1f5c 100%);--f-glow:rgba(90,140,255,.45)}\n.gps .t-ember{--f-bg:linear-gradient(160deg,#ffe6cc 0%,#ff9a3d 22%,#9a3c06 48%,#ffbf7a 70%,#5a2003 100%);--f-glow:rgba(255,150,60,.42)}\n.gps .t-bronze{--f-bg:linear-gradient(160deg,#f6e2c0 0%,#c99a5b 22%,#6b4a1f 48%,#e0bb84 70%,#3e2a0f 100%);--f-glow:rgba(220,170,100,.38)}\n.gps .t-sakura{--f-bg:linear-gradient(160deg,#fff0f6 0%,#ff9cc8 22%,#b43a78 48%,#ffc2dd 70%,#6e1a46 100%);--f-glow:rgba(255,150,200,.42)}\n.gps .t-onyx{--f-bg:linear-gradient(160deg,#4a4f5c 0%,#1b1e25 26%,#0b0d12 50%,#2c3039 72%,#07080b 100%);--f-glow:rgba(255,200,80,.30)}\n.gps .t-onyx .gp-emb svg path:nth-of-type(3){fill:#ffc94d}\n.gps .t-onyx .gp-foil-name,.gps .t-onyx .gp-foil-brand,.gps .t-onyx .gp-foil-cat{color:#ffcf5c;text-shadow:none}\n.gps .t-onyx .gp-crimp{background:repeating-linear-gradient(90deg,rgba(255,255,255,.25) 0 2px,rgba(0,0,0,.4) 2px 5px)}\n.gps .t-mythic .gp-foil-name,.gps .t-sapphire .gp-foil-name{color:rgba(255,255,255,.92);text-shadow:0 1px 0 rgba(0,0,0,.4)}\n.gps .n-md .gp-foil-name{font-size:clamp(8px,9.6cqw,26px)}\n.gps .n-sm .gp-foil-name{font-size:clamp(7px,7.6cqw,20px);white-space:normal;line-height:1.02;bottom:8.5%}\n.gps{--gps-line:rgba(200,212,232,.14)}\n.gps-wrap{position:relative}\n.gps-row{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;padding:6px 2px 10px;-webkit-overflow-scrolling:touch}\n.gps-row::-webkit-scrollbar{display:none}\n.gps-tile{position:relative;flex:0 0 auto;width:156px;scroll-snap-align:start;display:flex;flex-direction:column;align-items:center;gap:0;padding:14px 10px 12px;border-radius:16px;\n  background:radial-gradient(70% 55% at 50% 38%,var(--gps-g,rgba(127,227,255,.16)),transparent 70%),rgba(255,255,255,.025);border:1px solid var(--gps-line);color:#e8eef7;cursor:pointer;\n  transition:transform .25s cubic-bezier(.2,.8,.2,1),border-color .25s,background .25s;font:inherit;text-align:center}\n.gps-tile:hover{transform:translateY(-4px);border-color:rgba(200,212,232,.32)}\n.gps-tile:focus-visible{outline:2px solid #7ee4ff;outline-offset:2px}\n.gps-tile .gp-foil{width:78px;transition:transform .35s cubic-bezier(.2,.8,.2,1)}\n.gps-tile:hover .gp-foil{transform:perspective(700px) translateY(-4px) rotateY(-12deg) rotateZ(-2deg)}\n.gps-n{margin-top:12px;font-weight:700;font-size:14px;line-height:1.2;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.gps-p{margin-top:3px;font-weight:600;font-size:13px;color:#aab6c8;font-variant-numeric:tabular-nums}\n.gps-up{margin-top:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;color:#ffcf5c;background:rgba(255,207,92,.1);white-space:nowrap}\n.gps-arr{position:absolute;top:50%;z-index:2;width:38px;height:38px;margin-top:-24px;border-radius:50%;display:flex;align-items:center;justify-content:center;\n  background:rgba(14,19,28,.88);border:1px solid var(--gps-line);color:#e8eef7;box-shadow:0 8px 20px rgba(0,0,0,.35);cursor:pointer;transition:opacity .2s}\n.gps-arr svg{width:18px;height:18px}\n.gps-arr.l{left:-6px}.gps-arr.r{right:-6px}\n.gps-arr[hidden]{display:none}\n.gps-fan{position:relative;width:100%;max-width:460px;height:220px}\n.gps-fan .gp-foil{--w:104px;position:absolute;left:50%;top:50%;width:var(--w);margin:-90px 0 0 -52px;filter:drop-shadow(0 18px 28px rgba(0,0,0,.45))}\n.gps-fan .f0{transform:translateX(-118px) rotate(-14deg) scale(.86);opacity:.9}\n.gps-fan .f1{transform:translateX(-60px) rotate(-7deg) scale(.94)}\n.gps-fan .f2{z-index:2;transform:translateY(-8px);animation:gps-float 5s ease-in-out infinite}\n.gps-fan .f3{transform:translateX(60px) rotate(7deg) scale(.94)}\n.gps-fan .f4{transform:translateX(118px) rotate(14deg) scale(.86);opacity:.9}\n.gps-fan-tag{position:absolute;left:50%;bottom:2px;transform:translateX(-50%);z-index:3;padding:5px 12px;border-radius:999px;background:rgba(10,14,20,.86);border:1px solid var(--gps-line);font-size:12.5px;font-weight:700;white-space:nowrap}\n.gps-fan-tag b{color:#ffcf5c}\n/* The fan fits whatever height its box has (owner 01.12: on phones the top-prize tag sat on the story bars):\n   pack width follows the height left above the tag, the tag stays at the bottom of the box. */\n@supports (container-type:size){\n  .gps-fan{container-type:size}\n  .gps-fan .gp-foil{--w:min(104px,calc((100cqh - 40px) / 1.724));top:2px;margin:0 0 0 calc(var(--w) / -2)}\n  .gps-fan .f0{transform:translateX(calc(var(--w) * -1.13)) rotate(-14deg) scale(.86)}\n  .gps-fan .f1{transform:translateX(calc(var(--w) * -.58)) rotate(-7deg) scale(.94)}\n  .gps-fan .f2{transform:none;animation-name:gps-float-s}\n  .gps-fan .f3{transform:translateX(calc(var(--w) * .58)) rotate(7deg) scale(.94)}\n  .gps-fan .f4{transform:translateX(calc(var(--w) * 1.13)) rotate(14deg) scale(.86)}\n}\n@keyframes gps-float-s{50%{transform:translateY(-4px)}}\n@keyframes gps-float{50%{transform:translateY(-16px)}}\n@media (max-width:820px){\n  .gps-tile{width:124px;padding:12px 8px 10px}\n  .gps-tile .gp-foil{width:64px}\n  .gps-n{font-size:13px}\n  .gps-arr{display:none}\n  .gps-fan{height:100%;max-height:200px;min-height:120px}\n  .gps-fan-tag{font-size:12px;padding:4px 10px}\n}\n@media (prefers-reduced-motion:reduce){.gps *{animation:none!important;transition:none!important}}\n";
  var BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 1.5 4.8 13.1h6l-1.6 9.4 9.6-12.6h-6.1z"/></svg>';
  var EMBLEM = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(0,0,0,.30)" stroke-width="5"/>'
    + '<circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2" transform="translate(-1 -1)"/>'
    + '<path d="M50 9a41 41 0 0 1 0 82a26 41 0 0 0 0-82z" fill="rgba(0,0,0,.22)"/><path d="M50 9a41 41 0 0 0 0 82a26 41 0 0 1 0-82z" fill="rgba(255,255,255,.10)"/>'
    + '<path d="M56 18 33 54h14l-5 28 25-38H52z" fill="rgba(10,14,22,.86)"/><path d="M56 18 33 54h14l-5 28" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1"/></svg>';
  var CATS = ['pokemon', 'onepiece', 'sports', 'watch'];
  var CAT_LABEL = { pokemon: 'Pokémon', onepiece: 'One Piece', sports: 'Sports', watch: 'Watches', other: 'Anime' };
  var TIER_WORDS = [
    ['starter', 'copper'], ['elite', 'frost'], ['bronze', 'bronze'], ['legendary', 'gold'], ['hyper', 'ruby'], ['grail', 'platinum'],
    ['mythic', 'mythic'], ['celestial', 'prism'], ['ocean', 'sapphire'], ['crew', 'ruby'], ['emperor', 'onyx'], ['anime', 'sakura'],
    ['basketball', 'ember'], ['baseball', 'sapphire'], ['football', 'bronze'], ['soccer', 'emerald'], ['all-star', 'ruby'], ['sports', 'onyx'],
  ];
  var SERIES = [['lorcana', 'Lorcana'], ['riftbound', 'Riftbound'], ['dragon ball', 'Dragon Ball'], ['watch', 'Watch'], ['psa 10', 'PSA 10'],
    ['basketball', 'Basketball'], ['baseball', 'Baseball'], ['football', 'Football'], ['soccer', 'Soccer']];
  var GLOW = { copper: 'rgba(230,130,70,.24)', frost: 'rgba(200,225,245,.18)', emerald: 'rgba(70,230,160,.2)', gold: 'rgba(255,196,70,.24)', ruby: 'rgba(255,80,120,.22)',
    platinum: 'rgba(170,200,255,.24)', mythic: 'rgba(185,115,255,.26)', prism: 'rgba(255,170,230,.24)', sapphire: 'rgba(90,140,255,.24)', ember: 'rgba(255,140,50,.24)',
    bronze: 'rgba(220,170,100,.2)', sakura: 'rgba(255,140,195,.22)', onyx: 'rgba(255,200,80,.16)' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lc(a) { return String(a || '').toLowerCase(); }
  function catOf(p) { return CATS.indexOf(p.category) >= 0 ? p.category : 'other'; }
  function tierOf(price) {
    if (price <= 25) return 'copper'; if (price <= 50) return 'frost'; if (price <= 100) return 'emerald'; if (price <= 250) return 'gold';
    if (price <= 500) return 'ruby'; if (price <= 1000) return 'platinum'; if (price <= 2500) return 'mythic'; return 'prism';
  }
  function seriesOf(p) { var n = lc(p.name); for (var i = 0; i < SERIES.length; i++) if (n.indexOf(SERIES[i][0]) >= 0) return SERIES[i][1]; return ''; }
  function tierFor(p) {
    if (seriesOf(p)) return tierOf(p.price);
    var n = lc(p.name);
    for (var i = 0; i < TIER_WORDS.length; i++) if (n.indexOf(TIER_WORDS[i][0]) >= 0) return TIER_WORDS[i][1];
    return tierOf(p.price);
  }
  function shortName(p) {
    var n = String(p.name || '').replace(/gacha|pack|machine|pokémon|pokemon|one piece|\d+/gi, ' ').replace(/\s+/g, ' ').trim();
    if (n.length > 12 && n.indexOf(' ') > 0) n = n.slice(n.indexOf(' ') + 1);
    return n || String(p.price);
  }
  function foil(p, cls) {
    var tier = tierFor(p); var ser = seriesOf(p);
    var nm = ser || shortName(p);
    var sz = nm.length <= 7 ? '' : nm.length <= 10 ? ' n-md' : ' n-sm';
    var cat = ser ? ((ser === 'PSA 10' ? 'Pokémon' : CAT_LABEL[catOf(p)] === 'Anime' ? 'TCG' : CAT_LABEL[catOf(p)] || '') + ' · ' + p.price + '$') : (CAT_LABEL[catOf(p)] || '');
    return '<div class="gp-foil t-' + tier + sz + (cls ? ' ' + cls : '') + '" aria-hidden="true"><div class="gp-foil-in"><i class="gp-crimp top"></i><i class="gp-crimp bot"></i>'
      + '<div class="gp-emb">' + EMBLEM + '</div><div class="gp-foil-brand">' + BOLT + 'GROM</div>'
      + '<div class="gp-foil-cat">' + esc(cat) + '</div><div class="gp-foil-name">' + esc(nm) + '</div><i class="gp-sheen"></i><i class="gp-holo"></i></div></div>';
  }
  function tileName(p) {
    var n = String(p.name || '').replace(/\b(gacha|pack|machine)\b/gi, ' ').replace(/\s\d+$/, '').replace(/\s+/g, ' ').trim();
    return n || String(p.name || '');
  }
  function money(v, lang) {
    var n = Number(v) || 0;
    try { return n.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 0 }) + ' $'; } catch (_) { return n + ' $'; }
  }
  function compact(v, lang) {
    var n = Number(v) || 0;
    if (n >= 1e6) return (Math.round(n / 1e5) / 10) + (lang === 'ru' ? ' млн $' : 'M $');
    if (n >= 1e4) return Math.round(n / 1e3) + (lang === 'ru' ? ' тыс. $' : 'K $');
    return money(n, lang);
  }
  var cache = null;
  function load() {
    if (cache && Date.now() - cache.at < 120000) return Promise.resolve(cache.packs);
    return fetch('/api/gacha/catalog', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
      var order = { pokemon: 0, onepiece: 1, sports: 2, watch: 3, other: 4 };
      var packs = (j.packs || []).filter(function (p) { return p.open !== false; }).sort(function (a, b) { return (order[catOf(a)] - order[catOf(b)]) || a.price - b.price; });
      cache = { at: Date.now(), packs: packs };
      return packs;
    });
  }
  function ensureCss() {
    if (document.getElementById('gps-style')) return;
    var s = document.createElement('style'); s.id = 'gps-style'; s.textContent = CSS; document.head.appendChild(s);
  }
  var ARR = function (d) { return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (d === 'l' ? 'M12.5 4.5 7 10l5.5 5.5' : 'M7.5 4.5 13 10l-5.5 5.5') + '"/></svg>'; };
  /* Jupiter-style row of packs: art, name, price, top hit. opts: { lang, upTo: 'до {v}' } */
  function row(packs, opts) {
    opts = opts || {};
    var lang = opts.lang || 'en';
    var tiles = packs.map(function (p) {
      var up = p.topHit ? '<span class="gps-up">' + esc(String(opts.upTo || 'up to {v}').replace('{v}', compact(p.topHit, lang))) + '</span>' : '';
      return '<button type="button" class="gps-tile" data-gps-open="' + esc(p.code) + '" style="--gps-g:' + (GLOW[tierFor(p)] || GLOW.frost) + '" title="' + esc(p.name) + '">'
        + foil(p) + '<span class="gps-n">' + esc(tileName(p)) + '</span><span class="gps-p">' + esc(money(p.price, lang)) + '</span>' + up + '</button>';
    }).join('');
    return '<div class="gps gps-wrap"><button type="button" class="gps-arr l" data-gps-scroll="-1" aria-label="‹" hidden>' + ARR('l') + '</button><div class="gps-row">' + tiles + '</div><button type="button" class="gps-arr r" data-gps-scroll="1" aria-label="›">' + ARR('r') + '</button></div>';
  }
  /* Five packs fanned out, for a banner. */
  function fan(packs, tag) {
    /* cheap packs on the sides, the most expensive one in the middle */
    var pick = [];
    var want = [25, 100, 5000, 250, 1000];
    want.forEach(function (w) { var p = packs.filter(function (x) { return x.price === w && pick.indexOf(x) < 0; }).sort(function (a) { return catOf(a) === 'pokemon' ? -1 : 1; })[0]; pick.push(p || null); });
    var rest = packs.filter(function (p) { return pick.indexOf(p) < 0; });
    var order = pick.map(function (p) { return p || rest.shift(); }).filter(Boolean);
    return '<div class="gps gps-fan">' + order.map(function (p, i) { return foil(p, 'f' + i); }).join('') + (tag ? '<span class="gps-fan-tag">' + tag + '</span>' : '') + '</div>';
  }
  function open(code) {
    try { if (code) sessionStorage.setItem('gp_open', String(code)); } catch (_) {}
    try {
      if (typeof window.show === 'function') { window.show('packs'); return; }
    } catch (_) {}
    location.href = '/swap#packs';
  }
  function bind(host) {
    if (!host || host.__gps) return;
    host.__gps = true;
    host.addEventListener('click', function (e) {
      var t = e.target.closest('[data-gps-open]');
      if (t) { e.preventDefault(); open(t.getAttribute('data-gps-open')); return; }
      var a = e.target.closest('[data-gps-scroll]');
      if (a) { var r = host.querySelector('.gps-row'); if (r) r.scrollBy({ left: Number(a.getAttribute('data-gps-scroll')) * r.clientWidth * 0.8, behavior: 'smooth' }); }
    });
    host.addEventListener('scroll', function () { arrows(host); }, true);
    arrows(host);
  }
  function arrows(host) {
    var r = host.querySelector('.gps-row'); if (!r) return;
    var l = host.querySelector('.gps-arr.l'); var rt = host.querySelector('.gps-arr.r');
    if (l) l.hidden = r.scrollLeft < 8;
    if (rt) rt.hidden = r.scrollLeft + r.clientWidth >= r.scrollWidth - 8;
  }
  window.gromPackStrip = { load: load, foil: foil, row: row, fan: fan, open: open, bind: bind, arrows: arrows, ensureCss: ensureCss, money: money, compact: compact };
  ensureCss();
})();
