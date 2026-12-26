// The second design: made from one written prompt. Its model, repairs and airflow live in data/second.json and data/second.bin.
// Same space as bike.js: millimetres, X = right, Y = back, Z = up.
import * as THREE from 'three';

const $ = id => document.getElementById(id), AXLE_Z = 209.5, BLUE = '#1b5cf5', ORANGE = '#d2431f';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* ---------- words: edit freely ---------- */
// `parts` is what the job is about. Each line of `steps` belongs to one stretch of the slider.
const REPAIRS = [
  { k: 'tire', name: 'Tire', count: '4 screws, 1 nut', parts: ['tire'], view: [-.95, .2], steps: ['Switch off and plug the service plug into the charging port. On the left, undo what is magenta: four screws and the axle nut.', 'Lift the whole left side off in one piece, pedal included.', 'Let the air out and lever the tire off. Motor, cable and battery stay in.'] },
  { k: 'battery', name: 'Battery', count: '8 screws', parts: ['battery'], view: [-.95, .3], steps: ['Switch off. Undo four screws and take the left pod off.', 'Undo four more and open the battery door.', 'Unplug the pack and pull it out by its strap. Never open the pack itself.'] },
  { k: 'controller', name: 'Controller', count: '13 screws', parts: ['controller'], view: [-.95, .3], steps: ['Take the left pod off.', 'Open the battery door and unplug the pack first.', 'Undo five screws and open the electronics door.', 'Slide the controller out like a drawer. A newer one goes back the same way.'] },
  { k: 'lamps', name: 'Lamps and controls', count: '2 screws each', parts: ['headlight', 'taillight', 'display', 'power_button', 'charge_port'], view: [-.6, .45], steps: ['Undo two screws, from outside.', 'Pull the module out and unplug it.'] },
  { k: 'motor', name: 'Motor', count: '14 screws, 2 nuts', parts: ['motor', 'axle'], view: [-.8, .22], steps: ['Undo the four magenta screws and the axle nut on the left.', 'Lift the left side off in one piece.', 'Open the battery door and unplug the pack.', 'Take the right pod off and unplug the motor.', 'Take off the cable guide and the right axle nut.', 'Slide the wheel out to the left.'] },
  { k: 'trim', name: 'Shell and trim', count: '10 screws a side', parts: ['pod_l', 'lining_l', 'cones_l'], view: [-.9, .25], steps: ['Undo four screws and take the pod off.', 'Undo four screws to free the cooling cones.', 'Undo two screws to free the magenta trim. A new color is a new part, not new paint.'] },
  { k: 'all', name: 'Everything', count: '70 screws, 2 nuts', parts: [], view: [-.75, .3], steps: ['Lift the left side off.', 'Take out the battery.', 'Slide out the controller.', 'Split the left side into pod, trim, cones, frame and pedal.', 'Take the right pod off.', 'Take off the right pedal and the cable guide.', 'Slide out the motor and tire.', 'Take the right frame off.', 'Lamps, controls and trim come last. Now it can be sorted by material.'] },
];
const STREAMS = { alu: ['Aluminum', '#5b8def'], mag: ['Magnesium', '#12a594'], steel: ['Steel and titanium', '#39424e'], plastic: ['Plastics (ABS, PC)', '#c2189b'], rubber: ['Rubber and soft plastic', '#8b6f4e'], electro: ['Motor and electronics', '#f0a020'], battery: ['Battery', '#d2431f'] };

