// The unicycle as a posable 3D object. Used by the website and by the film page.
// Model space is the CAD space: millimetres, X = right, Y = back, Z = up.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const DEFAULT_LOOK = { shell: '#d2431f', accent: '#d2431f', trim: '#f0b59f', metal: '#c9ccd1' };
const AXLE_Z = 197, HINGE = [118, 105];
const WHEEL = new Set(['tire', 'hub', 'hub_plate', 'hub_screws', 'valve', 'bearing_r', 'bearing_l']);

// Which systems the parts belong to, for the anatomy chapter.
export const SYSTEMS = {
  body: /^(shell|trim|crease|handle|seam|screws|tail_lamp|lamp)/,
  wheel: /^(tire|hub|valve|bearing|stator|spacer|nut|tab_washer|grommet)/,
  frame: /^(frame|pedal|grip|pin|hinge|fender)/,
  power: /^(cells|battery|controller|heatsink|bracket|pod|cover|accent)/,
};
export const systemOf = n => Object.keys(SYSTEMS).find(k => SYSTEMS[k].test(n));

// How far each part travels in the exploded view, in mm.
function explodeVector(n) {
  const side = /_l(_|$)/.test(n) ? -1 : 1;
  const x = v => [side * v, 0, 0];
  if (/^cover_screws/.test(n)) return x(720);
  if (/^accent/.test(n)) return x(650);
  if (/^cover/.test(n)) return x(585);
  if (/^pod_screws/.test(n)) return x(520);
  if (/^pod/.test(n)) return x(455);
  if (/^battery_lid/.test(n)) return x(400);
  if (/^cells/.test(n)) return x(350);
  if (/^battery/.test(n)) return x(300);
  if (/^crease/.test(n)) return x(262);
  if (/^screws/.test(n)) return x(262);
  if (/^trim/.test(n)) return [side * 215, -60, 0];
  if (/^shell/.test(n)) return x(205);
  if (/^lamp/.test(n)) return [side * 205, -120, -20];
  if (/^(nut|tab_washer)/.test(n)) return x(170);
  if (/^frame/.test(n)) return x(110);
  if (/^fender_screw/.test(n)) return x(150);
  if (/^(pedal|grip)/.test(n)) return [side * 240, 0, /^grip/.test(n) ? 50 : 0];
  if (/^(pin|hinge)/.test(n)) return [side * 175, /front|^pin_[rl]$/.test(n) ? -90 : 60, 0];
  if (/^spacer/.test(n)) return x(78);
  if (/^bearing/.test(n)) return x(64);
  if (/^hub_screws/.test(n)) return x(100);
  if (/^hub_plate/.test(n)) return x(72);
  if (n === 'grommet') return x(200);
  if (n === 'hub') return [-40, 0, 0];
  if (n === 'tire') return [-40, 0, 0];
  if (n === 'valve') return [-120, 0, 40];
  if (n === 'fender') return [0, 0, 190];
  if (n === 'handle') return [0, -170, 0];
  if (n === 'tail_lamp') return [0, 130, 0];
  if (n === 'bracket') return [70, 130, 90];
  if (n === 'bracket_screws') return [150, 130, 90];
  if (n === 'controller') return [0, 190, 150];
  if (n === 'heatsink') return [0, 235, 200];
  if (/^seam_bolt/.test(n)) return [-40, /low|top/.test(n) ? -240 : 170, 0];
  if (/^seam_nut/.test(n)) return [40, /low|top/.test(n) ? -240 : 170, 0];
  return [0, 0, 0];
}

const role = n =>
  /^shell/.test(n) ? 'shell' : /^accent/.test(n) ? 'accent' : /^(trim|crease)/.test(n) ? 'trim' :
  /^(frame|pedal)/.test(n) ? 'metal' : n === 'tire' ? 'rubber' : /^lamp/.test(n) ? 'lamp' :
  n === 'tail_lamp' ? 'tail' : /^cover_[rl]$/.test(n) ? 'smoke' : /^cells/.test(n) ? 'cells' :
  /^(hub|hub_plate|bearing_[rl])$/.test(n) ? 'cast' : /^(grip|fender_?$|fender$|grommet)/.test(n) ? 'soft' :
  /^(pod_[rl]|battery|handle|heatsink|coverband)/.test(n) ? 'dark' : 'steel';

