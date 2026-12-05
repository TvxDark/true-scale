// LONG #1 — What if you fell into every giant planet?   1920x1080, seek-driven (HyperFrames).
// Units: in planet shots 1 = that planet's equatorial radius. Dive shots use a local km-ish frame (y = -depth).
import { THREE, createWorld, makeEarth, makePlanet, makeGlow, makeTrail, makeProbe, makeSun, run, clamp, ease, easeOut, easeIn, lerp, loglerp, V3, W, H, mulberry32 } from "./lib/space.js";

const SH = window.__SHOTS;                       // [{id, shot, s, e, marks:[]}]
const TOTAL = SH[SH.length - 1].e;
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

const w = await createWorld({ textures: ["jupiter.jpg", "saturn.jpg", "uranus.jpg", "neptune.jpg", "earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg",
  "earth_spec.jpg", "mercury.jpg", "venus.jpg", "mars.jpg", "sun.jpg", "moon.jpg"] });
w.renderer.localClippingEnabled = true;
const ringTex = await new THREE.TextureLoader().loadAsync("assets/tex/saturn_ring.png"); ringTex.colorSpace = THREE.SRGBColorSpace; ringTex.anisotropy = 8;

// ================================================================ planets
function mkPlanet(tex, obl, tilt, atm) {
  const m = makePlanet(w, tex); m.scale.set(1, obl, 1); m.children[0].material.uniforms.col.value.setRGB(...atm);
  const g = new THREE.Group(); g.add(m); w.scene.add(g); g.userData.tilt = tilt; g.rotation.z = tilt; return { g, m, tex, obl };
}
const JUP = mkPlanet("jupiter", 0.935, rad(3.1), [0.85, 0.7, 0.5]);
const SAT = mkPlanet("saturn", 0.902, rad(26.7), [0.9, 0.8, 0.55]);
const URA = mkPlanet("uranus", 0.977, rad(97.8), [0.5, 0.85, 0.95]);
const NEP = mkPlanet("neptune", 0.983, rad(28.3), [0.35, 0.55, 1.0]);
const MER = mkPlanet("mercury", 1, 0, [0, 0, 0]), VEN = mkPlanet("venus", 1, 0, [1.0, 0.8, 0.5]), MAR = mkPlanet("mars", 1, rad(25), [0.9, 0.55, 0.4]);
const GIANTS = [JUP, SAT, URA, NEP], ALLP = [JUP, SAT, URA, NEP, MER, VEN, MAR];
const earth = makeEarth(w);
const sun = makeSun(w);

// Saturn's rings: Solar System Scope radial strip, lit + planet shadow + optional "seismic" ripple
const RING_U = { map: { value: ringTex }, sunDir: { value: w.SUN }, pc: { value: V3(0, 0, 0) }, pr: { value: 0.93 }, op: { value: 1 }, ripple: { value: 0 },
  time: { value: 0 }, rn: { value: V3(0, 1, 0) } };
const ringMat = new THREE.ShaderMaterial({ uniforms: RING_U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: LOG.pv + `varying vec3 vW; varying vec2 vL; void main(){ vL = position.xy; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform sampler2D map; uniform vec3 sunDir, pc, rn; uniform float pr, op, ripple, time; varying vec3 vW; varying vec2 vL;
    void main(){\n` + LOG.f + `
      float r = length(vL); float u = (r - 1.11) / (2.33 - 1.11); if (u < 0.0 || u > 1.0) discard;
      vec4 c = texture2D(map, vec2(u, 0.5));
      vec3 oc = vW - pc; float b = dot(oc, sunDir); float cc = dot(oc, oc) - pr * pr; float sh = (b < 0.0 && b * b - cc > 0.0) ? 0.05 : 1.0;
      float ndl = abs(dot(normalize(rn), sunDir));
      float lit = 0.22 + 1.15 * pow(ndl, 0.55);
      float an = atan(vL.y, vL.x);
      float rip = 1.0 + ripple * 0.55 * sin(r * 150.0 - time * 3.0 + 2.5 * sin(an * 2.0 + time * 0.3)) * smoothstep(1.55, 1.8, r) * smoothstep(2.32, 2.05, r);
      gl_FragColor = vec4(c.rgb * lit * sh * rip * 1.2, c.a * op * (0.6 + 0.4 * sh));\n` + LOG.out + `}` });
function mkRing(parent) { const m = new THREE.Mesh(new THREE.RingGeometry(1.11, 2.33, 384, 1), ringMat); m.rotation.x = -Math.PI / 2; parent.add(m); return m; }
const satRing = mkRing(SAT.g);
// Uranus: 9 narrow dark rings (radii in Uranus radii)
const URING_U = { sunDir: { value: w.SUN }, op: { value: 1 } };
const uRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.03, 256, 1), new THREE.ShaderMaterial({ uniforms: URING_U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  vertexShader: LOG.pv + `varying vec2 vL; void main(){ vL = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform float op; varying vec2 vL; void main(){\n` + LOG.f + `
    float r = length(vL); float a = 0.0;
    float R[9]; R[0]=1.637; R[1]=1.652; R[2]=1.666; R[3]=1.750; R[4]=1.787; R[5]=1.846; R[6]=1.863; R[7]=1.890; R[8]=2.001;
    for (int i = 0; i < 9; i++) a += exp(-pow((r - R[i]) / (i == 8 ? 0.0035 : 0.0016), 2.0)) * (i == 8 ? 1.0 : 0.6);
    gl_FragColor = vec4(vec3(0.55, 0.62, 0.68) * a * 0.55 * op, 1.0);\n` + LOG.out + `}` }));
uRing.rotation.x = -Math.PI / 2; URA.g.add(uRing);

// Neptune: Great Dark Spot (+ bright companion clouds) as a fading overlay shell
const spotCan = document.createElement("canvas"); spotCan.width = 2048; spotCan.height = 1024;
{ const g = spotCan.getContext("2d"); const cx = 1180, cy = 637;
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, 1); grd.addColorStop(0, "rgba(6,14,52,0.92)"); grd.addColorStop(0.6, "rgba(10,24,78,0.8)"); grd.addColorStop(1, "rgba(20,40,110,0)");
  g.save(); g.translate(cx, cy); g.rotate(-0.12); g.scale(118, 58); g.fillStyle = grd; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
  g.filter = "blur(6px)"; g.fillStyle = "rgba(235,242,255,0.85)";
  g.beginPath(); g.ellipse(cx + 20, cy + 64, 70, 11, -0.08, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(cx - 30, cy - 52, 46, 7, 0.05, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(235,242,255,0.6)"; g.beginPath(); g.ellipse(cx + 420, cy + 130, 80, 9, 0, 0, Math.PI * 2); g.fill(); }
const spotTex = new THREE.CanvasTexture(spotCan); spotTex.colorSpace = THREE.SRGBColorSpace;
const spotMat = new THREE.MeshStandardMaterial({ map: spotTex, transparent: true, depthWrite: false, roughness: 1, metalness: 0 });
NEP.m.add(new THREE.Mesh(new THREE.SphereGeometry(1.002, 128, 64), spotMat));

// Saturn's north-polar hexagon overlay
const HEX_U = { sunDir: { value: w.SUN }, time: { value: 0 }, op: { value: 1 } };
const hexMesh = new THREE.Mesh(new THREE.SphereGeometry(1.003, 160, 80, 0, Math.PI * 2, 0, 0.75), new THREE.ShaderMaterial({ uniforms: HEX_U, transparent: true, depthWrite: false,
  vertexShader: LOG.pv + `varying vec3 vO; varying vec3 vN; void main(){ vO = normal; vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform vec3 sunDir; uniform float time, op; varying vec3 vO; varying vec3 vN;` + NOISE + `
    float hexd(vec2 p, float r){ p = abs(p); return max(dot(p, vec2(0.8660254, 0.5)), p.y) - r; }
    void main(){\n` + LOG.f + `
      vec3 n = normalize(vO); vec2 q = n.xz; float ca = cos(time * 0.03), sa = sin(time * 0.03); q = mat2(ca, -sa, sa, ca) * q;
      float d = hexd(q, 0.216);
      float rr = length(q); float an = atan(q.y, q.x);
      float sw = fbm(vec2(an * 3.0 + 6.0 * rr - time * 0.15, rr * 18.0));
      vec3 inside = mix(vec3(0.16, 0.3, 0.36), vec3(0.42, 0.52, 0.5), sw) * (0.75 + 0.25 * smoothstep(0.0, 0.05, rr));
      inside = mix(vec3(0.07, 0.11, 0.13), inside, smoothstep(0.012, 0.04, rr));                  // the polar vortex eye
      float band = exp(-pow(d / 0.016, 2.0)) * (0.75 + 0.5 * fbm(vec2(an * 12.0 - time * 0.4, 3.0)));
      vec3 col = mix(inside, vec3(0.86, 0.84, 0.74), clamp(band, 0.0, 1.0));
      float a = (d < 0.0 ? 0.88 : 0.0) * smoothstep(0.0, -0.02, d) + band * 0.95;
      a *= smoothstep(0.86, 0.93, n.y);
      float l = 0.25 + 0.95 * clamp(dot(normalize(vN), sunDir), 0.0, 1.0);
      gl_FragColor = vec4(col * l, clamp(a, 0.0, 1.0) * op);\n` + LOG.out + `}` }));
SAT.m.add(hexMesh);
const miniE = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshStandardMaterial({ map: w.T.earth_day, roughness: 0.9 })); w.scene.add(m); return m; });

// ================================================================ "you": glowing falling body + plasma trail
const you = makeGlow(w, 0xfff1d0, w.softGlow), plasma = makeGlow(w, 0xff9a40, w.softGlow);
const trailMat = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const trail = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.15, 1, 16, 1, true).translate(0, -0.5, 0).rotateX(Math.PI / 2), trailMat);
w.scene.add(trail);
function streak(head, tail, width) { trail.visible = true; trail.position.copy(head); trail.lookAt(tail); trail.scale.set(width, width, head.distanceTo(tail)); }

// ================================================================ LA -> NY arc on Earth
earth.spin(4.35);
const arcPts = []; { const a = earth.dirOf(34.05, -118.24), b = earth.dirOf(40.71, -74.0);
  for (let i = 0; i <= 64; i++) { const f = i / 64; const p = a.clone().lerp(b, f).normalize(); arcPts.push(p.multiplyScalar(1.004 + 0.035 * Math.sin(Math.PI * f))); } }
const arc = makeTrail(w, arcPts, 0.0045, 0xffd60a, 0.95, 400); arc.A = arcPts[0].clone(); arc.B = arcPts[64].clone();
const dotA = makeGlow(w, 0xffd60a, w.softGlow), dotB = makeGlow(w, 0xffd60a, w.softGlow), runner = makeGlow(w, 0xffffff, w.softGlow);
earth.earth.updateMatrixWorld(true); const M0inv = earth.earth.matrixWorld.clone().invert();
dotA.position.copy(arc.A).multiplyScalar(1.006); dotB.position.copy(arc.B).multiplyScalar(1.006); dotA.scale.setScalar(0.035); dotB.scale.setScalar(0.035);
[arc, dotA, dotB].forEach((o) => earth.earth.attach(o)); earth.earth.add(runner);

