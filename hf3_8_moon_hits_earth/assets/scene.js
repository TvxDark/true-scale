// What if the Moon hit Earth?  Real physics: radial two-body free fall (integrated), 9.89 km/s impact,
// ejecta on ballistic paths under Earth's real gravity (GM = 398,600 km^3/s^2). Units: 1 = Earth radius (6,371 km).
import { THREE, createWorld, makeEarth, makeMoon, makeGlow, run, shot, clamp, ease, easeOut, easeIn, lerp, loglerp, V3, W, H, mulberry32 } from "./lib/space.js";

const C = window.__CUTS;
const TURN = 2 * Math.PI / C[C.length - 1];          // one full planet rotation over the video (seamless loop)
const $ = (id) => document.getElementById(id);
const rad = THREE.MathUtils.degToRad;
const LOG = { pv: "#include <common>\n#include <logdepthbuf_pars_vertex>\n", v: "#include <logdepthbuf_vertex>\n",
  pf: "#include <common>\n#include <logdepthbuf_pars_fragment>\n", f: "#include <logdepthbuf_fragment>\n",
  out: "#include <tonemapping_fragment>\n#include <colorspace_fragment>\n" };
const RE = 6371, RM = 1737.4 / RE;                       // Moon radius in Earth radii (0.2727)

// ---------------------------------------------------------------- the fall: integrate r'' = -GM/r^2 from 384,400 km at rest
const MU = 398600.4 * 1.0123;                             // km^3/s^2, Earth + Moon
const FALL = []; { let r = 384400, v = 0, t = 0; const dt = 20, rc = RE + 1737.4;
  while (r > rc) { FALL.push([t, r, -v]); const a = -MU / (r * r); v += a * dt; r += v * dt; t += dt; } FALL.push([t, rc, -v]); }
const T_HIT = FALL[FALL.length - 1][0];                   // ~4.82 days
function fallAt(ts) { ts = clamp(ts, 0, T_HIT); let lo = 0, hi = FALL.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (FALL[m][0] <= ts) lo = m; else hi = m; }
  const [t0, r0, v0] = FALL[lo], [t1, r1, v1] = FALL[hi], f = (ts - t0) / Math.max(1e-9, t1 - t0); return [lerp(r0, r1, f), lerp(v0, v1, f)]; }
function timeAtR(r) { for (let i = 0; i < FALL.length; i++) if (FALL[i][1] <= r) return FALL[i][0]; return T_HIT; }
const T10 = timeAtR(38440);                               // one tenth of the distance
const V_HIT = FALL[FALL.length - 1][2];                   // ~9.89 km/s