export async function loadParts(base = 'data/') {
  const [head, buf] = await Promise.all([
    fetch(base + 'unicycle.json').then(r => r.json()),
    fetch(base + 'unicycle.bin').then(r => r.arrayBuffer()),
  ]);
  return head.parts.map(p => {
    const q = new Int16Array(buf, p.o, p.v * 3), pos = new Float32Array(p.v * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = q[i] / head.scale;
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, p.i, p.t * 3), 1));
    const smooth = toCreasedNormals(g, p.name === 'tire' ? 0.5 : 0.62);
    smooth.computeBoundingBox(); smooth.computeBoundingSphere();
    return { name: p.name, geometry: smooth, indexed: g };
  });
}

export class Bike {
  constructor(parts) {
    this.root = new THREE.Group();            // turns Z-up millimetres into Y-up decimetres
    this.root.rotation.x = -Math.PI / 2;
    this.root.scale.setScalar(0.01);
    this.look = { ...DEFAULT_LOOK };
    this.mats = this.#materials();
    this.parts = new Map();
    for (const { name, geometry, indexed } of parts) {
      const m = new THREE.Mesh(geometry, this.mats[role(name)]);
      m.name = name; m.matrixAutoUpdate = false;
      m.userData = { role: role(name), ex: explodeVector(name), side: /_l(_|$)/.test(name) ? -1 : 1, indexed,
        pedal: /^(pedal|grip)/.test(name), wheel: WHEEL.has(name) };
      this.parts.set(name, m); this.root.add(m);
    }
    this.extra = new THREE.Group(); this.root.add(this.extra);
    this.#blocks(); this.#lights();
    this.pose({});
  }
  #materials() {
    const s = (color, roughness, metalness = 0, more = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide, ...more });
    const paint = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .7, clearcoatRoughness: .18, side: THREE.DoubleSide });
    return {
      shell: paint(this.look.shell), accent: paint(this.look.accent), trim: s(this.look.trim, .5),
      metal: s(this.look.metal, .36, .75), cast: s('#c9ccd1', .42, .7), steel: s('#8d9096', .4, .75),
      dark: s('#2b2d31', .55), soft: s('#26282b', .9), rubber: s('#1b1c1e', .88),
      smoke: s('#54575d', .22, .1), cells: s('#5f8f6a', .6),
      lamp: s('#8ff0e6', .2, 0, { emissive: '#8ff0e6', emissiveIntensity: .35 }),
      tail: s('#c01818', .3, 0, { emissive: '#ff2020', emissiveIntensity: .25 }),
      ghost: new THREE.MeshStandardMaterial({ color: '#8fa3a5', transparent: true, opacity: .13, depthWrite: false, roughness: .4 }),
      clay: s('#d9dcdc', .85), block: s('#8fb0fb', .8), pick: s('#ff5a2b', .35, 0, { emissive: '#d2431f', emissiveIntensity: .35 }),
      paper: new THREE.MeshBasicMaterial({ toneMapped: false, color: '#ffffff', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }),
      ink: new THREE.LineBasicMaterial({ toneMapped: false, color: '#1b5cf5', transparent: true, opacity: .75 }),
      hull: new THREE.MeshBasicMaterial({ toneMapped: false, color: '#1b5cf5', side: THREE.BackSide }),
    };
  }
  setLook(l) {
    Object.assign(this.look, l);
    for (const k of ['shell', 'accent', 'trim', 'metal']) this.mats[k].color.set(this.look[k]);
    const dark = new THREE.Color(this.look.metal).getHSL({}).l < .3;
    this.mats.metal.metalness = dark ? .45 : .75;
  }
  // Simple solids: the shape before it had any surfaces.
  #blocks() {
    const g = this.blocks = new THREE.Group(), m = this.mats.block;
    const add = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); };
    const cyl = (r, h, n = 48) => new THREE.CylinderGeometry(r, r, h, n);
    add(cyl(197, 70), 0, 0, 197, 0, 0, Math.PI / 2);
    const side = new THREE.Shape(); side.absarc(20, 235, 258, -.62, Math.PI + .42); side.closePath();
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(side, { depth: 128, bevelEnabled: false, curveSegments: 48 }), m);
    body.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)).setPosition(64, 0, 0)); g.add(body);
    for (const s of [1, -1]) {
      add(cyl(138, 34), s * 82, 8, 255, 0, 0, Math.PI / 2);
      add(new THREE.BoxGeometry(118, 200, 22), s * 177, 0, 104);
      add(new THREE.BoxGeometry(12, 190, 160), s * 72, 0, 130);
    }
    add(cyl(16, 66, 24), 34, -262, 112, Math.PI / 5); add(cyl(16, 66, 24), -34, -262, 112, Math.PI / 5);
    g.visible = false; this.extra.add(g);
  }
  #lights() {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 128);
    q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 4, 128);
    const g = new THREE.CylinderGeometry(40, 260, 800, 48, 1, true); g.translate(0, -400, 0);
    this.beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f2fffd', map: new THREE.CanvasTexture(c), transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.position.set(0, -225, 110); this.beam.rotation.x = -.09; this.beam.visible = false; this.extra.add(this.beam);
  }
  // Pencil lines for the sketch stage: every sharp edge, drawn twice with a shaky hand.
  #sketch() {
    if (this.lines) return;
    this.lines = new Map(); this.hulls = new Map();
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
    for (const [n, m] of this.parts) {
      if (!/^(shell|tire|pod_[rl]|accent|handle|pedal|grip|lamp|frame|cover_[rl]|fender$)/.test(n)) continue;
      const e = new THREE.EdgesGeometry(m.userData.indexed, 28).attributes.position.array, out = [];
      for (let k = 0; k < 2; k++) for (let i = 0; i < e.length; i += 6) {
        const l = Math.hypot(e[i] - e[i + 3], e[i + 1] - e[i + 4], e[i + 2] - e[i + 5]), j = 2.2 + k * 1.6, o = Math.min(.5, 5 / (l + 1));
        for (let a = 0; a < 2; a++) for (let c = 0; c < 3; c++) {
          const p = e[i + a * 3 + c], q = e[i + (1 - a) * 3 + c]; out.push(p + (p - q) * o * (rnd() + .5) + rnd() * j);
        }
      }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
      const L = new THREE.LineSegments(lg, this.mats.ink); L.matrixAutoUpdate = false; this.root.add(L); this.lines.set(n, L);
      const hg = m.userData.indexed.clone(); hg.computeVertexNormals();
      const P = hg.attributes.position, N = hg.attributes.normal;
      for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * 1.7, P.getY(i) + N.getY(i) * 1.7, P.getZ(i) + N.getZ(i) * 1.7);
      const H = new THREE.Mesh(hg, this.mats.hull); H.matrixAutoUpdate = false; this.root.add(H); this.hulls.set(n, H);
    }
  }
  /* Puts the machine in one state. Everything not named goes back to its default.
     explode 0..1, fold 0..1 (pedals), spin rad, style final|clay|blocks|xray|sketch,
     only / hide: test functions on the part name, ghost: test, pick: part name,
     move: Map(name -> [x,y,z] mm), beam bool, mats: Map(name -> material) */
  pose({ explode = 0, fold = 0, foldR = fold, spin = 0, style = 'final', only, hide, ghost, pick, move, beam = false, mats } = {}) {
    if (style === 'sketch') this.#sketch();
    const A = new THREE.Matrix4(), B = new THREE.Matrix4();
    this.blocks.visible = style === 'blocks'; this.beam.visible = beam;
    this.mats.lamp.emissiveIntensity = beam ? 1.6 : .35; this.mats.tail.emissiveIntensity = beam ? 1.5 : .25;
    for (const [n, m] of this.parts) {
      const u = m.userData;
      m.visible = style !== 'blocks' && !(only && !only(n)) && !(hide && hide(n));
      if (style === 'sketch' && !this.lines.has(n)) m.visible = false;
      m.material = style === 'clay' ? this.mats.clay : style === 'sketch' ? this.mats.paper : this.mats[u.role];
      if (style === 'xray' && /^(shell|pod_[rl]|cover|accent|trim|crease|battery|fender$)/.test(n)) m.material = this.mats.ghost;
      if (ghost && ghost(n)) m.material = this.mats.ghost;
      if (mats && mats.has(n)) m.material = mats.get(n);
      if (pick) if (Array.isArray(pick) ? pick.includes(n) : n === pick) m.material = this.mats.pick;
      const o = u.ex, v = move && move.get(n);
      const M = m.matrix.identity();
      if (u.wheel && spin) M.makeTranslation(0, 0, AXLE_Z).multiply(A.makeRotationX(spin)).multiply(B.makeTranslation(0, 0, -AXLE_Z));
      if (u.pedal) { const f = u.side > 0 ? foldR : fold;
        if (f) M.makeTranslation(u.side * HINGE[0], 0, HINGE[1]).multiply(A.makeRotationY(-u.side * f * Math.PI / 2)).multiply(B.makeTranslation(-u.side * HINGE[0], 0, -HINGE[1])); }
      M.premultiply(A.makeTranslation(o[0] * explode + (v ? v[0] : 0), o[1] * explode + (v ? v[1] : 0), o[2] * explode + (v ? v[2] : 0)));
      m.matrixWorldNeedsUpdate = true;
    }
    if (this.lines) for (const [n, l] of this.lines) for (const o of [l, this.hulls.get(n)]) {
      o.visible = style === 'sketch' && this.parts.get(n).visible; o.matrix.copy(this.parts.get(n).matrix); o.matrixWorldNeedsUpdate = true;
    }
    this.root.updateMatrixWorld(true);
  }
  // Box around what is visible, in world units.
  box(test) {
    const b = new THREE.Box3(), t = new THREE.Box3();
    for (const [n, m] of this.parts) if (m.visible && (!test || test(n))) b.union(t.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
    return b;
  }
}