/* ---------- data ---------- */
async function load() {
  const [d, buf] = await Promise.all([fetch('data/second.json').then(r => r.json()), fetch('data/second.bin').then(r => r.arrayBuffer())]);
  const geos = d.shapes.map(s => {
    const q = new Int16Array(buf, s.p, s.v * 3), p = new Float32Array(s.v * 3); for (let i = 0; i < p.length; i++) p[i] = q[i] / d.scale;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, s.n, s.v * 4), 4), 3, 0, true));
    g.setIndex(new THREE.BufferAttribute(s.w ? new Uint32Array(buf, s.i, s.t * 3) : new Uint16Array(buf, s.i, s.t * 3), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  });
  return { ...d, geos, buf };
}
const finish = p => {
  const metal = /6061|7075|steel|stainless|Magnesium|Anodized/.test(p.m) && !/motor|guard/.test(p.n), pale = /^(pod|headlight)/.test(p.n);
  return new THREE.MeshPhysicalMaterial({ color: p.c, side: THREE.DoubleSide, roughness: metal ? .36 : /Rubber|EPDM|TPU/.test(p.m) ? .88 : .46, metalness: metal ? .7 : p.n === 'motor' ? .5 : 0, clearcoat: pale ? .35 : 0, clearcoatRoughness: .3,
    ...(p.n === 'headlight' ? { emissive: '#ffffff', emissiveIntensity: .25 } : p.n === 'taillight' ? { emissive: '#ff2020', emissiveIntensity: .25 } : {}) });
};

class Second {
  constructor(d) {
    this.d = d; this.root = new THREE.Group(); this.root.rotation.x = -Math.PI / 2; this.root.scale.setScalar(.01);
    this.pick = new THREE.MeshStandardMaterial({ color: BLUE, roughness: .4, emissive: BLUE, emissiveIntensity: .3, side: THREE.DoubleSide });
    this.sorted = Object.fromEntries(Object.entries(STREAMS).map(([k, [, c]]) => [k, new THREE.MeshStandardMaterial({ color: c, roughness: .55, side: THREE.DoubleSide })]));
    const seen = {};
    this.meshes = d.parts.map(p => { const key = p.c + p.m + /^(pod|headlight|taillight|motor|guard)/.exec(p.n)?.[0], m = new THREE.Mesh(d.geos[p.s], seen[key] ??= finish(p));
      m.matrixAutoUpdate = false; m.frustumCulled = false; m.userData = { p, own: m.material, home: new THREE.Matrix4().fromArray(p.x), wheel: p.n === 'tire' || p.n === 'motor' }; this.root.add(m); return m; });
  }
  // mode and open: which repair, and how far (0..1). hot: names shown in blue. sort: color by material. mat: one material for all.
  pose({ mode, open = 0, hot = [], sort = false, mat, spin = 0 } = {}) {
    const M = mode && this.d.modes[mode], f = open * (M ? M.steps : 0), i = M ? Math.min(M.steps - 1, Math.floor(f)) : 0, q = f - i, k = q * q * (3 - 2 * q), T = new THREE.Matrix4();
    for (const m of this.meshes) { const u = m.userData, v = M?.move[u.p.n];
      m.material = mat || (sort ? this.sorted[u.p.r] : hot.includes(u.p.n) ? this.pick : u.own); m.matrix.copy(u.home);
      if (u.wheel && spin) m.matrix.premultiply(T.makeTranslation(0, 0, -AXLE_Z)).premultiply(T.makeRotationX(spin)).premultiply(T.makeTranslation(0, 0, AXLE_Z));
      if (v) { const a = v[i], b = v[i + 1]; m.matrix.premultiply(T.makeTranslation(...a.map((x, j) => x + (b[j] - x) * k))); }
      m.matrixWorldNeedsUpdate = true; }
    this.root.updateMatrixWorld(true);
  }
}

/* ---------- airflow: pressure on the skin, two sheets of air speed, and lines that follow the air ---------- */
const DIVERGE = `vec3 ramp(float t){ // -1 blue, 0 pale, 1 orange
  vec3 lo=vec3(.011,.107,.913), mid=vec3(.87,.89,.91), hi=vec3(.644,.056,.014); t=clamp(t,-1.,1.); return t<0.?mix(mid,lo,pow(-t,.8)):mix(mid,hi,pow(t,.8)); }`;
