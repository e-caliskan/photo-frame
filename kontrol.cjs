// Bağımlılıksız Node testi: node kontrol.cjs
// Paralel çalıştırmak için parça numarası verilebilir: node kontrol.cjs 1/4
// Farklı ayarlarla üretilen her STL kapalı, tek parça ve ölçüsünde olmalı.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const load = (f) => vm.runInThisContext(fs.readFileSync(path.join(__dirname, f), 'utf8') +
  { 'harfler.js': ';globalThis.HARFLER=HARFLER', 'motor.js': ';globalThis.Cerceve=Cerceve', 'lib/paket.js': ';globalThis.Paket=Paket' }[f], { filename: f });
['lib/paket.js', 'harfler.js', 'motor.js'].forEach(load);

function verify(data, label) {
  const v = new DataView(data.buffer), n = v.getUint32(80, true);
  assert.equal(data.length, 84 + 50 * n);
  const edges = new Map(); let flat = 0;
  for (let p = 84; p < data.length; p += 50) {
    const k = [0, 1, 2].map((i) => [0, 4, 8].map((j) => { const x = v.getFloat32(p + 12 + 12 * i + j, true); assert(Number.isFinite(x)); return x || 0; }).join());
    if (k[0] === k[1] || k[1] === k[2] || k[2] === k[0]) { flat++; continue; }
    for (let j = 0; j < 3; j++) {
      const a = k[j], b = k[(j + 1) % 3], key = a < b ? a + ';' + b : b + ';' + a, e = edges.get(key) || [0, 0];
      e[0]++; e[1] += a < b ? 1 : -1; edges.set(key, e);
    }
  }
  let open = 0, multi = 0;
  for (const [c, bal] of edges.values()) { if (bal) open++; if (c !== 2) multi++; }
  assert.equal(open, 0, label + ': açık kenar');
  assert.equal(multi, 0, label + ': iki yüzden fazla paylaşılan kenar ' + multi);
  assert.equal(flat, 0, label + ': sıfır alanlı üçgen');
}

const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number);
let turn = 0;

