'use strict';
{
  const { t } = Dil;
  const C = Cerceve;
  const KEY = 'foto-frame.ayarlar';
  const $ = (id) => document.getElementById(id);
  let s = C.defaults();
  try {
    s = C.read(JSON.parse(localStorage.getItem(KEY)));
  } catch {}
  let M,
    results = [],
    job = 0,
    ready = false;
  const num = (v, n = 1) =>
    v.toLocaleString(Dil.language() === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: n, useGrouping: false });

  // Ayar paneli bu tarifle kurulur: [anahtar, Türkçe, İngilizce, birim]
  const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const slider = (key, tr, en, unit = 'mm') => {
    const [lo, hi, step] = C.limits[key];
    return `<div class="row slider"><label for="${key}" data-en="${en}">${tr}</label><input type="range" data-range="${key}" min="${lo}" max="${hi}" step="${step}" aria-label="${tr}" data-en-label="${en}"><div class="box"><input type="number" id="${key}" data-num="${key}" min="${lo}" max="${hi}" step="any" inputmode="decimal"><span>${unit}</span></div></div>`;
  };
  const number = (key, tr, en, unit = '') =>
    `<div><label class="caption" for="${key}" data-en="${en}">${tr}</label><div class="box"><input type="number" id="${key}" ${key === 'height' ? '' : `data-num="${key}"`} step="any" inputmode="decimal">${unit && `<span>${unit}</span>`}</div></div>`;
  const text = (key, tr, en) =>
    `<div class="row"><label for="${key}" data-en="${en}">${tr}</label><div class="box"><input type="text" id="${key}" data-text="${key}" maxlength="24"><button type="button" data-insert="${key}" data-char="♥" title="Kalp ekle" data-en-title="Insert a heart">♥</button><button type="button" data-insert="${key}" data-char="★" title="Yıldız ekle" data-en-title="Insert a star">★</button></div></div>`;
  const select = (key, tr, en, options) =>
    `<div class="row"><label for="${key}" data-en="${en}">${tr}</label><div class="box"><select id="${key}" data-pick="${key}">${options}</select>${chevron}</div></div>`;
  const segment = (key, tr, en, list) =>
    `<div class="row"><div class="segment" role="group" aria-label="${tr}" data-en-label="${en}">${list.map(([v, a, b]) => `<button type="button" data-set="${key}" data-value="${v}" data-en="${b}">${a}</button>`).join('')}</div></div>`;
  const chips = (key, list) =>
    `<div class="chips">${list.map(([v, label]) => `<button type="button" data-set="${key}" data-value="${v}">${label}</button>`).join('')}</div>`;
  const head = (tr, en, extra = '') => `<div class="heading"><h2 data-en="${en}">${tr}</h2>${extra}</div>`;

  $('settings').innerHTML =
    `<fieldset>${head('İsim ve yazı', 'Name and text', '<button type="button" class="link" id="reset" data-en="Reset all">Tümünü sıfırla</button>')}` +
    segment('mode', 'Üretim', 'Output', [
      ['single', 'Tek çerçeve', 'Single frame'],
      ['set', 'Numaralı set', 'Numbered set'],
    ]) +
    text('top', 'Üst satır', 'Top line') +
    text('bottom', 'Alt satır', 'Bottom line') +
    `<div id="setRange"><div class="row pair">${number('from', 'İlk sayı', 'First number')}${number('to', 'Son sayı', 'Last number')}</div><p class="note" data-en="Each frame gets its own number in place of the # sign.">Her çerçevede # işaretinin yerine sıradaki sayı gelir.</p></div>` +
    select('font', 'Yazı tipi', 'Font', C.choices.font.map((f) => `<option>${f}</option>`).join('')) +
    segment('style', 'Yazı biçimi', 'Text style', [
      ['letters', 'Yalnız harfler', 'Letters only'],
      ['plate', 'Zeminli', 'With backing'],
    ]) +
    slider('topSize', 'Üst satır boyu', 'Top line height') +
    slider('bottomSize', 'Alt satır boyu', 'Bottom line height') +
    slider('sink', 'Alt satırın çerçeveye gömülmesi', 'Bottom line sunk into frame', '%') +
    `<p class="note" data-en="Share of the letter height hidden in the frame. Text with backing or with tails (Ş, ç, g) starts higher, and this setting moves it down too.">Harf boyunun çerçeve içinde kalan kısmı. Zeminli yazı ve kuyruklu harfler (Ş, ç, g) daha yukarıda başlar, bu ayar onları da aşağı indirir.</p>` +
    slider('textDepth', 'Yazı kalınlığı', 'Text thickness') +
    `<div class="row"><label class="check"><input type="checkbox" id="fit"><span data-en="Shrink long text to the top edge">Uzun yazıyı üst kenara sığdır</span></label></div></fieldset>` +
    `<fieldset>${head('Çerçeve boyu', 'Frame size')}<div class="chips">${[80, 100, 120, 150, 200].map((v) => `<button type="button" data-set="width" data-value="${v}">${v / 10} cm</button>`).join('')}</div>` +
    `<div class="row pair">${number('width', 'En', 'Width', 'mm')}${number('height', 'Boy', 'Height', 'mm')}</div>` +
    `<input type="range" data-range="width" min="${C.limits.width[0]}" max="${C.limits.width[1]}" step="1" aria-label="En" data-en-label="Width">` +
    `<p class="note" data-en="The hexagon keeps its proportions. The text is not included in the height.">Altıgenin oranı korunur. Yazı bu boya dahil değildir.</p>` +
    slider('border', 'Kenar genişliği', 'Border width') +
    slider('depth', 'Derinlik', 'Depth') +
    slider('floor', 'Arka taban kalınlığı', 'Back thickness') +
    slider('chamfer', 'Kenar pahı', 'Edge bevel') +
    `<button type="button" class="outline" id="template" data-en="Photo cutting template (STL)">Fotoğraf kesim şablonu (STL)</button>` +
    `<button type="button" class="outline" id="cutter" data-en="Photo cutting template (SVG)">Fotoğraf kesim şablonu (SVG)</button>` +
    `<p class="note" data-en="The STL is a hollow frame to 3D print. Place it on the photo, line up the picture through the opening and cut along the outer edge.">STL, 3B yazıcıda basılan ortası boş bir çerçevedir. Fotoğrafın üstüne koy, kareyi ortasından ayarla, dış kenarından kes.</p></fieldset>` +
    `<fieldset>${head('Neodyum mıknatıs', 'Neodymium magnets')}<div class="chips" id="presets">${[[5, 2], [6, 2], [8, 2], [8, 3], [10, 2], [10, 3], [12, 3]].map((v) => `<button type="button" data-magnet="${v}">${v.join(' × ')}</button>`).join('')}</div>` +
    slider('magnetD', 'Mıknatıs çapı', 'Magnet diameter') +
    slider('magnetH', 'Mıknatıs kalınlığı', 'Magnet thickness') +
    slider('gap', 'Çapa eklenen boşluk', 'Diameter clearance') +
    `<p class="note" id="holeNote"></p><div class="row"><span class="caption" data-en="Number of holes">Delik sayısı</span>${chips('count', C.choices.count.map((v) => [v, v]))}</div>` +
    `<div id="spreadRow">${slider('spread', 'Kenara yakınlık', 'Closeness to edge', '%')}</div>` +
    `<p class="note" data-en="Glue every magnet with the same pole facing out. Small magnets are dangerous if swallowed, so keep loose ones away from children.">Mıknatısları aynı kutup dışa bakacak şekilde yapıştır. Küçük mıknatıslar yutulursa tehlikelidir, çocuklardan uzak tut.</p></fieldset>` +
    `<fieldset>${head('Baskı', 'Printing')}` +
    select('bed', 'Yazıcı tablası', 'Print bed', C.choices.bed.map((v) => `<option value="${v}">${v} × ${v} mm</option>`).join('')) +
    `<div class="row"><span class="caption" data-en="Preview color">Önizleme rengi</span><div class="chips">${[['#ffffff', 'Beyaz', 'White'], ['#2f3437', 'Siyah', 'Black'], ['#efb8c4', 'Pembe', 'Pink'], ['#a9cde3', 'Mavi', 'Blue'], ['#e6c67a', 'Altın', 'Gold'], ['#a8794f', 'Ahşap', 'Wood']].map(([c, a, b]) => `<button type="button" class="swatch" style="--c:${c}" data-set="color" data-value="${c}" title="${a}" data-en-title="${b}"></button>`).join('')}</div></div>` +
    `<p class="note" data-en="Print with the back flat on the bed and no supports. Use 0.2 mm layers and a 0.4 mm nozzle. The photo goes in from the front.">Arka yüzü tablaya gelecek şekilde, desteksiz bas. 0,2 mm katman ve 0,4 mm nozül yeterli. Fotoğraf önden yapıştırılır.</p></fieldset>`;

  const all = (q) => document.querySelectorAll(q);
  function sync() {
    for (const el of all('[data-num]')) if (el !== document.activeElement) el.value = s[el.dataset.num];
    for (const el of all('[data-range]')) {
      const [lo, hi] = [+el.min, +el.max];
      el.value = s[el.dataset.range];
      el.style.setProperty('--p', ((s[el.dataset.range] - lo) / (hi - lo)) * 100 + '%');
    }
    for (const el of all('[data-text]')) if (el.value !== s[el.dataset.text]) el.value = s[el.dataset.text];
    for (const el of all('[data-pick]')) el.value = s[el.dataset.pick];
    const press = (el, on) => {
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', on);
    };
    for (const el of all('[data-set]')) press(el, String(s[el.dataset.set]) === el.dataset.value);
    for (const el of all('[data-magnet]')) press(el, el.dataset.magnet === s.magnetD + ',' + s.magnetH);
    if (document.activeElement !== $('height')) $('height').value = Math.round(s.width * C.COS * 10) / 10;
    $('fit').checked = s.fit;
    $('setRange').hidden = s.mode !== 'set';
    $('spreadRow').hidden = s.count < 2;
    const { hole } = C.plan(s);
    $('holeNote').innerHTML = s.count
      ? `${t('Modeldeki delik:', 'Hole in the model:')} <b>Ø ${num(hole.d, 2)} × ${num(hole.h, 2)} mm</b>`
      : t('Mıknatıs deliği yok.', 'No magnet holes.');
    $('downloadText').textContent =
      s.mode === 'set' ? t(`${C.names(s).length} STL indir (ZIP)`, `Download ${C.names(s).length} STLs (ZIP)`) : t('STL indir', 'Download STL');
  }

  function change(next) {
    const old = JSON.stringify(s);
    s = C.read({ ...s, ...next });
    // Alandan çıkmak gibi bir şey değiştirmeyen olaylar modeli yeniden kurmaz.
    if (JSON.stringify(s) === old) return sync();
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {}
    sync();
    render();
  }
  const pause = () => new Promise((r) => setTimeout(r));
  // Çerçeveler sırayla hesaplanır, yeni bir değişiklik eski işi bırakır.
  async function render() {
    const mine = ++job;
    ready = false;
    $('download').disabled = true;
    if (!M) return;
    await new Promise(requestAnimationFrame);
    if (mine !== job) return;
    const list = C.names(s),
      made = [];
    try {
      for (let i = 0; i < list.length; i++) {
        const r = C.build(M, s, list[i]);
        if (r.error) {
          results = [];
          return report(r);
        }
        made.push(r);
        Sahne.put(i, r, s.color);
        if (!i) {
          Sahne.trim(list.length);
          report(r);
        }
        Sahne.layout();
        await pause();
        if (mine !== job) return;
      }
      results = made;
      ready = true;
      $('download').disabled = false;
      report(made.reduce((a, b) => (b.size[1] > a.size[1] || b.size[0] > a.size[0] ? b : a)), made);
    } catch (e) {
      console.error(e);
      $('notes').innerHTML = `<p class="bad">${t('Model oluşturulamadı. Son ayarı geri al.', 'The model could not be built. Undo the last change.')}</p>`;
    }
  }
  function report(r, list = [r]) {
    const notes = [];
    if (r.error)
      notes.push([
        t('Mıknatıslar bu çerçeveye sığmıyor. Çapı veya sayıyı azalt, ya da çerçeveyi büyüt.', 'The magnets do not fit this frame. Use smaller or fewer magnets, or a larger frame.'),
        1,
      ]);
    else {
      const p = r.plan,
        fits = (z) => z[0] <= s.bed - 6 && z[1] <= s.bed - 6;
      $('facts').innerHTML = [
        [t('Dış ölçü', 'Outer size'), r.size.map((v) => num(v)).join(' × ') + ' mm'],
        [t('Fotoğraf', 'Photo'), p.photo.map((v) => num(v)).join(' × ') + ' mm'],
        [t('Mıknatıs deliği', 'Magnet holes'), p.holes.length ? `${p.holes.length} × Ø ${num(p.hole.d, 2)} mm` : t('Yok', 'None')],
        [
          list.length > 1 ? t('Set ağırlığı', 'Set weight') : t('Ağırlık', 'Weight'),
          '≤ ' + num((list.reduce((m, q) => m + q.volume, 0) * 1.24) / 1000, 0) + ' g PLA',
        ],
      ]
        .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
        .join('');
      if (!fits(r.size)) notes.push([t(`${s.bed} mm tablaya sığmıyor.`, `Too large for a ${s.bed} mm bed.`), 1]);
      const missing = [...new Set(list.flatMap((q) => q.info.missing))].join(' ');
      if (missing) notes.push([t('Bu yazı tipinde olmayan karakterler atlandı: ', 'Characters missing from this font were skipped: ') + missing]);
      if (list.some((q) => q.info.small)) notes.push([t('Yazı 6 mm’den küçük kaldı. Kısalt veya çerçeveyi büyüt.', 'The text is under 6 mm tall. Shorten it or use a larger frame.')]);
      if (p.raised.floor) notes.push([t(`Mıknatıs için taban ${num(p.floor)} mm yapıldı.`, `Back raised to ${num(p.floor)} mm to hold the magnets.`)]);
      if (p.raised.depth) notes.push([t(`Derinlik ${num(p.depth)} mm’ye çıkarıldı.`, `Depth raised to ${num(p.depth)} mm.`)]);
      if (s.mode === 'set' && Math.abs(s.to - s.from) + 1 > C.MAX_SET)
        notes.push([t(`Bir sette en fazla ${C.MAX_SET} çerçeve olur.`, `A set can hold up to ${C.MAX_SET} frames.`)]);
    }
    $('notes').replaceChildren(
      ...notes.map(([m, bad]) => {
        const p = document.createElement('p');
        p.textContent = m;
        if (bad) p.className = 'bad';
        return p;
      }),
    );
  }

  const slug = (v) =>
    v
      .replace(/ı/g, 'i')
      .replace(/♥/g, 'kalp')
      .replace(/★/g, 'yildiz')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  function save(name, data, type) {
    const a = document.createElement('a'),
      url = URL.createObjectURL(new Blob([data], { type }));
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $('toast').textContent = name + t(' indirildi', ' downloaded');
    $('toast').hidden = false;
    clearTimeout(save.timer);
    save.timer = setTimeout(() => ($('toast').hidden = true), 3000);
  }
  const file = (name) => [t('cerceve', 'frame'), slug(name.join(' ')), s.width + 'mm'].filter(Boolean).join('-') + '.stl';
  $('download').onclick = () => {
    if (!ready) return;
    const names = C.names(s);
    if (s.mode === 'single') return save(file(names[0]), C.stl(results[0]), 'model/stl');
    const files = {};
    results.forEach((r, i) => (files[String(i + 1).padStart(2, '0') + '-' + file(names[i])] = C.stl(r)));
    const cut = t('fotograf-kesim-sablonu', 'photo-cutting-template');
    files[cut + '.svg'] = fflate.strToU8(C.cutter(C.plan(s)));
    files[cut + '.stl'] = C.stl(C.template(C.plan(s)));
    save(t('cerceve-seti-', 'frame-set-') + s.width + 'mm.zip', fflate.zipSync(files, { level: 5 }), 'application/zip');
  };
  $('template').onclick = () =>
    save(t('fotograf-kesim-sablonu-', 'photo-cutting-template-') + s.width + 'mm.stl', C.stl(C.template(C.plan(s))), 'model/stl');
  $('cutter').onclick = () =>
    save(t('fotograf-kesim-sablonu-', 'photo-cutting-template-') + s.width + 'mm.svg', C.cutter(C.plan(s)), 'image/svg+xml');

  const form = $('settings');
  form.onsubmit = (e) => e.preventDefault();
  form.addEventListener('input', ({ target: el }) => {
    const d = el.dataset;
    if (d.text) change({ [d.text]: el.value });
    else if (d.range) change({ [d.range]: +el.value });
    else if (el.id === 'fit') change({ fit: el.checked });
    else if (d.pick) change({ [d.pick]: d.pick === 'bed' ? +el.value : el.value });
    else if (el.value !== '' && (d.num || el.id === 'height')) {
      // Yazarken yalnız geçerli aralıktaki sayılar uygulanır, kalanı alandan çıkınca düzelir.
      const key = d.num || 'width',
        v = d.num ? +el.value : +el.value / C.COS,
        [lo, hi] = C.limits[key];
      if (v >= lo && v <= hi) change({ [key]: v });
    }
  });
  form.addEventListener('change', ({ target: el }) => {
    const key = el.dataset.num || (el.id === 'height' && 'width');
    if (!key) return;
    if (el.value !== '') change({ [key]: el.dataset.num ? +el.value : +el.value / C.COS });
    el.blur();
    sync();
  });
  form.addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    const d = el.dataset;
    if (d.magnet) {
      const [magnetD, magnetH] = d.magnet.split(',').map(Number);
      change({ magnetD, magnetH, count: s.count || 4 });
    } else if (d.insert) {
      const input = $(d.insert),
        at = input.selectionStart ?? input.value.length;
      change({ [d.insert]: input.value.slice(0, at) + d.char + input.value.slice(input.selectionEnd ?? at) });
      input.focus();
      input.setSelectionRange(at + 1, at + 1);
    } else if (d.set === 'mode') {
      const next = { mode: d.value };
      // Sette sayı yoksa üst satırdaki sayı, sayı da yoksa satırın kendisi # olur.
      if (d.value === 'set' && !(s.top + s.bottom).includes('#')) next.top = /\d+/.test(s.top) ? s.top.replace(/\d+/, '#') : '#';
      if (d.value === 'single') for (const k of ['top', 'bottom']) next[k] = s[k].replaceAll('#', Math.min(s.from, s.to));
      change(next);
    } else if (d.set === 'color') {
      change({ color: d.value });
    } else if (d.set) change({ [d.set]: C.limits[d.set] || d.set === 'count' ? +d.value : d.value });
    else if (el.id === 'reset') change(C.defaults());
  });
  $('views').onclick = (e) => {
    const v = e.target.dataset.view;
    if (!v) return;
    for (const b of $('views').children) {
      b.classList.toggle('on', b === e.target);
      b.setAttribute('aria-pressed', b === e.target);
    }
    if (M) Sahne.look(v);
  };

  Dil.bindPage(() => {
    document.title = t('Çerçeve Atölyesi', 'Frame Studio');
    sync();
    render();
  });
  document.title = t('Çerçeve Atölyesi', 'Frame Studio');
  sync();
  (async () => {
    try {
      Sahne.start($('canvas'));
      M = await Paket.geometri();
      $('loading').hidden = true;
      render();
    } catch (e) {
      console.error(e);
      $('loading').textContent = t(
        'Önizleme açılamadı. Tarayıcında WebGL ve WebAssembly açık olmalı.',
        'The preview could not start. Your browser needs WebGL and WebAssembly.',
      );
    }
  })();
}
