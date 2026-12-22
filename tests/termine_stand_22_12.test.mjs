// Terminlauf 22.12.: Stand der Seite passt zum Kursfeed. Lauf: node --test tests/termine_stand_22_12.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const wurzel = new URL('../', import.meta.url);
const lies = (p) => readFileSync(new URL(p, wurzel), 'utf8');
const seiten = readdirSync(wurzel, { recursive: true }).filter((p) => p.endsWith('.html'));
const MONATE = ['Jan', 'Feb', 'März', 'Apr', 'Mai', 'Juni', 'Juli', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const iso = ([, t, m, j]) => `${j}-${String(MONATE.indexOf(m) + 1).padStart(2, '0')}-${t.padStart(2, '0')}`;

test('keine Termine vor dem 22.12.2026 in Listen, Antwortabsatz und JSON-LD', () => {
  for (const p of seiten) {
    const h = lies(p);
    const daten = [
      ...[...h.matchAll(/"startDate":\s*"(\d{4}-\d{2}-\d{2})T/g)].map((m) => m[1]),
      ...[...h.matchAll(/class="termin-date"><b>(\d{1,2})\. ([A-Za-zä]+)\.? (\d{4})/g)].map(iso),
      ...[...h.matchAll(/(\d{1,2})\. ([A-Za-zä]+)\.? (\d{4}) \((?:EHA|EHB), \d+ €\)/g)].map(iso),
    ];
    for (const d of daten) assert.ok(d >= '2026-12-22', `${p}: ${d}`);
  }
});

test('Fortbildung und Baby-Kurs stehen am 16.02.2027, nicht am 23.02.2027', () => {
  for (const p of ['kurse/erste-hilfe-fortbildung/index.html', 'kurse/erste-hilfe-baby-kind/index.html']) {
    const h = lies(p);
    assert.ok(h.includes('16. Feb. 2027') && h.includes('"startDate":"2027-02-16T'), p);
    assert.ok(!h.includes('23. Feb. 2027') && !h.includes('"startDate":"2027-02-23T'), p);
  }
});
