// Maßnahme 4 (22.12.): Eichsfeld-Seite /standorte/ mit eigenem Anfahrtstext + FAQ samt JSON-LD. Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = new URL('..', import.meta.url).pathname;
const seite = readFileSync(R + 'standorte/index.html', 'utf8');
const lw = readFileSync(R + 'standorte/leinefelde-worbis/index.html', 'utf8');
const ld = [...seite.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
const faq = ld.find((x) => x['@type'] === 'FAQPage');

test('Eichsfeld-Seite hat FAQPage-JSON-LD mit mind. 3 Fragen, alle sichtbar', () => {
  assert.ok(faq, 'kein FAQPage');
  assert.ok(faq.mainEntity.length >= 3);
  for (const q of faq.mainEntity) {
    assert.ok(seite.includes(`<summary>${q.name}</summary>`), q.name);
    assert.ok(q.acceptedAnswer.text.length > 60, q.name);
  }
});
test('Anfahrtsabschnitt nennt Kursraum, Rückseite, Parken und verlinkt die Ortsseiten', () => {
  const ab = seite.split('id="anfahrt-eichsfeld"')[1];
  assert.ok(ab, 'Abschnitt fehlt');
  for (const w of ['Nordhäuser Straße 38', 'Rückseite', 'Park', 'href="/standorte/leinefelde-worbis/"', 'href="/standorte/heilbad-heiligenstadt/"']) assert.ok(ab.includes(w), w);
});
test('keine Textkopie von der Leinefelde-Seite, du-Anrede', () => {
  for (const q of faq.mainEntity) {
    for (const satz of q.acceptedAnswer.text.split(/(?<=[.!?])\s+/)) if (satz.length > 40) assert.ok(!lw.includes(satz), satz);
    assert.ok(!/\b(Sie|Ihnen|Ihr(e[mnrs]?)?)\b/.test(q.acceptedAnswer.text), q.name);
  }
});
