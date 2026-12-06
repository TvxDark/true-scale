// Landers (metres): a crewed lander (descent stage on four legs, cabin, ladder, engine) and the Soviet Venera 13 probe,
// plus engine plume and dust that blows out radially along the ground at touchdown.
import { THREE, clamp, lerp, mulberry32 } from "./space.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function foilTex(base) {
  const R = 512, c = document.createElement("canvas"); c.width = c.height = R; const g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, R, R); const r = mulberry32(8);
  for (let i = 0; i < 900; i++) { const x = r() * R, y = r() * R, s = 6 + r() * 40; g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.05 + r() * 0.12})`;
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x + (r() - 0.5) * s, y + (r() - 0.5) * s); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const cyl = (r0, r1, h, mat, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.castShadow = m.receiveShadow = true; return m; };
function strut(a, b, r, mat) { const d = b.clone().sub(a); const m = cyl(r, r, d.length(), mat, 8); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }

export function makeCrewLander(w, { env = null, scheme = "gold" } = {}) {
  const g = new THREE.Group(); w.scene.add(g);
  const foilC = scheme === "gold" ? "#b08a3a" : "#cfcfc8";
  const foil = new THREE.MeshStandardMaterial({ color: 0xffffff, map: foilTex(foilC), bumpMap: foilTex("#808080"), bumpScale: 3, roughness: 0.32, metalness: 0.85, envMap: env, envMapIntensity: 1.2 });
  const panel = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.55, metalness: 0.5, envMap: env, envMapIntensity: 0.8 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe8e8e2, roughness: 0.7, metalness: 0.05, envMap: env, envMapIntensity: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.5, metalness: 0.6, envMap: env, envMapIntensity: 0.5 });
  const leg = new THREE.MeshStandardMaterial({ color: 0x9c9a92, roughness: 0.45, metalness: 0.8, envMap: env, envMapIntensity: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.05, metalness: 0.9, envMap: env, envMapIntensity: 1.5 });
  // descent stage: octagonal, foil-wrapped, its base 1.5 m above the footpads
  const ds = cyl(2.3, 2.3, 1.7, foil, 8); ds.position.y = 2.35; ds.rotation.y = Math.PI / 8; g.add(ds);
  const bell = cyl(0.45, 0.8, 0.9, dark, 24); bell.position.y = 1.15; g.add(bell);
  const throat = cyl(0.3, 0.45, 0.3, leg, 16); throat.position.y = 1.65; g.add(throat);
  // legs (4), footpads
  const pads = [];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const dir = V(Math.cos(a), 0, Math.sin(a));
    const top = dir.clone().multiplyScalar(2.05).add(V(0, 3.0, 0)), foot = dir.clone().multiplyScalar(4.1).add(V(0, 0.25, 0)), low = dir.clone().multiplyScalar(2.1).add(V(0, 1.6, 0));
    g.add(strut(top, foot, 0.11, leg)); g.add(strut(low, foot.clone().add(V(0, 0.35, 0)), 0.06, leg));
    const side = V(-dir.z, 0, dir.x); g.add(strut(low.clone().addScaledVector(side, 1.0), foot.clone().add(V(0, 0.3, 0)), 0.05, leg)); g.add(strut(low.clone().addScaledVector(side, -1.0), foot.clone().add(V(0, 0.3, 0)), 0.05, leg));
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), leg); pad.position.copy(foot).add(V(0, 0.17, 0)); pad.castShadow = pad.receiveShadow = true; g.add(pad); pads.push(foot.clone().setY(0));
    const probe = cyl(0.015, 0.015, 1.4, leg, 6); probe.position.copy(foot).add(V(0, -0.5, 0)); if (i !== 0) g.add(probe); }
  // ladder on leg 0 (front, +x+z diagonal), and a porch
  { const a = Math.PI / 4, dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-dir.z, 0, dir.x);
    const top = dir.clone().multiplyScalar(2.25).add(V(0, 2.9, 0)), bot = dir.clone().multiplyScalar(3.85).add(V(0, 0.6, 0));
    for (const s of [-1, 1]) g.add(strut(top.clone().addScaledVector(side, s * 0.32), bot.clone().addScaledVector(side, s * 0.32), 0.025, leg));
    for (let k = 0; k <= 8; k++) { const p = top.clone().lerp(bot, k / 8); g.add(strut(p.clone().addScaledVector(side, -0.32), p.clone().addScaledVector(side, 0.32), 0.018, leg)); }
    const porch = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.8), panel); porch.position.copy(dir.clone().multiplyScalar(2.45).add(V(0, 3.25, 0))); porch.rotation.y = -a + Math.PI / 2; porch.castShadow = true; g.add(porch);
    g.userData.ladder = { top, bot, dir, side }; }
  // cabin (ascent stage): faceted body, windows, hatch, RCS quads, antenna
  const cab = new THREE.Group(); cab.position.y = 3.2; g.add(cab);
  { const body = cyl(1.5, 1.75, 2.0, panel, 8); body.position.y = 1.0; body.rotation.y = Math.PI / 8; cab.add(body);
    const front = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.0), panel); front.position.set(1.15, 1.05, 1.15); front.rotation.y = -Math.PI / 4; front.castShadow = true; cab.add(front);
    for (const s of [-1, 1]) { const win = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.05), glass); win.position.set(1.15 + 0.38 * s * 0.707, 1.55, 1.15 - 0.38 * s * 0.707).addScaledVector(V(0.707, 0, 0.707), 0.53); win.rotation.y = -Math.PI / 4; cab.add(win); }
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.06), white); hatch.position.set(1.15, 0.5, 1.15).addScaledVector(V(0.707, 0, 0.707), 0.52); hatch.rotation.y = -Math.PI / 4; cab.add(hatch);
    const top = cyl(0.55, 0.55, 0.5, white, 20); top.position.y = 2.25; cab.add(top);
    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), foil); tank.position.set(-1.5, 1.0, 0); tank.scale.set(0.8, 1, 0.8); tank.castShadow = true; cab.add(tank);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const q = new THREE.Group(); q.position.set(Math.cos(a) * 1.9, 1.8, Math.sin(a) * 1.9); cab.add(q);
      q.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), white)); for (const [dx, dy, dz] of [[0, 0.25, 0], [0, -0.25, 0], [0.25 * Math.cos(a), 0, 0.25 * Math.sin(a)]]) { const n = cyl(0.04, 0.08, 0.18, dark, 10); n.position.set(dx, dy, dz); if (dy === 0) n.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), 0, Math.sin(a))); else if (dy < 0) n.rotation.x = Math.PI; q.add(n); } }
    const mast = cyl(0.03, 0.03, 0.9, leg, 6); mast.position.set(-0.6, 2.6, -0.8); cab.add(mast);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 8, 0, Math.PI * 2, 0, 0.9), white); dish.material = white; dish.position.set(-0.6, 3.05, -0.8); dish.rotation.x = 2.2; cab.add(dish); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // engine plume (faint in vacuum) + nozzle glow
  const plume = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfd4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  plume.position.y = 0.7 - 3; g.add(plume); plume.castShadow = false;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color: 0xcfe0ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); glow.position.y = 0.6; glow.scale.setScalar(3); g.add(glow);
  g.userData = { ...g.userData, plume, glow, pads, padY: 0.25 };
  return g;
}

// Venera 13 (1982): pressure sphere on a toothed crushable landing ring, aerobraking disc above, helical antenna on top
export function makeVenera(w, { env = null } = {}) {
  const g = new THREE.Group(); w.scene.add(g);
  const paint = new THREE.MeshStandardMaterial({ color: 0xc9c6bd, roughness: 0.55, metalness: 0.35, envMap: env, envMapIntensity: 0.7 });
  const met = new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.35, metalness: 0.85, envMap: env, envMapIntensity: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2a28, roughness: 0.5, metalness: 0.4, envMap: env, envMapIntensity: 0.4 });
  // landing ring (crushable) with teeth around the rim, as seen in the probe's own photos
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.14, 14, 64), met); ring.rotation.x = Math.PI / 2; ring.position.y = 0.14; g.add(ring);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.08, 0.18, 64, 1, true), met); skirt.position.y = 0.09; g.add(skirt);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 3), met); t.position.set(Math.cos(a) * 1.16, 0.12, Math.sin(a) * 1.16); t.rotation.set(0, -a, -Math.PI / 2); g.add(t); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8), met); s.position.set(Math.cos(a) * 0.72, 0.42, Math.sin(a) * 0.72); s.rotation.set(-Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55); g.add(s); }
  const sph = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 32), paint); sph.position.y = 0.95; g.add(sph);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.03, 8, 64), met); band.rotation.x = Math.PI / 2; band.position.y = 0.95; g.add(band);
  for (const s of [-1, 1]) { const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16), met); cam.position.set(s * 0.6, 0.72, 0.05); cam.rotation.z = Math.PI / 2 - s * 0.5; g.add(cam);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), dark); lens.position.set(s * 0.7, 0.66, 0.05); lens.rotation.y = s * Math.PI / 2; lens.rotation.x = 0.5; g.add(lens); }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.45, 24), paint); neck.position.y = 1.72; g.add(neck);
  // aerobraking disc with scalloped edge
  const sh = new THREE.Shape(); const N = 24; for (let i = 0; i <= N * 8; i++) { const a = i / (N * 8) * Math.PI * 2; const r = 1.05 - 0.05 * Math.pow(Math.abs(Math.sin(a * N / 2)), 0.6); if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  const disc = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 4 }), paint); disc.rotation.x = -Math.PI / 2; disc.position.y = 1.95; g.add(disc);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.2, 32, 1, true), met); cone.position.y = 2.1; g.add(cone);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.55, 24), dark); ant.position.y = 2.45; g.add(ant);
  for (let k = 0; k < 7; k++) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.012, 6, 24), met); h.rotation.x = Math.PI / 2 + 0.12; h.position.y = 2.22 + k * 0.075; g.add(h); }
  // colour calibration bar on a short arm, lying on the ground (visible in the real photos)
  const bar = new THREE.Group(); g.add(bar); bar.position.set(0.3, 0.06, 1.45);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.08), new THREE.MeshStandardMaterial({ color: [0xffffff, 0x222222, 0xc03030, 0x30a040, 0x3050c0, 0xffffff][i], roughness: 0.6 })); m.position.z = i * 0.08; bar.add(m); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// dust blown out by an engine (or kicked by a step / jump): analytic particles, deterministic in time
export function makeDust(w, n = 2400, color = 0xb8aa98) {
  const pos = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n); const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("al", new THREE.BufferAttribute(al, 1)); geo.setAttribute("sz", new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { col: { value: new THREE.Color(color) }, lit: { value: 1 } },
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute float al; attribute float sz; varying float vA; void main(){ vA = al; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(sz * 900.0 / -mv.z, 1.0, 160.0); gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 col; uniform float lit; varying float vA; void main(){
#include <logdepthbuf_fragment>
vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)) * vA; if (a < 0.003) discard; gl_FragColor = vec4(col * lit, a); }` });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; w.scene.add(pts);
  const r = mulberry32(17); const P = []; for (let i = 0; i < n; i++) P.push([r(), r(), r(), r(), r()]);
  // mode "vacuum": thin radial sheet, ballistic, no drag; "air": billowing cloud that slows and spreads; "puff": small burst at a point
  function update(t, opts) { if (opts.events) { const ev = opts.events; let k = 0; for (let i = 0; i < n; i++) { const e = ev[i % ev.length]; one(i, t, { ...opts, ...e }); } finish(); return; } for (let i = 0; i < n; i++) one(i, t, opts); finish(); }
  function finish() { geo.attributes.position.needsUpdate = geo.attributes.al.needsUpdate = geo.attributes.sz.needsUpdate = true; pts.visible = true; }
  function one(i, t, { cx = 0, cz = 0, H = () => 0, mode = "vacuum", t0 = 0, t1 = 3, strength = 1, rMax = 60, g = 3.7, opacity = 0.5 } = {}) {
    { const k = i; const [a, b, c, d, e] = P[i]; const te = lerp(t0, t1, a); const age = t - te; let x = 0, y = -1e4, z = 0, A = 0, S = 0;
      if (age > 0) { const th = b * Math.PI * 2;
        if (mode === "vacuum") { const v = (15 + 45 * c) * strength, el = 0.02 + 0.08 * d; const rr = Math.min(rMax * 1.5, 1.2 + v * age); x = cx + Math.cos(th) * rr; z = cz + Math.sin(th) * rr;
          y = H(x, z) + Math.max(0.02, v * el * age - 0.5 * g * age * age); A = opacity * 0.35 * (1 - clamp(rr / rMax)) * clamp(age * 6) * (0.5 + 0.5 * e); S = 0.25 + 0.6 * e * (0.5 + rr / rMax); }
        else if (mode === "air") { const v = (4 + 10 * c) * strength, tau = 1.2 + d; const rr = 1.5 + v * tau * (1 - Math.exp(-age / tau)); x = cx + Math.cos(th) * rr; z = cz + Math.sin(th) * rr;
          y = H(x, z) + 0.2 + (0.4 + 2.5 * d) * (1 - Math.exp(-age / 1.5)) * strength + age * 0.15; A = opacity * clamp(age * 3) * Math.exp(-age / (3 + 3 * e)); S = 0.6 + (1.2 + age * 0.8) * e; }
        else if (mode === "puff") { const v = (0.4 + 1.6 * c) * strength; const rr = v * Math.min(age, 1.5) * (1 - Math.min(age, 1.5) / 3); x = cx + Math.cos(th) * rr; z = cz + Math.sin(th) * rr;
          y = H(x, z) + Math.max(0.01, (0.3 + 0.8 * d) * strength * age - 0.5 * g * age * age * 0.5); A = opacity * clamp(age * 8) * Math.exp(-age / (0.6 + e)); S = 0.03 + 0.06 * e; } }
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; al[k] = A; sz[k] = S; }
  }
  return { pts, update, mat };
}
