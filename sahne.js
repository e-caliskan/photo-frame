'use strict';
// Duvara asılı çerçevelerin üç boyutlu önizlemesi
const Sahne = (() => {
  const U = Paket.uc;
  const TINT = ['#f3c6b3', '#bcd9e6', '#f4dd9c', '#c6ddb9', '#dcc6e4', '#f0bcc4'];
  let renderer, scene, camera, controls, wall, light, canvas, white, metal, picture;
  let items = [],
    extent = [100, 100, 10],
    view = 'front',
    queued = false;

  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      renderer.render(scene, camera);
    });
  }
  // Fotoğraf yerini gösteren resim simgesi
  function placeholder() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#00000024';
    g.beginPath();
    g.arc(326, 182, 36, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(0, 512);
    g.lineTo(0, 400);
    g.quadraticCurveTo(120, 250, 220, 320);
    g.quadraticCurveTo(290, 370, 350, 330);
    g.quadraticCurveTo(430, 270, 512, 350);
    g.lineTo(512, 512);
    g.fill();
    const t = new U.CanvasTexture(c);
    t.colorSpace = U.SRGBColorSpace;
    return t;
  }
  function start(el) {
    canvas = el;
    renderer = new U.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = U.PCFSoftShadowMap;
    scene = new U.Scene();
    camera = new U.PerspectiveCamera(28, 1, 1, 20000);
    scene.add(new U.HemisphereLight('#ffffff', '#a8967f', 1.7));
    light = new U.DirectionalLight('#fff8ee', 1.95);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    light.shadow.radius = 5;
    scene.add(light, light.target);
    const rear = new U.DirectionalLight('#ffffff', 1.6);
    rear.position.set(-300, 500, -600);
    scene.add(rear);
    wall = new U.Mesh(new U.PlaneGeometry(1, 1), new U.ShadowMaterial({ opacity: 0.3, color: '#3a2510' }));
    wall.receiveShadow = true;
    wall.position.z = -0.3;
    scene.add(wall);
    white = new U.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62 });
    metal = new U.MeshBasicMaterial({ color: '#06675b' });
    picture = placeholder();
    controls = new U.OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.addEventListener('change', draw);
    new ResizeObserver(() => resize()).observe(canvas.parentElement);
    resize();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    layout(true);
  }
  function part(r, i, color) {
    const flat = new U.BufferGeometry();
    flat.setAttribute('position', new U.BufferAttribute(r.pos, 3));
    flat.setIndex(new U.BufferAttribute(r.tri, 1));
    const geo = U.toCreasedNormals(flat, 0.6);
    const g = new U.Group();
    const body = new U.Mesh(geo, white);
    body.castShadow = body.receiveShadow = true;
    white.color.set(color);
    g.add(body);
    const photo = new U.Mesh(
      new U.CircleGeometry(r.plan.photo[0] / 2, 6),
      new U.MeshStandardMaterial({ color: TINT[i % TINT.length], map: picture, roughness: 0.5 }),
    );
    photo.position.z = r.plan.floor + 0.15;
    photo.receiveShadow = true;
    g.add(photo);
    // Arkadan bakınca delikler seçilsin
    for (const [x, y] of r.plan.holes) {
      const disc = new U.Mesh(new U.CircleGeometry(r.plan.hole.d / 2 - 0.05, 48), metal);
      disc.rotation.y = Math.PI;
      disc.position.set(x, y, r.plan.hole.h - 0.03);
      g.add(disc);
    }
    g.userData = r;
    return g;
  }
  const free = (g) => {
    scene.remove(g);
    g.children.forEach((m) => {
      m.geometry.dispose();
      if (m.material !== white && m.material !== metal) m.material.dispose();
    });
  };
  function put(i, r, color) {
    if (items[i]) free(items[i]);
    items[i] = part(r, i, color);
    scene.add(items[i]);
  }
  function trim(n) {
    items.splice(n).forEach(free);
  }
  function paint(color) {
    white.color.set(color);
    draw();
  }
  // Seti duvarın oranına en iyi oturan satır ve sütunlara dizer.
  function layout(aim) {
    const list = items.filter(Boolean);
    if (!list.length) return draw();
    const box = (f) => Math.max(...list.map((g) => f(g.userData.box)));
    const x = Math.max(box((b) => b.max[0]), box((b) => -b.min[0])) * 2,
      top = box((b) => b.max[1]),
      low = box((b) => -b.min[1]),
      z = box((b) => b.max[2]);
    const gap = list.length > 1 ? x * 0.16 : 0,
      cw = x + gap,
      ch = top + low + gap;
    let cols = 1,
      best = 0;
    for (let c = 1; c <= list.length; c++) {
      const rows = Math.ceil(list.length / c),
        fit = Math.min(camera.aspect / (c * cw), 1 / (rows * ch)) * (list.length % c ? 0.86 : 1);
      if (fit > best) (best = fit), (cols = c);
    }
    const rows = Math.ceil(list.length / cols);
    list.forEach((g, i) => {
      const row = Math.floor(i / cols),
        n = row === rows - 1 ? list.length - row * cols : cols;
      g.position.set(((i % cols) - (n - 1) / 2) * cw, ((rows - 1) / 2 - row) * ch + (low - top) / 2, 0);
    });
    const next = [cols * cw, rows * ch, z];
    const moved = next.some((v, i) => Math.abs(v - extent[i]) > 0.5);
    extent = next;
    const L = Math.hypot(next[0], next[1]);
    wall.scale.set(L * 30, L * 30, 1);
    light.position.set(-L * 0.45, L * 0.8, L * 1.1);
    Object.assign(light.shadow.camera, { left: -L * 0.7, right: L * 0.7, top: L * 0.7, bottom: -L * 0.7, near: 1, far: L * 3 });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.normalBias = L / 450;
    light.shadow.bias = -0.0004;
    if (aim || moved) look();
    draw();
  }
  function look(name = view) {
    view = name;
    const [w, h, z] = extent,
      tan = Math.tan((camera.fov * Math.PI) / 360);
    // Üstteki düğmelere ve alttaki nota yer kalsın
    const px = canvas.parentElement.clientHeight,
      room = Math.max(0.6, 1 - 130 / px);
    const d = Math.max(h / room, (w * 1.12) / camera.aspect) / (2 * tan) + z;
    const [ax, ay] = { front: [0, 0], angle: [-0.72, 0.3], back: [Math.PI - 0.22, 0.12] }[view];
    const side = Math.max(1, view === 'front' ? 1 : 1.04);
    controls.target.set(0, 0, z / 2);
    camera.position.set(
      Math.sin(ax) * Math.cos(ay) * d * side,
      Math.sin(ay) * d * side,
      z / 2 + Math.cos(ax) * Math.cos(ay) * d * side,
    );
    camera.near = d / 50;
    camera.far = d * 40;
    camera.updateProjectionMatrix();
    controls.minDistance = d * 0.2;
    controls.maxDistance = d * 2.5;
    controls.update();
    draw();
  }
  return { start, put, trim, paint, layout, look };
})();
