// T-1618: nur das eigene Profil der BWW UG (Instagram), kein Verweis auf die andere Firma. Facebook folgt erst mit Impressum-Link (Halt-Zweig).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const seiten = execFileSync('find', ['.', '-name', '*.html', '-not', '-path', './.git/*'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
test('eigenes Instagram-Profil im Fuß, kein fremdes Profil', () => {
  let mit = 0;
  for (const p of seiten) { const h = readFileSync(ROOT + p, 'utf8'); assert.doesNotMatch(h, /personal\.paramedic|61577262135457/, p); if (h.includes('href="https://www.instagram.com/multiplikatorenstelle/"')) mit++; }
  assert.ok(mit >= 78, 'Seiten mit Instagram-Link: ' + mit);
});