// ================================================================ the dive: stacked cloud decks (local km frame, y = -depth)
const dive = new THREE.Group(); w.scene.add(dive);
const deckU = []; const NDECK = 46, SP = 14;
for (let i = 0; i < NDECK; i++) {
  const u = { tint: { value: new THREE.Color(1, 1, 1) }, fogCol: { value: new THREE.Color(0, 0, 0) }, glowCol: { value: new THREE.Color(1, 0.45, 0.12) }, light: { value: 1 },
    dens: { value: 0.5 }, fogD: { value: 120 }, time: { value: 0 }, seed: { value: i * 7.13 }, glow: { value: 0 }, op: { value: 1 }, wind: { value: 0 }, str: { value: 0 } };
  deckU.push(u);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: LOG.pv + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOG.v + `}`,
    fragmentShader: LOG.pf + `uniform vec3 tint, fogCol, glowCol; uniform float light, dens, fogD, time, seed, glow, op, wind, str; varying vec3 vW;` + NOISE + `
      void main(){\n` + LOG.f + `
        vec2 p = vW.xz * vec2(0.03 * (1.0 - 0.8 * str), 0.075 * (1.0 + 0.9 * str)) + seed; p.x -= time * wind;
        vec2 q = vec2(fbm(p + vec2(0.0, time * 0.02)), fbm(p + vec2(5.2, 1.3) - time * 0.015));
        float n = fbm(p * vec2(1.0, 1.6) + 2.4 * q);
        float a = smoothstep(0.56 - dens * 0.22, 0.78, n);
        vec3 col = tint * (0.18 + 1.15 * n * n) * light + glowCol * glow * n;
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
// [tint, fog, skyTop, skyBot, light, dens, fogD, glow, glowCol]
const STAGE = {
  ammonia:  [[0.97, 0.93, 0.85], [0.36, 0.33, 0.31], [0.30, 0.36, 0.46], [0.30, 0.25, 0.21], 1.0, 0.5, 260, 0, [1, 0.45, 0.12]],
  nh4sh:    [[0.92, 0.58, 0.32], [0.22, 0.12, 0.07], [0.30, 0.19, 0.12], [0.14, 0.07, 0.04], 0.85, 0.55, 200, 0, [1, 0.45, 0.12]],
  water:    [[0.66, 0.44, 0.33], [0.08, 0.04, 0.03], [0.12, 0.07, 0.05], [0.05, 0.025, 0.02], 0.6, 0.6, 150, 0.12, [1, 0.45, 0.12]],
  liquid:   [[0.55, 0.20, 0.06], [0.26, 0.06, 0.015], [0.32, 0.08, 0.02], [0.16, 0.03, 0.01], 0.45, 0.35, 60, 0.9, [1, 0.45, 0.12]],
  sat_top:  [[0.98, 0.90, 0.70], [0.50, 0.43, 0.30], [0.62, 0.56, 0.42], [0.40, 0.33, 0.22], 1.0, 0.5, 260, 0, [1, 0.6, 0.2]],
  sat_deep: [[0.80, 0.60, 0.35], [0.20, 0.13, 0.07], [0.25, 0.17, 0.10], [0.10, 0.06, 0.03], 0.7, 0.55, 160, 0.15, [1, 0.6, 0.2]],
  ura_top:  [[0.82, 0.97, 0.98], [0.40, 0.60, 0.64], [0.50, 0.75, 0.82], [0.25, 0.42, 0.48], 1.0, 0.45, 260, 0, [0.4, 0.9, 1.0]],
  ura_deep: [[0.45, 0.75, 0.80], [0.10, 0.22, 0.26], [0.14, 0.30, 0.36], [0.04, 0.10, 0.13], 0.7, 0.5, 170, 0, [0.4, 0.9, 1.0]],
  nep_top:  [[0.88, 0.94, 1.00], [0.12, 0.22, 0.52], [0.20, 0.35, 0.78], [0.08, 0.14, 0.36], 1.0, 0.45, 260, 0, [0.4, 0.6, 1.0]],
  nep_deep: [[0.40, 0.55, 0.95], [0.03, 0.06, 0.20], [0.06, 0.10, 0.30], [0.02, 0.03, 0.10], 0.7, 0.5, 160, 0, [0.4, 0.6, 1.0]],
  ocean_u:  [[0.30, 0.80, 0.75], [0.02, 0.12, 0.13], [0.03, 0.16, 0.17], [0.01, 0.05, 0.06], 0.5, 0.35, 70, 0.6, [0.2, 0.9, 0.8]],
  ocean_n:  [[0.30, 0.50, 1.00], [0.01, 0.04, 0.14], [0.02, 0.06, 0.20], [0.00, 0.02, 0.07], 0.5, 0.35, 70, 0.6, [0.3, 0.5, 1.0]],
  lab:      [[0.5, 0.5, 0.5], [0.02, 0.025, 0.035], [0.05, 0.06, 0.08], [0.01, 0.012, 0.018], 0.3, 0.3, 60, 0, [1, 1, 1]],
};
function stage(s1, s2, f, t, wind = 0, str = 0) {
  const A = STAGE[s1], B = STAGE[s2] || A, L = (i) => new THREE.Color().setRGB(...A[i]).lerp(new THREE.Color().setRGB(...B[i]), f);
  deckU.forEach((u) => { u.tint.value.copy(L(0)); u.fogCol.value.copy(L(1)); u.glowCol.value.copy(L(8)); u.light.value = lerp(A[4], B[4], f); u.dens.value = lerp(A[5], B[5], f);
    u.fogD.value = lerp(A[6], B[6], f); u.glow.value = lerp(A[7], B[7], f); u.time.value = t; u.op.value = 1; u.wind.value = wind; u.str.value = str; });
  skyU.top.value.copy(L(2)); skyU.bot.value.copy(L(3));
}
function diveCam(y, yaw, pitchDeg, drift, roll = 0) {
  setFov(62); w.setBg(diveSky); dive.visible = true;
  const p = V3(drift * 0.6, Math.max(y, -NDECK * SP + 40), drift);
  const f = V3(Math.sin(yaw) * Math.cos(rad(pitchDeg)), Math.sin(rad(pitchDeg)), Math.cos(yaw) * Math.cos(rad(pitchDeg)));
  w.cam.position.copy(p); w.cam.up.set(Math.sin(roll), Math.cos(roll), 0); w.cam.lookAt(p.clone().add(f));
  w.cam.near = 0.05; w.cam.far = 5000; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- speed lines (wind) / rain streaks, camera-relative
const NL = 700; const lineGeo = new THREE.BufferGeometry(); const lp = new Float32Array(NL * 6); lineGeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
const lines = new THREE.LineSegments(lineGeo, lineMat); lines.frustumCulled = false; lines.renderOrder = 50; w.scene.add(lines);
const LR = mulberry32(77); const LS = Array.from({ length: NL }, () => [LR(), LR(), LR(), LR()]);
function fxLines(t, mode, speed, len, op, color) {
  lines.visible = true; lineMat.opacity = op; lineMat.color.set(color);
  const q = w.cam.quaternion, R = V3(1, 0, 0).applyQuaternion(q), U = V3(0, 1, 0).applyQuaternion(q), F = V3(0, 0, -1).applyQuaternion(q), C = w.cam.position;
  const tanV = Math.tan(rad(w.cam.fov / 2)), tanHz = tanV * W / H;
  for (let i = 0; i < NL; i++) {
    const [a, b, c, d] = LS[i]; const z = 3 + c * 70, sp = speed * (0.6 + 0.8 * d);
    let x, y, dx = 0, dy = 0;
    if (mode === "wind") { x = (((a + t * sp / (2 * tanHz * z)) % 1) * 2 - 1) * tanHz * z * 1.1; y = (b * 2 - 1) * tanV * z; dx = -len * (0.4 + d) * z * 0.12; }
    else { y = (1 - ((b + t * sp / (2 * tanV * z)) % 1) * 2) * tanV * z * 1.1; x = (a * 2 - 1) * tanHz * z; dy = len * (0.4 + d) * z * 0.06; }
    const head = C.clone().addScaledVector(F, z).addScaledVector(R, x).addScaledVector(U, y);
    const tail = mode === "wind" ? head.clone().addScaledVector(R, dx) : head.clone().add(V3(0, dy, 0));
    lp.set([head.x, head.y, head.z, tail.x, tail.y, tail.z], i * 6);
  }
  lineGeo.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- diamond rain: glinting points + hero octahedra, relative to the camera
const ND = 2600; const dGeo = new THREE.BufferGeometry(); const dP = new Float32Array(ND * 3), dS = new Float32Array(ND);
{ const r = mulberry32(5); for (let i = 0; i < ND; i++) { dP.set([(r() * 2 - 1) * 70, r() * 70, 3 + r() * 95], i * 3); dS[i] = r(); } }
dGeo.setAttribute("position", new THREE.BufferAttribute(dP, 3)); dGeo.setAttribute("seed", new THREE.BufferAttribute(dS, 1));
const DU = { cen: { value: V3(0, 0, 0) }, time: { value: 0 }, op: { value: 1 }, tint: { value: new THREE.Color(0.85, 0.95, 1.0) }, fall: { value: 1 } };
const diamonds = new THREE.Points(dGeo, new THREE.ShaderMaterial({ uniforms: DU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform vec3 cen; uniform float time, fall; attribute float seed; varying float vTw; varying float vS;
    void main(){ vec3 p = position; p.y = mod(p.y - time * fall * (2.5 + 5.0 * seed), 70.0) - 35.0; p.x += sin(time * 0.6 + seed * 40.0) * 0.6;
      vec4 mv = viewMatrix * vec4(cen + p, 1.0); vTw = 0.5 + 0.5 * sin(time * (3.0 + 6.0 * seed) + seed * 90.0); vS = seed;
      gl_PointSize = clamp((2.5 + 11.0 * seed * seed) * 700.0 / -mv.z * (0.55 + 0.7 * vTw), 1.5, 90.0); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float op; uniform vec3 tint; varying float vTw; varying float vS;
    void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c);
      float core = exp(-d * d * 90.0); float sp = exp(-abs(c.x) * 40.0) * exp(-abs(c.y) * 5.0) + exp(-abs(c.y) * 40.0) * exp(-abs(c.x) * 5.0);
      float a = (core + 0.55 * sp * vTw) * op;
      gl_FragColor = vec4(mix(tint, vec3(1.0), core) * a, a); }` }));
diamonds.frustumCulled = false; diamonds.renderOrder = 60; w.scene.add(diamonds);
const gemMat = new THREE.MeshStandardMaterial({ color: 0xf2fbff, metalness: 0.25, roughness: 0.12, envMap: w.env, envMapIntensity: 1.5, emissive: 0x9fd8ef, emissiveIntensity: 0.55, flatShading: true, transparent: true, opacity: 0.92 });
const gems = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), gemMat); m.scale.set(0.55, 0.8, 0.55); w.scene.add(m); return m; });
const GR = mulberry32(31); const GS = gems.map(() => [GR() * 2 - 1, GR(), GR(), GR()]);

// ---------------------------------------------------------------- the lab: plastic sample hit by lasers, X-ray probe flash
const lab = new THREE.Group(); w.scene.add(lab);
const sample = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.22), new THREE.MeshStandardMaterial({ color: 0xcfdce6, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.9,
  emissive: 0xff9050, emissiveIntensity: 0 }));
lab.add(sample);
const holder = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 16, 64), new THREE.MeshStandardMaterial({ color: 0x777b82, metalness: 0.9, roughness: 0.35, envMap: w.env }));
lab.add(holder);
const beamMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
const beams = [[V3(-7, 2.5, 4), 0x50ff7a], [V3(-7, -2.2, 3.5), 0x50ff7a], [V3(8, 0.4, -5), 0x9fd8ff]].map(([from, c]) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10, 1, true), beamMat(c)); const len = from.length();
  m.scale.y = len; m.position.copy(from).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), from.clone().normalize()); lab.add(m); return m; });
const labFlash = makeGlow(w, 0xffe0b0, w.softGlow); lab.add(labFlash);
const sparks = Array.from({ length: 36 }, () => { const s = makeGlow(w, 0xdff4ff, w.softGlow); lab.add(s); return s; });
const SR = mulberry32(9); const SPK = sparks.map(() => [(SR() - 0.5) * 1.1, (SR() - 0.5) * 1.1, SR()]);

// ---------------------------------------------------------------- cutaway (wedge removed with clipping planes), animated cross-section faces
const cutG = new THREE.Group(); w.scene.add(cutG);
const clipA = new THREE.Plane(V3(-1, 0, 0), 0), clipB = new THREE.Plane(V3(0, 0, -1), 0);
const clip = { clippingPlanes: [clipA, clipB], clipIntersection: true, side: THREE.DoubleSide };
const shellOuter = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 80), new THREE.MeshStandardMaterial({ map: w.T.jupiter, roughness: 1, metalness: 0, ...clip }));
const coreHot = new THREE.MeshStandardMaterial({ color: 0xc87a45, emissive: 0xc04a10, emissiveIntensity: 1.0, roughness: 0.9 });
const coreRock = new THREE.MeshStandardMaterial({ map: w.T.moon, color: 0x9a8270, emissive: 0x401808, emissiveIntensity: 0.6, roughness: 1 });
const shellCore = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), coreHot);
cutG.add(shellOuter, shellCore);
const cutRing = mkRing(cutG);
const faceU = { time: { value: 0 }, kind: { value: 0 }, heat: { value: 0 }, dlayer: { value: 0 }, envA: { value: new THREE.Color(0.3, 0.75, 0.85) }, envB: { value: new THREE.Color(0.7, 0.92, 0.95) } };
const faceMat = new THREE.ShaderMaterial({ uniforms: faceU, side: THREE.DoubleSide,
  vertexShader: LOG.pv + `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform float time, kind, heat, dlayer; uniform vec3 envA, envB; varying vec2 vP;` + NOISE + `
    float glint(vec2 g, float thr, float t){ vec2 id = floor(g), f = fract(g); float h = h21(id); vec2 c = f - vec2(0.25 + 0.5 * h21(id + 3.1), 0.5); float d = length(c);
      float tw = 0.5 + 0.5 * sin(t * 4.0 + h * 30.0);
      return step(thr, h) * (exp(-d * d * 700.0) + 0.45 * exp(-abs(c.x) * 70.0) * exp(-abs(c.y) * 10.0) + 0.45 * exp(-abs(c.y) * 70.0) * exp(-abs(c.x) * 10.0)) * tw; }
    void main(){\n` + LOG.f + `
      float r = length(vP); if (r > 1.0 || vP.x < 0.0) discard;
      float an = atan(vP.y, vP.x);
      vec3 col; vec3 bandA, bandB;
      if (kind < 1.5) {
        float mb = kind < 0.5 ? 0.78 : 0.62, c0 = kind < 0.5 ? 0.17 : 0.28;
        vec2 cq = vec2(an * 5.0, r * 13.0 - time * 0.35); cq += 0.9 * vec2(fbm(cq * 0.7 + time * 0.05), fbm(cq * 0.7 + 3.1));
        float cn = fbm(cq);
        float tH = clamp((r - mb) / (1.0 - mb), 0.0, 1.0);
        vec3 h2 = kind < 0.5 ? mix(vec3(0.62, 0.12, 0.02), vec3(0.95, 0.55, 0.22), tH) : mix(vec3(0.6, 0.3, 0.06), vec3(0.98, 0.8, 0.45), tH);
        h2 *= (0.55 + 0.8 * cn);
        float sw = an + time * 0.09 * (1.2 - r);
        vec2 mq = vec2(cos(sw), sin(sw)) * r * 7.0 + vec2(time * 0.08, 0.0);
        mq += 1.2 * vec2(fbm(mq + vec2(time * 0.1, 0.0)), fbm(mq + vec2(4.7, time * 0.07)));
        float rid = 1.0 - abs(2.0 * fbm(mq * 1.3) - 1.0);
        vec3 met = mix(vec3(0.02, 0.03, 0.13), vec3(0.08, 0.13, 0.48), smoothstep(mb, 0.3, r)) * (0.6 + 0.7 * fbm(mq * 0.8));
        met += vec3(0.25, 0.7, 1.3) * pow(rid, 14.0) * 1.1;
        float cg = fbm(vP * 9.0 + vec2(time * 0.12, -time * 0.09));
        vec3 core = mix(vec3(0.85, 0.3, 0.05), vec3(1.4, 0.95, 0.45), smoothstep(c0 + 0.13, 0.0, r)) * (0.75 + 0.5 * cg);
        col = mix(met, h2, smoothstep(mb - 0.05, mb + 0.05, r));
        col = mix(core, col, smoothstep(c0, c0 + 0.19 + (kind > 0.5 ? 0.12 : 0.0), r + 0.05 * (cg - 0.5)));
        col += vec3(1.0, 0.35, 0.08) * 0.22 * exp(-r * 4.0);
        if (kind > 0.5) {                                             // helium rain: droplets sinking through the metallic hydrogen
          vec2 g = vec2(an * 30.0, r * 20.0 + time * 0.9); vec2 id = floor(g), f = fract(g); float h = h21(id), h2b = h21(id + 7.3);
          float drop = step(0.5, h) * exp(-pow((f.x - 0.2 - 0.6 * h2b) / 0.07, 2.0)) * smoothstep(0.0, 0.3, f.y) * smoothstep(0.85, 0.45, f.y);
          col += vec3(1.0, 0.93, 0.72) * drop * 1.3 * smoothstep(mb + 0.04, mb - 0.06, r) * smoothstep(c0 + 0.1, c0 + 0.25, r);
        }
        bandA = kind < 0.5 ? vec3(0.78, 0.6, 0.42) : vec3(0.85, 0.72, 0.5); bandB = kind < 0.5 ? vec3(0.97, 0.93, 0.86) : vec3(0.98, 0.92, 0.76);
      } else {                                                        // ice giant: thin H/He envelope, hot icy fluid mantle, rocky core
        vec2 cq = vec2(an * 5.0, r * 13.0 - time * 0.3); cq += 0.9 * vec2(fbm(cq * 0.7 + time * 0.05), fbm(cq * 0.7 + 3.1));
        vec3 env = mix(envA * 0.55, envB, smoothstep(0.8, 1.0, r)) * (0.55 + 0.75 * fbm(cq));
        float sw = an + time * 0.07 * (1.2 - r);
        vec2 mq = vec2(cos(sw), sin(sw)) * r * 6.0 + vec2(time * 0.06, 0.0); mq += 1.1 * vec2(fbm(mq + time * 0.08), fbm(mq + vec2(3.3, -time * 0.05)));
        float fl = fbm(mq);
        vec3 man = mix(vec3(0.03, 0.22, 0.26), vec3(0.4, 0.92, 0.82), smoothstep(0.8, 0.3, r)) * (0.45 + 0.9 * fl);
        man += heat * vec3(1.0, 0.5, 0.2) * 0.65 * exp(-(r - 0.27) * 5.0) * (0.7 + 0.6 * fl);
        man += vec3(0.92, 0.98, 1.0) * glint(vec2(an * 24.0, r * 26.0 + time * 0.45), 0.6, time) * smoothstep(0.78, 0.6, r) * 1.5;
        float rk = fbm(vP * 14.0);
        vec3 core = mix(vec3(0.22, 0.17, 0.14), vec3(0.5, 0.4, 0.31), rk) + heat * vec3(0.6, 0.22, 0.06) * 0.7;
        col = mix(man, env, smoothstep(0.75, 0.82, r));
        col = mix(core, col, smoothstep(0.255, 0.275, r));
        col += dlayer * vec3(0.85, 0.95, 1.0) * (0.35 + 2.5 * glint(vec2(an * 60.0, r * 90.0), 0.35, time)) * exp(-pow((r - 0.3) / 0.022, 2.0));
        bandA = envA; bandB = envB;
      }
      float band = 0.5 + 0.5 * sin(vP.y * 46.0 + 3.0 * fbm(vP * 8.0));
      col = mix(col, mix(bandA, bandB, band), smoothstep(0.972, 0.985, r));
      col += vec3(1.0, 0.9, 0.7) * 0.5 * exp(-pow((r - 0.998) / 0.004, 2.0));
      col *= 0.92 + 0.08 * smoothstep(1.0, 0.0, abs(an));
      gl_FragColor = vec4(col, 1.0);\n` + LOG.out + `}` });
