// T-1617 Worbis: nur echte Kursorte (Duderstadt, Worbis, Leinefelde-Worbis) + „bundesweit als Inhouse-Schulung in Betrieben“. Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const R = new URL('..', import.meta.url).pathname;
const alle = (d = '') => readdirSync(join(R, d)).flatMap((n) => {
  if (n.startsWith('.') || n === 'node_modules' || n === 'tests') return [];
  const p = d ? `${d}/${n}` : n;
  return statSync(join(R, p)).isDirectory() ? alle(p) : p.endsWith('.html') ? [p] : [];
});
test('keine Einsatzgebiete ohne Kursort: Südharz, Raum Göttingen, Südniedersachsen, gesamtes Eichsfeld', () => {
  const muster = /Südharz|Raum Göttingen|Südniedersachsen|gesamte[nm]? Eichsfeld/;
  for (const p of alle()) assert.ok(!muster.test(readFileSync(join(R, p), 'utf8')), p);
});
test('Inhouse-Seite nennt „bundesweit als Inhouse-Schulung in Betrieben“', () => {
  assert.match(readFileSync(join(R, 'inhouse-kurse/index.html'), 'utf8'), /bundesweit als Inhouse-Schulung in Betrieben/);
});
