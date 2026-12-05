// NASA crashed into an asteroid. Four years later, ESA's Hera saw the damage.   Units: metres.
// Dimorphos 151 m (pre-impact ellipsoid ~177 x 174 x 116 m), Didymos 730 m, ~1.19 km apart. DART hit at 6.1 km/s on 26 Sep 2022.
// Hera (ESA) reached the pair in Nov 2026: crater across the whole impacted face, the moonlet tumbling, hundreds of orbiting boulders.
import { THREE, createWorld, makeEarth, makeGlow, makeTrail, run, shot, clamp, ease, easeOut, easeIn, lerp, loglerp, V3, W, H, mulberry32 } from "./lib/space.js";

const C = window.__CUTS, HIT = window.__HIT, HIT2 = window.__HIT2;
const $ = (id) => document.getElementById(id);
const w = await createWorld({ textures: ["moon.jpg", "earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg"], exposure: 1.1 });
w.T.moon.wrapS = w.T.moon.wrapT = THREE.RepeatWrapping;

// ---------------------------------------------------------------- deterministic 3D value noise
function h3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function vn3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let xf = x - xi, yf = y - yi, zf = z - zi;
  xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); zf = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), xf), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), xf), yf),
           L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), xf), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), xf), yf), zf);
}
const fbm3 = (x, y, z, o = 5) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vn3(x, y, z); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 4.1; a *= 0.5; } return s; };
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- rubble-pile asteroid (optional crater morph target)
const rockMat = (color) => new THREE.MeshStandardMaterial({ color, map: w.T.moon, bumpMap: w.T.moon, bumpScale: 4, roughness: 1, metalness: 0 });
function asteroid({ rx, ry, rz, seed, top = 0, crater = null, detail = 72, color = 0x9a948c }) {
  const g = new THREE.IcosahedronGeometry(1, detail); const pos = g.attributes.position, uv = g.attributes.uv;
  const post = new Float32Array(pos.count * 3); const d = new THREE.Vector3(); const R = Math.max(rx, ry, rz);
  const surf = (v) => {                                  // radius along unit direction v (pre-impact)
    let r = 1 + 0.16 * (fbm3(v.x * 1.6 + seed, v.y * 1.6, v.z * 1.6) - 0.5) + 0.05 * (fbm3(v.x * 6 + seed, v.y * 6, v.z * 6) - 0.5)
          + 0.012 * (vn3(v.x * 28 + seed, v.y * 28, v.z * 28) - 0.5);
    if (top) r += top * Math.exp(-Math.pow(v.y / 0.2, 2));                 // equatorial ridge (spinning-top shape)
    return r;
  };
  g.userData.surf = (v) => { const r = surf(v); return new THREE.Vector3(v.x * r * rx, v.y * r * ry, v.z * r * rz); };
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize(); const p = g.userData.surf(d);
    pos.setXYZ(i, p.x, p.y, p.z);
    uv.setXY(i, 0.5 + Math.atan2(d.z, d.x) / (2 * Math.PI) * 3, Math.acos(clamp(d.y, -1, 1)) / Math.PI * 1.5);
    let q = p.clone();
    if (crater) {                                        // flatten the impacted face into one wide crater
      const A = crater.axis, c = d.dot(A); const s = sst(0.12, 0.42, c);
      if (s > 0) {
        const along = q.dot(A), perp = q.clone().sub(A.clone().multiplyScalar(along)); const rho = perp.length() / (R * 0.92);
        const e1 = crater.e1, e2 = new THREE.Vector3().crossVectors(A, e1);
        const u = perp.dot(e1) / R, v2 = perp.dot(e2) / R;
        let floor = crater.flat * R - crater.depth * R * Math.max(0, 1 - rho * rho) + 0.06 * R * Math.exp(-Math.pow((rho - 0.95) / 0.1, 2))
                  + 0.06 * R * Math.exp(-Math.pow(u / 0.09, 2) - Math.pow(v2 / 0.42, 2))          // cigar-shaped ridge in the middle
                  + 0.03 * R * (fbm3(q.x * 0.05, q.y * 0.05, q.z * 0.05) - 0.5);
        const nAlong = Math.min(along, floor); q.add(A.clone().multiplyScalar((nAlong - along) * s));
      }
    }
    post[i * 3] = q.x; post[i * 3 + 1] = q.y; post[i * 3 + 2] = q.z;
  }
  g.computeVertexNormals();
  if (crater) { const pg = g.clone(); pg.attributes.position.array.set(post); pg.computeVertexNormals();
    g.morphAttributes.position = [new THREE.BufferAttribute(post, 3)]; g.morphAttributes.normal = [pg.attributes.normal.clone()]; }
  const m = new THREE.Mesh(g, rockMat(color)); m.userData.R = R;
  if (crater) m.morphTargetInfluences = [0];
  return m;
}
// boulders strewn over a surface (instanced); `inCrater` boulders are blown away by the impact
function boulders(body, n, seed, sMin, sMax, crater) {
  const rnd = mulberry32(seed); const geo = new THREE.IcosahedronGeometry(1, 1); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(0.8 + 0.35 * h3(v.x * 3 + seed, v.y * 3, v.z * 3)); p.setXYZ(i, v.x, v.y * 0.7, v.z); }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: body.material.color.clone().multiplyScalar(0.92), roughness: 1, flatShading: true, map: w.T.moon });
  const keep = [], gone = [];
  for (let i = 0; i < n; i++) {
    const d = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize();
    const s = sMin * Math.pow(sMax / sMin, Math.pow(rnd(), 2.2));
    const at = body.geometry.userData.surf(d); const m = new THREE.Matrix4().compose(at.clone().add(d.clone().multiplyScalar(-s * 0.25)),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), new THREE.Vector3(s, s, s));
    ((crater && d.dot(crater.axis) > 0.15) ? gone : keep).push(m);
  }
  const mk = (arr) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, arr.length)); arr.forEach((m, i) => im.setMatrixAt(i, m)); im.count = arr.length; body.add(im); return im; };
  const a = mk(keep), b = crater ? mk(gone) : null; if (b) b.userData.base = gone; return [a, b];
}

