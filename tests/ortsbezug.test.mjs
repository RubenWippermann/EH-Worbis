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
test('jede Ratgeberseite trägt den Medizin-Hinweis', () => {
  const MED = 'Diese Seite dient der Information und ersetzt keine ärztliche Beratung oder Behandlung. Im Notfall sofort 112 wählen.';
  const dirs = readdirSync(join(R, 'ratgeber')).filter((n) => statSync(join(R, 'ratgeber', n)).isDirectory());
  assert.ok(dirs.length > 20);
  for (const d of dirs) { const h = readFileSync(join(R, 'ratgeber', d, 'index.html'), 'utf8'); if (h.includes('http-equiv="refresh"')) continue; /* Weiterleitungs-Stub */ assert.ok(h.includes(MED), d); }
});
test('Ortsseiten ohne Angebot: noindex und nicht in sitemap.xml, Seiten bleiben', () => {
  const sm = readFileSync(join(R, 'sitemap.xml'), 'utf8');
  for (const s of ['bleicherode', 'dingelstaedt', 'heilbad-heiligenstadt', 'muehlhausen', 'niederorschel', 'nordhausen', 'teistungen']) {
    assert.match(readFileSync(join(R, 'standorte', s, 'index.html'), 'utf8'), /<meta name="robots" content="noindex,follow">/, s);
    assert.ok(!sm.includes(`/standorte/${s}/`), s + ' in sitemap');
  }
  assert.ok(sm.includes('/standorte/leinefelde-worbis/'));
});