const faceA = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 1), faceMat), faceB = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 1), faceMat);
faceA.rotation.y = -Math.PI / 2; cutG.add(faceA, faceB);
const coreGlow = makeGlow(w, 0xffa050, w.softGlow);

// ---------------------------------------------------------------- spacecraft (metres)
const galileo = new THREE.Group();
{ const gold = new THREE.MeshStandardMaterial({ color: 0xb58a3a, metalness: 0.9, roughness: 0.3, envMap: w.env, envMapIntensity: 1.2 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.7, side: THREE.DoubleSide });
  galileo.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.55, 32), gold));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), gold); dome.position.y = 0.27; galileo.add(dome);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.3, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), white); canopy.position.y = 2.6; canopy.scale.y = 0.6; galileo.add(canopy);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, top = V3(Math.cos(a) * 1.25 * Math.sin(Math.PI * 0.42), 2.6 + 0.6 * 1.3 * Math.cos(Math.PI * 0.42), Math.sin(a) * 1.25 * Math.sin(Math.PI * 0.42)), bot = V3(0, 0.62, 0);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, top.distanceTo(bot), 4), white); l.position.copy(top).add(bot).multiplyScalar(0.5); l.lookAt(top); l.rotateX(Math.PI / 2); galileo.add(l); }
  w.scene.add(galileo); }
const waves = [0, 1, 2].map(() => makeGlow(w, 0x9fd8ff, w.softGlow));
const cassini = new THREE.Group();
const casFoil = new THREE.MeshStandardMaterial({ color: 0xb08a40, metalness: 0.85, roughness: 0.32, envMap: w.env, envMapIntensity: 1.3, emissive: 0xff5a10, emissiveIntensity: 0 });
{ const white = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5, side: THREE.DoubleSide, emissive: 0xff5a10, emissiveIntensity: 0 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.6, metalness: 0.5, envMap: w.env });
  const prof = []; for (let i = 0; i <= 40; i++) { const r = 2 * i / 40; prof.push(new THREE.Vector2(r, r * r / 6.4)); }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), white); dish.position.y = 0.05; cassini.add(dish);
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.6, 12), casFoil); bus.position.y = -0.35; cassini.add(bus);
  const prop = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 2.9, 24), casFoil); prop.position.y = -2.1; cassini.add(prop);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 16, 1, true), dark); e.position.set(s * 0.35, -3.85, 0); e.rotation.x = Math.PI; cassini.add(e); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; const r = new THREE.Group(); r.position.set(Math.cos(a) * 1.35, -2.9, Math.sin(a) * 1.35);
    r.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 16), dark)); for (let f = 0; f < 6; f++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.05, 0.45), dark); fin.rotation.y = f * Math.PI / 6; r.add(fin); }
    r.rotation.z = Math.cos(a) * 0.5; r.rotation.x = -Math.sin(a) * 0.5; cassini.add(r); }
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 11, 6), dark); boom.rotation.z = Math.PI / 2; boom.position.set(6.2, -0.4, 0); cassini.add(boom);
  w.scene.add(cassini); cassini.userData.white = white; }
const voyager = makeProbe(w);

// ---------------------------------------------------------------- Uranus tilt diagram (Sun at origin, 4 seasons)
const sunPL = new THREE.PointLight(0xfff4e6, 3.2, 0, 0); w.scene.add(sunPL);
const orbitLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 256 }, (_, i) => V3(Math.cos(i / 256 * Math.PI * 2) * 6, 0, Math.sin(i / 256 * Math.PI * 2) * 6))),
  new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35 }));
w.scene.add(orbitLine);
const tiltU = Array.from({ length: 4 }, () => { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(0.55, 96, 48), new THREE.MeshStandardMaterial({ map: w.T.uranus, roughness: 1 }));
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.8, 8), new THREE.MeshBasicMaterial({ color: 0xffd60a })); g.add(s, rod); g.rotation.z = rad(97.8); w.scene.add(g); return g; });


// ================================================================ v3 additions
// Great Red Spot centre on the texture (u 0.366, v 0.613) as a direction on the Jupiter sphere
const grsLocal = (() => { const ph = 0.366 * Math.PI * 2, th = 0.613 * Math.PI; return V3(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)); })();
// Juno (metres): hexagonal bus, titanium vault, high-gain dish, three long solar wings
const juno = new THREE.Group();
{ const foil = new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.6, roughness: 0.45, envMap: w.env });
  const ti = new THREE.MeshStandardMaterial({ color: 0xc2bbae, metalness: 0.85, roughness: 0.28, envMap: w.env, envMapIntensity: 1.3, emissive: 0x2a2620 });
  const white = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5, side: THREE.DoubleSide });
  const cell = new THREE.MeshStandardMaterial({ color: 0x24408f, metalness: 0.4, roughness: 0.3, envMap: w.env, envMapIntensity: 1.5, emissive: 0x0a1638, side: THREE.DoubleSide });
  juno.add(new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 1.6, 6), foil));
  const vault = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.1), ti); vault.position.set(0.55, 1.2, 0.2); juno.add(vault); juno.userData.vault = vault;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8), white); mast.position.set(-0.6, 1.5, -0.3); juno.add(mast);
  const prof = []; for (let i = 0; i <= 30; i++) { const r = 1.25 * i / 30; prof.push(new THREE.Vector2(r, r * r / 3.2)); }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), white); dish.position.set(-0.6, 2.2, -0.3); juno.add(dish);
  for (let i = 0; i < 3; i++) { const arm = new THREE.Group(); arm.rotation.y = i * Math.PI * 2 / 3; juno.add(arm);
    for (let q = 0; q < 4; q++) { if (i === 0 && q === 3) continue;
      const pn = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 2.65), cell); pn.position.set(3.05 + q * 2.25, 0, 0); arm.add(pn);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.03, 2.72), white); fr.position.set(3.05 + q * 2.25, -0.035, 0); arm.add(fr); }
    if (i === 0) { const boom = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 0.22), white); boom.position.set(3.05 + 3 * 2.25, 0, 0); arm.add(boom); } }
  w.scene.add(juno); }
// Saturn ring rain: ice following magnetic field lines from the rings down to mid-latitudes
const NRR = 2200, rrGeo = new THREE.BufferGeometry(), rrP = new Float32Array(NRR * 3); rrGeo.setAttribute("position", new THREE.BufferAttribute(rrP, 3));
const ringRain = new THREE.Points(rrGeo, new THREE.PointsMaterial({ color: 0xd6ecff, size: 0.016, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
ringRain.frustumCulled = false; SAT.g.add(ringRain);
const RRS = (() => { const r = mulberry32(51); return Array.from({ length: NRR }, () => [1.45 + 0.55 * r(), r() * Math.PI * 2, r(), r() < 0.5 ? 1 : -1]); })();
function ringRainUpd(t) {
  for (let i = 0; i < NRR; i++) { const [L, a, ph, sg] = RRS[i]; const lm = Math.acos(Math.sqrt(1 / L)), f = (ph + t * 0.1) % 1, lat = sg * lm * f, r = L * Math.cos(lat) ** 2;
    rrP.set([r * Math.cos(lat) * Math.cos(a), r * Math.sin(lat) * 0.92, r * Math.cos(lat) * Math.sin(a)], i * 3); }
  rrGeo.attributes.position.needsUpdate = true; }
// Uranus magnetic field: dipole tilted 59 deg and shifted off-centre, spinning with the planet
const magG = new THREE.Group(); URA.m.add(magG);
{ const mat = new THREE.LineBasicMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const L of [1.7, 2.4, 3.3]) for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2, lm = Math.acos(Math.sqrt(1 / L)); const pts = [];
    for (let i = 0; i <= 90; i++) { const lat = -lm + 2 * lm * i / 90, r = L * Math.cos(lat) ** 2; pts.push(V3(r * Math.cos(lat) * Math.cos(a), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(a))); }
    magG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat)); }
  magG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 3.4, 8), new THREE.MeshBasicMaterial({ color: 0x7fe6ff })));
  magG.position.set(0.08, -0.3, 0); magG.rotation.z = rad(59); }
const spinRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 3.0, 8), new THREE.MeshBasicMaterial({ color: 0xffd60a })); URA.g.add(spinRod);
// Neptune true colour: a pale greenish-blue veil over the old deep-blue look
const nepShell = new THREE.Mesh(new THREE.SphereGeometry(1.004, 96, 48), new THREE.MeshStandardMaterial({ color: 0xa9d3dc, roughness: 1, transparent: true, opacity: 0, depthWrite: false }));
NEP.m.add(nepShell);
// "predicted here" circle for the discovery of Neptune
const predRing = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 128), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false }));
w.scene.add(predRing);
// Neptune's first full lap since discovery: 1846 -> 2011
const LAP0 = 2.2; const lapArc = makeTrail(w, Array.from({ length: 129 }, (_, i) => V3(Math.cos(LAP0 - i / 128 * Math.PI * 2) * 6, 0, Math.sin(LAP0 - i / 128 * Math.PI * 2) * 6)), 0.035, 0xffd60a, 0.9, 600);
// Triton: retrograde moon, spiralling in, torn into a ring
const triton = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshStandardMaterial({ map: w.T.moon, color: 0xf0dcd4, roughness: 1 })); w.scene.add(triton);
const tritonOrbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 256 }, (_, i) => V3(Math.cos(i / 256 * Math.PI * 2), 0, Math.sin(i / 256 * Math.PI * 2)))),
  new THREE.LineBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.4 })); w.scene.add(tritonOrbit);
