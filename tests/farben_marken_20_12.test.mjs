// Layout 20.12. (Teil 2): Grau-/Dunkeltoene nur aus marken.ts (FLAECHE_HELL + BWW-Verlauf), kein Tuerkis in kalender.css/og.svg.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const lies = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// Erlaubte Farbwerte: marken.ts (BWW + FLAECHE_HELL), Weiss/Schwarz, Statusfarben.
const MARKEN = ['ffffff', 'fff', '000', '000000', '0d3025', '5b6e64', '25704e', 'e8f6eb', 'f7fbf5', 'd9e5dd', '4fb88a', '1a5439', '4d7b60', '8bbf73', 'c8f06d'];
const STATUS = ['15803d', 'f0fdf4', 'b45309', 'fffbeb', 'b91c1c', 'fef2f2', '4ade80', '0f2318', 'fbbf24', '291d08', 'f87171', '2a1414'];
const hexe = (s) => [...s.matchAll(/#([0-9a-f]{3,8})\b/gi)].map((m) => m[1].toLowerCase().replace(/^(.{6})..$/, '$1'));
test('styles.css: nur Farbwerte aus marken.ts (keine eigenen Grau-/Dunkeltoene)', () => {
  const fremd = [...new Set(hexe(lies('assets/styles.css')))].filter((h) => !MARKEN.includes(h) && !STATUS.includes(h));
  assert.deepEqual(fremd, []);
  assert.doesNotMatch(lies('assets/styles.css'), /rgba\((28,31,29|241,242,240|18,21,19|26,28,27|11,151,151),/);
});
test('kalender.css: kein Tuerkis mehr, Fallback BWW-Gruen', () => {
  const k = lies('assets/kalender.css');
  assert.doesNotMatch(k, /#0B9797|#04201F|oklch\([0-9.]+% [0-9.]+ 1[7-9]\d/i);
  assert.match(k, /--kal-akzent: ?var\(--brand, ?#25704e\)/);
});
test('og.svg ohne Tuerkis, Grund aus marken.ts', () => {
  const o = lies('assets/og.svg');
  assert.doesNotMatch(o, /#(D7F5F5|B4EBEB|2c302d|1f2421|121513)/i);
  assert.match(o, /stop-color="#0d3025"/);
});
