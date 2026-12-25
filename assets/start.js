/* Startseite Worbis: Film ab Sichtbarkeit, zurückgezogene Stimmen entfernen. Termine füllt booking.js, Menü und Farbschema site.js.
   Muss vor site.js laufen: main.__mehr schaltet dort das Einklappen langer Absatzfolgen für diese Seite ab. */
(function () {
  'use strict';
  var d = document; d.querySelector('main').__mehr = 1;

  /* Film mit durchsichtigem Grund: WebM/VP9 für Chrome, Edge und Firefox, HEVC mit Alpha für Safari.
     Reduzierte Bewegung, Datensparmodus, 2G: Es bleibt das Standbild. */
  var box = d.querySelector('.film'), v = box.querySelector('video'), knopf = box.querySelector('.film-pause'), aus = false;
  var ruhig = window.matchMedia('(prefers-reduced-motion:reduce)'), netz = navigator.connection || {};
  if (window.IntersectionObserver && !ruhig.matches && !netz.saveData && !/2g$/.test(netz.effectiveType || '')) {
    var sichtbar = false, safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent) || /iP(hone|ad|od)/.test(navigator.userAgent);
    var los = function () {
      if (!sichtbar || aus || ruhig.matches) { v.pause(); return; }
      v.muted = true;
      if (!v.src) v.src = '/media/start/' + (safari ? 'ueben-hevc.mp4' : 'ueben.webm');
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    };
    v.addEventListener('playing', function () { box.classList.add('laeuft'); knopf.hidden = false; });
    knopf.addEventListener('click', function () { aus = !aus; knopf.textContent = aus ? 'Film abspielen' : 'Film anhalten'; los(); });
    if (ruhig.addEventListener) ruhig.addEventListener('change', los);
    new IntersectionObserver(function (e) { sichtbar = e[e.length - 1].isIntersecting; los(); }, { threshold: 0.25 }).observe(box);
  }

  /* booking.js hängt an „Platz buchen" einen Pfeil; hier steht der Knopf ohne. Läuft vor dem nächsten Bildaufbau, es springt nichts. */
  var liste = d.querySelector('[data-termine]');
  var ohnePfeil = function () { [].forEach.call(liste.querySelectorAll('.termin-cta,.termine-empty a'), function (k) { var t = k.firstChild; if (t && t.nodeType === 3 && / →$/.test(t.data)) t.data = t.data.slice(0, -2); }); };
  new MutationObserver(ohnePfeil).observe(liste, { childList: true, subtree: true }); ohnePfeil();

  /* Am Handy verdeckt der Chatknopf keinen Buchungsknopf (Regel in start.css) */
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { d.documentElement.classList.toggle('lage-da', e[e.length - 1].isIntersecting); }).observe(d.querySelector('.lage'));

  /* Nimmt das Büro die Freigabe einer Rückmeldung zurück, verschwindet sie sofort. */
  var glatt = function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); };
  addEventListener('load', function () {
    fetch('https://software-wippermann.de/api/bewertungen?org=bww', { credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (a) {
      if (!Array.isArray(a.bewertungen)) return;
      var frei = a.bewertungen.map(function (b) { return glatt(b.text); });
      [].forEach.call(d.querySelectorAll('.stimme'), function (f) { if (frei.indexOf(glatt(f.querySelector('blockquote').textContent)) < 0) f.remove(); });
      if (!d.querySelector('.stimme')) d.querySelector('section.stimmen').remove();
    }).catch(function () {});
  });
})();