const NTR = 3000, trGeo = new THREE.BufferGeometry(), trP = new Float32Array(NTR * 3);
{ const r = mulberry32(73); for (let i = 0; i < NTR; i++) { const rr = 1.55 + 0.4 * Math.pow(r(), 0.7), a = r() * Math.PI * 2; trP.set([rr * Math.cos(a), (r() - 0.5) * 0.012, rr * Math.sin(a)], i * 3); } }
trGeo.setAttribute("position", new THREE.BufferAttribute(trP, 3));
const tritonRing = new THREE.Points(trGeo, new THREE.PointsMaterial({ color: 0xf2e2dc, size: 0.02, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
w.scene.add(tritonRing);
const TILT_T = 0.35;
// Shoemaker-Levy 9 (1994): a string of comet fragments, impact flashes, dark scars at ~44 deg S on Jupiter
const SL_N = 21, SL_LAT = rad(-44), SL_G = 6;
const scarTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, "rgba(22,12,6,0.95)"], [0.28, "rgba(30,17,8,0.85)"], [0.4, "rgba(70,45,22,0.3)"], [0.52, "rgba(26,15,7,0.75)"], [0.64, "rgba(34,20,9,0.4)"], [0.85, "rgba(40,25,10,0.15)"], [1, "rgba(0,0,0,0)"]].forEach(([o, c]) => g.addColorStop(o, c));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const slFrag = Array.from({ length: SL_N }, () => { const s = makeGlow(w, 0xdfefff); w.scene.add(s); return s; });
const slFlash = makeGlow(w, 0xfff0d0); w.scene.add(slFlash);
const slScar = new THREE.Group(); JUP.m.add(slScar);
{ const r = mulberry32(94); for (let i = 0; i < SL_N; i++) { const lon = -0.5 + i * 0.05 + (r() - 0.5) * 0.02, sz = i === SL_G ? 0.075 : 0.012 + 0.03 * Math.pow(r(), 2);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: scarTex, transparent: true, opacity: 0, depthWrite: false }));
  const p = V3(Math.cos(SL_LAT) * Math.sin(lon), Math.sin(SL_LAT), Math.cos(SL_LAT) * Math.cos(lon)); d.position.copy(p.clone().multiplyScalar(1.004));
  d.quaternion.setFromUnitVectors(V3(0, 0, 1), p); d.scale.setScalar(sz); slScar.add(d); } }
// Saturn's 2010-11 Great Storm: bright points around ~33 deg N, revealed head-first until the tail wraps the planet
const STN = 2600, stGeo = new THREE.BufferGeometry(), stP = new Float32Array(STN * 3);
{ const r = mulberry32(31); for (let i = 0; i < STN; i++) { const f = i / STN, head = f < 0.06; const lon = head ? (r() - 0.5) * 0.35 : 0.17 + f * Math.PI * 2 * 0.97;
  const lat = rad(33) + (r() - 0.5) * rad(head ? 7 : 4.5) + Math.sin(lon * 5) * rad(1.2); const rr = 1.004;
  stP.set([rr * Math.cos(lat) * Math.sin(lon), rr * Math.sin(lat), rr * Math.cos(lat) * Math.cos(lon)], i * 3); } }
stGeo.setAttribute("position", new THREE.BufferAttribute(stP, 3));
const satStorm = new THREE.Points(stGeo, new THREE.PointsMaterial({ color: 0xfffbe8, size: 0.03, transparent: true, opacity: 0.85, depthWrite: false })); SAT.m.add(satStorm);
// helmet visor: suit integrity drops as each dive goes deeper (per shot: [start, end] %)
const VIS = { jup_dive1: [100, 96], jup_dive2: [96, 90], jup_dive3: [90, 84], jup_storm: [84, 76], jup_dive4: [76, 62], jup_dive5: [62, 36], jup_liquid: [36, 12], jup_liquid2: [12, 0],
  sat_wind1: [100, 88], sat_wind2: [88, 74], sat_wind3: [74, 60], sat_deep: [60, 32],
  ura_dive1: [100, 94], ura_dive2: [94, 84], ura_dive3: [84, 72], ura_smell: [72, 64], diamond: [24, 8],
  nep_wind1: [100, 84], nep_wind2: [84, 64], nep_wind3: [64, 44], nep_wind4: [44, 28], diamond2: [14, 2] };
function visor(v) { const el = $("visor"); el.style.opacity = 1; $("vi").textContent = Math.max(0, Math.round(v)); el.classList.toggle("low", v < 40); }

// ================================================================ helpers
function setSun(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function setFov(f) { w.cam.fov = f; w.cam.updateProjectionMatrix(); w.bgCam.fov = f; w.bgCam.updateProjectionMatrix(); }
const LAB = ["lab1", "lab2", "lab3", "lab4", "lab5", "lab6"].map($); const HUD = $("hud");
function label(i, p, on, txt, dy = -60, dx = 0) { const el = LAB[i]; const [x, y, z] = w.proj(p); el.style.opacity = z < 1 ? on : 0; if (txt !== undefined) el.textContent = txt;
  el.style.transform = `translate(${x + dx}px, ${y}px) translate(-50%, ${dy}px)`; }
const fmt = (n) => Math.round(n).toLocaleString("en-US");
function atm(z) { const T = 165 + 1.44 * z; return [Math.pow(T / 165, 3.5), T - 273.15]; }
function hud(z, full = true) {
  HUD.style.opacity = 1; $("hz").textContent = fmt(z);
  const [P, Tc] = atm(z); $("hp").textContent = full ? (P < 10 ? P.toFixed(1) : fmt(P)) : "—"; $("ht").textContent = full ? fmt(Tc) : "—";
}
// frame `target` so it lands at screen (sx, sy), seen from direction `dir` at `dist` (fov 40 only)
function frame(target, dir, dist, sx = W / 2, sy = H / 2, roll = 0) {
  const ppu = w.ppuAt(dist), d = dir.clone().normalize();
  const right = new THREE.Vector3().crossVectors(V3(0, 1, 0), d).normalize(), up = new THREE.Vector3().crossVectors(d, right).normalize();
  const L = target.clone().addScaledVector(right, -(sx - W / 2) / ppu).addScaledVector(up, (sy - H / 2) / ppu);
  w.cam.position.copy(L).addScaledVector(d, dist); w.cam.up.set(Math.sin(roll), Math.cos(roll), 0); w.cam.lookAt(L);
  w.cam.near = Math.max(1e-4, dist * 0.002); w.cam.far = dist * 80 + 1e7; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
}
function lookFrom(pos, at, up = V3(0, 1, 0), near = 1e-4, far = 1e7) { w.cam.position.copy(pos); w.cam.up.copy(up); w.cam.lookAt(at); w.cam.near = near; w.cam.far = far;
  w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true); }
function show(P, spin, t) { P.g.visible = true; P.g.position.set(0, 0, 0); P.g.scale.setScalar(1); P.g.rotation.set(0, 0, P.g.userData.tilt); P.m.rotation.y = spin + t * 0.03; }
function ringUpd(t, ripple = 0, op = 1) {
  SAT.g.updateMatrixWorld(true); RING_U.pc.value.setFromMatrixPosition(SAT.g.matrixWorld); RING_U.pr.value = 0.93 * SAT.g.scale.x;
  RING_U.rn.value.set(0, 1, 0).applyQuaternion(SAT.g.getWorldQuaternion(new THREE.Quaternion())); RING_U.time.value = t; RING_U.ripple.value = ripple; RING_U.op.value = op; }
// start time of the contiguous run of shots (around index i) whose name starts with `pre`
function runStart(i, pre) { let j = i; while (j > 0 && SH[j - 1].shot.startsWith(pre)) j--; return SH[j].s; }
function runEnd(i, pre) { let j = i; while (j < SH.length - 1 && SH[j + 1].shot.startsWith(pre)) j++; return SH[j].e; }
function youAt(head, s1 = 0.05, s2 = 0.13) { you.visible = plasma.visible = true; you.position.copy(head); you.scale.setScalar(s1); plasma.position.copy(head); plasma.scale.setScalar(s2); }

// ================================================================ shot library
const LINE = [[JUP, 1, -3.9, 0.6], [SAT, 0.843, -0.75, 2.0], [URA, 0.366, 2.05, 1.0], [NEP, 0.354, 3.6, 3.0]];
function lineup(t, k, dist, opts = {}) {
  setSun(V3(-0.85, 0.22, 0.75)); w.sunSprite.visible = false;
  LINE.forEach(([P, r, x, sp], i) => { P.g.visible = true; P.g.position.set(x, 0, 0); const pulse = opts.pulse ? 1 + 0.06 * opts.pulse[i] : 1; P.g.scale.setScalar(r * pulse);
    P.g.rotation.set(0, 0, P.g.userData.tilt); P.m.rotation.y = sp + t * 0.05; });
  ringUpd(t);
  frame(V3(-0.1, 0, 0), V3(Math.sin(opts.yaw || 0), 0.13, Math.cos(opts.yaw || 0)), dist, W / 2, opts.sy || 560);
  const names = opts.names || ["JUPITER", "SATURN", "URANUS", "NEPTUNE"];
  if (opts.labels) LINE.forEach(([P, r, x], i) => label(i, V3(x, -r * 1.05, 0), opts.labels[i], names[i], 30));
}
function cutaway(P, kind, t, t0, t1, dir, dist, sx = W / 2) {
  cutG.visible = true; coreGlow.visible = true; coreGlow.position.set(0, 0, 0);
  shellOuter.material.map = w.T[P.tex]; shellOuter.material.needsUpdate = true; cutG.scale.set(1, P.obl, 1);
  faceU.kind.value = kind; faceU.time.value = t - t0; faceU.heat.value = 0; faceU.dlayer.value = 0;
  if (kind < 1.5) { shellCore.material = coreHot; shellCore.scale.setScalar(kind ? 0.26 : 0.22); coreGlow.scale.setScalar(kind ? 1.1 : 0.9); coreGlow.material.opacity = 0.45; coreGlow.material.color.set(0xffa050); }
  else { shellCore.material = coreRock; shellCore.scale.setScalar(0.265); coreGlow.scale.setScalar(0.9); coreGlow.material.opacity = 0.25; coreGlow.material.color.set(0x7fe6ff); }
  if (P === URA) { faceU.envA.value.setRGB(0.3, 0.75, 0.85); faceU.envB.value.setRGB(0.72, 0.93, 0.95); }
  if (P === NEP) { faceU.envA.value.setRGB(0.15, 0.3, 0.85); faceU.envB.value.setRGB(0.55, 0.7, 1.0); }
  cutRing.visible = P === SAT; if (P === SAT) { SAT.g.position.set(0, 0, 0); SAT.g.scale.setScalar(1); RING_U.pc.value.set(0, 0, 0); RING_U.pr.value = 0.93; RING_U.rn.value.set(0, 1, 0); RING_U.time.value = t; }
  setSun(V3(-0.6, 0.45, 0.66));
  cutG.rotation.y = -0.05 + 0.16 * Math.sin((t - t0) / Math.max(1, t1 - t0) * Math.PI - Math.PI / 2);
  const ry = cutG.rotation.y; clipA.normal.set(-Math.cos(ry), 0, Math.sin(ry)); clipB.normal.set(-Math.sin(ry), 0, -Math.cos(ry));
  frame(V3(0, 0.02, 0), dir, dist, sx, H / 2);
  const [cx, cy] = w.proj(V3(0, 0, 0)), [ex] = w.proj(V3(1, 0, 0).applyQuaternion(w.cam.quaternion)); const Rs = Math.abs(ex - cx);
  const wedge = (r, el = 0.25) => V3(0.7071 * Math.cos(ry) + 0.7071 * Math.sin(ry), 0, 0.7071 * Math.cos(ry) - 0.7071 * Math.sin(ry)).multiplyScalar(r * Math.cos(el)).add(V3(0, r * Math.sin(el) * P.obl, 0));
  const scr = (i, dx, dy, on, txt) => { const el = LAB[i]; el.style.opacity = on; el.style.transform = `translate(${cx + dx * Rs}px, ${cy + dy * Rs}px) translate(-50%, -50%)`; el.textContent = txt; };
  return { scr, wedge, Rs, cx, cy };
}
function entry(P, t, lt, dur, k, g, opts = {}) {                 // skimming the cloud tops with "you" burning in
  show(P, opts.spin ?? 0.3, t); const alt = 1.03;
  const camP = g.clone().multiplyScalar(alt); const tan = new THREE.Vector3().crossVectors(V3(0, 1, 0), g).normalize();
  const look = tan.clone().multiplyScalar(-1).add(g.clone().multiplyScalar(-0.16)).normalize();
  w.cam.position.copy(camP).add(tan.clone().multiplyScalar(lerp(0, -0.02, k))); w.cam.up.copy(g); w.cam.lookAt(w.cam.position.clone().add(look));
  w.cam.near = 1e-4; w.cam.far = 100; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
  const f = clamp((lt - 0.2) / (dur - 0.4));
  const s0 = camP.clone().add(look.clone().multiplyScalar(0.32)).add(g.clone().multiplyScalar(0.075)).add(tan.clone().multiplyScalar(0.07));
  const s1 = camP.clone().add(look.clone().multiplyScalar(0.62)).add(g.clone().multiplyScalar(-0.02)).add(tan.clone().multiplyScalar(-0.03));
  const head = s0.clone().lerp(s1, easeIn(f) * 0.3 + f * 0.7);
  youAt(head, 0.006 + 0.004 * f, 0.02 + 0.02 * f); plasma.material.color.set(opts.plasma || 0xff9a40);
  streak(head, head.clone().lerp(s0, 0.9), 0.0008 + 0.0008 * f);
}
function diamondScene(t, lt, k, st, tint) {
  stage(st, st, 0, t); deckU.forEach((u) => (u.op.value = 0.55));
  diveCam(-260 - lt * 3, 0.5 + lt * 0.03, -6 + 3 * Math.sin(lt * 0.4), 0);
  diamonds.visible = true; DU.cen.value.copy(w.cam.position); DU.time.value = t; DU.tint.value.setRGB(...tint); DU.op.value = clamp(lt * 2);
  const F = w.cam.getWorldDirection(new THREE.Vector3()), R = new THREE.Vector3().crossVectors(F, V3(0, 1, 0)).normalize();
  gems.forEach((g, i) => { const [a, b, c, d] = GS[i]; g.visible = true; const z = 4 + c * 14; const y = ((b * 20 - t * (0.9 + d)) % 20 + 20) % 20 - 10;
    g.position.copy(w.cam.position).addScaledVector(F, z).addScaledVector(R, a * z * 0.9).add(V3(0, y * z * 0.07, 0)); g.rotation.set(t * 0.4 + i, t * (0.6 + d) + i * 2, 0.3 * i);
    g.scale.set(0.3, 0.45, 0.3).multiplyScalar(0.5 + 0.6 * d); });
  w.sunLight.intensity = 2.2; setSun(V3(0.2, 1, 0.4)); w.ambient.intensity = 0.5;
}

