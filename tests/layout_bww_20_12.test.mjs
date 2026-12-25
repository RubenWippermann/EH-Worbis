// Layout 20.12.: BWW-Gruen statt Tuerkis (nur Akzent), Knoepfe mobil max. 2 Zeilen, Tippflaechen Kontakt >= 44 px.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../assets/styles.css', import.meta.url), 'utf8');
const tok = (n) => (css.match(new RegExp(`:root\\{[^}]*--${n}:([^;}]+)`)) || [])[1];
test('Markenfarbe ist BWW-Gruen #25704e, kein Tuerkis mehr', () => {
  assert.equal(tok('brand'), '#25704e');
  assert.equal(tok('cta-a'), '#25704e');
  assert.doesNotMatch(css, /#(0B9797|12B8B8|2BD2D2|5CE9E9|114E4E|042F2F|0a7a7a|3d8f89|7ee0e0)\b/i);
  assert.doesNotMatch(css, /rgba\((43,210,210|18,184,184|4,47,47)/);
  assert.doesNotMatch(css, /oklch\([0-9.]+% 0\.\d+ 19\d/);
});
test('Gruen nie flaechig: Band und CTA-Band neutral', () => {
  assert.equal(tok('band'), '#0d3025');
  // Seit 25.12.2026 ist der Abschluss eine Zeile mit Linie, ohne eigene Fläche.
  const cta = css.match(/:root \.cta-band\{([^}]*)\}/)[1];
  assert.doesNotMatch(cta, /background/);
  assert.match(cta, /border-top:3px solid var\(--rand\)/);
});
test('Zweier-Knopfgruppe stapelt mobil statt dreizeilig umzubrechen', () => {
  assert.match(css, /@media\(max-width:560px\)\{\.cta-actions:not\(:has\(>:nth-child\(3\)\)\)\{grid-auto-flow:row;width:100%\}/);
});
test('Checkbox und Textlinks im Kontaktformular mit Tippflaeche 44 px', () => {
  assert.match(css, /\.consent input\[type=checkbox\]\{[^}]*width:44px;height:44px/);
  assert.match(css, /main:has\(\.consent\) a:not\(\.btn\)\{padding-block:14px\}/);
});
