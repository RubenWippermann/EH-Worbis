/* /termine: offene Termine wählen und den Platz auf der eigenen Seite anfragen.
   Termine: GET {API}/api/kurse?org=bww&ab_datum=heute (wie booking.js). Das Formular sendet booking.js (data-api="kontakt"). */
(function () {
  'use strict';
  var CFG = window.EHD_CONFIG || {}, API = CFG.api || 'https://software-wippermann.de', TEL = CFG.tel || '+49 5527 748 7518';
  var QUELLE = CFG.quelle || 'erstehilfe-worbis';
  var liste = document.getElementById('liste'), betreff = document.getElementById('f-betreff');
  if (!liste || !betreff) return;
  // Ohne gewählten Termin nicht absenden (readonly-Felder werden von der Browser-Prüfung ausgenommen);
  // Capture-Phase, damit der Handler von booking.js nicht mehr läuft.
  var form = betreff.form;
  if (form) form.addEventListener('submit', function (e) {
    if (!betreff.value) {
      e.preventDefault(); e.stopImmediatePropagation();
      var st = form.querySelector('.form-status');
      if (st) { st.className = 'form-status is-error'; st.textContent = 'Bitte wähle zuerst oben einen Termin.'; }
    }
  }, true);
  function el(t, x, c) { var e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var d = new Date(), heute = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function tag(s) { return String(s).split('-').reverse().join('.'); }
  function buchenUrl(k) {
    var u = /^https?:\/\//i.test(String(k.buchungs_url || '')) ? k.buchungs_url : API + '/buchen?termin=' + encodeURIComponent(k.id || '');
    return /[?&]quelle=/.test(u) ? u : u + (u.indexOf('?') === -1 ? '?' : '&') + 'quelle=' + encodeURIComponent(QUELLE);
  }
  function zeile(k) {
    var titel = String(k.titel || '').split(/\s+[·•]\s+/)[0].trim(), t = tag(k.datum) + (k.uhrzeit ? ', ' + k.uhrzeit + ' Uhr' : '');
    var z = el('div', null, 'termin-zeile'), s = el('span', null, 'termin-text');
    s.appendChild(el('strong', t)); s.appendChild(el('small', titel + (k.stadt ? ' · ' + k.stadt : '')));
    var w = el('button', 'Wählen', 'btn primary'); w.type = 'button';
    w.setAttribute('aria-label', titel + ' am ' + tag(k.datum) + ' wählen');
    w.onclick = function () {
      betreff.value = titel + ', ' + t; betreff.dispatchEvent(new Event('input', { bubbles: true }));
      var n = document.getElementById('f-name'); if (n) n.focus();
      document.getElementById('platz').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    };
    var b = el('a', 'Direkt buchen', 'btn ghost'); b.href = buchenUrl(k); b.target = '_blank'; b.rel = 'noopener';
    var a = el('span', null, 'termin-aktion'); a.appendChild(w); a.appendChild(b);
    z.appendChild(s); z.appendChild(a); return z;
  }
  fetch(API + '/api/kurse?org=bww&ab_datum=' + heute, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    var k = (j.kurse || []).filter(function (c) { return c.eventStatus !== 'cancelled' && !c.ausgebucht && c.datum >= heute; })
      .sort(function (a, b) { return a.datum.localeCompare(b.datum); });
    liste.textContent = '';
    if (!k.length) { liste.textContent = 'Gerade ist kein offener Termin ausgeschrieben. Ruf uns gern an: ' + TEL + '.'; return; }
    k.slice(0, 8).forEach(function (c) { liste.appendChild(zeile(c)); });
    if (k.length > 8) {
      var m = el('button', 'Alle ' + k.length + ' Termine zeigen', 'btn ghost'); m.type = 'button';
      m.onclick = function () { m.remove(); k.slice(8).forEach(function (c) { liste.appendChild(zeile(c)); }); };
      liste.appendChild(m);
    }
  }).catch(function () { liste.textContent = 'Die Termine lassen sich gerade nicht laden. Ruf uns an: ' + TEL + '.'; });
})();
