(function () {
  'use strict';
  var KEY = 'spese.v1';
  var D = window.SpeseDefaults, P = window.SpeseParser;
  var S, errs = [];
  var ui = { tab: 'oggi', sub: null, month: null, q: '', sheet: null, toast: null, toastT: null };
  var TYPES = { cash: 'Contanti', bank: 'Conto', invest: 'Investimento', pension: 'Fondo pensione', other: 'Altro' };
  var UNREC = { id: 'unrec', name: 'Non registrate' };

  window.addEventListener('error', function (e) { errs.push(new Date().toISOString() + ' ' + (e.message || e)); });
  window.addEventListener('unhandledrejection', function (e) { errs.push(new Date().toISOString() + ' ' + (e.reason && e.reason.message || e.reason)); });

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return isoDate(new Date()); }
  function nowT() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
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
    return { v: 1, settings: clone(D.settings), accounts: clone(D.accounts), categories: clone(D.categories), tx: [], learn: {}, imp: [], checks: {}, onboarded: false, lastCash: null };
  }
  function load() {
    try { var j = localStorage.getItem(KEY); S = j ? JSON.parse(j) : null; } catch (e) { S = null; errs.push('load: ' + e.message); }
    if (!S) S = fresh();
    S.learn = S.learn || {}; S.imp = S.imp || []; S.checks = S.checks || {};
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
    el.innerHTML = '<div class="toast"><span>' + esc(ui.toast.msg) + '</span>' + (ui.toast.undo ? '<button data-act="undo" data-id="' + ui.toast.undo + '">Annulla</button>' : '') + '</div>';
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
    return '<button class="row" data-act="edit" data-id="' + t.id + '"><div class="rl"><div class="rt">' + esc(title) + (t.review ? ' <span class="dot" title="Da rivedere"></span>' : '') + (t.est ? ' <span class="est">circa</span>' : '') + '</div><div class="rs">' + esc(sub) + '</div></div><div class="ra ' + cls + '">' + amt + '</div></button>';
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
    var h = '<div class="hero"><div class="lab">Spese di oggi</div><div class="big">' + fmt(spToday) + '</div><div class="sub">Mese: ' + fmt(spMonth) + ' · Entrate: ' + fmt(inMonth) + '</div></div>';
    h += '<form data-form="quick" class="quick"><input id="qi" name="q" placeholder="Es. caffè 1,50 contanti" autocomplete="off" autocorrect="off" enterkeyhint="send"><button class="btn pri" type="submit">Aggiungi</button></form>';
    h += '<div class="chips"><button class="chip" data-act="import">Importa voci dettate</button>';
    if (rv) h += '<button class="chip warn" data-act="goreview">Da rivedere (' + rv + ')</button>';
    if (needCash) h += '<button class="chip" data-act="cashcheck">Controllo contanti</button>';
    h += '</div>';
    if (!S.tx.length) h += '<p class="empty">Nessun movimento. Scrivi qui sopra o usa il comando Spese: ogni voce dettata si importa con il pulsante.</p>';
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
    var h = '<div class="mnav"><button class="icon" data-act="mprev" aria-label="Mese precedente">‹</button><div class="mt">' + esc(monthLabel(ui.month)) + '</div><button class="icon" data-act="mnext" aria-label="Mese successivo">›</button></div>';
    h += '<div class="two"><div class="mini"><div class="lab">Spese</div><div class="mv neg">' + fmt(-sp) + '</div></div><div class="mini"><div class="lab">Entrate</div><div class="mv pos">' + fmt(inc) + '</div></div></div>';
    h += '<input class="search" data-input="search" placeholder="Cerca" value="' + esc(ui.q) + '">';
    if (!list.length) return h + '<p class="empty">Nessun movimento in questo mese.</p>';
    var cur = '';
    list.forEach(function (t) {
      if (t.d !== cur) { cur = t.d; h += '<div class="dh">' + esc(dayLabel(cur)) + '</div>'; }
      h += '<div class="list">' + txRow(t) + '</div>';
    });
    return h;
  }

  function viewConti() {
    var b = balances(), total = 0;
    S.accounts.forEach(function (a) { total += b[a.id] || 0; });
    var groups = [['Liquidità', ['cash', 'bank', 'other']], ['Investimenti e fondi', ['invest', 'pension']]];
    var h = '<div class="hero"><div class="lab">Patrimonio totale</div><div class="big">' + fmt(total) + '</div></div>';
    groups.forEach(function (g) {
      var accs = S.accounts.filter(function (a) { return g[1].indexOf(a.type) > -1; });
      if (!accs.length) return;
      h += '<div class="dh">' + g[0] + '</div><div class="list">';
      accs.forEach(function (a) {
        h += '<button class="row" data-act="acc" data-id="' + a.id + '"><div class="rl"><div class="rt">' + esc(a.name) + '</div><div class="rs">' + TYPES[a.type] + '</div></div><div class="ra">' + fmt(b[a.id] || 0) + '</div></button>';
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
    if (ui.sub === 'rivedi') {
      var rl = reviewList().sort(function (a, b) { return b.d.localeCompare(a.d); });
      return back() + '<h2>Da rivedere</h2><p class="hint">Voci in cui l’app non era sicura. Toccale per sistemarle, oppure conferma quelle già giuste.</p>' + (rl.length ? '<div class="list">' + rl.map(txRow).join('') + '</div><div class="chips"><button class="chip" data-act="confirmall">Conferma tutte</button></div>' : '<p class="empty">Niente da rivedere.</p>');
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
        '<div class="dh">Dati</div><div class="chips"><button class="chip" data-act="onboard">Imposta saldi iniziali</button><button class="chip danger" data-act="resetask">Cancella tutti i dati</button></div>';
    }
    if (ui.sub === 'guida') return viewGuida();
    if (ui.sub === 'log') {
      return back() + '<h2>Registro errori</h2><pre class="log">' + esc(errs.length ? errs.join('\n') : 'Nessun errore.') + '</pre><p class="hint">Dati: ' + S.tx.length + ' movimenti · ' + S.accounts.length + ' conti · voci importate: ' + S.imp.length + '</p>';
    }
    var rv = reviewList().length;
    return '<h2>Altro</h2><div class="list">' +
      '<button class="row" data-act="sub" data-id="rivedi"><div class="rl"><div class="rt">Da rivedere</div></div><div class="ra">' + rv + '</div></button>' +
      '<button class="row" data-act="sub" data-id="cat"><div class="rl"><div class="rt">Categorie</div></div><div class="ra">›</div></button>' +
      '<button class="row" data-act="sub" data-id="set"><div class="rl"><div class="rt">Impostazioni</div></div><div class="ra">›</div></button>' +
      '<button class="row" data-act="sub" data-id="guida"><div class="rl"><div class="rt">Guida alla configurazione</div></div><div class="ra">›</div></button>' +
      '<button class="row" data-act="sub" data-id="log"><div class="rl"><div class="rt">Registro errori</div></div><div class="ra">›</div></button></div>';
  }
  function back() { return '<button class="backb" data-act="sub" data-id="">‹ Indietro</button>'; }

  var COPY = {
    fmt: 'yyyy-MM-dd HH:mm',
    line: '[Data formattata]|[Testo dettato]'
  };
  function viewGuida() {
    var time = S.settings.notifTime || '21:00';
    var steps = [
      ['home', 'Aggiungi l’app alla Home', 'In Safari apri questa pagina, tocca Condividi e poi “Aggiungi alla schermata Home”. Aprila sempre da quell’icona.'],
      ['cmd', 'Aggiorna il comando Spese', 'In Comandi apri “Spese”. Dopo “Detta testo” aggiungi “Formatta data” (data corrente, formato personalizzato) con il formato qui sotto. Poi “Testo” con la riga qui sotto. Infine “Aggiungi al file” con quel testo, file spese.txt, “Crea nuova riga” acceso. Elimina l’azione “Ottieni percorso file” se c’è ancora.'],
      ['imp', 'Importa le voci nell’app', 'Dopo aver dettato, apri l’app e tocca “Importa voci dettate”. Scegli il file spese.txt in iCloud Drive, cartella Comandi. Le voci già importate non si duplicano.'],
      ['notif', 'Riepilogo serale alle ' + time, 'In Comandi apri Automazione, tocca +, scegli “Ora del giorno” e imposta ' + time + ' ogni giorno, “Esegui subito”. Aggiungi l’azione “Mostra notifica” con il testo: Hai registrato tutto oggi? Manca qualcosa?'],
      ['quick', 'Accessi rapidi', 'Tasto Azione → Comandi → Spese. Per Siri: “Ehi Siri, esegui Spese”. Nella schermata di blocco puoi aggiungere il comando come pulsante.']
    ];
    var h = back() + '<h2>Guida alla configurazione</h2>';
    steps.forEach(function (s, i) {
      h += '<label class="step"><input type="checkbox" data-check="' + s[0] + '"' + (S.checks[s[0]] ? ' checked' : '') + '><div><div class="rt">' + (i + 1) + '. ' + esc(s[1]) + '</div><div class="rs wrap">' + esc(s[2]) + '</div>';
      if (s[0] === 'cmd') h += '<div class="copy"><code>' + esc(COPY.fmt) + '</code><button type="button" class="chip" data-act="copy" data-id="fmt">Copia formato</button></div><div class="copy"><code>' + esc(COPY.line) + '</code></div>';
      h += '</div></label>';
    });
    return h;
  }

  function render() {
    var v = document.getElementById('view');
    var html = ui.tab === 'oggi' ? viewOggi() : ui.tab === 'mov' ? viewMov() : ui.tab === 'conti' ? viewConti() : viewAltro();
    var scroll = window.scrollY;
    v.innerHTML = html;
    document.querySelectorAll('.tabbar button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === ui.tab); });
    var rv = reviewList().length, bd = document.getElementById('badge');
    if (bd) bd.textContent = rv ? String(rv) : '';
    renderSheet(); renderToast();
    window.scrollTo(0, scroll);
  }

  function closeSheet() { ui.sheet = null; renderSheet(); }

  function renderSheet() {
    var root = document.getElementById('sheet'), s = ui.sheet;
    if (!s) { root.innerHTML = ''; return; }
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
        '<label>Nota<input name="note" value="' + esc(t.note || '') + '" autocomplete="off"></label>' +
        '<div class="btns"><button class="btn pri" type="submit">Salva</button>' + (s.id ? '<button class="btn danger" type="button" data-act="deltx" data-id="' + s.id + '">Elimina</button>' : '') + '</div></form>';
    } else if (s.kind === 'acc') {
      var a = acc(s.id), bal = balances()[a.id] || 0;
      body = '<h3>' + esc(a.name) + '</h3><form data-form="bal"><label>' + (a.type === 'cash' ? 'Quanti soldi hai adesso?' : 'Saldo attuale') + '<input name="bal" inputmode="decimal" value="' + esc(moneyInput(bal)) + '" autocomplete="off"></label>' +
        '<p class="hint">' + (a.type === 'cash' ? 'La differenza con il saldo calcolato (' + fmt(bal) + ') si registra come spesa “non registrata”.' : 'La differenza con il saldo calcolato (' + fmt(bal) + ') si registra come aggiornamento.') + '</p>' +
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
    } else if (s.kind === 'reset') {
      body = '<h3>Cancellare tutto?</h3><p class="hint">Conti, movimenti e categorie tornano come all’inizio. Non si può annullare.</p><div class="btns"><button class="btn danger" data-act="reset">Cancella tutto</button><button class="btn" data-act="closesheet">Annulla</button></div>';
    }
    root.innerHTML = '<div class="ov" data-act="ovclose"><div class="sheetc" role="dialog">' + body + '</div></div>';
  }
  function isFallbackCat(id) { return S.categories.out[S.categories.out.length - 1].id === id || S.categories.in[S.categories.in.length - 1].id === id; }

  function readTxForm(f) {
    var fd = new FormData(f);
    return { type: fd.get('type'), c: parseMoney(fd.get('amount')) || 0, cat: fd.get('cat'), acc: fd.get('acc'), to: fd.get('to'), d: fd.get('d') || today(), note: fd.get('note') || '' };
  }

  function doQuick(text) {
    text = String(text || '').trim();
    if (!text) return;
    var r = P.parseEntry(text, ctx());
    var t = addTx(r, 'app');
    if (r.cents === 0) { toast('Importo non capito: tocca la voce per correggerla', t.id); }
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
      var d = today(), tm = nowT(), body = line;
      var m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?\s*\|\s*(.*)$/.exec(line);
      if (m) { d = m[1]; tm = m[2] || '12:00'; body = m[3]; }
      var r = P.parseEntry(body, ctx(d));
      addTx(r, 'file', tm);
      S.imp.push(key); added++; if (r.review) rev++;
    });
    save();
    toast(added ? 'Importate ' + added + (added === 1 ? ' voce' : ' voci') + (rev ? ' (' + rev + ' da rivedere)' : '') : 'Nessuna voce nuova');
    render();
  }

  function learnFrom(note, catId) {
    if (!catId || catId === 'altro' || catId === 'altroin') return;
    P.learnWords(note || '', S.accounts).forEach(function (w) { S.learn[w] = catId; });
  }

  function saveTxForm(f) {
    var v = readTxForm(f), s = ui.sheet;
    if (!v.c) { toast('Inserisci un importo'); return; }
    var t = s.id ? S.tx.filter(function (x) { return x.id === s.id; })[0] : null;
    if (!t) { t = { id: uid(), t: nowT(), src: 'app' }; S.tx.push(t); }
    var changedCat = t.cat !== v.cat;
    t.type = v.type; t.c = Math.abs(v.c); t.d = v.d; t.note = v.note; t.acc = v.acc;
    t.to = v.type === 'xfer' ? (v.to === v.acc ? null : v.to) : null;
    if (v.type === 'xfer' && !t.to) { toast('Scegli due conti diversi'); S.tx = S.tx.filter(function (x) { return x !== t || s.id; }); return; }
    t.cat = v.type === 'xfer' ? null : v.cat;
    t.review = false; t.est = false;
    if (changedCat && t.cat) learnFrom(t.note, t.cat);
    save(); closeSheet(); render();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id');
    if (act === 'ovclose') { if (e.target === el) closeSheet(); return; }
    if (act === 'closesheet') { closeSheet(); return; }
    if (act === 'edit') { ui.sheet = { kind: 'tx', id: id }; renderSheet(); return; }
    if (act === 'undo') { S.tx = S.tx.filter(function (t) { return t.id !== id; }); save(); ui.toast = null; render(); return; }
    if (act === 'import') { document.getElementById('file').click(); return; }
    if (act === 'goreview') { ui.tab = 'altro'; ui.sub = 'rivedi'; render(); return; }
    if (act === 'sub') { ui.sub = id || null; render(); return; }
    if (act === 'mprev') { ui.month = shiftMonth(ui.month, -1); render(); return; }
    if (act === 'mnext') { ui.month = shiftMonth(ui.month, 1); render(); return; }
    if (act === 'acc') { ui.sheet = { kind: 'acc', id: id }; renderSheet(); return; }
    if (act === 'cashcheck') { var c = S.accounts.filter(function (a) { return a.type === 'cash'; })[0]; if (c) { ui.sheet = { kind: 'acc', id: c.id }; renderSheet(); } return; }
    if (act === 'newacc') { ui.sheet = { kind: 'accedit', id: null }; renderSheet(); return; }
    if (act === 'editacc') { ui.sheet = { kind: 'accedit', id: id }; renderSheet(); return; }
    if (act === 'editcat') { ui.sheet = { kind: 'cat', id: id, k: el.getAttribute('data-k') }; renderSheet(); return; }
    if (act === 'newcat') { ui.sheet = { kind: 'cat', id: null, k: el.getAttribute('data-k') }; renderSheet(); return; }
    if (act === 'onboard') { ui.sheet = { kind: 'onboard' }; renderSheet(); return; }
    if (act === 'resetask') { ui.sheet = { kind: 'reset' }; renderSheet(); return; }
    if (act === 'reset') { S = fresh(); save(); ui.sheet = null; ui.sub = null; render(); return; }
    if (act === 'confirmall') { S.tx.forEach(function (t) { t.review = false; }); save(); render(); return; }
    if (act === 'deltx') { S.tx = S.tx.filter(function (t) { return t.id !== id; }); save(); closeSheet(); render(); return; }
    if (act === 'delacc') {
      if (S.tx.some(function (t) { return t.acc === id || t.to === id; })) { toast('Il conto ha movimenti: non si può eliminare'); return; }
      if (S.accounts.length < 2) { toast('Serve almeno un conto'); return; }
      S.accounts = S.accounts.filter(function (a) { return a.id !== id; });
      ['defaultAccount', 'atmAccount'].forEach(function (k) { if (S.settings[k] === id) S.settings[k] = S.accounts[0].id; });
      save(); closeSheet(); render(); return;
    }
    if (act === 'delcat') {
      var s = ui.sheet, k = s.k || 'out', fb = S.categories[k][S.categories[k].length - 1].id;
      S.tx.forEach(function (t) { if (t.cat === id) t.cat = fb; });
      S.categories[k] = S.categories[k].filter(function (c) { return c.id !== id; });
      save(); closeSheet(); render(); return;
    }
    if (act === 'copy') { var txt = id === 'fmt' ? COPY.fmt : COPY.line; try { navigator.clipboard.writeText(txt); toast('Copiato'); } catch (x) { toast('Copia non riuscita'); } return; }
  });

  document.addEventListener('submit', function (e) {
    var f = e.target, name = f.getAttribute('data-form');
    if (!name) return;
    e.preventDefault();
    if (name === 'quick') { var inp = f.querySelector('input'); var v = inp.value; inp.value = ''; doQuick(v); return; }
    if (name === 'tx') { saveTxForm(f); return; }
    var fd = new FormData(f);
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
      save(); closeSheet(); toast(diff === 0 ? 'Saldo già corretto' : 'Saldo aggiornato (' + fmt(diff, true) + ')'); render(); return;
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
    if (t.matches('input[name="type"]') && ui.sheet && ui.sheet.kind === 'tx') {
      var f = t.closest('form'), v = readTxForm(f);
      var base = ui.sheet.id ? S.tx.filter(function (x) { return x.id === ui.sheet.id; })[0] : {};
      var toAcc = v.to;
      if (v.type === 'xfer' && (!toAcc || toAcc === v.acc)) { var o = S.accounts.filter(function (x) { return x.id !== v.acc; })[0]; toAcc = o ? o.id : v.acc; }
      ui.sheet.draft = { type: v.type, c: v.c, cat: null, acc: v.acc, to: toAcc, d: v.d, note: v.note, id: base && base.id };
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
    render();
    if (!S.onboarded && !S.tx.length) { ui.sheet = { kind: 'onboard' }; renderSheet(); }
    window.__spese = { state: function () { return S; }, importText: importText, doQuick: doQuick, balances: balances, errs: errs };
  }
  boot();
})();
