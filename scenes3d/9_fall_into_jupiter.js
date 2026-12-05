// What if you fell into Jupiter?  Units: 1 = Jupiter's equatorial radius (71,492 km) in space shots.
// Dive shots use a local "km" frame: depth / pressure / temperature from a dry adiabat fitted to the Galileo probe
// (T = 165 K at 1 bar, ~424 K at ~180 km / ~22 bar):  T = 165 + 1.44 z,  P = (T/165)^3.5 bar.
import { THREE, createWorld, makeEarth, makePlanet, makeGlow, makeTrail, run, shot, clamp, ease, easeOut, easeIn, lerp, loglerp, V3, W, H, mulberry32 } from "./lib/space.js";

const C = window.__CUTS;
const TURN = 2 * Math.PI / C[C.length - 1];          // one full planet rotation over the video (seamless loop)
const $ = (id) => document.getElementById(id);
const rad = THREE.MathUtils.degToRad;
const LOG = { pv: "#include <common>\n#include <logdepthbuf_pars_vertex>\n", v: "#include <logdepthbuf_vertex>\n",
  pf: "#include <common>\n#include <logdepthbuf_pars_fragment>\n", f: "#include <logdepthbuf_fragment>\n",
  out: "#include <tonemapping_fragment>\n#include <colorspace_fragment>\n" };
const NOISE = `
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }`;

const w = await createWorld({ textures: ["jupiter.jpg", "earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg"] });
w.renderer.localClippingEnabled = true;
const OBL = 0.935;                                        // Jupiter is 6.5% flattened
const jup = makePlanet(w, "jupiter"); jup.scale.set(1, OBL, 1);
jup.children[0].material.uniforms.col.value.setRGB(0.85, 0.7, 0.5);
const earth = makeEarth(w);

// ---------------------------------------------------------------- "you": a falling body (glow + plasma trail)
const you = makeGlow(w, 0xfff1d0, w.softGlow), plasma = makeGlow(w, 0xff9a40, w.softGlow);
const trailMat = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const trail = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.15, 1, 16, 1, true).translate(0, -0.5, 0).rotateX(Math.PI / 2), trailMat);
w.scene.add(trail);
function streak(head, tail, width) { trail.visible = true; trail.position.copy(head); trail.lookAt(tail); trail.scale.set(width, width, head.distanceTo(tail)); }

// ---------------------------------------------------------------- LA -> NY arc on Earth
let arc = null;
function buildArc() {
  earth.spin(4.35);
  const a = earth.dirOf(34.05, -118.24), b = earth.dirOf(40.71, -74.0), pts = [];
  for (let i = 0; i <= 64; i++) { const f = i / 64; const p = a.clone().lerp(b, f).normalize(); pts.push(p.multiplyScalar(1.004 + 0.035 * Math.sin(Math.PI * f))); }
  arc = makeTrail(w, pts, 0.0045, 0xffd60a, 0.95, 400); arc.A = a; arc.B = b;
}
buildArc();
const dotA = makeGlow(w, 0xffd60a, w.softGlow), dotB = makeGlow(w, 0xffd60a, w.softGlow), runner = makeGlow(w, 0xffffff, w.softGlow);
earth.earth.updateMatrixWorld(true); const M0inv = earth.earth.matrixWorld.clone().invert();
dotA.position.copy(arc.A).multiplyScalar(1.006); dotB.position.copy(arc.B).multiplyScalar(1.006); dotA.scale.setScalar(0.035); dotB.scale.setScalar(0.035);
[arc, dotA, dotB].forEach((o) => earth.earth.attach(o)); earth.earth.add(runner);

