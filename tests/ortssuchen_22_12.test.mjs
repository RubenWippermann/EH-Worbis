// Wachstum Nr. 4 (22.12.): ein Ortsbegriff, eine Seite; Antwortabsatz mit Anbieter, Adresse, 9 UE, DGUV, Preis, Terminen.
// Lauf: node --test tests/   (Rot-Kontrolle: ROOT=<Export des Vorstands> node --test tests/ortssuchen_22_12.test.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = process.env.ROOT ? process.env.ROOT.replace(/\/?$/, '/') : new URL('..', import.meta.url).pathname;
const lies = (p) => readFileSync(R + p, 'utf8');
const absatz = (t) => (t.match(/<p class="antwort ortssuche">(.*?)<\/p>/s) || [])[1] || '';

for (const [datei, begriff] of [
  ['standorte/leinefelde-worbis/index.html', 'in Leinefelde'],
  ['standorte/heilbad-heiligenstadt/index.html', 'in Heiligenstadt'],
  ['standorte/index.html', 'im Eichsfeld'],
]) {
  test(`Antwortabsatz ${begriff} auf ${datei}`, () => {
    const a = absatz(lies(datei));
    assert.ok(a.includes(`Erste-Hilfe-Kurs ${begriff}?`), 'Frage fehlt');
    for (const muss of ['BWW UG (haftungsbeschränkt)', 'Nordhäuser Straße 38, 37339 Leinefelde-Worbis', '9 Unterrichtseinheiten',
      'DGUV Grundsatz 304-001', '30 €', '50 € pro Kurstag', '05527 7487518', 'nächsten freien Termine']) assert.ok(a.includes(muss), muss);
    assert.match(a, /\d{1,2}\. [A-ZÄ][a-zä]+\.? 2027 \(EH[AB], (30|50) €\)/);
  });
}

test('Heiligenstadt indexiert und in der Sitemap', () => {
  assert.match(lies('standorte/heilbad-heiligenstadt/index.html'), /<meta name="robots" content="index,follow/);
  assert.ok(lies('sitemap.xml').includes('/standorte/heilbad-heiligenstadt/</loc>'));
});

test('Startseite besitzt nur „Worbis" und verweist auf Leinefelde/Heiligenstadt', () => {
  const s = lies('index.html');
  assert.ok(s.includes('Du suchst einen Erste-Hilfe-Kurs in Worbis? Die BWW UG'));
  assert.ok(!s.includes('in Worbis oder Leinefelde?'));
  assert.ok(s.includes('href="/standorte/leinefelde-worbis/">Leinefelde-Worbis</a> und <a href="/standorte/heilbad-heiligenstadt/"'));
});
