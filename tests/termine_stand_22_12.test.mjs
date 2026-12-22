// Terminlauf 22.12.: Stand der Seite passt zum Kursfeed. Lauf: node --test tests/termine_stand_22_12.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const wurzel = new URL('../', import.meta.url);
const lies = (p) => readFileSync(new URL(p, wurzel), 'utf8');
const seiten = readdirSync(wurzel, { recursive: true }).filter((p) => p.endsWith('.html'));
const MONATE = ['Jan', 'Feb', 'März', 'Apr', 'Mai', 'Juni', 'Juli', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const iso = ([, t, m, j]) => `${j}-${String(MONATE.indexOf(m) + 1).padStart(2, '0')}-${t.padStart(2, '0')}`;

// Datumsfest: Bezugstag ist der Stand der Seite (erste Zeile termine-stand.txt), nicht ein fester Tag.
const standText = lies('termine-stand.txt');
const stand = standText.slice(0, 10);
const fingerabdruck = /^# fingerabdruck=(\w+)/m.exec(standText)?.[1];
const listenTage = (h) => [...h.matchAll(/class="termin-date"><b>(\d{1,2})\. ([A-Za-zä]+)\.? (\d{4})/g)].map(iso);
const ldTage = (h) => [...h.matchAll(/"startDate":\s*"(\d{4}-\d{2}-\d{2})T/g)].map((m) => m[1]);
const BEIDE = ['kurse/erste-hilfe-fortbildung/index.html', 'kurse/erste-hilfe-baby-kind/index.html'];

test('keine Termine vor dem Stand der Seite in Listen, Antwortabsatz und JSON-LD', () => {
  assert.match(stand, /^\d{4}-\d{2}-\d{2}$/);
  for (const p of seiten) {
    const h = lies(p);
    const daten = [
      ...ldTage(h),
      ...listenTage(h),
      ...[...h.matchAll(/(\d{1,2})\. ([A-Za-zä]+)\.? (\d{4}) \((?:EHA|EHB), \d+ €\)/g)].map(iso),
    ];
    for (const d of daten) assert.ok(d >= stand, `${p}: ${d} liegt vor ${stand}`);
  }
});

test('Fortbildung und Baby-Kurs: Liste und JSON-LD nennen dieselben Tage', () => {
  for (const p of BEIDE) {
    const h = lies(p);
    assert.deepEqual(listenTage(h), ldTage(h), p);
  }
});

// Die Verlegung 23.02. → 16.02.2027 gilt für genau den Kursplan vom 22.12. (Fingerabdruck des Feeds).
// Ändert sich der Kursplan (neuer, verlegter oder vergangener Termin), wird dieser Fall übersprungen.
test('Kursplan 22.12.: Fortbildung und Baby-Kurs am 16.02.2027, nicht am 23.02.2027',
  { skip: fingerabdruck !== '9c1c8fd96c62' && 'Kursplan hat sich seit dem 22.12. geändert' }, () => {
    for (const p of BEIDE) {
      const h = lies(p);
      assert.ok(h.includes('16. Feb. 2027') && h.includes('"startDate":"2027-02-16T'), p);
      assert.ok(!h.includes('23. Feb. 2027') && !h.includes('"startDate":"2027-02-23T'), p);
    }
  });
