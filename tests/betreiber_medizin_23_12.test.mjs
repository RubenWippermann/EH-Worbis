// T-1601 Betreiberangabe, T-1611 Medizin-Hinweis, T-1776 lesbarer Kopf-Knopf.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
const lies = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('Start und Inhouse: BWW UG führt selbst durch, keine Kooperation mit sich selbst', () => {
  for (const p of ['index.html', 'inhouse-kurse/index.html']) assert.doesNotMatch(lies(p), /in Kooperation/, p);
  assert.match(lies('index.html'), /Die Kurse werden durchgeführt von der BWW UG \(haftungsbeschränkt\), ermächtigte Stelle nach DGUV, Kennziffer 8\.2122\./);
  assert.match(lies('inhouse-kurse/index.html'), /Der Vertrag für diese Lehrgänge kommt mit der BWW UG zustande\./);
});
test('Baby-/Kind-Kurs und alle Ratgeber tragen genau einen Medizin-Hinweis', () => {
  const s = ['kurse/erste-hilfe-baby-kind/index.html', ...readdirSync(new URL('../ratgeber/', import.meta.url)).map((d) => 'ratgeber/' + d + '/index.html').filter((p) => existsSync(new URL('../' + p, import.meta.url)))]
    .filter((p) => !lies(p).includes('http-equiv="refresh"'));
  assert.ok(s.length > 10);
  for (const p of s) assert.equal(lies(p).split('class="med-hinweis"').length - 1, 1, p);
});
// Seit 25.12.2026 haben alle Seiten den Kopf der Startseite ohne eigenen Anfrage-Knopf; geprüft wird der volle Knopf.
test('Voller Knopf: weiße Schrift auf dem Grün, auch beim Überfahren', () => {
  assert.ok(lies('assets/styles.css').includes('.btn.primary,.btn.light{background:var(--gruen);border-color:var(--gruen);color:#fff}.btn.primary:hover,.btn.light:hover{background:var(--dunkel)'));
});
