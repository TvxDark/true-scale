// LONG #2 — What if Earth had rings?   1920x1080, seek-driven (HyperFrames).
// Units: 1 = the radius of the planet in the shot (Earth unless stated). Earth's rings lie in its equatorial plane (the `tilt` frame).
import { THREE, createWorld, makeEarth, makePlanet, makeMoon, makeRock, makeGlow, makeTrail, makeSun, run, clamp, ease, easeOut, easeIn, lerp, V3, W, H, mulberry32 } from "./lib/space.js";

const SH = window.__SHOTS;                       // [{id, shot, s, e, marks:[]}]
const $ = (id) => document.getElementById(id);
const rad = THREE.MathUtils.degToRad;
const LOG = { pv: "#include <common>\n#include <logdepthbuf_pars_vertex>\n", v: "#include <logdepthbuf_vertex>\n",
  pf: "#include <common>\n#include <logdepthbuf_pars_fragment>\n", f: "#include <logdepthbuf_fragment>\n",
  out: "#include <tonemapping_fragment>\n#include <colorspace_fragment>\n" };
const NOISE3 = `
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm3(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * vn3(p); p = p * 2.02 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }`;

const w = await createWorld({ textures: ["earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "moon.jpg", "saturn.jpg", "jupiter.jpg",
  "uranus.jpg", "mars.jpg", "mercury.jpg", "venus.jpg", "sun.jpg"] });
w.renderer.localClippingEnabled = true;
const satPNG = await new THREE.TextureLoader().loadAsync("assets/tex/saturn_ring.png"); satPNG.colorSpace = THREE.SRGBColorSpace; satPNG.anisotropy = 8;

const earth = makeEarth(w);
const tilt = earth.earth.parent;                 // Earth's tilted frame: equator = local XZ plane
tilt.updateMatrixWorld(true);
const AX = V3(0, 1, 0).applyQuaternion(tilt.quaternion).normalize();   // spin axis = ring-plane normal (world)
const E1 = V3(0, 0, 1), E2 = new THREE.Vector3().crossVectors(AX, E1).normalize();
const inPlane = (th) => E1.clone().multiplyScalar(Math.cos(th)).add(E2.clone().multiplyScalar(Math.sin(th)));
const dirFrom = (th, elDeg) => inPlane(th).multiplyScalar(Math.cos(rad(elDeg))).add(AX.clone().multiplyScalar(Math.sin(rad(elDeg)))).normalize();

// ================================================================ ring radial profiles (DataTextures; alpha also kept for JS ray tests)
const N = 2048;
function noise(seed, blur) {
  const r = mulberry32(seed); let a = Array.from({ length: N }, () => r());
  for (let p = 0; p < 3; p++) { const b = a.slice(); for (let i = 0; i < N; i++) { let s = 0, c = 0;
    for (let j = -blur; j <= blur; j++) { const k = i + j; if (k >= 0 && k < N) { s += b[k]; c++; } } a[i] = s / c; } }
  const mn = Math.min(...a), mx = Math.max(...a); return a.map((x) => (x - mn) / (mx - mn));
}
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const RANGE = { saturn: [1.2, 2.35], rock: [1.2, 2.35], ancient: [1.2, 2.35], jupiter: [1.3, 3.2], uranus: [1.6, 2.05], quaoar: [7.1, 7.7] };
function ringTex(kind) {
  const [R0, R1] = RANGE[kind];
  const f1 = noise(kind.length * 7 + 3, 2), f2 = noise(kind.length * 11 + 5, 14), d = new Uint8Array(N * 4), A = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = R0 + (R1 - R0) * i / (N - 1), fine = 0.55 * f1[i] + 0.45 * f2[i];
    let a = 0, c = [0, 0, 0];
    if (kind === "saturn" || kind === "rock") {    // Saturn's structure scaled to Earth: C ring, B ring, Cassini Division, A ring (Encke + Keeler gaps), F ring
      if (r >= 1.239 && r < 1.527) { a = 0.10 + 0.12 * fine; c = [0.55, 0.50, 0.44]; }
      else if (r >= 1.527 && r < 1.951) { a = (0.55 + 0.4 * sstep(1.53, 1.72, r)) * (0.82 + 0.18 * fine); c = [0.93, 0.85, 0.71]; }
      else if (r >= 1.951 && r < 2.025) { a = 0.05 + 0.04 * fine; c = [0.6, 0.55, 0.5]; }
      else if (r >= 2.025 && r < 2.27) { a = (0.48 + 0.18 * fine) * (Math.abs(r - 2.214) < 0.0045 ? 0.08 : 1) * (Math.abs(r - 2.262) < 0.0025 ? 0.15 : 1); c = [0.86, 0.80, 0.69]; }
      else if (Math.abs(r - 2.326) < 0.0035) { a = 0.35; c = [0.9, 0.85, 0.78]; }
      if (kind === "rock") { const g = 0.36 + 0.1 * fine; c = [g * 1.0, g * 0.86, g * 0.74]; a *= 0.85; }
    } else if (kind === "ancient") {               // hypothetical Ordovician debris ring: dark, rocky, one broad band
      const bell = sstep(1.28, 1.42, r) * (1 - sstep(1.75, 1.95, r)); a = bell * (0.42 + 0.3 * fine); c = [0.50, 0.46, 0.42];
    } else if (kind === "jupiter") {               // halo, main ring, gossamer rings: faint dust
      a = (r > 1.4 && r < 1.72 ? 0.05 * sstep(1.4, 1.7, r) : 0) + (r >= 1.72 && r < 1.81 ? 0.32 * (0.7 + 0.3 * fine) : 0) + (r >= 1.81 && r < 3.15 ? 0.05 * (1 - sstep(2.5, 3.15, r)) : 0);
      c = [0.85, 0.72, 0.6];
    } else if (kind === "uranus") {
      const RR = [1.637, 1.652, 1.666, 1.750, 1.787, 1.846, 1.863, 1.890, 2.001];
      RR.forEach((x, j) => (a += Math.exp(-Math.pow((r - x) / (j === 8 ? 0.0045 : 0.0022), 2)) * (j === 8 ? 0.95 : 0.7)));
      c = [0.62, 0.66, 0.7];
    } else if (kind === "quaoar") { a = Math.exp(-Math.pow((r - 7.4) / 0.035, 2)) * 0.8; c = [0.8, 0.7, 0.62]; }
    const k = 0.85 + 0.3 * fine;
    d[i * 4] = Math.min(255, c[0] * k * 255); d[i * 4 + 1] = Math.min(255, c[1] * k * 255); d[i * 4 + 2] = Math.min(255, c[2] * k * 255);
    d[i * 4 + 3] = clamp(a) * 255; A[i] = clamp(a);
  }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { tex: t, R0, R1, A, alpha: (rr) => { const u = (rr - R0) / (R1 - R0); return u < 0 || u > 1 ? 0 : A[Math.min(N - 1, Math.floor(u * (N - 1)))]; } };
}
const TEX = Object.fromEntries(Object.keys(RANGE).map((k) => [k, ringTex(k)]));
TEX.satpng = { tex: satPNG, R0: 1.11, R1: 2.33, alpha: () => 0.6 };

// ================================================================ generic ring system (ring + its shadow on the planet), all in the parent's local frame
const IDQ = new THREE.Quaternion();
function mkRings(parent, def, { shell = 1.0105, obl = 1 } = {}) {
  const U = { tex: { value: def.tex }, tex2: { value: def.tex }, mixT: { value: 0 }, R0: { value: def.R0 }, R1: { value: def.R1 }, sunL: { value: V3(0, 1, 0) },
    camL: { value: V3(0, 0, 5) }, gain: { value: 1.6 }, alphaMul: { value: 1 }, ground: { value: 0 }, obsUp: { value: V3(0, 1, 0) }, time: { value: 0 }, rev: { value: 2 },
    tint: { value: new THREE.Color(1, 1, 1) }, obl: { value: obl } };
  const ring = new THREE.Mesh(new THREE.RingGeometry(def.R0, def.R1, 720, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: LOG.pv + `varying vec3 vL; varying float vR; void main(){ vL = position; vR = length(position.xz);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n` + LOG.v + `}`,
    fragmentShader: LOG.pf + `uniform sampler2D tex, tex2; uniform vec3 sunL, camL, obsUp, tint; uniform float mixT, R0, R1, gain, alphaMul, ground, time, rev;
      varying vec3 vL; varying float vR;` + NOISE3 + `
      void main(){\n` + LOG.f + `
        float u = (vR - R0) / (R1 - R0);
        vec4 c = mix(texture2D(tex, vec2(u, 0.5)), texture2D(tex2, vec2(u, 0.5)), mixT);
        vec3 vd = normalize(camL - vL);
        float sv = sunL.y, cv = vd.y;
        float litFace = step(0.0, sv * cv);
        float L = mix(0.55 * (1.0 - 0.7 * c.a), 1.0, litFace) * (0.35 + 0.65 * sqrt(abs(sv)));
        float phase = 1.0 + 1.6 * pow(max(dot(-vd, sunL), 0.0), 6.0);
        float along = dot(vL, sunL); float perp = length(vL - along * sunL);
        float sh = along < 0.0 ? smoothstep(0.985, 1.02, perp) : 1.0;
        float th = atan(vL.z, vL.x) + time * 0.55 * pow(vR / R0, -1.5);
        float cl = 0.6 * vn3(vec3(cos(th) * 9.0, sin(th) * 9.0, vR * 55.0)) + 0.4 * vn3(vec3(cos(th) * 26.0, sin(th) * 26.0, vR * 140.0));
        vec3 col = c.rgb * tint * L * phase * gain * (0.02 + 0.98 * sh) * (0.72 + 0.56 * cl);
        float a = c.a * alphaMul * smoothstep(rev, rev - 0.05, u);
        if (ground > 0.5) { float el = dot(-vd, obsUp);
          col *= mix(vec3(1.0, 0.5, 0.3), vec3(1.0), smoothstep(0.0, 0.3, el)); a *= smoothstep(-0.005, 0.05, el); }
        gl_FragColor = vec4(col, a);\n` + LOG.out + `}`,
  }));
  parent.add(ring);
  const shadow = new THREE.Mesh(new THREE.SphereGeometry(shell, 160, 80), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: LOG.pv + `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n` + LOG.v + `}`,
    fragmentShader: LOG.pf + `uniform sampler2D tex, tex2; uniform vec3 sunL, camL; uniform float mixT, R0, R1, alphaMul, rev, obl; varying vec3 vP;
      void main(){\n` + LOG.f + `
        vec3 p = vec3(vP.x, vP.y * obl, vP.z); float a = 0.0;
        if (abs(sunL.y) > 1e-3) { float t = -p.y / sunL.y;
          if (t > 0.0) { float r = length(p + t * sunL); float u = (r - R0) / (R1 - R0);
            if (u > 0.0 && u < 1.0) a = mix(texture2D(tex, vec2(u, 0.5)).a, texture2D(tex2, vec2(u, 0.5)).a, mixT) * smoothstep(rev, rev - 0.05, u); } }
        a = min(a * 1.45, 0.94) * smoothstep(-0.05, 0.15, dot(normalize(p), sunL)) * alphaMul;
        a *= smoothstep(0.03, 0.22, dot(normalize(vP), normalize(camL - vP)));
        gl_FragColor = vec4(0.0, 0.0, 0.01, a); }`,
  }));
  const q = new THREE.Quaternion(), pp = new THREE.Vector3(), sc = new THREE.Vector3();
  const sys = { ring, shadow, U, def, parent,
    set(d, d2 = null, m = 0) { U.tex.value = d.tex; U.tex2.value = (d2 || d).tex; U.mixT.value = m; },
    update() { parent.updateMatrixWorld(true); parent.matrixWorld.decompose(pp, q, sc); q.invert();
      U.sunL.value.copy(w.SUN).applyQuaternion(q).normalize();
      U.camL.value.copy(w.cam.position).sub(pp).applyQuaternion(q).divideScalar(sc.x); },
    visible(v) { ring.visible = v; shadow.visible = v; } };
  return sys;
}
const ER = mkRings(tilt, TEX.saturn); tilt.add(ER.shadow);
const ringU = ER.U;

