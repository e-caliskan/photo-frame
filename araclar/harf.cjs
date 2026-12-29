// Google Fonts TTF dosyalarından harfler.js üretir.
//   node harf.cjs <ttf klasörü>
const fs = require('node:fs'), path = require('node:path');
const opentype = require('opentype.js');
const dir = process.argv[2];
const FONTS = [
  ['Rubik', 'rubik_Rubik.ttf', { wght: 900 }],
  ['Baloo 2', 'baloo2_Baloo2.ttf', { wght: 800 }],
  ['Paytone One', 'paytoneone_PaytoneOne-Regular.ttf'],
  ['DynaPuff', 'dynapuff_DynaPuff.ttf', { wght: 700, wdth: 100 }],
  ['Nunito', 'nunito_Nunito.ttf', { wght: 900 }],
  ['Pacifico', 'pacifico_Pacifico-Regular.ttf'],
];
const chars = [
  ...Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)),
  ...'ÇĞİÖŞÜçğıöşüÂÎÛâîûÀÁÃÄÅÆÈÉÊËÌÍÏÑÒÓÔÕØÙÚÝàáãäåæèéêëìíïñòóôõøùúýßĄĆĘŁŃŚŹŻąćęłńśźżČŠŽčšžŐŰőűƏə’‘“”–•ªº',
];
const kernChars = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÇĞİÖŞÜabcdefghijklmnopqrstuvwxyzçğıöşü0123456789.,\'’-'];
const U = 4096; // birim: em / 4096
function flatten(commands, upm) {
  const rings = [], k = U / upm;
  let r, x = 0, y = 0;
  const push = (a, b) => {
    const p = [Math.round(a * k), Math.round(-b * k)], q = r[r.length - 1];
    if (!q || q[0] !== p[0] || q[1] !== p[1]) r.push(p);
  };
  for (const c of commands) {
    if (c.type === 'M') { r = []; rings.push(r); push(c.x, c.y); }
    else if (c.type === 'L') push(c.x, c.y);
    else if (c.type === 'Q' || c.type === 'C') {
      const P = c.type === 'Q' ? [[x, y], [c.x1, c.y1], [c.x, c.y]] : [[x, y], [c.x1, c.y1], [c.x2, c.y2], [c.x, c.y]];
      let bend = 0;
      for (let i = 1; i < P.length - 1; i++)
        bend = Math.max(bend, Math.hypot(P[i - 1][0] - 2 * P[i][0] + P[i + 1][0], P[i - 1][1] - 2 * P[i][1] + P[i + 1][1]));
      const n = Math.max(1, Math.ceil(Math.sqrt((bend * k) / (4 * 3))));
      for (let i = 1; i <= n; i++) {
        let Q = P; const t = i / n;
        while (Q.length > 1) Q = Q.slice(1).map((p, j) => [Q[j][0] + (p[0] - Q[j][0]) * t, Q[j][1] + (p[1] - Q[j][1]) * t]);
        push(...Q[0]);
      }
    }
    if (c.type !== 'Z') { x = c.x; y = c.y; }
  }
  return rings.map((q) => {
    const a = q[0], b = q[q.length - 1];
    if (q.length > 1 && a[0] === b[0] && a[1] === b[1]) q.pop();
    return q.flat();
  }).filter((q) => q.length > 5);
}
const data = {};
for (const [name, file, axes] of FONTS) {
  const buf = fs.readFileSync(path.join(dir, file));
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  if (axes) font.variation.set(axes);
  const g = {}, kern = {}, missing = [];
  const upm = font.unitsPerEm;
  for (const ch of chars) {
    const glyph = font.charToGlyph(ch);
    if (!glyph.index) { missing.push(ch); continue; }
    const p = font.getPath(ch, 0, 0, upm, { features: [] });
    const adv = font.getAdvanceWidth(ch, upm, { features: [] });
    g[ch] = [Math.round((adv * U) / upm), ...flatten(p.commands, upm)];
  }
  for (const a of kernChars) for (const b of kernChars) {
    if (!g[a] || !g[b]) continue;
    const v = Math.round((font.getKerningValue(font.charToGlyph(a), font.charToGlyph(b)) * U) / upm);
    if (Math.abs(v) > 40) kern[a + b] = v;
  }
  const sp = Math.round((font.getAdvanceWidth(' ', upm) * U) / upm);
  const ys = g.H[1].filter((_, i) => i % 2);
  data[name] = { cap: Math.max(...ys) , space: sp, kern, g };
  console.log(name, 'cap', data[name].cap, 'eksik', missing.join(''), 'kern', Object.keys(kern).length, 'boyut', JSON.stringify(data[name]).length);
}
fs.writeFileSync(path.join(__dirname, '../harfler.js'),
  '/* Üretilmiş vektör harfler (araclar/harf.cjs). OFL lisansları yazi klasöründe. */\nconst HARFLER=' + JSON.stringify(data) + ';\n');
