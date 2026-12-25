// Nr. 30 Sichtbarkeit (22.12.): Titel/Beschreibung Standorte, Heiligenstadt, Inhouse. Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const R = new URL('..', import.meta.url).pathname;
const ent = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const meta = (h, a, n) => { const m = h.match(new RegExp(`<meta ${a}="${n}" content="([^"]*)"`)); return m ? ent(m[1]) : null; };
const SEITEN = {
  'standorte/index.html': ['Erste-Hilfe-Kurs Eichsfeld: Orte und offene Termine', 'Erste-Hilfe-Kurse im Eichsfeld und in Nordthüringen: Kursraum in Leinefelde-Worbis, nah an Heiligenstadt, Dingelstädt und Nordhausen. Termin online buchen.'],
  'standorte/heilbad-heiligenstadt/index.html': [null, 'Erste-Hilfe-Kurs für Heilbad Heiligenstadt (37308): 23 km über die B247 bis zum Kursraum in Worbis. Termin online buchen, Bescheinigung nach dem Kurs.'],
  'inhouse-kurse/index.html': [null, 'Erste-Hilfe-Kurse direkt in deinem Betrieb, in Kita, Hort oder Verein: im Eichsfeld, in Nordthüringen und bundesweit als Inhouse-Schulung der BWW.'],
};
for (const [f, [titel, desc]] of Object.entries(SEITEN)) {
  test(`Snippet ${f}`, () => {
    const h = readFileSync(join(R, f), 'utf8');
    const t = ent(h.match(/<title>([^<]*)<\/title>/)[1]);
    if (titel) assert.equal(t, titel);
    assert.ok([...t].length <= 60, `title ${[...t].length}`);
    assert.equal(meta(h, 'name', 'description'), desc);
    assert.ok([...desc].length <= 155, `description ${[...desc].length}`);
    for (const [a, n] of [['property', 'og:title'], ['name', 'twitter:title']]) assert.equal(meta(h, a, n), t);
    for (const [a, n] of [['property', 'og:description'], ['name', 'twitter:description']]) assert.equal(meta(h, a, n), desc);
    assert.doesNotMatch(t + desc, /\beuch\b|\bihr\b|\bSie\b|\bIhr\b/);
  });
}