// ================================================================ other worlds
function mkPlanet(tex, obl, tiltZ, atm) {
  const m = makePlanet(w, tex); m.scale.set(1, obl, 1); if (atm) m.children[0].material.uniforms.col.value.setRGB(...atm);
  const g = new THREE.Group(); g.add(m); w.scene.add(g); g.rotation.z = tiltZ; g.userData.tilt = tiltZ; return { g, m };
}
const SAT = mkPlanet("saturn", 0.902, rad(26.7), [0.9, 0.8, 0.55]);
const SR = mkRings(SAT.g, TEX.satpng, { shell: 1.004, obl: 0.902 });
SAT.m.add(SR.shadow);
const JUP = mkPlanet("jupiter", 0.935, rad(3.1), [0.85, 0.7, 0.5]); const JR = mkRings(JUP.g, TEX.jupiter, { shell: 1.003, obl: 0.935 });

const URA = mkPlanet("uranus", 0.977, rad(97.8), [0.5, 0.85, 0.95]); const UR = mkRings(URA.g, TEX.uranus);
const MAR = mkPlanet("mars", 1, rad(25.2), [0.9, 0.55, 0.4]);
const MER = mkPlanet("mercury", 1, 0, null), VEN = mkPlanet("venus", 1, rad(3), [1.0, 0.8, 0.5]);
MER.m.children[0].visible = false;
const QUA = (() => { const g = new THREE.Group(); const m = makeRock(w, 77, { sx: 1.04, sy: 0.96, sz: 1.0, craters: 10, color: 0xb07a62 }); m.removeFromParent(); g.add(m);
  w.scene.add(g); g.rotation.z = rad(12); g.userData.tilt = rad(12); return { g, m }; })();
const QR = mkRings(QUA.g, TEX.quaoar);
const OTHERS = [SAT, JUP, URA, MAR, MER, VEN, QUA];
const moon = makeMoon(w);
const sun = makeSun(w);
const sunPL = new THREE.PointLight(0xfff1dd, 3.5, 0, 0); w.scene.add(sunPL);

// ================================================================ ancient Earth (Ordovician): barren continents, mostly in the south (Gondwana), illustration
const CR = mulberry32(466); const CRAT = [];
for (let i = 0; i < 21; i++) { const la = rad((CR() * 2 - 1) * 27), lo = CR() * Math.PI * 2; CRAT.push(V3(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo))); }
const ANC_U = { sunDir: { value: w.SUN }, ice: { value: 0 }, band: { value: 0 }, crat: { value: CRAT }, lava: { value: 0 }, time: { value: 0 } };
const ancient = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), new THREE.ShaderMaterial({ uniforms: ANC_U,
  vertexShader: LOG.pv + `varying vec3 vO; varying vec3 vN; varying vec3 vW; void main(){ vO = position; vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform vec3 sunDir; uniform float ice, band, lava, time; uniform vec3 crat[21]; varying vec3 vO; varying vec3 vN; varying vec3 vW;` + NOISE3 + `
    void main(){\n` + LOG.f + `
      vec3 n = normalize(vO); vec3 nn = normalize(vN); vec3 v = normalize(cameraPosition - vW);
      float d = dot(nn, sunDir); float lit = max(d, 0.0);
      vec3 col;
      if (lava > 0.5) {                                   // the young Earth after the giant impact: dark crust, glowing cracks
        float f = fbm3(n * 3.0 + vec3(0.0, time * 0.02, 0.0)); float cr = 1.0 - abs(2.0 * fbm3(n * 7.0 + f * 2.0) - 1.0);
        vec3 crust = vec3(0.09, 0.06, 0.05) * (0.6 + 0.8 * f);
        col = crust * (0.05 + 1.2 * lit) + vec3(1.6, 0.42, 0.08) * pow(cr, 7.0) * 1.6 + vec3(0.6, 0.12, 0.02) * pow(cr, 2.0) * 0.25;
      } else {
        float m = fbm3(n * 2.1 + vec3(3.0, 1.0, 7.0));
        m += 0.22 * smoothstep(0.1, -0.85, n.y);                                    // Gondwana spread over the south
        m += 0.12 * exp(-pow(n.y / 0.3, 2.0)) * smoothstep(0.45, 0.65, fbm3(n * 1.3 + 5.0));  // small continents near the equator
        for (int i = 0; i < 21; i++) m += 0.2 * exp(-pow(acos(clamp(dot(n, crat[i]), -1.0, 1.0)) / 0.12, 2.0));
        float land = smoothstep(0.6, 0.63, m);
        float shelf = smoothstep(0.5, 0.6, m) * (1.0 - land);
        vec3 ocean = mix(vec3(0.015, 0.05, 0.13), vec3(0.06, 0.22, 0.3), shelf);
        float tex = fbm3(n * 18.0);
        vec3 ground = mix(vec3(0.42, 0.33, 0.25), vec3(0.62, 0.52, 0.4), tex) * (0.75 + 0.4 * fbm3(n * 6.0));
        col = mix(ocean, ground, land);
        float im = smoothstep(ice + 0.03, ice - 0.03, n.y) * step(0.001, ice + 1.0);
        col = mix(col, vec3(0.92, 0.95, 1.0) * (0.85 + 0.15 * tex), im * (land * 0.95 + 0.6));
        vec3 h = normalize(sunDir + v);
        float spec = pow(max(dot(nn, h), 0.0), 120.0) * (1.0 - land) * (1.0 - im) * 0.5;
        col = col * (0.02 + 1.5 * lit) + vec3(1.0, 0.92, 0.8) * spec * step(0.0, d);
        float bb = smoothstep(0.52, 0.49, abs(n.y)); float edge = exp(-pow((abs(n.y) - 0.5) / 0.006, 2.0));
        col *= mix(1.0, 0.3, (1.0 - bb) * band); col += vec3(1.0, 0.84, 0.0) * edge * band * 1.4;
      }
      float fr = pow(clamp(1.0 - dot(nn, v), 0.0, 1.0), 3.0);
      col += vec3(0.3, 0.6, 1.0) * fr * (0.15 + 0.85 * smoothstep(-0.1, 0.3, d)) * (1.0 - lava) * 1.1;
      gl_FragColor = vec4(col, 1.0);\n` + LOG.out + `}` }));
tilt.add(ancient);
const crMarks = CRAT.map(() => { const s = makeGlow(w, 0xff4a2a, w.softGlow); s.removeFromParent(); ancient.add(s); return s; });

// ================================================================ debris particles (a moon / asteroid torn into a ring)
const NP = 9000, PR = mulberry32(99);
const P_OFF = new Float32Array(NP * 3), P_U = new Float32Array(NP), P_RF = new Float32Array(NP), P_BR = new Float32Array(NP), P_J = new Float32Array(NP);
for (let i = 0; i < NP; i++) {
  let x, y, z; do { x = PR() * 2 - 1; y = PR() * 2 - 1; z = PR() * 2 - 1; } while (x * x + y * y + z * z > 1);
  const l = Math.hypot(x, y, z) || 1, rr = Math.pow(PR(), 0.25); P_OFF.set([x / l * rr, y / l * rr, z / l * rr], i * 3);
  P_U[i] = PR(); P_RF[i] = PR(); P_BR[i] = 0.6 + 0.4 * PR(); P_J[i] = PR();
}
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pSize = new Float32Array(NP);
pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3)); pGeo.setAttribute("size", new THREE.BufferAttribute(pSize, 1));
const mkPMat = (add) => new THREE.ShaderMaterial({ uniforms: { px: { value: 1300 }, op: { value: 1 } }, transparent: true, depthWrite: false,
  blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  vertexShader: LOG.pv + `attribute vec3 color; attribute float size; uniform float px; varying vec3 vC;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(size * px / -mv.z, 1.2, 48.0); gl_Position = projectionMatrix * mv; vC = color;\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform float op; varying vec3 vC; void main(){\n` + LOG.f + `
    float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.15, d) * op; gl_FragColor = vec4(vC * (add_ > 0.5 ? a : 1.0), add_ > 0.5 ? 1.0 : a); }`.replace(/add_/g, add ? "1.0" : "0.0") });
