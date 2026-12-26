import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadParts, Bike, makeScene, placeCamera, sketchView, SKETCH, ease, DEFAULT_LOOK } from './bike.js';
import { PROCESS, PARTS, MADE, METHODS, TESTS, PRESETS, SWATCHES } from './content.js';
import { electronics } from './electronics.js';
import { secondDesign } from './second.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
electronics();
{ // the menu: groups open on click (or hover, see site.css), and the chapter in view is marked
  const btn = $('menuBtn'), groups = [...document.querySelectorAll('#menu .grp')], links = [...document.querySelectorAll('#menu a')];
  const shut = () => { groups.forEach(g => g.firstElementChild.setAttribute('aria-expanded', false)); };
  const all = on => { btn.setAttribute('aria-expanded', on); if (!on) shut(); };
  const phone = matchMedia('(max-width:860px)'), order = () => groups.forEach(g => { g.firstElementChild.tabIndex = phone.matches ? -1 : 0; }); phone.addEventListener('change', order); order();
  btn.onclick = () => all(btn.getAttribute('aria-expanded') !== 'true');
  groups.forEach(g => { const b = g.firstElementChild; b.onclick = () => { const on = b.getAttribute('aria-expanded') !== 'true'; shut(); b.setAttribute('aria-expanded', on); }; });
  links.forEach(a => a.addEventListener('click', () => { all(false); a.blur(); const m = $('menu'); m.classList.add('gone'); setTimeout(() => m.classList.remove('gone'), 500); }));
  addEventListener('pointerdown', e => { if (!e.target.closest('nav')) all(false); });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; const g = document.activeElement?.closest('.grp'); const open = btn.getAttribute('aria-expanded') === 'true'; all(false); if (open) btn.focus(); else g?.firstElementChild.focus(); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; let name = 'Chapters';
    links.forEach(a => { const on = a.hash === '#' + e.target.id; if (on) { a.setAttribute('aria-current', 'true'); name = a.lastChild.textContent; } else a.removeAttribute('aria-current'); });
    groups.forEach(g => g.classList.toggle('on', !!g.querySelector('[aria-current]'))); $('here').textContent = name; }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section').forEach(s => io.observe(s));
}
{ // the editor recording and its list of steps
  const v = $('editor'), steps = [...$('chap').querySelectorAll('button')]; if (calm) { v.autoplay = false; v.pause(); }
  const mark = () => { let now = steps[0]; steps.forEach(b => { if (v.currentTime >= b.dataset.t - .05) now = b; }); steps.forEach(b => b === now ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); };
  const go = s => { v.currentTime = s; mark(); v.play().catch(() => {}); };
  steps.forEach(b => b.onclick = async () => { const s = +b.dataset.t + .02;
    const landed = new Promise(r => v.addEventListener('seeked', r, { once: true })); go(s); await landed;
    if (Math.abs(v.currentTime - s) > 1 && !v.src) { // this host cannot send part of a file, so load it whole, once
      v.src = URL.createObjectURL(await (await fetch('media/editor.mp4')).blob()); await new Promise(r => v.addEventListener('loadedmetadata', r, { once: true })); go(s); } });
  ['timeupdate', 'seeked'].forEach(e => v.addEventListener(e, mark)); mark();
}
const fillTrack = r => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');
document.querySelectorAll('input[type=range]').forEach(r => { fillTrack(r); r.addEventListener('input', () => fillTrack(r)); });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* ---------- colors: kept in the link, so a look can be shared ---------- */
const KEYS = ['shell', 'accent', 'trim', 'metal'];
const readLook = s => { const m = /^#?look-([0-9a-f]{6})-([0-9a-f]{6})-([0-9a-f]{6})-([0-9a-f]{6})$/.exec(s || ''); return m && Object.fromEntries(KEYS.map((k, i) => [k, '#' + m[i + 1]])); };
const lookId = l => 'look-' + KEYS.map(k => l[k].slice(1)).join('-');
let saved = null; try { saved = localStorage.getItem('unicycle-look'); } catch {}
const linked = readLook(location.hash);
let look = linked || readLook(saved) || { ...DEFAULT_LOOK };

/* ---------- one canvas draws every 3D view on the page ---------- */
const canvas = $('gl'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false }); }
catch { document.body.prepend(el('p', { id: 'nogl', textContent: 'This browser cannot show the 3D views. The film and the text still work.' })); }
if (renderer) start().catch(e => { console.error(e); document.body.prepend(el('p', { id: 'nogl', textContent: 'The 3D model did not load. Open the site through a web server, not as a file, then reload.' })); });

