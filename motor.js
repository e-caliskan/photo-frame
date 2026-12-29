'use strict';
// Çerçeve geometrisi. Ölçüler milimetre, z = 0 çerçevenin arkası ve baskı tablasıdır.
const Cerceve = (() => {
  const COS = Math.cos(Math.PI / 6);
  // alan: [en az, en çok, adım, varsayılan]
  const limits = {
    width: [40, 250, 1, 100],
    border: [3, 40, 0.5, 8],
    depth: [4, 40, 0.5, 10],
    floor: [0.8, 10, 0.2, 4],
    chamfer: [0, 4, 0.5, 1],
    magnetD: [2, 30, 0.5, 8],
    magnetH: [0.5, 15, 0.5, 3],
    gap: [0, 1, 0.05, 0.2],
    spread: [0, 100, 5, 100],
    topSize: [5, 60, 0.5, 15],
    bottomSize: [5, 60, 0.5, 12],
    sink: [0, 50, 1, 8], // çerçeveye oturan satırın gömülen kısmı, harf boyunun yüzdesi
    textDepth: [2, 40, 0.5, 6],
    from: [0, 99, 1, 1],
    to: [0, 99, 1, 12],
  };
  const choices = {
    mode: ['single', 'set'],
    font: Object.keys(HARFLER),
    style: ['letters', 'plate'],
    count: [0, 1, 2, 3, 4, 6],
    bed: [180, 220, 256, 300],
  };
  const MAX_SET = 36;
  const CEILING = 0.8, // mıknatısın üstünde kalan plastik
    WALL = 1.6; // mıknatısın yanında kalan plastik
  const TEMPLATE = { band: 6, thick: 2 }; // basılan kesim şablonunun bant genişliği ve kalınlığı
  const defaults = () => ({
    ...Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, v[3]])),
    mode: 'single',
    top: '1',
    bottom: 'AY',
    font: 'Rubik',
    style: 'letters',
    fit: true,
    count: 4,
    bed: 220,
    color: '#ffffff',
  });
  const clamp = (key, v) => {
    const [lo, hi, , def] = limits[key];
    v = Number(v);
    return Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100 : def;
  };
  // Depodan gelen her değer denetlenir.
  function read(raw) {
    const s = defaults();
    if (!raw || typeof raw !== 'object') return s;
    for (const k in limits) if (k in raw) s[k] = clamp(k, raw[k]);
    for (const k in choices) if (choices[k].includes(raw[k])) s[k] = raw[k];
    for (const k of ['top', 'bottom']) if (typeof raw[k] === 'string') s[k] = raw[k].slice(0, 24);
    if (typeof raw.fit === 'boolean') s.fit = raw.fit;
    if (/^#[0-9a-f]{6}$/i.test(raw.color)) s.color = raw.color;
    return s;
  }
  // Setin her çerçevesi için [üst, alt]. # işareti sıra numarasına dönüşür.
  function names(s) {
    const lo = Math.min(s.from, s.to),
      n = s.mode === 'set' ? Math.min(MAX_SET, Math.abs(s.to - s.from) + 1) : 1;
    return Array.from({ length: n }, (_, i) => {
      const put = (v) => (s.mode === 'set' ? v.replaceAll('#', lo + i) : v).trim();
      return [put(s.top), put(s.bottom)];
    });
  }

  // Kalınlıklar birbirini hiçbir ayarda delmesin diye burada tamamlanır.
  function plan(s) {
    const R = s.width / 2,
      a = R * COS,
      border = Math.min(s.border, a * 0.7),
      inA = a - border,
      inR = inA / COS;
    const hole = { d: s.magnetD + s.gap, h: s.magnetH + 0.2 },
      r = hole.d / 2;
    const n = s.count,
      corner = n === 2 || n === 4 || n === 6;
    const angles = { 0: [], 1: [0], 2: [0, 180], 3: [90, 210, 330], 4: [60, 120, 240, 300], 6: [0, 60, 120, 180, 240, 300] }[n];
    const far = corner ? R - (r + WALL) / COS : a - r - WALL,
      // 4'lü dizilişte de komşu delikler 60 derece arayla durur.
      near = n < 2 ? 0 : (r + 0.6) / Math.sin(Math.PI / (n === 4 ? 6 : n));
    const at = n < 2 ? 0 : near + ((far - near) * s.spread) / 100;
    const errors = [];
    if (n && (far < near || a - r - WALL < 0)) errors.push('magnet');
    const holes = angles.map((d) => [at * Math.cos((d * Math.PI) / 180), at * Math.sin((d * Math.PI) / 180)]);
    // Delik tümüyle kenarın altında kalıyorsa taban incelebilir.
    const under = n > 1 && (corner ? at - inR : at - inA) >= r + CEILING;
    const floor = n && !under ? Math.max(s.floor, hole.h + CEILING) : s.floor;
    const depth = Math.max(s.depth, floor + 1.5, n ? hole.h + CEILING : 0);
    const chamfer = Math.max(0, Math.min(s.chamfer, (border - 1) / 2, depth - floor - 0.5));
    const text = Math.min(s.textDepth, depth);
    return {
      R, a, border, inR, inA, hole, holes, floor, depth, chamfer, text,
      back: Math.min(text, Math.max(1.6, text * 0.4)),
      recess: depth - floor,
      photo: [2 * inR - 0.6, 2 * inA - 0.6 * COS],
      raised: { floor: floor > s.floor + 0.001, depth: depth > s.depth + 0.001, text: text < s.textDepth - 0.001 },
      errors,
    };
  }

  const hexagon = (R) =>
    Array.from({ length: 6 }, (_, i) => [R * Math.cos((i * Math.PI) / 3), R * Math.sin((i * Math.PI) / 3)]);
  const HEART = (() => {
    const p = [];
    for (let i = 0; i < 64; i++) {
      const t = (i / 64) * 2 * Math.PI;
      p.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]);
    }
    return p.map(([x, y]) => [(x + 17.5) / 29, (y + 17) / 29]);
  })();
  const STAR = Array.from({ length: 10 }, (_, i) => {
    const q = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? 0.27 : 0.56;
    return [0.56 + r * Math.cos(q), 0.46 + r * Math.sin(q)];
  });
  const extra = { '♥': [1.2, HEART], '★': [1.12, STAR] };

  // Yazıyı büyük harf yüksekliği 1 olacak şekilde konturlara çevirir.
  function outline(text, font) {
    const F = HARFLER[font],
      rings = [],
      missing = [];
    let x = 0,
      last = '';
    for (const ch of text.normalize('NFC').replace(/[\u2665\u2764]\ufe0f?/g, '♥').replace(/\ufe0f/g, '')) {
      if (/\s/.test(ch)) {
        x += F.space / F.cap;
        last = '';
        continue;
      }
      if (extra[ch]) {
        rings.push(extra[ch][1].map(([u, v]) => [x + u, v]));
        x += extra[ch][0];
        last = '';
        continue;
      }
      const g = Object.hasOwn(F.g, ch) && F.g[ch];
      if (!g) {
        missing.push(ch);
        continue;
      }
      x += (F.kern[last + ch] || 0) / F.cap;
      for (let i = 1; i < g.length; i++) {
        const r = [];
        for (let j = 0; j < g[i].length; j += 2) r.push([x + g[i][j] / F.cap, g[i][j + 1] / F.cap]);
        rings.push(r);
      }
      x += g[0] / F.cap;
      last = ch;
    }
    return { rings, missing };
  }

  // Aynı anda ayrılan WASM nesneleri tek yerde toplanıp bırakılır.
  function scope(run) {
    const all = [],
      keep = (o) => (all.push(o), o);
    try {
      return run(keep);
    } finally {
      for (const o of all) o.delete();
    }
  }

  function shell(M, p, keep) {
    const { CrossSection, Manifold } = M;
    const hex = (R) => keep(new CrossSection([hexagon(R)]));
    const c = p.chamfer,
      step = c / COS;
    const parts = [keep(hex(p.R).extrude(p.depth - c))];
    if (c) parts.push(keep(keep(hex(p.R).extrude(c, 0, 0, (p.R - step) / p.R)).translate(0, 0, p.depth - c)));
    const cut = [keep(keep(hex(p.inR).extrude(p.recess + 1)).translate(0, 0, p.floor))];
    if (c)
      cut.push(keep(keep(hex(p.inR).extrude(2 * c, 0, 0, (p.inR + 2 * step) / p.inR)).translate(0, 0, p.depth - c)));
    if (p.holes.length) {
      const seg = 96,
        grow = 1 / Math.cos(Math.PI / seg), // çokgenin düz kenarları da tam çapı versin
        r = (p.hole.d / 2) * grow;
      const lip = 0.4; // ilk katman yayılmasına karşı ağız pahı
      const one = keep(
        Manifold.union(
          keep(keep(Manifold.cylinder(p.hole.h + 1, r, r, seg)).translate(0, 0, -1)),
          keep(keep(Manifold.cylinder(2 * lip, r + 2 * lip, r, seg)).translate(0, 0, -lip)),
        ),
      );
      for (const [x, y] of p.holes) cut.push(keep(one.translate(x, y, 0)));
    }
    return keep(keep(Manifold.union(parts)).subtract(keep(Manifold.union(cut))));
  }

  const near = (P, Q) => {
    // İki kontur kümesi arasındaki en yakın nokta çifti
    let best = [Infinity];
    const scan = (A, B, flip) => {
      for (const ring of A)
        for (const [x, y] of ring)
          for (const r of B)
            for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
              const [a, b] = r[j],
                dx = r[i][0] - a,
                dy = r[i][1] - b,
                t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))),
                u = a + t * dx,
                v = b + t * dy,
                d = Math.hypot(x - u, y - v);
              if (d < best[0]) best = flip ? [d, [u, v], [x, y]] : [d, [x, y], [u, v]];
            }
    };
    scan(P, Q, false);
    scan(Q, P, true);
    return best;
  };

  // Harfleri yerleştirir, çerçeveden kopuk her parçayı arka katmanda köprüyle bağlar.
  function lettering(M, s, p, [upper, lower], keep) {
    const { CrossSection } = M;
    const info = { missing: [], small: false, bridges: 0 };
    const limit = s.fit ? p.R : 1e4;
    const plate = s.style === 'plate';
    // Alttaki parçanın en üst noktası ve noktalar hariç harf üstü
    let top = p.a,
      caps = p.a,
      smallest = Infinity;
    const lines = [],
      backing = [];
    for (const [text, size] of [
      [lower, s.bottomSize],
      [upper, s.topSize],
    ]) {
      const o = outline(text, s.font);
      info.missing.push(...o.missing);
      if (!o.rings.length) continue;
      const raw = keep(CrossSection.nonZero(o.rings)),
        b = raw.bounds(),
        k = Math.min(size, limit / (b.max[0] - b.min[0]));
      if (k < 6) info.small = true;
      smallest = Math.min(smallest, k);
      const wide = (b.max[0] - b.min[0]) * k;
      // Alttaki parçaya gömülme payı. Küçük harfin altı kesilmesin diye boyla orantılıdır.
      // Çerçeveye oturan satırınki ayardan gelir, üstündeki satır onunla birlikte iner.
      const sink = lines.length ? Math.max(0.5, k * 0.05) : (k * s.sink) / 100;
      // Zeminli ve kuyruklu yazı çerçevenin üstünde başlar, ayarın varsayılandan farkı kadar kayar.
      const shift = lines.length ? 0 : (k * (s.sink - limits.sink[3])) / 100;
      // Taban çizgisinin altına inen kuyruklar (Ş, Ç, g) alttaki parçada kaybolmasın diye
      // satır kuyruk kadar yükselir, altı arka katmanda bir şeritle dolar.
      const drop = b.min[1] < (plate ? 0 : -0.06) ? -b.min[1] * k : 0;
      // Zeminli yazıyı zemin taşır, harfler hiçbir şeye binmeden açıkta durur.
      const base = plate ? top + drop + Math.max(0.8, k * 0.1) - shift : drop ? top + drop + 0.3 - shift : top - sink;
      // Birbirine tek noktada değen harfler STL'de bozuk kenar bırakır, 0,1 mm'den yakın olanlar kaynaşır.
      const fused = keep(keep(keep(raw.scale(k)).offset(0.05, 'Miter', 2)).offset(-0.045, 'Miter', 2));
      const line = keep(fused.translate((-(b.min[0] + b.max[0]) / 2) * k, base));
      lines.push(line);
      if (drop || plate) {
        const from = caps - Math.max(sink, 0.8),
          strip = keep(CrossSection.square([wide, base + Math.min(1.2, k * 0.12) - from]));
        backing.push(keep(strip.translate(-wide / 2, from)));
      }
      top = line.bounds().max[1];
      caps = Math.min(top, base + k);
    }
    if (!lines.length) return { info };
    const letters = keep(CrossSection.union(lines));
    if (plate) {
      const grow = 2,
        close = 2.5;
      const wide = keep(keep(CrossSection.union([letters, ...backing])).offset(grow + close, 'Round', 2, 48));
      // Yalnız dış konturlar alınır, harf aralarında delik kalmaz.
      const outer = wide.toPolygons().filter((r) => r.reduce((m, [x, y], i) => {
        const [u, v] = r[(i + 1) % r.length];
        return m + x * v - u * y;
      }, 0) > 0);
      backing.push(keep(keep(new CrossSection(outer)).offset(-close, 'Round', 2, 48)));
    }
    const frame = keep(new CrossSection([hexagon(p.R)]));
    // 1,2 mm'den ince bağlantılar kopuk sayılır. İncelince yok olan küçük noktalar kendi haliyle alınır.
    const thin = Math.min(0.6, smallest * 0.05);
    const parts = keep(CrossSection.union([frame, letters, ...backing]))
      .decompose()
      .map(keep)
      .flatMap((c) => {
        const cores = keep(c.offset(-thin, 'Miter', 2))
          .decompose()
          .map(keep)
          .filter((d) => d.area() > 0.05);
        return cores.length ? cores : [c];
      })
      .sort((a, b) => b.area() - a.area())
      .map((c) => c.toPolygons());
    const core = parts.shift();
    const bar = Math.min(3.2, Math.max(1.2, smallest * 0.2));
    // links[i]: parçanın bağlı kümeye en kısa yolu
    const links = parts.map((q) => near(q, core));
    while (parts.length) {
      let i = 0;
      links.forEach((l, j) => l[0] < links[i][0] && (i = j));
      const [, a, b] = links[i];
      const dot = keep(CrossSection.circle(bar / 2, 24));
      backing.push(keep(CrossSection.hull([keep(dot.translate(...a)), keep(dot.translate(...b))])));
      info.bridges++;
      const [added] = parts.splice(i, 1);
      links.splice(i, 1);
      parts.forEach((q, j) => {
        const l = near(q, added);
        if (l[0] < links[j][0]) links[j] = l;
      });
    }
    // Zeminsiz iki satır bindiği yerde ayrışsın diye alt satır biraz daha incedir.
    const solids = lines.map((l, i) => keep(l.extrude(!plate && i < lines.length - 1 ? p.text * 0.75 : p.text)));
    if (backing.length) solids.push(keep(keep(CrossSection.union(backing)).extrude(p.back)));
    return { info, solids };
  }

  // Çıktı: { mesh: {pos, tri}, size, volume, info, plan }
  function build(M, s, name) {
    const p = plan(s);
    if (p.errors.length) return { plan: p, error: p.errors[0] };
    return scope((keep) => {
      const body = shell(M, p, keep);
      const { solids, info } = lettering(M, s, p, name, keep);
      let model = body;
      if (solids) {
        // Yazı çerçeve kenarına gömülür, fotoğraf yuvasına ve mıknatıs deliklerine taşmaz.
        const mouth = keep(new M.CrossSection([hexagon(p.inR + 0.6)]));
        const inner = [keep(mouth.extrude(p.depth + 1))];
        if (p.chamfer) {
          // Derine gömülen kalın yazı yuvanın ağzındaki pahı da doldurmaz.
          const wide = (p.inR + 0.6 + (2 * p.chamfer) / COS) / (p.inR + 0.6);
          inner.push(keep(keep(mouth.extrude(2 * p.chamfer, 0, 0, [wide, wide])).translate(0, 0, p.depth - p.chamfer)));
        }
        const pins = p.holes.map(([x, y]) =>
          keep(keep(M.Manifold.cylinder(p.hole.h, p.hole.d / 2 + 1, p.hole.d / 2 + 1, 48)).translate(x, y, 0)),
        );
        const text = keep(keep(M.Manifold.union(solids)).subtract(keep(M.Manifold.union([...inner, ...pins]))));
        model = keep(body.add(text));
      }
      const pieces = model.decompose().map(keep).length;
      const mesh = model.getMesh(),
        box = model.boundingBox();
      return {
        plan: p,
        info: { ...info, pieces },
        volume: model.volume(),
        size: [0, 1, 2].map((i) => box.max[i] - box.min[i]),
        box,
        pos: mesh.numProp === 3 ? mesh.vertProperties.slice() : strip(mesh),
        tri: mesh.triVerts.slice(),
      };
    });
  }
  function strip(mesh) {
    const n = mesh.numProp,
      out = new Float32Array((mesh.vertProperties.length / n) * 3);
    for (let i = 0; i < out.length / 3; i++) for (let j = 0; j < 3; j++) out[3 * i + j] = mesh.vertProperties[n * i + j];
    return out;
  }

  function stl({ pos, tri }) {
    const n = tri.length / 3,
      out = new Uint8Array(84 + 50 * n),
      dv = new DataView(out.buffer);
    dv.setUint32(80, n, true);
    for (let i = 0, q = 84; i < n; i++, q += 50) {
      const v = [0, 1, 2].map((j) => pos.subarray(3 * tri[3 * i + j], 3 * tri[3 * i + j] + 3)),
        [a, b, c] = v,
        u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
        l = Math.hypot(...N) || 1;
      N.forEach((t, j) => dv.setFloat32(q + 4 * j, t / l, true));
      v.forEach((t, j) => t.forEach((m, k) => dv.setFloat32(q + 12 + 12 * j + 4 * k, m, true)));
    }
    return out;
  }
  // Fotoğrafı kesmek için gerçek boyutlu altıgen
  function cutter(p) {
    const R = p.photo[0] / 2,
      a = R * COS,
      f = (n) => n.toFixed(2);
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${f(2 * R + 4)}mm" height="${f(2 * a + 4)}mm" viewBox="${f(-R - 2)} ${f(-a - 2)} ${f(2 * R + 4)} ${f(2 * a + 4)}">` +
      `<polygon points="${hexagon(R).map((q) => q.map(f).join()).join(' ')}" fill="none" stroke="#000" stroke-width=".2"/></svg>`
    );
  }
  // Aynı şablonun basılabilen hali: dış kenarı kesim çizgisi olan, ortası boş altıgen halka.
  function template(p) {
    const R = p.photo[0] / 2,
      band = Math.min(TEMPLATE.band, R * COS * 0.35); // küçük çerçevede de ortası açık kalır
    const rings = [hexagon(R), hexagon(R - band / COS)];
    const pos = new Float32Array([0, TEMPLATE.thick].flatMap((z) => rings.flatMap((r) => r.flatMap(([x, y]) => [x, y, z]))));
    const tri = rings[0].flatMap((_, i) => {
      const at = (level, ring, k) => 12 * level + 6 * ring + (k % 6),
        quad = (a, b, c, d) => [a, b, c, a, c, d],
        [lo, li, to, ti] = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([z, r]) => [at(z, r, i), at(z, r, i + 1)]);
      return [
        ...quad(lo[0], lo[1], to[1], to[0]), // dış duvar
        ...quad(li[1], li[0], ti[0], ti[1]), // iç duvar
        ...quad(to[0], to[1], ti[1], ti[0]), // üst
        ...quad(lo[1], lo[0], li[0], li[1]), // alt
      ];
    });
    return { pos, tri: new Uint32Array(tri) };
  }
  return { limits, choices, defaults, read, clamp, names, plan, build, stl, cutter, template, hexagon, COS, MAX_SET };
})();