const PMAT_D = mkPMat(false), PMAT_G = mkPMat(true);
const pts = new THREE.Points(pGeo, PMAT_D); pts.frustumCulled = false; pts.renderOrder = 5; w.scene.add(pts);
// o: {cen, A (axis), B1, B2 (plane basis), Rc, th (body angle), bodyR, b (break 0..1), s (spread 0..1), r0, r1 (final ring radii), col, size, shR (shadowing planet radius), n (count), height}
function debris(o) {
  pts.visible = true; const n = o.n || NP; pGeo.setDrawRange(0, n);
  const sE = easeOut(o.s), sT = Math.pow(o.s, 1.15), sun = w.SUN;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const ox = P_OFF[i * 3], oy = P_OFF[i * 3 + 1], oz = P_OFF[i * 3 + 2], u = P_U[i];
    const rF = lerp(o.r0, o.r1, Math.pow(P_RF[i], 0.9));
    const rad0 = o.Rc + o.bodyR * ox * (1 + 1.8 * o.b + 1.2 * o.b * P_J[i]);
    const r = lerp(rad0, rF, sE);
    const th = o.th + (u - 0.5) * 2 * Math.PI * sT + o.bodyR * oz * (1 - 0.3 * o.b) * (1 - o.s) / Math.max(0.1, o.Rc) * (1 + o.b * P_J[i])
      + (o.kep || 0) * (Math.pow(rF / o.r0, -1.5) - 1) * sE;
    const ct = Math.cos(th), st = Math.sin(th);
    const hgt = o.bodyR * oy * (1 - 0.35 * o.b) * (1 - o.s) + (o.height || 0.003) * (oy) * o.s;
    tmp.set(0, 0, 0).addScaledVector(o.B1, ct * r).addScaledVector(o.B2, st * r).addScaledVector(o.A, hgt).add(o.cen);
    pPos[i * 3] = tmp.x; pPos[i * 3 + 1] = tmp.y; pPos[i * 3 + 2] = tmp.z;
    // light: body facet facing the Sun early on, even later; planet shadow
    const l = Math.hypot(ox, oy, oz) || 1;
    const fx = o.B1.x * ox + o.A.x * oy, fy = o.B1.y * ox + o.A.y * oy, fz = o.B1.z * ox + o.A.z * oy;   // rough facet normal
    const ndl = Math.max(0, (fx * sun.x + fy * sun.y + fz * sun.z) / l);
    let L = lerp(0.25 + 0.9 * ndl, 0.85, clamp(o.s * 1.5 + o.b * 0.6)) * P_BR[i];
    if (o.shR) { const rx = tmp.x - o.cen.x, ry = tmp.y - o.cen.y, rz = tmp.z - o.cen.z; const al = rx * sun.x + ry * sun.y + rz * sun.z;
      if (al < 0) { const pp = Math.sqrt(Math.max(0, rx * rx + ry * ry + rz * rz - al * al)); L *= 0.05 + 0.95 * sstep(o.shR * 0.985, o.shR * 1.02, pp); } }
    pCol[i * 3] = o.col[0] * L; pCol[i * 3 + 1] = o.col[1] * L; pCol[i * 3 + 2] = o.col[2] * L;
    pSize[i] = o.size * (0.5 + P_J[i]);
  }
  pGeo.attributes.position.needsUpdate = pGeo.attributes.color.needsUpdate = pGeo.attributes.size.needsUpdate = true;
}

// ================================================================ lines, dots, meteors
function circle(r, color, { dashed = false, op = 0.9, seg = 256 } = {}) {
  const pts_ = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pts_.push(V3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const g = new THREE.BufferGeometry().setFromPoints(pts_);
  const m = new THREE.Line(g, dashed ? new THREE.LineDashedMaterial({ color, dashSize: r * 0.05, gapSize: r * 0.035, transparent: true, opacity: op, depthWrite: false })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }));
  if (dashed) m.computeLineDistances(); return m;
}
const roche = circle(2.88, 0xffd60a, { dashed: true }); tilt.add(roche);
const moonOrb = circle(1, 0x9fd8ff, { op: 0.35 }); tilt.add(moonOrb);
const issG = new THREE.Group(); issG.rotation.x = rad(51.6); tilt.add(issG); const issOrb = circle(1.063, 0x7dffb0, { op: 0.9 }); issG.add(issOrb);
const geoOrb = circle(6.62, 0x9fd8ff, { op: 0.8 }); tilt.add(geoOrb);
const midOrb = circle(2.256, 0xff8c3c, { op: 0.95 }); tilt.add(midOrb);
const marsRoche = circle(1, 0xffd60a, { dashed: true }); w.scene.add(marsRoche);
const qRoche = circle(3.2, 0xffd60a, { dashed: true }); QUA.g.add(qRoche);
const phobosOrb = circle(2.76, 0x9fd8ff, { op: 0.35 }); MAR.g.add(phobosOrb);
const dots = Array.from({ length: 8 }, () => makeGlow(w, 0xffffff, w.softGlow));
const rocketPts = []; for (let i = 0; i <= 80; i++) { const s = i / 80; const r = 1.0 + 5.2 * Math.pow(s, 1.25), la = rad(28.5 * (1 - 1.6 * s)), lo = rad(150 * s);
  rocketPts.push(V3(Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, Math.cos(la) * Math.sin(lo) * r)); }
const rocketTr = makeTrail(w, rocketPts, 0.012, 0xffd60a, 0.95, 600); rocketTr.removeFromParent(); tilt.add(rocketTr);
const meteorMat = new THREE.MeshBasicMaterial({ color: 0xffc080, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
const MET = Array.from({ length: 28 }, (_, j) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.1, 1, 10, 1, true).translate(0, -0.5, 0).rotateX(Math.PI / 2), meteorMat);
  w.scene.add(m); const h = makeGlow(w, 0xfff0d0, w.softGlow), f = makeGlow(w, 0xff7a30, w.softGlow); const r = mulberry32(700 + j);
  return { m, h, f, la: (r() * 2 - 1) * 24, lo: r() * 360, ph: r(), sp: 0.5 + 0.5 * r(), dir: r() < 0.5 ? 1 : -1 }; });
const flash = makeGlow(w, 0xfff2d0, w.softGlow);
const starS = makeGlow(w, 0xdfeaff, w.softGlow);
const moonlet = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshStandardMaterial({ color: 0x8a5a40, emissive: 0xff5a10, emissiveIntensity: 0.6, roughness: 1, map: w.T.moon }));
w.scene.add(moonlet);
const theia = makeRock(w, 1717, { sx: 1, sy: 0.96, sz: 1, craters: 14, color: 0xc07850 });
const ast = makeRock(w, 2024, { sx: 1.3, sy: 0.85, sz: 0.9, craters: 20, color: 0xa89a88 });
const phobos = makeRock(w, 55, { sx: 1.3, sy: 0.95, sz: 0.8, craters: 22, color: 0x9a8678 });
const arrows = [0, 1].map(() => { const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.95, depthTest: false });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 12).translate(0, 0.5, 0), mat); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 16).translate(0, 0.11, 0), mat);
  g.add(sh, hd); g.renderOrder = 50; w.scene.add(g); g.userData = { sh, hd }; return g; });
function arrow(a, from, dir, len) { a.visible = true; a.position.copy(from); a.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize());
  a.userData.sh.scale.set(1, Math.max(0.01, len - 0.2), 1); a.userData.hd.position.y = Math.max(0.01, len - 0.2); }

// ================================================================ skies for the ground views
const skyU = { up: { value: V3(0, 1, 0) }, sunDir: { value: w.SUN }, day: { value: 0 }, lift: { value: 0 }, stars: { value: 1 } };
const skyScene = new THREE.Scene();
skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 96, 48), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 up, sunDir; uniform float day, lift, stars; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float e = dot(d, up); float el = max(e, 0.0);
      vec3 sh = normalize(sunDir - up * dot(sunDir, up) + 1e-5); vec3 dh = normalize(d - up * e + 1e-5); float az = dot(dh, sh);
      vec3 col = mix(vec3(0.07, 0.11, 0.26), vec3(0.008, 0.016, 0.055), pow(el, 0.42));
      col += vec3(1.0, 0.38, 0.10) * exp(-el * 7.0) * pow(0.5 + 0.5 * az, 3.0) * 0.95 * (1.0 - day);
      col += vec3(0.95, 0.62, 0.32) * exp(-el * 20.0) * pow(0.5 + 0.5 * az, 1.5) * 0.35 * (1.0 - day);
      col += vec3(0.22, 0.10, 0.20) * exp(-el * 9.0) * pow(0.5 - 0.5 * az, 2.0) * 0.45 * (1.0 - day);
      vec3 dayc = mix(vec3(0.62, 0.76, 0.92), vec3(0.16, 0.36, 0.78), pow(el, 0.55));
      dayc += vec3(1.0, 0.95, 0.85) * pow(max(dot(d, sunDir), 0.0), 18.0) * 0.6;
      col = mix(col, dayc, day);
      col += vec3(0.05, 0.06, 0.09) * lift * (1.0 - 0.5 * el);
      vec3 q = floor(d * 700.0); float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      col += vec3(0.85, 0.9, 1.0) * step(0.99935, h) * smoothstep(0.12, 0.55, e) * (0.4 + 0.6 * fract(h * 917.0)) * stars * (1.0 - day);
      gl_FragColor = vec4(col, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
})));
const skySun = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); skySun.scale.setScalar(70);
skyScene.add(skySun);