const w = await createWorld({ textures: ["earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "moon.jpg"] });
const earth = makeEarth(w);
const moon = makeMoon(w); moon.scale.setScalar(RM);
const theia = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64),
  new THREE.MeshStandardMaterial({ map: w.T.moon, bumpMap: w.T.moon, bumpScale: 2, color: 0xc48a62, roughness: 1, metalness: 0 }));
theia.scale.setScalar(0.53); w.scene.add(theia);         // Theia: about Mars-sized (0.53 Earth radii)
const gEarth = makeGlow(w, 0x6fb0ff, w.softGlow), gMoon = makeGlow(w, 0xffffff, w.softGlow);
const fire = makeGlow(w, 0xffe2b0, w.softGlow), fire2 = makeGlow(w, 0xff7a2a, w.softGlow), heatGlow = makeGlow(w, 0xff5a1a, w.softGlow);

// impact axis (world): the Moon falls straight down this line onto the point A on Earth's surface
const A = V3(-0.28, 0.62, 0.73).normalize();
const SPIN = 2.05;                                        // Earth held still during the impact (the impact point stays put)

// ---------------------------------------------------------------- molten surface overlay (rides with the globe)
const lavaU = { imp: { value: V3(0, 1, 0) }, shock: { value: -1 }, shockA: { value: 0 }, front: { value: 0 }, steam: { value: 0 }, time: { value: 0 }, spec: { value: w.T.earth_spec }, on: { value: 0 } };
const lava = new THREE.Mesh(new THREE.SphereGeometry(1.0095, 192, 96), new THREE.ShaderMaterial({
  uniforms: lavaU, transparent: true, depthWrite: false,
  vertexShader: LOG.pv + `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform vec3 imp; uniform float front, steam, time, on, shock, shockA; uniform sampler2D spec; varying vec2 vUv; varying vec3 vP;
    float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
                 mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p *= 2.07; a *= 0.5; } return s; }
    void main(){\n` + LOG.f + `
      if (on < 0.5) discard;
      float ang = acos(clamp(dot(vP, imp), -1.0, 1.0));
      float m = 1.0 - smoothstep(front - 0.04, front, ang);
      float c = fbm(vP * 5.0 + vec3(0.0, time * 0.015, 0.0));
      float cr = fbm(vP * 14.0 - vec3(time * 0.02));
      float hot = exp(-ang * 1.4);
      vec3 lavaC = mix(vec3(0.10, 0.02, 0.01), vec3(0.95, 0.28, 0.04), smoothstep(0.38, 0.72, c + hot * 0.25));
      lavaC += vec3(1.6, 0.75, 0.22) * pow(1.0 - abs(cr - 0.5) * 2.0, 10.0) * (0.6 + hot);
      lavaC += vec3(2.2, 1.5, 0.8) * exp(-ang * 9.0) * 1.2;
      float edge = front > 0.0 ? exp(-pow((ang - front) / 0.025, 2.0)) : 0.0;
      float ocean = smoothstep(0.25, 0.6, texture2D(spec, vUv).r);
      float st = (1.0 - smoothstep(steam - 0.1, steam, ang)) * (1.0 - m) * ocean * (0.55 + 0.35 * fbm(vP * 8.0 + time * 0.05));
      float sk = shock > 0.0 ? exp(-pow((ang - shock) / 0.018, 2.0)) * shockA * (0.7 + 0.6 * fbm(vP * 20.0)) : 0.0;
      float dust = shock > 0.0 ? (1.0 - smoothstep(shock - 0.25, shock, ang)) * (1.0 - m) * 0.45 * shockA * fbm(vP * 6.0 + time * 0.03) : 0.0;
      vec3 col = lavaC * m + vec3(2.6, 1.5, 0.6) * edge + vec3(0.78, 0.76, 0.74) * st + vec3(2.4, 2.0, 1.6) * sk + vec3(0.42, 0.33, 0.26) * dust;
      float a = clamp(max(max(max(m, edge), st * 0.6), max(sk, dust)), 0.0, 1.0);
      gl_FragColor = vec4(col, a);\n` + LOG.out + `}`,
}));
earth.earth.add(lava);

// ---------------------------------------------------------------- vapour plume: a turbulent fireball of vaporised rock rising from the contact point
const plumeU = { heat: { value: 1 }, time: { value: 0 }, op: { value: 0 } };
const plume = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.ShaderMaterial({
  uniforms: plumeU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: LOG.pv + `varying vec3 vN; varying vec3 vW; varying vec3 vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vW = mv.xyz;
    gl_Position = projectionMatrix * mv;\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform float heat, time, op; varying vec3 vN; varying vec3 vW; varying vec3 vP;
    float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
                 mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p *= 2.1; a *= 0.5; } return s; }
    void main(){\n` + LOG.f + `
      float facing = abs(dot(normalize(vN), normalize(-vW)));
      float n = fbm(vP * 3.2 + vec3(0.0, -time * 0.6, time * 0.25));
      float n2 = fbm(vP * 9.0 - vec3(time * 0.9));
      float dens = pow(facing, 1.4) * smoothstep(0.32, 0.78, n) * (0.55 + 0.7 * n2);
      vec3 white = vec3(1.5, 1.3, 1.0), orange = vec3(1.25, 0.42, 0.09), smoke = vec3(0.3, 0.1, 0.03);
      vec3 col = mix(smoke, mix(orange, white, smoothstep(0.55, 0.95, heat + 0.3 * n)), smoothstep(0.0, 0.5, heat + 0.25 * n));
      gl_FragColor = vec4(col * dens * op, 1.0);\n` + LOG.out + `}`,
}));
plume.frustumCulled = false; w.scene.add(plume);
const entry = makeGlow(w, 0xffb070, w.softGlow);

