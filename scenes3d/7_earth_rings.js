// What if Earth had rings like Saturn?  Saturn's real ring structure scaled to Earth radii, in Earth's equatorial plane.
import { THREE, createWorld, makeEarth, run, shot, clamp, ease, easeOut, easeIn, lerp, V3, W, H, mulberry32 } from "./lib/space.js";

const C = window.__CUTS;
const TURN = 2 * Math.PI / C[C.length - 1];          // one full planet rotation over the video (seamless loop)
const $ = (id) => document.getElementById(id);
const rad = THREE.MathUtils.degToRad;
const LOG = { pv: "#include <common>\n#include <logdepthbuf_pars_vertex>\n", v: "#include <logdepthbuf_vertex>\n",
  pf: "#include <common>\n#include <logdepthbuf_pars_fragment>\n", f: "#include <logdepthbuf_fragment>\n",
  out: "#include <tonemapping_fragment>\n#include <colorspace_fragment>\n" };

const w = await createWorld({ textures: ["earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg"] });
const earth = makeEarth(w);
const tilt = earth.earth.parent;                 // Earth's tilted frame: equator = local XZ plane
tilt.updateMatrixWorld(true);
const AX = V3(0, 1, 0).applyQuaternion(tilt.quaternion).normalize();   // spin axis = ring-plane normal (world)
const E1 = V3(0, 0, 1), E2 = new THREE.Vector3().crossVectors(AX, E1).normalize();
const inPlane = (th) => E1.clone().multiplyScalar(Math.cos(th)).add(E2.clone().multiplyScalar(Math.sin(th)));
const dirFrom = (th, elDeg) => inPlane(th).multiplyScalar(Math.cos(rad(elDeg))).add(AX.clone().multiplyScalar(Math.sin(rad(elDeg)))).normalize();

// ---------------------------------------------------------------- ring radial profiles (r in Earth radii, 1.20 .. 2.35)
const R0 = 1.2, R1 = 2.35, N = 2048;
function noise(seed, blur) {
  const r = mulberry32(seed); let a = Array.from({ length: N }, () => r());
  for (let p = 0; p < 3; p++) { const b = a.slice(); for (let i = 0; i < N; i++) { let s = 0, c = 0;
    for (let j = -blur; j <= blur; j++) { const k = i + j; if (k >= 0 && k < N) { s += b[k]; c++; } } a[i] = s / c; } }
  const mn = Math.min(...a), mx = Math.max(...a); return a.map((x) => (x - mn) / (mx - mn));
}
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function ringTex(kind) {
  const f1 = noise(kind === "saturn" ? 7 : 19, 2), f2 = noise(kind === "saturn" ? 13 : 23, 14), d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const r = R0 + (R1 - R0) * i / (N - 1), fine = 0.55 * f1[i] + 0.45 * f2[i];
    let a = 0, c = [0, 0, 0];
    if (kind === "saturn") {                       // C ring, B ring, Cassini Division, A ring (Encke + Keeler gaps), F ring
      if (r >= 1.239 && r < 1.527) { a = 0.10 + 0.12 * fine; c = [0.55, 0.50, 0.44]; }
      else if (r >= 1.527 && r < 1.951) { a = (0.55 + 0.4 * sstep(1.53, 1.72, r)) * (0.82 + 0.18 * fine); c = [0.93, 0.85, 0.71]; }
      else if (r >= 1.951 && r < 2.025) { a = 0.05 + 0.04 * fine; c = [0.6, 0.55, 0.5]; }
      else if (r >= 2.025 && r < 2.27) { a = (0.48 + 0.18 * fine) * (Math.abs(r - 2.214) < 0.0045 ? 0.08 : 1) * (Math.abs(r - 2.262) < 0.0025 ? 0.15 : 1);
        c = [0.86, 0.80, 0.69]; }
      else if (Math.abs(r - 2.326) < 0.0035) { a = 0.35; c = [0.9, 0.85, 0.78]; }
    } else {                                       // hypothetical Ordovician debris ring: dark, rocky, one broad band
      const bell = sstep(1.28, 1.42, r) * (1 - sstep(1.75, 1.95, r));
      a = bell * (0.42 + 0.3 * fine); c = [0.50, 0.46, 0.42];
    }
    const k = 0.85 + 0.3 * fine;
    d[i * 4] = Math.min(255, c[0] * k * 255); d[i * 4 + 1] = Math.min(255, c[1] * k * 255); d[i * 4 + 2] = Math.min(255, c[2] * k * 255);
    d[i * 4 + 3] = clamp(a) * 255;
  }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const TEX = { saturn: ringTex("saturn"), ancient: ringTex("ancient") };

