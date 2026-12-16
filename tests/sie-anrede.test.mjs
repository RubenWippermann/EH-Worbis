// T-1656 Worbis: Kunden werden gesiezt, keine Versalien mit Sperrung. Lauf: node --test tests/sie-anrede.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const R = new URL('..', import.meta.url).pathname;
const alle = (endungen, d = '') => readdirSync(join(R, d)).flatMap((n) => {
  if (n.startsWith('.') || n === 'node_modules' || n === 'tests') return [];
  const p = d ? `${d}/${n}` : n;
  return statSync(join(R, p)).isDirectory() ? alle(endungen, p) : endungen.some((e) => p.endsWith(e)) ? [p] : [];
});
// du/dein/dich/dir/euch/euer/eure… und kleingeschriebenes „ihr“ als Anrede
const ANREDE = /\b(du|dein\w*|dich|dir|euch|euer|eure\w*|ihr|Du|Dein\w*|Dich|Dir|Euch|Euer|Eure\w*)\b/g;
// „ihr“ in der dritten Person (die Organisation, die bucht) ist keine Anrede
const DRITTE_PERSON = ['übermitteln wir ihr Ihre Bescheinigung', 'Unser und ihr berechtigtes Interesse'];

test('keine du-/ihr-Anrede in Seiten, Skripten und llms-Dateien', () => {
  const funde = [];
  for (const p of alle(['.html', '.js', '.txt', '.xml', '.webmanifest'])) {
    let t = readFileSync(join(R, p), 'utf8');
    for (const s of DRITTE_PERSON) t = t.split(s).join('');
    for (const m of t.matchAll(ANREDE)) funde.push(`${p}: …${t.slice(Math.max(0, m.index - 40), m.index + 20).replace(/\s+/g, ' ')}…`);
  }
  assert.deepEqual(funde.slice(0, 20), [], `${funde.length} Treffer`);
});

test('Startseite: Schluss-CTA und FAQ in Sie-Form', () => {
  const h = readFileSync(join(R, 'index.html'), 'utf8');
  assert.match(h, /Der nächste Kurs ist näher, als Sie denken/);
  assert.match(h, /Buchen Sie die <a href="\/kurse\/erste-hilfe-ausbildung\/">/);
  assert.match(h, /Als Selbstzahler sehen Sie den Preis/);
});

test('keine Versalien mit Sperrung im CSS (text-transform:uppercase)', () => {
  for (const p of alle(['.css', '.html'])) assert.ok(!/text-transform:\s*uppercase/.test(readFileSync(join(R, p), 'utf8')), p);
});