const I = V3(0.86, 0.38, 0.34).normalize();                               // DART's impact direction (outward normal of the hit face)
const E1 = new THREE.Vector3().crossVectors(I, V3(0, 1, 0)).normalize();
const dimo = asteroid({ rx: 88, ry: 58, rz: 87, seed: 3.1, crater: { axis: I, e1: E1, flat: 0.38, depth: 0.3 }, color: 0xa09a92 });
const [, dimoGone] = boulders(dimo, 650, 11, 1.6, 11, { axis: I });
const didy = asteroid({ rx: 380, ry: 330, rz: 375, seed: 7.7, top: 0.09, detail: 80, color: 0x938d85 });
boulders(didy, 1100, 23, 4, 26);
w.scene.add(dimo, didy);
function setMorph(f) {                                   // 0 = before DART, 1 = Hera 2026
  dimo.morphTargetInfluences[0] = f;
  const s = clamp(1 - f * 1.6), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  dimoGone.userData.base.forEach((m, i) => { m.decompose(P, Q, S); M.compose(P, Q, S.multiplyScalar(s)); dimoGone.setMatrixAt(i, M); });
  dimoGone.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- spacecraft
function cellTex(cols, rows, base = "#0d1a3a", line = "#3a5a9a") {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512; const x = c.getContext("2d");
  x.fillStyle = "#8a96a8"; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const g = x.createLinearGradient(0, 0, 256, 512); g.addColorStop(0, "#3a5fb8"); g.addColorStop(1, "#16285e");
    x.fillStyle = g; x.fillRect(i * 256 / cols + 2, j * 512 / rows + 2, 256 / cols - 4, 512 / rows - 4); }
  x.strokeStyle = line; x.lineWidth = 1; for (let i = 0; i <= cols; i++) { x.beginPath(); x.moveTo(i * 256 / cols, 0); x.lineTo(i * 256 / cols, 512); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const M = {
  gold: new THREE.MeshStandardMaterial({ color: 0xf0c060, metalness: 0.55, roughness: 0.38, envMap: w.env, envMapIntensity: 1.4, emissive: 0x3a2a08, emissiveIntensity: 0.5 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xc8c8cc, metalness: 0.9, roughness: 0.25, envMap: w.env, envMapIntensity: 1.2 }),
  white: new THREE.MeshStandardMaterial({ color: 0xeeeeea, metalness: 0.1, roughness: 0.5, envMap: w.env, envMapIntensity: 0.6, side: THREE.DoubleSide }),
  dark: new THREE.MeshStandardMaterial({ color: 0x222226, metalness: 0.5, roughness: 0.5, envMap: w.env }),
  cells: new THREE.MeshStandardMaterial({ map: cellTex(6, 14), metalness: 0.3, roughness: 0.3, emissive: 0x0a1430, emissiveIntensity: 0.6, envMap: w.env, envMapIntensity: 1.3, side: THREE.DoubleSide }),
  cells2: new THREE.MeshStandardMaterial({ map: cellTex(4, 6), metalness: 0.3, roughness: 0.3, emissive: 0x0a1430, emissiveIntensity: 0.6, envMap: w.env, envMapIntensity: 1.3, side: THREE.DoubleSide }),
};
function makeDART() {                                    // ~1.2 m bus, two 8.5 m roll-out solar arrays, flat slot antenna, camera facing +z
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.3, 1.3), M.gold));
  const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.5, 24), M.dark); cam.rotation.x = Math.PI / 2; cam.position.z = 0.85; g.add(cam);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 40), M.silver); ant.position.y = 0.7; g.add(ant);
  for (const s of [-1, 1]) {
    const arr = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.03, 2.3), M.cells); arr.position.x = s * (0.65 + 4.25); g.add(arr);
    for (const e of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 8.5, 10), M.silver); b.rotation.z = Math.PI / 2; b.position.set(s * (0.65 + 4.25), 0, e * 1.17); g.add(b); }
  }
  w.scene.add(g); return g;
}
function makeHera() {                                    // ~1.6 m bus, two 3-panel wings, 1.1 m high-gain dish
  const g = new THREE.Group();
  const bus = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.7, 1.6), M.gold); g.add(bus);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 1.62), M.white); top.position.y = 0.9; g.add(top);
  const prof = []; for (let i = 0; i <= 24; i++) { const r = 0.56 * i / 24; prof.push(new THREE.Vector2(r, r * r / 1.2)); }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), M.white); dish.position.set(0, 1.0, 0); g.add(dish);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.35, 12), M.dark); feed.position.set(0, 1.3, 0); g.add(feed);
  const camH = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 20), M.dark); camH.rotation.x = Math.PI / 2; camH.position.set(0.4, -0.3, 0.9); g.add(camH);
  for (const s of [-1, 1]) {
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), M.silver); yoke.rotation.z = Math.PI / 2; yoke.position.x = s * 1.25; g.add(yoke);
    for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 1.9), M.cells2); p.position.x = s * (1.75 + k * 1.5); g.add(p); }
  }
  w.scene.add(g); return g;
}
const dart = makeDART(), hera = makeHera();
const dartGlow = makeGlow(w, 0xfff4d8, w.softGlow), dartTrail = makeGlow(w, 0x9fd8ff, w.softGlow);
const trailMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
const trail = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.1, 1, 12, 1, true).translate(0, -0.5, 0).rotateX(Math.PI / 2), trailMat); w.scene.add(trail);
function streak(head, tail, width) { trail.visible = true; trail.position.copy(head); trail.lookAt(head.clone().multiplyScalar(2).sub(tail)); trail.scale.set(width, width, head.distanceTo(tail)); }