// ---------------------------------------------------------------- the rings
const ringU = { tex: { value: TEX.saturn }, sunDir: { value: w.SUN }, axis: { value: AX }, gain: { value: 1.6 }, alphaMul: { value: 1 },
  ground: { value: 0 }, obsUp: { value: V3(0, 1, 0) }, time: { value: 0 } };
const ring = new THREE.Mesh(new THREE.RingGeometry(R0, R1, 720, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: ringU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: LOG.pv + `varying vec3 vW; varying float vR; varying vec2 vXZ;
    void main(){ vR = length(position.xz); vXZ = position.xz; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform sampler2D tex; uniform vec3 sunDir, axis, obsUp; uniform float gain, alphaMul, ground, time;
    varying vec3 vW; varying float vR; varying vec2 vXZ;
    float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
                 mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
    void main(){\n` + LOG.f + `
      vec4 c = texture2D(tex, vec2((vR - ${R0.toFixed(2)}) / ${(R1 - R0).toFixed(2)}, 0.5));
      vec3 vd = normalize(cameraPosition - vW);
      float sv = dot(axis, sunDir), cv = dot(axis, vd);
      float litFace = step(0.0, sv * cv);                       // seeing the sunlit face?
      float L = mix(0.55 * (1.0 - 0.7 * c.a), 1.0, litFace) * (0.35 + 0.65 * sqrt(abs(sv)));
      float phase = 1.0 + 1.6 * pow(max(dot(-vd, sunDir), 0.0), 6.0);   // forward scattering when backlit
      float along = dot(vW, sunDir); float perp = length(vW - along * sunDir);
      float sh = along < 0.0 ? smoothstep(0.985, 1.02, perp) : 1.0;     // Earth's shadow across the rings
      // ring particles orbit: inner ring faster than outer (Kepler, w ~ r^-1.5) -> clumps and wakes visibly sweep around
      float th = atan(vXZ.y, vXZ.x) + time * 0.55 * pow(vR / 1.2, -1.5);
      float cl = 0.6 * vn3(vec3(cos(th) * 9.0, sin(th) * 9.0, vR * 55.0)) + 0.4 * vn3(vec3(cos(th) * 26.0, sin(th) * 26.0, vR * 140.0));
      vec3 col = c.rgb * L * phase * gain * (0.02 + 0.98 * sh) * (0.72 + 0.56 * cl);
      float a = c.a * alphaMul;
      if (ground > 0.5) {                                        // seen from the ground: reddened + faded near the horizon
        float el = dot(-vd, obsUp);
        col *= mix(vec3(1.0, 0.5, 0.3), vec3(1.0), smoothstep(0.0, 0.3, el));
        a *= smoothstep(-0.005, 0.05, el);
      }
      gl_FragColor = vec4(col, a);\n` + LOG.out + `}`,
}));
tilt.add(ring);

// ring shadow on the planet (sits just above the clouds)
const shadowU = { tex: ringU.tex, sunDir: { value: w.SUN }, axis: { value: AX }, alphaMul: ringU.alphaMul };
const ringShadow = new THREE.Mesh(new THREE.SphereGeometry(1.0105, 160, 80), new THREE.ShaderMaterial({
  uniforms: shadowU, transparent: true, depthWrite: false,
  vertexShader: LOG.pv + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOG.v + `}`,
  fragmentShader: LOG.pf + `uniform sampler2D tex; uniform vec3 sunDir, axis; uniform float alphaMul; varying vec3 vW;
    void main(){\n` + LOG.f + `
      vec3 p = vW; float a = 0.0;
      float den = dot(sunDir, axis);
      if (abs(den) > 1e-3) { float t = -dot(p, axis) / den;
        if (t > 0.0) { float r = length(p + t * sunDir); a = texture2D(tex, vec2((r - ${R0.toFixed(2)}) / ${(R1 - R0).toFixed(2)}, 0.5)).a; } }
      a *= smoothstep(-0.05, 0.15, dot(normalize(p), sunDir)) * 0.88 * alphaMul;
      gl_FragColor = vec4(0.0, 0.0, 0.01, a); }`,
}));
w.scene.add(ringShadow);