// ================================================================ per-frame
function reset(t) {
  w.setBg(null); setFov(40); w.sunSprite.visible = true; w.sunSprite.scale.setScalar(60); w.sunLight.intensity = 3.0; w.ambient.intensity = 0.12; sunPL.visible = false; sun.corona.scale.setScalar(4.2); sun.corona.material.opacity = 0.9;
  ALLP.forEach((P) => { P.g.visible = false; P.g.position.set(0, 0, 0); P.g.scale.setScalar(1); P.g.rotation.set(0, 0, P.g.userData.tilt); });
  earth.group.visible = false; earth.group.scale.setScalar(1); earth.group.position.set(0, 0, 0); arc.visible = dotA.visible = dotB.visible = runner.visible = false;
  sun.mesh.visible = false; sun.mesh.scale.setScalar(1); sun.mesh.position.set(0, 0, 0);
  dive.visible = cutG.visible = coreGlow.visible = galileo.visible = cassini.visible = voyager.visible = lab.visible = false; waves.forEach((s) => (s.visible = false));
  you.visible = plasma.visible = trail.visible = lines.visible = diamonds.visible = false; gems.forEach((g) => (g.visible = false)); miniE.forEach((m) => (m.visible = false));
  orbitLine.visible = false; tiltU.forEach((g) => (g.visible = false));
  hexMesh.visible = false; HEX_U.time.value = t; spotMat.opacity = 0; satRing.visible = true; uRing.visible = true; URING_U.op.value = 1;
  LAB.forEach((e) => (e.style.opacity = 0)); HUD.style.opacity = 0; $("trench").style.opacity = 0;
  setSun(V3(-0.75, 0.35, 0.56)); ringUpd(t); plasma.material.color.set(0xff9a40); trailMat.color.set(0xffb060);
  juno.visible = ringRain.visible = magG.visible = spinRod.visible = nepShell.visible = predRing.visible = lapArc.visible = false;
  triton.visible = tritonOrbit.visible = tritonRing.visible = false; $("visor").style.opacity = 0;
  slFrag.forEach((f) => (f.visible = false)); slFlash.visible = false; slScar.visible = false; satStorm.visible = false; triton.material.color.set(0xf0dcd4);
  chunks.visible = false; you.material.opacity = 1; plasma.material.opacity = 1; trailMat.opacity = 0.85; casFoil.emissiveIntensity = 0; cassini.userData.white.emissiveIntensity = 0;
}

