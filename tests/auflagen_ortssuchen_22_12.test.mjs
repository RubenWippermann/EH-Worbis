// Auflagen Wachstum Nr. 4: DGUV-Link ohne neues Fenster; Kurs-Kasten auch auf den fünf Wissensartikeln (wie im Generator).
// Lauf: node --test tests/   (Rot-Kontrolle: ROOT=<Export des Vorstands>)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = process.env.ROOT ? process.env.ROOT.replace(/\/?$/, '/') : new URL('..', import.meta.url).pathname;
const lies = (p) => readFileSync(R + p, 'utf8');

test('DGUV-Link öffnet im selben Fenster', () => {
  for (const p of ['standorte', 'standorte/leinefelde-worbis', 'standorte/heilbad-heiligenstadt']) {
    const a = lies(`${p}/index.html`).match(/<a [^>]*>DGUV Grundsatz 304-001<\/a>/g);
    assert.equal(a?.length, 1, p);
    assert.doesNotMatch(a[0], /target=/, p);
  }
});

test('Wissensartikel tragen den Kurs-Kasten', () => {
  for (const s of ['betriebssanitaeter-ab-wie-vielen-beschaeftigten', 'betriebssanitaeter-grundausbildung-aufbaulehrgang',
    'erste-hilfe-fortbildung-alle-zwei-jahre', 'lehrberechtigung-abgelaufen-was-tun', 'wie-viele-ersthelfer-braucht-ein-betrieb']) {
    assert.equal((lies(`wissen/${s}/index.html`).match(/class="note accent kurs-kasten"/g) || []).length, 1, s);
  }
});