class Air {
  constructor(d) {
    const A = this.A = d.air, bytes = (o, n) => new Uint8Array(d.buf, o, n), c = A.cp;
    const T3 = new THREE.Data3DTexture(bytes(c.o, c.size[0] * c.size[1] * c.size[2]), ...c.size); Object.assign(T3, { format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
    this.skin = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { cp: { value: T3 }, lo: { value: new THREE.Vector3(...c.min) }, ext: { value: new THREE.Vector3(...c.size).multiplyScalar(c.step) } },
      vertexShader: 'varying vec3 P,N;void main(){vec4 w=modelMatrix*vec4(position,1.);N=normalize(mat3(modelMatrix)*normal);P=vec3(w.x,-w.z,w.y)*100.;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `precision highp sampler3D;uniform sampler3D cp;uniform vec3 lo,ext;varying vec3 P,N;${DIVERGE}
        void main(){float p=texture(cp,(P-lo)/ext).r*3.-1.5;vec3 n=normalize(gl_FrontFacing?N:-N);float l=.62+.3*max(0.,dot(n,normalize(vec3(.5,.8,.4))))+.12*n.y;gl_FragColor=vec4(ramp(p<0.?p/.8:p)*l,1.);
        #include <colorspace_fragment>
        }` });
    this.group = new THREE.Group();
    const sheet = (s, corners) => { const t = new THREE.DataTexture(bytes(s.o, s.size[0] * s.size[1] * 2), ...s.size, THREE.RGFormat); Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, uniforms: { s: { value: t } }, vertexShader: 'varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform sampler2D s;varying vec2 U;${DIVERGE}
          void main(){vec2 t=texture2D(s,U).rg;if(t.g<.5)discard;vec2 e=smoothstep(vec2(0.),vec2(.06),U)*smoothstep(vec2(0.),vec2(.06),1.-U);float q=t.r*1.6-1.;gl_FragColor=vec4(ramp(q<0.?q:q/.4),.94*e.x*max(e.y,step(U.y,.5)));
          #include <colorspace_fragment>
          }` })); this.group.add(m); return m; };
    const S = A.side, y1 = S.min[0] + S.size[0] * S.step, z1 = S.size[1] * S.step; this.side = sheet(S, [[0, S.min[0], 0], [0, y1, 0], [0, y1, z1], [0, S.min[0], z1]]);
    const T = A.top, yy = T.min[0] + T.size[0] * T.step, xx = T.min[1] + T.size[1] * T.step; this.top = sheet(T, [[T.min[1], T.min[0], T.z], [T.min[1], yy, T.z], [xx, yy, T.z], [xx, T.min[0], T.z]]);
    // each line is a thin tube; `a` holds the time along it, its speed and its own offset
    const L = A.lines, q = new Int16Array(d.buf, L.o, L.n * L.t * 3), sp = bytes(L.s, L.n * L.t), R = 4, pos = [], at = [], ix = [], p = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (let l = 0; l < L.n; l++) { const pt = i => { const o = (l * L.t + i) * 3; return new THREE.Vector3(q[o] / 20, q[o + 1] / 20, q[o + 2] / 20); };
      for (let i = 0; i < L.t; i++) { p.copy(pt(i)); n.copy(pt(Math.min(L.t - 1, i + 1))).sub(pt(Math.max(0, i - 1))).normalize(); if (!n.lengthSq()) n.set(0, 1, 0); e1.set(0, 0, 1).cross(n).normalize(); if (!e1.lengthSq()) e1.set(1, 0, 0); e2.crossVectors(n, e1);
        for (let r = 0; r < R; r++) { const w = r / R * Math.PI * 2, b = pos.length / 3; pos.push(p.x + 1.7 * (e1.x * Math.cos(w) + e2.x * Math.sin(w)), p.y + 1.7 * (e1.y * Math.cos(w) + e2.y * Math.sin(w)), p.z + 1.7 * (e1.z * Math.cos(w) + e2.z * Math.sin(w))); at.push(i * L.dt, sp[l * L.t + i] / 255 * 1.6, l * .618 % 1);
          if (i < L.t - 1) { const c2 = b - r + (r + 1) % R; ix.push(b, c2, b + R, c2, c2 + R, b + R); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix);
    this.lines = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec3 a;varying vec3 A;void main(){A=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t;varying vec3 A;void main(){float w=fract(A.x/420.-t+A.z),k=smoothstep(.55,1.,w);float s=clamp(A.y,0.,1.3)/1.3;vec3 c=mix(vec3(.004,.03,.2),vec3(.011,.107,.913),s);float end=smoothstep(0.,120.,A.x)*(1.-smoothstep(1250.,1540.,A.x));gl_FragColor=vec4(c,(.1+.8*k)*end);
        #include <colorspace_fragment>
        }` }));
    this.lines.frustumCulled = this.side.frustumCulled = this.top.frustumCulled = false; this.lines.renderOrder = 2; this.group.add(this.lines);
  }
}

/* ---------- the three chapters ---------- */
export async function secondDesign({ view, paint, makeScene, renderer, env, bike, scene, redraw, idleTurn, calm, ease, fillTrack }) {
  const d = await load(), two = new Second(d), air = new Air(d), stage = makeScene(renderer, env), shadow = stage.userData.shadow; stage.add(two.root); two.root.add(air.group); air.group.visible = false;
  document.querySelectorAll('.wait').forEach(w => w.remove());
  const press = (id, on) => $(id).setAttribute('aria-pressed', on);

  /* 13. One prompt: the machine, alone or beside the first */
  let beside = false, apart = 0; $('sBeside').disabled = false;
  $('sBeside').onclick = () => { beside = !beside; press('sBeside', beside); $('sBeside').textContent = beside ? 'Show it alone' : 'Put it beside the first design'; redraw(); };
  view('vSecond', { yaw: .72, pitch: .16, dist: 15, target: [0, 3.05, 0] }, function (t, dt, a) {
    const g = (beside ? 1 : 0) - apart; apart += calm ? g : Math.sign(g) * Math.min(Math.abs(g), dt * 1.6); const k = ease(apart), m = idleTurn(this, dt, .1), x = -3 * k;
    this.dist = 15 + 7 * k; two.pose({}); two.root.position.x = shadow.position.x = x; two.root.updateMatrixWorld(true); paint(stage, this, a);
    if (k > .02) { renderer.autoClear = false; bike.pose({}); const s2 = scene.userData.shadow; bike.root.position.x = s2.position.x = 3 + 5 * (1 - k); bike.root.updateMatrixWorld(true); paint(scene, this, a); bike.root.position.x = s2.position.x = 0; bike.root.updateMatrixWorld(true); renderer.autoClear = true; }
    two.root.position.x = shadow.position.x = 0; return m || Math.abs(g) > .001;
  });

  /* 14. Circular: pick a repair and watch what has to come off */
  const slider = $('rOpen'); let job = REPAIRS[0], open = 0, run = false, sort = false, wide = 0, aim = null, tapped = null; slider.disabled = false;
  REPAIRS.forEach(r => { const b = el('button', { textContent: r.name, onclick: () => pickRepair(r, true) }); b.dataset.k = r.k; $('rPick').append(b); });
  const total = Object.values(d.mass).reduce((a, b) => a + b, 0);
  $('rSort').append(...Object.entries(STREAMS).map(([k, [name, c]]) => { const i = el('i'); i.style.background = c; return el('li', {}, i, el('span', { textContent: name }), el('b', { textContent: d.mass[k].toFixed(1) + ' kg' })); }));
  const stepUI = () => { const n = job.steps.length, i = Math.min(n - 1, Math.floor(slider.value * n - 1e-6)); $('rOut').textContent = Math.round(slider.value * 100) + '%'; [...$('rSteps').children].forEach((l, k) => { l.className = slider.value * n >= k + .999 ? 'done' : ''; +slider.value > 0 && k === i ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); }); };
  function pickRepair(r, play) { job = r; tapped = null; $('rTap').textContent = ''; [...$('rPick').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === r.k)); $('rName').textContent = r.name; $('rCount').textContent = r.count;
    $('rSteps').replaceChildren(...r.steps.map((s, i) => el('li', {}, el('button', { textContent: s, onclick: () => { run = false; slider.value = (i + 1) / r.steps.length; fillTrack(slider); stepUI(); redraw(); } }))));
    open = 0; slider.value = 0; run = play && !calm; if (play && calm) slider.value = 1; aim = [...r.view]; fillTrack(slider); stepUI(); redraw(); }
  slider.addEventListener('input', () => { run = false; stepUI(); redraw(); });
  $('rMat').disabled = false; $('rMat').onclick = () => { sort = !sort; press('rMat', sort); $('rSort').hidden = !sort; if (sort && job.k !== 'all') pickRepair(REPAIRS.at(-1), true); redraw(); };
  const ray = new THREE.Raycaster(), poseRepair = () => two.pose({ mode: job.k, open, hot: tapped ? [tapped] : job.parts, sort: sort && !tapped });
  const vr = view('vRepair', { yaw: -.95, pitch: .2, dist: 12.5, target: [0, 3, 0] }, function (t, dt, a) {
    if (run) { slider.value = Math.min(1, +slider.value + dt / (job.steps.length * 1.15)); if (+slider.value >= 1) run = false; fillTrack(slider); stepUI(); }
    const g = slider.value - open; open = run || calm || Math.abs(g) < .002 ? +slider.value : open + g * Math.min(1, dt * 8);
    if (aim) { const e = calm ? 1 : Math.min(1, dt * 4), y = Math.atan2(Math.sin(aim[0] - this.yaw), Math.cos(aim[0] - this.yaw)); this.yaw += y * e; this.pitch += (aim[1] - this.pitch) * e; if (Math.abs(y) < .01) aim = null; }
    if (this.turned > performance.now() - 200) aim = null;
    const w = open * (job.k === 'all' ? 17 : job.k === 'motor' ? 10 : job.k === 'lamps' ? 0 : 3); wide += (w - wide) * (calm ? 1 : Math.min(1, dt * 5)); this.dist = 12.5 + wide; const shift = job.k === 'lamps' ? 0 : -open * 1.6; this.target = [shift, 3, 0];
    poseRepair(); shadow.scale.set(1 + open, 1, 1); paint(stage, this, a); shadow.scale.set(1, 1, 1); return run || !!aim || Math.abs(g) >= .002 || Math.abs(w - wide) > .02;
  }, { tap(e) { const r = this.el.getBoundingClientRect(), cam = paint.cam; poseRepair(); paint.place(this, r.width / r.height); cam.updateMatrixWorld();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = ray.intersectObjects(two.meshes, false)[0], p = h?.object.userData.p; tapped = p && p.n !== tapped ? p.n : null;
    $('rTap').textContent = tapped ? `${p.l}: ${p.m}, ${p.g < 1000 ? p.g.toFixed(p.g < 10 ? 1 : 0) + ' g' : (p.g / 1000).toFixed(1) + ' kg'}. Sort with: ${STREAMS[p.r][0]}.` : ''; redraw(); } });
  pickRepair(REPAIRS[0], false); const once = new IntersectionObserver(e => { if (e[0].isIntersecting) { once.disconnect(); if (!calm && !+slider.value && !run) { run = true; redraw(); } } }, { threshold: .6 }); once.observe($('vRepair'));

  /* 15. Airflow */
  const LOOKS = { skin: { name: 'Pressure on the shell', yaw: .75, pitch: .2, dist: 15, target: [0, 3, -1], text: 'The air pushes hardest on the nose, the front of the tire and the front of the ring handle.' }, side: { name: 'Air speed, from the side', yaw: Math.PI / 2, pitch: .02, dist: 19, target: [0, 3.7, -2.4], text: 'A slice through the middle. The blue trail behind the wheel is slow air: the wake that holds the machine back.' }, top: { name: 'Air speed, from above', yaw: Math.PI / 2, pitch: 1.35, dist: 19, target: [0, 3.3, -2.4], text: 'A slice 33 cm above the road. The air speeds up along both sides of the shell and closes slowly behind the tail.' } };
  let mode = 'skin', flow = true, spin = 0, clock = 0, goal = null; const v = $('aSpeed'), r = $('aRider'); v.disabled = r.disabled = $('aLines').disabled = false;
  Object.entries(LOOKS).forEach(([k, l]) => { const b = el('button', { textContent: l.name, onclick: () => look(k) }); b.dataset.k = k; $('aPick').append(b); });
  $('aLines').onclick = () => { flow = !flow; press('aLines', flow); redraw(); };
  const num = (x, n = 0) => x.toFixed(n);
  function airUI() { const s = v.value / 3.6, q = .5 * 1.2 * s * s, F = q * d.air.area, B = q * d.air.box, share = d.air.area / (d.air.area + +r.value) * 100; $('aSpeedOut').textContent = v.value + ' km/h'; $('aRiderOut').textContent = (+r.value).toFixed(2) + ' m²';
    $('aDrag').textContent = num(F, 1) + ' N'; $('aPower').textContent = num(F * s) + ' W'; $('aBox').textContent = num(B, 1) + ' N'; $('aShare').textContent = num(share) + '%'; $('aMe').style.width = share + '%'; $('aBodyW').textContent = num(q * r.value * s) + ' W for the rider'; $('aMeW').textContent = num(F * s) + ' W for the unicycle';
    const [a, b, c] = mode === 'skin' ? [`Suction, ${num(.8 * q)} Pa`, 'Neutral', `Push, ${num(q)} Pa`] : ['Still air', `${v.value} km/h`, `${num(v.value * 1.4)} km/h`]; $('aKey').replaceChildren(...[a, b, c].map(x => el('span', { textContent: x }))); }
  function look(k) { mode = k; goal = LOOKS[k]; if (k !== 'skin') flow = false; else flow = true; press('aLines', flow); $('aText').textContent = goal.text; [...$('aPick').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); airUI(); redraw(); }
  for (const s of [v, r]) s.addEventListener('input', () => { airUI(); redraw(); });
  view('vAir', { ...LOOKS.skin }, function (t, dt, a) {
    const c = this; if (goal) { const e = calm ? 1 : Math.min(1, dt * 4), y = Math.atan2(Math.sin(goal.yaw - c.yaw), Math.cos(goal.yaw - c.yaw)); c.yaw += y * e; c.pitch += (goal.pitch - c.pitch) * e; c.dist += (goal.dist - c.dist) * e; c.target = c.target.map((x, i) => x + (goal.target[i] - x) * e); if (Math.abs(y) + Math.abs(goal.pitch - c.pitch) + Math.abs(goal.dist - c.dist) < .02) goal = null; }
    if (c.turned > performance.now() - 200 && goal) { c.dist = goal.dist; c.target = [...goal.target]; goal = null; }
    if (!calm) { spin += dt * v.value / 3.6 / .2095 * .25; clock += dt * v.value / 25 * .55; } else clock = .3;
    air.group.visible = true; air.side.visible = mode === 'side'; air.top.visible = mode === 'top'; air.lines.visible = flow; air.lines.material.uniforms.t.value = clock;
    two.pose({ spin, mat: mode === 'skin' ? air.skin : undefined }); paint(stage, c, a); air.group.visible = false; return !calm || !!goal;
  });
  look('skin'); goal = null; redraw();
}