// ---------------------------------------------------------------- ejecta plume (cone of debris from the impact point)
const NE = 5000, ejV = [], ejGeo = new THREE.BufferGeometry(); const ejPos = new Float32Array(NE * 3);
{ const rnd = mulberry32(99); const E2 = new THREE.Vector3().crossVectors(I, E1);
  for (let i = 0; i < NE; i++) { const th = (0.35 + 0.65 * rnd()) * 0.9, ph = rnd() * Math.PI * 2;
    const dir = I.clone().multiplyScalar(Math.cos(th)).add(E1.clone().multiplyScalar(Math.sin(th) * Math.cos(ph))).add(E2.clone().multiplyScalar(Math.sin(th) * Math.sin(ph)));
    ejV.push([dir, 60 + 520 * Math.pow(rnd(), 1.8)]); } }
ejGeo.setAttribute("position", new THREE.BufferAttribute(ejPos, 3));
const ejMat = new THREE.PointsMaterial({ color: 0xe6ddcf, size: 5, map: w.softGlow, transparent: true, depthWrite: false, opacity: 1, sizeAttenuation: true });
const ejecta = new THREE.Points(ejGeo, ejMat); w.scene.add(ejecta);
function plume(origin, tau, spread = 1, op = 1, size = 5) {
  ejecta.visible = true; ejMat.opacity = op; ejMat.size = size;
  for (let i = 0; i < NE; i++) { const [d, v] = ejV[i]; const r = v * tau * spread; ejPos[i * 3] = origin.x + d.x * r; ejPos[i * 3 + 1] = origin.y + d.y * r; ejPos[i * 3 + 2] = origin.z + d.z * r; }
  ejGeo.attributes.position.needsUpdate = true; ejGeo.computeBoundingSphere();
}
const impactAt = () => dimo.localToWorld(dimo.geometry.userData.surf(I.clone()).clone());

