// 21.12.: Logo-PNGs in BWW-Gruen #25704e (marken.ts) statt Tuerkis, Transparenz erhalten; Cache-Buster passt zur Datei.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const pfad = (p) => new URL('../' + p, import.meta.url);
function pixel(buf) {
  let o = 8, w, h, typ, idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), art = buf.toString('ascii', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (art === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); typ = d[9]; assert.equal(d[8], 8); assert.equal(d[12], 0); }
    if (art === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  assert.equal(typ, 6, 'RGBA erwartet');
  const roh = inflateSync(Buffer.concat(idat)), bpp = 4, zeile = w * bpp, px = Buffer.alloc(h * zeile);
  for (let y = 0; y < h; y++) {
    const f = roh[y * (zeile + 1)];
    for (let x = 0; x < zeile; x++) {
      const r = roh[y * (zeile + 1) + 1 + x], a = x >= bpp ? px[y * zeile + x - bpp] : 0, b = y ? px[(y - 1) * zeile + x] : 0, c = x >= bpp && y ? px[(y - 1) * zeile + x - bpp] : 0;
      let v = r;
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * zeile + x] = v & 255;
    }
  }
  return px;
}
for (const name of ['zeichen-96', 'zeichen-192', 'zeichen-288', 'logo-320', 'logo-640']) {
  test(`${name}.png: sichtbare Pixel BWW-Gruen, Transparenz vorhanden`, () => {
    const px = pixel(readFileSync(pfad(`assets/logo/${name}.png`)));
    let sichtbar = 0, durchsichtig = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] === 0) { durchsichtig++; continue; }
      sichtbar++;
      assert.deepEqual([px[i], px[i + 1], px[i + 2]], [37, 112, 78]);
    }
    assert.ok(sichtbar > 0 && durchsichtig > 0);
  });
}
test('index.html verweist mit aktuellem Cache-Buster auf zeichen-96.png', () => {
  const h = createHash('sha1').update(readFileSync(pfad('assets/logo/zeichen-96.png'))).digest('hex').slice(0, 8);
  assert.match(readFileSync(pfad('index.html'), 'utf8'), new RegExp(`zeichen-96\\.png\\?v=${h}`));
});