async function start() {
  renderer.setScissorTest(true); renderer.toneMapping = THREE.NeutralToneMapping; renderer.localClippingEnabled = true; renderer.setClearColor(0, 0);
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const [parts, story, stress] = await Promise.all([loadParts(), fetch('data/story.json').then(r => r.json()), loadStress()]);
  const scene = makeScene(renderer, env), bike = new Bike(parts), shadow = scene.userData.shadow; scene.add(bike.root); bike.setLook(look);
  const bench = makeScene(renderer, env); bench.userData.shadow.visible = false;
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 200), views = [];
  let needs = true; const redraw = () => { needs = true; };

  // A view is a place on the page with its own camera. `draw(t, dt)` poses the model; it returns true while it is moving.
  function view(id, c, draw, more = {}) {
    const v = { el: $(id), yaw: 0, pitch: .2, dist: 11, target: [0, 2.45, 0], ...c, draw, turned: 0, ...more }; views.push(v);
    let p = null;
    v.el.addEventListener('pointerdown', e => { if (e.target.closest('button,#card')) return; p = [e.clientX, e.clientY, 0]; v.el.setPointerCapture(e.pointerId); });
    v.el.addEventListener('pointermove', e => { if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[2] += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
      v.yaw -= dx * .008; v.pitch = Math.max(-.12, Math.min(1.35, v.pitch + dy * .006)); v.turned = performance.now(); redraw(); });
    v.el.addEventListener('pointerup', e => { if (p && p[2] < 8 && v.tap) v.tap(e); p = null; }); v.el.addEventListener('pointercancel', () => { p = null; });
    v.el.tabIndex = 0;
    v.el.addEventListener('keydown', e => { const d = { ArrowLeft: .15, ArrowRight: -.15 }[e.key]; if (!d || e.target !== v.el) return; e.preventDefault(); v.yaw += d; v.turned = performance.now(); redraw(); });
    return v;
  }
  const paint = (s, v, aspect) => { placeCamera(cam, v, aspect); renderer.render(s, cam); };
  const idleTurn = (v, dt, speed) => { if (!calm && performance.now() - v.turned > 2500) v.yaw += dt * speed; return !calm; };

  /* 1. Opening: the line drawing turns into the product once, when the page loads */
  let opened = calm ? 9 : 0;
  view('vHero', { yaw: .72, pitch: .16, dist: 11.4 }, function (t, dt, a, box) {
    const m = idleTurn(this, dt, .1); opened += dt; const f = ease((opened - 1.3) / 1.6), x = Math.round(box.w * (1 - f));
    if (x < box.w) { renderer.setScissor(box.x + x, box.y, box.w - x, box.h); bike.pose({}); paint(scene, this, a); }
    if (x > 0) { shadow.visible = false; renderer.setScissor(box.x, box.y, x, box.h); bike.pose({ style: 'sketch' }); paint(scene, this, a); shadow.visible = true; }
    return m || opened < 3;
  });

  /* 2. Sketch to object: two stages, one wiping over the other */
  const proc = $('proc'), tabs = $('procTabs'); let shown = +proc.value, target = shown;
  PROCESS.forEach((s, i) => tabs.append(el('button', { textContent: s.name, onclick: () => { target = i; } })));
  const procUI = () => { const i = Math.min(4, Math.round(shown)); [...tabs.children].forEach((b, k) => b.setAttribute('aria-current', k === i));
    const [h, p] = $('procText').children; if (h.textContent !== PROCESS[i].title) { h.textContent = PROCESS[i].title; p.textContent = PROCESS[i].text; } };
  proc.addEventListener('input', () => { shown = target = +proc.value; procUI(); redraw(); }); procUI();
  // While the sketch is in the picture, the camera matches its angle, size and place.
  view('vProcess', { yaw: -.85, pitch: .14 }, function (t, dt, a, box) {
    const d = target - shown; if (Math.abs(d) > .003) { shown += calm ? d : Math.sign(d) * Math.min(Math.abs(d), dt * 1.2); proc.value = shown; fillTrack(proc); procUI(); }
    const i = Math.min(3, Math.floor(shown)), f = shown - i, x = Math.round(box.w * (1 - f));
    const line = $('wipe'); line.style.left = (1 - f) * 100 + '%'; line.hidden = f < .004 || f > .996;
    const photo = $('photo'); photo.hidden = i > 0; photo.style.clipPath = `inset(0 ${f * 100}% 0 0)`;
    const see = sketchView({ yaw: this.yaw, pitch: this.pitch, dist: 11.2 * Math.max(1, 1.15 / a), target: this.target }, 1 - ease(shown - 1), box.w, box.h, Math.max(box.w / SKETCH.w, box.h / SKETCH.h));
    shadow.visible = false;
    if (x > 0 && i > 0) { renderer.setScissor(box.x, box.y, x, box.h); bike.pose({ style: PROCESS[i].style }); paint(scene, see, a); }
    if (x < box.w) { renderer.setScissor(box.x + x, box.y, box.w - x, box.h); bike.pose({ style: PROCESS[i + 1].style }); paint(scene, see, a); }
    shadow.visible = true; return Math.abs(d) > .003;
  });
  // The first time it scrolls into view, the drawing starts to turn into the model by itself.
  const once = new IntersectionObserver(e => { if (e[0].isIntersecting) { once.disconnect(); if (!calm && shown === 0) setTimeout(() => { if (target === 0) { target = .55; redraw(); } }, 700); } }, { threshold: .7 }); once.observe($('vProcess'));

  /* 3. Exploded view */
  let boom = 0, picked = null, xray = false; const ex = $('explode'), ray = new THREE.Raycaster();
  const exUI = () => { $('explodeOut').textContent = Math.round(ex.value * 100) + '%'; }; exUI();
  ex.addEventListener('input', () => { exUI(); redraw(); });
  const poseAnatomy = () => bike.pose({ explode: boom, style: xray ? 'xray' : 'final', ghost: picked && (n => !picked.m.test(n)) });
  const anat = view('vAnatomy', { yaw: .78, pitch: .26, dist: 11 }, function (t, dt, a) {
    const d = ex.value - boom; boom = Math.abs(d) < .002 || calm ? +ex.value : boom + d * Math.min(1, dt * 7);
    poseAnatomy(); this.dist = 11.5 + boom * 8.5; this.target = [0, 2.45 + boom * .35, 0];
    shadow.scale.set(1 + boom * 1.6, 1, 1); paint(scene, this, a); shadow.scale.set(1, 1, 1); return Math.abs(d) >= .002;
  }, { tap(e) {
    const r = this.el.getBoundingClientRect(); poseAnatomy(); placeCamera(cam, this, r.width / r.height); cam.updateMatrixWorld();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    const list = [...bike.parts.values()].filter(m => m.visible && !(xray && !picked && m.material === bike.mats.ghost));
    const hit = ray.intersectObjects(list, false)[0]; choose(hit ? PARTS.find(p => p.m.test(hit.object.name)) : null);
  } });
  function choose(p) {
    picked = p; $('card').hidden = !p; document.querySelectorAll('#partList button').forEach(b => b.setAttribute('aria-current', b.dataset.k === p?.k));
    if (p) { const c = $('card'); c.querySelector('h3').textContent = p.name; c.querySelector('p').textContent = p.text;
      const rows = [['Material', p.mat], ['Made by', p.how], ['Mass', p.g < 1000 ? p.g + ' g' : (p.g / 1000).toFixed(1) + ' kg']];
      c.querySelector('dl').replaceChildren(...rows.map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })))); }
    redraw();
  }
  $('cardX').onclick = () => choose(null);
  $('xray').onclick = e => { xray = !xray; e.target.setAttribute('aria-pressed', xray); if (xray) { ex.value = 0; } else ex.value = .85; fillTrack(ex); exUI(); redraw(); };
  for (const s of [...new Set(PARTS.map(p => p.sys))]) $('partList').append(el('div', {}, el('h3', { textContent: s }), ...PARTS.filter(p => p.sys === s).map(p => {
    const b = el('button', { textContent: p.name, onclick: () => { choose(p); $('vAnatomy').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); } }); b.dataset.k = p.k; return b; })));

  /* 4. Assembly */
  const S = story.steps; let step = 0, st = 0, playing = false, seenBuild = false, zoom = null;
  const small = n => /screw|bolt|seam|clip|washer|grommet|valve/.test(n);
  S.forEach((s, i) => $('bDots').append(el('li', {}, el('button', { title: s.title, ariaLabel: `Step ${i + 1}: ${s.title}`, onclick: () => go(i) }))));
  function go(i, keep) { step = Math.max(0, Math.min(S.length - 1, i)); st = calm ? 99 : 0; if (!keep) play(false); buildUI(); redraw(); }
  function play(on) { playing = on; $('bPlay').setAttribute('aria-pressed', on); $('bPlay').textContent = on ? 'Pause' : 'Play all'; if (on && step === S.length - 1) go(0, true); redraw(); }
  function buildUI() { const s = S[step]; $('bCount').textContent = `Step ${step + 1} of ${S.length}`; const [, h, p] = $('bText').children; h.textContent = s.title; p.textContent = s.note;
    $('bPrev').disabled = !step; $('bNext').disabled = step === S.length - 1; [...$('bDots').children].forEach((d, k) => { d.firstChild.className = k <= step ? 'on' : ''; }); }
  $('bPrev').onclick = () => go(step - 1); $('bNext').onclick = () => go(step + 1); $('bPlay').onclick = () => play(!playing); buildUI();
  const poseStep = (n, t) => { // t in seconds since the step began
    const on = new Set(), move = new Map(), now = [];
    for (let i = 0; i < n; i++) for (const m of S[i].moves) m.p.forEach(x => on.add(x));
    const M = S[n].moves, gap = Math.min(.75, 2.4 / M.length);
    M.forEach((m, i) => { const q = (t - i * gap) / 1.05; if (q < 0) return; const k = 1 - ease(q);
      m.p.forEach(x => { on.add(x); if (q < 1.25) now.push(x); const r = small(x) ? 130 : 330; move.set(x, m.d.map(v => v * r * k)); }); });
    return { on, move, now, length: (M.length - 1) * gap + 1.3 };
  };
  view('vBuild', { yaw: .8, pitch: .24, dist: 9 }, function (t, dt, a) {
    if (!seenBuild) { seenBuild = true; st = calm ? 99 : 0; } st += dt;
    const p = poseStep(step, st); bike.pose({ only: n => p.on.has(n), move: p.move });
    const b = bike.box(n => p.on.has(n)), c = b.getCenter(new THREE.Vector3()), s = Math.max(3.1, b.getSize(new THREE.Vector3()).length());
    const want = [c.x * .5, c.y, c.z * .5, Math.min(12.5, s * 1.62)]; const e = zoom ? Math.min(1, dt * 3) : 1; zoom = zoom ? zoom.map((z, i) => z + (want[i] - z) * e) : want;
    this.target = zoom.slice(0, 3); this.dist = zoom[3]; shadow.visible = step > 3; paint(scene, this, a); shadow.visible = true;
    const busy = st < Math.max(p.length, 2) + .6; if (playing && st > Math.max(p.length + 1.1, 2.6)) step < S.length - 1 ? go(step + 1, true) : play(false);
    return busy || playing;
  });

  /* 5. Production */
  const made = story.made.map(m => ({ ...m, k: m.parts[0] })), rig = new THREE.Group(), geos = Object.fromEntries(parts.map(p => [p.name, p.geometry])); bench.add(rig);
  let job = made.find(m => m.k === 'shell') || made[0], ji = 0, jt = 0, shop = null;
  made.forEach(m => $('mPick').append(el('button', { textContent: MADE[m.k][0], onclick: () => pickJob(m) })));
  function pickJob(m) { job = m; const [name, , mat] = MADE[m.k]; $('mName').textContent = name; $('mMeta').textContent = mat;
    [...$('mPick').children].forEach((b, i) => b.setAttribute('aria-pressed', made[i] === m));
    $('mSteps').replaceChildren(...m.steps.map((s, i) => { const b = el('button', { onclick: () => jobStep(i) }, el('b', { textContent: s.title }), el('small', { textContent: s.note || (METHODS[s.by] || '') })); return el('li', {}, b); })); jobStep(0); }
  function jobStep(i) { ji = i; jt = 0; [...$('mSteps').children].forEach((l, k) => l.firstChild.setAttribute('aria-current', k === i)); shop = null; redraw(); }
  function setUp() { // builds the little workshop for one process step
    rig.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); rig.clear();
    const s = job.steps[ji], [, names, , finish] = MADE[job.k], box = new THREE.Box3(); names.forEach(n => box.union(geos[n].boundingBox));
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), k = 3.5 / size.length();
    const frame = new THREE.Group(); frame.rotation.x = -Math.PI / 2; frame.scale.setScalar(k); rig.add(frame); const spin = new THREE.Group(); frame.add(spin);
    const raw = /aluminum/.test(MADE[job.k][2]) ? '#c3c7cc' : /steel/.test(MADE[job.k][2]) ? '#8d9096' : /^#/.test(finish) ? finish : '#d9d6cf';
    const col = /^#/.test(finish) ? finish : look[finish], metal = /aluminum|steel/.test(MADE[job.k][2]);
    const clip = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), anti = clip.clone();
    const mat = (color, planes) => new THREE.MeshStandardMaterial({ color, roughness: metal ? .38 : .5, metalness: metal && color !== '#2b2d31' ? .7 : 0, side: THREE.DoubleSide, clippingPlanes: planes });
    const isCoat = s.by === 'coat', last = !job.steps.slice(0, ji + 1).some(q => q.by === 'coat') ;
    const A = names.map(n => { const m = new THREE.Mesh(geos[n], mat(isCoat ? col : raw, /mill|turn|extrude|cut|coat/.test(s.by) ? [clip] : [])); m.position.copy(c).negate(); spin.add(m); return m; });
    if (isCoat) names.forEach(n => { const m = new THREE.Mesh(geos[n], mat(raw === col ? '#8b8f94' : raw, [anti])); m.position.copy(c).negate(); spin.add(m); });
    const ghost = new THREE.MeshStandardMaterial({ color: '#1b5cf5', transparent: true, opacity: .2, roughness: .3, side: THREE.DoubleSide, depthWrite: false });
    const own = (g, m, p = frame) => { const o = new THREE.Mesh(g, m); o.userData.own = true; p.add(o); return o; };
    const sign = s.dir?.[0] === '-' ? -1 : 1, axis = s.by === 'extrude' ? 'y' : isCoat || s.by === 'cut' ? 'z' : s.dir?.[1] || 'x';
    const n = new THREE.Vector3(); n[axis] = sign; const half = size[axis] / 2, w = { s, n, half, clip, anti, frame, spin, A, size, k, axis, sign };
    const tool = new THREE.MeshStandardMaterial({ color: '#1b5cf5', roughness: .35, metalness: .3 });
    const along = o => o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    const L = size.length();
    if (s.by === 'mold') { const d = size.clone().multiplyScalar(1.12).addScalar(8); d[axis] = half * 1.06 + 4; w.halves = [1, -1].map(() => own(new THREE.BoxGeometry(d.x, d.y, d.z), ghost)); w.gap = d[axis] / 2; }
    if (s.by === 'mill' || s.by === 'turn') { const g = s.by === 'turn' ? new THREE.CylinderGeometry(Math.max(size.y, size.z) / 2 * 1.03, Math.max(size.y, size.z) / 2 * 1.03, size.x, 64).rotateZ(Math.PI / 2) : new THREE.BoxGeometry(size.x * 1.03, size.y * 1.03, size.z * 1.03);
      w.stock = own(g, new THREE.MeshStandardMaterial({ color: '#aeb3b8', roughness: .5, metalness: .5, transparent: true, opacity: .5, depthWrite: false, clippingPlanes: [anti] }), spin);
      const g2 = new THREE.CylinderGeometry(L * .03, L * .03, L * .3, 24); g2.translate(0, L * .15, 0); w.cutter = own(g2, tool); along(w.cutter); }
    if (s.by === 'thread') { const g = new THREE.CylinderGeometry(L * .012, L * .012, L * .26, 16); g.translate(0, L * .13, 0); w.cutter = own(g, tool); n.set(1, 0, 0); along(w.cutter);
      w.holes = job.k === 'hub' ? [...Array(10)].map((_, i) => [29, 102 * Math.cos(i * Math.PI / 5), 197 + 102 * Math.sin(i * Math.PI / 5)]) : [[56, -77, 187], [56, 77, 187], [56, 77, 286], [56, -77, 286]]; w.c = c; }
    if (s.by === 'extrude') own(new THREE.BoxGeometry(size.x * 1.5, 14, size.z * 2.2), tool).position.y = half + 10;
    if (s.by === 'cut' || isCoat) w.sheet = own(new THREE.BoxGeometry(size.x * 1.15 + 6, size.y * 1.15 + 6, L * .006), new THREE.MeshBasicMaterial({ color: isCoat ? col : '#1b5cf5', transparent: true, opacity: isCoat ? .35 : .8, depthWrite: false }));
    if (s.by === 'weld') { w.spark = own(new THREE.SphereGeometry(L * .022, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); w.c = c; }
    if (s.by === 'bend') { const g = geos.handle.clone(); A[0].geometry = g; w.base = geos.handle.attributes.position.array; w.g = g; }
    return w;
  }
  const P = new THREE.Vector3();
  function runShop(w, t) { // t runs 0..1, then rests
    const q = ease(t); w.frame.updateMatrixWorld(true);
    // clipping planes live in world space: turn the CAD axis into a world direction
    const nw = w.n.clone().transformDirection(w.frame.matrixWorld), level = (w.half * 1.04 - 2 * w.half * 1.08 * q) * w.k;
    w.clip.set(nw, -level); w.anti.set(nw.clone().negate(), level);
    const at = w.n.clone().multiplyScalar(level / w.k), side = Math.sin(t * 40) * .42;
    if (w.halves) { const open = t < .3 ? 1 - ease(t / .3) : t < .55 ? 0 : ease((t - .55) / .45); w.halves.forEach((h, i) => { h.position.copy(w.n).multiplyScalar((i ? -1 : 1) * (w.gap + w.half * 1.7 * open + w.size.length() * .12 * open)); }); w.A.forEach(m => { m.visible = t > .36; }); }
    if (w.cutter && !w.holes) { P.set(0, 0, 0); const o = ['x', 'y', 'z'].filter(a => a !== w.axis); if (w.s.by === 'turn') P[o[1]] = w.size[o[1]] / 2; else { P[o[0]] = side * w.size[o[0]]; P[o[1]] = Math.cos(t * 27) * .4 * w.size[o[1]]; } w.cutter.position.copy(at).add(P); w.cutter.visible = t < .98; w.stock.visible = t < .93; }
    if (w.s.by === 'turn') w.spin.rotation.x = t * 40 * (t < 1 ? 1 : 0);
    if (w.holes) { const i = Math.min(w.holes.length - 1, Math.floor(t * w.holes.length)), f = t * w.holes.length - i, h = w.holes[i]; w.cutter.position.set(h[0] - w.c.x + 40 * Math.abs(Math.cos(Math.min(1, f) * Math.PI)), h[1] - w.c.y, h[2] - w.c.z); }
    if (w.sheet) { w.sheet.position.copy(at); w.sheet.visible = t < .98; }
    if (w.spark) { w.spark.position.set(-30 + 88 * q - w.c.x, 120 - w.c.y, 352 - w.c.z).multiplyScalar(.9); w.spark.scale.setScalar(.6 + Math.abs(Math.sin(t * 90)) * .9); w.spark.visible = t < .98; }
    if (w.g) { const R = 243, cy = -25, cz = 235, c = Math.max(.001, q), B = w.base, O = w.g.attributes.position; // same bend, eased from a straight tube
      for (let i = 0; i < O.count; i++) { const y = B[i * 3 + 1] - cy, z = B[i * 3 + 2] - cz, r = Math.hypot(y, z), a = Math.atan2(z, -y), rr = R / c, b = a * c; O.setXYZ(i, B[i * 3], cy - R + rr - (rr + r - R) * Math.cos(b), cz + (rr + r - R) * Math.sin(b)); }
      O.needsUpdate = true; }
  }
  view('vMake', { yaw: .85, pitch: .3, dist: 8.4, target: [0, 0, 0] }, function (t, dt, a) {
    if (!shop) shop = setUp(); jt += dt; const T = jt % 5.2 / 3.7, p = calm ? 1 : Math.min(1, T); runShop(shop, p); paint(bench, this, a); return !calm;
  });
  pickJob(job);

  /* 6. Tests */
  const RAMP = [[0, '#cfd4d9'], [.28, '#fbe58f'], [.55, '#f59a3c'], [.8, '#dd3a1f'], [1, '#8e0b1c']].map(([p, c]) => [p, new THREE.Color(c)]);
  const LUT = [...Array(256)].map((_, i) => { const x = i / 255; let k = 0; while (k < 3 && x > RAMP[k + 1][0]) k++; const c = RAMP[k][1].clone().lerp(RAMP[k + 1][1], (x - RAMP[k][0]) / (RAMP[k + 1][0] - RAMP[k][0])); return [c.r, c.g, c.b]; });
  const lab = makeScene(renderer, env); lab.userData.shadow.visible = false; const table = new THREE.Group(); table.rotation.x = -Math.PI / 2; table.scale.setScalar(.01); lab.add(table);
  const hot = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide }), arrow = new THREE.Group(), white = new THREE.MeshBasicMaterial({ color: '#1b5cf5' });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(9, 20, 24).rotateX(-Math.PI / 2).translate(0, 0, 10), white), shaft = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 1, 16).rotateX(Math.PI / 2).translate(0, 0, .5), white); shaft.position.z = 19; arrow.add(tip, shaft); table.add(arrow);
  const PUSH = { frame: [118, 0, 122], axle: [63, 0, 213], pedal: [183, 0, 120] };
  const specimen = {}; for (const s of stress) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s.p.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(s.p.length), 3)); g.setIndex(new THREE.BufferAttribute(s.i, 1)); g.computeVertexNormals(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, hot); m.position.set(...TESTS[s.id].at); m.visible = false; m.frustumCulled = false; table.add(m); specimen[s.id] = { ...s, mesh: m, T: TESTS[s.id] }; }
  let cur = null, mat = 0, felt = 0, wasGhost = null; const load = $('load');
  const vt = view('vTest', { yaw: 1, pitch: .2, dist: 6 }, function (t, dt, a) {
    const d = load.value - felt; felt = Math.abs(d) < .004 * load.max || calm ? +load.value : felt + d * Math.min(1, dt * 6);
    const { p, m, s, T, mesh } = cur, peak = T.peak, O = mesh.geometry.attributes.position.array, C = mesh.geometry.attributes.color.array, f = felt * T.draw, g = felt * peak / (T.alt[mat][1] / 1.5) * 255;
    for (let i = 0; i < p.length; i++) O[i] = p[i] + m[i] * f;
    for (let i = 0; i < s.length; i++) { const c = LUT[Math.min(255, s[i] * g | 0)]; C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; }
    mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.color.needsUpdate = true;
    shaft.scale.z = 6 + 62 * Math.sqrt(felt / load.max); arrow.visible = felt > .01;
    const ghost = $('tGhost').checked; if (ghost !== wasGhost) { wasGhost = ghost; this.dist = ghost ? 12 : cur.fit; this.target = ghost ? [0, 2.45, 0] : cur.mid; }
    paint(lab, this, a);
    if (ghost) { renderer.autoClear = false; bike.pose({ ghost: () => true }); shadow.visible = false; paint(scene, this, a); shadow.visible = true; renderer.autoClear = true; }
    return Math.abs(d) >= .004 * load.max;
  });
  function testUI() { const { T, maxMove } = cur, v = +load.value, [, yieldAt, extra] = T.alt[mat]; $('loadOut').textContent = Math.round(T.n * v).toLocaleString('en') + ' N, ' + (T.n * v / 981).toFixed(1) + ' × a 100 kg rider';
    const F = v ? yieldAt / (T.peak * v) : Infinity, stiff = yieldAt === 415 || yieldAt === 205 ? 205 : 70, own = T.alt[0][1] === 415 ? 205 : 70, mm = maxMove * v * own / stiff;
    $('tSf').textContent = v ? (F > 99 ? '99+' : F.toFixed(1)) : '–'; $('tStress').textContent = Math.round(T.peak * v) + ' MPa'; $('tMove').textContent = (mm < .1 ? mm.toFixed(3) : mm.toFixed(1)) + ' mm'; $('tYield').textContent = yieldAt + ' MPa';
    $('verdict').textContent = (!v ? 'No load.' : F < 1 ? 'Past the limit: the metal would bend and stay bent.' : F < 1.5 ? 'Not bent yet, but below the target of 1.5.' : v > .97 && v < 1.03 ? 'An estimated pass at the landing load.' : 'Above the target of 1.5.') + (extra ? ' ' + extra : ''); }
  load.addEventListener('input', () => { testUI(); redraw(); }); $('tGhost').addEventListener('change', redraw);
  function pickTest(k) { cur = specimen[k]; for (const s of Object.values(specimen)) s.mesh.visible = s === cur; const T = cur.T; mat = 0; $('tAlt').replaceChildren(...(T.alt.length > 1 ? T.alt.map(([n], i) => el('button', { textContent: n, ariaPressed: String(!i), onclick: () => { mat = i; [...$('tAlt').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); testUI(); redraw(); } })) : [])); load.max = T.max; load.step = .01; load.value = 1; fillTrack(load); felt = 0; $('tAbout').textContent = T.text;
    [...$('tPick').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); const b = cur.mesh.geometry.boundingBox, c = b.getCenter(new THREE.Vector3()).add(cur.mesh.position), z = b.getSize(new THREE.Vector3());
    cur.mid = [c.x / 100, c.z / 100 + .15, -c.y / 100]; cur.fit = z.length() / 100 * 2.5; vt.yaw = T.yaw; vt.pitch = T.pitch; wasGhost = null; arrow.position.set(...PUSH[k]); testUI(); redraw(); }
  Object.entries(TESTS).forEach(([k, T]) => { const b = el('button', { textContent: T.name, onclick: () => pickTest(k) }); b.dataset.k = k; $('tPick').append(b); }); pickTest('frame');

  /* 7. In use */
  const use = { roll: !calm, fold: false, light: false, f: 0, spin: 0 }; const sp = $('speed'), ri = $('rider');
  for (const [id, k] of [['uRoll', 'roll'], ['uFold', 'fold'], ['uLight', 'light']]) { $(id).setAttribute('aria-pressed', use[k]); $(id).onclick = e => { use[k] = !use[k]; if (k === 'fold' && use.fold) { use.roll = false; $('uRoll').setAttribute('aria-pressed', false); } if (k === 'roll' && use.roll) { use.fold = false; $('uFold').setAttribute('aria-pressed', false); } e.target.setAttribute('aria-pressed', use[k]); redraw(); }; }
  const useUI = () => { const v = sp.value / 3.6, m = +ri.value + 21.5, W = (.02 * m * 9.81 * v + .5 * 1.2 * .6 * v ** 3) / .75 + 15; $('speedOut').textContent = sp.value + ' km/h'; $('riderOut').textContent = ri.value + ' kg'; $('range').textContent = Math.round(400 * .85 / W * sp.value) + ' km'; };
  sp.addEventListener('input', useUI); ri.addEventListener('input', useUI); useUI();
  view('vUse', { yaw: .95, pitch: .13, dist: 11.8 }, function (t, dt, a) {
    const d = (use.fold ? 1 : 0) - use.f; use.f = calm ? use.f + d : use.f + Math.sign(d) * Math.min(Math.abs(d), dt * 1.4); if (use.roll) use.spin += dt * sp.value / 3.6 / .197;
    bike.pose({ fold: ease(use.f), spin: use.spin, beam: use.light }); paint(scene, this, a); return use.roll || Math.abs(d) > .001;
  });

  /* 8. Colors */
  const vc = view('vColor', { yaw: .7, pitch: .17, dist: 11.4 }, function (t, dt, a) { const m = idleTurn(this, dt, .18); bike.pose({}); paint(scene, this, a); return m; });
  const inputs = {};
  for (const [k, [name, cols]] of Object.entries(SWATCHES)) { const row = el('div', { className: 'sw' }); cols.forEach(c => { const b = el('button', { type: 'button', ariaLabel: `${name} ${c}`, onclick: () => wear({ [k]: c }) }); b.style.background = c; b.dataset.c = c; row.append(b); });
    inputs[k] = el('input', { type: 'color', id: 'own-' + k, ariaLabel: `${name}, any color` }); inputs[k].addEventListener('input', () => wear({ [k]: inputs[k].value })); const l = el('label', { title: 'Any color' }, inputs[k]); row.append(l); row.dataset.k = k;
    $('swatches').append(el('fieldset', {}, el('legend', { textContent: name }), row)); }
  PRESETS.forEach(([name, ...c]) => { const i = el('i'); i.style.background = `linear-gradient(135deg,${c[0]} 50%,${c[1]} 50%)`; $('presets').append(el('button', { onclick: () => wear(Object.fromEntries(KEYS.map((k, j) => [k, c[j]]))) }, i, name)); });
  function wear(l, quiet) { look = { ...look, ...l }; bike.setLook(look); if (/shell|accent|trim/.test(Object.keys(l).join())) shop = null; for (const k of KEYS) { inputs[k].value = look[k]; document.querySelectorAll(`.sw[data-k=${k}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.c === look[k])); }
    if (!quiet) { try { localStorage.setItem('unicycle-look', lookId(look)); } catch {} $('said').textContent = ''; } redraw(); }
  wear({}, true); if (linked) $('color').scrollIntoView();
  addEventListener('hashchange', () => { const l = readLook(location.hash); if (l) { wear(l); $('color').scrollIntoView(); } });
  $('copyLook').onclick = async () => { const id = lookId(look); try { history.replaceState(null, '', '#' + id); } catch {} const url = location.href.split('#')[0] + '#' + id;
    try { await navigator.clipboard.writeText(url); $('said').textContent = 'Link copied. Anyone who opens it sees these colors.'; } catch { $('said').textContent = url; } };
  if (self !== top) $('savePic').hidden = true; // downloads are blocked inside embedded previews
  $('savePic').onclick = () => { const w = 1600, h = 1200, c = el('canvas', { width: w, height: h }), pr = renderer.getPixelRatio(), size = renderer.getSize(new THREE.Vector2());
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); bike.pose({}); paint(scene, vc, w / h);
    const x = c.getContext('2d'); x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, w, h); x.drawImage(canvas, 0, 0); renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); redraw();
    c.toBlob(b => { const a = el('a', { href: URL.createObjectURL(b), download: 'my-unicycle.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); };

  /* 9. The second design loads when the reader gets near it */
  paint.cam = cam; paint.place = (v, aspect) => placeCamera(cam, v, aspect);
  const near = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; near.disconnect();
    secondDesign({ view, paint, makeScene, renderer, env, bike, scene, redraw, idleTurn, calm, ease, fillTrack }).catch(err => { console.error(err); document.querySelectorAll('.wait').forEach(w => { w.textContent = 'This model did not load. Reload the page to try again.'; }); }); }, { rootMargin: '1600px 0px' });
  ['second', 'circular', 'airflow'].forEach(id => near.observe($(id)));

  /* ---------- the loop: only draws views that are on screen, and only when something changed ---------- */
  const BAR = 64; // height of the top bar: the canvas starts below it
  let W = 0, H = 0, lastY = -1, last = performance.now(), busy = false;
  const fit = () => { const w = document.documentElement.clientWidth, h = innerHeight; if (w === W && h === H) return; W = w; H = h; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.6 : 2)); renderer.setSize(w, h - BAR); redraw(); };
  function frame(now) {
    const dt = Math.min(.12, (now - last) / 1000); last = now; fit(); const y = scrollY;
    if (needs || busy || y !== lastY) {
      if (y !== lastY) { canvas.style.transform = `translateY(${y + BAR}px)`; lastY = y; }
      needs = false; busy = false; renderer.setScissor(0, 0, W, H - BAR); renderer.setViewport(0, 0, W, H - BAR); renderer.clear();
      for (const v of views) { const r = v.el.getBoundingClientRect(); if (r.bottom < BAR || r.top > H || r.width < 2) continue;
        const b = { x: r.left, y: H - r.bottom, w: r.width, h: r.height }; renderer.setViewport(b.x, b.y, b.w, b.h); renderer.setScissor(b.x, b.y, b.w, b.h); if (v.draw(now / 1000, dt, b.w / b.h, b)) busy = true; }
    }
    if (!window.__still) requestAnimationFrame(frame);
  }
  window.__frame = frame; // lets the test script draw single frames
  document.documentElement.classList.add('ready'); requestAnimationFrame(frame);
}

// Stress maps from the finite-element results: position, stress as a share of the peak, and movement.
async function loadStress() {
  const [head, buf] = await Promise.all([fetch('data/stress.json').then(r => r.json()), fetch('data/stress.bin').then(r => r.arrayBuffer())]);
  return head.map(h => ({ ...h, p: Float32Array.from(new Int16Array(buf, h.p, h.v * 3), v => v / 200), s: Float32Array.from(new Uint16Array(buf, h.s, h.v), v => v / 65535),
    m: Float32Array.from(new Int16Array(buf, h.m, h.v * 3), v => v / 32767 * h.mv), i: new Uint16Array(buf, h.i, h.t * 3) }));
}