// ---------------------------------------------------------------- the dive: stacked cloud decks (local km frame, y = -depth)
const dive = new THREE.Group(); w.scene.add(dive);
const deckU = []; const NDECK = 46, SP = 14;
for (let i = 0; i < NDECK; i++) {
  const u = { tint: { value: new THREE.Color(1, 1, 1) }, fogCol: { value: new THREE.Color(0, 0, 0) }, light: { value: 1 }, dens: { value: 0.5 },
    fogD: { value: 120 }, time: { value: 0 }, seed: { value: i * 7.13 }, glow: { value: 0 }, op: { value: 1 } };
  deckU.push(u);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: LOG.pv + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOG.v + `}`,
    fragmentShader: LOG.pf + `uniform vec3 tint, fogCol; uniform float light, dens, fogD, time, seed, glow, op; varying vec3 vW;` + NOISE + `
      void main(){\n` + LOG.f + `
        vec2 p = vW.xz * vec2(0.03, 0.075) + seed;
        vec2 q = vec2(fbm(p + vec2(0.0, time * 0.02)), fbm(p + vec2(5.2, 1.3) - time * 0.015));
        float n = fbm(p * vec2(1.0, 1.6) + 2.4 * q);
        float a = smoothstep(0.56 - dens * 0.22, 0.78, n);
        vec3 col = tint * (0.18 + 1.15 * n * n) * light + vec3(1.0, 0.45, 0.12) * glow * n;
        float d = length(vW - cameraPosition); float fg = 1.0 - exp(-d / fogD);
        col = mix(col, fogCol, fg);
        a *= smoothstep(1.5, 9.0, d) * (1.0 - 0.6 * fg) * op;
        gl_FragColor = vec4(col, a);\n` + LOG.out + `}`,
  }));
  m.position.y = -i * SP; m.renderOrder = -i; dive.add(m);
}
const diveSky = new THREE.Scene(); const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
diveSky.add(new THREE.Mesh(new THREE.SphereGeometry(500, 64, 32), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vD; void main(){ float e = normalize(vD).y; gl_FragColor = vec4(mix(bot, top, smoothstep(-0.4, 0.6, e)), 1.0);\n` + LOG.out + `}` })));
// palette per depth stage: [tint, fog, skyTop, skyBot, light, dens, fogD, glow]
const STAGE = {
  ammonia: [[0.97, 0.93, 0.85], [0.36, 0.33, 0.31], [0.30, 0.36, 0.46], [0.30, 0.25, 0.21], 1.0, 0.5, 260, 0],
  nh4sh:   [[0.92, 0.58, 0.32], [0.22, 0.12, 0.07], [0.30, 0.19, 0.12], [0.14, 0.07, 0.04], 0.85, 0.55, 200, 0],
  water:   [[0.66, 0.44, 0.33], [0.08, 0.04, 0.03], [0.12, 0.07, 0.05], [0.05, 0.025, 0.02], 0.6, 0.6, 150, 0.12],
  liquid:  [[0.55, 0.20, 0.06], [0.26, 0.06, 0.015], [0.32, 0.08, 0.02], [0.16, 0.03, 0.01], 0.45, 0.35, 60, 0.9],
};
function stage(s1, s2, f, t) {
  const A = STAGE[s1], B = STAGE[s2] || A, L = (i) => new THREE.Color().setRGB(...A[i]).lerp(new THREE.Color().setRGB(...B[i]), f);
  deckU.forEach((u) => { u.tint.value.copy(L(0)); u.fogCol.value.copy(L(1)); u.light.value = lerp(A[4], B[4], f); u.dens.value = lerp(A[5], B[5], f);
    u.fogD.value = lerp(A[6], B[6], f); u.glow.value = lerp(A[7], B[7], f); u.time.value = t; u.op.value = 1; });
  skyU.top.value.copy(L(2)); skyU.bot.value.copy(L(3));
}
function diveCam(y, yaw, pitchDeg, drift) {
  setFov(62); w.setBg(diveSky); dive.visible = true;
  const p = V3(drift * 0.6, Math.max(y, -NDECK * SP + 40), drift);
  const f = V3(Math.sin(yaw) * Math.cos(rad(pitchDeg)), Math.sin(rad(pitchDeg)), Math.cos(yaw) * Math.cos(rad(pitchDeg)));
  w.cam.position.copy(p); w.cam.up.set(0, 1, 0); w.cam.lookAt(p.clone().add(f));
  w.cam.near = 0.05; w.cam.far = 5000; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- cutaway Jupiter (wedge removed with clipping planes)
const cutG = new THREE.Group(); w.scene.add(cutG);
const clipA = new THREE.Plane(V3(-1, 0, 0), 0), clipB = new THREE.Plane(V3(0, 0, -1), 0);
const clip = { clippingPlanes: [clipA, clipB], clipIntersection: true, side: THREE.DoubleSide };
const shellOuter = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 80), new THREE.MeshStandardMaterial({ map: w.T.jupiter, roughness: 1, metalness: 0, ...clip }));
const shellH2 = new THREE.Mesh(new THREE.SphereGeometry(0.985, 128, 64), new THREE.MeshStandardMaterial({ color: 0xd9853b, emissive: 0x7a2a08, emissiveIntensity: 0.55, roughness: 0.6, ...clip }));
const shellMet = new THREE.Mesh(new THREE.SphereGeometry(0.78, 128, 64), new THREE.MeshStandardMaterial({ color: 0x8fa3c4, metalness: 0.85, roughness: 0.28, envMap: w.env, envMapIntensity: 0.7,
  emissive: 0x1b2a55, emissiveIntensity: 0.45, ...clip }));
const shellCore = new THREE.Mesh(new THREE.SphereGeometry(0.22, 96, 48), new THREE.MeshStandardMaterial({ color: 0xc87a45, emissive: 0xc04a10, emissiveIntensity: 1.0, roughness: 0.9 }));
cutG.add(shellOuter, shellH2, shellMet, shellCore); cutG.scale.set(1, OBL, 1);
// the two cut faces of the removed wedge: an animated cross-section (convection in the hydrogen envelope, dynamo currents in the metallic layer, hot fuzzy core)
const faceU = { time: { value: 0 } };
const faceMat = new THREE.ShaderMaterial({ uniforms: faceU, side: THREE.DoubleSide,
  vertexShader: LOG.pv + `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform float time; varying vec2 vP;` + NOISE + `
    void main(){\n` + LOG.f + `
      float r = length(vP); if (r > 1.0 || vP.x < 0.0) discard;
      float an = atan(vP.y, vP.x);
      // gas/liquid molecular hydrogen: warm, convection cells rising outward
      vec2 cq = vec2(an * 5.0, r * 13.0 - time * 0.35); cq += 0.9 * vec2(fbm(cq * 0.7 + time * 0.05), fbm(cq * 0.7 + 3.1));
      float cn = fbm(cq);
      float tH = clamp((r - 0.78) / 0.2, 0.0, 1.0);
      vec3 h2 = mix(vec3(0.62, 0.12, 0.02), vec3(0.95, 0.55, 0.22), tH) * (0.55 + 0.8 * cn);
      // liquid metallic hydrogen: deep blue with bright electric currents swirling (the source of Jupiter's magnetic field)
      float sw = an + time * 0.09 * (1.2 - r);
      vec2 mq = vec2(cos(sw), sin(sw)) * r * 7.0 + vec2(time * 0.08, 0.0);
      mq += 1.2 * vec2(fbm(mq + vec2(time * 0.1, 0.0)), fbm(mq + vec2(4.7, time * 0.07)));
      float rid = 1.0 - abs(2.0 * fbm(mq * 1.3) - 1.0);
      vec3 met = mix(vec3(0.02, 0.03, 0.13), vec3(0.08, 0.13, 0.48), smoothstep(0.78, 0.3, r)) * (0.6 + 0.7 * fbm(mq * 0.8));
      met += vec3(0.25, 0.7, 1.3) * pow(rid, 14.0) * 1.1;
      // dilute "fuzzy" core: hottest, glowing
      float cg = fbm(vP * 9.0 + vec2(time * 0.12, -time * 0.09));
      vec3 core = mix(vec3(0.85, 0.3, 0.05), vec3(1.4, 0.95, 0.45), smoothstep(0.3, 0.0, r)) * (0.75 + 0.5 * cg);
      vec3 col = mix(met, h2, smoothstep(0.73, 0.83, r));                   // no sharp boundary: gas slowly becomes metal
      col = mix(core, col, smoothstep(0.17, 0.36, r + 0.05 * (cg - 0.5)));
      col += vec3(1.0, 0.35, 0.08) * 0.22 * exp(-r * 4.0);                    // heat rising toward the centre
      // thin cloud deck on top
      float band = 0.5 + 0.5 * sin(vP.y * 46.0 + 3.0 * fbm(vP * 8.0));
      col = mix(col, mix(vec3(0.78, 0.6, 0.42), vec3(0.97, 0.93, 0.86), band), smoothstep(0.972, 0.985, r));
      col += vec3(1.0, 0.85, 0.6) * 0.5 * exp(-pow((r - 0.998) / 0.004, 2.0));  // bright cut rim
      col *= 0.92 + 0.08 * smoothstep(1.0, 0.0, abs(an));
      gl_FragColor = vec4(col, 1.0);\n` + LOG.out + `}` });
const faceA = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 1), faceMat), faceB = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 1), faceMat);
faceA.rotation.y = -Math.PI / 2; cutG.add(faceA, faceB);
const coreGlow = makeGlow(w, 0xffa050, w.softGlow);

// ---------------------------------------------------------------- Galileo descent probe under its parachute (metres-ish)
const probe = new THREE.Group();
{ const gold = new THREE.MeshStandardMaterial({ color: 0xb58a3a, metalness: 0.9, roughness: 0.3, envMap: w.env, envMapIntensity: 1.2 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.7, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.55, 32), gold); probe.add(body);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), gold); dome.position.y = 0.27; probe.add(dome);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.3, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), white); canopy.position.y = 2.6; canopy.scale.y = 0.6; probe.add(canopy);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, top = V3(Math.cos(a) * 1.25 * Math.sin(Math.PI * 0.42), 2.6 + 0.6 * 1.3 * Math.cos(Math.PI * 0.42), Math.sin(a) * 1.25 * Math.sin(Math.PI * 0.42)), bot = V3(0, 0.62, 0);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, top.distanceTo(bot), 4), white); l.position.copy(top).add(bot).multiplyScalar(0.5); l.lookAt(top); l.rotateX(Math.PI / 2); probe.add(l); }
  w.scene.add(probe); }
const waves = [0, 1, 2].map(() => makeGlow(w, 0x9fd8ff, w.softGlow));

// ---------------------------------------------------------------- helpers
function setSun(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function setFov(f) { w.cam.fov = f; w.cam.updateProjectionMatrix(); w.bgCam.fov = f; w.bgCam.updateProjectionMatrix(); }
const L = {}; ["lab1", "lab2", "lab3", "lab4", "hud", "path"].forEach((i) => (L[i] = $(i)));
function label(el, p, on, dy = -60, dx = 0) { const [x, y] = w.proj(p); el.style.opacity = on; el.style.transform = `translate(${x + dx}px, ${y}px) translate(-50%, ${dy}px)`; }
const fmt = (n) => Math.round(n).toLocaleString("en-US");
function atm(z) { const T = 165 + 1.44 * z; return [Math.pow(T / 165, 3.5), T - 273.15]; }
function hud(z, full = true) {
  L.hud.style.opacity = 1; $("hz").textContent = fmt(z);
  const [P, Tc] = atm(z); $("hp").textContent = full ? (P < 10 ? P.toFixed(1) : fmt(P)) : "—"; $("ht").textContent = full ? fmt(Tc) : "—";
}
const JS = V3(-0.75, 0.35, 0.56).normalize();             // Sun for the Jupiter shots
const HOOK = (f) => ({ dir: V3(0.12, 0.42, 1).normalize(), dist: lerp(3.6, 3.2, f) });
const HOOK_YOU = (f) => { const tgt = V3(-0.18, 0.62, 0.78).normalize(), start = tgt.clone().multiplyScalar(2.1).add(V3(-0.55, 0.65, 0));
  return [start.clone().lerp(tgt.clone().multiplyScalar(1.02), lerp(0.25, 0.55, f)), start]; };

function reset(t) {
  w.setBg(null); setFov(40);
  jup.visible = true; earth.group.visible = false; arc.visible = dotA.visible = dotB.visible = runner.visible = false;
  dive.visible = cutG.visible = coreGlow.visible = probe.visible = false; waves.forEach((s) => (s.visible = false));
  you.visible = plasma.visible = trail.visible = false;
  ["lab1", "lab2", "lab3", "lab4", "hud", "path"].forEach((i) => (L[i].style.opacity = 0)); $("trench").style.opacity = 0;
  w.sunSprite.visible = true; w.sunSprite.scale.setScalar(60); w.sunLight.intensity = 3.0; w.ambient.intensity = 0.12;
  setSun(JS); jup.rotation.y = 0.6 + t * TURN; shellOuter.rotation.y = 0.6 + t * TURN;
}

function render(t) {
  reset(t);
  const [sc, lt, dur, k] = shot(C, t);

  if (sc === 0 || sc === 12) {                          // hook: you, a glowing speck, falling at Jupiter (loops)
    const f = sc === 0 ? easeOut(k) * 0.5 : 0.5 * (1 - ease(k));
    const P = HOOK(f); w.place(V3(0, 0.05, 0), P.dir, P.dist, 1080, 0);
    const start = w.unproj(230, 560, 1.4), end = w.unproj(610, 1000, 1.8); const head = start.clone().lerp(end, lerp(0.3, 0.62, f)); you.visible = plasma.visible = true; you.position.copy(head); you.scale.setScalar(0.05); plasma.position.copy(head); plasma.scale.setScalar(0.13);
    streak(head, head.clone().lerp(start, 0.8), 0.0028);
    label(L.lab1, head, 1, -70); $("lab1").textContent = "YOU";
  } else if (sc === 1) {                                // atmospheric entry at ~60 km/s, just above the cloud tops
    const g = V3(-0.1, 0.25, 1).normalize(), alt = 1.03;
    const camP = g.clone().multiplyScalar(alt); const tan = new THREE.Vector3().crossVectors(V3(0, 1, 0), g).normalize();
    const look = tan.clone().multiplyScalar(-1).add(g.clone().multiplyScalar(-0.16)).normalize();
    w.cam.position.copy(camP).add(tan.clone().multiplyScalar(lerp(0, -0.02, k))); w.cam.up.copy(g); w.cam.lookAt(w.cam.position.clone().add(look));
    w.cam.near = 1e-4; w.cam.far = 100; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
    const f = clamp((lt - 0.2) / (dur - 0.4));
    const s0 = camP.clone().add(look.clone().multiplyScalar(0.32)).add(g.clone().multiplyScalar(0.075)).add(tan.clone().multiplyScalar(0.07));
    const s1 = camP.clone().add(look.clone().multiplyScalar(0.62)).add(g.clone().multiplyScalar(-0.02)).add(tan.clone().multiplyScalar(-0.03));
    const head = s0.clone().lerp(s1, easeIn(f) * 0.3 + f * 0.7);
    you.visible = plasma.visible = true; you.position.copy(head); you.scale.setScalar(0.006 + 0.004 * f); plasma.position.copy(head); plasma.scale.setScalar(0.02 + 0.02 * f);
    streak(head, head.clone().lerp(s0, 0.9), 0.0008 + 0.0008 * f);
    L.hud.style.opacity = 1; $("hz").textContent = "0"; $("hp").textContent = "~0"; $("ht").textContent = "−110";
  } else if (sc === 2) {                                // LA -> NY at 60 km/s: 3,940 km in ~66 s
    jup.visible = false; earth.group.visible = arc.visible = dotA.visible = dotB.visible = runner.visible = true; earth.spin(4.35 + (t - C[2]) * 0.05);
    setSun(V3(0.2, 0.6, 1)); earth.earth.updateMatrixWorld(true);
    const wA = dotA.getWorldPosition(new THREE.Vector3()), wB = dotB.getWorldPosition(new THREE.Vector3()); const mid = wA.clone().add(wB).normalize();
    w.place(mid, mid.clone().add(V3(0, -0.25, 0.1)).normalize(), lerp(2.7, 2.35, easeOut(k)), 900, 0);
    const f = clamp((lt - 0.4) / (dur - 0.9)); arc.reveal(f);
    runner.position.copy(arc.curve.getPoint(Math.min(0.999, f))).applyMatrix4(M0inv); runner.scale.setScalar(0.05);
    label(L.lab1, wA, 1, 26); $("lab1").textContent = "LOS ANGELES"; label(L.lab2, wB, 1, 26); $("lab2").textContent = "NEW YORK";
    $("clk").textContent = Math.round(66 * f) + " s";
  } else if (sc === 3 || sc === 4) {                    // through the ammonia-ice cloud deck
    jup.visible = false; w.sunSprite.visible = false;
    const z = sc === 3 ? lerp(0, 45, k) : lerp(45, 180, k); hud(z);
    stage("ammonia", "nh4sh", sc === 3 ? 0 : ease(k) * 0.5, t);
    diveCam(-z * 2.2, 0.4 + t * 0.03, sc === 3 ? -62 : -78, t * 3);
  } else if (sc === 5 || sc === 6) {                    // pressure: deeper than the bottom of the Mariana Trench
    jup.visible = false; w.sunSprite.visible = false;
    const z = sc === 5 ? lerp(180, 560, k) : lerp(560, 1000, k); hud(z);
    stage(sc === 5 ? "nh4sh" : "water", sc === 5 ? "water" : "liquid", sc === 5 ? ease(k) : ease(k) * 0.35, t);
    diveCam(-z * 0.6, 1.2 + t * 0.03, sc === 5 ? -70 : -82, t * 2);
    const [P] = atm(z); const on = sc === 6 ? clamp((P - 1000) / 80) : 0;
    $("trench").style.opacity = on; $("trench").classList.toggle("hit", P >= 1086);
  } else if (sc === 7) {                                // gas -> hot liquid hydrogen (no boundary)
    jup.visible = false; w.sunSprite.visible = false;
    const z = loglerp(1000, 6000, ease(k)); hud(z, false);
    stage("water", "liquid", 0.35 + 0.65 * ease(clamp(k * 1.4)), t); deckU.forEach((u) => (u.op.value = lerp(0.9, 0.45, k)));
    diveCam(-z * 0.08, 2.0 + t * 0.02, -88, t * 1.5);
  } else if (sc === 8 || sc === 9 || sc === 10) {       // cutaway: liquid metallic hydrogen, and no surface anywhere
    jup.visible = false; cutG.visible = true; coreGlow.visible = true; coreGlow.position.set(0, 0, 0); coreGlow.scale.setScalar(0.9); coreGlow.material.opacity = 0.45;
    setSun(V3(-0.6, 0.45, 0.66));
    cutG.rotation.y = -0.05 + 0.32 * Math.sin((t - C[8]) / (C[11] - C[8]) * Math.PI - Math.PI / 2) * 0.5; faceU.time.value = t - C[8];
    // clip planes follow the group's rotation so the open wedge faces the camera
    const ry = cutG.rotation.y; clipA.normal.set(-Math.cos(ry), 0, Math.sin(ry)); clipB.normal.set(-Math.sin(ry), 0, -Math.cos(ry));
    const dir = V3(0.62, 0.38, 0.69).normalize();
    const dist = sc === 8 ? lerp(5.6, 5.2, easeOut(k)) : sc === 9 ? lerp(5.2, 4.5, easeIn(k)) : lerp(4.7, 5.0, ease(k));
    w.place(V3(0, 0.05, 0), dir, dist, 800, 0);
    const wedge = (r, el = 0.25) => V3(Math.sin(-ry + Math.PI / 4) * 0 + 0, 0, 0).add(V3(0.7071 * Math.cos(ry) + 0.7071 * Math.sin(ry), 0, 0.7071 * Math.cos(ry) - 0.7071 * Math.sin(ry)).multiplyScalar(r * Math.cos(el))).add(V3(0, r * Math.sin(el) * OBL, 0));
    const [cx, cy] = w.proj(V3(0, 0, 0)), [ex] = w.proj(V3(1, 0, 0).applyQuaternion(w.cam.quaternion)); const Rs = Math.abs(ex - cx);
    const scr = (el, dx, dy, on, txt) => { el.style.opacity = on; el.style.transform = `translate(${cx + dx * Rs}px, ${cy + dy * Rs}px) translate(-50%, -50%)`; el.textContent = txt; };
    scr(L.lab1, -0.62, -0.62, sc === 8 ? clamp(lt * 3) : 0, "CLOUDS");
    scr(L.lab2, 0.52, -0.5, sc === 8 ? clamp((lt - 0.4) * 3) : 0, "LIQUID HYDROGEN");
    scr(L.lab3, 0.1, -0.32, sc === 8 ? clamp((lt - 1.4) * 3) : 0, "METALLIC HYDROGEN");
    scr(L.lab4, 0.0, 0.0, sc === 8 ? clamp((lt - 2.2) * 3) : 0, "CORE (FUZZY)");
    if (sc === 10) {                                  // "you" sinking with nowhere to land
      const f = ease(clamp(lt / (dur - 0.3))); const p0 = wedge(1.0, 0.42), p1 = wedge(0.33, 0.42);
      const head = p0.clone().lerp(p1, f); you.visible = plasma.visible = true; you.position.copy(head); you.scale.setScalar(0.06); plasma.position.copy(head); plasma.scale.setScalar(0.12);
      label(L.lab1, head, 1, -70); $("lab1").textContent = "YOU";
      L.path.style.opacity = 1; const [ax, ay] = w.proj(p0), [bx, by] = w.proj(head);
      $("pl").setAttribute("x1", ax); $("pl").setAttribute("y1", ay); $("pl").setAttribute("x2", bx); $("pl").setAttribute("y2", by);
    }
  } else {                                              // NASA's Galileo probe, 7 Dec 1995: 58 minutes of data
    jup.visible = false; w.sunSprite.visible = false;
    stage("ammonia", "nh4sh", 0.35 + 0.4 * k, t); diveCam(-30 - lt * 18, 0.9, -12, 0);
    probe.visible = true; const cp = w.cam.position, fw = w.cam.getWorldDirection(new THREE.Vector3());
    probe.position.copy(cp).add(fw.clone().multiplyScalar(9)).add(V3(0, -1.2 + Math.sin(t * 1.3) * 0.08, 0)); probe.rotation.set(0.05 * Math.sin(t), t * 0.25, 0.04 * Math.cos(t * 0.8));
    w.ambient.intensity = 0.6; setSun(V3(0.4, 1, 0.3));
    waves.forEach((s, i) => { const e = ((lt * 0.9 + i / 3) % 1); s.visible = true; s.position.copy(probe.position).add(V3(0, 3.6 + e * 3, 0)); s.scale.setScalar(1 + e * 7); s.material.opacity = 0.5 * (1 - e); });
    const mins = Math.min(58, Math.round(58 * ease(clamp((lt - 0.3) / (dur - 0.8)))));
    $("clk2").textContent = mins + " min";
  }
  w.draw();
}
await run(w, render);
