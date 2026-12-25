/* Terminliste, Formulare, Warteliste und Kundenstimmen der Website erstehilfe-worbis.de.
   Lesbarer Quelltext (16.12.): ersetzt die frühere Minifizierung; gleiche Linie wie die Duderstädter booking.js.
   Datenquelle: GET {API}/api/kurse?org=…&ab_datum=heute (bww + personal-paramedic, zusammengeführt).
   Hausregeln: Platzzahlen nie anzeigen; abgesagte Termine bleiben sichtbar („Fällt aus“); Farbe nie allein. */
(function () {
  'use strict';

  var CFG = window.EHD_CONFIG || {};
  var API = CFG.api || 'https://software-wippermann.de';
  var ORG_LEAD = CFG.orgLead || 'personal-paramedic';
  var ORG_FEEDS = CFG.orgFeeds || ['bww', 'personal-paramedic'];
  var QUELLE = CFG.quelle || 'erstehilfe-duderstadt';
  var KENNUNG = (/[?&]quelle=(ads-[wdpb])(?:&|$)/.exec(location.search) || [])[1] || '';
  var TEL = CFG.tel || '+49 5527 748 7518';
  var TEL_HREF = CFG.telHref || '+4955277487518';
  var MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];

  /* ---------- Helfer ---------- */
  function mitQuelle(url) {
    if (!url) return url;
    var r = /[?&]quelle=/.test(url) ? url : url + (url.indexOf('?') === -1 ? '?' : '&') + 'quelle=' + encodeURIComponent(QUELLE);
    return KENNUNG && !/[?&]kennung=/.test(r) ? r + '&kennung=' + encodeURIComponent(KENNUNG) : r;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function sichereUrl(u, rueckfall) { return u && /^https?:\/\//i.test(String(u).trim()) ? u : rueckfall; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmtDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
    return m ? parseInt(m[3], 10) + '. ' + MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1] : esc(d);
  }
  function fmtRange(k) {
    var a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k.datum || ''), b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k.datum_ende || '');
    if (!a) return esc(k.datum);
    if (!b || k.datum_ende === k.datum) return fmtDate(k.datum);
    var d1 = +a[3], m1 = +a[2], y1 = a[1], d2 = +b[3], m2 = +b[2], y2 = b[1];
    if (y1 === y2 && m1 === m2) return d1 + '.–' + d2 + '. ' + MONTHS[m1 - 1] + ' ' + y1;
    if (y1 === y2) return d1 + '. ' + MONTHS[m1 - 1] + ' – ' + d2 + '. ' + MONTHS[m2 - 1] + ' ' + y1;
    return fmtDate(k.datum) + ' – ' + fmtDate(k.datum_ende);
  }
  function label(t) { return String(t == null ? '' : t).replace(/\s*\([^)]*\)/g, '').trim(); }
  function titelAnzeige(t) {
    var s = String(t == null ? '' : t), r = s.split(/\s+[·•]\s+/)[0].trim();
    return r || s;
  }
  function abbruchSignal(ms) {
    if (typeof AbortController !== 'function') return undefined;
    var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal;
  }
  function jget(url) {
    return fetch(url, { credentials: 'omit', signal: abbruchSignal(15000) }).then(function (r) {
      if (!r.ok) throw new Error('http_' + r.status);
      return r.json();
    });
  }

  /* ---------- Termin-Feed (mehrere Mandanten, zusammengeführt, einmal geladen) ---------- */
  var _feed = null;
  function loadFeed() {
    if (_feed) return _feed;
    var heute = today();
    _feed = Promise.all(ORG_FEEDS.map(function (org) {
      return jget(API + '/api/kurse?org=' + encodeURIComponent(org) + '&ab_datum=' + heute).then(function (r) {
        return ((r && r.kurse) || []).map(function (k) { k._org = org; return k; });
      }).catch(function () { return null; });
    })).then(function (teile) {
      var ok = teile.filter(function (t) { return t !== null; }), alle = [];
      ok.forEach(function (t) { alle = alle.concat(t); });
      if (!ok.length) alle = (window.__EHD_TERMINE__ || []).filter(function (k) { return (k.datum || '') >= heute; });
      var gesehen = {}, eindeutig = [];
      alle.forEach(function (k) {
        var id = String(k.id || k.kursart + k.datum);
        if (!gesehen[id]) { gesehen[id] = 1; eindeutig.push(k); }
      });
      eindeutig.sort(function (a, b) {
        return String(a.datum).localeCompare(String(b.datum)) || String(a.uhrzeit || '').localeCompare(String(b.uhrzeit || ''));
      });
      return eindeutig;
    });
    return _feed;
  }

  /* ---------- Zustand eines Termins ---------- */
  function zu(k) { return !!(k.ausgebucht || k.eventStatus === 'cancelled'); }   // nicht buchbar
  function rang(k) { return k.eventStatus === 'cancelled' ? 2 : k.ausgebucht ? 1 : 0; }
  function sortiere(a, b) {
    var r = rang(a), s = rang(b);
    if (r !== s) return r - s;
    var x = (a.datum || '') + (a.uhrzeit || ''), y = (b.datum || '') + (b.uhrzeit || '');
    return x < y ? -1 : x > y ? 1 : 0;
  }

  /* ---------- Kursart-Farben (zentral): Farbe nur als Akzent, Name steht immer dabei ----------
     Alle Farben >= 4,5:1 auf Weiss (WCAG AA). Unbekannte Kursarten bekommen Grau. */
  var KURS_STIL = {
    EHA: ['var(--kc-eha)', 'EH-Ausbildung'], EHB: ['var(--kc-ehb)', 'EH Bildung/Betreuung'], EHBK: ['var(--kc-ehbk)', 'EH Baby & Kind'],
    EHF: ['var(--kc-ehf)', 'EH-Fortbildung'], NFT: ['var(--kc-nft)', 'Notfalltraining'], BH: ['var(--kc-bh)', 'Brandschutz'],
    BSG: ['var(--kc-bsg)', 'Betriebssan. Grund'], BSA: ['var(--kc-bsa)', 'Betriebssan. Aufbau'], LK1: ['var(--kc-lk1)', 'Lehrkraft Bereich 1'],
    LK2: ['var(--kc-lk2)', 'Lehrkraft Bereich 2'], LKF: ['var(--kc-lkf)', 'Lehrkraft-Fortbildung'], LKBSQ: ['var(--kc-lkbsq)', 'Lehrkraft Sanitätsd.'],
    LKBSAS: ['var(--kc-lkbsas)', 'Lehrkraft Arbeitsschutz'], LBEH: ['var(--kc-lbeh)', 'Lehrbeauftragter'], LBEHF: ['var(--kc-lbehf)', 'Lehrbeauftr.-Fortb.'],
    SanH: ['var(--kc-sanh)', 'Sanitätshelfer']
  };
  function artFarbe(code) { var e = KURS_STIL[code]; return e ? e[0] : 'var(--muted)'; }
  function artKurz(k) { var e = KURS_STIL[k.kursart]; return e ? e[1] : label(titelAnzeige(k.titel)).slice(0, 22); }
  var ANSICHT_CSS = '' +
    ':root{--kc-eha:var(--o-700);--kc-ehb:var(--o-800);--kc-ehbk:var(--ok);--kc-ehf:var(--o-900);--kc-nft:var(--warn);--kc-bh:var(--err);--kc-bsg:var(--ink-2);--kc-bsa:var(--ink);--kc-lk1:var(--o-950);--kc-lk2:var(--muted);--kc-lkf:var(--o-900);--kc-lkbsq:var(--ok);--kc-lkbsas:var(--warn);--kc-lbeh:var(--o-700);--kc-lbehf:var(--o-800);--kc-sanh:var(--muted);}' +
    '.termin-row{position:relative}' +
    'html:root:root:root body main .termin-art{color:var(--kc)!important;font-weight:700}' +
    '.termin-streifen{position:absolute;left:0;top:0;bottom:0;width:6px;border-radius:var(--glas-radius,12px) 0 0 var(--glas-radius,12px);pointer-events:none}' +
    '.tf-ansicht{display:inline-flex;border:1px solid var(--line);border-radius:var(--r-m,10px);overflow:hidden;background:#fff}' +
    '.tf-ansicht button{font:inherit;font-weight:600;min-height:44px;min-width:44px;padding:.5rem 1rem;border:0;background:#fff;color:var(--ink);cursor:pointer}' +
    '.tf-ansicht button[aria-pressed=true]{background:var(--ink);color:#fff}' +
    '.tf-ansicht button:focus-visible,.tk-nav button:focus-visible,.tk-tag-btn:focus-visible{outline:3px solid var(--o-700);outline-offset:2px}' +
    '.termine-filter.tf-v2 .tf-ansicht{grid-column:1/-1;justify-self:start}' +
    '.tk-leg{margin:0 0 .8rem}.tk-leg summary{display:flex;align-items:center;min-height:44px;cursor:pointer;font-weight:600;font-size:.9rem;color:var(--ink)}.tk-leg summary:focus-visible{outline:3px solid var(--o-700);outline-offset:2px}.tk-legende{display:flex;flex-wrap:wrap;gap:.2rem .7rem;margin:0 0 .7rem;padding:0;list-style:none;font-size:.8rem;color:var(--ink)}' +
    '.tk-legende li{display:inline-flex;align-items:center;gap:.4rem}' +
    '.tk-punkt{width:12px;height:12px;border-radius:3px;flex:none}' +
    '.tk-hinweis{margin:0 0 .9rem;font-size:var(--t-s,.9rem);color:var(--ink-2)}' +
    '.tk{margin:0 0 1rem}.tk[hidden],html:root .termine-rows[hidden]{display:none!important}' +
    '.tk-nav{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-bottom:.5rem}' +
    '.tk-nav button{font:inherit;font-weight:600;min-height:44px;min-width:44px;border:1px solid var(--line);border-radius:var(--r-m,10px);background:#fff;color:var(--ink);cursor:pointer}' +
    '.tk-nav button:disabled{opacity:.4;cursor:default}' +
    '.tk-monat{margin:0;font-size:1.1rem;font-weight:700;color:var(--ink)}' +
    '.tk-grid{width:100%;border-collapse:separate;border-spacing:2px;table-layout:fixed}' +
    '.tk-grid th{font-size:.78rem;font-weight:600;color:var(--ink-2);padding:.2rem 0;text-align:center;text-transform:none;letter-spacing:0;background:none;border:0}' +
    '.tk-grid td{padding:0;height:58px;vertical-align:top;border:0;background:none}.tk-grid{margin:0;max-width:100%;min-width:0!important}' +
    '.tk-tag-btn,.tk-tag-leer{display:flex;flex-direction:column;align-items:stretch;gap:2px;width:100%;height:100%;min-height:58px;padding:3px;border-radius:8px;box-sizing:border-box;font:inherit;text-align:left}' +
    '.tk-tag-btn{border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer}' +
    '.tk-tag-btn[aria-pressed=true]{border:2px solid var(--ink);padding:2px;background:var(--bg-soft)}' +
    '.tk-tag-leer{color:var(--muted);border:1px solid transparent}' +
    '.tk-nr{font-size:.78rem;font-weight:700;line-height:1}' +
    '.tk-m{display:block;font-size:10px;font-weight:700;line-height:1.25;color:#fff;border-radius:4px;padding:1px 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tk-m.voll{background:#fff!important;border:1px dashed currentColor}' +
    '.tk-k,.tk-v{display:none}.tk-mehr{font-size:10px;font-weight:700;color:var(--ink-2)}' +
    '.tk-tag-kopf{margin:1rem 0 .6rem;font-size:1.05rem;font-weight:700;color:var(--ink)}' +
    '.tk-tag-liste{display:grid;gap:.8rem}' +
    '@media(min-width:720px){.tk-grid td{height:92px}.tk-tag-btn,.tk-tag-leer{min-height:92px;padding:4px}.tk-c{display:none}.tk-k,.tk-v{display:inline}.tk-m{font-size:11.5px}.tk-grid th{font-size:.85rem}}' +
    '@media(prefers-reduced-motion:reduce){.termin-item *{transition:none!important}}';
  function stilEinfuegen() {
    if (document.getElementById('termin-ansicht-css')) return;
    var st = document.createElement('style'); st.id = 'termin-ansicht-css'; st.appendChild(document.createTextNode(ANSICHT_CSS)); document.head.appendChild(st);
  }

  /* ---------- Rendering einer Termin-Zeile ---------- */
  function rowHTML(k) {
    var tags = [k.stadt];
    if (k.fuehrerschein_geeignet) tags.push('Führerschein');
    if (k.mehrtaegig) tags.push('mehrtägig');
    var zeit = k.uhrzeit ? esc(k.uhrzeit) + (k.uhrzeit_ende ? '–' + esc(k.uhrzeit_ende) : '') + ' Uhr' : '';
    var preis = k.preis != null && k.preis !== '' ? esc(k.preis) + ' €' : 'auf Anfrage';
    var abgesagt = k.eventStatus === 'cancelled', voll = !abgesagt && !!k.ausgebucht;
    var farbe = artFarbe(k.kursart);
    var inner = '<span class="termin-streifen" aria-hidden="true" style="background:' + farbe + '"></span>' +
      '<span class="termin-date"><b>' + fmtRange(k) + '</b>' + (zeit ? '<small>' + zeit + '</small>' : '') + '</span>' +
      '<span class="termin-info"><small class="termin-art" style="--kc:' + farbe + '">' + esc(artKurz(k)) + '</small><b>' + esc(titelAnzeige(k.titel)) + '</b><small>' +
      tags.filter(Boolean).map(esc).join(' · ') + '</small><small class="termin-vera">Veranstalter: BWW UG (haftungsbeschränkt)</small></span>' +
      '<span class="termin-meta"><b>' + preis + '</b><small>' + (abgesagt ? 'Abgesagt' : voll ? 'Ausgebucht' : 'Plätze frei') + '</small></span>';
    if (abgesagt) return '<div class="termin-row is-cancelled">' + inner + '<span class="termin-cta">Fällt aus</span></div>';
    if (voll) {
      return '<div class="termin-row is-full">' + inner + '<button type="button" class="termin-cta wl-open" data-termin="' + esc(k.id) +
        '" data-titel="' + esc(titelAnzeige(k.titel)) + '" data-datum="' + esc(fmtRange(k)) + (k.stadt ? ' · ' + esc(k.stadt) : '') + '">Warteliste</button></div>';
    }
    var url = mitQuelle(sichereUrl(k.buchungs_url, null) || API + '/buchen?termin=' + encodeURIComponent(k.id || ''));
    return '<a class="termin-row" href="' + esc(url) + '" target="_blank" rel="noopener" data-termin-id="' + esc(k.id || '') +
      '" data-titel="' + esc(label(titelAnzeige(k.titel))) + '">' + inner + '<span class="termin-cta">Platz buchen</span></a>';
  }

  var EMPTY = '<p class="termine-empty">Für diesen Zeitraum sind gerade keine offenen Termine freigeschaltet. Neue Termine kommen laufend dazu — oder fragt direkt einen <a href="/inhouse-kurse/">Kurs bei euch vor Ort</a> an.</p>';

  /* ---------- Liste mit Filter und Kalender ---------- */
  /* ---------- Legende + Kalender-Monatsansicht ---------- */
  function legendeBauen(ul, f) {
    if (!ul) return; var seen = {}, out = [];
    var det = ul.parentNode; if (det && det.tagName === 'DETAILS' && !det.__user) det.open = window.innerWidth >= 720;
    f.forEach(function (k) { if (!seen[k.kursart]) { seen[k.kursart] = 1; out.push(k); } });
    var hatVoll = f.some(zu);
    ul.innerHTML = (hatVoll ? '<li class="tk-voll-legende"><span class="tk-punkt" aria-hidden="true" style="background:#fff;border:1px dashed var(--ink)"></span>gestrichelt = ausgebucht oder abgesagt</li>' : '') + out.map(function (k) { return '<li><span class="tk-punkt" aria-hidden="true" style="background:' + artFarbe(k.kursart) + '"></span>' + esc(artKurz(k)) + '</li>'; }).join('');
  }
  var WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], WT_LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var MON_LANG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function kalTage(k) {
    var arr = (k.termine || []).map(function (x) { return x && x.datum; }).filter(Boolean);
    if (!arr.length && k.datum) {
      arr = [k.datum];
      var a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k.datum), e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k.datum_ende || '');
      if (a && e && k.datum_ende > k.datum) {   // mehrtägig ohne termine[]: alle Tage von datum bis datum_ende
        var t0 = Date.UTC(+a[1], +a[2] - 1, +a[3]), t1 = Date.UTC(+e[1], +e[2] - 1, +e[3]);
        for (var t = t0 + 86400000, n = 0; t <= t1 && n < 60; t += 86400000, n++) { var d = new Date(t); arr.push(d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate())); }
      }
    }
    return arr.filter(function (d, i) { return arr.indexOf(d) === i; });
  }
  function kalBauen(box, f) {
    var tage = {}, monate = {};
    f.forEach(function (k) { kalTage(k).forEach(function (d) { (tage[d] = tage[d] || []).push(k); monate[d.slice(0, 7)] = 1; }); });
    var mk = Object.keys(monate).sort();
    if (!mk.length) { box.innerHTML = '<p class="termine-empty">Für diese Auswahl sind aktuell keine Termine frei.</p>'; return; }
    var cur = box.__mon && monate[box.__mon] ? box.__mon : mk[0];
    function monatsZeichnen() {
      var y = parseInt(cur.slice(0, 4), 10), m = parseInt(cur.slice(5, 7), 10);
      var erster = new Date(Date.UTC(y, m - 1, 1)), tageImMonat = new Date(Date.UTC(y, m, 0)).getUTCDate();
      var lead = (erster.getUTCDay() + 6) % 7, i0 = mk.indexOf(cur);
      var sel = box.__sel && box.__sel.slice(0, 7) === cur && tage[box.__sel] ? box.__sel : null;
      if (!sel) { for (var d = 1; d <= tageImMonat; d++) { var kk = cur + '-' + pad(d); if (tage[kk]) { sel = kk; break; } } }
      box.__sel = sel; box.__mon = cur;
      var imMonat = []; Object.keys(tage).forEach(function (dk) { if (dk.slice(0, 7) === cur) imMonat = imMonat.concat(tage[dk]); });
      legendeBauen(box.parentNode.querySelector('.tk-legende'), imMonat);
      var h = '<div class="tk-nav"><button type="button" class="tk-zurueck" aria-label="Vorheriger Monat"' + (i0 <= 0 ? ' disabled' : '') + '>‹</button>' +
        '<h3 class="tk-monat" aria-live="polite">' + MON_LANG[m - 1] + ' ' + y + '</h3>' +
        '<button type="button" class="tk-weiter" aria-label="Nächster Monat"' + (i0 >= mk.length - 1 ? ' disabled' : '') + '>›</button></div>' +
        '<table class="tk-grid"><caption class="sr-only" style="position:absolute;left:-9999px">Terminkalender ' + MON_LANG[m - 1] + ' ' + y + '</caption><thead><tr>' + WT.map(function (w) { return '<th scope="col">' + w + '</th>'; }).join('') + '</tr></thead><tbody>';
      var zelle = 0; h += '<tr>';
      for (var l = 0; l < lead; l++) { h += '<td></td>'; zelle++; }
      for (var dn = 1; dn <= tageImMonat; dn++) {
        if (zelle && zelle % 7 === 0) h += '</tr><tr>';
        var key = cur + '-' + pad(dn), ev = tage[key] || [];
        if (!ev.length) { h += '<td><div class="tk-tag-leer"><span class="tk-nr">' + dn + '</span></div></td>'; }
        else {
          var voll = ev.filter(zu).length;
          var lab = dn + '. ' + MON_LANG[m - 1] + ' ' + y + ': ' + ev.length + (ev.length === 1 ? ' Termin' : ' Termine') + (voll ? ', davon ' + voll + ' nicht buchbar (ausgebucht oder abgesagt)' : '') + ': ' + ev.map(artKurz).join(', ');
          h += '<td><button type="button" class="tk-tag-btn" data-tag="' + key + '" aria-pressed="' + (key === sel ? 'true' : 'false') + '" aria-label="' + esc(lab) + '"><span class="tk-nr">' + dn + '</span>' +
            ev.slice(0, 3).map(function (k) {
              var c = artFarbe(k.kursart);
              return '<span class="tk-m' + (zu(k) ? ' voll' : '') + '" style="background:' + c + ';color:' + (zu(k) ? c : '#fff') + '" aria-hidden="true"><span class="tk-c">' + esc(k.kursart || '·') + '</span><span class="tk-k">' + esc(artKurz(k)) + '</span>' + (zu(k) ? '<span class="tk-v"> · ' + (k.eventStatus === 'cancelled' ? 'abgesagt' : 'ausgebucht') + '</span>' : '') + '</span>';
            }).join('') + (ev.length > 3 ? '<span class="tk-mehr" aria-hidden="true">+' + (ev.length - 3) + '</span>' : '') + '</button></td>';
        }
        zelle++;
      }
      while (zelle % 7) { h += '<td></td>'; zelle++; }
      h += '</tr></tbody></table><div class="tk-tag"></div>';
      box.innerHTML = h;
      function tagZeigen(key) {
        box.__sel = key; var d = key.split('-');
        var wd = WT_LANG[new Date(Date.UTC(+d[0], +d[1] - 1, +d[2])).getUTCDay()];
        Array.prototype.forEach.call(box.querySelectorAll('.tk-tag-btn'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tag') === key ? 'true' : 'false'); });
        box.querySelector('.tk-tag').innerHTML = '<h4 class="tk-tag-kopf">' + wd + ', ' + (+d[2]) + '. ' + MON_LANG[+d[1] - 1] + ' ' + d[0] + '</h4><div class="tk-tag-liste">' + (tage[key] || []).map(rowHTML).join('') + '</div>';
      }
      if (sel) tagZeigen(sel);
      Array.prototype.forEach.call(box.querySelectorAll('.tk-tag-btn'), function (b) { b.addEventListener('click', function () { tagZeigen(b.getAttribute('data-tag')); var t = box.querySelector('.tk-tag'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); });
      box.querySelector('.tk-zurueck').addEventListener('click', function () { cur = mk[mk.indexOf(cur) - 1]; monatsZeichnen(); });
      box.querySelector('.tk-weiter').addEventListener('click', function () { cur = mk[mk.indexOf(cur) + 1]; monatsZeichnen(); });
    }
    monatsZeichnen();
  }


  var ARTEN_NAMEN = {
    LK1: 'Ausbilder-Qualifikation – Themenbereich 1', LK2: 'Ausbilder-Qualifikation – Themenbereich 2',
    LKF: 'Ausbilder-Fortbildung', LKFK: 'Ausbilder-Fortbildung – Schwerpunkt Kindernotfälle',
    LKBSQ: 'Ausbildung Lehrkraft betrieblicher Sanitätsdienst', LKBSAS: 'Arbeitsschutzschulung Lehrkraft Betriebssanitätsdienst',
    LBEH: 'Lehrbeauftragter Erste Hilfe', LBEHF: 'Lehrbeauftragten-Fortbildung'
  };
  function istLehr(code) { return /^(LK|LB|AUS)/i.test(code); }

  function renderFiltered(el, all) {
    var arten = {}, staedte = {};
    all.forEach(function (k) {
      if (k.kursart && !arten[k.kursart]) arten[k.kursart] = label(titelAnzeige(k.titel));
      if (k.stadt) staedte[k.stadt] = 1;
    });
    Object.keys(arten).forEach(function (c) { if (istLehr(c) && ARTEN_NAMEN[c]) arten[c] = ARTEN_NAMEN[c]; });
    var artKeys = Object.keys(arten).sort(function (a, b) { return arten[a].localeCompare(arten[b]); });
    var rest = artKeys.filter(function (c) { return !istLehr(c); }), lehr = artKeys.filter(istLehr);
    function opt(c) { return '<option value="' + esc(c) + '">' + esc(arten[c]) + '</option>'; }
    var stadtKeys = Object.keys(staedte).sort(), showArt = artKeys.length > 1, showStadt = stadtKeys.length > 1;
    var bar = '<div class="termine-filter">' +
      (showArt ? '<select class="tf-art" aria-label="Nach Kursart filtern"><option value="">Alle Kursarten</option>' + rest.map(opt).join('') +
        (lehr.length ? '<optgroup label="Lehrkräfte &amp; Ausbilder">' + lehr.map(opt).join('') + '</optgroup>' : '') + '</select>' : '') +
      (showStadt ? '<select class="tf-stadt" aria-label="Nach Ort filtern"><option value="">Alle Orte</option>' +
        stadtKeys.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join('') + '</select>' : '') +
      '<span class="tf-ansicht" role="group" aria-label="Ansicht wählen"><button type="button" data-ansicht="liste" aria-pressed="true">Liste</button><button type="button" data-ansicht="kalender" aria-pressed="false">Kalender</button></span>' +
      '<span class="tf-count" aria-live="polite"></span></div>';
    stilEinfuegen();
    el.innerHTML = bar + '<details class="tk-leg" hidden><summary>Farben erklären</summary><ul class="tk-legende" aria-label="Farben der Kursarten"></ul></details><div class="termine-rows"></div><div class="tk" hidden></div>';
    var artSel = el.querySelector('.tf-art'), stadtSel = el.querySelector('.tf-stadt'), rows = el.querySelector('.termine-rows'), count = el.querySelector('.tf-count');
    var ansicht = 'liste', kalFilter = [];
    function apply() {
      var a = artSel ? artSel.value : '', s = stadtSel ? stadtSel.value : '';
      var f = all.filter(function (k) { return (!a || k.kursart === a) && (!s || k.stadt === s); }).sort(sortiere);
      rows.innerHTML = f.length ? f.map(rowHTML).join('') : '<p class="termine-empty">Für diese Auswahl ist gerade nichts frei. <a href="/inhouse-kurse/">Wunschtermin anfragen</a></p>';
      if (count) count.textContent = f.length + (f.length === 1 ? ' Termin' : ' Termine');
      legendeBauen(el.querySelector('.tk-legende'), f);
      kalFilter = f; if (ansicht === 'kalender') kalBauen(el.querySelector('.tk'), f);
    }
    var legDet = el.querySelector('.tk-leg');
    legDet.addEventListener('toggle', function () { if (document.activeElement && document.activeElement.parentNode === legDet) legDet.__user = true; });
    Array.prototype.forEach.call(el.querySelectorAll('.tf-ansicht button'), function (b) {
      b.addEventListener('click', function () {
        ansicht = b.getAttribute('data-ansicht');
        Array.prototype.forEach.call(el.querySelectorAll('.tf-ansicht button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var kal = el.querySelector('.tk'); rows.hidden = ansicht === 'kalender'; kal.hidden = ansicht !== 'kalender'; legDet.hidden = kal.hidden;   // Farben gibt es nur im Kalender
        if (ansicht === 'kalender') kalBauen(kal, kalFilter); else legendeBauen(el.querySelector('.tk-legende'), kalFilter);
      });
    });
    [artSel, stadtSel].forEach(function (n) { if (n) n.addEventListener('change', apply); });
    apply();
  }

  /* ---------- Alle [data-termine]-Container befüllen ---------- */
  function initTermine() {
    var els = document.querySelectorAll('[data-termine]');
    if (!els.length) return;
    Array.prototype.forEach.call(els, function (el) {
      // vorgerenderte Zeilen (static-first) nicht durch das Platzhalter-Gerüst ersetzen
      if (el.getAttribute('data-prerendered')) return;
      el.innerHTML = '<div class="termine-skeleton"><div class="sk-row"></div><div class="sk-row"></div><div class="sk-row"></div></div>';
    });
    loadFeed().then(function (all) {
      Array.prototype.forEach.call(els, function (el) {
        var limitA = el.getAttribute('data-limit'), limit = !limitA || limitA === 'all' ? 0 : parseInt(limitA, 10);
        var stadt = el.getAttribute('data-stadt') || '';
        var arten = (el.getAttribute('data-art') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        var list = all.slice();
        if (stadt) list = list.filter(function (k) { return String(k.stadt || '') === stadt; });
        if (arten.length) list = list.filter(function (k) { return arten.indexOf(String(k.kursart || '')) !== -1; });
        if (!list.length) {
          el.innerHTML = arten.length
            ? '<p class="termine-empty">Für dieses Format ist gerade kein offener Termin ausgeschrieben. Als Kurs bei euch vor Ort jederzeit möglich — <a href="/inhouse-kurse/">Wunschtermin anfragen</a></p>'
            : EMPTY;
          return;
        }
        if (limit > 0 || arten.length) {
          var auswahl = list;
          if (limit > 0) {
            var frei = list.filter(function (k) { return !zu(k); });
            if (!frei.length) { el.innerHTML = '<p class="termine-empty">Diese Termine sind belegt — schreib uns, wir finden einen Platz: <a href="/inhouse-kurse/#anfrage">Anfragen</a></p>'; return; }
            auswahl = frei;
          }
          var zeigen = limit > 0 ? auswahl.slice(0, limit) : auswahl;
          el.innerHTML = '<div class="termine-rows">' + zeigen.map(rowHTML).join('') + '</div>';
          return;
        }
        renderFiltered(el, list);
      });
    }).catch(function () {
      Array.prototype.forEach.call(els, function (el) {
        if (el.getAttribute('data-prerendered')) return;
        el.innerHTML = '<p class="termine-empty">Die Termine lassen sich gerade nicht laden. Bitte kurz später erneut versuchen oder anrufen: <a href="tel:' + TEL_HREF + '">' + TEL + '</a>.</p>';
        var dot = el.parentElement && el.parentElement.querySelector('.live-dot'); if (dot) dot.style.display = 'none';
      });
    });
  }

  /* ---------- Zähler „x offene Termine“ ---------- */
  function initCounters() {
    var els = document.querySelectorAll('[data-termine-count]');
    if (!els.length) return;
    /* Ohne Zahl die ganze Zeile „offene Termine buchbar“ ausblenden; der Platz bleibt, damit nichts springt. */
    function zeile(el, da) { var z = el.closest && el.closest('.zahl'); if (z) z.style.visibility = da ? '' : 'hidden'; }
    loadFeed().then(function (all) {
      var n = all.filter(function (k) { return !k.ausgebucht && k.eventStatus !== 'cancelled'; }).length;
      Array.prototype.forEach.call(els, function (el) { el.textContent = n > 0 ? String(n) : '—'; zeile(el, n > 0); });
    }).catch(function () { Array.prototype.forEach.call(els, function (el) { zeile(el, el.textContent !== '—'); }); });
  }

  /* ---------- Formulare (data-api="…") ---------- */
  function wireForms(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('form[data-api]'), function (form) {
      if (form.__ehdWired) return;
      form.__ehdWired = true;
      var erstesFehlerfeld = null;
      // Eigene, verständliche Fehlertexte statt der Browser-Sprechblasen
      form.addEventListener('invalid', function (e) {
        e.preventDefault();
        var feld = e.target;
        if (!feld.id) feld.id = 'f' + Math.random().toString(36).slice(2, 8);
        var lab = form.querySelector('label[for="' + feld.id + '"]');
        var name = lab ? lab.textContent.replace('*', '').trim() : '';
        var text = feld.type === 'checkbox' ? 'Bitte stimmt zu, damit wir die Anfrage bearbeiten können.'
          : feld.type === 'email' && feld.value ? 'Bitte eine gültige E-Mail-Adresse angeben.'
          : name ? 'Bitte ' + name + ' angeben.' : 'Bitte ausfüllen.';
        var fehlerId = feld.id + '-fehler', fehler = document.getElementById(fehlerId);
        if (!fehler) {
          fehler = document.createElement('span');
          fehler.id = fehlerId; fehler.className = 'field-err'; fehler.setAttribute('role', 'alert');
          (feld.type === 'checkbox' && feld.closest('label') || feld).insertAdjacentElement('afterend', fehler);
        }
        fehler.textContent = text;
        feld.setAttribute('aria-invalid', 'true');
        var ids = (feld.getAttribute('aria-describedby') || '').split(' ').filter(function (v) { return v && v !== fehlerId; });
        ids.push(fehlerId);
        feld.setAttribute('aria-describedby', ids.join(' '));
        if (!erstesFehlerfeld) { erstesFehlerfeld = feld; feld.focus(); setTimeout(function () { erstesFehlerfeld = null; }, 0); }
      }, true);
      function fehlerLoeschen(e) {
        var feld = e.target;
        if (!feld.getAttribute || feld.getAttribute('aria-invalid') !== 'true' || !feld.validity || !feld.validity.valid) return;
        var fehlerId = feld.id + '-fehler';
        feld.removeAttribute('aria-invalid');
        var ids = (feld.getAttribute('aria-describedby') || '').split(' ').filter(function (v) { return v && v !== fehlerId; });
        if (ids.length) feld.setAttribute('aria-describedby', ids.join(' ')); else feld.removeAttribute('aria-describedby');
        var fehler = document.getElementById(fehlerId); if (fehler) fehler.remove();
      }
      form.addEventListener('input', fehlerLoeschen);
      form.addEventListener('change', fehlerLoeschen);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var endpunkt = form.getAttribute('data-api'), status = form.querySelector('.form-status');
        var hp = form.querySelector('input[name="website"]');
        if (hp && hp.value) { if (status) status.textContent = 'Danke!'; return; }   // Honigtopf
        var daten = { org: ORG_LEAD, website: '', quelle: QUELLE };
        if (KENNUNG) daten.kennung = KENNUNG;
        Array.prototype.forEach.call(form.querySelectorAll('[name]'), function (f) {
          var n = f.getAttribute('name');
          if (n === 'website' || n === 'consent' || n === 'newsletter') return;
          if (f.type === 'checkbox') { if (f.checked) (daten[n] = daten[n] || []).push(f.value); }
          else if (f.type === 'radio') { if (f.checked) daten[n] = f.value; }
          else if (String(f.value).trim() !== '') daten[n] = f.value;
        });
        if (daten.teilnehmerzahl) daten.teilnehmerzahl = parseInt(daten.teilnehmerzahl, 10) || undefined;
        if (daten.teilnehmer) daten.teilnehmer = parseInt(daten.teilnehmer, 10) || undefined;
        var knopf = form.querySelector('button[type="submit"]'), knopfText = knopf ? knopf.textContent : '';
        if (knopf) { knopf.disabled = true; knopf.textContent = 'Wird gesendet …'; }
        if (status) { status.className = 'form-status'; status.textContent = ''; }
        // Newsletter-Haken: getrennte Einwilligung, Fehler beeinträchtigt die Anfrage nicht
        var nl = form.querySelector('input[name="newsletter"]');
        if (nl && nl.checked) {
          var mail = (form.querySelector('[name="email"]') || {}).value || '';
          if (mail) {
            var meldung = function (m) {
              try {
                var p = document.createElement('p');
                p.className = 'form-status is-error'; p.setAttribute('role', 'alert'); p.textContent = m;
                (status && status.parentNode ? status.parentNode : form).appendChild(p);
              } catch (x) { /* ignorieren */ }
            };
            var nlFehler = function () { meldung('Die Anmeldung zur E-Mail-Werbung hat nicht geklappt. Deine Anfrage ist davon nicht betroffen. Bitte versuche es später noch einmal.'); };
            if (!CFG.orgLead) {
              meldung('Die Anmeldung zur E-Mail-Werbung ist hier nicht verfügbar. Deine Anfrage ist davon nicht betroffen.');
            } else {
              try {
                fetch(API + '/api/newsletter', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(KENNUNG ? { org: ORG_LEAD, email: mail, quelle: QUELLE, website: '', kennung: KENNUNG } : { org: ORG_LEAD, email: mail, quelle: QUELLE, website: '' })
                }).then(function (r) { if (!r.ok) nlFehler(); }).catch(nlFehler);
              } catch (x) { nlFehler(); }
            }
          }
        }
        var httpStatus = 0;
        fetch(API + '/api/' + endpunkt, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten), signal: abbruchSignal(25000) })
          .then(function (r) { httpStatus = r.status; return r.json().catch(function () { return {}; }); })
          .then(function (antwort) {
            if (antwort && antwort.ok) {
              form.innerHTML = '<div class="form-success" tabindex="-1"><span class="form-success-ic">✓</span><h3>Danke — eure Anfrage ist da!</h3><p>Wir melden uns persönlich und zeitnah.' +
                (antwort.ticket_id ? ' Eure Vorgangsnummer: <b>' + esc(antwort.ticket_id) + '</b>.' : '') +
                '</p><p class="muted">Dringend? Ruft uns an: <a href="tel:' + TEL_HREF + '">' + TEL + '</a></p></div>';
              form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
              var ok = form.querySelector('.form-success'); if (ok) ok.focus();
              return;
            }
            var text;
            if (httpStatus === 429 || (antwort && antwort.error === 'too_many_requests')) text = 'Es sind gerade sehr viele Anfragen eingegangen. Bitte in etwa einer Stunde erneut versuchen — oder direkt anrufen: ' + TEL + '.';
            else if (antwort && antwort.error === 'invalid_input') text = 'Bitte prüft die Pflichtfelder und die E-Mail-Adresse.';
            else text = 'Das hat leider nicht geklappt. Bitte erneut versuchen oder anrufen: ' + TEL + '.';
            if (status) { status.className = 'form-status is-error'; status.textContent = text; }
            if (knopf) { knopf.disabled = false; knopf.textContent = knopfText; }
          })
          .catch(function () {
            if (status) { status.className = 'form-status is-error'; status.textContent = 'Wir haben keine Antwort erhalten. Deine Anfrage ist möglicherweise angekommen. Bitte prüf dein Postfach oder ruf uns an, bevor du erneut sendest. Telefon: ' + TEL + '.'; }
            if (knopf) { knopf.disabled = false; knopf.textContent = knopfText; }
          });
      });
    });
  }

  /* ---------- Warteliste für ausgebuchte Termine ---------- */
  function ensureModal() {
    if (document.getElementById('wlModal')) return;
    var m = document.createElement('div');
    m.className = 'modal-bd'; m.id = 'wlModal'; m.hidden = true;
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="wlTitle"><button type="button" class="modal-x" aria-label="Schließen">&times;</button><h3 id="wlTitle">Auf die Warteliste</h3><p class="m-sub" id="wlSub"></p>' +
      '<form data-api="warteliste"><input type="hidden" name="termin" value="">' +
      '<div class="field"><label for="wlName">Name <span class="req">*</span></label><input id="wlName" name="name" required autocomplete="name"></div>' +
      '<div class="field"><label for="wlMail">E-Mail <span class="req">*</span></label><input id="wlMail" name="email" type="email" required autocomplete="email"></div>' +
      '<div class="field"><label for="wlTel">Telefon</label><input id="wlTel" name="telefon" type="tel" autocomplete="tel"></div>' +
      '<input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button class="btn primary block" type="submit">Auf die Warteliste setzen</button>' +
      '<p class="muted" style="font-size:var(--fs-klein);margin-top:12px">Wir verwenden deine Angaben nur, um dich zu benachrichtigen, wenn ein Platz frei wird (Art. 6 Abs. 1 lit. b DSGVO). Mehr dazu in der <a href="/datenschutz/">Datenschutzerklärung</a>.</p>' +
      '<p class="form-status" aria-live="polite"></p></form></div>';
    document.body.appendChild(m);
    var ausloeser = null;
    function schliessen() { m.hidden = true; if (ausloeser && document.body.contains(ausloeser)) ausloeser.focus(); }
    m.querySelector('.modal-x').addEventListener('click', schliessen);
    m.addEventListener('click', function (e) { if (e.target === m) schliessen(); });
    document.addEventListener('keydown', function (e) {
      if (m.hidden) return;
      if (e.key === 'Escape') { schliessen(); return; }
      if (e.key === 'Tab') {   // Fokus im Dialog halten
        var f = m.querySelector('.modal').querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        var erstes = f[0], letztes = f[f.length - 1];
        if (e.shiftKey && document.activeElement === erstes) { e.preventDefault(); letztes.focus(); }
        else if (!e.shiftKey && document.activeElement === letztes) { e.preventDefault(); erstes.focus(); }
      }
    });
    wireForms(m);
    m.__ehdSetTrigger = function (t) { ausloeser = t; };
  }
  function wireWaitlist() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('.wl-open') : null;
      if (!t) return;
      ensureModal();
      var m = document.getElementById('wlModal');
      if (m.__ehdSetTrigger) m.__ehdSetTrigger(t);
      m.querySelector('[name="termin"]').value = t.getAttribute('data-termin') || '';
      m.querySelector('#wlSub').textContent = (t.getAttribute('data-titel') || '') + ' — ' + (t.getAttribute('data-datum') || '') + '. Wir melden uns, sobald ein Platz frei wird oder ein Zusatztermin steht.';
      m.hidden = false;
      setTimeout(function () { var n = m.querySelector('#wlName'); if (n) n.focus(); }, 60);
    });
  }

  /* ---------- Kundenstimmen (Bereich entfällt, wenn nichts da ist) ---------- */
  function initReviews() {
    var box = document.getElementById('bewertungen');
    if (!box) return;
    function entfernen() { var s = box.closest('section'); if (s) s.remove(); }
    jget(API + '/api/bewertungen?org=' + encodeURIComponent(ORG_LEAD)).then(function (r) {
      var liste = (r && r.bewertungen) || [];
      if (!liste.length) { entfernen(); return; }
      box.innerHTML = liste.slice(0, 6).map(function (b) {
        var sterne = '★★★★★'.slice(0, Math.max(1, Math.min(5, +b.sterne || 5)));
        return '<figure class="card"><div style="color:var(--brand-lo);font-size:var(--fs-lead);letter-spacing:.08em">' + sterne + '</div>' +
          '<blockquote style="margin:12px 0 14px;font-size:var(--fs-base);color:var(--ink-2)">' + esc(b.text || '') + '</blockquote>' +
          '<figcaption class="muted" style="font-size:var(--fs-text)">' + esc(b.name || 'Teilnehmer:in') + (b.ort ? ' · ' + esc(b.ort) : '') + '</figcaption></figure>';
      }).join('');
    }).catch(entfernen);
  }

  /* ---------- Start ---------- */
  function boot() { initTermine(); initCounters(); wireForms(); wireWaitlist(); initReviews(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