// ---------------------------------------------------------------- orbiting boulder swarm (sizes enlarged to be visible)
const NB = 420, swarm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x9c968e, roughness: 1, flatShading: true }), NB);
const SW = []; { const rnd = mulberry32(5); for (let i = 0; i < NB; i++) SW.push([300 + 1700 * Math.pow(rnd(), 0.8), rnd() * 6.28, (rnd() - 0.5) * 0.35, 6 + 14 * rnd(), 0.08 + 0.12 * rnd(), rnd() * 6.28]); }
w.scene.add(swarm);
function swarmAt(t) { const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  SW.forEach(([r, a0, inc, s, om, sp], i) => { const a = a0 + om * t; const p = V3(Math.cos(a) * r, Math.sin(a) * r * inc, Math.sin(a) * r);
    q.setFromEuler(new THREE.Euler(sp + t, sp * 2, t * 0.7)); m.compose(p, q, V3(s, s * 0.7, s)); swarm.setMatrixAt(i, m); });
  swarm.instanceMatrix.needsUpdate = true; }

// ---------------------------------------------------------------- orbit rings (wide shots) and a football field for scale
const ring = (r, color, op, dash) => { const pts = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; pts.push(V3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const g = new THREE.BufferGeometry().setFromPoints(pts); const m = dash ? new THREE.LineDashedMaterial({ color, transparent: true, opacity: op, dashSize: 40, gapSize: 30 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: op }); const l = new THREE.Line(g, m); if (dash) l.computeLineDistances(); w.scene.add(l); return l; };
const RO = 1190, RN = 1105;                              // real change is ~tens of metres; exaggerated so it can be seen
const ringOld = ring(RO, 0xffffff, 0.55, true), ringNew = ring(RN, 0xffd60a, 0.95, false);
const field = (() => { const c = document.createElement("canvas"); c.width = 1100; c.height = 488; const x = c.getContext("2d");
  x.fillStyle = "#2f7d32"; x.fillRect(0, 0, 1100, 488); for (let i = 0; i < 11; i++) { x.fillStyle = i % 2 ? "#2b7330" : "#33853a"; x.fillRect(100 + i * 81.8, 0, 81.8, 488); }
  x.fillStyle = "#1f5aa8"; x.fillRect(0, 0, 100, 488); x.fillStyle = "#b8282f"; x.fillRect(1000, 0, 100, 488);
  x.strokeStyle = "#fff"; x.lineWidth = 5; x.strokeRect(3, 3, 1094, 482); for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo(100 + i * 90, 0); x.lineTo(100 + i * 90, 488); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(110, 48.8), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true })); w.scene.add(m); return m; })();