// ================================================================ helpers
function setSun(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function setFov(f) { w.cam.fov = f; w.cam.updateProjectionMatrix(); w.bgCam.fov = f; w.bgCam.updateProjectionMatrix(); }
const LAB = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => $("lab" + i)), MK = $("mk"), GROUND = $("ground"), LAT = $("lat"), TALLY = $("tally"), CNT = $("cnt");
const SKY = ["ny", "quito", "london", "sydney", "arctic", "cairo", "obs", "sea"];
function label(i, p, on, txt, dy = -40) { const [x, y, z] = w.proj(p); const el = LAB[i]; el.textContent = txt; el.style.opacity = z < 1 ? on : 0;
  el.style.transform = `translate(${x}px, ${y + dy}px) translate(-50%, -50%)`; }
function mark(p, on, size = 84) { const [x, y, z] = w.proj(p); MK.style.opacity = z < 1 ? on : 0; MK.style.width = MK.style.height = size + "px";
  MK.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`; }
function lookFrom(pos, at, up = V3(0, 1, 0), near = 1e-4, far = 1e7) { w.cam.position.copy(pos); w.cam.up.copy(up); w.cam.lookAt(at); w.cam.near = near; w.cam.far = far;
  w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true); }
function showGlobe(on) { earth.earth.visible = earth.clouds.visible = earth.atmo.visible = on; }
function space(spin) { earth.group.visible = true; showGlobe(true); ER.visible(true); earth.spin(spin); }
const HERO = (f) => ({ cam: dirFrom(lerp(0.15, 0.38, f), lerp(16, 19, f)), dist: lerp(11.2, 9.0, f), sun: dirFrom(1.25, 23.4) });
function shiftCam(dx) { const r = V3(1, 0, 0).applyQuaternion(w.cam.quaternion); w.cam.position.addScaledVector(r, dx); w.cam.updateMatrixWorld(true); }
function hero(t, f, { dist = null, sy = 540, spin = 2.2, dx = 0 } = {}) { space(spin + t * 0.02); const P = HERO(f); setSun(P.sun); w.place(V3(0, 0, 0), P.cam, dist ?? P.dist, sy, -0.05); if (dx) shiftCam(dx); }
// stand on the surface at lat/lon, look along compass yaw (deg from north) and pitch above the horizon
function groundView(lat, lon, yaw, pitch, fov, sky) {
  earth.group.visible = true; showGlobe(false); ER.ring.visible = true; ER.shadow.visible = false; earth.spin(2.2); w.setBg(skyScene); w.sunSprite.visible = false;
  const u = earth.dirOf(lat, lon);
  const n = AX.clone().sub(u.clone().multiplyScalar(AX.dot(u))).normalize(), e = new THREE.Vector3().crossVectors(AX, u).normalize();
  const hf = n.clone().multiplyScalar(Math.cos(rad(yaw))).add(e.clone().multiplyScalar(Math.sin(rad(yaw))));
  const f = hf.clone().multiplyScalar(Math.cos(rad(pitch))).add(u.clone().multiplyScalar(Math.sin(rad(pitch))));
  setFov(fov);
  w.cam.position.copy(u).multiplyScalar(1.00003); w.cam.up.copy(u); w.cam.lookAt(w.cam.position.clone().add(f));
  w.cam.near = 1e-5; w.cam.far = 60; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
  const hy = H / 2 + Math.tan(rad(pitch)) * (H / 2) / Math.tan(rad(fov / 2));
  ringU.ground.value = 1; ringU.gain.value = 2.6; skyU.up.value.copy(u);
  const q = tilt.getWorldQuaternion(new THREE.Quaternion()).invert(); ringU.obsUp.value.copy(u).applyQuaternion(q);
  GROUND.style.opacity = 1; GROUND.style.transform = `translateY(${hy - 300}px)`; SKY.forEach((s) => ($("sk-" + s).style.opacity = s === sky ? 1 : 0));
  return { u, n, e, hy };
}
const sunAt = (g, azDeg, altDeg) => { const h = g.n.clone().multiplyScalar(Math.cos(rad(azDeg))).add(g.e.clone().multiplyScalar(Math.sin(rad(azDeg))));
  return h.multiplyScalar(Math.cos(rad(altDeg))).add(g.u.clone().multiplyScalar(Math.sin(rad(altDeg)))); };
// how much of the sunlight the ring blocks, seen from surface point u (world, unit) — ray toward the Sun hits the ring plane at radius r
function ringBlock(u, def = TEX.saturn) { const den = w.SUN.dot(AX); if (Math.abs(den) < 1e-4) return 0; const t = -u.dot(AX) / den; if (t <= 0) return 0;
  return def.alpha(u.clone().addScaledVector(w.SUN, t).length()); }
// spin value that puts longitude `lon` (equator) facing the in-plane angle `th`
function spinFacing(lon, th) {
  earth.spin(0); const a0 = Math.atan2(earth.dirOf(0, lon).dot(E2), earth.dirOf(0, lon).dot(E1));
  earth.spin(0.1); const a1 = Math.atan2(earth.dirOf(0, lon).dot(E2), earth.dirOf(0, lon).dot(E1)); const s = (a1 - a0) / 0.1;
  return (th - a0) / s;
}
// planet world position of a point in `tilt` local coords
const TL = (v) => { tilt.updateMatrixWorld(true); return v.clone().applyMatrix4(tilt.matrixWorld); };
function moonAt(r, th, sc = 0.2727) { moon.visible = true; moon.position.copy(inPlane(th).multiplyScalar(r)); moon.scale.setScalar(sc); return moon.position.clone(); }
function meteors(t, opts) {                                           // streaks falling from the rings into the air, near the equator
  const camD = w.cam.position.clone().normalize();
  MET.forEach((M, j) => {
    const ph = ((t * 0.55 * M.sp + M.ph) % 1 + 1) % 1; const on = j < (opts.n || 28);
    const lo = rad(M.lo), la = rad(M.la);
    const base = inPlane(lo).multiplyScalar(Math.cos(la)).add(AX.clone().multiplyScalar(Math.sin(la)));
    const tan = new THREE.Vector3().crossVectors(AX, base).normalize().multiplyScalar(M.dir);
    const p0 = base.clone().multiplyScalar(1.16).addScaledVector(tan, -0.22), p1 = base.clone().multiplyScalar(1.0);
    const f = easeIn(clamp(ph / 0.8)); const head = p0.clone().lerp(p1, f);
    const vis = on && base.dot(camD) > 0.15 && ph < 0.8;
    M.m.visible = M.h.visible = vis;
    if (vis) { const tail = head.clone().lerp(p0, 0.35 + 0.3 * (1 - f)); M.m.position.copy(head); M.m.lookAt(tail); M.m.scale.set(0.004, 0.004, head.distanceTo(tail));
      M.h.position.copy(head); M.h.scale.setScalar(0.03 + 0.03 * f); }
    const fv = on && opts.hits && base.dot(camD) > 0.15 && ph >= 0.78 && ph < 0.98;
    M.f.visible = fv; if (fv) { const g = (ph - 0.78) / 0.2; M.f.position.copy(p1.clone().multiplyScalar(1.004)); M.f.scale.setScalar(0.03 + 0.1 * Math.sin(Math.PI * g)); M.f.material.opacity = 1 - g * 0.7; }
  });
}

// ================================================================ per-frame
function reset(t) {
  w.setBg(null); setFov(40); w.sunSprite.visible = true; w.sunSprite.scale.setScalar(120); w.sunLight.intensity = 3.2; w.ambient.intensity = 0.12; sunPL.visible = false;
  earth.group.visible = true; earth.group.position.set(0, 0, 0); earth.group.scale.setScalar(1); showGlobe(true); ancient.visible = false; crMarks.forEach((m) => (m.visible = false));
  earth.uniforms.lights.value = 1; earth.uniforms.time.value = t; earth.uniforms.dayAmb.value = 0.05; earth.uniforms.aurora.value = 0;
  ER.visible(true); ER.set(TEX.saturn); ringU.time.value = t; ringU.alphaMul.value = 1; ringU.gain.value = 1.6; ringU.ground.value = 0; ringU.rev.value = 2; ringU.tint.value.setRGB(1, 1, 1);
  OTHERS.forEach((P) => { P.g.visible = false; P.g.position.set(0, 0, 0); P.g.scale.setScalar(1); P.g.rotation.set(0, 0, P.g.userData.tilt); });
  [SR, JR, UR, QR].forEach((R) => { R.U.time.value = t; R.U.alphaMul.value = 1; R.U.gain.value = 1.6; R.U.rev.value = 2; });
  moon.visible = false; moon.material.opacity = 1; moon.material.transparent = false; moon.scale.setScalar(1); moon.rotation.set(0, 0, 0); sun.mesh.visible = false; sun.mesh.position.set(0, 0, 0); sun.mesh.scale.setScalar(1); pts.visible = false; pts.material = PMAT_D; PMAT_D.uniforms.op.value = 1; PMAT_G.uniforms.op.value = 1;
  [roche, moonOrb, issOrb, geoOrb, midOrb, marsRoche, qRoche, phobosOrb, rocketTr].forEach((o) => (o.visible = false));
  dots.forEach((d) => (d.visible = false)); MET.forEach((M) => (M.m.visible = M.h.visible = M.f.visible = false)); flash.visible = false; starS.visible = false;
  moonlet.visible = theia.visible = ast.visible = phobos.visible = false; arrows.forEach((a) => (a.visible = false));
  ANC_U.ice.value = -2; ANC_U.band.value = 0; ANC_U.lava.value = 0; ANC_U.time.value = t;
  LAB.forEach((e) => (e.style.opacity = 0)); MK.style.opacity = 0; GROUND.style.opacity = 0; LAT.style.opacity = 0; TALLY.style.opacity = 0; CNT.style.opacity = 0;
  skyU.day.value = 0; skyU.lift.value = 0; skyU.stars.value = 1; skySun.visible = false; skySun.material.opacity = 1; GROUND.style.setProperty("--gc", "#020308");
  setSun(dirFrom(1.25, 23.4));
}
function ancientOn(spin) { earth.earth.visible = false; ancient.visible = true; ancient.rotation.y = spin; earth.uniforms.lights.value = 0; }

function render(t) {
  reset(t);
  let i = 0; for (let j = 0; j < SH.length; j++) if (t >= SH[j].s) i = j;
  const S = SH[i], lt = t - S.s, dur = S.e - S.s, k = clamp(lt / dur), M = S.marks || [];
  const on = (m, d = 0.25) => clamp((t - m) / d);
  const sh = S.shot;
  switch (sh) {
    // ------------------------------------------------ HOOK
    case "ny_hook": case "ny_reveal": case "ny_hook2": case "out_ny": case "g_ny": case "g_ny2": {
      // hook: the same empty dusk sky, then the rings sweep in from the inner edge outward
      const a = sh === "ny_hook" || sh === "ny_reveal" || sh === "g_ny";
      const yaw = sh === "ny_hook" ? lerp(158, 164, k) : sh === "ny_reveal" ? lerp(164, 172, ease(k)) : sh === "ny_hook2" ? lerp(172, 196, ease(k)) : sh === "g_ny" ? lerp(200, 180, ease(k)) : lerp(180, 168, k);
      const pitch = sh === "ny_hook" ? lerp(12, 15, k) : sh === "ny_reveal" ? lerp(15, 21, ease(k)) : 21;
      const g = groundView(40.7, -74.0, yaw, pitch, a ? 84 : 80, "ny");
      setSun(sunAt(g, 255, -7));
      if (sh === "ny_hook") ringU.alphaMul.value = 0;
      if (sh === "ny_reveal") { const f = ease(clamp((lt - 0.2) / 1.8)); ringU.alphaMul.value = f; ringU.rev.value = lerp(0, 1.06, f); }
      break; }
    case "hero_spin": hero(t, 0.2 + 0.25 * k); break;
    case "hero_push": hero(t, 0.45 + 0.1 * k, { dist: lerp(10.4, 6.2, easeIn(k)) }); break;
    case "view_card": case "out_q": hero(t, lerp(0.3, 0.42, k), { dist: lerp(9.6, 9.0, k), sy: 560 }); break;
    case "ancient_tease": case "ord_card": case "ord_doubt": {
      space(0); ancientOn(0.6 + t * 0.02); ER.set(TEX.ancient); ringU.gain.value = 1.9; const th = 0.9; setSun(dirFrom(th, 10)); w.sunSprite.scale.setScalar(70);
      if (sh === "ord_doubt") ringU.alphaMul.value = lerp(1, 0.45, ease(k));
      if (sh !== "ord_doubt") { w.place(V3(0, 0, 0), dirFrom(th - 0.6 + 0.1 * k, lerp(16, 13, ease(k))), lerp(8.2, 7.4, easeOut(k)), 560, 0.05); if (sh === "ord_card") shiftCam(-1.7); break; }
      w.place(V3(0, 0, 0), dirFrom(th + Math.PI - 0.42 + 0.1 * k, lerp(14, 11, ease(k))), lerp(8.2, 7.2, easeOut(k)), 560, 0.1); break; }
    case "shadow_tease": case "shadow_card": case "shadow_climate": {
      space(1.35 + t * 0.02); const th = 0.55; setSun(dirFrom(th, -23.4));
      w.place(V3(0, 0.15, 0), dirFrom(th - 0.2, lerp(14, 17, ease(k))), sh === "shadow_climate" ? lerp(5.2, 4.2, ease(k)) : lerp(7.0, 5.8, easeOut(k)), 560, -0.05); break; }
    // ------------------------------------------------ 1 MAKING RINGS
    case "moon_far": case "moon_far2": {                 // true scale: from behind the Moon toward Earth, then dragging it in
      space(2.6 + t * 0.02); ER.visible(false); const th = 0.4; setSun(dirFrom(th + 1.9, 5)); w.sunSprite.visible = false;
      const r = sh === "moon_far" ? 60.3 : lerp(60.3, 8, easeIn(clamp((lt - 2.6) / (dur - 2.6))));
      const mp = moonAt(r, th); moon.rotation.y = 2.4;
      const back = mp.clone().addScaledVector(inPlane(th), 1.4).addScaledVector(AX, 0.18).addScaledVector(inPlane(th + Math.PI / 2), 0.6);
      lookFrom(back, V3(0, 0, 0), AX); setFov(46);
      if (sh === "moon_far2") label(0, V3(0, 0, 0), 1 - clamp(lt - 2.0), "EARTH", 50); break; }
    case "roche_tide": case "roche_line": case "roche_break": case "roche_spread": case "roche_mass": case "roche_name": {
      space(2.6 + t * 0.02); ER.visible(false); const th0 = -0.35; setSun(dirFrom(th0 + 1.2, 12)); w.sunSprite.visible = false;
      const tAll = t - SH[SH.findIndex((x) => x.shot === "roche_tide")].s;
      const th = th0 + tAll * 0.045;
      if (sh === "roche_tide") {
        const r = lerp(4.4, 3.7, ease(k)); const mp = moonAt(r, th); const st = lerp(0.05, 0.22, ease(k));
        const er = inPlane(th); moon.scale.set(0.2727, 0.2727, 0.2727); moon.lookAt(V3(0, 0, 0)); moon.scale.set(0.2727 * (1 - st * 0.4), 0.2727 * (1 - st * 0.4), 0.2727 * (1 + st));
        setSun(dirFrom(th - Math.PI / 2 + 0.6, 18));
        arrow(arrows[0], mp.clone().addScaledVector(er, -0.33), er.clone().negate(), lerp(0.6, 1.05, ease(k)));
        arrow(arrows[1], mp.clone().addScaledVector(er, 0.33), er.clone().negate(), lerp(0.4, 0.45, ease(k)));
        label(0, mp.clone().addScaledVector(er, -0.85), clamp(lt * 2), "STRONGER PULL", -60); label(1, mp.clone().addScaledVector(er, 0.55), clamp(lt * 2 - 1), "WEAKER", 70);
        w.place(mp.clone().multiplyScalar(0.5), dirFrom(th - Math.PI / 2, 22), 5.6, 560, 0);
      } else if (sh === "roche_line") {
        roche.visible = true; roche.material.opacity = clamp(lt * 1.5);
        const r = lerp(3.7, 3.0, ease(k)); const mp = moonAt(r, th); const er = inPlane(th); moon.lookAt(V3(0, 0, 0)); moon.scale.set(0.2727 * 0.9, 0.2727 * 0.9, 0.2727 * 1.25);
        label(2, inPlane(th - 0.95).multiplyScalar(2.88), clamp(lt * 1.5 - 0.4), "ROCHE LIMIT", -36);
        w.place(V3(0, 0, 0), dirFrom(th - 1.0, lerp(38, 32, ease(k))), lerp(9.2, 8.4, ease(k)), 560, 0); void er;
      } else {
        roche.visible = true;
        const bS = sh === "roche_break" ? ease(clamp(lt / dur)) : 1;
        const sS = sh === "roche_break" ? 0.06 * ease(k) : sh === "roche_spread" ? lerp(0.06, 1, ease(k)) : 1;
        const Rc = 2.86;
        if (sh === "roche_break") { const mp = moonAt(Rc, th); moon.lookAt(V3(0, 0, 0)); moon.scale.set(0.2727 * 0.88, 0.2727 * 0.88, 0.2727 * 1.3); const fade = clamp(lt / 0.9);
          moon.visible = fade < 1; moon.material.transparent = true; moon.material.opacity = 1 - fade; void mp; }
        PMAT_D.uniforms.op.value = sh === "roche_break" ? clamp(lt / 0.5) : 1;
        debris({ cen: V3(0, 0, 0), A: AX, B1: E1, B2: E2, Rc, th, bodyR: 0.2727, b: bS, s: sS, r0: 1.55, r1: 2.85, col: [0.95, 0.92, 0.88], size: 0.026, shR: 1, height: 0.01, kep: 0.4 });
        const camD = sh === "roche_break" ? dirFrom(th - 0.9, 30) : sh === "roche_spread" ? dirFrom(th - 0.9 - 0.5 * ease(k), lerp(30, 24, ease(k))) : dirFrom(th - 1.4 - 0.08 * k, 22);
        const dist = sh === "roche_break" ? 8.2 : sh === "roche_spread" ? lerp(8.2, 11.5, ease(k)) : sh === "roche_mass" ? lerp(11.5, 10.5, k) : lerp(10.5, 9.8, k);
        w.place(V3(0, 0, 0), camD, dist, 560, 0); if (sh === "roche_mass") shiftCam(2.6);
        if (sh === "roche_name") label(2, inPlane(th - 1.1).multiplyScalar(2.88), clamp(lt * 1.5), "ROCHE LIMIT", -36);
      }
      if (sh === "roche_tide" || sh === "roche_line") { moon.material.transparent = false; moon.material.opacity = 1; }
      break; }
    case "moon_safe": {
      space(2.6 + t * 0.02); ER.visible(false); const th = 0.3; setSun(dirFrom(th + 1.6, 6)); w.sunSprite.visible = false; moon.material.opacity = 1; moon.material.transparent = false;
      const r = lerp(9, 10.5, ease(k)); const mp = moonAt(r, th, 0.2727 * 1.6); 
      arrow(arrows[0], mp.clone().addScaledVector(inPlane(th), 0.62), inPlane(th), 1.2);
      w.place(V3(0, 0, 0).lerp(mp, 0.5), dirFrom(th - 1.45, 20), 12.5, 560, 0);
      label(0, V3(0, 0, 0), clamp(lt * 2), "EARTH", -80); label(1, mp, clamp(lt * 2 - 0.5), "MOON", -80); break; }
    case "sat_compare": {
      space(2.6 + t * 0.02); ER.visible(false); setSun(dirFrom(0.9, 20)); w.sunSprite.visible = false;
      SAT.g.visible = true; SAT.g.position.copy(inPlane(-0.5).multiplyScalar(-34)); SAT.g.scale.setScalar(9.45); SAT.m.rotation.y = t * 0.03;
      const tgt = V3(0, 0, 0).lerp(SAT.g.position, 0.55);
      w.place(tgt, dirFrom(1.0, 14).add(V3(0, 0.1, 0)), lerp(68, 60, ease(k)), 560, 0);
      label(0, SAT.g.position.clone().addScaledVector(AX, -9.8), clamp(lt * 2), "SATURN", 30); label(1, V3(0, -1.5, 0), clamp(lt * 2 - 0.4), "EARTH", 30); break; }
    case "rings_on": hero(t, 0.15 + 0.2 * k); ringU.rev.value = lerp(-0.05, 1.08, easeOut(clamp(lt / 3.2))); break;
    case "ring_speed": hero(t, 0.35, { dist: lerp(7.6, 7.0, k), sy: 560, dx: 1.9 }); ringU.time.value = t * 9; break;
    case "ice_rock": case "rock_ring": {
      const a = sh === "ice_rock"; hero(t, a ? 0.4 + 0.1 * k : 0.5 + 0.1 * k, { dist: a ? lerp(8.4, 7.6, k) : lerp(7.6, 7.0, k) });
      if (a) { ER.set(TEX.saturn, TEX.rock, ease(clamp((lt - (dur - 2.4)) / 2.0))); } else ER.set(TEX.rock); ringU.gain.value = a ? 1.6 : 1.5; break; }
    case "moon_bright": {
      space(0); ER.visible(false); earth.group.visible = false; setSun(V3(-0.9, 0.2, 0.4)); w.sunSprite.visible = false; moon.material.opacity = 1; moon.material.transparent = false;
      moon.visible = true; moon.position.set(0, 0, 0); moon.scale.setScalar(1); moon.rotation.y = 0.8 + t * 0.02; w.place(V3(0, 0, 0), V3(0.2, 0.1, 1), lerp(3.6, 3.2, ease(k)), 560, 0); break; }
    case "rock_glow": case "ringshine": {
      space(3.4 + t * 0.02); ER.set(TEX.rock); const th = 2.4; setSun(dirFrom(th, 23.4)); w.sunSprite.visible = false;
      if (sh === "ringshine") { earth.uniforms.dayAmb.value = lerp(0.0, 0.05, ease(clamp(lt / 2))); earth.uniforms.lights.value = 0.8; }
      w.place(V3(0, 0, 0), dirFrom(th + Math.PI - 0.55, lerp(20, 24, ease(k))), lerp(9.6, 8.4, easeOut(k)), 560, 0.05); break; }
    // ------------------------------------------------ 2 THE VIEW
    case "g_quito": case "g_quito2": {
      const a = sh === "g_quito"; const g = groundView(-0.22, -78.5, 270, a ? lerp(18, 28, ease(k)) : lerp(40, 82, ease(k)), a ? 90 : 96, "quito");
      setSun(sunAt(g, 262, -6)); ER.set(TEX.rock); break; }
    case "g_london": {
      const lat = lerp(25.8, 51.5, ease(clamp((t - (M[1] ?? S.s + dur * 0.5) + 0.8) / 1.6)));
      const g = groundView(lat, lat < 38 ? -80.2 : -0.13, 180, 14, 84, lat < 38 ? "sea" : "london"); setSun(sunAt(g, 250, -8)); ER.set(TEX.rock);
      LAT.style.opacity = 1; LAT.innerHTML = `${lat < 38 ? "MIAMI" : "LONDON"} · <b>${Math.round(lat)}° N</b>`; break; }
    case "g_sydney": { const g = groundView(-33.9, 151.2, lerp(-20, 15, ease(k)), 12, 84, "sydney"); setSun(sunAt(g, 110, -8)); ER.set(TEX.rock); break; }
    case "g_arctic": case "g_arctic2": {
      const a = sh === "g_arctic"; const lat = a ? lerp(61.5, 62.5, k) : lerp(62.5, 68, ease(clamp(lt / (dur * 0.8))));
      const g = groundView(lat, 25.7, 180, 3, 66, "arctic"); setSun(sunAt(g, 200, -9)); ER.set(TEX.rock);
      LAT.style.opacity = 1; LAT.innerHTML = `LATITUDE <b>${lat.toFixed(1)}° N</b>`; break; }
    case "compass": {
      const g = groundView(40.7, -74.0, 180, 16, 84, "ny"); setSun(sunAt(g, 250, -8)); ER.set(TEX.rock);
      tilt.updateMatrixWorld(true); const apex = g.u.clone().sub(AX.clone().multiplyScalar(AX.dot(g.u))).normalize().multiplyScalar(2.35);
      const f = clamp((lt - 2.2) / 0.6); mark(apex, f, 110); label(0, apex, f, "↓ SOUTH · TOWARD THE EQUATOR", -95); break; }
    case "compass2": {
      const lat = lerp(8, 58, ease(k)); const g = groundView(lat, -30, 180, 18, 88, "sea"); setSun(sunAt(g, 250, -10)); ER.set(TEX.rock);
      LAT.style.opacity = 1; LAT.innerHTML = `LATITUDE <b>${Math.round(lat)}° N</b>`; break; }
    case "g_day": {
      const g = groundView(40.7, -74.0, lerp(170, 190, k), 16, 82, "ny"); setSun(sunAt(g, 215, 32)); ER.set(TEX.rock); ringU.gain.value = 1.5;
      skyU.day.value = 1; skySun.visible = true; skySun.position.copy(w.SUN).multiplyScalar(400); GROUND.style.setProperty("--gc", "#2b3546"); break; }
    case "g_dusk": {                                     // just after sunset: the ground is dark, the rings high above are still in sunlight
      const g = groundView(40.7, -74.0, lerp(206, 186, ease(k)), lerp(12, 17, ease(k)), 84, "ny"); setSun(sunAt(g, 240, lerp(-3, -7, k))); ER.set(TEX.rock); ringU.gain.value = 1.7;
      GROUND.style.setProperty("--gc", "#05060b"); break; }
    case "g_night": case "g_night_shadow": case "astro_sky": {
      const a = sh === "g_night", c = sh === "astro_sky";
      const g = groundView(40.7, -74.0, a ? lerp(160, 185, ease(k)) : 180, a ? lerp(8, 15, ease(k)) : 15, 84, c ? "obs" : "ny");
      const az = a ? 330 : c ? 345 : lerp(290, 430, ease(k)); setSun(sunAt(g, az, -32 - 10 * Math.cos(rad(az - 360)))); ER.set(TEX.rock);
      if (c) { skyU.lift.value = 1.4; skyU.stars.value = 0.35; }
      if (sh === "g_night_shadow") { /* Earth's shadow on the rings comes out of the ring shader */ }
      break; }
    // ------------------------------------------------ 3 THE SHADOW
    case "shadow_equinox": case "shadow_slide": case "shadow_flip": {
      space(1.35 + t * 0.02); const th = 0.55; ER.set(TEX.rock); ringU.gain.value = 1.5;
      const dec = sh === "shadow_equinox" ? 0.3 : sh === "shadow_slide" ? -23.4 * ease(clamp(lt / (dur * 0.85))) : lerp(-23.4, 23.4, ease(clamp(lt / (dur * 0.85))));
      setSun(dirFrom(th, dec)); w.sunSprite.visible = false;
      w.place(V3(0, 0.05, 0), dirFrom(th - 0.15, sh === "shadow_flip" ? lerp(14, 6, ease(k)) : lerp(12, 15, k)), lerp(5.4, 4.9, k), 560, -0.05);
      LAT.style.opacity = 1; LAT.innerHTML = `SUN OVER <b>${Math.abs(dec) < 1 ? "THE EQUATOR" : Math.round(Math.abs(dec)) + "° " + (dec < 0 ? "S" : "N")}</b>`; break; }
    case "shadow_cities": {
      const th = 0.55; setSun(dirFrom(th, -23.4)); ER.set(TEX.rock); ringU.gain.value = 1.5; w.sunSprite.visible = false;
      const C = [["MEXICO CITY", 19.4, -99.1], ["CAIRO", 30.0, 31.2], ["DELHI", 28.6, 77.2], ["SHANGHAI", 31.2, 121.5]];
      const mk = C.map((c, j) => M[j] ?? S.s + 0.8 + j * 1.1);
      let lon = C[0][2]; for (let j = 0; j < 4; j++) { const f = ease(clamp((t - mk[j] + 0.6) / 0.9)); if (j) lon = lerp(lon, C[j][2], f); }
      space(spinFacing(lon, th - 0.05));
      w.place(V3(0, 0.25, 0), dirFrom(th - 0.05, 16), 3.4, 560, -0.05);
      const camD = w.cam.position.clone().normalize();
      C.forEach(([n, la, lo], j) => { const p = earth.dirOf(la, lo).multiplyScalar(1.012); const vis = p.clone().normalize().dot(camD) > 0.25 ? 1 : 0;
        label(j, p, on(mk[j]) * vis, n, -46); });
      const cur = C.findIndex((c, j) => t >= mk[j] - 0.3 && (j === 3 || t < mk[j + 1] - 0.3)); if (cur >= 0) mark(earth.dirOf(C[cur][1], C[cur][2]).multiplyScalar(1.012), on(mk[cur]), 56);
      break; }
    case "shadow_ground": {
      const g = groundView(30.0, 31.2, 180, 30, 82, "cairo"); const az = lerp(150, 182, ease(k)); setSun(sunAt(g, az, 36.6 - 6 * Math.abs(az - 180) / 30));
      ER.set(TEX.rock); ringU.gain.value = 1.4; skyU.day.value = 1; skySun.visible = true; skySun.position.copy(w.SUN).multiplyScalar(400);
      const b = ringBlock(g.u, TEX.rock); skySun.material.opacity = 1 - 0.85 * b; skyU.day.value = 1 - 0.55 * b; const gc = new THREE.Color(0x3a3a3c).lerp(new THREE.Color(0x0c0d12), b); GROUND.style.setProperty("--gc", "#" + gc.getHexString());
      LAT.style.opacity = 1; LAT.innerHTML = `SUNLIGHT <b>${Math.round(100 - 92 * b)}%</b>`; break; }
    case "saturn_shadow": case "out_saturn": {
      const a = sh === "saturn_shadow"; earth.group.visible = false; SAT.g.visible = true; SAT.m.rotation.y = t * 0.03; setSun(a ? V3(-0.35, 0.62, 0.7) : V3(-0.6, 0.35, 0.75));
      w.sunSprite.visible = false; SR.U.gain.value = 1.2;
      w.place(V3(0, 0, 0), a ? V3(0.12, 0.28, 1) : V3(-0.15 + 0.05 * k, 0.3, 1), a ? lerp(3.4, 2.9, ease(k)) : lerp(6.4, 5.9, easeOut(k)), a ? 540 : 540, 0); break; }
    // ------------------------------------------------ 4 LIVING WITH RINGS
    case "space_card": hero(t, 0.55 + 0.1 * k, { dist: lerp(9.4, 8.8, k) }); ER.set(TEX.rock); break;
    case "orbit_iss": case "orbit_geo": case "orbit_mid": {
      space(2.2 + t * 0.03); ER.set(TEX.rock); setSun(dirFrom(1.0, 20)); w.sunSprite.visible = false;
      const tl0 = t - SH[SH.findIndex((x) => x.shot === "orbit_iss")].s;
      if (sh === "orbit_iss") { issOrb.visible = true; const a = tl0 * 0.9; const p = issG.localToWorld(V3(Math.cos(a) * 1.063, 0, Math.sin(a) * 1.063));
        dots[0].visible = true; dots[0].position.copy(p); dots[0].scale.setScalar(0.08); dots[0].material.color.set(0x7dffb0); label(0, p, clamp(lt * 2), "ISS", -40);
        w.place(V3(0, 0, 0), dirFrom(0.6, lerp(34, 28, ease(k))), lerp(5.2, 5.6, k), 560, 0); }
      else if (sh === "orbit_geo") { geoOrb.visible = issOrb.visible = true; for (let j = 0; j < 6; j++) { const p = TL(V3(Math.cos(j * 1.047 + 0.4) * 6.62, 0, Math.sin(j * 1.047 + 0.4) * 6.62));
          dots[j].visible = true; dots[j].position.copy(p); dots[j].scale.setScalar(0.25); dots[j].material.color.set(0x9fd8ff); }
        label(0, TL(V3(Math.cos(0.4) * 6.62, 0, Math.sin(0.4) * 6.62)), clamp(lt * 2), "GEOSTATIONARY", -46);
        w.place(V3(0, 0, 0), dirFrom(0.6, lerp(30, 34, ease(k))), lerp(8, 21, easeOut(k)), 560, 0); }
      else { midOrb.visible = true; for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + lt * 0.35; const p = TL(V3(Math.cos(a) * 2.256, 0, Math.sin(a) * 2.256));
          dots[j].visible = true; dots[j].position.copy(p); dots[j].scale.setScalar(0.09 * (1 + 0.6 * Math.max(0, Math.sin(lt * 9 + j * 2)))); dots[j].material.color.set(0xff8c3c); }
        label(0, TL(V3(Math.cos(lt * 0.35) * 2.256, 0, Math.sin(lt * 0.35) * 2.256)), clamp(lt * 2 - 0.5), "~8,000 km", -40);
        w.place(V3(0, 0, 0), dirFrom(0.9, lerp(26, 20, ease(k))), lerp(7.4, 6.6, ease(k)), 560, 0); shiftCam(2.3); }
      break; }
    case "orbit_rocket": {
      space(2.2 + t * 0.02); ER.set(TEX.rock); setSun(dirFrom(1.0, 20)); w.sunSprite.visible = false;
      rocketTr.visible = true; const f = ease(clamp(lt / (dur * 0.85))); rocketTr.reveal(f);
      const head = TL(rocketTr.curve.getPointAt(Math.max(0.001, f))); dots[0].visible = true; dots[0].position.copy(head); dots[0].scale.setScalar(0.18); dots[0].material.color.set(0xffd60a);
      const cross = TL(rocketPts[50]); mark(cross, clamp((f - 0.62) * 8), 64); label(1, cross, clamp((f - 0.62) * 8), "CROSSES OUTSIDE THE RINGS", -60);
      w.place(V3(0.6, 0.6, 0), dirFrom(0.5, 18), 13.5, 560, 0); break; }
    case "debris_fall": case "debris_hit": case "debris_clue": {
      space(2.2 + t * 0.02); ER.set(TEX.rock); setSun(dirFrom(0.95, 15)); w.sunSprite.visible = false;
      meteors(t, { hits: sh !== "debris_fall", n: sh === "debris_fall" ? 16 : 28 });
      if (sh === "debris_fall") w.place(V3(0, 0.1, 0), dirFrom(0.9, lerp(14, 18, k)), lerp(2.6, 2.3, ease(k)), 560, 0);
      else w.place(V3(0, 0, 0), dirFrom(0.9, sh === "debris_clue" ? lerp(18, 26, ease(k)) : 12), sh === "debris_clue" ? lerp(3.2, 4.2, ease(k)) : 3.0, 540, 0);
      break; }
    // ------------------------------------------------ 5 DID IT HAPPEN?
    case "ord_time": case "ord_impacts": case "ord_craters": case "ord_band": case "ord_odds": case "ord_ice": {
      space(0); ancientOn(0.6 + t * 0.03); ER.visible(false); setSun(dirFrom(1.0, 8)); w.sunSprite.visible = false;
      const near = sh === "ord_craters" || sh === "ord_band" || sh === "ord_odds";
      if (sh === "ord_time") { CNT.style.opacity = 1; CNT.textContent = Math.round(466e6 * easeOut(clamp(lt / 2.6))).toLocaleString("en-US") + " YEARS AGO"; }
      if (sh === "ord_impacts") meteors(t, { hits: true, n: 20 });
      const nC = sh === "ord_craters" ? Math.floor(21 * clamp((lt - 1.2) / (dur - 1.8))) : near ? 21 : 0;
      crMarks.forEach((m, j) => { m.visible = j < nC; m.position.copy(CRAT[j]).multiplyScalar(1.01); m.scale.setScalar(0.07 + 0.02 * Math.sin(t * 5 + j)); });
      if (sh === "ord_craters" || near) { TALLY.style.opacity = 1; [...TALLY.children].forEach((d, j) => d.classList.toggle("on", j < nC)); }
      if (sh === "ord_band" || sh === "ord_odds") ANC_U.band.value = sh === "ord_band" ? ease(clamp(lt / 0.8)) : 1;
      if (sh === "ord_ice") { ANC_U.ice.value = lerp(-0.97, -0.5, ease(clamp(lt / (dur * 0.7)))); ER.visible(true); ER.set(TEX.ancient); ringU.alphaMul.value = 0.85; setSun(dirFrom(1.0, -20)); }
      const el = sh === "ord_ice" ? -32 : near ? 8 : 18;
      w.place(V3(0, 0, 0), dirFrom(1.0 - 0.35 + 0.08 * k, el), near ? lerp(3.4, 3.0, k) : lerp(4.2, 3.6, ease(k)), 560, 0); break; }
    case "ord_ring": case "ord_rain": {
      space(0); ancientOn(0.6 + t * 0.03); setSun(dirFrom(1.0, 12)); w.sunSprite.visible = false;
      if (sh === "ord_ring") { ER.visible(false); const th = 0.2 + lt * 0.08;
        const appr = clamp(lt / (dur * 0.35)); const Rc = lerp(4.6, 2.5, easeOut(appr));
        if (appr < 1) { ast.visible = true; ast.position.copy(inPlane(th).multiplyScalar(Rc)); ast.scale.setScalar(0.1); ast.rotation.set(t, t * 0.7, 0); }
        else { const bk = clamp((lt - dur * 0.35) / (dur * 0.65)); debris({ cen: V3(0, 0, 0), A: AX, B1: E1, B2: E2, Rc: 2.5, th, bodyR: 0.1, b: ease(clamp(bk * 3)), s: ease(bk), r0: 1.35, r1: 1.95, col: [0.7, 0.66, 0.6], size: 0.014, shR: 1, n: 7000, kep: 0.3 }); }
        w.place(V3(0, 0, 0), dirFrom(th - 1.0, 26), lerp(8.5, 9.5, k), 560, 0);
      } else { ER.set(TEX.ancient); ringU.gain.value = 1.9; meteors(t, { hits: true, n: 28 }); w.place(V3(0, 0, 0), dirFrom(0.55, 14), lerp(4.4, 3.8, ease(k)), 560, 0); }
      break; }
    case "moon_ring": {
      space(2.2 + t * 0.02); ER.set(TEX.rock); setSun(dirFrom(0.9, 20)); w.sunSprite.visible = false; moon.material.opacity = 1; moon.material.transparent = false;
      const th = 1.6 + lt * 0.12; const mp = moonAt(6.0, th, 0.2727 * 1.3); ringU.alphaMul.value = lerp(1, 0.35, ease(clamp((lt - 2) / (dur - 2))));
      ringU.time.value = t * 4; label(0, mp, clamp(lt * 2), "THE MOON (NOT TO SCALE)", -60);
      w.place(V3(0, 0, 0), dirFrom(0.6, 24), 13, 560, 0); break; }
    case "theia": case "theia_disk": {
      space(0); ancientOn(0.4 + t * 0.03); ANC_U.lava.value = 1; earth.clouds.visible = false; earth.atmo.visible = false; ER.visible(false); setSun(dirFrom(1.8, 10)); w.sunSprite.visible = false;
      w.ambient.intensity = 0.25;
      if (sh === "theia") { const f = clamp(lt / (dur * 0.82)); const p = inPlane(0.1).multiplyScalar(lerp(9, 1.5, easeIn(f))).addScaledVector(AX, lerp(1.2, 0.35, f));
        theia.visible = f < 1; theia.position.copy(p); theia.scale.setScalar(0.53); theia.rotation.set(t * 0.2, t * 0.3, 0);
        const fl = clamp((lt - dur * 0.82) / 0.25); flash.visible = fl > 0; flash.position.copy(inPlane(0.1).multiplyScalar(1.05).addScaledVector(AX, 0.3)); flash.scale.setScalar(6 * Math.sin(Math.PI * Math.min(1, fl * 0.6 + 0.2)));
        if (fl > 0) { pts.material = PMAT_G; debris({ cen: V3(0, 0, 0), A: AX, B1: E1, B2: E2, Rc: 1.1, th: 0.1, bodyR: 0.4, b: 1, s: clamp(fl * 0.25), r0: 1.4, r1: 3.8, col: [1.0, 0.55, 0.2], size: 0.03, n: 6000 }); }
        w.place(V3(0, 0, 0), dirFrom(-1.2, 20), lerp(11, 10, k), 560, 0);
      } else { pts.material = PMAT_G; const s = lerp(0.25, 1, easeOut(clamp(lt / (dur * 0.7))));
        debris({ cen: V3(0, 0, 0), A: AX, B1: E1, B2: E2, Rc: 1.1, th: 0.1 + lt * 0.15, bodyR: 0.4, b: 1, s, r0: 1.4, r1: 3.8, col: [1.0, 0.5, 0.18], size: 0.03, n: 7000, kep: 0.8, height: 0.03 });
        PMAT_G.uniforms.op.value = lerp(1, 0.35, ease(clamp((lt - dur * 0.55) / (dur * 0.4))));
        const g = ease(clamp((lt - dur * 0.35) / (dur * 0.6))); moonlet.visible = g > 0; moonlet.position.copy(inPlane(0.9 + lt * 0.05).multiplyScalar(4.2)); moonlet.scale.setScalar(0.27 * g);
        moonlet.material.emissiveIntensity = 0.7;
        w.place(V3(0, 0, 0), dirFrom(0.0, lerp(32, 24, ease(k))), lerp(13, 11.5, ease(k)), 560, 0); }
      break; }
    case "phobos": case "phobos_ring": {
      earth.group.visible = false; MAR.g.visible = true; MAR.m.rotation.y = 1 + t * 0.03; setSun(V3(-0.5, 0.3, 0.8)); w.sunSprite.visible = false;
      MAR.g.updateMatrixWorld(true); const q = MAR.g.getWorldQuaternion(new THREE.Quaternion());
      const mA = V3(0, 1, 0).applyQuaternion(q), mB1 = V3(1, 0, 0).applyQuaternion(q), mB2 = V3(0, 0, -1).applyQuaternion(q);
      const tl0 = t - SH[SH.findIndex((x) => x.shot === "phobos")].s; const th = 0.3 + tl0 * 0.35;
      if (sh === "phobos") { phobosOrb.visible = true; const r = lerp(2.76, 2.45, ease(k)); phobos.visible = true; phobos.scale.set(0.02, 0.02, 0.02).multiplyScalar(2.4);
        phobos.position.copy(mB1.clone().multiplyScalar(Math.cos(th) * r).addScaledVector(mB2, Math.sin(th) * r)); phobos.rotation.set(t, t * 0.4, 0);
        label(0, phobos.position, clamp(lt * 2), "PHOBOS", -40);
        w.place(V3(0, 0, 0), V3(0.2, 0.42, 1), lerp(7.6, 7.0, ease(k)), 560, 0); }
      else { const bk = clamp(lt / (dur * 0.8));
        if (bk < 0.15) { phobos.visible = true; phobos.scale.setScalar(0.048); phobos.position.copy(mB1.clone().multiplyScalar(Math.cos(th) * 2.1).addScaledVector(mB2, Math.sin(th) * 2.1)); }
        debris({ cen: V3(0, 0, 0), A: mA, B1: mB1, B2: mB2, Rc: 2.1, th, bodyR: 0.05, b: ease(clamp(bk * 4)), s: ease(bk), r0: 1.4, r1: 2.2, col: [0.75, 0.66, 0.6], size: 0.012, shR: 1, n: 8000, kep: 0.3 });
        PMAT_D.uniforms.op.value = clamp(lt / 0.4);
        w.place(V3(0, 0, 0), V3(0.25, 0.5, 1), lerp(7.0, 6.2, ease(k)), 560, 0); }
      break; }
    case "jup_rings": { earth.group.visible = false; JUP.g.visible = true; JUP.m.rotation.y = t * 0.05; setSun(V3(0.85, 0.2, -0.5)); w.sunSprite.visible = false; JR.U.gain.value = 4.5;
      w.ambient.intensity = 0.3; w.place(V3(0, 0, 0), V3(-0.25, 0.08, 1), lerp(6.2, 5.6, ease(k)), 560, 0); break; }
    case "uranus_rings": {
      earth.group.visible = false; URA.g.visible = true; URA.m.rotation.y = t * 0.05; setSun(V3(-0.3, 0.35, 0.9)); w.sunSprite.visible = false; UR.U.gain.value = 2.6;
      URA.g.position.set(lerp(-1.6, 1.4, k), lerp(-0.4, 0.3, k), 0); URA.g.rotation.set(0.2, 0.9, URA.g.userData.tilt);
      w.place(V3(0, 0, 0), V3(0, 0, 1), 7.5, 540, 0);
      const sp = V3(-0.3, 0.6, -2.5); starS.visible = true; starS.position.copy(sp);
      // star dims whenever the line of sight crosses a ring (or the planet)
      URA.g.updateMatrixWorld(true); const inv = URA.g.matrixWorld.clone().invert(); const o = w.cam.position.clone().applyMatrix4(inv), d = sp.clone().applyMatrix4(inv).sub(o);
      let tr = 1; if (Math.abs(d.y) > 1e-5) { const tt = -o.y / d.y; if (tt > 0 && tt < 1) tr *= 1 - 0.95 * clamp(TEX.uranus.alpha(Math.hypot(o.x + d.x * tt, o.z + d.z * tt)) * 1.4); }
      const ray = new THREE.Ray(o, d.clone().normalize()); if (ray.distanceToPoint(V3(0, 0, 0)) < 1) tr = 0;
      starS.scale.setScalar(0.35 * (0.15 + 0.85 * tr)); starS.material.opacity = 0.2 + 0.8 * tr;
      LAT.style.opacity = 1; LAT.innerHTML = `STARLIGHT <b>${Math.round(tr * 100)}%</b>`; break; }
    case "quaoar": {
      earth.group.visible = false; QUA.g.visible = true; QUA.m.rotation.y = t * 0.1; setSun(V3(-0.4, 0.3, 0.85)); w.sunSprite.visible = false; QR.U.gain.value = 3.2; qRoche.visible = true;
      w.ambient.intensity = 0.2; w.place(V3(0, 0, 0), V3(0.1, 0.5, 1), lerp(26, 22, ease(k)), 560, 0);
      QUA.g.updateMatrixWorld(true); label(0, V3(3.2, 0, 0).applyMatrix4(QUA.g.matrixWorld), clamp(lt * 2 - 0.5), "ROCHE LIMIT", -30);
      label(1, V3(-7.4, 0, 0).applyMatrix4(QUA.g.matrixWorld), clamp(lt * 2 - 1.5), "THE RING", -30); label(2, V3(0, -1.2, 0).applyMatrix4(QUA.g.matrixWorld), clamp(lt * 2), "QUAOAR", 20); break; }
    // ------------------------------------------------ OUTRO
    case "out_hero": hero(t, 0.6 - 0.3 * k, { dist: lerp(8.8, 10.4, k) }); ER.set(TEX.rock); break;
    case "out_next": {
      earth.group.visible = false; w.sunSprite.visible = false; w.sunLight.intensity = 0; sunPL.visible = true; sunPL.position.set(-9, 0, 0); w.ambient.intensity = 0.08;
      sun.mesh.visible = true; sun.mesh.scale.setScalar(4.2); sun.mesh.position.set(-9, 0, 0); sun.uniforms.time.value = t;
      [[MER, 0.383, -2.6], [VEN, 0.949, 0.0], [MAR, 0.532, 2.7]].forEach(([P, r, x], j) => { P.g.visible = true; P.g.position.set(x, 0, 0); P.g.scale.setScalar(r); P.m.rotation.y = j + t * 0.05; });
      setSun(V3(-1, 0, 0.1)); w.place(V3(-1.2, 0, 0), V3(-0.1, 0.12, 1), lerp(11, 9.8, ease(k)), 560, 0);
      [["MERCURY", -2.6, 0.383], ["VENUS", 0, 0.949], ["MARS", 2.7, 0.532]].forEach(([n, x, r], j) => label(j, V3(x, -r - 0.25, 0), on(M[j] ?? S.s + 0.6 + j * 0.5), n, 20));
      label(3, V3(-6.2, -1.2, 0), on(M[3] ?? S.s + 2.2), "THE SUN", 0); break; }
    default: hero(t, 0.3);
  }
  ER.update(); SR.update(); JR.update(); UR.update(); QR.update();
  w.draw();
}
await run(w, render);