function render(t) {
  reset(t);
  let i = 0; for (let j = 0; j < SH.length; j++) if (t >= SH[j].s) i = j;
  const S = SH[i], lt = t - S.s, dur = S.e - S.s, k = clamp(lt / dur), M = S.marks || [];
  const on = (m, d = 0.25) => clamp((t - m) / d);
  switch (S.shot) {
    // ------------------------------------------------ HOOK
    case "lineup": lineup(t, k, lerp(9.4, 8.6, easeOut(k))); break;
    case "lineup_names": lineup(t, k, lerp(8.6, 8.2, k), { labels: [0, 1, 2, 3].map((j) => on(M[j] ?? S.s + j * 0.6)), pulse: [0, 1, 2, 3].map((j) => Math.exp(-Math.max(0, t - (M[j] ?? 1e9)) * 4) * (t >= (M[j] ?? 1e9) ? 1 : 0)) }); break;
    case "hook_fall": case "jup_approach": {
      show(JUP, 0.6, t); const ap = S.shot === "jup_approach"; const f = ap ? ease(k) : 0.3 + 0.4 * easeOut(k);
      frame(V3(0, 0.0, 0), V3(0.12, 0.42, 1).normalize(), ap ? lerp(3.6, 2.6, ease(k)) : lerp(3.3, 3.0, k), W * 0.56, H * 0.52);
      const start = w.unproj(W * 0.12, H * 0.08, 1.6), end = w.unproj(W * 0.5, H * 0.55, 2.1); const head = start.clone().lerp(end, ap ? lerp(0.15, 0.95, easeIn(k) * 0.6 + k * 0.4) : f);
      youAt(head, 0.05, 0.13 + (ap ? 0.12 * k : 0)); streak(head, head.clone().lerp(start, 0.85), 0.003); label(0, head, 1, "YOU", -70);
      break; }
    case "cut_tease": { const c = cutaway(JUP, 0, t, S.s, S.e, V3(0.62, 0.38, 0.69), lerp(4.6, 4.2, ease(k))); break; }
    case "wind_tease": { stage("nep_top", "nep_top", 0, t, 1.2, 1); diveCam(-40, 0.3, -16 + 2 * Math.sin(t * 7), 0, 0.03 * Math.sin(t * 9)); fxLines(t, "wind", 26, 1.2, 0.3, 0xcfe0ff); break; }
    case "diamond_tease": diamondScene(t, lt, k, "ocean_u", [0.8, 0.95, 1.0]); break;
    case "jump": { show(JUP, 0.6, t); frame(V3(0, 0, 0), V3(0.12, 0.42, 1), lerp(4.2, 1.35, easeIn(k)), W / 2, H / 2);
      const head = w.unproj(W / 2, H * 0.5, lerp(1.2, 0.3, easeIn(k))); youAt(head, 0.04, 0.12); break; }
    // ------------------------------------------------ JUPITER
    case "jup_space": show(JUP, 0.6, t); frame(V3(0, 0, 0), V3(-0.25 + 0.06 * k, 0.18, 1), lerp(3.4, 3.1, easeOut(k)), W * 0.68, H * 0.52); setSun(V3(-0.5, 0.3, 0.8)); break;
    case "jup_earth": { show(JUP, 0.6, t); earth.group.visible = true; earth.group.position.set(1.42, 0.05, 0.3); earth.group.scale.setScalar(0.0911); earth.spin(3.2 + t * 0.05);
      setSun(V3(-0.45, 0.25, 0.85)); frame(V3(0.55, 0, 0), V3(0.05, 0.12, 1), lerp(3.9, 3.5, ease(k)), W / 2, H * 0.53);
      label(0, V3(1.42, 0.05 - 0.13, 0.3), on(S.s + 0.6), "EARTH", 26); label(1, V3(-0.55, 0.85, 0), on(S.s + 0.3), "JUPITER", -40); break; }
    case "la_ny": {
      earth.group.visible = arc.visible = dotA.visible = dotB.visible = runner.visible = true; earth.spin(4.35 + lt * 0.04); setSun(V3(0.2, 0.6, 1)); earth.earth.updateMatrixWorld(true);
      const wA = dotA.getWorldPosition(new THREE.Vector3()), wB = dotB.getWorldPosition(new THREE.Vector3()); const mid = wA.clone().add(wB).normalize();
      w.place(mid, mid.clone().add(V3(0, -0.25, 0.1)).normalize(), lerp(1.9, 1.65, easeOut(k)), 560, 0);
      const f = clamp((lt - 0.4) / (dur - 0.9)); arc.reveal(f);
      runner.position.copy(arc.curve.getPoint(Math.min(0.999, f))).applyMatrix4(M0inv); runner.scale.setScalar(0.05);
      label(0, wA, 1, "LOS ANGELES", 26); label(1, wB, 1, "NEW YORK", 26); $("clk").textContent = Math.round(66 * f) + " s"; break; }
    case "jup_entry": entry(JUP, t, lt, dur, k, V3(-0.1, 0.25, 1).normalize(), { spin: 0.6 }); break;
    case "jup_dive1": case "jup_dive2": case "jup_dive3": case "jup_dive4": case "jup_dive5": {
      w.sunSprite.visible = false; const n = +S.shot.slice(-1);
      const Z = [[0, 30], [30, 70], [70, 120], [120, 330], [330, 1000]][n - 1]; const z = lerp(Z[0], Z[1], n === 5 ? ease(k) : k); hud(z);
      const st = [["ammonia", "ammonia", 0], ["ammonia", "nh4sh", ease(k)], ["nh4sh", "water", ease(k)], ["water", "water", 0], ["water", "liquid", ease(k) * 0.35]][n - 1];
      stage(st[0], st[1], st[2], t);
      diveCam(n < 4 ? -z * 2.2 : -z * 0.62, 0.4 + t * 0.03, n === 1 ? -55 : n < 4 ? -70 : -80, t * 3);
      if (n === 5) { const [P] = atm(z); $("trench").style.opacity = clamp((P - 1000) / 80); $("trench").classList.toggle("hit", P >= 1086); }
      break; }
    case "jup_liquid": case "jup_liquid2": { w.sunSprite.visible = false; const a = S.shot === "jup_liquid";
      const z = a ? loglerp(1000, 3000, ease(k)) : loglerp(3000, 7000, ease(k)); hud(z, false);
      stage("water", "liquid", a ? 0.35 + 0.65 * ease(k) : 1, t); deckU.forEach((u) => (u.op.value = a ? lerp(0.95, 0.6, k) : lerp(0.6, 0.35, k)));
      diveCam(-z * 0.06, 2.0 + t * 0.02, -86, t * 1.5); break; }
    case "jup_cut": case "jup_cut2": case "jup_cut3": {
      const t0 = runStart(i, "jup_cut"), t1 = runEnd(i, "jup_cut"); const n = S.shot === "jup_cut" ? 1 : S.shot === "jup_cut2" ? 2 : 3;
      const c = cutaway(JUP, 0, t, t0, t1, V3(0.62, 0.38, 0.69), n === 1 ? lerp(4.4, 4.0, easeOut(k)) : n === 2 ? lerp(4.0, 3.4, ease(k)) : lerp(3.6, 3.9, ease(k)), W * 0.5);
      const L1 = n === 1 ? 1 : n === 2 ? 1 - on(S.e - 0.5) : 0;
      c.scr(0, -0.66, -0.66, n === 1 ? clamp(lt * 3) : L1, "CLOUDS"); c.scr(1, 0.62, -0.5, n === 1 ? clamp((lt - 0.4) * 3) : L1, "LIQUID HYDROGEN");
      c.scr(2, 0.14, -0.3, n === 1 ? clamp((lt - 1.2) * 3) : L1, "METALLIC HYDROGEN"); c.scr(3, 0.0, 0.0, n === 1 ? clamp((lt - 2.0) * 3) : L1, "CORE (FUZZY)");
      if (n === 3) { const f = ease(clamp(lt / (dur - 0.3))); const p0 = c.wedge(1.0, 0.42), p1 = c.wedge(0.33, 0.42); const head = p0.clone().lerp(p1, f);
        youAt(head, 0.06, 0.12); label(4, head, 1, "YOU", -70);
        const [ax, ay] = w.proj(p0), [bx, by] = w.proj(head); $("path").style.opacity = 1;
        $("pl").setAttribute("x1", ax); $("pl").setAttribute("y1", ay); $("pl").setAttribute("x2", bx); $("pl").setAttribute("y2", by); }
      break; }
    case "galileo": case "galileo2": {
      w.sunSprite.visible = false; const t0 = runStart(i, "galileo"), g = t - t0;
      stage("ammonia", "nh4sh", 0.35 + 0.04 * g, t); diveCam(-30 - g * 14, 0.9, -12, 0);
      galileo.visible = true; const cp = w.cam.position, fw = w.cam.getWorldDirection(new THREE.Vector3());
      galileo.position.copy(cp).add(fw.clone().multiplyScalar(9)).add(V3(1.2, -1.2 + Math.sin(t * 1.3) * 0.08, 0)); galileo.rotation.set(0.05 * Math.sin(t), t * 0.25, 0.04 * Math.cos(t * 0.8));
      w.ambient.intensity = 0.6; setSun(V3(0.4, 1, 0.3));
      waves.forEach((s, j) => { const e = ((g * 0.9 + j / 3) % 1); s.visible = true; s.position.copy(galileo.position).add(V3(0, 3.6 + e * 3, 0)); s.scale.setScalar(1 + e * 7); s.material.opacity = 0.5 * (1 - e); });
      if (S.shot === "galileo2") $("clk2").textContent = Math.min(58, Math.round(58 * ease(clamp((lt - 0.3) / (dur - 0.8))))) + " min";
      break; }
    // ------------------------------------------------ SATURN
    case "sat_space": show(SAT, 1.0, t); setSun(V3(-0.6, 0.35, 0.75)); ringUpd(t); frame(V3(0, 0, 0), V3(-0.15 + 0.05 * k, 0.32, 1), lerp(6.4, 5.9, easeOut(k)), W * 0.66, H * 0.5); break;
    case "sat_float": show(SAT, 1.0, t); setSun(V3(-0.6, 0.35, 0.75)); SAT.g.position.y = 0.04 * Math.sin(lt * 2.2); ringUpd(t);
      frame(V3(0, 0, 0), V3(0.2, 0.2, 1), lerp(6.6, 6.2, k), W * 0.36, H * 0.52); break;
    case "sat_rings_app": { show(SAT, 1.0, t); setSun(V3(-0.5, 0.55, 0.7)); ringUpd(t); SAT.g.updateMatrixWorld(true);
      const cp = SAT.g.localToWorld(V3(0.35, lerp(0.42, 0.16, ease(k)), lerp(3.6, 2.75, ease(k)))), at = SAT.g.localToWorld(V3(0, -0.15, 0));
      lookFrom(cp, at, V3(0, 1, 0).applyQuaternion(SAT.g.quaternion), 1e-4, 100); break; }
    case "sat_rings_edge": { show(SAT, 1.0, t); setSun(V3(-0.6, 0.5, 0.65)); ringUpd(t); SAT.g.updateMatrixWorld(true);
      const cp = SAT.g.localToWorld(V3(lerp(0.3, 0.1, k), lerp(0.05, 0.012, ease(k)), 5.2)), at = SAT.g.localToWorld(V3(0, 0, 0));
      lookFrom(cp, at, V3(0, 1, 0).applyQuaternion(SAT.g.quaternion), 1e-4, 100);
      label(0, SAT.g.localToWorld(V3(-2.33, 0, 0)), on(S.s + 0.3), "282,000 km", -50); label(1, SAT.g.localToWorld(V3(1.9, 0, 0)), on(S.s + 3.2), "~10 m THICK", 50); break; }
    case "sat_rings_in": { // inside the ring: icy chunks, Saturn huge ahead
      SAT.g.visible = true; SAT.g.rotation.set(0, 0, 0); SAT.g.scale.setScalar(120); SAT.g.position.set(30, 0, -230); SAT.m.rotation.y = 1 + t * 0.03; setSun(V3(-0.4, 0.5, 0.6)); ringUpd(t, 0, 0.55);
      chunks.visible = true; const z = -lt * 2.2; lookFrom(V3(0, 0.55, z + 8), V3(6, 0.1, z - 40), V3(0, 1, 0), 0.01, 1e5); w.ambient.intensity = 0.25; break; }
    case "sat_entry": entry(SAT, t, lt, dur, k, V3(0.15, 0.2, 1).normalize(), { spin: 1.0, plasma: 0xffb070 }); ringUpd(t); break;
    case "sat_wind1": case "sat_wind2": case "sat_wind3": { w.sunSprite.visible = false; stage("sat_top", "sat_top", 0, t, 0.9, 0.9);
      diveCam(-25 - lt * 2, 0.2, -8 + 1.5 * Math.sin(t * 6), 0, 0.025 * Math.sin(t * 8.5)); fxLines(t, "wind", 22, 1.2, 0.45, 0xfff0d0); break; }
    case "sat_pole": case "sat_hex": case "sat_hex2": {
      show(SAT, 1.0, t); SAT.g.updateMatrixWorld(true); hexMesh.visible = true; HEX_U.time.value = t; ringUpd(t);
      const ax = V3(0, 1, 0).applyQuaternion(SAT.g.quaternion); setSun(ax.clone().multiplyScalar(0.7).add(V3(-0.5, 0, 0.5)));
      const side = V3(0, 0, 1).applyQuaternion(SAT.g.quaternion);
      const d = S.shot === "sat_pole" ? lerp(5.0, 3.6, ease(k)) : S.shot === "sat_hex" ? lerp(2.5, 2.15, ease(k)) : lerp(2.15, 2.0, k);
      const tilt = S.shot === "sat_pole" ? 0.55 : 0.18; const dir = ax.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(side, Math.sin(tilt)).normalize();
      const at = ax.clone().multiplyScalar(S.shot === "sat_pole" ? 0.3 : 0.85);
      lookFrom(at.clone().addScaledVector(dir, d), at, V3(0, 1, 0), 1e-3, 100);
      if (S.shot === "sat_hex") { const pole = SAT.m.localToWorld(V3(0, 1, 0)), R = V3(1, 0, 0).applyQuaternion(w.cam.quaternion);
        const on2 = ease(clamp((lt - 1.2) / 0.8)); miniE.forEach((m, j) => { m.visible = on2 > 0.01; m.scale.setScalar(0.1093 * on2); m.position.copy(pole).addScaledVector(ax, 0.2).addScaledVector(R, (j ? 1 : -1) * 0.1093); m.rotation.y = t * 0.2; });
        label(0, pole.clone().addScaledVector(ax, 0.2), on(S.s + 1.6), "2 EARTHS", -95); }
      break; }
    case "sat_deep": { w.sunSprite.visible = false; stage("sat_top", "sat_deep", ease(k), t, 0.2, 0.3); diveCam(-60 - lt * 18, 1.1, -30, t); fxLines(t, "rain", 30, 1.5, 0.35 * clamp(k * 3), 0xfff2d0); break; }
    case "sat_cut": case "sat_cut2": case "sat_cut3": {
      const t0 = runStart(i, "sat_cut"), t1 = runEnd(i, "sat_cut"); const n = S.shot === "sat_cut" ? 1 : S.shot === "sat_cut2" ? 2 : 3;
      const dist = n === 1 ? lerp(5.6, 4.8, ease(k)) : n === 2 ? lerp(4.4, 3.9, ease(k)) : lerp(5.2, 6.4, ease(k));
      const c = cutaway(SAT, 1, t, t0, t1, n === 3 ? V3(0.6, 0.55, 0.6) : V3(0.62, 0.36, 0.69), dist, W * 0.5);
      RING_U.ripple.value = n === 3 ? clamp((lt - 0.5) / 1.5) : 0; RING_U.op.value = 1;
      c.scr(0, 0.42, -0.42, n === 1 ? clamp((lt - 0.8) * 3) : 0, "HELIUM RAIN"); c.scr(1, 0.62, -0.75, n === 1 ? clamp((lt - 0.3) * 3) : 0, "METALLIC HYDROGEN");
      c.scr(2, 0.0, 0.05, n === 2 ? clamp((lt - 0.6) * 3) : n === 3 ? clamp(lt * 3) : 0, "FUZZY CORE");
      if (n === 3) label(3, V3(2.0, 0, -0.6), on(S.s + 1.5), "RIPPLES IN THE RINGS", 40);
      break; }
    case "cassini": case "cassini2": {
      w.sunSprite.visible = false; const t0 = runStart(i, "cassini"), g = t - t0, G = runEnd(i, "cassini") - t0, f = clamp(g / G);
      stage("sat_top", "sat_top", 0, t, 0.25 + 0.5 * f, 0.5); diveCam(-10 - g * 3, 0.0, -6 - 10 * f, 0, 0.02 * Math.sin(t * 7) * f);
      cassini.visible = true; const cp = w.cam.position, fw = w.cam.getWorldDirection(new THREE.Vector3()), R = new THREE.Vector3().crossVectors(fw, V3(0, 1, 0)).normalize();
      cassini.position.copy(cp).addScaledVector(fw, 16).addScaledVector(R, 2.2).add(V3(0, -2.4 - 2 * f, 0));
      cassini.rotation.set(-0.5 + 0.3 * Math.sin(g * 0.7) + f * f * 1.4, g * 0.25, 0.3 + f * f * 2.0);
      const heat = clamp((f - 0.35) / 0.5); casFoil.emissiveIntensity = heat * 1.6; cassini.userData.white.emissiveIntensity = heat * 1.2;
      const nose = cassini.position.clone().add(V3(0, -3, 0)).addScaledVector(fw, 3);
      youAt(nose, 2 + 6 * heat, 5 + 14 * heat); you.material.opacity = 0.2 + 0.8 * heat; plasma.material.opacity = 0.25 + 0.7 * heat; plasma.material.color.set(0xff7a30);
      streak(cassini.position.clone().addScaledVector(fw, 1.5), cassini.position.clone().addScaledVector(fw, -40).add(V3(0, 12, 0)), 1.2 + 3 * heat); trailMat.color.set(0xff8a40);
      trailMat.opacity = 0.2 + 0.6 * heat;
      if (S.shot === "cassini2") fxLines(t, "wind", 40, 1.6, 0.35 * heat, 0xffc890);
      w.ambient.intensity = 0.55; setSun(V3(0.3, 1, -0.4)); break; }
    // ------------------------------------------------ URANUS
    case "ura_space": case "ura_space2": { show(URA, 0.5, t); const b = S.shot === "ura_space"; URING_U.op.value = b ? 0.8 : 0.1;
      setSun(b ? V3(-0.4, 0.3, 0.85) : V3(-0.1, 0.25, 1)); frame(V3(0, 0, 0), V3(0.1, 0.1, 1), b ? lerp(6.4, 5.8, easeOut(k)) : lerp(3.3, 3.0, k), b ? W * 0.66 : W * 0.7, H * 0.52); break; }
    case "ura_tilt": case "ura_tilt2": {
      w.sunSprite.visible = false; w.sunLight.intensity = 0; sunPL.visible = true; w.ambient.intensity = 0.06;
      sun.mesh.visible = true; sun.mesh.scale.setScalar(0.75); sun.uniforms.time.value = t;
      orbitLine.visible = S.shot === "ura_tilt";
      tiltU.forEach((g, j) => { const a = j * Math.PI / 2 + 0.35 + lt * 0.05; g.visible = S.shot === "ura_tilt" || j === 1; g.position.set(Math.cos(a) * 6, 0, Math.sin(a) * 6); g.rotation.set(0, 0, rad(97.8)); g.children[0].rotation.y = t * 0.8; });
      if (S.shot === "ura_tilt") { lookFrom(V3(0, lerp(9.5, 8.2, ease(k)), lerp(11.5, 10.5, ease(k))), V3(0, -0.6, 0), V3(0, 1, 0), 0.01, 1e4);
        tiltU.forEach((g, j) => label(j, g.position.clone().add(V3(0, 0.95, 0)), j === 0 ? on(S.s + 1.0) : 0, "98°", -10)); label(4, V3(0, -0.9, 0), on(S.s + 0.3), "SUN", 30); }
      else { const g = tiltU[1]; const p = g.position; const toSun = p.clone().negate().normalize();
        const side = new THREE.Vector3().crossVectors(toSun, V3(0, 1, 0)).normalize();
        lookFrom(p.clone().addScaledVector(side, lerp(2.5, 2.2, k)).add(V3(0, 0.6, 0)).addScaledVector(toSun, 0.4), p, V3(0, 1, 0), 0.01, 1e4);
        label(0, p.clone().addScaledVector(toSun, 0.75).add(V3(0, 0.15, 0)), on(S.s + 0.6), "SUNLIT POLE", -30); label(1, p.clone().addScaledVector(toSun, -0.75).add(V3(0, 0.15, 0)), on(S.s + 1.2), "21 YEARS OF DARK", -30); }
      break; }
    case "ura_entry": entry(URA, t, lt, dur, k, V3(0.3, 0.1, 1).normalize(), { spin: 0.5, plasma: 0xffa060 }); break;
    case "ura_dive1": case "ura_dive2": case "ura_dive3": { w.sunSprite.visible = false; const n = +S.shot.slice(-1);
      stage("ura_top", n === 3 ? "ura_deep" : "ura_top", n === 3 ? ease(k) * 0.5 : 0, t, 0.08, 0.2); diveCam(-(n - 1) * 60 - lt * 9, 0.6 + t * 0.02, n === 1 ? -55 : -20, t * 2);
      if (n === 2) { HUD.style.opacity = 1; $("hz").textContent = "—"; $("hp").textContent = "0.1"; $("ht").textContent = fmt(lerp(-160, -224, ease(clamp((lt - 1.5) / 3)))); }
      break; }
    case "ura_cut": case "ura_cut2": {
      const t0 = runStart(i, "ura_cut"), t1 = runEnd(i, "ura_cut"); const n = S.shot === "ura_cut" ? 1 : 2;
      const c = cutaway(URA, 2, t, t0, t1, V3(0.62, 0.38, 0.69), n === 1 ? lerp(4.6, 4.0, ease(k)) : lerp(3.8, 3.3, ease(k)), W * 0.5);
      c.scr(0, -0.72, -0.62, clamp((lt - 0.3) * 3), "HYDROGEN + HELIUM"); c.scr(1, 0.62, -0.42, clamp((lt - 1.2) * 3), "HOT ICY OCEAN");
      c.scr(2, 0.0, 0.0, n === 2 ? clamp(lt * 3) : clamp((lt - 2.4) * 3), "ROCKY CORE"); faceU.heat.value = n === 2 ? 0.5 * ease(k) : 0; break; }
    case "diamond": diamondScene(t, lt, k, "ocean_u", [0.8, 0.95, 1.0]); break;
    case "diamond2": diamondScene(t, lt, k, "ocean_n", [0.75, 0.85, 1.0]); break;
    case "lab": {
      w.sunSprite.visible = false; stage("lab", "lab", 0, t); w.setBg(diveSky); setFov(40); lab.visible = true; lab.position.set(0, 0, 0);
      const a = 0.6 + lt * 0.12; lookFrom(V3(Math.sin(a) * 4.2, 1.2, Math.cos(a) * 4.2), V3(0, 0, 0), V3(0, 1, 0), 0.01, 1000);
      w.ambient.intensity = 0.35; setSun(V3(0.4, 1, 0.6)); w.sunLight.intensity = 1.6;
      const p1 = Math.exp(-Math.pow((lt - 1.4) / 0.12, 2)), p2 = Math.exp(-Math.pow((lt - 2.2) / 0.12, 2)), xr = Math.exp(-Math.pow((lt - 3.1) / 0.1, 2));
      beams[0].material.opacity = clamp(p1 * 1.5 + p2 * 1.5); beams[1].material.opacity = clamp(p1 * 1.5 + p2 * 1.5); beams[2].material.opacity = clamp(xr * 1.6);
      labFlash.position.set(0, 0, 0.15); labFlash.scale.setScalar(0.5 + 3.5 * (p1 + p2 + 0.7 * xr)); labFlash.material.opacity = clamp(p1 + p2 + xr);
      sample.material.emissiveIntensity = 1.2 * (p1 + p2) + 0.25 * clamp((lt - 1.4) * 2) * Math.exp(-Math.max(0, lt - 2.4));
      const g = clamp((lt - 3.1) / 0.6); sparks.forEach((s, j) => { const [x, y, d] = SPK[j]; s.position.set(x, y, 0.13); s.scale.setScalar(0.05 + 0.09 * d * (0.6 + 0.4 * Math.sin(t * 6 + j))); s.material.opacity = g; });
      break; }
    case "voy_uranus": case "nep_spot": {
      const P = S.shot === "voy_uranus" ? URA : NEP; show(P, P === URA ? 0.5 : 2.2, t); setSun(V3(-0.55, 0.25, 0.8));
      frame(V3(0, 0, 0), V3(0.25, 0.08, 1), P === URA ? 4.6 : 3.6, W * 0.68, H * 0.5);
      if (P === NEP) spotMat.opacity = 1; voyager.visible = true; const head = w.unproj(lerp(W * 0.12, W * 0.42, k), H * lerp(0.56, 0.46, k), 0.32);
      voyager.position.copy(head); voyager.scale.setScalar(0.0105); voyager.rotation.set(0.25, -0.9 + 0.25 * k, 0.1);
      label(0, head, on(S.s + 0.5), "VOYAGER 2", -90); break; }
    // ------------------------------------------------ NEPTUNE
    case "nep_space": show(NEP, 2.2, t); spotMat.opacity = 0; setSun(V3(-0.45, 0.25, 0.85)); frame(V3(0, 0, 0), V3(-0.1, 0.12, 1), lerp(3.5, 3.15, easeOut(k)), W * 0.67, H * 0.52); break;
    case "nep_sun": { show(NEP, 2.2, t); spotMat.opacity = 0; setSun(V3(0.9, 0.12, -0.42)); w.sunSprite.scale.setScalar(lerp(16, 13, k));
      const sd = w.SUN.clone(); const cp = V3(0, 0, 0).addScaledVector(sd, -0.2).add(V3(-0.6, 0.55, 1.75));
      lookFrom(cp, cp.clone().addScaledVector(sd, 10).add(V3(0, -1.4, 0)).add(V3(0, 0, lerp(0.4, 0, k))), V3(0, 1, 0), 1e-3, 1e4);
      const [sx, sy] = w.proj(cp.clone().addScaledVector(sd, 300)); LAB[0].style.opacity = on(S.s + 0.6); LAB[0].textContent = "THE SUN";
      LAB[0].style.transform = `translate(${sx}px, ${sy}px) translate(-50%, 34px)`; break; }
    case "nep_entry": entry(NEP, t, lt, dur, k, V3(-0.2, 0.15, 1).normalize(), { spin: 2.2, plasma: 0xffa060 }); spotMat.opacity = 0; break;
    case "nep_wind1": case "nep_wind2": case "nep_wind3": case "nep_wind4": { w.sunSprite.visible = false; const n = +S.shot.slice(-1);
      stage("nep_top", "nep_top", 0, t, n === 1 ? 0.6 + 0.8 * k : 1.4, 1); diveCam(-30 - lt * 2, 0.25, -7 + 2 * Math.sin(t * 8), 0, 0.035 * Math.sin(t * 9.5));
      fxLines(t, "wind", n === 1 ? 10 + 22 * k : 34, 1.5, 0.55, 0xd6e4ff); break; }
    case "nep_heat": show(NEP, 2.2, t); spotMat.opacity = 0; setSun(V3(-0.6, 0.2, 0.75)); frame(V3(0, 0, 0), V3(0.15, 0.1, 1), lerp(3.6, 3.3, k), W * 0.34, H * 0.52); break;
    case "nep_cut": case "nep_cut2": {
      const t0 = runStart(i, "nep_cut"), n = S.shot === "nep_cut" ? 1 : 2; const c = cutaway(NEP, 2, t, S.s - (n === 2 ? 4 : 0), S.e, V3(0.62, 0.38, 0.69), n === 1 ? lerp(4.4, 3.8, ease(k)) : lerp(3.3, 2.7, ease(k)), W * 0.5);
      faceU.heat.value = n === 1 ? 0.6 + 0.4 * Math.sin(lt * 2.2) * 0.5 + 0.3 * ease(k) : 0.5; faceU.dlayer.value = n === 2 ? ease(clamp((lt - 0.8) / 1.2)) : 0;
      coreGlow.material.color.set(0xff8040); coreGlow.material.opacity = n === 1 ? 0.3 + 0.25 * ease(k) : 0.3; coreGlow.scale.setScalar(1.0);
      c.scr(0, 0.0, 0.0, n === 1 ? clamp((lt - 0.4) * 3) : 0, "HEAT FROM INSIDE"); c.scr(1, 0.55, -0.12, n === 2 ? clamp((lt - 1.4) * 3) : 0, "DIAMOND LAYER?"); break; }
    case "nep_spot2": show(NEP, 2.2, t); setSun(V3(-0.55, 0.25, 0.8)); spotMat.opacity = 1 - ease(clamp((lt - 0.3) / (dur - 0.6)));
      frame(V3(0, 0, 0), V3(0.25, 0.08, 1), lerp(3.6, 3.4, k), W * 0.6, H * 0.5); break;

    // ------------------------------------------------ v3 shots
    case "jup_grs": case "jup_grs2": { const a = S.shot === "jup_grs";
      const az = Math.atan2(-Math.cos(0.366 * Math.PI * 2), Math.sin(0.366 * Math.PI * 2)); show(JUP, -0.18 - az - t * 0.03 + lt * 0.012, t); JUP.g.updateMatrixWorld(true);
      const g = JUP.m.localToWorld(grsLocal.clone()), n = g.clone().normalize(); w.sunSprite.visible = false; setSun(n.clone().add(V3(-0.5, 0.35, 0.25)));
      frame(g, n.clone().add(V3(0.05, 0.3, 0.12)).normalize(), a ? lerp(1.75, 1.2, ease(k)) : lerp(0.95, 0.8, k), W / 2, H * 0.55);
      if (a) { const R = V3(1, 0, 0).applyQuaternion(w.cam.quaternion), e = on(S.s + 3.0, 0.6); earth.group.visible = e > 0.01; earth.group.scale.setScalar(0.0891 * e);
        const ep = g.clone().addScaledVector(n, 0.12).addScaledVector(R, 0.3); earth.group.position.copy(ep); earth.spin(3.2 + t * 0.05);
        label(0, ep.clone().add(V3(0, -0.1, 0)), e, "EARTH", 30); label(1, g, on(S.s + 1.2), "GREAT RED SPOT", 70); }
      break; }
    case "jup_spin": show(JUP, 0.6 + lt * 1.3, t); w.sunSprite.visible = false; setSun(V3(-0.5, 0.3, 0.8));
      frame(V3(0, 0, 0), V3(-0.1, 0.15, 1), lerp(3.35, 3.1, easeOut(k)), W * 0.64, H * 0.53); break;
    case "jup_storm": { w.sunSprite.visible = false; stage("nh4sh", "water", 0.7, t); const z = lerp(100, 120, k); hud(z);
      diveCam(-z * 2.2, 0.4 + t * 0.03, -62, t * 3);
      let fl = 0; for (const [tt, a] of [[0.5, 1], [1.4, 0.6], [2.3, 1], [3.3, 0.8], [4.4, 1], [5.4, 0.7], [6.5, 1], [7.6, 0.6], [8.7, 1], [9.8, 0.8], [10.9, 1], [12, 0.7]])
        fl += a * Math.exp(-Math.pow((lt - tt) / 0.05, 2)) + 0.5 * a * Math.exp(-Math.pow((lt - tt - 0.13) / 0.04, 2));
      deckU.forEach((u, j) => { u.glowCol.value.setRGB(0.8, 0.88, 1.0); u.glow.value = fl * (j % 3 === 0 ? 1.8 : 0.5); });
      skyU.bot.value.lerp(new THREE.Color(0.75, 0.8, 1.0), clamp(fl * 0.45)); skyU.top.value.lerp(new THREE.Color(0.6, 0.65, 0.85), clamp(fl * 0.3)); break; }
    case "juno": case "juno2": { const a = S.shot === "juno"; show(JUP, 0.6, t); JUP.g.scale.setScalar(110); JUP.g.position.set(-25, -55, -190);
      w.sunSprite.visible = false; setSun(V3(0.6, 0.45, 0.65)); w.ambient.intensity = 0.25; juno.visible = true; juno.position.set(0, 0, 0); juno.rotation.set(0.42, t * 0.21, 0.12);
      const ang = a ? 0.35 + lt * 0.035 : 0.75 + lt * 0.03, d = a ? lerp(26, 22, ease(k)) : lerp(10.5, 8.5, ease(k));
      lookFrom(V3(Math.sin(ang) * d, a ? 7 : 6.5, Math.cos(ang) * d), V3(0, a ? -1.5 : 0.6, 0), V3(0, 1, 0), 0.05, 1e5);
      if (!a) { juno.updateMatrixWorld(true); label(0, juno.userData.vault.getWorldPosition(new THREE.Vector3()), on(S.s + 0.6), "TITANIUM VAULT", -80); }
      else label(0, V3(0, 2.6, 0), on(S.s + 0.8), "JUNO", -70);
      break; }
    case "sat_ringrain": case "sat_ringrain2": { const a = S.shot === "sat_ringrain"; show(SAT, 1.0, t); setSun(V3(-0.55, 0.4, 0.75)); w.sunSprite.visible = false;
      ringRain.visible = true; ringRainUpd(t); ringRain.material.opacity = 0.85 * clamp(lt * 1.5);
      ringUpd(t, 0, a ? 1 : lerp(1, 0.18, ease(clamp((lt - 0.8) / (dur - 1.2)))));
      frame(V3(0, 0, 0), V3(-0.25, 0.3, 1), a ? lerp(4.4, 3.8, ease(k)) : lerp(5.6, 6.2, ease(k)), W * 0.5, H * 0.53); break; }
    case "ura_smell": { w.sunSprite.visible = false; stage("ura_top", "ura_deep", 0.25, t, 0.1, 0.2);
      deckU.forEach((u) => { u.tint.value.lerp(new THREE.Color(0.86, 0.95, 0.55), 0.4); u.fogCol.value.lerp(new THREE.Color(0.35, 0.42, 0.2), 0.3); });
      diveCam(-140 - lt * 8, 0.9 + t * 0.02, -25, t * 2); break; }
    case "ura_mag": { show(URA, 0.5 + lt * 0.55, t); URING_U.op.value = 0.15; setSun(V3(-0.3, 0.3, 0.9)); w.sunSprite.visible = false; w.ambient.intensity = 0.2;
      magG.visible = spinRod.visible = true; frame(V3(0, 0, 0), V3(0.18, 0.15, 1), lerp(10.5, 9.4, ease(k)), W * 0.5, H * 0.53);
      URA.g.updateMatrixWorld(true); label(0, URA.g.localToWorld(V3(0, 1.55, 0)), on(S.s + 0.6), "SPIN AXIS", 48); label(1, magG.localToWorld(V3(0, 1.75, 0)), on(S.s + 1.6), "MAGNETIC AXIS", -62); break; }
    case "voy_uranus2": { show(URA, 0.5, t); setSun(V3(-0.55, 0.25, 0.8)); frame(V3(0, 0, 0), V3(0.25, 0.08, 1), lerp(5.2, 4.8, k), W * 0.66, H * 0.5);
      voyager.visible = true; const head = w.unproj(lerp(W * 0.3, W * 0.42, k), H * lerp(0.5, 0.46, k), 0.32); voyager.position.copy(head); voyager.scale.setScalar(0.0105); voyager.rotation.set(0.25, -0.7, 0.1);
      fxLines(t, "wind", 30, 1.4, 0.32 * clamp((lt - 1) * 0.8), 0xffd9a0); label(0, head, on(S.s + 0.4), "VOYAGER 2", -90); break; }
    case "nep_math": { show(NEP, 2.2, t); setSun(V3(-0.45, 0.25, 0.85)); w.sunSprite.visible = false; const f = ease(clamp((lt - 2.2) / (dur - 2.6)));
      const d = loglerp(160, 5.5, f); frame(V3(0, 0, 0), V3(0.05, 0.06, 1), d, W * 0.5, H * 0.53);
      predRing.visible = true; predRing.quaternion.copy(w.cam.quaternion); const R = V3(1, 0, 0).applyQuaternion(w.cam.quaternion), U = V3(0, 1, 0).applyQuaternion(w.cam.quaternion);
      const pc = V3(0, 0, 0).addScaledVector(R, -0.06 * 160).addScaledVector(U, 0.035 * 160); predRing.position.copy(pc); predRing.scale.setScalar(0.11 * 160); const fo = 1 - clamp(f / 0.22); predRing.material.opacity = 0.9 * fo * on(S.s + 0.3);
      label(0, pc.clone().addScaledVector(U, 0.11 * 160), on(S.s + 0.4) * fo, "PREDICTED", -30); label(1, V3(0, 0, 0), on(S.s + 1.4) * (f < 0.6 ? 1 : 0), "FOUND", 50); break; }
    case "nep_orbit": { w.sunSprite.visible = false; w.sunLight.intensity = 0; sunPL.visible = true; w.ambient.intensity = 0.1; sun.mesh.visible = true; sun.mesh.scale.setScalar(0.6); sun.uniforms.time.value = t;
      orbitLine.visible = true; const f = ease(clamp((lt - 0.6) / (dur - 1.2))), a = LAP0 - f * Math.PI * 2;
      NEP.g.visible = true; NEP.g.position.set(Math.cos(a) * 6, 0, Math.sin(a) * 6); NEP.g.scale.setScalar(0.42); NEP.m.rotation.y = t; lapArc.visible = true; lapArc.reveal(f);
      lookFrom(V3(0, 9.5, 10.5), V3(0, -0.6, 0), V3(0, 1, 0), 0.01, 1e4);
      label(0, V3(Math.cos(LAP0) * 6, 0.7, Math.sin(LAP0) * 6), on(S.s + 0.4), "1846", -10); label(1, NEP.g.position.clone().add(V3(0, 0.7, 0)), f > 0.97 ? 1 : 0, "2011", -10);
      label(4, V3(0, -0.9, 0), on(S.s + 0.3), "SUN", 30); break; }
    case "nep_color": { show(NEP, 2.2, t); setSun(V3(-0.45, 0.3, 0.85)); w.sunSprite.visible = false; NEP.g.position.set(-1.25, 0, 0);
      const f = ease(clamp((lt - 2.2) / 2.4)); nepShell.visible = true; nepShell.material.opacity = 0.6 * f;
      URA.g.visible = true; URA.g.position.set(1.35, 0, 0); URA.g.scale.setScalar(1.03); URA.m.rotation.y = 0.5 + t * 0.03; URING_U.op.value = 0.04; const u = on(S.s + 5.0, 0.6);
      URA.g.scale.setScalar(1.03 * Math.max(0.001, u)); frame(V3(lerp(-1.25, 0.05, ease(u)), 0, 0), V3(0, 0.1, 1), lerp(4.8, 6.3, ease(u)), W / 2, H * lerp(0.57, 0.55, ease(u)));
      label(0, V3(-1.25, 1.08, 0), 1, f < 0.5 ? "OLD, ENHANCED" : "REAL COLOUR", -34); label(1, V3(1.35, 1.1, 0), u, "URANUS", -34); break; }
    case "triton": case "triton2": { const b = S.shot === "triton2"; show(NEP, 2.2 + lt * 0.5, t); setSun(V3(-0.5, 0.35, 0.8)); w.sunSprite.visible = false;
      const f = b ? ease(clamp(lt / (dur - 0.4))) : 0, R = b ? lerp(4.2, 1.75, f) : 4.2, ang = 0.6 + lt * 0.45 + (b ? 2.5 + f * 4 : 0);
      tritonOrbit.visible = !b || f < 0.8; tritonOrbit.scale.setScalar(R); tritonOrbit.rotation.set(TILT_T, 0, 0); tritonOrbit.material.opacity = 0.4 * (b ? 1 - clamp((f - 0.6) / 0.2) : on(S.s + 0.3));
      const tp = V3(Math.cos(ang) * R, 0, Math.sin(ang) * R).applyAxisAngle(V3(1, 0, 0), TILT_T); const brk = b ? clamp((f - 0.78) / 0.17) : 0;
      triton.visible = brk < 0.99; triton.position.copy(tp); triton.scale.setScalar(0.13 * (1 - brk)); triton.rotation.y = t * 0.2;
      tritonRing.visible = brk > 0; tritonRing.rotation.set(TILT_T, t * 0.12, 0); tritonRing.material.opacity = 0.9 * brk;
      frame(V3(0, 0, 0), V3(0.1, 0.55, 1), b ? lerp(14.5, 9.0, ease(k)) : lerp(15.5, 14.5, k), W * 0.5, H * 0.47);
      label(0, tp, triton.visible ? on(S.s + 0.5) : 0, "TRITON", -45); if (b) label(1, V3(0, -1.1, 0), brk, "NEW RINGS?", 40); break; }
    case "jup_star": { show(JUP, 0.6, t); JUP.g.position.set(-1.3, 0, 0); w.sunSprite.visible = false; setSun(V3(0.95, 0.15, 0.45)); w.ambient.intensity = 0.16;
      const e = on(S.s + 1.6, 0.9); sun.mesh.visible = e > 0.01; sun.mesh.position.set(1.55, 0, 0); sun.mesh.scale.setScalar(0.9 * ease(e)); sun.uniforms.time.value = t;
      sun.corona.scale.setScalar(2.6); sun.corona.material.opacity = 0.55 * e;
      frame(V3(0.12, 0, 0), V3(-0.08, 0.12, 1), lerp(8.2, 7.6, ease(k)), W / 2, H * 0.5);
      label(0, V3(-1.3, -1.05, 0), on(S.s + 0.4), "JUPITER", 30); label(1, V3(1.55, -1.0, 0), e, "A SMALL STAR", 30); break; }
    case "sl9": case "sl9b": { const a = S.shot === "sl9"; show(JUP, 0.9, t); JUP.g.updateMatrixWorld(true); slScar.visible = true; w.sunSprite.visible = false;
      const t0 = runStart(i, "sl9"), T1 = t0 + 1.4, step = Math.max(0.18, (SH[i].e - t0 - 3.2) / SL_N);
      const G = JUP.m.localToWorld(slScar.children[SL_G].position.clone()), n = G.clone().normalize(); setSun(n.clone().add(V3(-0.45, 0.4, 0.3)));
      if (a) frame(V3(0, 0, 0), n.clone().add(V3(0.15, 0.12, 0.1)).normalize(), lerp(3.6, 3.2, ease(k)), W * 0.5, H * 0.5);
      else frame(G, n.clone().add(V3(0.05, 0.35, 0.1)).normalize(), lerp(0.95, 0.75, ease(k)), W * 0.5, H * 0.56);
      const R = V3(1, 0, 0).applyQuaternion(w.cam.quaternion), U = V3(0, 1, 0).applyQuaternion(w.cam.quaternion), D = R.clone().multiplyScalar(-0.75).add(U.clone().multiplyScalar(0.62)).normalize();
      let last = -1; slScar.children.forEach((d, j) => { const th = T1 + j * step; d.material.opacity = 0.82 * clamp((t - th - 0.25) / 1.2);
        const P = JUP.m.localToWorld(d.position.clone()); const f = slFrag[j]; const dd = (th - t) * 0.75;
        f.visible = a && dd > 0 && dd < 4.5; if (f.visible) { f.position.copy(P).addScaledVector(D, dd); f.scale.setScalar(j === SL_G ? 0.2 : 0.13); f.material.opacity = clamp((4.5 - dd) * 2); }
        if (t >= th) last = j; });
      if (a && last >= 0) { const th = T1 + last * step, P = JUP.m.localToWorld(slScar.children[last].position.clone()); const fl = Math.exp(-(t - th) * 3.2);
        slFlash.visible = fl > 0.02; slFlash.position.copy(P).addScaledVector(n, 0.02); slFlash.scale.setScalar((last === SL_G ? 0.9 : 0.5) * fl); }
      if (a) label(0, slFrag[Math.min(SL_N - 1, last + 4)].position, last < SL_N - 5 ? on(S.s + 0.6) : 0, "COMET FRAGMENTS", 24, 120);
      if (!a) { const e = on(S.s + 1.6, 0.6); earth.group.visible = e > 0.01; earth.group.scale.setScalar(0.0891 * e); const ep = G.clone().addScaledVector(n, 0.1).addScaledVector(R, 0.24);
        earth.group.position.copy(ep); earth.spin(2.6 + t * 0.05); label(0, ep.clone().addScaledVector(U, 0.1), e, "EARTH", -30); label(1, G, on(S.s + 0.5), "IMPACT SCAR", 74); }
      break; }
    case "jup_core": { const c = cutaway(JUP, 0, t, S.s, S.e, V3(0.62, 0.38, 0.69), lerp(3.4, 2.5, ease(k)), W * 0.5);
      coreGlow.scale.setScalar(1.1 + 0.9 * ease(k) + 0.05 * Math.sin(t * 3)); coreGlow.material.opacity = 0.45 + 0.3 * ease(k);
      c.scr(3, 0.0, 0.0, on(S.s + 0.3), "CORE (FUZZY)"); c.scr(0, 0.0, 0.34, on(S.s + 2.2), "BLENDED WITH HYDROGEN"); break; }
    case "sat_storm": { show(SAT, 1.0, t); SAT.g.updateMatrixWorld(true); satStorm.visible = true;
      const hp = SAT.m.localToWorld(V3(0, Math.sin(rad(33)), Math.cos(rad(33)))), d = hp.clone().normalize().add(V3(0.1, 0.35, 0)).normalize();
      setSun(d.clone().add(V3(-0.5, 0.25, 0.1))); ringUpd(t); w.sunSprite.visible = false;
      frame(V3(0, 0, 0), d, lerp(5.0, 4.4, ease(k)), W * 0.5, H * 0.54);
      const f = clamp((lt - 0.8) / Math.max(1, dur - 1.6)); stGeo.setDrawRange(0, Math.floor(STN * (0.06 * on(S.s + 0.3, 0.8) + 0.94 * ease(f))));
      label(0, hp, on(S.s + 0.8) * (1 - on(S.e - 2)), "THE STORM BEGINS", -50); break; }
    case "miranda": { show(URA, 0.5, t); URA.g.position.set(-38, 9, -95); URA.g.scale.setScalar(26); URING_U.op.value = 0.5; setSun(V3(0.55, 0.35, 0.75)); w.sunSprite.visible = false;
      triton.visible = true; triton.position.set(0, 0, 0); triton.scale.setScalar(1); triton.rotation.set(0.3, 1.9 + t * 0.01, 0); triton.material.color.set(0xb9b6b2);
      const MD = V3(0.25, 0.12, 1); frame(V3(0, 0, 0), MD, 3.2, W * 0.42, H * 0.8);
      const R = V3(1, 0, 0).applyQuaternion(w.cam.quaternion), U = V3(0, 1, 0).applyQuaternion(w.cam.quaternion), C = MD.clone().normalize();
      const base = R.clone().multiplyScalar(0.28).addScaledVector(U, 0.88).addScaledVector(C, 0.36).normalize(), top = base.clone().multiplyScalar(1.085);
      const z = ease(clamp((lt - 1.2) / 3.2)); frame(V3(0, 0, 0).lerp(top, z), MD, lerp(3.2, 1.15, z), lerp(W * 0.42, W * 0.5, z), lerp(H * 0.8, H * 0.5, z));
      const f = ease(clamp((lt - 2.0) / Math.max(1, dur - 2.6))); const head = top.clone().lerp(base.clone().multiplyScalar(1.004), f);
      if (lt > 1.6) { youAt(head, 0.008, 0.02); label(1, head, on(S.s + 1.8), "YOU", -20, -70); }
      const [ax, ay] = w.proj(top), [bx, by] = w.proj(base); $("path").style.opacity = on(S.s + 1.0);
      $("pl").setAttribute("x1", ax); $("pl").setAttribute("y1", ay); $("pl").setAttribute("x2", bx); $("pl").setAttribute("y2", by);
      label(0, top, on(S.s + 0.8), "~20 km CLIFF", -20, 150);
      $("clk3").textContent = Math.round(12 * f) + " min"; break; }
    case "verdict": { const W4 = ["THE WORST", "", "", ""]; lineup(t, k, 8.6, { names: W4, labels: [on(S.s + 0.4) * (1 - clamp((k - 0.25) * 5)), 0, 0, 0], pulse: [Math.exp(-lt * 2.5), 0, 0, 0] });
      frame(V3(lerp(-0.1, -3.9, ease(clamp(k * 1.4))), 0, 0), V3(0.12, 0.13, 1), lerp(8.6, 3.6, ease(clamp(k * 1.4))), W / 2, H * 0.55); break; }
    // ------------------------------------------------ OUTRO
    case "lineup2": lineup(t, k, lerp(9.6, 8.6, easeOut(k))); break;
    case "lineup_deaths": { const W4 = ["CRUSHED", "SHREDDED", "FROZEN", "DIAMONDS"];
      lineup(t, k, 8.4, { names: W4, labels: [0, 1, 2, 3].map((j) => on(M[j] ?? S.s + j * 1.6)), pulse: [0, 1, 2, 3].map((j) => t >= (M[j] ?? 1e9) ? Math.exp(-(t - M[j]) * 4) : 0) }); break; }
    case "lineup3": lineup(t, k, lerp(8.4, 11, ease(k))); break;
    case "lineup4": lineup(t, k, lerp(10.5, 9.0, easeOut(k)), { labels: [1, 1, 1, 1] }); break;
    case "rocky": case "rocky2": {
      setSun(V3(-1, 0.1, 0.25)); w.sunSprite.visible = false; sun.mesh.visible = true; sun.mesh.scale.setScalar(109); sun.mesh.position.set(-116, 0, -10); sun.corona.scale.setScalar(2.3); sun.corona.material.opacity = 0.45; sun.uniforms.time.value = t;
      [[MER, 0.383, -2.6, 0], [VEN, 0.949, 0.0, 0], [MAR, 0.532, 2.7, 0]].forEach(([P, r, x], j) => { P.g.visible = true; P.g.position.set(x, 0, 0); P.g.scale.setScalar(r); P.m.rotation.y = j + t * 0.05; });
      frame(V3(-0.3, 0, 0), V3(-0.15, 0.1, 1), S.shot === "rocky" ? lerp(10.5, 9.5, ease(k)) : lerp(9.5, 9.0, k), W / 2, H * 0.53);
      if (S.shot === "rocky2") [["MERCURY", -2.6, 0.383], ["VENUS", 0, 0.949], ["MARS", 2.7, 0.532]].forEach(([n, x, r], j) => label(j, V3(x, -r * 1.05, 0), on(M[j] ?? S.s + 0.5 + j * 0.5), n, 30));
      if (S.shot === "rocky2") { const [sx] = w.proj(V3(-7, 0, 0)); LAB[3].textContent = "THE SUN"; LAB[3].style.opacity = on(M[3] ?? S.s + 2); LAB[3].style.transform = `translate(${Math.max(140, sx)}px, ${H * 0.78}px) translate(-50%, 0)`; }
      break; }
  }
  if (S.shot !== "jup_cut3" && S.shot !== "miranda") $("path").style.opacity = 0;
  if (VIS[S.shot]) visor(lerp(VIS[S.shot][0], VIS[S.shot][1], k));
  w.draw();
}

// ice chunks for the inside-the-rings shot (metres-ish frame)
const chunks = (() => { const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position; const r = mulberry32(12); const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.8 + 0.35 * r()); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
  const N = 1600; const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xf2f7fb, roughness: 0.55, metalness: 0, emissive: 0x6f8494, emissiveIntensity: 0.35, flatShading: true }), N);
  const q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), e = new THREE.Euler(); const rr = mulberry32(44);
  for (let i = 0; i < N; i++) { const s = 0.03 + 1.4 * Math.pow(rr(), 4); e.set(rr() * 6, rr() * 6, rr() * 6); q.setFromEuler(e);
    M4.compose(V3((rr() * 2 - 1) * 70, (rr() * 2 - 1) * 1.6, 12 - rr() * 190), q, V3(s, s * (0.7 + 0.5 * rr()), s)); m.setMatrixAt(i, M4); }
  w.scene.add(m); return m; })();
await run(w, render);