// ---------------------------------------------------------------- Earth and a deflected asteroid path (Earth radii)
const earth = makeEarth(w);
const pathA = [], pathB = []; for (let i = 0; i <= 60; i++) { const f = i / 60; pathA.push(V3(lerp(-2.7, -0.78, f), lerp(2.15, 0.55, f), lerp(-0.4, 0.3, f))); }
for (let i = 0; i <= 60; i++) { const f = i / 60; pathB.push(V3(lerp(-2.7, 3.3, f), lerp(2.15, 0.2, f) + 1.9 * Math.pow(f, 1.6), lerp(-0.4, 0.5, f))); }
const trA = makeTrail(w, pathA, 0.018, 0xff4d4d, 0.9, 200), trB = makeTrail(w, pathB, 0.022, 0xffd60a, 0.95, 200);
const rockE = asteroid({ rx: 0.09, ry: 0.065, rz: 0.08, seed: 1.3, detail: 24 }); w.scene.add(rockE);

// ---------------------------------------------------------------- helpers
const SUN = V3(0.5, 0.42, 0.76).normalize();
function setSun(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function setFov(f) { w.cam.fov = f; w.cam.updateProjectionMatrix(); w.bgCam.fov = f; w.bgCam.updateProjectionMatrix(); }
const L = {}; ["lab1", "lab2", "lab3", "lab4", "brk"].forEach((i) => (L[i] = $(i)));
function label(el, p, on, dy = -60, dx = 0) { const [x, y] = w.proj(p); el.style.opacity = on; el.style.transform = `translate(${clamp(x + dx, 250, 830)}px, ${y}px) translate(-50%, ${dy}px)`; }
const DP = V3(0, 0, 0);
function binary(phi) { didy.visible = dimo.visible = true; didy.position.set(0, 0, 0); dimo.position.set(Math.cos(phi) * RO, 0, Math.sin(phi) * RO); }
function look(from, at, up = V3(0, 1, 0)) { w.cam.position.copy(from); w.cam.up.copy(up); w.cam.lookAt(at);
  const d = from.distanceTo(at); w.cam.near = Math.max(0.02, d * 0.0005); w.cam.far = d * 200 + 1e6; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true); }
// a spacecraft in the lower foreground, the asteroid pair behind it in the upper frame
function twoShot(craftPos, back, side, rise, target = V3(0, 0, 0)) {
  const u = craftPos.clone().sub(target).normalize(); const sd = new THREE.Vector3().crossVectors(V3(0, 1, 0), u).normalize();
  const cp = craftPos.clone().add(u.clone().multiplyScalar(back)).add(sd.multiplyScalar(side)).add(V3(0, rise, 0));
  const dO = target.clone().sub(cp).normalize(), dH = craftPos.clone().sub(cp).normalize();
  w.cam.position.copy(cp); w.cam.up.set(0, 1, 0); w.cam.lookAt(cp.clone().add(dO.multiplyScalar(0.55).add(dH.multiplyScalar(0.45))));
  w.cam.near = 0.05; w.cam.far = 1e7; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
}