(async () => {
  const M = await Paket.geometri();
  const base = Cerceve.defaults();
  const run = (label, change, name) => {
    if (turn++ % parts !== part - 1) return;
    const s = Cerceve.read({ ...base, ...change }), t = performance.now();
    const r = Cerceve.build(M, s, name || Cerceve.names(s)[0]);
    assert(!r.error, label + ': ' + r.error);
    assert.equal(r.info.pieces, 1, label + ': ' + r.info.pieces + ' parça');
    assert(Math.abs(r.box.min[2]) < 1e-4 && Math.abs(r.size[2] - r.plan.depth) < 1e-3, label + ' derinlik');
    assert(r.size[0] >= s.width - 1e-3);
    assert.deepEqual(r.info.missing || [], [], label);
    const d = Cerceve.stl(r); verify(d, label);
    console.log(label.padEnd(34), r.size.map((x) => x.toFixed(1)).join(' × '), '·', r.tri.length / 3, 'üçgen · köprü', r.info.bridges ?? 0, '·', (performance.now() - t).toFixed(0), 'ms');
    return r;
  };
  // Kesim şablonu: dış kenarı fotoğraf ölçüsünde, ortası boş, kapalı bir altıgen halka.
  for (const change of [{}, { width: 40, border: 40 }, { width: 250, border: 3 }, { width: 80, border: 12 }]) {
    const p = Cerceve.plan(Cerceve.read({ ...base, ...change })), label = 'şablon ' + JSON.stringify(change);
    const r = Cerceve.template(p); verify(Cerceve.stl(r), label);
    const axis = (k) => Array.from(r.pos).filter((_, i) => i % 3 === k), span = (k) => Math.max(...axis(k)) - Math.min(...axis(k));
    assert(Math.abs(span(0) - p.photo[0]) < 1e-3 && Math.abs(span(1) - p.photo[1]) < 1e-3, label + ': dış ölçü');
    assert(Math.min(...axis(2)) === 0 && span(2) === 2, label + ': kalınlık');
    // Fotoğraf ortadan görünmeli, bant da basılabilecek kadar geniş olmalı.
    const inner = Math.min(...axis(0).map((x, i) => Math.hypot(x, axis(1)[i]))), band = (p.photo[0] / 2 - inner) * Cerceve.COS;
    assert(inner > 0.6 * (p.photo[0] / 2) && band > 1.6, label + ': bant ' + band);
    // İşaretli hacim pozitifse yüzeyler dışa bakar ve ortası gerçekten boştur.
    let volume = 0;
    for (let i = 0; i < r.tri.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => r.pos.subarray(3 * r.tri[i + j], 3 * r.tri[i + j] + 3));
      volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    const want = 3 * Cerceve.COS * ((p.photo[0] / 2) ** 2 - inner ** 2) * 2;
    assert(Math.abs(volume / want - 1) < 1e-3, label + `: hacim ${volume} ${want}`);
  }
  run('varsayılan', {});
  for (let i = 1; i <= 12; i++) run('set ' + i, {}, [String(i), 'AY']);
  for (const font of Object.keys(HARFLER))
    for (const style of ['letters', 'plate'])
      for (const name of [['1', 'AY'], ['12', 'MESES'], ['Şükrü', 'YAŞ'], ['İLKİM', 'Öğüt Çağ'], ['♥', 'Mehmet Ali'], ['', 'ğüşiöç'], ['7', ''], ['', ''], ['', 'KAAN ALP'], ['1', 'KAAN ALP']])
        run(font + ' ' + style + ' ' + name.join('/'), { font, style }, name);
  run('taşan yazı', { fit: false }, ['MUHAMMED EMİN', 'DOĞUM GÜNÜN']);
  for (const width of [40, 60, 150, 250])
    for (const count of [0, 1, 2, 3, 4, 6]) {
      const d = width < 60 ? 5 : 10;
      const r = run(`en ${width} mıknatıs ${count}×${d}`, { width, count, magnetD: d, magnetH: 2 });
      if (!r) continue;
      assert.equal(r.plan.holes.length, count);
      // Delik hacmi: deliksiz modelle aradaki fark, seçilen çap ve derinliği vermeli.
      if (count) {
        const p = r.plan, solid = Cerceve.build(M, Cerceve.read({ ...base, width, count: 0, floor: p.floor }), ['1', 'AY']);
        const one = (solid.volume - r.volume) / count, want = Math.PI * (p.hole.d / 2) ** 2 * p.hole.h;
        assert(one > want * 0.998 && one < want + 0.5 * Math.PI * p.hole.d * 0.4 * 0.4 * 1.2 , `delik hacmi ${one} ${want}`);
      }
    }
  run('ince kenar', { border: 3, chamfer: 4, depth: 4 });
  run('kalın kenar', { border: 40, magnetD: 12, magnetH: 15 });
  run('derin yazı', { textDepth: 40, depth: 6 });
  for (const [i, name] of ['AYLİN', 'KAYRA', 'Yağız', 'VAVA', 'Defne Naz', 'TUĞBA', 'Elif Ada', 'MİRAÇ'].entries())
    for (const [j, font] of Object.keys(HARFLER).entries())
      run(font + ' isim ' + name, { font, style: (i + j) % 2 ? 'plate' : 'letters', width: 80 + 20 * (i % 4) }, [String(i + 1), name]);
  // Harfler çerçevenin üstünde tam görünmeli: zeminlide tümü, zeminsizde en az %90'ı.
  for (const font of Object.keys(HARFLER)) {
    const face = (style) => {
      const r = Cerceve.build(M, Cerceve.read({ ...base, font, style }), ['', 'KAAN ALP']), y = [];
      for (let i = 0; i < r.pos.length; i += 3)
        if (Math.abs(r.pos[i + 2] - r.plan.text) < 1e-3 && r.pos[i + 1] > r.plan.a - 1e-3) y.push(r.pos[i + 1] - r.plan.a);
      return [Math.min(...y), Math.max(...y)];
    };
    const [low, high] = face('plate'), [, seen] = face('letters');
    assert(low > 0.7, font + ': zeminli harf çerçeveye değiyor');
    assert(seen > 0.9 * (high - low), font + ': harfin altı kesiliyor ' + seen / (high - low));
  }
  // Gömülme ayarı satırı her yazı biçiminde harf boyunun yüzdesi kadar indirir.
  for (const style of ['letters', 'plate'])
    for (const name of ['AY', 'YAŞ']) {
      const [none, deep] = [0, 50].map((sink) => {
        const change = { style, sink, fit: false, bottomSize: 20 };
        run(`gömülme ${sink} ${style} ${name}`, change, ['', name]);
        return Cerceve.build(M, Cerceve.read({ ...base, ...change }), ['', name]).box.max[1];
      });
      assert(Math.abs(none - deep - 10) < 0.01, `gömülme ${style} ${name}: ${none - deep}`);
    }
  // Derine inen kalın yazı fotoğraf yuvasını ve ağzındaki pahı doldurmaz.
  {
    const deep = { sink: 50, bottomSize: 30, border: 6, chamfer: 2, depth: 10, textDepth: 40 };
    const r = Cerceve.build(M, Cerceve.read({ ...base, ...deep }), ['', 'AY']), { inA, chamfer, depth } = r.plan;
    for (let i = 0; i < r.pos.length; i += 3) {
      const [x, y, z] = r.pos.subarray(i, i + 3), open = inA + Math.max(0, z - (depth - chamfer));
      if (Math.abs(x) < 20 && y > 0 && z > r.plan.floor + 1e-3) assert(y > open - 1e-3, 'yazı fotoğraf yuvasına taşıyor');
    }
  }
  assert.equal(Cerceve.build(M, Cerceve.read({ width: 40, magnetD: 30 }), ['1', '']).error, 'magnet');
  assert.equal(Cerceve.names(Cerceve.read({ mode: 'set', top: '#', from: 1, to: 12 })).length, 12);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const c = {};
    for (const [k, [lo, hi]] of Object.entries(Cerceve.limits)) c[k] = lo + rnd() * (hi - lo);
    c.magnetD = 2 + rnd() * 12; c.width = 60 + rnd() * 190;
    for (const k in Cerceve.choices) c[k] = Cerceve.choices[k][Math.floor(rnd() * Cerceve.choices[k].length)];
    c.fit = rnd() > 0.4;
    const s = Cerceve.read({ ...base, ...c });
    if (!Cerceve.plan(s).errors.length) run('rastgele ' + i, s, [['1', 'Elif', '10', 'Çiğdem'][i % 4], ['AY', 'YAŞ', 'günlük'][i % 3]]);
  }
  console.log('Tamam');
})().catch((e) => { console.error(e); process.exit(1); });