// ---------------------------------------------------------------- twilight sky for the ground views
const skyU = { up: { value: V3(0, 1, 0) }, sunDir: { value: w.SUN } };
const skyScene = new THREE.Scene();
skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 96, 48), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 up, sunDir; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float e = dot(d, up); float el = max(e, 0.0);
      vec3 sh = normalize(sunDir - up * dot(sunDir, up) + 1e-5); vec3 dh = normalize(d - up * e + 1e-5); float az = dot(dh, sh);
      vec3 col = mix(vec3(0.07, 0.11, 0.26), vec3(0.008, 0.016, 0.055), pow(el, 0.42));
      col += vec3(1.0, 0.38, 0.10) * exp(-el * 7.0) * pow(0.5 + 0.5 * az, 3.0) * 0.95;
      col += vec3(0.95, 0.62, 0.32) * exp(-el * 20.0) * pow(0.5 + 0.5 * az, 1.5) * 0.35;
      col += vec3(0.22, 0.10, 0.20) * exp(-el * 9.0) * pow(0.5 - 0.5 * az, 2.0) * 0.45;
      vec3 q = floor(d * 700.0); float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      col += vec3(0.85, 0.9, 1.0) * step(0.99935, h) * smoothstep(0.12, 0.55, e) * (0.4 + 0.6 * fract(h * 917.0));
      gl_FragColor = vec4(col, 1.0);\n` + LOG.out + `}`,
})));

// ---------------------------------------------------------------- helpers
const BASE_SUN = w.SUN.clone();
function setSun(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function setFov(f) { w.cam.fov = f; w.cam.updateProjectionMatrix(); w.bgCam.fov = f; w.bgCam.updateProjectionMatrix(); }
const marker = $("marker"), mlabel = $("marker-label"), ground = $("ground");
function mark(p, label, on) {
  const [x, y] = w.proj(p); marker.style.opacity = on; mlabel.style.opacity = on; mlabel.textContent = label;
  marker.style.transform = `translate(${x}px, ${y}px)`; mlabel.style.transform = `translate(${x}px, ${y}px) translate(-50%, -105px)`;
}
// stand on the surface at lat/lon, look along compass yaw (deg from north) and pitch above the horizon
function groundView(lat, lon, yaw, pitch, fov) {
  const u = earth.dirOf(lat, lon);
  const n = AX.clone().sub(u.clone().multiplyScalar(AX.dot(u))).normalize(), e = new THREE.Vector3().crossVectors(AX, u).normalize();
  const hf = n.clone().multiplyScalar(Math.cos(rad(yaw))).add(e.clone().multiplyScalar(Math.sin(rad(yaw))));
  const f = hf.clone().multiplyScalar(Math.cos(rad(pitch))).add(u.clone().multiplyScalar(Math.sin(rad(pitch))));
  setFov(fov);
  w.cam.position.copy(u).multiplyScalar(1.00003); w.cam.up.copy(u); w.cam.lookAt(w.cam.position.clone().add(f));
  w.cam.near = 1e-5; w.cam.far = 60; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
  const hy = H / 2 + Math.tan(rad(pitch)) * (H / 2) / Math.tan(rad(fov / 2));   // horizon line on screen
  return { u, n, e, hy };
}
const sunBelow = (g, azDeg, altDeg) => {            // sun direction at compass azimuth / altitude for that observer
  const h = g.n.clone().multiplyScalar(Math.cos(rad(azDeg))).add(g.e.clone().multiplyScalar(Math.sin(rad(azDeg))));
  return h.multiplyScalar(Math.cos(rad(altDeg))).add(g.u.clone().multiplyScalar(Math.sin(rad(altDeg))));
};
const HERO = (f) => ({ cam: dirFrom(lerp(0.15, 0.38, f), lerp(16, 19, f)), dist: lerp(11.2, 9.0, f), sun: dirFrom(1.25, 23.4) });

function showGlobe(on) { earth.earth.visible = earth.clouds.visible = earth.atmo.visible = on; }
function space(spin) {
  w.setBg(null); setFov(40); ringU.ground.value = 0; ground.style.opacity = 0;
  earth.group.visible = ringShadow.visible = true; showGlobe(true); earth.spin(spin);
}

function render(t) {
  ring.visible = true; ringU.time.value = t; ringU.tex.value = TEX.saturn; ringU.alphaMul.value = 1; ringU.gain.value = 1.6;
  earth.uniforms.lights.value = 1; earth.uniforms.time.value = t; earth.uniforms.dayAmb.value = 0.05;
  w.sunSprite.visible = true; w.sunSprite.scale.setScalar(120); w.sunLight.intensity = 3.2;
  mark(V3(0, 0, 0), "", 0); $("eqnote").style.opacity = 0;
  const [sc, lt, dur, k] = shot(C, t);

  if (sc === 0 || sc === 9) {                         // hero: Earth with Saturn's rings  (shot 9 lands exactly on shot 0's first frame -> loop)
    space(2.2 + t * TURN);
    const f = sc === 0 ? easeOut(k) * 0.55 : 0.55 * (1 - ease(k));
    const P = HERO(f); setSun(P.sun);
    w.place(V3(0, 0, 0), P.cam, P.dist, 840, -0.05);
  } else if (sc === 1) {                              // New York at dusk, looking south
    w.setBg(skyScene); showGlobe(false); ringShadow.visible = false; w.sunSprite.visible = false; earth.spin(2.2);
    const g = groundView(40.7, -74.0, lerp(165, 195, ease(k)), 12, 80); ringU.gain.value = 2.6;
    setSun(sunBelow(g, 255, -7)); skyU.up.value.copy(g.u); ringU.ground.value = 1; ringU.obsUp.value.copy(g.u);
    ground.style.opacity = 1; ground.style.transform = `translateY(${g.hy - 240}px)`; $("sk-ny").style.opacity = 1; $("sk-eq").style.opacity = 0;
  } else if (sc === 2) {                              // near the equator (Quito): rings edge-on -> a thin line
    w.setBg(skyScene); showGlobe(false); ringShadow.visible = false; w.sunSprite.visible = false; earth.spin(2.2);
    const g = groundView(-0.22, -78.5, 270, lerp(22, 30, ease(k)), 92); ringU.gain.value = 2.6;
    setSun(sunBelow(g, 262, -6)); skyU.up.value.copy(g.u); ringU.ground.value = 1; ringU.obsUp.value.copy(g.u);
    ground.style.opacity = 1; ground.style.transform = `translateY(${g.hy - 240}px)`; $("sk-ny").style.opacity = 0; $("sk-eq").style.opacity = 1;
    $("eqnote").style.opacity = clamp((lt - 1.4) * 4);
  } else if (sc === 3 || sc === 4) {                  // northern winter: the rings' shadow falls on the northern hemisphere
    space(1.35 + t * TURN);
    const th = 0.55; setSun(dirFrom(th, -23.4));
    if (sc === 3) w.place(V3(0, 0, 0), dirFrom(th - 0.25, lerp(24, 30, ease(k))), lerp(7.6, 6.6, easeOut(k)), 900, -0.05);
    else {
      w.place(V3(0, 0.25, 0), dirFrom(th - 0.12, lerp(38, 34, k)), lerp(3.9, 3.5, easeOut(k)), 860, -0.05);
      // a point inside the shadow band: from the B ring straight back along the sunlight to the surface
      const q = inPlane(th).multiplyScalar(1.75), s = w.SUN, qs = q.dot(s), perp2 = q.lengthSq() - qs * qs;
      const p = q.clone().sub(s.clone().multiplyScalar(qs - Math.sqrt(Math.max(0, 1 - perp2))));
      void p;
    }
  } else if (sc === 5) {                              // night side: the rings still glow
    space(3.4 + t * TURN);
    const th = 2.4; setSun(dirFrom(th, 23.4)); w.sunSprite.visible = false;
    w.place(V3(0, 0, 0), dirFrom(th + Math.PI - 0.55, lerp(20, 24, ease(k))), lerp(9.6, 8.6, easeOut(k)), 880, 0.05);
  } else if (sc === 6) {                              // "here's the crazy part": push in, the city lights go out, the rings fade
    space(3.4 + t * TURN);
    const th = 2.4; setSun(dirFrom(th, 23.4)); w.sunSprite.visible = false;
    w.place(V3(0, 0, 0), dirFrom(th + Math.PI - 0.55, 24), lerp(8.6, 4.4, easeIn(k)), 880, 0.05);
    earth.uniforms.lights.value = 1 - ease(clamp((lt - 0.2) / 1.0));
    ringU.alphaMul.value = 1 - ease(clamp((lt - 0.5) / 0.9));
  } else {                                            // 466 million years ago: a dark debris ring, Earth backlit (artist's impression)
    space((sc === 7 ? 0.6 : 4.1) + t * TURN);
    earth.uniforms.lights.value = 0; earth.uniforms.dayAmb.value = 0.006; ringU.tex.value = TEX.ancient; ringU.gain.value = 1.9;
    ringU.alphaMul.value = sc === 7 ? ease(clamp(lt / 0.8)) : 1;
    const th = 0.9; setSun(dirFrom(th, 10)); w.sunSprite.scale.setScalar(70);
    if (sc === 7) w.place(V3(0, 0, 0), dirFrom(th + Math.PI - 0.42, lerp(14, 11, ease(k))), lerp(8.2, 7.2, easeOut(k)), 880, 0.1);
    else w.place(V3(0, 0.1, 0), dirFrom(th + Math.PI - 0.62, lerp(22, 18, ease(k))), lerp(4.6, 4.2, easeOut(k)), 820, -0.12);
    $("cnt").textContent = Math.round(466e6 * easeOut(clamp((t - 24.45) / 2.3))).toLocaleString("en-US");
  }
  w.draw();
}
await run(w, render);