// ---------------------------------------------------------------- tidal bulge (shown exaggerated)
const bulge = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.ShaderMaterial({
  uniforms: { a: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: LOG.pv + `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vW = mv.xyz;
    gl_Position = projectionMatrix * mv;\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform float a; varying vec3 vN; varying vec3 vW; void main(){\n` + LOG.f + `
    float fr = pow(1.0 - abs(dot(normalize(vN), normalize(-vW))), 2.0);
    gl_FragColor = vec4(vec3(0.2, 0.75, 1.0) * (0.12 + 1.4 * fr) * a, 1.0); }`,
}));
w.scene.add(bulge);

// ---------------------------------------------------------------- ejecta: ballistic particles, recomputed from launch every frame (deterministic)
const NP = 6000, rnd = mulberry32(8080), P = [];
for (let i = 0; i < NP; i++) {
  const u = rnd();
  P.push({ tl: 900 * u * u, phi: rnd() * Math.PI * 2, v: (1.2 + 8.6 * Math.pow(rnd(), 1.7)) / RE, el: rad(28 + 36 * rnd()), j: rnd() });
}
const pos = new Float32Array(NP * 3), aT = new Float32Array(NP), aA = new Float32Array(NP), aS = new Float32Array(NP);
for (let i = 0; i < NP; i++) aS[i] = P[i].j > 0.88 ? 2.4 + 2.0 * (P[i].j - 0.88) / 0.12 : 1.0;
const pg = new THREE.BufferGeometry();
pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pg.setAttribute("aT", new THREE.BufferAttribute(aT, 1)); pg.setAttribute("aA", new THREE.BufferAttribute(aA, 1)); pg.setAttribute("aS", new THREE.BufferAttribute(aS, 1));
const pts = new THREE.Points(pg, new THREE.ShaderMaterial({
  uniforms: { size: { value: 34 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: LOG.pv + `attribute float aT; attribute float aA; attribute float aS; uniform float size; varying float vT; varying float vA;
    void main(){ vT = aT; vA = aA; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(size * aS * (0.6 + aT) / -mv.z, 1.2, 14.0 * aS);\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `varying float vT; varying float vA; void main(){\n` + LOG.f + `
    float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d) * vA; if (a < 0.003) discard;
    vec3 col = mix(vec3(0.55, 0.07, 0.02), vec3(1.0, 0.5, 0.12), smoothstep(0.0, 0.45, vT));
    col = mix(col, vec3(1.7, 1.45, 1.1), smoothstep(0.6, 1.0, vT));
    gl_FragColor = vec4(col * a, a); }`,
}));
pts.frustumCulled = false; w.scene.add(pts);
const GMU = 398600.4 / (RE * RE * RE);                    // Earth GM in (Earth radii)^3 / s^2
// tau: seconds since contact.  axis: unit impact direction.  rm: impactor radius.  vin: impactor speed (R/s)
function ejecta(tau, axis, rm, vin, lat = 0) {
  const b1 = new THREE.Vector3().crossVectors(axis, Math.abs(axis.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0)).normalize(), b2 = new THREE.Vector3().crossVectors(axis, b1);
  const tBury = (1 + rm - Math.sqrt(Math.max(0, 1 - rm * rm))) / vin;
  for (let i = 0; i < NP; i++) {
    const p = P[i]; const age = tau - p.tl;
    if (age <= 0) { aA[i] = 0; pos[i * 3] = pos[i * 3 + 1] = pos[i * 3 + 2] = 0; continue; }
    // launch from the contact ring at launch time (sphere-sphere intersection), widening after burial
    const tL = p.tl; let ang;
    if (tL < tBury) { const d = 1 + rm - vin * tL; const x = (d * d + 1 - rm * rm) / (2 * d); ang = Math.acos(clamp(x, -1, 1)); }
    else ang = Math.asin(Math.min(1, rm)) + (tL - tBury) * 0.00045;
    ang = Math.max(ang, 0.02) * (0.96 + 0.08 * p.j);
    const dirH = b1.clone().multiplyScalar(Math.cos(p.phi)).add(b2.clone().multiplyScalar(Math.sin(p.phi)));
    const n = axis.clone().multiplyScalar(Math.cos(ang)).add(dirH.clone().multiplyScalar(Math.sin(ang))).normalize();
    const tH = dirH.clone().sub(n.clone().multiplyScalar(dirH.dot(n))).normalize();   // horizontal, away from the impact
    let x = n.x * 1.002, y = n.y * 1.002, z = n.z * 1.002;
    let vx = (n.x * Math.sin(p.el) + tH.x * Math.cos(p.el)) * p.v, vy = (n.y * Math.sin(p.el) + tH.y * Math.cos(p.el)) * p.v, vz = (n.z * Math.sin(p.el) + tH.z * Math.cos(p.el)) * p.v;
    let t = 0, landed = false;
    while (t < age) {
      const dt = Math.min(age - t, t < 400 ? 8 : 30); const r2 = x * x + y * y + z * z, r = Math.sqrt(r2), g = GMU / (r2 * r);
      vx -= x * g * dt; vy -= y * g * dt; vz -= z * g * dt; x += vx * dt; y += vy * dt; z += vz * dt; t += dt;
      if (x * x + y * y + z * z < 1.0) { landed = true; break; }
    }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    aT[i] = Math.exp(-age / 900) * (0.6 + 0.4 * p.j);
    aA[i] = landed ? Math.max(0, 1 - (age - t) / 200) * 0.6 : 0.85 * clamp(age / 20);
  }
  pg.attributes.position.needsUpdate = true; pg.attributes.aT.needsUpdate = true; pg.attributes.aA.needsUpdate = true;
}

// ---------------------------------------------------------------- night sky for the ground views
const skyU = { up: { value: V3(0, 1, 0) }, sunDir: { value: w.SUN }, moonDir: { value: V3(0, 1, 0) }, moonGlow: { value: 0 } };
const skyScene = new THREE.Scene();
skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 96, 48), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 up, sunDir, moonDir; uniform float moonGlow; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float e = dot(d, up); float el = max(e, 0.0);
      vec3 col = mix(vec3(0.025, 0.04, 0.09), vec3(0.004, 0.008, 0.025), pow(el, 0.5));
      float md = max(dot(d, moonDir), 0.0);
      col += vec3(0.25, 0.32, 0.45) * pow(md, 400.0) * moonGlow * 0.12 + vec3(0.06, 0.08, 0.13) * pow(md, 30.0) * moonGlow * 0.06;
      vec3 q = floor(d * 900.0); float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      col += vec3(0.85, 0.9, 1.0) * step(0.9994, h) * smoothstep(0.02, 0.3, e) * (0.35 + 0.65 * fract(h * 917.0)) * (1.0 - 0.6 * clamp(moonGlow, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);\n` + LOG.out + `}`,
})));

