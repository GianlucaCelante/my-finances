(function () {
  'use strict';
  var KEY = 'spese.v1', VERSION = '1.8';
  var D = window.SpeseDefaults, P = window.SpeseParser;
  var S, errs = [];
  var ui = { tab: 'oggi', sub: null, month: null, q: '', sheet: null, toast: null, toastT: null };
  var TYPES = { cash: 'Contanti', bank: 'Conto', invest: 'Investimento', pension: 'Fondo pensione', other: 'Altro' };
  var UNREC = { id: 'unrec', name: 'Non registrate' };
  var FREQ = { week: 'Ogni settimana', month: 'Ogni mese', year: 'Ogni anno' };

  window.addEventListener('error', function (e) { errs.push(new Date().toISOString() + ' ' + (e.message || e)); });
  window.addEventListener('unhandledrejection', function (e) { errs.push(new Date().toISOString() + ' ' + (e.reason && e.reason.message || e.reason)); });


  var IC = {
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18"/><path d="M6.6 6.6A16.7 16.7 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    cart: '<circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/><path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.2a1 1 0 0 0 1-.8L19 8H6"/>',
    cup: '<path d="M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9z"/><path d="M16 10h1.5a2 2 0 0 1 0 4H16"/><path d="M8 3v3M12 3v3"/>',
    car: '<path d="M5.5 15l1.4-4.4a2 2 0 0 1 1.9-1.4h6.4a2 2 0 0 1 1.9 1.4L18.5 15"/><rect x="3" y="15" width="18" height="4" rx="1.5"/><path d="M7 19v1.5M17 19v1.5"/>',
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9.5h18M3 14.5h18M8 5v14M16 5v14"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    repeat: '<path d="M17 2l3 3-3 3M20 5H8a4 4 0 0 0-4 4v1M7 22l-3-3 3-3M4 19h12a4 4 0 0 0 4-4v-1"/>',
    dots: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
    undo: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    gift: '<rect x="4" y="10" width="16" height="10" rx="1"/><rect x="3" y="7" width="18" height="3" rx="1"/><path d="M12 7v13M12 7c-2-3-5-3-5-1s3 1 5 1zM12 7c2-3 5-3 5-1s-3 1-5 1z"/>',
    xfer: '<path d="M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4"/>',
    wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v3"/><rect x="4" y="7" width="17" height="12" rx="2"/><circle cx="16.5" cy="13" r="1.2"/>',
    bank: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    chart: '<path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-6"/>',
    shield: '<path d="M12 3l7 3v5c0 5-3.2 8.2-7 10-3.8-1.8-7-5-7-10V6z"/>'
  };
  function icon(n, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 20) + '" height="' + (s || 20) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || IC.dots) + '</svg>'; }
  var CATCOL = { alim: ['cart', '#2E9E6A'], bar: ['cup', '#E08A2B'], trasp: ['car', '#3F7FBF'], casa: ['home', '#8B6CC9'], salute: ['heart', '#D9577A'], svago: ['film', '#C99A1D'], shop: ['bag', '#C7633F'], abb: ['repeat', '#3B93A5'], altro: ['dots', '#7F8C88'], unrec: ['dots', '#7F8C88'], stip: ['cash', '#12805C'], rimb: ['undo', '#12805C'], reg: ['gift', '#12805C'], altroin: ['cash', '#12805C'] };
  var PAL = ['#2E9E6A', '#E08A2B', '#3F7FBF', '#8B6CC9', '#D9577A', '#C99A1D', '#C7633F', '#3B93A5'];
  var ACCLOOK = { cash: ['cash', '#2E9E6A'], bank: ['bank', '#3F7FBF'], invest: ['chart', '#8B6CC9'], pension: ['shield', '#3B93A5'], other: ['wallet', '#7F8C88'] };
  function catLook(id) {
    if (CATCOL[id]) return CATCOL[id];
    var h = 0; String(id).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; });
    return ['dots', PAL[h % PAL.length]];
  }
  function look(t) { return t.type === 'xfer' ? ['xfer', '#5B6B8C'] : t.type === 'adj' ? ['chart', '#5B6B8C'] : catLook(t.cat); }
  function badge(l) { return '<span class="ib" style="--c:' + l[1] + '">' + icon(l[0], 20) + '</span>'; }
  function last7() {
    var out = [];
    for (var i = 6; i >= 0; i--) { var d = P.addDays(today(), -i); out.push({ d: d, v: sumTx(function (t) { return t.type === 'out' && t.d === d; }) }); }
    return out;
  }
  function wd(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('it-IT', { weekday: 'narrow' }).toUpperCase(); }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return isoDate(new Date()); }
  function nowT() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function isHidden() { try { return localStorage.getItem('spese.hide') === '1'; } catch (e) { return false; } }
  function tot(c, sign) { return isHidden() ? '••••' : fmt(c, sign); }
  // totali vivi: scorrono dal valore visto l'ultima volta a quello nuovo, verdi se va meglio e rossi se va peggio
  var DUR = 900;
  var anim = { seen: {}, tw: {}, known: {}, fresh: {}, view: null, raf: null, toast: null };
  // good = 1 se crescere è un bene, -1 se crescere è un male (spese mostrate in positivo)
  function num(key, c, sign, good) {
    if (isHidden()) return tot(c, sign);
    return '<span class="num" data-k="' + esc(key) + '" data-v="' + c + '" data-s="' + (sign ? 1 : 0) + '" data-g="' + (good || 1) + '">' + fmt(c, sign) + '</span>';
  }
  function calm() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function clearDeltas() { document.querySelectorAll('.delta').forEach(function (d) { d.remove(); }); }
  function showDelta(el, diff, up) {
    var r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return;
    var k = el.getAttribute('data-k');
    document.querySelectorAll('.delta').forEach(function (x) { if (x.getAttribute('data-for') === k) x.remove(); });
    var d = document.createElement('div');
    d.setAttribute('data-for', k);
    d.className = 'delta ' + (up ? 'up' : 'down');
    d.setAttribute('aria-hidden', 'true');
    d.textContent = fmt(diff, true);
    document.body.appendChild(d);
    // accanto all'etichetta del totale, o a sinistra dell'importo nelle righe: non copre scritte
    var row = el.closest('.ra'), lab = !row && el.parentNode.previousElementSibling, x, y;
    if (lab) {
      var range = document.createRange(); range.selectNodeContents(lab);
      var l = range.getBoundingClientRect(); x = l.right + 8; y = l.top + l.height / 2;
    } else { x = r.left - d.offsetWidth - 8; y = r.top + r.height / 2; }
    d.style.left = Math.max(8, Math.min(x, window.innerWidth - d.offsetWidth - 8)) + 'px';
    d.style.top = (y - d.offsetHeight / 2) + 'px';
    setTimeout(function () { d.remove(); }, 1800);
  }
  function current(w, now) {
    var p = Math.min(1, (now - w.t0) / DUR);
    return Math.round(w.from + (w.to - w.from) * (1 - Math.pow(1 - p, 3)));
  }
  function paint() {
    anim.raf = null;
    if (isHidden()) { anim.tw = {}; return; }
    var now = Date.now(), live = false;
    document.querySelectorAll('.num').forEach(function (el) {
      var w = anim.tw[el.getAttribute('data-k')];
      if (!w) return;
      var done = now - w.t0 >= DUR;
      el.textContent = fmt(done ? w.to : current(w, now), el.getAttribute('data-s') === '1');
      el.classList.toggle('up', !done && w.up);
      el.classList.toggle('down', !done && !w.up);
    });
    Object.keys(anim.tw).forEach(function (k) { if (now - anim.tw[k].t0 >= DUR) delete anim.tw[k]; else live = true; });
    if (live) anim.raf = requestAnimationFrame(paint);
  }
  function animateNums() {
    if (isHidden()) { anim.tw = {}; clearDeltas(); return; }
    // sotto un foglio aperto resta il valore vecchio: il movimento si vede alla chiusura
    var covered = !!(ui.sheet || ui.onb), now = Date.now();
    document.querySelectorAll('#view .num').forEach(function (el) {
      var k = el.getAttribute('data-k'), v = +el.getAttribute('data-v'), s = el.getAttribute('data-s') === '1';
      var old = anim.seen[k];
      if (old === undefined) { anim.seen[k] = v; return; }
      if (covered) { if (old !== v) el.textContent = fmt(old, s); return; }
      if (old === v) return;
      anim.seen[k] = v;
      if (calm()) { delete anim.tw[k]; return; }
      var from = anim.tw[k] ? current(anim.tw[k], now) : old;
      var up = (v - old) * +el.getAttribute('data-g') > 0;
      anim.tw[k] = { from: from, to: v, t0: now, up: up };
      showDelta(el, v - old, up);
      setTimeout(paint, DUR + 60);
    });
    if (anim.raf) cancelAnimationFrame(anim.raf);
    paint();
  }
  function seedNums() {
    var b = balances(), total = 0, inv = 0;
    S.accounts.forEach(function (a) { var v = b[a.id] || 0; total += v; if (a.type === 'invest' || a.type === 'pension') inv += v; anim.seen['acc:' + a.id] = v; });
    anim.seen.tot = total; anim.seen.inv = inv; anim.seen.liq = total - inv;
    S.tx.forEach(function (t) { anim.known[t.id] = 1; });
  }
  // le voci appena registrate si illuminano per un attimo
  function markFresh() {
    if (ui.sheet || ui.onb) return;
    var now = Date.now();
    S.tx.forEach(function (t) { if (!anim.known[t.id]) { anim.known[t.id] = 1; anim.fresh[t.id] = now + 1600; } });
    document.querySelectorAll('#view .row[data-act=edit]').forEach(function (r) { if (anim.fresh[r.getAttribute('data-id')] > now) r.classList.add('fresh'); });
  }

  function toprow(label) {
    var hd = isHidden();
    return '<div class="toprow"><div class="date">' + esc(label) + '</div><button class="eye" data-act="hide" aria-pressed="' + hd + '" aria-label="' + (hd ? 'Mostra i totali' : 'Nascondi i totali') + '">' + icon(hd ? 'eyeoff' : 'eye', 22) + '</button></div>';
  }
  function fmt(c, sign) {
    var v = (Math.abs(c) / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (c < 0 ? '−' : (sign ? '+' : '')) + v + ' €';
  }
  function parseMoney(s) {
    s = String(s || '').replace(/[\s€]/g, '').replace('−', '-');
    if (!s) return null;
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var v = parseFloat(s);
    return isNaN(v) ? null : Math.round(v * 100);
  }
  function moneyInput(c) { return c ? (c / 100).toFixed(2).replace('.', ',') : ''; }

  function fresh() {
    return { v: 1, settings: clone(D.settings), accounts: clone(D.accounts), categories: clone(D.categories), tx: [], rec: [], learn: {}, imp: [], checks: {}, onboarded: false, lastCash: null, ntfy: null };
  }
  function load() {
    try { var j = localStorage.getItem(KEY); S = j ? JSON.parse(j) : null; } catch (e) { S = null; errs.push('load: ' + e.message); }
    if (!S) S = fresh();
    S.rec = S.rec || []; S.learn = S.learn || {}; S.imp = S.imp || []; S.checks = S.checks || {};
    initNtfy();
  }
  var TOPIC_RE = /^[A-Za-z0-9_-]{8,64}$/;
  function newTopic() {
    var a = new Uint8Array(14);
    try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 14; i++) a[i] = Math.floor(Math.random() * 256); }
    return 'spese-' + Array.prototype.map.call(a, function (b) { return (b % 36).toString(36); }).join('');
  }
  function applyTheme(t) {
    var el = document.documentElement;
    if (t === 'light' || t === 'dark') el.setAttribute('data-theme', t); else el.removeAttribute('data-theme');
    var dark = t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelectorAll('meta[name=theme-color]').forEach(function (m) { m.setAttribute('content', dark ? '#0F1013' : '#F3F3F0'); m.removeAttribute('media'); });
  }
  function getTheme() { try { var t = localStorage.getItem('spese.theme'); return t === 'light' || t === 'dark' ? t : 'auto'; } catch (e) { return 'auto'; } }
  function initNtfy() {
    S.ntfy = S.ntfy || {};
    S.ntfy.seen = S.ntfy.seen || []; S.ntfy.sync = S.ntfy.sync || 0; S.ntfy.warn = !!S.ntfy.warn;
    if (!S.ntfy.topic) {
      var m = /[?&#]t=([A-Za-z0-9_-]{8,64})/.exec(location.search + location.hash);
      S.ntfy.topic = m ? m[1] : newTopic();
      save();
    }
    try {
      if (!navigator.standalone && history.replaceState && location.protocol !== 'file:') {
        var u = new URL(location.href); u.hash = ''; u.searchParams.set('t', S.ntfy.topic);
        history.replaceState(null, '', u.pathname + u.search);
      }
    } catch (e) {}
  }
  function ntfyUrl() { return 'https://ntfy.sh/' + S.ntfy.topic; }
  function homeLink() { return location.origin + location.pathname + '?t=' + S.ntfy.topic; }
  function ago(ms) {
    var m = Math.round((Date.now() - ms) / 60000);
    if (m < 1) return 'pochi secondi'; if (m < 60) return m + ' min';
    var h = Math.round(m / 60); if (h < 48) return h + ' h'; return Math.round(h / 24) + ' giorni';
  }
  function syncText() {
    if (!S.ntfy.sync) return 'Non ancora sincronizzata';
    return 'Ultima sincronizzazione ' + ago(S.ntfy.sync) + ' fa' + (S.ntfy.warn ? ' · potrebbero mancare voci' : '');
  }

  function parseLine(line) {
    var d = today(), tm = nowT(), body = line;
    var m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?\s*\|\s*(.*)$/.exec(line);
    if (m) { d = m[1]; tm = m[2] || '12:00'; body = m[3]; }
    var r = P.parseEntry(body, ctx(d));
    var out = register(r, 'voce', tm);
    out.r = r;
    return out;
  }
  function pull(manual) {
    if (ui.pulling || !S.ntfy || !S.ntfy.topic) return;
    ui.pulling = true;
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
    var opt = { cache: 'no-store' }; if (ctl) opt.signal = ctl.signal;
    fetch(ntfyUrl() + '/json?poll=1&since=all', opt)
      .then(function (r) { if (!r.ok) throw new Error('ntfy ' + r.status); return r.text(); })
      .then(function (txt) { clearTimeout(to); ui.pulling = false; ingest(txt, manual); })
      .catch(function (e) {
        clearTimeout(to); ui.pulling = false; errs.push('ntfy: ' + (e && e.message || e));
        if (manual) toast('Casella non raggiungibile, riprova tra poco');
      });
  }
  function ingest(txt, manual) {
    var now = Date.now(), prev = S.ntfy.sync || 0, msgs = [];
    String(txt).split('\n').forEach(function (l) {
      if (!l.trim()) return;
      try { var m = JSON.parse(l); if (m.event === 'message' && m.message) msgs.push(m); } catch (e) {}
    });
    msgs.sort(function (a, b) { return a.time - b.time; });
    var seenId = {}; S.ntfy.seen.forEach(function (i) { seenId[i] = 1; });
    var have = {}; S.imp.forEach(function (k) { have[k] = 1; });
    var cnt = {}, ids = [], rev = 0, recs = [];
    msgs.forEach(function (m) {
      var line = String(m.message).replace(/\r?\n/g, ' ').trim();
      if (!line) return;
      var n = (cnt[line] = (cnt[line] || 0) + 1), key = line + '#' + n;
      if (seenId[m.id]) return;
      S.ntfy.seen.push(m.id); seenId[m.id] = 1;
      if (have[key]) return;
      var res = parseLine(line);
      S.imp.push(key); have[key] = 1; ids.push.apply(ids, res.ids); if (res.rec) recs.push(res.rec); if (res.r.review) rev++;
    });
    if (S.ntfy.seen.length > 400) S.ntfy.seen = S.ntfy.seen.slice(-300);
    S.ntfy.sync = now;
    if (prev && now - prev > 10 * 3600000) S.ntfy.warn = true;
    save();
    if (ids.length) {
      if (!ui.sheet || ui.sheet.kind === 'ntfy') { ui.sheet = { kind: 'news', ids: ids, recs: recs.map(function (r) { return r.id; }) }; }
      else toast(ids.length + (ids.length === 1 ? ' nuova voce' : ' nuove voci') + (rev ? ' (' + rev + ' da rivedere)' : ''));
    } else if (recs.length) {
      if (!ui.sheet || ui.sheet.kind === 'ntfy') ui.sheet = { kind: 'news', ids: [], recs: recs.map(function (r) { return r.id; }) };
      else toast(recText(recs[recs.length - 1]), recs[recs.length - 1].id);
    }
    else if (manual) toast('Nessuna voce nuova');
    render();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { errs.push('save: ' + e.message); toast('Impossibile salvare i dati'); } }

  function acc(id) { return S.accounts.filter(function (a) { return a.id === id; })[0]; }
  function accName(id) { var a = acc(id); return a ? a.name : '?'; }
  function cat(id) {
    if (id === 'unrec') return UNREC;
    return S.categories.out.concat(S.categories.in).filter(function (c) { return c.id === id; })[0] || { id: id, name: 'Altro' };
  }
  function ctx(todayIso) { return { settings: S.settings, accounts: S.accounts, categories: S.categories, learn: S.learn, today: todayIso || today() }; }

  function balances() {
    var b = {};
    S.accounts.forEach(function (a) { b[a.id] = a.opening || 0; });
    S.tx.forEach(function (t) {
      if (t.type === 'out') b[t.acc] = (b[t.acc] || 0) - t.c;
      else if (t.type === 'in') b[t.acc] = (b[t.acc] || 0) + t.c;
      else if (t.type === 'adj') b[t.acc] = (b[t.acc] || 0) + t.c;
      else if (t.type === 'xfer') { b[t.acc] = (b[t.acc] || 0) - t.c; b[t.to] = (b[t.to] || 0) + t.c; }
    });
    return b;
  }
  function sumTx(pred) { return S.tx.reduce(function (s, t) { return pred(t) ? s + t.c : s; }, 0); }
  function reviewList() { return S.tx.filter(function (t) { return t.review; }); }

  function addTx(r, src, time) {
    var t = { id: uid(), d: r.date, t: time || nowT(), type: r.type, c: r.cents, cat: r.cat, acc: r.acc, to: r.to, note: r.note, est: r.est, review: r.review, src: src || 'app' };
    S.tx.push(t); save(); return t;
  }
  // ricorrenze: r.start è la data di riferimento, r.n le scadenze già passate, r.next la prossima
  function advance(r) { r.n++; r.next = P.occurrence(r.start, r.freq, r.n); }
  function runRecurring() {
    var td = today(), ids = [];
    S.rec.forEach(function (r) {
      for (var i = 0; !r.paused && r.next <= td && i < 600; i++) {
        var t = { id: uid(), d: r.next, t: nowT(), type: r.type, c: r.c, cat: r.cat, acc: r.acc, to: r.to || null, note: r.note, est: false, review: false, src: 'rec', rid: r.id };
        S.tx.push(t); ids.push(t.id); advance(r);
      }
    });
    if (ids.length) save();
    return ids;
  }
  // ricorrenza chiesta a voce o per iscritto; con un giorno indicato ("il 5 di ogni mese") parte dalla prima data utile
  function createRec(r, time) {
    var start = r.date;
    if (r.day) {
      var p = r.date.split('-'), y = +p[0], m = +p[1] - 1;
      while (new Date(y, m + 1, 0).getDate() < r.day) m--;
      start = isoDate(new Date(y, m, r.day));
    }
    var name = String(r.note || '').replace(/[,\s]*((il\s|ogni\s|l['’ ])\s*(giorno\s+)?(\S+)\s+(di|del)\s+(ogni\s+)?mese|(ogni|tutti i|tutte le|tutti gli)\s+(mese|mesi|settimana|settimane|anno|anni)|al mese|alla settimana|all['’ ]anno|ricorrente)/ig, '').trim();
    var rec = { id: uid(), paused: false, start: start, n: 0, next: start, freq: r.freq, type: r.type, c: r.cents, cat: r.cat, acc: r.acc, to: r.to, note: name, review: !!r.review };
    while (rec.next < r.date) advance(rec);
    S.rec.push(rec); save();
    var ids = runRecurring().filter(function (i) { return S.tx.some(function (t) { return t.id === i && t.rid === rec.id; }); });
    var first = S.tx.filter(function (t) { return t.id === ids[0]; })[0];
    if (first) { first.t = time || first.t; first.review = r.review; save(); }
    return { rec: rec, ids: ids, t: first || null };
  }
  function register(r, src, time) {
    if (r.freq && r.cents > 0) return createRec(r, time);
    var t = addTx(r, src, time);
    return { t: t, ids: [t.id], rec: null };
  }
  function recText(r) {
    return 'Ricorrente creata: ' + describe(r) + ' · ' + FREQ[r.freq].toLowerCase() + ', prossima ' + dayLabel(r.next).toLowerCase();
  }
  function showRecurring() {
    var ids = runRecurring();
    if (!ids.length) return;
    if (!ui.sheet) ui.sheet = { kind: 'news', ids: ids, rec: true };
    else toast(ids.length === 1 ? 'Registrata 1 voce ricorrente' : 'Registrate ' + ids.length + ' voci ricorrenti');
    render();
  }

  function describe(t) {
    if (t.type === 'xfer') return fmt(t.c) + ' · ' + accName(t.acc) + ' → ' + accName(t.to);
    return fmt(t.type === 'in' ? t.c : -t.c) + ' · ' + cat(t.cat).name + ' · ' + accName(t.acc);
  }

  function toast(msg, undoId) {
    ui.toast = { msg: msg, undo: undoId };
    clearTimeout(ui.toastT);
    ui.toastT = setTimeout(function () { ui.toast = null; renderToast(); }, 6000);
    renderToast();
  }
  function renderToast() {
    var el = document.getElementById('toast');
    if (!el) return;
    if (!ui.toast) { el.innerHTML = ''; return; }
    var isNew = ui.toast !== anim.toast; anim.toast = ui.toast;
    el.innerHTML = '<div class="toast' + (isNew ? ' in' : '') + '"><span>' + esc(ui.toast.msg) + '</span>' + (ui.toast.undo ? '<button data-act="undo" data-id="' + ui.toast.undo + '">Annulla</button>' : '') + '</div>';
  }

  function dayLabel(iso) {
    if (iso === today()) return 'Oggi';
    if (iso === P.addDays(today(), -1)) return 'Ieri';
    var p = iso.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function txRow(t) {
    var amt, cls;
    if (t.type === 'out') { amt = fmt(-t.c); cls = 'neg'; }
    else if (t.type === 'in') { amt = fmt(t.c, true); cls = 'pos'; }
    else if (t.type === 'adj') { amt = fmt(t.c, true); cls = t.c < 0 ? 'neg' : 'pos'; }
    else { amt = fmt(t.c); cls = 'neu'; }
    var title = t.type === 'xfer' ? 'Trasferimento' : t.type === 'adj' ? 'Aggiornamento saldo' : cat(t.cat).name;
    var sub = t.type === 'xfer' ? accName(t.acc) + ' → ' + accName(t.to) : accName(t.acc);
    if (t.note && t.type !== 'adj') sub += ' · ' + t.note;
    return '<button class="row" data-act="edit" data-id="' + t.id + '">' + badge(look(t)) + '<div class="rl"><div class="rt">' + esc(title) + (t.review ? ' <span class="dot" title="Da rivedere"></span>' : '') + (t.est ? ' <span class="est">circa</span>' : '') + (t.rid ? ' <span class="est">ricorrente</span>' : '') + '</div><div class="rs">' + esc(sub) + '</div></div><div class="ra ' + cls + '">' + amt + '</div></button>';
  }

  function recRow(r) {
    var x = r.type === 'xfer', when = r.paused ? 'Sospesa' : FREQ[r.freq] + ' · prossima ' + dayLabel(r.next);
    return '<button class="row" data-act="editrec" data-id="' + r.id + '">' + badge(look(r)) + '<div class="rl"><div class="rt">' + esc(r.note || (x ? 'Trasferimento' : cat(r.cat).name)) + (r.review ? ' <span class="dot" title="Da rivedere"></span>' : '') + '</div><div class="rs">' + esc(when) + '</div><div class="rs">' + esc(x ? accName(r.acc) + ' → ' + accName(r.to) : cat(r.cat).name + ' · ' + accName(r.acc)) + '</div></div><div class="ra ' + (r.type === 'in' ? 'pos' : x ? 'neu' : 'neg') + '">' + fmt(r.type === 'out' ? -r.c : r.c, r.type === 'in') + '</div></button>';
  }

  function viewOggi() {
    var td = today(), mo = td.slice(0, 7);
    var spToday = sumTx(function (t) { return t.type === 'out' && t.d === td; });
    var spMonth = sumTx(function (t) { return t.type === 'out' && t.d.slice(0, 7) === mo; });
    var inMonth = sumTx(function (t) { return t.type === 'in' && t.d.slice(0, 7) === mo; });
    var list = S.tx.filter(function (t) { return t.d === td; }).sort(function (a, b) { return (b.t || '').localeCompare(a.t || ''); });
    var rv = reviewList().length;
    var cashAcc = S.accounts.filter(function (a) { return a.type === 'cash'; })[0];
    var needCash = cashAcc && (!S.lastCash || (Date.now() - S.lastCash) > 14 * 86400000) && S.tx.length > 5;
    var days = last7(), mx = Math.max.apply(null, days.map(function (x) { return x.v; }).concat([1]));
    var bars = days.map(function (x, i) { return '<div class="bar' + (i === 6 ? ' now' : '') + '"><i style="height:' + (isHidden() ? 14 : Math.max(4, Math.round(x.v / mx * 46))) + 'px"></i><span>' + wd(x.d) + '</span></div>'; }).join('');
    var dl = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    dl = dl.charAt(0).toUpperCase() + dl.slice(1);
    var h = toprow(dl);
    h += '<section class="hero"><div class="hero-top"><div><div class="lab">Spese di oggi</div><div class="big">' + num('day:' + td, spToday, false, -1) + '</div></div><div class="bars" aria-label="Spese degli ultimi 7 giorni">' + bars + '</div></div>';
    h += '<div class="hero-sub"><div><span>Questo mese</span><b>' + num('month:' + mo, -spMonth) + '</b></div><div><span>Entrate</span><b>' + num('in:' + mo, inMonth, true) + '</b></div></div></section>';
    h += '<form data-form="quick" class="quick"><input id="qi" name="q" placeholder="Es. caffè 1,50 contanti" autocomplete="off" autocorrect="off" enterkeyhint="send"><button class="send" type="submit" aria-label="Aggiungi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></form>';
    var chips = S.ntfy.warn ? '<button class="chip warn" data-act="import">Potrebbero mancare voci · importa dal file</button>' : '';
    if (rv) chips += '<button class="chip warn" data-act="goreview">Da rivedere · ' + rv + '</button>';
    if (needCash) chips += '<button class="chip" data-act="cashcheck">Controllo contanti</button>';
    h += '<div class="chips">' + chips + '</div>';
    h += '<div class="sh">Oggi</div>';
    if (!S.tx.length) h += '<p class="empty">Nessun movimento. Scrivi qui sopra o usa il comando Spese.</p>';
    else if (!list.length) h += '<p class="empty">Oggi non hai ancora registrato nulla.</p>';
    else h += '<div class="list">' + list.map(txRow).join('') + '</div>';
    return h;
  }

  function monthLabel(m) { var p = m.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }); }
  function shiftMonth(m, n) { var p = m.split('-'); var d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }

  function viewMov() {
    if (!ui.month) ui.month = today().slice(0, 7);
    var q = P.strip(ui.q || '');
    var list = S.tx.filter(function (t) {
      if (t.d.slice(0, 7) !== ui.month) return false;
      if (!q) return true;
      return P.strip((t.note || '') + ' ' + cat(t.cat).name + ' ' + accName(t.acc)).indexOf(q) > -1;
    }).sort(function (a, b) { return (b.d + (b.t || '')).localeCompare(a.d + (a.t || '')); });
    var sp = list.reduce(function (s, t) { return t.type === 'out' ? s + t.c : s; }, 0);
    var inc = list.reduce(function (s, t) { return t.type === 'in' ? s + t.c : s; }, 0);
    var h = toprow('Movimenti') + '<div class="mnav"><button class="icon" data-act="mprev" aria-label="Mese precedente">‹</button><div class="mt">' + esc(monthLabel(ui.month)) + '</div><button class="icon" data-act="mnext" aria-label="Mese successivo">›</button></div>';
    h += '<div class="two"><div class="mini"><div class="lab">Spese</div><div class="mv neg">' + num('msp:' + ui.month + ':' + q, -sp) + '</div></div><div class="mini"><div class="lab">Entrate</div><div class="mv pos">' + num('min:' + ui.month + ':' + q, inc, true) + '</div></div></div>';
    var by = {};
    list.forEach(function (t) { if (t.type === 'out') by[t.cat] = (by[t.cat] || 0) + t.c; });
    var rows = Object.keys(by).map(function (k) { return [k, by[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
    if (rows.length && !q) {
      h += '<div class="sh">Dove vanno i soldi</div><div class="card cats">' + rows.map(function (r) {
        var l = catLook(r[0]), w = Math.round(r[1] / rows[0][1] * 100), pc = sp ? Math.round(r[1] / sp * 100) : 0;
        return '<div class="cb"><div class="cbt"><span>' + esc(cat(r[0]).name) + '</span><span>' + tot(r[1]) + ' <em>' + (isHidden() ? '' : pc + '%') + '</em></span></div><div class="cbb"><i style="width:' + w + '%;background:' + l[1] + '"></i></div></div>';
      }).join('') + '</div>';
    }
    var waiting = S.rec.filter(function (r) { return !S.tx.some(function (t) { return t.rid === r.id; }); }).sort(function (a, b) { return a.next.localeCompare(b.next); });
    if (waiting.length && !q) h += '<div class="sh">Ricorrenti in arrivo</div><div class="list">' + waiting.map(recRow).join('') + '</div>';
    h += '<input class="search" data-input="search" placeholder="Cerca nei movimenti" value="' + esc(ui.q) + '">';
    if (!list.length) return h + '<p class="empty">Nessun movimento in questo mese.</p>';
    var cur = '';
    list.forEach(function (t) {
      if (t.d !== cur) { if (cur) h += '</div>'; cur = t.d; h += '<div class="sh">' + esc(dayLabel(cur)) + '</div><div class="list">'; }
      h += txRow(t);
    });
    return h + '</div>';
  }

  function viewConti() {
    var b = balances(), total = 0, liq = 0, inv = 0;
    S.accounts.forEach(function (a) {
      var v = b[a.id] || 0; total += v;
      if (a.type === 'invest' || a.type === 'pension') inv += v; else liq += v;
    });
    var groups = [['Liquidità', ['cash', 'bank', 'other']], ['Investimenti e fondi', ['invest', 'pension']]];
    var h = toprow('I tuoi soldi') + '<section class="hero"><div class="lab">Patrimonio totale</div><div class="big">' + num('tot', total) + '</div><div class="hero-sub"><div><span>Liquidità</span><b>' + num('liq', liq) + '</b></div><div><span>Investimenti e fondi</span><b>' + num('inv', inv) + '</b></div></div></section>';
    groups.forEach(function (g) {
      var accs = S.accounts.filter(function (a) { return g[1].indexOf(a.type) > -1; });
      if (!accs.length) return;
      h += '<div class="sh">' + g[0] + '</div><div class="list">';
      accs.forEach(function (a) {
        h += '<button class="row" data-act="acc" data-id="' + a.id + '">' + badge(ACCLOOK[a.type] || ACCLOOK.other) + '<div class="rl"><div class="rt">' + esc(a.name) + '</div><div class="rs">' + TYPES[a.type] + '</div></div><div class="ra">' + num('acc:' + a.id, b[a.id] || 0) + '</div></button>';
      });
      h += '</div>';
    });
    h += '<div class="chips"><button class="chip" data-act="newacc">+ Nuovo conto</button><button class="chip" data-act="cashcheck">Controllo contanti</button></div>';
    return h;
  }

  function sel(name, items, cur) {
    return '<select name="' + name + '">' + items.map(function (i) { return '<option value="' + esc(i[0]) + '"' + (i[0] === cur ? ' selected' : '') + '>' + esc(i[1]) + '</option>'; }).join('') + '</select>';
  }
  function accItems() { return S.accounts.map(function (a) { return [a.id, a.name]; }); }

  function viewAltro() {
    if (ui.sub === 'conti') {
      return back() + '<h2>Conti</h2><p class="hint">Tocca un conto per cambiarne nome, tipo e parole con cui lo riconosci.</p><div class="list">' +
        S.accounts.map(function (a) { return '<button class="row" data-act="editacc" data-id="' + a.id + '"><div class="rl"><div class="rt">' + esc(a.name) + '</div><div class="rs">' + esc(TYPES[a.type] || 'Altro') + '</div></div><div class="ra">›</div></button>'; }).join('') +
        '</div><div class="chips"><button class="chip" data-act="newacc">+ Nuovo conto</button></div>';
    }
    if (ui.sub === 'cat') {
      var h = back() + '<h2>Categorie</h2><p class="hint">Le parole chiave servono a riconoscere la categoria da una frase. Quelle che correggi vengono imparate da sole.</p>';
      [['out', 'Spese'], ['in', 'Entrate']].forEach(function (k) {
        h += '<div class="dh">' + k[1] + '</div><div class="list">';
        S.categories[k[0]].forEach(function (c) { h += '<button class="row" data-act="editcat" data-id="' + c.id + '" data-k="' + k[0] + '"><div class="rl"><div class="rt">' + esc(c.name) + '</div><div class="rs">' + esc((c.keywords || []).slice(0, 6).join(', ') || 'predefinita') + '</div></div></button>'; });
        h += '</div><div class="chips"><button class="chip" data-act="newcat" data-k="' + k[0] + '">+ Nuova categoria</button></div>';
      });
      return h;
    }
    if (ui.sub === 'set') {
      return back() + '<h2>Impostazioni</h2><form data-form="settings" class="form">' +
        '<label>Conto per carta e spese senza indicazione' + sel('defaultAccount', accItems(), S.settings.defaultAccount) + '</label>' +
        '<label>Conto da cui prelevi' + sel('atmAccount', accItems(), S.settings.atmAccount) + '</label>' +
        '<label>Ora del riepilogo serale<input type="time" name="notifTime" value="' + esc(S.settings.notifTime) + '"></label>' +
        '<button class="btn pri" type="submit">Salva</button></form>' +
        '<div class="dh">Dati</div><div class="chips"><button class="chip danger" data-act="resetask">Cancella tutti i dati</button></div>';
    }
    if (ui.sub === 'log') {
      return back() + '<h2>Registro errori</h2><pre class="log">' + esc(errs.length ? errs.join('\n') : 'Nessun errore.') + '</pre><p class="hint">Dati: ' + S.tx.length + ' movimenti · ' + S.accounts.length + ' conti · voci importate: ' + S.imp.length + '</p>';
    }
    var th = getTheme();
    function arow(act, id, t, sub, right, warn) { return '<button class="row" data-act="' + act + '"' + (id ? ' data-id="' + id + '"' : '') + '><div class="rl"><div class="rt">' + esc(t) + '</div>' + (sub ? '<div class="rs">' + (warn ? '<span class="dot"></span> ' : '') + esc(sub) + '</div>' : '') + '</div><div class="ra">' + (right || '›') + '</div></button>'; }
    var themeCard = '<div class="seg" role="group" aria-label="Tema">' + [['auto', 'Automatico'], ['light', 'Chiaro'], ['dark', 'Scuro']].map(function (k) { return '<button class="segb' + (th === k[0] ? ' on' : '') + '" data-act="theme" data-id="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>';
    var upd = ui.newVersion ? '<div class="list">' + arow('update', '', 'Aggiornamento disponibile', 'Versione ' + ui.newVersion + ' · tocca per aggiornare, i dati restano', 'Aggiorna', true) + '</div>' : '';
    return '<h2>Altro</h2>' + upd + '<div class="dh">Inserimento vocale</div><div class="list">' +
      arow('onbopen', '', 'Configurazione guidata', 'Saldi, comando vocale, riepilogo serale') +
      arow('ntfysheet', '', 'Casella voci', syncText().replace(' · potrebbero mancare voci', ''), '›') +
      arow('import', '', 'Importa dal file', S.ntfy.warn ? 'Potrebbero mancare voci' : 'Se una voce non è arrivata', 'Importa', S.ntfy.warn) + '</div>' +
      '<div class="dh">Dati</div><div class="list">' +
      arow('sub', 'conti', 'Conti', String(S.accounts.length) + ' conti · aggiungi o modifica') +
      arow('sub', 'cat', 'Categorie', '') +
      arow('sub', 'set', 'Impostazioni', 'Conti predefiniti, ora del riepilogo') + '</div>' +
      '<div class="dh">Aspetto</div>' + themeCard +
      '<div class="foot">Versione ' + VERSION + '</div><div class="chips" style="justify-content:center"><button class="chip" data-act="update">Cerca aggiornamenti</button><button class="chip" data-act="sub" data-id="log">Registro errori</button></div>';
  }
  function back() { return '<button class="backb" data-act="sub" data-id="">‹ Indietro</button>'; }

  var COPY = {
    fmt: 'yyyy-MM-dd HH:mm',
    line: '[Data formattata]|[Testo dettato]'
  };
  function promptText() {
    return 'Crea un comando rapido chiamato "Spese" con queste azioni, in ordine:\n' +
      '1. Detta testo, lingua italiano.\n' +
      '2. Mostra avviso con titolo "Registro?" e come messaggio il testo dettato. Il pulsante Annulla deve fermare il comando.\n' +
      '3. Data corrente, poi Formatta data con formato personalizzato ' + COPY.fmt + '.\n' +
      '4. Testo: la data formattata, il carattere | e il testo dettato.\n' +
      '5. Aggiungi al file spese.txt nella cartella Comandi, su una nuova riga.\n' +
      '6. Ottieni contenuto di URL: ' + ntfyUrl() + ' con metodo POST e come corpo il testo del passo 4.\n' +
      'Non fare altre domande e non mostrare risultati alla fine.';
  }
  function p(t) { return '<div class="rs wrap">' + t + '</div>'; }
  function cmdInner() {
    return p('Con iOS 27 basta descriverlo: copia il testo, apri Comandi, tocca Nuovo comando e incollalo.') +
      '<div class="copy"><button type="button" class="chip" data-act="copytxt" data-id="prompt">Copia prompt</button><a class="chip" href="shortcuts://" style="text-decoration:none;color:inherit">Apri Comandi</a></div>' +
      p('Controlla che le azioni siano: Detta testo · Mostra avviso · Formatta data · Testo · Aggiungi al file · Ottieni contenuto di URL (POST).') +
      '<details><summary>Se non si apre o hai iOS 26: passi a mano</summary><div class="rs wrap"><ol style="padding-left:18px;margin:8px 0">' +
      '<li>Comandi → + → apri il comando “Spese” (o creane uno nuovo con quel nome).</li>' +
      '<li>Detta testo, lingua italiano.</li>' +
      '<li>Mostra avviso: titolo “Registro?”, messaggio il testo dettato. Lascia Annulla.</li>' +
      '<li>Formatta data (data corrente), formato personalizzato:</li></ol></div>' +
      '<div class="copy"><code>' + esc(COPY.fmt) + '</code><button type="button" class="chip" data-act="copytxt" data-id="fmt">Copia</button></div>' +
      '<div class="rs wrap"><ol start="5" style="padding-left:18px;margin:8px 0"><li>Testo con questa riga, usando le variabili:</li></ol></div>' +
      '<div class="copy"><code>' + esc(COPY.line) + '</code></div>' +
      '<div class="rs wrap"><ol start="6" style="padding-left:18px;margin:8px 0"><li>Aggiungi al file: spese.txt, nuova riga.</li><li>Ottieni contenuto di URL: indirizzo della casella, metodo POST, corpo = quel testo.</li></ol></div></details>';
  }
  var ONB_N = 6;
  function liquidAcc(a) { return a.type === 'cash' || a.type === 'bank'; }
  function onbFields(list, hint) {
    return '<p class="hint" style="margin:0 0 14px">' + hint + '</p>' + list.map(function (a) {
      return '<label>' + esc(a.name) + '<input data-o="' + a.id + '" inputmode="decimal" value="' + esc(moneyInput(a.opening)) + '" placeholder="0" autocomplete="off"></label>';
    }).join('');
  }
  function renderOnb() {
    var root = document.getElementById('onb');
    if (!ui.onb) { root.innerHTML = ''; root.className = ''; return; }
    var n = ui.onb.step, title = '', body = '', next = 'Avanti';
    if (n === 0) {
      title = 'Benvenuto'; next = 'Inizia';
      body = p('Spese registra ogni uscita e ogni entrata in pochi secondi, anche a voce. Serve una configurazione, una volta sola.') +
        '<ol class="onbl"><li>Quanto hai oggi sui tuoi conti</li><li>Il comando vocale per dettare le spese</li><li>Il riepilogo serale</li></ol>' + p('Ci vogliono circa cinque minuti. Puoi saltare e tornare più tardi da Altro.');
    } else if (n === 1) {
      title = 'Quanti soldi hai?';
      body = onbFields(S.accounts.filter(liquidAcc), 'Contanti e conti. Anche approssimativi: li correggi quando vuoi. Lascia vuoto se non usi un conto.');
    } else if (n === 2) {
      title = 'Investimenti e fondi';
      var oth = S.accounts.filter(function (a) { return !liquidAcc(a); });
      body = oth.length ? onbFields(oth, 'Il valore di oggi, anche a occhio. Non serve aggiornarli ogni giorno.') : p('Nessun altro conto da impostare.');
    } else if (n === 3) {
      title = 'Crea il comando vocale';
      body = cmdInner() + '<div class="dh">Indirizzo della casella</div>' + p('È dove il comando manda le voci. Salvane una copia in Note.') +
        '<div class="copy"><code>' + esc(ntfyUrl()) + '</code><button type="button" class="chip" data-act="copytxt" data-id="url">Copia</button></div>';
    } else if (n === 4) {
      title = 'Riepilogo serale';
      body = p('Ogni sera il telefono ti ricorda di controllare cosa hai registrato. Scegli l’ora:') +
        '<label style="margin-top:12px">Ora<input type="time" data-onb="time" value="' + esc(S.settings.notifTime || '21:00') + '"></label>' +
        p('Poi in Comandi apri Automazione, tocca +, scegli “Ora del giorno”, imposta quell’ora ogni giorno e “Esegui subito”. Aggiungi l’azione “Mostra notifica” con il testo: Hai registrato tutto oggi? Manca qualcosa?');
    } else {
      title = 'Tutto pronto'; next = 'Inizia a usare Spese';
      body = p('Per dettare una spesa: tasto Azione → Comandi → Spese, oppure “Ehi Siri, esegui Spese”. Nella schermata di blocco puoi aggiungere il comando come pulsante.') +
        p('Le voci arrivano da sole quando apri l’app. Questa guida resta in Altro.');
    }
    root.className = 'onb';
    root.innerHTML = '<div class="onbh"><div class="onbp"><i style="width:' + Math.round((n + 1) / ONB_N * 100) + '%"></i></div><button class="onbs" data-act="onbskip">Salta</button></div>' +
      '<div class="onbb"><div class="onbk">Passo ' + (n + 1) + ' di ' + ONB_N + '</div><h1>' + title + '</h1>' + body + '</div>' +
      '<div class="onbf">' + (n > 0 ? '<button class="btn" data-act="onbback">Indietro</button>' : '') + '<button class="btn pri" data-act="onbnext">' + next + '</button></div>';
    var bd = root.querySelector('.onbb'); if (bd) bd.scrollTop = 0;
  }
  function onbSave() {
    var root = document.getElementById('onb');
    root.querySelectorAll('[data-o]').forEach(function (i) { var a = acc(i.getAttribute('data-o')); var v = parseMoney(i.value); if (a) a.opening = v || 0; });
    var t = root.querySelector('[data-onb="time"]'); if (t && t.value) S.settings.notifTime = t.value;
    save();
  }
  function onbClose() { onbSave(); S.onboarded = true; save(); ui.onb = null; renderOnb(); render(); }

  function newer(a, b) {
    var x = a.split('.'), y = b.split('.');
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d > 0; }
    return false;
  }
  function checkVersion() {
    fetch('app.js', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (txt) {
        var m = /VERSION = '([0-9.]+)'/.exec(txt);
        if (!m || !newer(m[1], VERSION)) return;
        ui.newVersion = m[1];
        renderBadge();
        if (ui.tab === 'altro' && !ui.sub) render();
      })
      .catch(function () {});
  }
  function renderBadge() {
    var b = document.getElementById('badge');
    b.textContent = ui.newVersion ? '1' : '';
    if (ui.newVersion) b.setAttribute('aria-label', 'Aggiornamento disponibile'); else b.removeAttribute('aria-label');
  }

  function render() {
    var v = document.getElementById('view');
    var html = ui.tab === 'oggi' ? viewOggi() : ui.tab === 'mov' ? viewMov() : ui.tab === 'conti' ? viewConti() : viewAltro();
    var scroll = window.scrollY;
    var key = ui.tab + '|' + (ui.sub || '') + '|' + (ui.tab === 'mov' ? ui.month : '');
    var entering = key !== anim.view;
    if (entering) { anim.view = key; clearDeltas(); }
    v.classList.toggle('enter', entering);
    v.innerHTML = html;
    document.querySelectorAll('.tabbar button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === ui.tab); });
    renderSheet(); renderToast(); renderBadge();
    window.scrollTo(0, scroll);
    markFresh(); animateNums();
  }

  function closeSheet() { ui.sheet = null; renderSheet(); markFresh(); animateNums(); }

  function renderSheet() {
    var root = document.getElementById('sheet'), s = ui.sheet;
    if (!s) { root.innerHTML = ''; return; }
    var opening = !root.innerHTML;
    var body = '';
    if (s.kind === 'tx') {
      var t = s.draft || S.tx.filter(function (x) { return x.id === s.id; })[0];
      if (!t) { closeSheet(); return; }
      var type = t.type;
      var list = type === 'in' ? S.categories.in : S.categories.out;
      var catItems = list.map(function (c) { return [c.id, c.name]; });
      var catSel = catItems.some(function (c) { return c[0] === t.cat; }) ? t.cat : catItems[catItems.length - 1][0];
      body = '<h3>' + (s.id ? 'Modifica movimento' : 'Nuovo movimento') + '</h3><form data-form="tx">' +
        '<div class="seg">' + [['out', 'Uscita'], ['in', 'Entrata'], ['xfer', 'Trasferimento']].map(function (k) { return '<label><input type="radio" name="type" value="' + k[0] + '"' + (type === k[0] ? ' checked' : '') + '><span>' + k[1] + '</span></label>'; }).join('') + '</div>' +
        '<label>Importo<input name="amount" inputmode="decimal" value="' + esc(moneyInput(t.c)) + '" autocomplete="off"></label>' +
        (type === 'xfer' ? '' : '<label>Categoria' + sel('cat', catItems, catSel) + '</label>') +
        '<label>' + (type === 'xfer' ? 'Da' : 'Conto') + sel('acc', accItems(), t.acc) + '</label>' +
        (type === 'xfer' ? '<label>A' + sel('to', accItems(), t.to || t.acc) + '</label>' : '') +
        '<label>Data<input type="date" name="d" value="' + esc(t.d) + '"></label>' +
        (s.id ? '' : '<label>Si ripete' + sel('freq', [['', 'No']].concat(Object.keys(FREQ).map(function (k) { return [k, FREQ[k]]; })), t.freq || '') + '</label>') +
        '<label>Nota<input name="note" value="' + esc(t.note || '') + '" autocomplete="off"></label>' +
        '<div class="btns"><button class="btn pri" type="submit">Salva</button>' + (s.id ? '<button class="btn danger" type="button" data-act="deltx" data-id="' + s.id + '">Elimina</button>' : '') + '</div>' +
        (S.rec.some(function (r) { return r.id === t.rid; }) ? '<div class="btns"><button class="btn" type="button" data-act="editrec" data-id="' + t.rid + '">Gestisci ricorrenza</button></div>' : '') + '</form>';
    } else if (s.kind === 'rec') {
      var r = s.draft || S.rec.filter(function (x) { return x.id === s.id; })[0];
      if (!r) { closeSheet(); return; }
      var rc = (r.type === 'in' ? S.categories.in : S.categories.out).map(function (c) { return [c.id, c.name]; });
      body = '<h3>' + (s.id ? 'Modifica ricorrente' : 'Nuova ricorrente') + '</h3><form data-form="rec">' +
        '<div class="seg">' + [['out', 'Uscita'], ['in', 'Entrata'], ['xfer', 'Trasferimento']].map(function (k) { return '<label><input type="radio" name="rtype" value="' + k[0] + '"' + (r.type === k[0] ? ' checked' : '') + '><span>' + k[1] + '</span></label>'; }).join('') + '</div>' +
        '<label>Nome<input name="note" value="' + esc(r.note || '') + '" placeholder="Es. Netflix, affitto" autocomplete="off"></label>' +
        '<label>Importo<input name="amount" inputmode="decimal" value="' + esc(moneyInput(r.c)) + '" autocomplete="off"></label>' +
        (r.type === 'xfer' ? '' : '<label>Categoria' + sel('cat', rc, rc.some(function (c) { return c[0] === r.cat; }) ? r.cat : rc[rc.length - 1][0]) + '</label>') +
        '<label>' + (r.type === 'xfer' ? 'Da' : 'Conto') + sel('acc', accItems(), r.acc) + '</label>' +
        (r.type === 'xfer' ? '<label>A' + sel('to', accItems(), r.to) + '</label>' : '') +
        '<label>Frequenza' + sel('freq', Object.keys(FREQ).map(function (k) { return [k, FREQ[k]]; }), r.freq) + '</label>' +
        '<label>Prossima scadenza<input type="date" name="next" value="' + esc(r.next) + '"></label>' +
        '<p class="hint">Se la data è oggi o passata, le voci fino a oggi vengono registrate subito.</p>' +
        '<div class="btns"><button class="btn pri" type="submit">Salva</button></div>' +
        (s.id ? '<div class="btns"><button class="btn" type="button" data-act="pauserec" data-id="' + s.id + '">' + (r.paused ? 'Riattiva' : 'Sospendi') + '</button><button class="btn danger" type="button" data-act="delrec" data-id="' + s.id + '">Elimina</button></div>' : '') + '</form>';
    } else if (s.kind === 'acc') {
      var a = acc(s.id), bal = balances()[a.id] || 0;
      body = '<h3>' + esc(a.name) + '</h3><form data-form="bal"><label>' + (a.type === 'cash' ? 'Quanti soldi hai adesso?' : 'Saldo attuale') + '<input name="bal" inputmode="decimal" value="' + (isHidden() ? '' : esc(moneyInput(bal))) + '" placeholder="' + (isHidden() ? 'Totali nascosti: scrivi il nuovo saldo' : '') + '" autocomplete="off"></label>' +
        '<p class="hint">' + (a.type === 'cash' ? 'La differenza con il saldo calcolato (' + tot(bal) + ') si registra come spesa “non registrata”.' : 'La differenza con il saldo calcolato (' + tot(bal) + ') si registra come aggiornamento.') + '</p>' +
        '<div class="btns"><button class="btn pri" type="submit">Aggiorna saldo</button><button class="btn" type="button" data-act="editacc" data-id="' + a.id + '">Modifica conto</button></div></form>';
    } else if (s.kind === 'accedit') {
      var ea = s.id ? acc(s.id) : { name: '', type: 'bank', opening: 0, aliases: [] };
      body = '<h3>' + (s.id ? 'Modifica conto' : 'Nuovo conto') + '</h3><form data-form="accedit"><label>Nome<input name="name" value="' + esc(ea.name) + '" autocomplete="off"></label>' +
        '<label>Tipo' + sel('type', Object.keys(TYPES).map(function (k) { return [k, TYPES[k]]; }), ea.type) + '</label>' +
        '<label>Saldo iniziale<input name="opening" inputmode="decimal" value="' + esc(moneyInput(ea.opening)) + '"></label>' +
        '<label>Parole per riconoscerlo (separate da virgola)<input name="aliases" value="' + esc((ea.aliases || []).join(', ')) + '" autocomplete="off"></label>' +
        '<div class="btns"><button class="btn pri" type="submit">Salva</button>' + (s.id ? '<button class="btn danger" type="button" data-act="delacc" data-id="' + s.id + '">Elimina</button>' : '') + '</div></form>';
    } else if (s.kind === 'cat') {
      var c = s.id ? cat(s.id) : { name: '', keywords: [] };
      body = '<h3>' + (s.id ? 'Modifica categoria' : 'Nuova categoria') + '</h3><form data-form="cat"><label>Nome<input name="name" value="' + esc(c.name) + '" autocomplete="off"></label>' +
        '<label>Parole chiave (separate da virgola)<input name="kw" value="' + esc((c.keywords || []).join(', ')) + '" autocomplete="off"></label>' +
        '<div class="btns"><button class="btn pri" type="submit">Salva</button>' + (s.id && !isFallbackCat(s.id) ? '<button class="btn danger" type="button" data-act="delcat" data-id="' + s.id + '">Elimina</button>' : '') + '</div></form>';
    } else if (s.kind === 'onboard') {
      body = '<h3>Saldi iniziali</h3><p class="hint">Anche approssimativi. Puoi cambiarli quando vuoi.</p><form data-form="onboard">' + S.accounts.map(function (a) { return '<label>' + esc(a.name) + '<input name="o_' + a.id + '" inputmode="decimal" value="' + esc(moneyInput(a.opening)) + '" placeholder="0" autocomplete="off"></label>'; }).join('') + '<div class="btns"><button class="btn pri" type="submit">Salva</button><button class="btn" type="button" data-act="closesheet">Dopo</button></div></form>';
    } else if (s.kind === 'review') {
      var rl = reviewList().sort(function (a, b) { return b.d.localeCompare(a.d); });
      body = '<h3>Da rivedere</h3><p class="hint">Voci in cui l’app non era sicura. Toccale per sistemarle, oppure conferma quelle già giuste.</p>' +
        (rl.length ? '<div class="list">' + rl.map(txRow).join('') + '</div>' : '<p class="empty">Niente da rivedere.</p>') +
        '<div class="btns">' + (rl.length ? '<button class="btn pri" data-act="confirmall">Conferma tutte</button>' : '') + '<button class="btn" data-act="closesheet">Chiudi</button></div>';
    } else if (s.kind === 'news') {
      var nl = s.ids.map(function (i) { return S.tx.filter(function (x) { return x.id === i; })[0]; }).filter(Boolean);
      var anyRev = nl.some(function (x) { return x.review; });
      var nr = S.rec.filter(function (r) { return (s.recs || []).indexOf(r.id) > -1; });
      body = '<h3>' + (s.rec ? (nl.length === 1 ? '1 voce ricorrente registrata' : nl.length + ' voci ricorrenti registrate') : (!nl.length && nr.length ? (nr.length === 1 ? 'Nuova ricorrenza' : nr.length + ' nuove ricorrenze') : nl.length === 1 ? '1 nuova voce' : nl.length + ' nuove voci')) + '</h3><p class="hint">Già salvate. Toccane una per correggerla o eliminarla.' + (anyRev ? ' Quelle col punto giallo vanno controllate.' : '') + (nr.length ? ' Controlla anche le ricorrenze.' : '') + '</p>' +
        (nl.length ? '<div class="list">' + nl.map(txRow).join('') + '</div>' : nr.length ? '' : '<p class="empty">Tutte eliminate.</p>') +
        (nr.length ? '<div class="sh">Ricorrenze</div><div class="list">' + nr.map(recRow).join('') + '</div>' : '') +
        '<div class="btns"><button class="btn pri" data-act="closesheet">Ok</button></div>';
    } else if (s.kind === 'ntfy') {
      body = '<h3>Casella voci</h3><p class="hint">Qui arrivano le frasi dettate con il comando Spese. ' + esc(syncText()) + '.</p>' +
        '<div class="copy"><code>' + esc(ntfyUrl()) + '</code><button type="button" class="chip" data-act="copytxt" data-id="url">Copia</button></div>' +
        '<div class="btns"><button class="btn pri" data-act="pullnow">' + (ui.pulling ? 'Controllo…' : 'Controlla ora') + '</button></div>' +
        '<div class="dh">Usa un indirizzo esistente</div><form data-form="topic"><label>Indirizzo o nome<input name="topic" placeholder="https://ntfy.sh/spese-…" autocomplete="off" autocapitalize="off"></label><button class="btn" type="submit">Usa questo</button></form>' +
        '<div class="dh">Nuovo indirizzo</div><p class="hint">Dopo il cambio devi sostituire l’indirizzo nel comando Spese, altrimenti le voci non arrivano.</p>' +
        (s.confirm ? '<div class="btns"><button class="btn danger" data-act="regen">Sì, genera nuovo</button><button class="btn" data-act="ntfysheet">No</button></div>' : '<button class="btn" data-act="regenask">Genera un nuovo indirizzo</button>') +
        '<div class="btns"><button class="btn" data-act="closesheet">Chiudi</button></div>';
    } else if (s.kind === 'reset') {
      body = '<h3>Cancellare tutto?</h3><p class="hint">Conti, movimenti e categorie tornano come all’inizio. Non si può annullare.</p><div class="btns"><button class="btn danger" data-act="reset">Cancella tutto</button><button class="btn" data-act="closesheet">Annulla</button></div>';
    }
    root.innerHTML = '<div class="ov' + (opening ? ' open' : '') + '" data-act="ovclose"><div class="sheetc" role="dialog">' + body + '</div></div>';
  }
  function isFallbackCat(id) { return S.categories.out[S.categories.out.length - 1].id === id || S.categories.in[S.categories.in.length - 1].id === id; }

  function readTxForm(f) {
    var fd = new FormData(f);
    return { type: fd.get('type'), c: parseMoney(fd.get('amount')) || 0, cat: fd.get('cat'), acc: fd.get('acc'), to: fd.get('to'), d: fd.get('d') || today(), note: fd.get('note') || '', freq: fd.get('freq') || '' };
  }

  function doQuick(text) {
    text = String(text || '').trim();
    if (!text) return;
    var r = P.parseEntry(text, ctx());
    var out = register(r, 'app'), t = out.t;
    if (r.cents === 0) { toast('Importo non capito: tocca la voce per correggerla', t.id); }
    else if (out.rec) toast(recText(out.rec), out.rec.id);
    else toast('Registrato: ' + describe(t), t.id);
    render();
  }

  function importText(text) {
    var lines = String(text || '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    var seen = {}, added = 0, rev = 0;
    var have = {}; S.imp.forEach(function (k) { have[k] = 1; });
    lines.forEach(function (line) {
      var n = (seen[line] = (seen[line] || 0) + 1);
      var key = line + '#' + n;
      if (have[key]) return;
      var res = parseLine(line); if (res.t) res.t.src = 'file';
      S.imp.push(key); added++; if (res.r.review) rev++;
    });
    S.ntfy.warn = false;
    save();
    toast(added ? 'Importate ' + added + (added === 1 ? ' voce' : ' voci') + (rev ? ' (' + rev + ' da rivedere)' : '') : 'Nessuna voce nuova');
    render();
  }

  function learnFrom(note, catId) {
    if (!catId || catId === 'altro' || catId === 'altroin') return;
    P.learnWords(note || '', S.accounts).forEach(function (w) { S.learn[w] = catId; });
  }

  function readRecForm(f) {
    var fd = new FormData(f);
    return { type: fd.get('rtype'), c: Math.abs(parseMoney(fd.get('amount')) || 0), cat: fd.get('cat'), acc: fd.get('acc'), to: fd.get('to'), freq: fd.get('freq'), next: fd.get('next') || today(), note: String(fd.get('note') || '').trim() };
  }
  function saveRecForm(f) {
    var v = readRecForm(f);
    if (!v.c) { toast('Inserisci un importo'); return; }
    if (v.type === 'xfer' && v.acc === v.to) { toast('Scegli due conti diversi'); return; }
    var r = S.rec.filter(function (x) { return x.id === ui.sheet.id; })[0];
    if (!r) { r = { id: uid(), paused: false }; S.rec.push(r); }
    // la data di riferimento cambia solo se cambiano scadenza o frequenza
    if (r.next !== v.next || r.freq !== v.freq) { r.start = v.next; r.n = 0; r.next = v.next; }
    r.type = v.type; r.c = v.c; r.cat = v.type === 'xfer' ? null : v.cat; r.acc = v.acc; r.review = false; r.to = v.type === 'xfer' ? v.to : null; r.freq = v.freq; r.note = v.note;
    save(); closeSheet();
    showRecurring(); render();
  }

  // "Nuovo movimento" con "Si ripete": la data scelta è la prima scadenza
  function saveNewRecurring(v) {
    var x = v.type === 'xfer';
    if (x && v.to === v.acc) { toast('Scegli due conti diversi'); return; }
    if (!x && v.cat) learnFrom(v.note, v.cat);
    var out = createRec({ date: v.d, day: null, freq: v.freq, type: v.type, cents: Math.abs(v.c), cat: x ? null : v.cat, acc: v.acc, to: x ? v.to : null, note: v.note, review: false }, nowT());
    closeSheet(); toast(recText(out.rec), out.rec.id); render();
  }

  function saveTxForm(f) {
    var v = readTxForm(f), s = ui.sheet;
    if (!v.c) { toast('Inserisci un importo'); return; }
    if (!s.id && v.freq) { saveNewRecurring(v); return; }
    var t = s.id ? S.tx.filter(function (x) { return x.id === s.id; })[0] : null;
    if (!t) { t = { id: uid(), t: nowT(), src: 'app' }; S.tx.push(t); }
    var changedCat = t.cat !== v.cat;
    t.type = v.type; t.c = Math.abs(v.c); t.d = v.d; t.note = v.note; t.acc = v.acc;
    t.to = v.type === 'xfer' ? (v.to === v.acc ? null : v.to) : null;
    if (v.type === 'xfer' && !t.to) { toast('Scegli due conti diversi'); S.tx = S.tx.filter(function (x) { return x !== t || s.id; }); return; }
    t.cat = v.type === 'xfer' ? null : v.cat;
    t.review = false; t.est = false;
    if (changedCat && t.cat) learnFrom(t.note, t.cat);
    S.rec.forEach(function (r) { if (r.id === t.rid && r.review) { r.type = t.type; r.c = t.c; r.cat = t.cat; r.acc = t.acc; r.to = t.to; r.review = false; } });
    save(); closeSheet(); render();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id');
    if (act === 'ovclose') { if (e.target === el) closeSheet(); return; }
    if (act === 'closesheet') { closeSheet(); return; }
    if (act === 'update') {
      toast('Cerco aggiornamenti…');
      var files = ['index.html', 'app.js', 'parser.js', 'defaults.js', 'sw.js'], go = function () { location.reload(); };
      Promise.all(files.map(function (f) { return fetch(f, { cache: 'reload' }); }))
        .then(function () { return navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }) : 0; })
        .then(function () { return window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : 0; })
        .then(go, function () { toast('Nessuna rete: riprova più tardi'); });
      return;
    }
    if (act === 'hide') { try { if (isHidden()) localStorage.removeItem('spese.hide'); else localStorage.setItem('spese.hide', '1'); } catch (x) {} render(); return; }
    if (act === 'theme') { try { if (id === 'auto') localStorage.removeItem('spese.theme'); else localStorage.setItem('spese.theme', id); } catch (x) {} applyTheme(getTheme()); render(); return; }
    if (act === 'onbnext') { onbSave(); if (ui.onb.step >= ONB_N - 1) { onbClose(); } else { ui.onb.step++; renderOnb(); } return; }
    if (act === 'onbback') { onbSave(); ui.onb.step = Math.max(0, ui.onb.step - 1); renderOnb(); return; }
    if (act === 'onbskip') { onbClose(); return; }
    if (act === 'onbopen') { ui.onb = { step: 0 }; renderOnb(); return; }
    if (act === 'edit') { ui.sheet = { kind: 'tx', id: id }; renderSheet(); return; }
    if (act === 'undo') { S.tx = S.tx.filter(function (t) { return t.id !== id && t.rid !== id; }); S.rec = S.rec.filter(function (r) { return r.id !== id; }); save(); ui.toast = null; render(); return; }
    if (act === 'import') { document.getElementById('file').click(); return; }
    if (act === 'goreview') { ui.sheet = { kind: 'review' }; renderSheet(); return; }
    if (act === 'sub') { ui.sub = id || null; render(); return; }
    if (act === 'mprev') { ui.month = shiftMonth(ui.month, -1); render(); return; }
    if (act === 'mnext') { ui.month = shiftMonth(ui.month, 1); render(); return; }
    if (act === 'acc') { ui.sheet = { kind: 'acc', id: id }; renderSheet(); return; }
    if (act === 'cashcheck') { var c = S.accounts.filter(function (a) { return a.type === 'cash'; })[0]; if (c) { ui.sheet = { kind: 'acc', id: c.id }; renderSheet(); } return; }
    if (act === 'editrec') { ui.sheet = { kind: 'rec', id: id }; renderSheet(); return; }
    if (act === 'delrec') { S.rec = S.rec.filter(function (r) { return r.id !== id; }); save(); closeSheet(); render(); return; }
    if (act === 'pauserec') {
      S.rec.forEach(function (r) {
        if (r.id !== id) return;
        r.paused = !r.paused;
        // alla riattivazione non si recuperano le scadenze saltate
        if (!r.paused) while (r.next < today()) advance(r);
      });
      save(); closeSheet(); showRecurring(); render(); return;
    }
    if (act === 'newacc') { ui.sheet = { kind: 'accedit', id: null }; renderSheet(); return; }
    if (act === 'editacc') { ui.sheet = { kind: 'accedit', id: id }; renderSheet(); return; }
    if (act === 'editcat') { ui.sheet = { kind: 'cat', id: id, k: el.getAttribute('data-k') }; renderSheet(); return; }
    if (act === 'newcat') { ui.sheet = { kind: 'cat', id: null, k: el.getAttribute('data-k') }; renderSheet(); return; }
    if (act === 'onboard') { ui.sheet = { kind: 'onboard' }; renderSheet(); return; }
    if (act === 'resetask') { ui.sheet = { kind: 'reset' }; renderSheet(); return; }
    if (act === 'reset') { var keepN = S.ntfy; S = fresh(); S.ntfy = keepN; save(); ui.sheet = null; ui.sub = null; render(); return; }
    if (act === 'confirmall') { S.tx.forEach(function (t) { t.review = false; }); S.rec.forEach(function (r) { r.review = false; }); save(); ui.sheet = null; render(); return; }
    if (act === 'deltx') { S.tx = S.tx.filter(function (t) { return t.id !== id; }); save(); closeSheet(); render(); return; }
    if (act === 'delacc') {
      if (S.tx.some(function (t) { return t.acc === id || t.to === id; })) { toast('Il conto ha movimenti: non si può eliminare'); return; }
      if (S.rec.some(function (r) { return r.acc === id || r.to === id; })) { toast('Il conto ha voci ricorrenti: non si può eliminare'); return; }
      if (S.accounts.length < 2) { toast('Serve almeno un conto'); return; }
      S.accounts = S.accounts.filter(function (a) { return a.id !== id; });
      ['defaultAccount', 'atmAccount'].forEach(function (k) { if (S.settings[k] === id) S.settings[k] = S.accounts[0].id; });
      save(); closeSheet(); render(); return;
    }
    if (act === 'delcat') {
      var s = ui.sheet, k = s.k || 'out', fb = S.categories[k][S.categories[k].length - 1].id;
      S.tx.forEach(function (t) { if (t.cat === id) t.cat = fb; });
      S.rec.forEach(function (r) { if (r.cat === id) r.cat = fb; });
      S.categories[k] = S.categories[k].filter(function (c) { return c.id !== id; });
      save(); closeSheet(); render(); return;
    }
    if (act === 'copytxt') {
      var txt = id === 'fmt' ? COPY.fmt : id === 'line' ? COPY.line : id === 'url' ? ntfyUrl() : id === 'link' ? homeLink() : promptText();
      try { navigator.clipboard.writeText(txt).then(function () { toast('Copiato'); }, function () { toast('Copia non riuscita'); }); } catch (x) { toast('Copia non riuscita'); }
      return;
    }
    if (act === 'ntfysheet') { ui.sheet = { kind: 'ntfy' }; renderSheet(); return; }
    if (act === 'pullnow') { pull(true); renderSheet(); return; }
    if (act === 'regenask') { ui.sheet = { kind: 'ntfy', confirm: true }; renderSheet(); return; }
    if (act === 'regen') { S.ntfy.topic = newTopic(); S.ntfy.seen = []; S.ntfy.warn = false; save(); initNtfy(); ui.sheet = { kind: 'ntfy' }; toast('Nuovo indirizzo: aggiorna il comando Spese'); render(); return; }
  });

  document.addEventListener('submit', function (e) {
    var f = e.target, name = f.getAttribute('data-form');
    if (!name) return;
    e.preventDefault();
    if (name === 'quick') { var inp = f.querySelector('input'); var v = inp.value; inp.value = ''; doQuick(v); return; }
    if (name === 'tx') { saveTxForm(f); return; }
    if (name === 'rec') { saveRecForm(f); return; }
    var fd = new FormData(f);
    if (name === 'topic') {
      var raw = String(fd.get('topic') || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '');
      var nm = raw.split('/').pop();
      if (!TOPIC_RE.test(nm)) { toast('Indirizzo non valido'); return; }
      S.ntfy.topic = nm; S.ntfy.seen = []; save(); initNtfy(); toast('Indirizzo collegato'); pull(true); renderSheet(); return;
    }
    if (name === 'settings') {
      S.settings.defaultAccount = fd.get('defaultAccount'); S.settings.atmAccount = fd.get('atmAccount'); S.settings.notifTime = fd.get('notifTime') || '21:00';
      save(); toast('Impostazioni salvate'); render(); return;
    }
    if (name === 'bal') {
      var a = acc(ui.sheet.id), target = parseMoney(fd.get('bal'));
      if (target === null) { toast('Importo non valido'); return; }
      var diff = target - (balances()[a.id] || 0);
      if (diff !== 0) {
        if (a.type === 'cash') {
          S.tx.push({ id: uid(), d: today(), t: nowT(), type: diff < 0 ? 'out' : 'in', c: Math.abs(diff), cat: diff < 0 ? 'unrec' : S.categories.in[S.categories.in.length - 1].id, acc: a.id, note: 'Controllo contanti', src: 'app' });
        } else {
          S.tx.push({ id: uid(), d: today(), t: nowT(), type: 'adj', c: diff, acc: a.id, note: 'Aggiornamento saldo', src: 'app' });
        }
      }
      if (a.type === 'cash') S.lastCash = Date.now();
      save(); closeSheet(); toast(diff === 0 ? 'Saldo già corretto' : 'Saldo aggiornato' + (isHidden() ? '' : ' (' + fmt(diff, true) + ')')); render(); return;
    }
    if (name === 'accedit') {
      var nm = String(fd.get('name') || '').trim();
      if (!nm) { toast('Inserisci un nome'); return; }
      var al = String(fd.get('aliases') || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      var ex = ui.sheet.id ? acc(ui.sheet.id) : null;
      if (!ex) { ex = { id: uid() }; S.accounts.push(ex); }
      ex.name = nm; ex.type = fd.get('type'); ex.opening = parseMoney(fd.get('opening')) || 0; ex.aliases = al;
      save(); closeSheet(); render(); return;
    }
    if (name === 'cat') {
      var cn = String(fd.get('name') || '').trim();
      if (!cn) { toast('Inserisci un nome'); return; }
      var kw = String(fd.get('kw') || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      var k = ui.sheet.k || 'out', list = S.categories[k], c;
      if (ui.sheet.id) { c = list.filter(function (x) { return x.id === ui.sheet.id; })[0]; }
      else { c = { id: uid() }; list.splice(list.length - 1, 0, c); }
      c.name = cn; c.keywords = kw;
      save(); closeSheet(); render(); return;
    }
    if (name === 'onboard') {
      S.accounts.forEach(function (a) { var v2 = parseMoney(fd.get('o_' + a.id)); a.opening = v2 || 0; });
      S.onboarded = true; save(); closeSheet(); render(); return;
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('input[name="rtype"]') && ui.sheet && ui.sheet.kind === 'rec') {
      var d = readRecForm(t.closest('form')), old = S.rec.filter(function (x) { return x.id === ui.sheet.id; })[0];
      d.cat = null; d.paused = old && old.paused;
      if (d.type === 'xfer' && (!d.to || d.to === d.acc)) {
        var dest = S.accounts.filter(function (x) { return x.id !== d.acc && (x.type === 'pension' || x.type === 'invest'); })[0] || S.accounts.filter(function (x) { return x.id !== d.acc; })[0];
        d.to = dest ? dest.id : d.acc;
        if (!old) d.acc = S.settings.atmAccount !== d.to ? S.settings.atmAccount : d.acc;
      }
      ui.sheet.draft = d; renderSheet(); return;
    }
    if (t.matches('input[name="type"]') && ui.sheet && ui.sheet.kind === 'tx') {
      var f = t.closest('form'), v = readTxForm(f);
      var base = ui.sheet.id ? S.tx.filter(function (x) { return x.id === ui.sheet.id; })[0] : {};
      var toAcc = v.to;
      if (v.type === 'xfer' && (!toAcc || toAcc === v.acc)) { var o = S.accounts.filter(function (x) { return x.id !== v.acc; })[0]; toAcc = o ? o.id : v.acc; }
      ui.sheet.draft = { type: v.type, c: v.c, cat: null, acc: v.acc, to: toAcc, d: v.d, note: v.note, freq: v.freq, id: base && base.id };
      renderSheet(); return;
    }
    if (t.hasAttribute('data-check')) { S.checks[t.getAttribute('data-check')] = t.checked; save(); }
    if (t.id === 'file' && t.files && t.files[0]) {
      var rd = new FileReader();
      rd.onload = function () { importText(rd.result); t.value = ''; };
      rd.onerror = function () { toast('Impossibile leggere il file'); };
      rd.readAsText(t.files[0]);
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target.getAttribute && e.target.getAttribute('data-input') === 'search') {
      ui.q = e.target.value;
      var pos = e.target.selectionStart;
      render();
      var n = document.querySelector('[data-input="search"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} }
    }
  });

  function newTx() { ui.sheet = { kind: 'tx', id: null, draft: { type: 'out', c: 0, cat: S.categories.out[0].id, acc: S.settings.defaultAccount, to: null, d: today(), note: '' } }; renderSheet(); }

  function boot() {
    load();
    document.querySelectorAll('.tabbar button[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { ui.tab = b.getAttribute('data-tab'); ui.sub = null; render(); window.scrollTo(0, 0); });
    });
    document.getElementById('plus').addEventListener('click', newTx);
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
    applyTheme(getTheme());
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { showRecurring(); pull(false); checkVersion(); } });
    seedNums();
    render();
    showRecurring();
    pull(false);
    checkVersion();
    if (!S.onboarded) { ui.onb = { step: 0 }; renderOnb(); }
    window.__spese = { runRecurring: runRecurring, pull: pull, ingest: ingest, state: function () { return S; }, importText: importText, doQuick: doQuick, balances: balances, errs: errs };
  }
  boot();
})();
