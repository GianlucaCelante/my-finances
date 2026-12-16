(function (root) {
  'use strict';

  var UNITS = { zero: 0, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14, quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19 };
  var TENS = { venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90 };
  var SMALL = { uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9 };

  function strip(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function upTo99(w) {
    if (w === '') return 0;
    if (UNITS.hasOwnProperty(w)) return UNITS[w];
    if (w === 'uno') return 1;
    var keys = Object.keys(TENS);
    for (var i = 0; i < keys.length; i++) {
      var t = keys[i];
      var stem = t.slice(0, -1);
      if (w === t) return TENS[t];
      if (w.indexOf(stem) === 0) {
        var rest = w.slice(stem.length);
        if (SMALL.hasOwnProperty(rest) && (rest === 'uno' || rest === 'otto')) return TENS[t] + SMALL[rest];
        if (w.indexOf(t) === 0) {
          var r2 = w.slice(t.length);
          if (SMALL.hasOwnProperty(r2) && r2 !== 'uno' && r2 !== 'otto') return TENS[t] + SMALL[r2];
        }
      }
    }
    return null;
  }

  function wordToNumber(w) {
    if (!/^[a-z]+$/.test(w)) return null;
    if (w === 'un' || w === 'una' || w === 'uno') return null;
    var n = 0, s = w, m;
    m = s.match(/^(mille|([a-z]+?)mila)/);
    if (m) {
      var th = m[1] === 'mille' ? 1 : upTo99(m[2]);
      if (th === null || th === 0) return null;
      n += th * 1000;
      s = s.slice(m[0].length);
    }
    m = s.match(/^((due|tre|quattro|cinque|sei|sette|otto|nove)?cent)(o?)/);
    if (m) {
      var hu = m[2] ? SMALL[m[2]] : 1;
      n += hu * 100;
      s = s.slice(m[0].length);
    }
    if (s !== '') {
      var r = upTo99(s);
      if (r === null) return null;
      n += r;
    } else if (n === 0) {
      return null;
    }
    return n;
  }

  function wordsToDigits(text) {
    return text.replace(/[a-z]+/g, function (w) {
      var n = wordToNumber(w);
      return n === null ? w : String(n);
    });
  }

  function normalize(text) {
    var s = strip(text);
    s = s.replace(/€/g, ' euro ');
    s = s.replace(/[‘’']/g, ' ');
    s = wordsToDigits(s);
    s = s.replace(/(\d{1,3})\.(\d{3})(?!\d)/g, '$1$2');
    s = s.replace(/(^|\s)(\d{1,4}000)\s+e\s+(\d{1,3})(?!\d)/g, function (m, a, b, c) { return a + (parseInt(b, 10) + parseInt(c, 10)); });
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function hasKw(norm, kws) {
    for (var i = 0; i < kws.length; i++) {
      var k = strip(kws[i]).trim();
      if (!k) continue;
      var re = new RegExp('(^|[^a-z0-9])' + escRe(k));
      if (re.test(norm)) return k;
    }
    return null;
  }

  function findAmount(norm) {
    var cents = null, re, m;
    var numRe = '(\\d+(?:[.,]\\d{1,2})?)';
    re = new RegExp(numRe + '\\s*euro(?:\\s+e\\s+(\\d{1,2})(?!\\d)(?!\\s*euro))?', 'g');
    var best = null;
    while ((m = re.exec(norm)) !== null) { best = m; }
    if (best) {
      var v = parseFloat(best[1].replace(',', '.'));
      if (best[2] && /^\d+$/.test(best[1])) v += parseInt(best[2], 10) / (best[2].length === 1 ? 10 : 100);
      return { cents: Math.round(v * 100), idx: best.index, len: best[0].length };
    }
    re = new RegExp('euro\\s*' + numRe, 'g');
    m = re.exec(norm);
    if (m) return { cents: Math.round(parseFloat(m[1].replace(',', '.')) * 100), idx: m.index, len: m[0].length };
    re = /(\d+)\s+e\s+(\d{1,2})(?!\d)/g;
    m = re.exec(norm);
    if (m && parseInt(m[2], 10) < 100) {
      var d = m[2].length === 1 ? parseInt(m[2], 10) * 10 : parseInt(m[2], 10);
      return { cents: parseInt(m[1], 10) * 100 + d, idx: m.index, len: m[0].length };
    }
    re = new RegExp(numRe, 'g');
    var last = null;
    while ((m = re.exec(norm)) !== null) { last = m; }
    if (last) return { cents: Math.round(parseFloat(last[1].replace(',', '.')) * 100), idx: last.index, len: last[0].length };
    return null;
  }

  function addDays(iso, n) {
    var p = iso.split('-');
    var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10) + n);
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + mm + '-' + dd;
  }

  // n-esima scadenza a partire dalla data iniziale (mai dalla precedente: il 31 non deve diventare 28)
  function occurrence(start, freq, n) {
    if (freq === 'week') return addDays(start, 7 * n);
    var p = start.split('-').map(Number);
    var months = p[1] - 1 + (freq === 'year' ? 12 * n : n);
    var y = p[0] + Math.floor(months / 12), mo = months % 12;
    var day = Math.min(p[2], new Date(y, mo + 1, 0).getDate());
    return y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  }

  // "ogni mese", "il 5 di ogni mese", "tutte le settimane": ricorrenza. La parte riconosciuta va tolta prima di cercare l'importo
  function findRecurrence(norm) {
    var out = { freq: null, day: null, rest: norm, unsupported: false }, m;
    var num = '(\\d{1,2}|primo)';
    function cut(found) { out.rest = out.rest.replace(found, ' ').replace(/\s+/g, ' ').trim(); }
    function toDay(v) { var d = v === 'primo' ? 1 : parseInt(v, 10); return d >= 1 && d <= 31 ? d : null; }
    m = /(^| )(ogni \d+ (mesi|settimane|anni|giorni))(?![a-z])/.exec(norm);
    if (m) { out.unsupported = true; cut(m[2]); return out; }
    m = new RegExp('(^| )((?:(?:il|l|ogni|tutti i) )?(?:giorno )?' + num + ' (?:di|del) ogni mese)(?![a-z])').exec(norm) ||
      new RegExp('(^| )(ogni (?:giorno )?' + num + ' (?:di|del) mese)(?![a-z])').exec(norm);
    if (m) { out.freq = 'month'; out.day = toDay(m[3]); cut(m[2]); return out; }
    m = /(^| )(ogni giorno|tutti i giorni|al giorno)(?![a-z])/.exec(norm);
    if (m) { out.unsupported = true; cut(m[2]); return out; }
    m = /(^| )((?:ogni|tutti i|tutte le|tutti gli) (mese|mesi|settimana|settimane|anno|anni)|al mese|alla settimana|all anno|ricorrente)(?![a-z])/.exec(norm);
    if (!m) return out;
    out.freq = /settiman/.test(m[2]) ? 'week' : /ann[oi]/.test(m[2]) ? 'year' : 'month';
    cut(m[2]);
    if (out.freq === 'month') {
      var d = new RegExp('(^| )((?:il giorno|il|l) ' + num + ')(?![a-z0-9]|[.,]\\d| euro)').exec(out.rest);
      if (d) { out.day = toDay(d[3]); cut(d[2]); }
    }
    return out;
  }

  var MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

  // "il 5 dicembre", "il 5/12": è una data, va tolta prima di cercare l'importo
  function findDate(norm) {
    var num = '(\\d{1,2}|primo)', names = '(' + MONTHS.join('|') + ')', m;
    m = new RegExp('(^| )((?:il|l|del|dal|in data) ' + num + ' (?:di )?' + names + '(?: (20\\d\\d))?)(?![a-z0-9])').exec(norm);
    if (!m) {
      // senza articolo è una data solo se resta un altro numero per l'importo
      m = new RegExp('(^| )(' + num + ' (?:di )?' + names + '(?: (20\\d\\d))?)(?![a-z0-9])').exec(norm);
      if (m && !/\d/.test(norm.replace(m[2], ' '))) m = null;
    }
    var month;
    if (m) month = MONTHS.indexOf(m[4]) + 1;
    else {
      m = /(^| )((?:il|l|del|dal|in data) (\d{1,2})\/(\d{1,2})(?:\/(20\d\d))?)(?![\d/])/.exec(norm);
      if (m) month = parseInt(m[4], 10);
    }
    if (!m) return null;
    return { day: m[3] === 'primo' ? 1 : parseInt(m[3], 10), month: month, year: m[5] ? parseInt(m[5], 10) : null, rest: norm.replace(m[2], ' ').replace(/\s+/g, ' ').trim() };
  }

  // "spesa 25 il 5": il giorno di questo mese (o del precedente, se non è ancora arrivato)
  function findDay(norm, today) {
    var m = /(^| )((?:il|il giorno) (\d{1,2}))(?![a-z0-9]|[.,\/]\d| euro| e \d)/.exec(norm);
    if (!m) return null;
    var day = parseInt(m[3], 10), rest = norm.replace(m[2], ' ').replace(/\s+/g, ' ').trim();
    if (day < 1 || day > 31 || !/\d/.test(rest)) return null;
    var p = today.split('-').map(Number), mo = p[1] - (day > p[2] ? 1 : 0);
    while (new Date(p[0], mo, 0).getDate() < day) mo--;
    var d = new Date(p[0], mo - 1, day);
    return { date: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0'), rest: rest };
  }

  // data detta con il mese: nel passato per una spesa, nel futuro per una ricorrenza
  function resolveDate(dt, today, recurring) {
    var y = dt.year || parseInt(today, 10);
    function iso(yy) { return yy + '-' + String(dt.month).padStart(2, '0') + '-' + String(dt.day).padStart(2, '0'); }
    if (dt.month < 1 || dt.month > 12 || dt.day < 1 || dt.day > new Date(y, dt.month, 0).getDate()) return null;
    var out = { date: iso(y), doubt: false };
    if (!dt.year && recurring && out.date < today) out.date = occurrence(out.date, 'year', 1);
    if (!dt.year && !recurring && out.date > today) { out.date = (y - 1) + out.date.slice(4).replace('-02-29', '-02-28'); out.doubt = true; }
    return out;
  }

  var OUT_STOP = ['ogni', 'tutti', 'tutte', 'mese', 'mesi', 'settimana', 'settimane', 'anno', 'anni', 'ricorrente', 'euro', 'eur', 'spesa', 'spese', 'speso', 'pagato', 'pagati', 'ho', 'per', 'con', 'di', 'da', 'il', 'la', 'lo', 'le', 'un', 'una', 'uno', 'in', 'a', 'e', 'del', 'della', 'circa', 'oggi', 'ieri', 'contanti', 'carta', 'cash'];

  function findAccounts(norm, accounts, settings) {
    var found = [];
    function add(acc, pos, card) {
      for (var i = 0; i < found.length; i++) if (found[i].acc.id === acc.id) return;
      found.push({ acc: acc, pos: pos, card: !!card });
    }
    var pairs = [];
    accounts.forEach(function (a) {
      (a.aliases || []).concat([a.name]).forEach(function (al) {
        var k = strip(al).trim();
        if (k) pairs.push({ a: a, k: k });
      });
    });
    pairs.sort(function (x, y) { return y.k.length - x.k.length; });
    var work = norm;
    pairs.forEach(function (p) {
      var re = new RegExp('(^|[^a-z0-9])' + escRe(p.k) + '(?![a-z0-9])', 'g'), m;
      while ((m = re.exec(work)) !== null) {
        var start = m.index + m[1].length;
        // "pagato il conto" è lo scontrino, non il conto in banca
        if (p.k === 'conto' && /(^|\s)(il|un) $/.test(work.slice(0, start)) && !/(^|\s)con il $/.test(work.slice(0, start))) continue;
        add(p.a, start);
        work = work.slice(0, start) + new Array(p.k.length + 1).join('#') + work.slice(start + p.k.length);
        break;
      }
    });
    var cardWord = /(^|[^a-z0-9])(carta|bancomat|pos|apple pay|(?:col|con il|con) telefono)(?![a-z0-9])/.exec(norm);
    if (cardWord) {
      var def = accounts.filter(function (a) { return a.id === settings.defaultAccount; })[0];
      if (def) add(def, cardWord.index + cardWord[1].length, true);
    }
    found.sort(function (a, b) { return a.pos - b.pos; });
    return found;
  }

  function parseEntry(text, ctx) {
    var settings = ctx.settings, accounts = ctx.accounts, cats = ctx.categories, learn = ctx.learn || {};
    var today = ctx.today;
    var raw = String(text || '').trim();
    var norm = normalize(raw);
    var dt = findDate(norm);
    if (dt) norm = dt.rest;
    var rec = findRecurrence(norm);
    norm = rec.rest;
    var res = { freq: rec.freq, day: rec.day, type: 'out', cents: 0, cat: null, acc: null, to: null, date: today, est: false, review: false, note: raw };

    if (/(^|[^a-z0-9])altro ?ieri/.test(norm) || /(^|[^a-z0-9])l altro ieri/.test(norm)) res.date = addDays(today, -2);
    else if (/(^|[^a-z0-9])ieri/.test(norm)) res.date = addDays(today, -1);
    if (/(^|[^a-z0-9])(circa|piu o meno|stimat|all incirca)/.test(norm)) res.est = true;

    if (dt) {
      var when = resolveDate(dt, today, !!rec.freq);
      if (when) res.date = when.date;
      if (!when || when.doubt) res.review = true;
    } else if (!rec.freq) {
      var dd = findDay(norm, today);
      if (dd) { res.date = dd.date; norm = dd.rest; }
    }

    var amt = findAmount(norm);
    if (amt) res.cents = amt.cents; else res.review = true;
    if (rec.unsupported) res.review = true;

    var accs = findAccounts(norm, accounts, settings);
    var def = accounts.filter(function (a) { return a.id === settings.defaultAccount; })[0] || accounts[0];
    var atm = accounts.filter(function (a) { return a.id === settings.atmAccount; })[0] || def;
    var cash = accounts.filter(function (a) { return a.type === 'cash'; })[0];

    var isWithdraw = /(^|[^a-z0-9])(prelev|preliev|ritir)/.test(norm);
    var isPhoneTopUp = /ricaric[a-z]* (del |il )?(telefon|cellulare|vodafone|iliad|tim(?![a-z])|wind|fastweb|kena)/.test(norm);
    var isMove = !isPhoneTopUp && /(^|[^a-z0-9])(versa|ricaric|trasfer|giroconto|gira|sposta|bonifico a)/.test(norm);
    var isIn = /(^|[^a-z0-9])(stipendio|entrat[aei]|entrato \d|incasso|incassat|ricevut|rimbors|regalo ricevuto|accredit|paga (?!(il|lo|la|le|gli|i|l) )|guadagn|vendit)/.test(norm + ' ');

    // una ricorrenza verso investimenti o fondo pensione è uno spostamento, anche senza "verso" o "sposta"
    if (res.freq && !isIn && accs.some(function (x) { return (x.acc.type === 'invest' || x.acc.type === 'pension') && (accs.length > 1 || /(^|\s)(a|al|allo|su|sul|sulla|sui|nel|nella|nei|negli|in|agli|verso) $/.test(norm.slice(0, x.pos))); })) isMove = true;

    var named = accs.filter(function (x) { return !x.card; });
    var main = named[0] || accs[0];

    if (isWithdraw && cash) {
      res.type = 'xfer';
      var src = named.filter(function (x) { return x.acc.id !== cash.id; })[0];
      res.acc = (src ? src.acc : atm).id;
      res.to = cash.id;
    } else if (isMove && accs.length >= 1) {
      res.type = 'xfer';
      var m = /(?:^|\s)da (.+?) (?:a|su|sul|sulla|in|verso) /.exec(norm);
      if (accs.length >= 2) {
        res.acc = accs[0].acc.id;
        res.to = accs[1].acc.id;
        if (/(^|\s)(su|sul|sulla|in|verso|a) /.test(norm) && !m) {
          var pivot = /(^|\s)(su|sul|sulla|in|verso|a) /.exec(norm);
          var before = accs.filter(function (x) { return x.pos < pivot.index; });
          var after = accs.filter(function (x) { return x.pos >= pivot.index; });
          if (before.length && after.length) { res.acc = before[0].acc.id; res.to = after[0].acc.id; }
        }
        var from = accs.filter(function (x) { return /(^|\s)(da|dal|dalla|dall)\s$/.test(norm.slice(0, x.pos)); })[0];
        if (from) {
          res.acc = from.acc.id;
          res.to = accs.filter(function (x) { return x !== from; })[0].acc.id;
        }
      } else {
        res.to = accs[0].acc.id;
        res.acc = (accs[0].acc.id === def.id || (res.freq && (accs[0].acc.type === 'invest' || accs[0].acc.type === 'pension')) ? atm : def).id;
        if (res.acc === res.to) {
          var other = accounts.filter(function (a) { return a.id !== res.to && a.type === 'bank'; })[0];
          if (other) res.acc = other.id;
        }
      }
    } else if (isIn) {
      res.type = 'in';
      res.acc = (main ? main.acc : def).id;
    } else {
      res.type = 'out';
      res.acc = (main ? main.acc : def).id;
    }

    // una "spesa" ripetuta che uscirebbe da un fondo è quasi certamente un fraintendimento: resta una voce singola da rivedere
    var src = accounts.filter(function (a) { return a.id === res.acc; })[0];
    if (res.freq && res.type === 'out' && src && (src.type === 'invest' || src.type === 'pension')) { res.freq = null; res.review = true; }

    var list = res.type === 'in' ? cats.in : cats.out;
    var other = list[list.length - 1];
    var found = null;
    if (res.type !== 'xfer') {
      var words = norm.split(' ');
      for (var i = 0; i < words.length && !found; i++) {
        if (learn[words[i]]) {
          var lc = list.filter(function (c) { return c.id === learn[words[i]]; })[0];
          if (lc) found = lc;
        }
      }
      if (!found) {
        for (var j = 0; j < list.length && !found; j++) {
          if (list[j].keywords && hasKw(norm, list[j].keywords)) found = list[j];
        }
      }
      if (!found) { found = other; res.review = true; }
      res.cat = found.id;
    }
    return res;
  }

  function learnWords(text, accounts) {
    var norm = normalize(text);
    var skip = {};
    OUT_STOP.forEach(function (w) { skip[w] = 1; });
    accounts.forEach(function (a) {
      (a.aliases || []).concat([a.name]).forEach(function (al) { strip(al).split(' ').forEach(function (w) { skip[w] = 1; }); });
    });
    return norm.split(' ').filter(function (w) {
      return w.length >= 4 && /^[a-z]+$/.test(w) && !skip[w];
    });
  }

  var api = { parseEntry: parseEntry, normalize: normalize, learnWords: learnWords, addDays: addDays, occurrence: occurrence, strip: strip };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpeseParser = api;
})(typeof window !== 'undefined' ? window : globalThis);