// ---------------------------------------------------------------- helpers
function setSun(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function setFov(f) { w.cam.fov = f; w.cam.updateProjectionMatrix(); w.bgCam.fov = f; w.bgCam.updateProjectionMatrix(); }
function showGlobe(on) { earth.earth.visible = earth.clouds.visible = earth.atmo.visible = on; }
const SIDE = new THREE.Vector3().crossVectors(A, V3(0, 0, 1)).normalize(), SIDE2 = new THREE.Vector3().crossVectors(A, SIDE).normalize();
const L = {}; ["lab1", "lab2", "ghost", "glint", "ground", "arrow", "hud"].forEach((i) => (L[i] = $(i)));
function label(el, p, on, dy = -60) { const [x, y] = w.proj(p); el.style.opacity = on; el.style.transform = `translate(${x}px, ${y}px) translate(-50%, ${dy}px)`; }
const fmt = (n) => Math.round(n).toLocaleString("en-US");
function hud(ts) { let [r, v] = fallAt(ts); if (ts >= T_HIT) v = V_HIT; const d = ts / 86400;
  L.hud.style.opacity = 1; $("hd").textContent = d.toFixed(2); $("hr").textContent = fmt(r); $("hv").textContent = v.toFixed(2); }
const HOOK = (f) => ({ dir: SIDE.clone().multiplyScalar(0.92).add(A.clone().multiplyScalar(0.12)).add(SIDE2.clone().multiplyScalar(-0.36)).normalize(), dist: lerp(6.4, 5.7, f) });

function reset(t) {
  w.setBg(null); setFov(40); showGlobe(true); earth.group.visible = moon.visible = true;
  plume.visible = entry.visible = theia.visible = bulge.visible = pts.visible = gEarth.visible = gMoon.visible = fire.visible = fire2.visible = heatGlow.visible = false;
  lavaU.on.value = 0; lavaU.front.value = 0; lavaU.steam.value = 0; lavaU.time.value = t; lavaU.shock.value = -1; lavaU.shockA.value = 0; plumeU.time.value = t;
  earth.uniforms.lights.value = 1; earth.uniforms.time.value = t; earth.uniforms.dayAmb.value = 0.05; earth.clouds.material.opacity = 1;
  moon.material.emissive.setRGB(0, 0, 0); w.sunSprite.visible = true; w.sunSprite.scale.setScalar(110); w.sunLight.intensity = 3.2;
  ["lab1", "lab2", "ghost", "glint", "ground", "arrow", "hud"].forEach((i) => (L[i].style.opacity = 0));
  setSun(V3(0.95, 0.15, -0.25)); earth.spin(SPIN);
}
// impact sequence state at tau seconds after contact (tau < 0: still falling)
function impact(tau) {
  const vin = V_HIT / RE;
  const d = 1 + RM - vin * tau;                      // Moon centre distance from Earth centre
  moon.visible = d > 1 - RM * 0.6; moon.position.copy(A).multiplyScalar(d);
  earth.earth.updateMatrixWorld(true);
  lavaU.imp.value.copy(A).applyQuaternion(earth.earth.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  if (tau > -150 && tau <= 0) {                     // last ~1,500 km: air in front of the Moon is compressed to white-hot plasma
    const g = Math.pow(clamp((tau + 150) / 150), 1.4);
    entry.visible = true; entry.position.copy(A).multiplyScalar(1 + Math.max(0, d - 1 - RM) * 0.5 + 0.01); entry.scale.setScalar(0.6 + 2.4 * g); entry.material.opacity = Math.min(1, 1.2 * g);
    moon.material.emissive.setRGB(1.0, 0.45, 0.15).multiplyScalar(0.08 * g);
    lavaU.on.value = 1; lavaU.shock.value = 0.0001; lavaU.shockA.value = 0;
  }
  if (tau > 0) {
    lavaU.on.value = 1;
    lavaU.shock.value = Math.min(Math.PI, 0.03 + 0.0016 * tau); lavaU.shockA.value = Math.exp(-tau / 1400) * (tau < 1900 ? 1 : 0);
    const pr = 0.06 + 0.48 * (1 - Math.exp(-tau / 260));  // plume rises above the atmosphere and keeps spreading
    plume.visible = true; plume.position.copy(A).multiplyScalar(1.0); plume.scale.setScalar(pr);
    plumeU.heat.value = Math.exp(-tau / 500); plumeU.op.value = clamp(tau / 6) * Math.exp(-tau / 900) * 0.75;
    lavaU.front.value = Math.min(Math.PI + 0.1, 0.36 * Math.sqrt(Math.max(0, tau - 20) / 300));
    lavaU.steam.value = Math.min(Math.PI + 0.2, lavaU.front.value * 1.22 + 0.06);
    pts.visible = true; ejecta(tau, A, RM, vin);
    const fl = Math.exp(-tau / 260);
    fire.visible = fire2.visible = true; fire.position.copy(A).multiplyScalar(1.05); fire.scale.setScalar(0.9 + 2.4 * (1 - fl) + 6.5 * Math.exp(-tau / 22)); fire.material.opacity = Math.min(1, 0.3 + 0.7 * fl + 0.5 * Math.exp(-tau / 22));
    fire2.position.copy(A).multiplyScalar(1.1); fire2.scale.setScalar(1.6 + 3 * (1 - Math.exp(-tau / 900))); fire2.material.opacity = 0.55 * Math.exp(-tau / 4000) + 0.15;
    moon.material.emissive.setRGB(1.0, 0.32, 0.06).multiplyScalar(0.1 + clamp(tau / 250) * 0.25);
    heatGlow.visible = true; heatGlow.position.set(0, 0, 0); heatGlow.scale.setScalar(3.4); heatGlow.material.opacity = 0.5 * clamp(lavaU.front.value / 2.2);
    earth.clouds.material.opacity = 1 - clamp(lavaU.front.value / 2.4);
    earth.uniforms.lights.value = clamp(1 - tau / 200);
  }
}

function render(t) {
  reset(t);
  const [sc, lt, dur, k] = shot(C, t);

  if (sc === 0 || sc === 12) {                          // hook: the Moon a few thousand km from impact (shot 12 ends on shot 0's first frame)
    const f = sc === 0 ? easeOut(k) * 0.5 : 0.5 * (1 - ease(k));
    earth.spin(SPIN + t * TURN); impact(-1.4e4 * (1 - f * 0.25) / 60);              // Moon ~0.3 Earth radii above the surface
    const P = HOOK(f); w.place(A.clone().multiplyScalar(1.05), P.dir, P.dist, 1000, 0);
  } else if (sc === 1) {                                // true scale: the Moon stops in its orbit, then starts to fall
    earth.spin(1.2 + t * TURN); const N = V3(0, 1, 0), dM = V3(0, 0, -1);
    const stopF = clamp((lt - 1.1) / 0.6);
    const ang = -0.08 * (1 - stopF) * (1 - ease(clamp(lt / 1.7)));
    const r = 384400 / RE * (1 - 0.01 * easeIn(clamp((lt - 1.9) / (dur - 1.9))));
    const mp = dM.clone().applyAxisAngle(N, ang).multiplyScalar(r); moon.position.copy(mp);
    w.place(V3(0, 0, -r * 0.5), N.clone().add(V3(0, 0, 0.02)).normalize(), 172, 1030, 0);
    gEarth.visible = gMoon.visible = true; gEarth.position.set(0, 0, 0); gEarth.scale.setScalar(6); gMoon.position.copy(mp); gMoon.scale.setScalar(2.6);
    label(L.lab1, V3(0, 0, 0), 1, 40); label(L.lab2, mp, clamp(lt * 3), 34);
    $("lab1").textContent = "EARTH"; $("lab2").textContent = "MOON · 384,400 km";
    L.arrow.style.opacity = 1; $("orbit").style.opacity = 1 - stopF; $("arrowline").style.opacity = clamp((lt - 1.9) * 3);
    const [ex, ey] = w.proj(V3(0, 0, 0)), [mx, my] = w.proj(mp);
    $("arrowline").setAttribute("x1", mx); $("arrowline").setAttribute("y1", my + 30); $("arrowline").setAttribute("x2", ex); $("arrowline").setAttribute("y2", ey - 40);
    const [ox, oy] = w.proj(V3(0, 0, 0)); const pr = Math.abs(my - oy);
    $("orbit").setAttribute("cx", ox); $("orbit").setAttribute("cy", oy); $("orbit").setAttribute("r", pr);
  } else if (sc === 2) {                                // chase cam behind the falling Moon (day 0 -> 3)
    const ts = lerp(0.15, 3.0, ease(k)) * 86400; hud(ts);
    const [r] = fallAt(ts); const dist = r / RE; moon.position.copy(A).multiplyScalar(dist); earth.spin(1.7 + t * TURN);
    setSun(V3(0.6, 0.2, -0.75));
    const back = A.clone().multiplyScalar(dist + 1.6).add(SIDE.clone().multiplyScalar(0.16)).add(SIDE2.clone().multiplyScalar(0.36));
    w.cam.position.copy(back); w.cam.up.copy(SIDE2); w.cam.lookAt(V3(0, 0, 0));
    w.cam.near = 0.01; w.cam.far = 1e4; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
    gEarth.visible = true; gEarth.position.set(0, 0, 0); gEarth.scale.setScalar(2.6); gEarth.material.opacity = 0.35;
  } else if (sc === 3 || sc === 4) {                    // from the ground at night: the Moon grows (ghost ring = today's Moon)
    const ts = sc === 3 ? lerp(3.0, 4.45, ease(k)) * 86400 : T10 + (k - 0.5) * 1200; hud(ts);
    const [r] = fallAt(ts); const dist = r / RE; moon.position.copy(A).multiplyScalar(dist); moon.rotation.set(0, 1.4, 0);
    w.setBg(skyScene); showGlobe(false); w.sunSprite.visible = false;
    const beta = rad(70); const u = A.clone().multiplyScalar(Math.cos(beta)).add(SIDE.clone().multiplyScalar(Math.sin(beta))).normalize();
    const camP = u.clone().multiplyScalar(1.00002), toM = moon.position.clone().sub(camP).normalize();
    const fov = sc === 3 ? 40 : 25; setFov(fov); const f = (H / 2) / Math.tan(rad(fov / 2));
    const el = Math.asin(clamp(toM.dot(u))), dl = Math.atan(200 / f), pitch = el - dl;
    const hz = toM.clone().sub(u.clone().multiplyScalar(toM.dot(u))).normalize();
    const look = hz.clone().multiplyScalar(Math.cos(pitch)).add(u.clone().multiplyScalar(Math.sin(pitch)));
    w.cam.position.copy(camP); w.cam.up.copy(u); w.cam.lookAt(camP.clone().add(look));
    w.cam.near = 1e-5; w.cam.far = 200; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
    setSun(toM.clone().multiplyScalar(-1).add(u.clone().multiplyScalar(-0.35)));  // Sun behind us, below the horizon -> full Moon
    skyU.up.value.copy(u); skyU.moonDir.value.copy(toM); skyU.moonGlow.value = 0.5 + 2.5 * clamp((60 - dist) / 54);
    const hy = H / 2 + Math.tan(pitch) * f;
    L.ground.style.opacity = 1; L.ground.style.transform = `translateY(${hy - 120}px)`;
    const angD = 2 * Math.atan(RM / moon.position.distanceTo(camP)), px = angD * f;
    const [mx, my] = w.proj(moon.position);
    const g0 = 2 * Math.atan(RM / (384400 / RE)) * f;   // today's Moon (0.52 deg) for comparison
    L.ghost.style.opacity = sc === 3 ? clamp(lt * 3) : 1; L.ghost.style.transform = `translate(${mx + px / 2 + g0 / 2 + 70}px, ${my}px)`;
    $("ghostc").setAttribute("r", Math.max(4, g0 / 2));
    L.glint.style.opacity = clamp(0.25 + px / 400); L.glint.style.transform = `translate(${mx - 60 - px * 0.3}px, ${hy}px)`; L.glint.style.width = `${120 + px * 0.6}px`;
  } else if (sc === 5) {                                // tides: the Moon at 1/10 of its distance, tidal bulge (exaggerated)
    const ts = T10 + lt * 600; hud(ts); const [r] = fallAt(ts); const dist = r / RE; earth.spin(2.6 + t * TURN);
    moon.position.copy(A).multiplyScalar(dist); setSun(V3(0.9, 0.1, -0.4));
    bulge.visible = true; const g = ease(clamp((lt - 0.2) / 1.6));
    bulge.quaternion.setFromUnitVectors(V3(0, 1, 0), A); bulge.scale.set(1.02 - 0.01 * g, 1.03 + 0.12 * g, 1.02 - 0.01 * g); bulge.material.uniforms.a.value = 0.35 + 0.5 * g;
    { const tg = A.clone().multiplyScalar(dist * 0.5), dv = SIDE.clone().multiplyScalar(0.96).add(SIDE2.clone().multiplyScalar(0.28)).normalize();
      w.cam.position.copy(tg).add(dv.multiplyScalar(lerp(17.5, 16.4, easeOut(k)))); w.cam.up.copy(A); w.cam.lookAt(tg);
      w.cam.near = 0.01; w.cam.far = 1e4; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true); }
    label(L.lab2, moon.position, 1, -110); $("lab2").textContent = "38,440 km";
  } else if (sc === 6) {                                // impact (real speed, then time-lapse)
    const tau = t < 16.54 ? -300 * (16.54 - t) / (16.54 - C[6]) : (t - 16.54) * 95;
    hud(tau < 0 ? T_HIT + tau : T_HIT); impact(tau);
    w.place(A.clone().multiplyScalar(0.95), SIDE.clone().multiplyScalar(0.85).add(A.clone().multiplyScalar(0.35)).add(SIDE2.clone().multiplyScalar(-0.3)).normalize(),
      lerp(5.0, 4.4, easeOut(k)), 1000, 0);
  } else if (sc === 7 || sc === 8) {                    // the energy: ejecta arcs around the planet
    const tau = sc === 7 ? lerp(290, 1500, ease(k)) : lerp(1500, 3600, ease(k)); impact(tau);
    if (sc === 7) w.place(V3(0, 0, 0), A.clone().multiplyScalar(0.45).add(SIDE.clone().multiplyScalar(0.85)).add(SIDE2.clone().multiplyScalar(-0.4)).normalize(), lerp(7.0, 8.4, ease(k)), 960, 0.1);
    else w.place(V3(0, 0, 0), A.clone().multiplyScalar(0.85).add(SIDE2.clone().multiplyScalar(0.5)).add(SIDE.clone().multiplyScalar(-0.25)).normalize(), lerp(6.4, 7.2, ease(k)), 960, -0.15);
  } else if (sc === 9 || sc === 10) {                   // oceans boil away, the surface melts
    const tau = sc === 9 ? lerp(3600, 22000, ease(k)) : lerp(22000, 28000, k); impact(tau);
    const dir = A.clone().multiplyScalar(-0.2).add(SIDE.clone().multiplyScalar(0.9)).add(SIDE2.clone().multiplyScalar(0.35)).normalize();
    if (sc === 9) w.place(V3(0, 0, 0), dir, lerp(5.6, 5.0, easeOut(k)), 960, 0);
    else w.place(V3(0, 0, 0), dir.applyAxisAngle(A, 0.3), lerp(5.0, 3.6, easeIn(k)), 960, 0);
  } else {                                              // 4.5 billion years ago: Theia hits the young Earth (artist's impression)
    const tcon = 31.9, vin = 4.0 / RE, tau = (t - tcon) * 140;
    earth.uniforms.lights.value = 0; earth.clouds.material.opacity = 0; moon.visible = false; earth.spin(SPIN + t * TURN);
    const B = A.clone().applyAxisAngle(SIDE2, 0.9).normalize();
    earth.earth.updateMatrixWorld(true);
    lavaU.on.value = 1; lavaU.front.value = Math.PI + 0.2; lavaU.imp.value.copy(B).applyQuaternion(earth.earth.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    heatGlow.visible = true; heatGlow.scale.setScalar(3.4); heatGlow.material.opacity = 0.5;
    theia.visible = tau < 260; theia.position.copy(B).multiplyScalar(1 + 0.53 - vin * tau); theia.rotation.y = t * 0.1;
    if (tau > 0) { pts.visible = true; ejecta(tau, B, 0.53, vin); fire.visible = true; fire.position.copy(B).multiplyScalar(1.05);
      fire.scale.setScalar(1.2 + 2.6 * (1 - Math.exp(-tau / 200))); fire.material.opacity = 0.35 + 0.65 * Math.exp(-tau / 300);
      theia.material.emissive.setRGB(0.9, 0.3, 0.05).multiplyScalar(clamp(tau / 200) * 0.3); } else theia.material.emissive.setRGB(0, 0, 0);
    setSun(V3(0.7, 0.3, -0.6));
    w.place(V3(0, 0.2, 0).add(B.clone().multiplyScalar(0.55)), SIDE.clone().multiplyScalar(0.9).add(SIDE2.clone().multiplyScalar(-0.3)).normalize(), lerp(7.6, 6.8, easeOut(k)), 1000, 0.1);
    label(L.lab2, theia.position, clamp((lt - 0.3) * 4) * (tau < 0 ? 1 : 0), -170); $("lab2").textContent = "THEIA · MARS-SIZED";
  }
  w.draw();
}
await run(w, render);