export function makeScene(renderer, environment) {
  const scene = new THREE.Scene(); scene.environment = environment; scene.environmentIntensity = .95;
  const key = new THREE.DirectionalLight('#fff', 2.1); key.position.set(7, 9, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#dffcff', .9); rim.position.set(-6, 5, -6); scene.add(rim);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(16,21,28,.55)'); g.addColorStop(.35, 'rgba(16,21,28,.26)'); g.addColorStop(1, 'rgba(16,21,28,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -.015; shadow.renderOrder = -1; scene.add(shadow);
  scene.userData.shadow = shadow;
  return scene;
}

// Orbit camera described by yaw, pitch, distance and target, so it can be eased and scripted.
export function placeCamera(cam, { yaw, pitch, dist, target, roll = 0, sx = 0, sy = 0, exact }, aspect) {
  if (cam.aspect !== aspect) { cam.aspect = aspect; cam.updateProjectionMatrix(); }
  const d = dist * (!exact && aspect < 1.15 ? (1.15 / Math.max(aspect, .45)) ** .85 : 1);
  cam.position.set(target[0] + d * Math.cos(pitch) * Math.sin(yaw), target[1] + d * Math.sin(pitch), target[2] + d * Math.cos(pitch) * Math.cos(yaw));
  cam.lookAt(target[0], target[1], target[2]); if (roll) cam.rotateZ(roll);
  if (sx || sy) cam.setViewOffset(1000 * aspect, 1000, -sx * 1000 * aspect, -sy * 1000, 1000 * aspect, 1000); else if (cam.view) cam.clearViewOffset(); // moves the picture sideways without changing the angle
}
// Camera that looks at the model the way the original drawing does. x and y are pixels in media/sketch.jpg.
export const SKETCH = { w: 1974, h: 960, x: 593, y: 523, size: 10.56, yaw: -.682, pitch: -.41, roll: .366 };
// k = 1 matches the sketch, drawn at left/top of a w x h stage at scale s; k = 0 is the free view v.
export function sketchView(v, k, w, h, s) {
  const m = SKETCH, mix = (a, b) => b + (a - b) * k;
  return { yaw: v.yaw + (m.yaw + .85) * k, pitch: v.pitch + (m.pitch - .14) * k, roll: m.roll * k, dist: mix(m.size * h / (m.h * s), v.dist), target: v.target, exact: true, sx: (m.x * s / w - .5) * k + (v.sx || 0) * (1 - k), sy: (m.y - m.h / 2) * s / h * k };
}
export const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