function reset(t) {
  w.setBg(null); setFov(40);
  [dimo, didy, dart, hera, dartGlow, dartTrail, trail, ejecta, swarm, ringOld, ringNew, field, earth.group, trA, trB, rockE].forEach((o) => (o.visible = false));
  ["lab1", "lab2", "lab3", "lab4", "brk"].forEach((i) => (L[i].style.opacity = 0));
  w.sunSprite.visible = true; w.sunSprite.scale.setScalar(50); w.sunLight.intensity = 3.4; w.ambient.intensity = 0.06; setSun(SUN);
  dimo.position.copy(DP); dimo.rotation.set(0, 0.25 + t * 0.06, 0); didy.rotation.set(0, t * 0.12, 0); setMorph(0);
}

function render(t) {
  reset(t);
  const [sc, lt, dur, k] = shot(C, t);

  if (sc === 0 || sc === 15) {                         // hook / loop: DART streaks in and hits Dimorphos (end: the crater it left)
    dimo.visible = true; const post = sc === 15; if (post) setMorph(1);
    dimo.rotation.y = 0.25; const f = post ? 1 - 0.5 * ease(k) : easeOut(k) * 0.5;
    w.place(DP, V3(0.62, 0.22, 0.85), lerp(660, 600, f), 800, 0);
    const imp = impactAt();
    if (!post) {
      const tH = HIT - C[0];
      if (lt < tH) {
        const from = w.unproj(900, 520, 420); const g = clamp(lt / tH);
        const head = from.clone().lerp(imp, Math.pow(g, 1.7)); dartGlow.visible = true; dartGlow.position.copy(head); dartGlow.scale.setScalar(lerp(16, 30, g));
        dartTrail.visible = true; dartTrail.position.copy(head); dartTrail.scale.setScalar(55); dartTrail.material.opacity = 0.45;
        streak(head, head.clone().lerp(from, 0.5), 1.4);
        label(L.lab1, head, 1 - clamp((g - 0.8) * 5), -50); L.lab1.textContent = "DART";
      } else plume(imp, (lt - tH) * 0.9, 1, clamp(1.4 - (lt - tH) * 0.4), 4);
    } else plume(imp, 3.5 + lt * 0.3, 1, 0.12, 3);
  } else if (sc === 1 || sc === 8) {                    // Hera, four years later, closing in on the pair
    binary(sc === 1 ? 2.2 : 2.25); hera.visible = true; const g = sc === 8 ? ease(k) : k;
    const dist = sc === 1 ? 32000 : lerp(14000, 6500, g);
    const hp = V3(0.35, 0.18, 1).normalize().multiplyScalar(dist); hera.position.copy(hp); hera.lookAt(0, 0, 0); hera.rotateY(Math.PI);
    hera.rotation.z += 0.1 * Math.sin(t * 0.4);
    twoShot(hp, sc === 1 ? lerp(22, 19, ease(k)) : lerp(19, 17, g), 2.5, 6.5);
    setSun(hp.clone().normalize().add(V3(0.3, 0.6, 0))); w.ambient.intensity = 0.5;
    label(L.lab1, V3(0, 0, 0), sc === 8 ? clamp(lt * 3) : 0, -70); L.lab1.textContent = "DIDYMOS + DIMORPHOS";
    
  } else if (sc === 2) {                                // Dimorphos, wider than a football field
    dimo.visible = field.visible = true; dimo.rotation.y = 0.9 + lt * 0.08;
    const dir = V3(0.1, 0.18, 1).normalize(); w.place(DP, dir, lerp(740, 700, ease(k)), 760, 0);
    const right = new THREE.Vector3().setFromMatrixColumn(w.cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(w.cam.matrixWorld, 1);
    field.position.copy(DP).add(up.clone().multiplyScalar(-156)).add(right.clone().multiplyScalar(lerp(-10, 0, ease(k)))); field.quaternion.copy(w.cam.quaternion);
    field.material.opacity = clamp((lt - 0.4) * 3);
    label(L.lab1, DP.clone().add(up.clone().multiplyScalar(-156)), clamp((lt - 0.5) * 3), 120); L.lab1.textContent = "FOOTBALL FIELD · 110 m";
    // width bracket across Dimorphos
    const a = DP.clone().add(right.clone().multiplyScalar(-88)).add(up.clone().multiplyScalar(70)), b = DP.clone().add(right.clone().multiplyScalar(88)).add(up.clone().multiplyScalar(70));
    const [ax, ay] = w.proj(a), [bx] = w.proj(b); L.brk.style.opacity = clamp((lt - 0.2) * 3); L.brk.style.transform = `translate(${ax}px, ${ay}px)`; L.brk.style.width = `${bx - ax}px`;
    $("brkT").textContent = "151 m";
  } else if (sc === 3) {                                // the binary: Didymos five times bigger
    binary(Math.PI - 0.15 + lt * 0.05); ringOld.visible = true; ringOld.material.opacity = 0.3;
    w.place(V3(-560, 0, 0), V3(0.05, 0.3, 1), lerp(6200, 5800, ease(k)), 760, 0);
    label(L.lab1, didy.position, clamp(lt * 3), 250); L.lab1.textContent = "DIDYMOS · 730 m";
    label(L.lab2, dimo.position, clamp((lt - 0.4) * 3), 95); L.lab2.textContent = "DIMORPHOS · 151 m";
  } else if (sc === 4) {                                // DART cruising toward the pair
    dart.visible = true; binary(1.6); const dp = I.clone().multiplyScalar(40000).add(dimo.position);
    dart.position.copy(dp); dart.lookAt(dimo.position); dart.rotateX(-1.0); dart.rotateZ(0.15);
    twoShot(dp, lerp(32, 27, ease(k)), lerp(-3, 3, k), 11, dimo.position); setSun(I.clone().add(V3(0.2, 0.7, 0))); w.ambient.intensity = 0.5;
    dartGlow.visible = true; dartGlow.position.copy(dimo.position); dartGlow.scale.setScalar(900); dartGlow.material.color.set(0xd8d0c4);
    
    label(L.lab2, dimo.position, clamp((lt - 0.5) * 3), -70); L.lab2.textContent = "TARGET";
  } else if (sc === 5) {                                // DART's own view: the last seconds, rushing at the surface
    dimo.visible = true; const tEnd = HIT2 - C[5]; const g = clamp(lt / tEnd);
    const dist = loglerp(9000, 14, Math.pow(g, 1.15)); const imp = impactAt();
    look(imp.clone().add(I.clone().multiplyScalar(dist)).add(V3(0, dist * 0.04, 0)), imp, V3(0, 1, 0));
    setFov(lerp(28, 50, g)); setSun(V3(0.9, 0.5, 0.2)); w.sunSprite.visible = false;
    $("spd").textContent = Math.round(22000 * easeOut(clamp(lt / 1.4))).toLocaleString("en-US");
  } else if (sc === 6) {                                // the push: debris tail streaming off Dimorphos
    binary(Math.PI * 0.5 + lt * 0.05); const tau = 1.2 + lt * 0.5;
    w.place(V3(0, 0, 700), V3(1, 0.3, 0.12), lerp(6600, 6200, ease(k)), 820, 0);
    plume(dimo.position.clone().add(I.clone().multiplyScalar(80)), tau, 1.3, 0.6, 22);
    label(L.lab1, dimo.position, clamp(lt * 3), 100); L.lab1.textContent = "DIMORPHOS";
  } else if (sc === 7) {                                // orbit 33 minutes shorter (top view)
    didy.visible = dimo.visible = true; ringOld.visible = ringNew.visible = true; ringOld.material.opacity = 0.6;
    const a = 2.6 + lt * 0.5; dimo.position.set(Math.cos(a) * lerp(RO, RN, ease(clamp(lt / 1.2))), 0, Math.sin(a) * lerp(RO, RN, ease(clamp(lt / 1.2))));
    ringNew.material.opacity = ease(clamp(lt / 1.2));
    w.place(V3(0, 0, 0), V3(0.05, 1, 0.42), 7400, 860, 0); setSun(V3(0.3, 1, 0.4));
    const mins = Math.round(lerp(0, 33, ease(clamp((lt - 0.2) / 1.4))));
    $("mins").textContent = "−" + mins + " MIN";
    label(L.lab1, V3(-RO * 0.72, 0, -RO * 0.72), clamp(lt * 3), -40); L.lab1.textContent = "BEFORE";
    label(L.lab2, V3(RN * 0.5, 0, -RN * 0.5), clamp((lt - 0.6) * 3), 40); L.lab2.textContent = "AFTER";
  } else if (sc === 9 || sc === 10) {                   // the reveal: one whole side is a crater
    dimo.visible = true; setMorph(1); dimo.rotation.y = 0;
    const az = sc === 9 ? -0.2 + 0.08 * k : -0.12 + 0.55 * ease(k);
    const dir = I.clone().applyAxisAngle(V3(0, 1, 0), az).add(V3(0, 0.08, 0)).normalize();
    w.place(DP, dir, sc === 9 ? lerp(560, 520, easeOut(k)) : lerp(520, 600, ease(k)), 780, 0);
    setSun(I.clone().applyAxisAngle(V3(0, 1, 0), 1.25).add(V3(0, 0.35, 0))); w.ambient.intensity = 0.04;
    if (sc === 10) { const c = dimo.localToWorld(I.clone().multiplyScalar(88 * 0.33));
      label(L.lab1, c, clamp((lt - 0.3) * 3), -40); L.lab1.textContent = "CRATER"; }
  } else if (sc === 11) {                               // tumbling out of control
    dimo.visible = true; setMorph(1);
    dimo.rotation.set(0.6 * Math.sin(lt * 2.1), 0.4 + lt * 1.6, 0.5 * Math.sin(lt * 1.3 + 1));
    w.place(DP, V3(0.2, 0.2, 1), 600, 780, 0.04 * Math.sin(lt * 3));
  } else if (sc === 12) {                               // hundreds of boulders in orbit
    binary(2.4 + lt * 0.06); swarm.visible = true; swarmAt(t);
    w.place(V3(300, 0, 200), V3(0.4, 0.45, 1), lerp(5600, 4700, ease(k)), 840, 0);
  } else if (sc === 13) {                               // crater + new shape + stay the same: all three at once
    dimo.visible = true; const f = ease(clamp((lt - 0.6) / (dur - 1.6))); setMorph(f);
    dimo.rotation.y = -0.35 + 0.3 * ease(k);
    const dir = I.clone().applyAxisAngle(V3(0, 1, 0), -0.55).add(V3(0, 0.12, 0)).normalize();
    w.place(DP, dir, 640, 780, 0); setSun(I.clone().applyAxisAngle(V3(0, 1, 0), 1.15).add(V3(0, 0.4, 0)));
  } else {                                             // planetary defense: nudge an Earth-bound asteroid aside
    earth.group.visible = trA.visible = trB.visible = rockE.visible = true; earth.spin(1.8 + t * 0.04);
    setSun(V3(0.6, 0.3, 1)); w.place(V3(0.4, 0.5, 0), V3(0.12, 0.2, 1), lerp(16, 14.5, ease(k)), 800, 0);
    const g = clamp(lt / (dur - 0.3)); trA.reveal(clamp(g * 1.8)); trA.material.opacity = 0.9 * (1 - clamp((g - 0.45) * 3)) + 0.25;
    trB.reveal(clamp((g - 0.35) * 1.7)); const p = trB.curve.getPoint(clamp((g - 0.35) * 1.7));
    rockE.position.copy(g < 0.35 ? trA.curve.getPoint(g * 1.8) : p); rockE.rotation.set(t, t * 0.7, 0);
        label(L.lab2, rockE.position, clamp((lt - 0.3) * 3), 60); L.lab2.textContent = g < 0.4 ? "ON COURSE FOR EARTH" : "NUDGED AWAY";
  }
  w.draw();
}
await run(w, render);
