// LONG #3 (Part 2): falling into Mercury, Venus, Mars and the Sun.   1920x1080, seek-driven (HyperFrames).
// Units: planet radius = 1 in planet shots; metres in ground and spacecraft shots; schematic units in orbit diagrams (not to scale).
import { THREE, createWorld, makeEarth, makePlanet, makeSun, makeRock, makeTrail, run, clamp, ease, easeOut, easeIn, lerp, loglerp, V3, W, H, mulberry32 } from "./lib/space.js";
import { makeGround, enableShadows, makeEnv } from "./lib/surface.js";
import { makeAstronaut, standPose, walkPose, jumpPose, collapsePose } from "./lib/astro.js";
import { makeCrewLander, makeVenera, makeDust } from "./lib/landers.js";
import { makeSun2, makeGiant } from "./lib/sun.js";

const SH = window.__SHOTS;
const $ = (id) => document.getElementById(id);
const rad = THREE.MathUtils.degToRad;
const w = await createWorld({ textures: ["earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "moon.jpg", "jupiter.jpg", "mars.jpg", "mercury.jpg", "venus.jpg", "sun.jpg"], exposure: 1.05 });
const SUN0 = w.SUN.clone();
w.T.moon.wrapS = w.T.moon.wrapT = THREE.RepeatWrapping;

// ================================================================ bodies
const atmoOf = (m) => m.children[0];
const MER = makePlanet(w, "mercury"); atmoOf(MER).visible = false; MER.material.bumpMap = w.T.mercury; MER.material.bumpScale = 2.5;
const VEN = makePlanet(w, "venus"); atmoOf(VEN).material.uniforms.col.value.set(1.0, 0.78, 0.42); atmoOf(VEN).scale.setScalar(1.035);
const MAR = makePlanet(w, "mars"); atmoOf(MAR).material.uniforms.col.value.set(1.0, 0.55, 0.38); MAR.material.bumpMap = w.T.mars; MAR.material.bumpScale = 1.5;
const JUP = makePlanet(w, "jupiter"); atmoOf(JUP).material.uniforms.col.value.set(1.0, 0.85, 0.7);
const earth = makeEarth(w);
const sun = makeSun2(w);
const setSpots = (on) => { sun.uniforms.spots.value = Math.min(1, on); sun.uniforms.spotScale.value = Math.max(1, on); };
const glowSprite = (color, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); w.scene.add(s); return s; };
const plasma = glowSprite(0xff8a3a); const flash3 = glowSprite(0xffffff);
// haze shell (ocean-Venus illustration, dust storm on Mars)
const haze = new THREE.Mesh(new THREE.SphereGeometry(1.02, 96, 48), new THREE.MeshStandardMaterial({ color: 0xf0d08a, transparent: true, opacity: 0, roughness: 1, depthWrite: false }));
w.scene.add(haze);
// red giant
const GIANT = makeGiant(w); const giant = GIANT.mesh;
const giantGlow = glowSprite(0xff5a2a, 0.8);

// ================================================================ "you": jointed astronaut (metres), posed with IK so the boots stand on the ground
const ASTRO = makeAstronaut(w); const youG = ASTRO.root;
// ================================================================ ground worlds (metres): terrain + rocks + sky
function h2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y); let xf = x - xi, yf = y - yi; xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), xf), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), xf), yf); }
const fbm = (x, y, o = 6) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; a *= 0.5; } return s; };
const GROUND = { mer: makeGround(w, "mer", { rockSeed: 7 }), ven: makeGround(w, "ven", { rockSeed: 3 }), mar: makeGround(w, "mar", { rockSeed: 5 }) };
const shadowBox = enableShadows(w, 4096);
const ENV = {
  mer: makeEnv(w, [0.0, 0.0, 0.0], [0.35, 0.33, 0.31], V3(0.3, 0.7, -0.6)), mertw: makeEnv(w, [0.12, 0.08, 0.05], [0.05, 0.045, 0.04], V3(0, 0.05, -1), [2, 1.4, 0.8]),
  ven: makeEnv(w, [0.75, 0.42, 0.14], [0.25, 0.16, 0.1], V3(0.3, 0.6, -0.6), [1.2, 0.7, 0.3]), mar: makeEnv(w, [0.78, 0.58, 0.42], [0.45, 0.3, 0.2], V3(0.4, 0.5, -0.6)),
  space: makeEnv(w, [0.02, 0.02, 0.03], [0.02, 0.02, 0.03], V3(0.4, 0.5, 0.8)) };
const LANDER = makeCrewLander(w, { scheme: "gold" }), LANDER_M = makeCrewLander(w, { scheme: "white" }); const venera = makeVenera(w);
const DUST = makeDust(w, 2600, 0xb0a89c);
const envTargets = [youG, LANDER, LANDER_M, venera];
function setEnv(e) { for (const o of envTargets) o.traverse((m) => { if (m.isMesh && m.material.envMap !== undefined && (m.material.metalness > 0.2 || m.material.envMapIntensity)) m.material.envMap = e; }); }
// place a lander so all four footpads rest on the ground (pads sink a little into the regolith)
function seatLander(L, kind, x, z, yaw = 0, lift = 0) { const G = GROUND[kind]; L.rotation.set(0, yaw, 0); let y = -1e9;
  for (const p of L.userData.pads) { const q = p.clone().applyAxisAngle(V3(0, 1, 0), yaw); y = Math.max(y, G.h(x + q.x, z + q.z)); }
  L.position.set(x, y - 0.12 + lift, z); show(L); return L.position.y; }
// sky dome (background scene, rotation-only camera)
const skyScene = new THREE.Scene();
const skyU = { zen: { value: new THREE.Color(0, 0, 0) }, hor: { value: new THREE.Color(0, 0, 0) }, sunC: { value: new THREE.Color(1, 1, 1) }, sunD: { value: V3(0, 1, 0) }, sunS: { value: 0.02 }, glowS: { value: 0.2 }, stars: { value: 0 } };
skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: skyU, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 zen, hor, sunC, sunD; uniform float sunS, glowS, stars; varying vec3 vD;
    float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
    void main(){ vec3 d = normalize(vD); float up = clamp(d.y, 0.0, 1.0);
      vec3 c = mix(hor, zen, pow(up, 0.45));
      float a = max(dot(d, normalize(sunD)), 0.0);
      c += sunC * (smoothstep(1.0 - sunS, 1.0 - sunS * 0.6, a) * 3.0 + pow(a, 1.0 / max(glowS, 0.001) * 6.0) * 0.9 + pow(a, 4.0) * glowS);
      vec3 q = floor(d * 400.0); float st = step(0.9975, h(q)) * stars * smoothstep(0.0, 0.2, d.y); c += vec3(st);
      if (d.y < -0.02) c = hor * 0.3;
      gl_FragColor = vec4(c, 1.0); }` })));
const SKY = {
  mer:   { zen: [0, 0, 0], hor: [0.01, 0.01, 0.012], sunC: [1, 0.97, 0.9], sunS: 0.0035, glowS: 0.05, stars: 1, fog: null },
  mertw: { zen: [0, 0, 0], hor: [0.05, 0.035, 0.02], sunC: [1, 0.85, 0.6], sunS: 0.0035, glowS: 0.25, stars: 1, fog: null },
  ven:   { zen: [0.35, 0.18, 0.06], hor: [0.75, 0.42, 0.14], sunC: [1, 0.6, 0.25], sunS: 0.0, glowS: 0.6, stars: 0, fog: [0xa05a22, 60, 1600] },
  mar:   { zen: [0.42, 0.28, 0.2], hor: [0.78, 0.55, 0.38], sunC: [1, 0.95, 0.85], sunS: 0.0012, glowS: 0.2, stars: 0, fog: [0xb88a68, 400, 7000] },
  marset:{ zen: [0.05, 0.04, 0.05], hor: [0.22, 0.15, 0.13], sunC: [0.35, 0.55, 0.9], sunS: 0.001, glowS: 0.3, stars: 0.4, fog: [0x2a2224, 300, 6000] },
  storm: { zen: [0.45, 0.25, 0.12], hor: [0.6, 0.35, 0.18], sunC: [0.8, 0.5, 0.25], sunS: 0.0, glowS: 0.5, stars: 0, fog: [0x8a4e28, 20, 500] },
};
function seatVenera(kind, x, z, yaw = 0) { const G = GROUND[kind]; let y = -1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; y = Math.max(y, G.h(x + Math.cos(a) * 1.1, z + Math.sin(a) * 1.1)); }
  venera.position.set(x, y - 0.06, z); venera.rotation.set(0, yaw, 0); show(venera); }
const RIM = new THREE.DirectionalLight(0xffc890, 0); w.scene.add(RIM);
const PUFF = makeDust(w, 900, 0x9a6a48);
// clear rocks where things stand or walk
GROUND.mer.clear(-6, -24, 6.5); for (let z = -9; z <= 5; z += 1) GROUND.mer.clear(0, z, 0.9); GROUND.mer.clear(-2.2, -14, 1.0);
GROUND.mar.clear(7.5, -17, 6.5); for (let z = -11; z <= -5; z += 1) GROUND.mar.clear(1.5, z, 0.9); GROUND.mar.clear(0, -5.5, 1.0); GROUND.mar.clear(0, -6, 1.2); GROUND.mar.clear(1.2, -6, 1.0);
GROUND.ven.clear(0, 0, 1.6); GROUND.ven.clear(2.6, -7.5, 1.6);
function groundView(kind, sky, camPos, look, sunAz, sunAlt, fov = 50) {
  { const gy = GROUND[kind].h(camPos.x, camPos.z); camPos = camPos.clone(); look = look.clone(); camPos.y += gy; look.y += gy; }
  const G = GROUND[kind].group; G.visible = true; const sp = SKY[sky]; setEnv(ENV[sky === "mertw" ? "mertw" : kind]);
  skyU.zen.value.setRGB(...sp.zen); skyU.hor.value.setRGB(...sp.hor); skyU.sunC.value.setRGB(...sp.sunC); skyU.sunS.value = sp.sunS; skyU.glowS.value = sp.glowS; skyU.stars.value = sp.stars;
  const sd = V3(Math.cos(rad(sunAlt)) * Math.sin(rad(sunAz)), Math.sin(rad(sunAlt)), -Math.cos(rad(sunAlt)) * Math.cos(rad(sunAz))); skyU.sunD.value.copy(sd);
  setSunDir(sd.y > 0.02 ? sd : V3(sd.x, 0.02, sd.z)); w.sunSprite.visible = false; w.setBg(skyScene);
  w.sunLight.intensity = kind === "mer" ? (sd.y > 0 ? 3.4 : 0.05) : kind === "ven" ? 1.2 : 2.6;
  w.ambient.color.set(kind === "ven" ? 0xff9a50 : kind === "mar" ? 0xd08a60 : 0x334455); w.ambient.intensity = kind === "ven" ? 1.6 : kind === "mar" ? 0.9 : 0.06;
  w.scene.fog = sp.fog ? new THREE.Fog(sp.fog[0], sp.fog[1], sp.fog[2]) : null;
  w.cam.position.copy(camPos); w.cam.up.set(0, 1, 0); w.cam.lookAt(look); w.cam.fov = fov; w.cam.near = 0.05; w.cam.far = 20000; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
  w.bgCam.fov = fov; w.bgCam.updateProjectionMatrix();
}

// ================================================================ Venus cloud decks (camera falls through stacked translucent layers)
const cloudTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"); const im = g.createImageData(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const f = fbm(x / 64, y / 64, 6); const a = clamp((f - 0.42) * 3.2); const i = (y * 512 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; })();
const decks = []; for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshBasicMaterial({ map: cloudTex.clone(), transparent: true, depthWrite: false, opacity: 0.6, color: 0xffe7b0, side: THREE.DoubleSide, fog: false }));
  m.material.map.needsUpdate = true; m.material.map.offset.set(i * 0.37, i * 0.61); m.rotation.x = -Math.PI / 2; w.scene.add(m); decks.push(m); }
function cloudDive(t, z, tint, op, spd = 0, drift = 0) {
  // z: depth into the cloud system (m); decks every 60 m, wrapping around the camera
  w.setBg(skyScene); w.sunSprite.visible = false;
  skyU.zen.value.setRGB(...tint.map((c) => c * 0.6)); skyU.hor.value.setRGB(...tint); skyU.sunS.value = 0; skyU.glowS.value = 0.3; skyU.stars.value = 0; skyU.sunD.value.set(0.3, 0.8, -0.5);
  decks.forEach((m, i) => { m.visible = true; let y = ((i * 60 - z) % (22 * 60) + 22 * 60) % (22 * 60) - 660; m.position.set(drift * (i % 3 - 1) * 10, y, 0);
    m.material.color.setRGB(...tint); m.material.opacity = op * (0.45 + 0.4 * h2(i, 3)); m.material.map.offset.x = i * 0.37 + t * spd * (0.5 + h2(i, 1)); });
  w.cam.position.set(0, 0, 0); w.cam.up.set(0, 0, -1); w.cam.lookAt(V3(0.15 * Math.sin(t * 0.4), -1, -0.35)); w.cam.fov = 70; w.cam.near = 0.5; w.cam.far = 5000; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
  w.bgCam.fov = 70; w.bgCam.updateProjectionMatrix();
}

// ================================================================ speed streaks
const NS = 600, sRnd = mulberry32(42), sBase = []; for (let i = 0; i < NS; i++) sBase.push([sRnd() * 2 - 1, sRnd() * 2 - 1, sRnd(), sRnd()]);
const sGeo = new THREE.BufferGeometry(); const sPos = new Float32Array(NS * 6); sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
const streaks = new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
streaks.frustumCulled = false; w.scene.add(streaks);
function setStreaks(dir, size, len, phase, op, color = 0xffffff) {   // around the camera, flowing toward -dir
  streaks.visible = op > 0; streaks.material.opacity = op; streaks.material.color.set(color); const c = w.cam.position, d = dir.clone().normalize();
  const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0)).normalize(); const v = new THREE.Vector3().crossVectors(u, d);
  for (let i = 0; i < NS; i++) { const [a, b, cc, ph] = sBase[i]; const s = ((cc + phase * (0.6 + ph)) % 1) * 2 * size - size;
    const r = 0.25 + 0.75 * Math.hypot(a, b); const p = c.clone().addScaledVector(u, a / Math.hypot(a, b) * r * size * 0.6).addScaledVector(v, b / Math.hypot(a, b) * r * size * 0.6).addScaledVector(d, -s);
    const q = p.clone().addScaledVector(d, len * (0.4 + ph)); sPos.set([p.x, p.y, p.z, q.x, q.y, q.z], i * 6); }
  sGeo.attributes.position.needsUpdate = true;
}

// ================================================================ cross-section disc (Sun interior / Mercury core) + random-walk photon
const xsU = { mode: { value: 0 }, t: { value: 0 } };
const xs = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.ShaderMaterial({ uniforms: xsU, transparent: true,
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float mode, t; varying vec2 vP;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
    void main(){ float r = length(vP); vec3 c;
      if (mode < 0.5) {   // Sun: core / radiative / convective
        float cv = 0.6 * n(vec2(atan(vP.y, vP.x) * 9.0, r * 18.0 - t * 0.6)) + 0.4 * n(vec2(atan(vP.y, vP.x) * 23.0, r * 40.0 + t * 0.4));
        c = mix(vec3(1.0, 0.98, 0.85) * 2.2, vec3(1.0, 0.75, 0.25) * 1.3, smoothstep(0.18, 0.28, r));
        c = mix(c, vec3(1.0, 0.45, 0.08) * (0.85 + 0.3 * cv), smoothstep(0.68, 0.72, r));
        c *= 1.0 - 0.25 * smoothstep(0.95, 1.0, r);
      } else {            // Mercury: big iron core, thin rocky mantle and crust
        float g = (n(vP * 9.0) - 0.5) * 0.08;
        c = mix(vec3(0.75, 0.55, 0.35) + g, vec3(0.5, 0.48, 0.46) + g, smoothstep(0.84, 0.86, r));
        c = mix(c, vec3(0.35, 0.33, 0.31), smoothstep(0.975, 0.985, r));
        c = mix(c, vec3(0.95, 0.7, 0.45), (1.0 - smoothstep(0.0, 0.5, r)) * 0.35);
      }
      gl_FragColor = vec4(c, 1.0); }` }));
w.scene.add(xs);
const walk = (() => { const r = mulberry32(5); const p = [V3(0, 0, 0.01)]; let x = 0, y = 0; for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2; const st = 0.03 + 0.01 * (i / 260); x += Math.cos(a) * st + 0.0022 * Math.cos(Math.atan2(y, x)); y += Math.sin(a) * st + 0.0022 * Math.sin(Math.atan2(y, x)); if (Math.hypot(x, y) > 0.7) break; p.push(V3(x, y, 0.01)); } return p; })();
const photon = makeTrail(w, walk, 0.005, 0xffffff, 0.95, 1600);

// granulation plane (Sun's surface up close)
const granU = { t: { value: 0 }, heat: { value: 1 }, spot: { value: 0 } };
const gran = new THREE.Mesh(new THREE.PlaneGeometry(600000, 600000, 1, 1), new THREE.ShaderMaterial({ uniforms: granU,
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float t, heat, spot; varying vec2 vP;
    vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
    float hn(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hn(i), hn(i+vec2(1,0)), f.x), mix(hn(i+vec2(0,1)), hn(i+vec2(1,1)), f.x), f.y); }
    void main(){ vec2 p = vP / 1300.0; p += 0.3 * vec2(vn(p * 1.6 + t * 0.03), vn(p * 1.6 + 5.3 - t * 0.03)) - 0.15;
      vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = h2(i + g); o = 0.5 + 0.42 * sin(t * 0.35 + 6.2831 * o);
        float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      float fw = length(fwidth(p)); float lane = smoothstep(0.0, 0.06 + fw * 1.5, d2 - d1); lane = mix(lane, 0.85, smoothstep(0.04, 0.25, fw));
      float b = mix(0.42, 1.0, lane) * (1.05 - 0.28 * d1) * (0.9 + 0.2 * vn(vP / 260.0)) * (0.94 + 0.12 * vn(p * 7.0));
      vec3 c = mix(vec3(0.45, 0.13, 0.02), vec3(1.0, 0.62, 0.2), clamp(b, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.76, 0.38), smoothstep(0.85, 1.05, b) * 0.35);
      if (spot > 0.0) { float r = length(vP); float th = atan(vP.y, vP.x);
        float edge = 1.0 + 0.06 * sin(th * 3.0 + 1.0) + 0.03 * sin(th * 7.0 + 2.0) + 0.16 * (vn(vec2(th * 5.0, 3.0)) - 0.5); float x = r / (6500.0 * edge);
        float fil = 0.65 * vn(vec2(th * 190.0, r / 1400.0)) + 0.35 * vn(vec2(th * 470.0, r / 600.0 + 7.0));
        float um = smoothstep(0.92, 1.1, x); float pe = smoothstep(2.55, 2.3, x * (1.0 + 0.14 * (vn(vec2(th * 9.0, 1.0)) - 0.5)));
        vec3 umC = vec3(0.2, 0.055, 0.01) * (0.75 + 0.5 * vn(vP / 420.0)) + vec3(0.5, 0.2, 0.04) * smoothstep(0.86, 0.95, vn(vP / 170.0));
        vec3 peC = mix(vec3(0.28, 0.07, 0.01), vec3(0.95, 0.5, 0.12), smoothstep(0.25, 0.85, fil) * (0.65 + 0.35 * smoothstep(1.0, 2.4, x)));
        c = mix(c, mix(umC, peC, um), pe * spot); }
      c *= 1.3 * heat;
      gl_FragColor = vec4(c, 1.0); }` }));
gran.rotation.x = -Math.PI / 2; w.scene.add(gran);

// ================================================================ spacecraft
const metal = new THREE.MeshStandardMaterial({ color: 0x9a9aa0, roughness: 0.4, metalness: 0.8, envMap: w.env });
const foil = new THREE.MeshStandardMaterial({ color: 0xe6d29a, roughness: 0.3, metalness: 0.55, envMap: w.env, envMapIntensity: 1.2, emissive: 0x2a2416 });
const white = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.6, metalness: 0.05, envMap: w.env, envMapIntensity: 0.4 });
const panel = new THREE.MeshStandardMaterial({ color: 0x1b2f63, roughness: 0.3, metalness: 0.6, emissive: 0x050a18, envMap: w.env, envMapIntensity: 1.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.6, metalness: 0.4 });
// BepiColombo (MPO + Mio + sunshade)
const bepi = new THREE.Group(); w.scene.add(bepi);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 3.9), foil); bepi.add(b);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.05, 2.2), panel); wing.position.set(-6.0, -0.3, 0); wing.rotation.x = 1.25; bepi.add(wing);
  const mio = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x3a3f55, roughness: 0.4, metalness: 0.5, envMap: w.env })); mio.rotation.x = Math.PI / 2; mio.position.z = 2.6; bepi.add(mio);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.6, 1.4, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.8, side: THREE.DoubleSide })); shade.rotation.x = Math.PI / 2; shade.position.z = 2.75; bepi.add(shade); }
// airship (NASA HAVOC-style concept, illustrative)
const airship = new THREE.Group(); w.scene.add(airship);
{ const env = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.5, metalness: 0.1, envMap: w.env, envMapIntensity: 0.6 }));
  env.scale.set(4.2, 1.1, 1.1); airship.add(env);
  const gond = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.45), panel); gond.position.y = -1.25; airship.add(gond);
  for (const s of [-1, 1]) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 1.2), white); fin.position.set(-3.8, 0, 0); fin.rotation.x = s * 0.0 + (s > 0 ? 0 : Math.PI / 2); airship.add(fin); }
  for (const s of [-1, 1]) { const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), metal); pr.position.set(0.3, -0.3, s * 1.35); airship.add(pr); } }
// Parker Solar Probe (heat shield facing +z)
const parker = new THREE.Group(); w.scene.add(parker);
{ const shield = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.115, 48), white); shield.rotation.x = Math.PI / 2; shield.position.z = 0.9; parker.add(shield);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 8, 48), metal); rim.position.z = 0.9; parker.add(rim);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 6), foil); body.rotation.x = Math.PI / 2; body.position.z = 0.15; parker.add(body);
  for (const s of [-1, 1]) { const pn = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.03, 0.4), panel); pn.position.set(s * 0.85, 0, 0.35); parker.add(pn); }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.2, 4), metal); ant.rotation.x = Math.PI / 2; ant.position.set(0, 0.25, -1.0); parker.add(ant); }
const shieldGlow = glowSprite(0xffb060, 0.9);
// Mars entry capsule + parachute
const capsule = new THREE.Group(); w.scene.add(capsule);
{ const heat = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.8, 48), new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: 0.9 })); heat.rotation.x = Math.PI; heat.position.y = -0.4; capsule.add(heat);
  const back = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.0, 48, 1, true), white); back.position.y = 0.6; capsule.add(back); }
const chute = new THREE.Group(); w.scene.add(chute);
{ const can = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 16, 0, Math.PI * 2, 0, 1.1), new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x6a5a50 }));
  can.position.y = 22; chute.add(can); const stripes = new THREE.Mesh(new THREE.SphereGeometry(10.05, 48, 16, 0, Math.PI * 2, 0.55, 0.25), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x401010 })); stripes.position.y = 22; chute.add(stripes);
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; const pts = [V3(0, 0.8, 0), V3(Math.cos(a) * 8.9, 26.5, Math.sin(a) * 8.9)];
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xcccccc })); chute.add(l); } }

// ================================================================ Mars rock with "leopard spots"
const spotTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d"); const r = mulberry32(9);
  const im = g.createImageData(1024, 1024); for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) { const f = fbm(x / 80, y / 80, 5); const i = (y * 1024 + x) * 4; im.data[i] = 150 + f * 70; im.data[i + 1] = 72 + f * 40; im.data[i + 2] = 52 + f * 25; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  for (let k = 0; k < 90; k++) { const x = r() * 1024, y = 380 + r() * 300, s = 6 + r() * 16; g.fillStyle = "rgba(235,200,160,0.9)"; g.beginPath(); g.ellipse(x, y, s * 1.5, s * 1.2, r() * 3, 0, 7); g.fill();
    g.fillStyle = "rgba(30,26,30,0.95)"; g.beginPath(); g.ellipse(x, y, s, s * 0.8, r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const lifeRock = makeRock(w, 77, { sx: 1.5, sy: 0.7, sz: 0.9, craters: 4 }); lifeRock.material.map = spotTex; lifeRock.material.bumpMap = spotTex; lifeRock.material.color.set(0xffffff);

// ================================================================ schematic solar system
const orb = new THREE.Group(); w.scene.add(orb);
const circ = (r, n = 360) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push(V3(Math.cos(a) * r, 0, Math.sin(a) * r)); } return p; };
const ORB = { mer: 10, ven: 17, ear: 24 };
const oRings = {}; for (const [k, r] of Object.entries(ORB)) { const m = makeTrail(w, circ(r), 0.05, 0x9fd8ff, 0.3, 900); w.scene.remove(m); orb.add(m); oRings[k] = m; }
const oDots = {}; for (const [k, c, s] of [["mer", 0xb8b0a8, 0.45], ["ven", 0xf0d6a0, 0.7], ["ear", 0x6fa8ff, 0.75], ["you", 0xffd60a, 0.35]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 12), new THREE.MeshBasicMaterial({ color: c })); orb.add(d); oDots[k] = d; }
const youTrail = makeTrail(w, circ(ORB.ear, 720), 0.12, 0xffd60a, 0.9, 1600); w.scene.remove(youTrail); orb.add(youTrail);
const fallLine = makeTrail(w, [V3(ORB.ear, 0, 0), V3(ORB.ear * 0.5, 0, 0), V3(1.6, 0, 0)], 0.12, 0xff5a3c, 0.95, 200); w.scene.remove(fallLine); orb.add(fallLine);
const parkerOrbits = []; for (let j = 0; j < 7; j++) { const peri = lerp(7.5, 2.4, j / 6), apo = ORB.ven; const a = (peri + apo) / 2, e = (apo - peri) / (apo + peri); const p = [];
  for (let i = 0; i <= 300; i++) { const th = i / 300 * Math.PI * 2; const r = a * (1 - e * e) / (1 + e * Math.cos(th)); p.push(V3(Math.cos(th) * r, 0, Math.sin(th) * r)); }
  const m = makeTrail(w, p, 0.06, 0xffd60a, 0.85, 700); w.scene.remove(m); orb.add(m); parkerOrbits.push(m); }
const arrowMat = (c) => new THREE.MeshBasicMaterial({ color: c, depthTest: false });
function makeArrow(c) { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 12).translate(0, 0.5, 0), arrowMat(c)); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 16).translate(0, 0.6, 0), arrowMat(c));
  g.add(sh, hd); g.userData = { sh, hd }; orb.add(g); g.renderOrder = 5; return g; }
function setArrow(a, from, dir, len) { a.position.copy(from); a.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize()); a.userData.sh.scale.set(1, Math.max(0.01, len - 1.2), 1); a.userData.hd.position.y = Math.max(0.01, len - 1.2); a.visible = len > 0.05; }
const arV = makeArrow(0xffd60a), arC = makeArrow(0xff5a3c);
// greenhouse arrows around Venus (world space, planet radius 1)
const ghIn = [], ghOut = [];
for (let j = 0; j < 4; j++) { const y = -0.5 + j * 0.33; const m = makeTrail(w, [V3(-4, 1.8 + y, 1.2), V3(-1.6, 0.6 + y * 0.5, 0.9), V3(-0.8, 0.1 + y * 0.3, 0.75)], 0.018, 0xffe066, 0.95, 120); ghIn.push(m);
  const pts = []; for (let i = 0; i <= 40; i++) { const f = i / 40; const ang = 2.3 + f * 1.6 + j * 0.3; const r = 1.06 + 0.045 * Math.sin(f * 30); pts.push(V3(Math.cos(ang) * r, Math.sin(ang) * r * 0.9 - 0.2 + j * 0.12, 0.55)); }
  ghOut.push(makeTrail(w, pts, 0.012, 0xff5a3c, 0.95, 200)); }
const spinArc = makeTrail(w, (() => { const p = []; for (let i = 0; i <= 80; i++) { const a = Math.PI * (0.15 + 0.7 * i / 80); p.push(V3(Math.cos(a) * 1.35, 0.95, -Math.sin(a) * 1.35)); } return p; })(), 0.02, 0xffd60a, 0.95, 200);
const spinHead = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 12), new THREE.MeshBasicMaterial({ color: 0xffd60a })); w.scene.add(spinHead);

// ================================================================ black hole teaser (disc + lensed arc + dark shadow)
const bh = new THREE.Group(); w.scene.add(bh);
{ const shadow = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: 0x000000 })); bh.add(shadow);
  const diskMat = (inner, outer, op) => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float t; varying vec2 vP; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){ float r = length(vP); float a = atan(vP.y, vP.x); float x = (r - ${inner.toFixed(2)}) / (${outer.toFixed(2)} - ${inner.toFixed(2)});
        float st = 0.65 + 0.35 * sin(a * 3.0 + r * 9.0 - t * 2.0) * sin(a * 7.0 - t * 1.3 + r * 3.0);
        float I = smoothstep(0.0, 0.06, x) * (1.0 - smoothstep(0.4, 1.0, x)) * st * (1.0 + 0.6 * sin(a + 1.2));
        vec3 c = mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.45, 0.1), smoothstep(0.0, 0.7, x));
        gl_FragColor = vec4(c * I * ${op.toFixed(2)}, 1.0); }` });
  const disk = new THREE.Mesh(new THREE.RingGeometry(1.6, 6, 128, 4), diskMat(1.6, 6, 1.4)); disk.rotation.x = -Math.PI / 2 + 0.12; bh.add(disk); bh.userData.disk = disk;
  const arc = new THREE.Mesh(new THREE.RingGeometry(1.15, 2.1, 128, 2), diskMat(1.15, 2.1, 1.0)); bh.add(arc); bh.userData.arc = arc;
  const ringP = new THREE.Mesh(new THREE.RingGeometry(1.02, 1.07, 128), new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.9 })); bh.add(ringP); bh.userData.ring = ringP; }

// ================================================================ helpers
const labs = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => $("lab" + i));
function label(el, pos, op, dy, text, dx = 0) { const [x, y, z] = w.proj(pos); el.style.opacity = z < 1 ? op : 0; if (text != null) el.textContent = text;
  el.style.transform = `translate(${x - el.offsetWidth / 2 + dx}px, ${y - dy - 20}px)`; }
const labAt = (el, x, y, op, text) => { el.style.opacity = op; if (text != null) el.textContent = text; el.style.transform = `translate(${x - el.offsetWidth / 2}px, ${y - 20}px)`; };
function setSunDir(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function frame(target, dir, dist, sx = W / 2, sy = H / 2, roll = 0) {
  const ppu = w.place(target, dir, dist, sy, roll); const right = V3(1, 0, 0).applyQuaternion(w.cam.quaternion);
  w.cam.position.addScaledVector(right, -(sx - W / 2) / ppu); w.cam.updateMatrixWorld(true); w.bgCam.fov = w.cam.fov; w.bgCam.updateProjectionMatrix(); return ppu;
}
function look(pos, target, fov = 40, up = V3(0, 1, 0)) {
  w.cam.position.copy(pos); w.cam.up.copy(up); w.cam.lookAt(target); w.cam.fov = fov; const d = pos.distanceTo(target);
  w.cam.near = Math.max(1e-3, d * 0.002); w.cam.far = d * 400 + 1e5; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true); w.bgCam.fov = fov; w.bgCam.updateProjectionMatrix();
}
const ALL = [MER, VEN, MAR, JUP, earth.group, sun.mesh, haze, giant, giantGlow, youG, airship, plasma, flash3, xs, photon, gran, bepi, parker, shieldGlow, venera, capsule, chute, lifeRock, orb, ghIn, ghOut, spinArc, spinHead, bh, streaks].flat();
function reset() {
  ALL.forEach((o) => (o.visible = false)); Object.values(GROUND).forEach((g) => (g.group.visible = false)); [LANDER, LANDER_M, DUST.pts, PUFF.pts].forEach((o) => (o.visible = false)); RIM.intensity = 0; w.sunLight.castShadow = false; setEnv(ENV.space); youG.scale.setScalar(1); decks.forEach((d) => (d.visible = false));
  for (const P of [VEN, MAR, JUP]) atmoOf(P).visible = true;
  for (const P of [MER, VEN, MAR, JUP]) { P.position.set(0, 0, 0); P.scale.setScalar(1); P.rotation.set(0, 0, 0); P.material.opacity = 1; P.material.transparent = false; }
  earth.group.position.set(0, 0, 0); earth.group.scale.setScalar(1); sun.mesh.position.set(0, 0, 0); sun.mesh.scale.setScalar(1); sun.corona.visible = true; sun.uniforms.bright.value = 1; sun.uniforms.heat.value = 0; setSpots(0);
  haze.scale.setScalar(1.02); haze.position.set(0, 0, 0); haze.material.opacity = 0; haze.material.color.set(0xf0d08a);
  w.setBg(null); w.scene.fog = null; w.sunSprite.visible = true; w.sunSprite.scale.setScalar(140); w.sunLight.intensity = 3.2; w.ambient.color.set(0x223344); w.ambient.intensity = 0.1;
  setSunDir(SUN0); labs.forEach((l) => { l.style.opacity = 0; l.style.color = ""; l.style.fontSize = ""; }); w.cam.fov = 40; w.bgCam.fov = 40; w.bgCam.updateProjectionMatrix();
  Object.values(oDots).forEach((d) => (d.visible = true)); Object.values(oRings).forEach((d) => (d.visible = true)); youTrail.visible = fallLine.visible = false; parkerOrbits.forEach((p) => (p.visible = false)); arV.visible = arC.visible = false;
}
const show = (...objs) => objs.forEach((o) => (o.visible = true));
// surface direction for a lat/lon on a texture-mapped sphere (THREE SphereGeometry, lon 0 at texture centre), after a y-spin
const ll = (lat, lon, spin = 0) => { const u = (lon + 180) / 360 * Math.PI * 2, v = (90 - lat) / 180 * Math.PI;
  return V3(-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v)).applyAxisAngle(V3(0, 1, 0), spin); };
const hero = (P, dir, dist, sx, sy, spin, sunDir) => { show(P); P.rotation.y = spin; setSunDir(sunDir); frame(V3(0, 0, 0), dir, dist, sx, sy); };
// dive toward a planet's surface point (first person), with horizon visible
function dive(P, lt, dur, k, alt0, alt1, glowCol, glowAmt, spin = 0) {
  show(P); P.rotation.y = spin; const up = V3(0.15, 0.3, 0.94).normalize(); const fwd = V3(1, 0, 0).sub(up.clone().multiplyScalar(up.x)).normalize();
  const alt = loglerp(alt0, alt1, easeIn(k) * 0.6 + k * 0.4); const pos = up.clone().multiplyScalar(1 + alt);
  const dip = Math.acos(1 / (1 + alt)), a = Math.min(1.5, dip + 0.21);   // horizon sits ~12 degrees above the frame centre
  look(pos, pos.clone().addScaledVector(fwd, Math.cos(a)).addScaledVector(up, -Math.sin(a)), 60, fwd.clone().multiplyScalar(Math.sin(a)).addScaledVector(up, Math.cos(a)));
  if (glowAmt > 0) { show(plasma); plasma.material.color.set(glowCol); plasma.position.copy(pos).addScaledVector(up, -alt * 0.12); plasma.scale.setScalar(alt * 0.45); plasma.material.opacity = glowAmt; }
  setStreaks(up.clone().negate(), alt * 0.5, alt * 0.2, lt * 0.8, 0.35 + 0.3 * k, glowAmt > 0 ? glowCol : 0xffffff);
  return alt;
}
// limp, slowly flailing body in free fall (pose around the origin; caller then moves/scales the root)
function floatPose(t) { const a = Math.sin(t * 0.9), b = Math.sin(t * 0.7 + 1);
  ASTRO.pose({ pelvisPos: V3(0, 0, 0), yaw: 0, lean: 0.25, feet: { [-1]: { p: V3(-0.17, -0.9, 0.12 + 0.05 * a), pitch: -0.4 }, [1]: { p: V3(0.2, -0.86, -0.05 - 0.05 * a), pitch: -0.5 } },
    arms: { [-1]: { fwd: 0.5 + 0.2 * b, out: 0.95, elbow: 0.7 }, [1]: { fwd: 0.1 - 0.2 * b, out: 1.05, elbow: 0.5 } } }); }
function render(t) {
  let i = 0; for (let j = 0; j < SH.length; j++) if (t >= SH[j].s) i = j;
  const S = SH[i], lt = t - S.s, dur = S.e - S.s, k = clamp(lt / dur), M = S.marks || []; reset();
  const on = (at, f = 3) => clamp((t - at) * f);
  sun.uniforms.time.value = t; GIANT.uniforms.time.value = t; xsU.t.value = t; granU.t.value = t; granU.spot.value = 0; earth.uniforms.time.value = t;
  bh.userData.disk.material.uniforms.t.value = t; bh.userData.arc.material.uniforms.t.value = t;
  switch (S.shot) {
    // ------------------------------------------------ HOOK
    case "hook_fall": dive(JUP, lt, dur, k, 1.2, 0.08, 0xff8a3a, 0.35 * k, 0.6 + t * 0.01); setSunDir(V3(0.4, 0.8, 0.3)); w.ambient.intensity = 0.15; break;
    case "hook_ground": {                           // a rocky surface rushing up, then impact
      const y = loglerp(2600, 2.2, Math.min(1, easeIn(clamp(k * 1.35)))); groundView("mer", "mer", V3(0, y, 0), V3(0, y * 0.2, -Math.max(30, y * 1.3)), 30, 25, 60); 
      setStreaks(V3(0, -1, 0), Math.max(5, y * 0.4), Math.max(2, y * 0.15), lt, 0.4 * (1 - clamp((k - 0.72) * 6)));
      if (k > 0.74) { show(flash3); flash3.position.copy(w.cam.position).add(V3(0, -1, -3)); flash3.scale.setScalar(30); flash3.material.opacity = Math.exp(-(k - 0.74) * 12); }
      break; }
    case "hook_venus": { groundView("ven", "ven", V3(lerp(0.7, -0.3, ease(k)), 1.2, 0), V3(2.6, 0.5, -7.5), 20, 30, 50); seatVenera("ven", 2.6, -7.5, 0.5); shadowBox(V3(2.6, 0, -7.5), 6); break; }
    case "hook_mars": { groundView("mar", "mar", V3(lerp(-0.8, 0.4, ease(k)), 1.5, 0.5), V3(0.6, 1.2, -5.5), 210, 22, 45); seatLander(LANDER_M, "mar", 7.5, -17, 0.6);
      show(youG); standPose(ASTRO, GROUND.mar.h, 0, -5.5, 0.15, t); shadowBox(V3(3, 0, -10), 14); break; }
    case "hook_sun": show(sun.mesh); w.sunSprite.visible = false; sun.mesh.scale.setScalar(1); setSpots(1); look(V3(0, 0, lerp(3.4, 2.6, ease(k))), V3(-0.35, 0, 0), 40);
      show(youG); floatPose(t); youG.scale.setScalar(0.03); youG.position.set(0.55, 0.12, 1.4); youG.rotation.set(0.4, t * 0.6, 0.3); setEnv(ENV.space); break;
    case "lineup": case "lineup2": case "lineup_deaths": case "verdict": {
      const sel = S.shot === "verdict"; w.sunSprite.visible = false; setSunDir(V3(0.35, 0.3, 1));
      const xs4 = [-5.2, -1.8, 1.6, 6.6], sc = [0.55, 1.1, 0.75, 2.6]; const P4 = [MER, VEN, MAR, sun.mesh];
      P4.forEach((P, j) => { show(P); P.position.set(xs4[j], 0, j === 3 ? -2 : 0); P.scale.setScalar(sc[j]); if (j < 3) P.rotation.y = t * 0.1 + j; });
      look(V3(0.4, 0.9, lerp(12.5, 11.5, ease(k))), V3(0.4, -0.1, 0), 40);
      const names = ["MERCURY", "VENUS", "MARS", "THE SUN"], deaths = ["SMASHED", "COOKED + CRUSHED", "BOILED", "VAPORISED"];
      P4.forEach((P, j) => { const at = M[j] ?? (S.s + 0.5 + j * 0.5); const p = P.position.clone().add(V3(0, -sc[j] - 0.25, 0));
        label(labs[j], p, S.shot === "lineup" ? 1 : on(at), -30, names[j]); if (S.shot === "lineup_deaths") { label(labs[j + 4], p, on(at), -80, deaths[j]); labs[j + 4].style.color = "#ff8c3c"; }
        if (S.shot === "lineup" && M[j] != null) P.scale.setScalar(sc[j] * (1 + 0.15 * Math.exp(-Math.max(0, t - M[j]) * 4) * (t >= M[j] ? 1 : 0))); });
      if (sel) { [MER, MAR, sun.mesh].forEach((P) => (P.visible = false)); look(V3(-1.8, 0.3, lerp(5.5, 4.4, easeOut(k))), V3(-1.8, 0, 0), 40); labs.forEach((l) => (l.style.opacity = 0)); }
      break; }
    // ------------------------------------------------ MERCURY
    case "mer_space": hero(MER, V3(-0.35, 0.2, 1), lerp(3.6, 3.1, easeOut(k)), W * 0.62, H * 0.5, 2.0 + t * 0.02, V3(0.5, 0.25, 1)); break;
    case "mer_sun": groundView("mer", "mer", V3(0, 1.7, 0), V3(0, 3, -40), 0, 6, 42); w.sunSprite.visible = false; skyU.sunS.value = 0.0035 * 3 * lerp(0.85, 1, ease(k)); skyU.glowS.value = 0.12; break;
    case "mer_year": { show(orb, sun.mesh); w.sunSprite.visible = false; sun.mesh.scale.setScalar(2.4); oDots.you.visible = false;
      for (const [kk, r, sp] of [["mer", ORB.mer, 2.2], ["ven", ORB.ven, 0.86], ["ear", ORB.ear, 0.53]]) { const a = t * sp * 0.45 + r; oDots[kk].position.set(Math.cos(a) * r, 0, Math.sin(a) * r); }
      look(V3(0, 42, 26), V3(0, 0, 1.5), 42); label(labs[0], oDots.mer.position, 1, 30, "MERCURY · 88 DAYS"); label(labs[1], oDots.ear.position, on(S.s + 0.6), 34, "EARTH · 365 DAYS"); labs[1].style.color = "#9fd8ff"; break; }
    case "mer_fall": case "mer_fall2": case "mer_fall3": {
      const a0 = { mer_fall: [3, 0.9], mer_fall2: [0.9, 0.25], mer_fall3: [0.25, 0.012] }[S.shot];
      dive(MER, lt, dur, k, a0[0], a0[1], 0xffffff, 0, 1.2); setSunDir(V3(0.6, 0.7, 0.2)); w.ambient.intensity = 0.04;
      if (S.shot === "mer_fall3" && k > 0.86) { show(flash3); flash3.position.copy(w.cam.position).add(V3(0, -0.01, 0)); flash3.scale.setScalar(0.05); flash3.material.opacity = Math.exp(-(k - 0.86) * 20); }
      break; }
    case "mer_crater": { hero(MER, V3(-0.3, 0.25, 1), 3.2, W * 0.5, H * 0.52, 2.2 + t * 0.02, V3(0.6, 0.3, 0.8)); const r = mulberry32(3);
      for (let j = 0; j < 3; j++) { const ph = ((lt * 0.8 + j / 3) % 1); const d = V3(r() - 0.5, r() * 0.6 - 0.1, 1).normalize();
        if (j === 0) { show(flash3); flash3.position.copy(d.multiplyScalar(1.01)); flash3.scale.setScalar(0.6 * Math.exp(-ph * 5)); flash3.material.opacity = 1; } }
      break; }
    case "mer_caloris": { hero(MER, V3(0.1, 0.45, 1), lerp(3.3, 2.8, ease(k)), W * 0.5, H * 0.52, 0.0, V3(0.4, 0.5, 1)); const c = V3(0.05, 0.55, 0.83).normalize();
      label(labs[0], c, on(S.s + 0.4), 0, "◯"); labs[0].style.fontSize = "190px"; labs[0].style.color = "rgba(255,214,10,.85)";
      label(labs[1], c, on(S.s + 0.8), -150, "CALORIS BASIN"); break; }
    case "mer_core": { show(xs); xsU.mode.value = 1; xs.position.set(0, 0, 0); xs.rotation.set(0, 0, 0); look(V3(0, 0, lerp(3.2, 2.9, ease(k))), V3(0.25, 0, 0), 40);
      setSunDir(V3(-0.3, 0.3, 1));
      label(labs[0], V3(-0.25, 0.1, 0), on(S.s + 0.4), 0, "IRON CORE"); label(labs[1], V3(0.92, 0.55, 0), on(S.s + 1.0), 0, "THIN ROCKY CRUST", 120); labs[1].style.color = "#cfd8e0";
      label(labs[2], V3(0, -1.05, 0), on(S.s + dur * 0.55), -40, "SHRINKING · CLIFFS HUNDREDS OF km LONG"); labs[2].style.color = "#ff8c3c"; break; }
    case "mer_day": { groundView("mer", "mer", V3(0, 1.6, 0), V3(-6, 3.5, -24), -30, 55, 52); w.sunSprite.visible = false;
      const td = 3.4; const hg = lt < td ? 22 * Math.pow(1 - lt / td, 1.7) : 0; seatLander(LANDER, "mer", -6, -24, 0.3, hg); const eng = lt < td + 0.25 ? 1 : 0;
      LANDER.userData.glow.material.opacity = 0.7 * eng; LANDER.userData.plume.material.opacity = 0.012 * eng; DUST.mat.uniforms.col.value.set(0xb0a89c); DUST.mat.uniforms.lit.value = 2.4;
      DUST.update(t, { cx: -6, cz: -24, H: GROUND.mer.h, mode: "vacuum", t0: S.s + td - 2.0, t1: S.s + td + 0.2, rMax: 70, g: 3.7, opacity: 0.9 }); shadowBox(V3(-6, 0, -24), 16);
      labAt(labs[0], W * 0.27, H * 0.62, on(S.s + td + 0.6), "GROUND: 430°C"); labs[0].style.color = "#ff8c3c"; break; }
    case "mer_night": { groundView("mer", "mer", V3(1.5, 1.6, 2), V3(-4, 2.0, -20), 180, -40, 50); w.ambient.intensity = 0.7; w.ambient.color.set(0x52628a);
      seatLander(LANDER, "mer", -6, -24, 0.3); show(youG); standPose(ASTRO, GROUND.mer.h, -2.2, -14, 0.6, t); RIM.intensity = 0.6; RIM.color.set(0x8aa0d0); RIM.position.set(-0.3, 0.5, -1);
      labAt(labs[0], W * 0.27, H * 0.62, on(S.s + 0.5), "GROUND: −180°C"); labs[0].style.color = "#9fd8ff"; break; }
    case "mer_term": case "mer_term2": { hero(MER, V3(0.1, 0.15, 1), lerp(3.4, 3.1, ease(k)), W * 0.5, H * 0.5, 2.0, V3(1, 0.05, 0.06)); w.ambient.intensity = 0.02;
      label(labs[0], V3(0.55, 0.1, 0.83), on(S.s + 0.4), 0, "DAY"); labs[0].style.color = "#ff8c3c"; label(labs[1], V3(-0.55, 0.1, 0.83), on(S.s + 0.6), 0, "NIGHT"); labs[1].style.color = "#9fd8ff";
      break; }
    case "mer_walk": case "mer_walk2": { const tw = S.shot === "mer_walk";
      const tt = t - SH.find((x) => x.shot === "mer_walk").s; const az = -8 + tt * 1.0;
      groundView("mer", "mertw", V3(1.3 - tt * 0.05, 1.45, az + 6.2), V3(0, 1.0, az - 3), 0, -1.2, 46); w.sunLight.intensity = 0.0; w.ambient.intensity = 0.9; w.ambient.color.set(0x8a7464);
      skyU.glowS.value = 0.6; RIM.intensity = 2.2; RIM.color.set(0xffc890); RIM.position.set(0, 0.12, -1); show(youG); walkPose(ASTRO, GROUND.mer.h, 0, -8, 0, 1.0, tt, { cadence: 0.72 });
      if (tw) labAt(labs[0], W * 0.5, H * 0.36, on(S.s + 1.0), "THE DAWN LINE MOVES ≈ 3.5 km/h");
      break; }
    case "mer_ice": { hero(MER, V3(0.05, 0.95, 0.3), lerp(2.7, 2.4, ease(k)), W * 0.5, H * 0.5, 0.4, V3(1, -0.05, 0.1)); w.ambient.intensity = 0.04;
      const pole = V3(0, 1, 0); for (let j = 0; j < 5; j++) { const a = j * 1.26 + 0.3, r = 0.08 + 0.05 * (j % 2); const p = V3(Math.cos(a) * r, Math.sqrt(1 - r * r), Math.sin(a) * r);
        label(labs[j], p, on(S.s + 0.5 + j * 0.2), 0, "●"); labs[j].style.color = "#7fe3ff"; labs[j].style.fontSize = "30px"; }
      label(labs[5], pole, on(S.s + 1.6), -110, "WATER ICE IN SHADOWED CRATERS"); labs[5].style.color = "#7fe3ff"; break; }
    case "mer_bepi": case "mer_bepi2": { show(MER, bepi); const C = V3(lerp(14, 11, ease(k)), 4, 14), d = V3(-2, 0, 0).sub(C).normalize();
      MER.scale.setScalar(9000); MER.position.copy(C).addScaledVector(d, 22000).add(V3(0, -11000, 0)); MER.rotation.y = 2;
      setSunDir(V3(0.5, 0.6, 0.6)); w.ambient.intensity = 0.5; bepi.rotation.set(0.2, 0.6 + t * 0.02, 0.05); look(C, V3(-2, 0, 0), 40);
      if (S.shot === "mer_bepi2") label(labs[0], V3(-1, 2.5, 0), on(S.s + 0.5), 60, "MPO (ESA) + MIO (JAXA) · SPLIT DEC 9");
      break; }
    // ------------------------------------------------ VENUS
    case "ven_space": case "ven_space2": case "ven_bright": { const a = S.shot === "ven_space";
      hero(VEN, V3(-0.3, 0.15, 1), lerp(3.5, 3.1, easeOut(k)), W * (a ? 0.62 : 0.4), H * 0.5, 1 + t * 0.01, V3(0.5, 0.25, 1));
      if (S.shot === "ven_bright") { show(earth.group); hero(VEN, V3(0, 0.1, 1), 9, W * 0.5, H * 0.5, 1, V3(0.4, 0.2, 1)); }
      if (a) { show(earth.group); earth.group.position.set(-2.7, 0, 0.3); earth.group.scale.setScalar(0.95); earth.spin(2 + t * 0.03); label(labs[0], V3(-2.7, -1.05, 0.3), on(S.s + 0.6), -30, "EARTH"); label(labs[1], V3(0, -1.08, 0), on(S.s + 0.6), -30, "VENUS"); }
      if (S.shot === "ven_bright") { earth.group.visible = false; }
      break; }
    case "ven_entry": dive(VEN, lt, dur, k, 0.6, 0.03, 0xff7a30, 0.55 * clamp(k * 2), 1.0); setSunDir(V3(0.4, 0.8, 0.3)); w.ambient.intensity = 0.2; break;
    case "ven_wind": cloudDive(t, lt * 6, [0.95, 0.8, 0.5], 0.8, 0.25, 1); setStreaks(V3(1, 0, 0), 120, 50, lt * 1.2, 0.35, 0xfff2d0); break;
    case "ven_sweet": case "ven_sweet2": {
      cloudDive(t, 40 + lt * 3, [0.98, 0.85, 0.6], 0.75, 0.05);
      w.cam.position.set(0, 120, 0); w.cam.lookAt(V3(0, 80, -400)); w.cam.updateMatrixWorld(true); skyU.zen.value.setRGB(0.6, 0.55, 0.45); skyU.hor.value.setRGB(1.0, 0.85, 0.6); skyU.sunD.value.set(0.4, 0.3, -1); skyU.sunS.value = 0.004; skyU.glowS.value = 0.4;
      if (S.shot === "ven_sweet2") { show(airship); airship.position.set(lerp(-10, 6, k), 108 + 0.8 * Math.sin(t), -70); airship.scale.setScalar(4); airship.rotation.set(0, -0.35, 0.03 * Math.sin(t));
        labAt(labs[0], W * 0.5, H * 0.3, on(S.s + 0.6), "ILLUSTRATION · NASA HAVOC CONCEPT"); labs[0].style.fontSize = "28px"; labs[0].style.color = "#ffffff"; }
      break; }
    case "ven_acid": cloudDive(t, 120 + lt * 25, [0.85, 0.85, 0.45], 0.85, 0.1); setStreaks(V3(0, -1, 0), 60, 6, lt * 0.6, 0.25, 0xe8f080);
      labAt(labs[0], W * 0.5, H * 0.3, on(S.s + 0.8), "H₂SO₄"); labs[0].style.fontSize = "64px"; labs[0].style.color = "#e8f080"; break;
    case "ven_deep": case "ven_deep2": { const d = S.shot === "ven_deep" ? k : 1;
      cloudDive(t, 400 + lt * (S.shot === "ven_deep" ? 30 : 4), [lerp(0.8, 0.55, d), lerp(0.5, 0.25, d), lerp(0.2, 0.06, d)], lerp(0.8, 0.45, d), 0.05);
      setStreaks(V3(0, -1, 0), 60, S.shot === "ven_deep" ? 6 : 1.5, lt * (S.shot === "ven_deep" ? 0.6 : 0.1), 0.25, 0xffb070); break; }
    case "ven_surface": { const td = 3.0; const yy = lt < td ? 1.6 + 26 * Math.pow(1 - lt / td, 1.6) : 1.6 - 0.1 * Math.exp(-(lt - td) * 5) * Math.sin((lt - td) * 12);
      groundView("ven", "ven", V3(0, yy, 0), V3(-8, -0.6 + yy * 0.25, -30), 20, 30, 58); DUST.mat.uniforms.col.value.set(0x6a4a34); DUST.mat.uniforms.lit.value = 1.0;
      DUST.update(t, { cx: 0, cz: -0.5, H: GROUND.ven.h, mode: "air", t0: S.s + td - 0.15, t1: S.s + td + 0.1, strength: 0.3, opacity: 0.22 }); break; }
    case "ven_press": case "ven_volc": { const v = S.shot === "ven_volc";
      groundView("ven", "ven", V3(lerp(0, -0.8, k), v ? 6 : 1.6, 0), v ? V3(80, 300, -3800) : V3(-10, 0.2, -40), 20, 30, v ? 45 : 55);
      break; }
    case "ven_venera": case "ven_venera2": { groundView("ven", "ven", V3(lerp(4.4, 3.6, ease(k)), 1.35, lerp(4.0, 4.4, ease(k))), V3(0, 0.95, 0), 20, 30, 45); seatVenera("ven", 0, 0, 0.3); shadowBox(V3(0, 0, 0), 5);
      if (S.shot === "ven_venera2") { const m = Math.min(127, Math.round(127 * ease(clamp((lt - 0.4) / (dur * 0.6))))); labAt(labs[0], W * 0.5, H * 0.72, 1, `CONTACT: ${m} min`); labs[0].style.fontSize = "56px";
        labAt(labs[1], W * 0.5, H * 0.79, 1, "DESIGNED FOR 32 min"); labs[1].style.color = "#cfd8e0"; }
      break; }
    case "ven_green": { hero(VEN, V3(0, 0.1, 1), 4.2, W * 0.58, H * 0.52, 1.2, V3(-0.6, 0.4, 0.7)); w.sunSprite.visible = false; ghIn.forEach((m, j) => { m.visible = true; m.reveal(clamp((lt - j * 0.2) / 1.2)); });
      ghOut.forEach((m, j) => { m.visible = true; m.reveal(clamp((lt - 1.6 - j * 0.25) / 1.5)); });
      label(labs[0], V3(-3.2, 2.2, 1.2), on(S.s + 0.3), 20, "SUNLIGHT IN"); label(labs[1], V3(-1.3, -1.0, 0.6), on(S.s + 1.8), 0, "HEAT TRAPPED"); labs[1].style.color = "#ff5a3c";
      label(labs[2], V3(1.25, 0.9, 0), on(S.s + 1.0), 0, "96% CO₂", 60); labs[2].style.color = "#ffffff"; break; }
    case "ven_ocean": case "ven_ocean2": { const f = S.shot === "ven_ocean" ? 0.12 : ease(clamp((lt - 0.3) / (dur - 0.8)));
      show(earth.group, haze); earth.spin(1.5 + t * 0.03); earth.uniforms.green.value = 0; setSunDir(V3(0.5, 0.25, 1)); haze.material.opacity = 0.18 + 0.82 * f; haze.material.color.set(0xe8c27a);
      frame(V3(0, 0, 0), V3(-0.3, 0.15, 1), lerp(3.4, 3.1, ease(k)), W * 0.5, H * 0.5); if (f > 0.85) { show(VEN); VEN.material.transparent = true; VEN.material.opacity = (f - 0.85) / 0.15; VEN.rotation.y = 1; }
      break; }
    case "ven_back": { hero(VEN, V3(0, 0.35, 1), 3.8, W * 0.5, H * 0.55, 1 - t * 0.06, V3(0.5, 0.3, 1)); spinArc.visible = spinHead.visible = true; spinArc.reveal(1);
      const pe = spinArc.curve.getPoint(1), pd = spinArc.curve.getTangent(1); spinHead.position.copy(pe); spinHead.quaternion.setFromUnitVectors(V3(0, 1, 0), pd);
      labAt(labs[0], W * 0.5, H * 0.27, on(S.s + 0.8), "1 DAY = 243 EARTH DAYS · 1 YEAR = 225"); labs[0].style.fontSize = "30px"; labs[0].style.color = "#cfd8e0"; break; }
    // ------------------------------------------------ MARS
    case "mar_space": case "mar_space2": hero(MAR, V3(-0.3, 0.2, 1), lerp(3.6, 3.1, easeOut(k)), W * (S.shot === "mar_space" ? 0.62 : 0.4), H * 0.5, 3.6 + t * 0.03, V3(0.5, 0.25, 1)); break;
    case "mar_entry": case "mar_fall": { const a0 = S.shot === "mar_entry" ? [1.4, 0.35] : [0.35, 0.05]; dive(MAR, lt, dur, k, a0[0], a0[1], 0xff7a30, S.shot === "mar_fall" ? 0.7 : 0.15 * k, 3.8); setSunDir(V3(0.5, 0.8, 0.3)); w.ambient.intensity = 0.15; break; }
    case "mar_fall2": { const y = loglerp(9000, 600, k); groundView("mar", "mar", V3(0, y, 0), V3(0, 0, -y * 0.6), 120, 30, 70); w.scene.fog.near = y * 1.6; w.scene.fog.far = y * 30; setStreaks(V3(0, -1, 0), y * 0.3, y * 0.08, lt * 1.5, 0.35); break; }
    case "mar_rover": { show(MAR, capsule, plasma); atmoOf(MAR).visible = false; MAR.scale.setScalar(3000); MAR.position.set(0, -3050, 0); MAR.rotation.set(Math.PI / 2, 0, 0.6); setSunDir(V3(0.4, 0.8, 0.4));
      capsule.position.set(0, 0, 0); capsule.rotation.set(0.35, 0, 0.1 * Math.sin(t * 3)); plasma.position.set(0, -1.6, 0.3); plasma.scale.setScalar(9 + Math.sin(t * 20)); plasma.material.opacity = 0.9;
      look(V3(9, 3, 11), V3(0, -0.5, 0), 40); setStreaks(V3(0, -1, 0.2), 20, 6, lt * 1.6, 0.45, 0xffa060);
      const v = Math.round(lerp(20000, 1500, ease(k))); labAt(labs[0], W * 0.78, H * 0.62, 1, `${v.toLocaleString("en-US")} km/h`); labs[0].style.fontSize = "52px"; break; }
    case "mar_rover2": { show(MAR, capsule, chute); atmoOf(MAR).visible = false; MAR.scale.setScalar(3000); MAR.position.set(0, -3008, 0); MAR.rotation.set(Math.PI / 2, 0, 0.6); setSunDir(V3(0.4, 0.8, 0.4));
      capsule.position.set(0, 0, 0); capsule.rotation.set(0.1 * Math.sin(t * 1.5), 0, 0.08 * Math.sin(t * 2)); chute.position.set(0, 1, 0); chute.rotation.z = 0.05 * Math.sin(t * 1.5);
      look(V3(28, 8, 40), V3(0, 10, 0), 50); w.setBg(skyScene); skyU.zen.value.setRGB(0.3, 0.2, 0.16); skyU.hor.value.setRGB(0.75, 0.52, 0.36); skyU.sunS.value = 0.0012; skyU.glowS.value = 0.2; skyU.stars.value = 0; skyU.sunD.value.set(0.4, 0.8, 0.4); w.sunSprite.visible = false;
      const st = ["HEAT SHIELD ✓", "PARACHUTE ✓", "ROCKETS ✓", "SKY CRANE ✓"]; st.forEach((s, j) => labAt(labs[j], W * 0.16, H * (0.34 + j * 0.08), on(S.s + 0.4 + j * dur * 0.2), s)); break; }
    case "mar_stand": { groundView("mar", "mar", V3(-1.6, 1.55, -0.8), V3(1.2, 1.1, -9), 230, 25, 48); seatLander(LANDER_M, "mar", 7.5, -17, 0.6);
      show(youG); walkPose(ASTRO, GROUND.mar.h, 1.5, -11.2, 0, 0.9, lt + 0.3, { cadence: 0.8 }); shadowBox(V3(3, 0, -11), 13); break; }
    case "mar_boil": case "mar_boil2": { const b2 = S.shot === "mar_boil2"; const zz = lerp(-2.6, -3.3, ease(k));
      groundView("mar", "mar", V3(-0.9, 1.6, b2 ? -2.6 : zz), V3(0.3, 1.35, -6), 230, 25, 44); seatLander(LANDER_M, "mar", 7.5, -17, 0.6); show(youG);
      if (b2) collapsePose(ASTRO, GROUND.mar.h, 0, -6, 0.25, t, clamp((lt - 0.25) / 2.0));
      else { const tr = 0.012 * clamp(lt / dur) * Math.sin(t * 23); standPose(ASTRO, GROUND.mar.h, 0, -6, 0.25, t); const hp = ASTRO.headPos(), rt = V3(Math.cos(0.25), 0, -Math.sin(0.25)), fw = V3(Math.sin(0.25), 0, Math.cos(0.25));
        const lift = ease(clamp((lt - 0.6) / 1.2)); const hand = (sg) => { const rest = hp.clone().add(V3(0, -0.75, 0)).addScaledVector(rt, sg * 0.3).addScaledVector(fw, 0.12); const at = hp.clone().addScaledVector(rt, sg * 0.13).addScaledVector(fw, 0.2).add(V3(0, -0.2 + tr * sg, 0)); return rest.lerp(at, lift); };
        standPose(ASTRO, GROUND.mar.h, 0, -6, 0.25, t, { arms: { [-1]: { hand: hand(-1) }, [1]: { hand: hand(1) } } }); }
      shadowBox(V3(0, 0, -6), 5);
      if (!b2) { labAt(labs[0], W * 0.5, H * 0.3, on(S.s + 0.5), "≈0.6 kPa · BELOW THE ARMSTRONG LIMIT"); labs[0].style.color = "#ff5a3c"; labs[0].style.fontSize = "30px"; }
      break; }
    case "mar_jump": { groundView("mar", "mar", V3(2.6, 1.3, 0.2), V3(-0.3, 1.7, -6), 230, 25, 46); show(youG);
      const j2 = lt > 3.7; const jt = j2 ? lt - 3.7 : lt - 0.3; const J = jt < 0 ? null : jumpPose(ASTRO, GROUND.mar.h, 0, -6, 0.45, jt);
      if (!J) standPose(ASTRO, GROUND.mar.h, 0, -6, 0.45, t);
      const T0 = S.s + 0.3, T1 = S.s + 3.7; PUFF.mat.uniforms.col.value.set(0x9a6a48);
      PUFF.update(t, { H: GROUND.mar.h, mode: "puff", g: 3.71, opacity: 0.55, events: [{ cx: 0, cz: -6, t0: T0 + 0.6, t1: T0 + 0.68 }, { cx: 0, cz: -6, t0: T0 + 2.29, t1: T0 + 2.36, strength: 1.4 }, { cx: 0, cz: -6, t0: T1 + 0.6, t1: T1 + 0.68 }, { cx: 0, cz: -6, t0: T1 + 2.29, t1: T1 + 2.36, strength: 1.4 }] });
      shadowBox(V3(0, 0, -6), 5);
      labAt(labs[0], W * 0.24, H * 0.42, on(S.s + 0.8), "EARTH JUMP: 0.5 m"); labAt(labs[1], W * 0.24, H * 0.5, on(S.s + 1.3), "MARS JUMP: ≈1.3 m"); labs[1].style.color = "#ffd60a"; labs[0].style.color = "#cfd8e0"; break; }
    case "mar_olympus": case "mar_valles": case "mar_lake": case "mar_storm": {
      const sp = { mar_olympus: 0.6, mar_valles: 0, mar_lake: Math.PI + 0.3, mar_storm: 0 }[S.shot];
      const tgt = { mar_olympus: [ll(18.65, -133.8, sp), "OLYMPUS MONS"], mar_valles: [ll(-8, -70, sp), "VALLES MARINERIS"], mar_lake: [ll(18.4, 77.5, sp), "JEZERO CRATER"], mar_storm: [V3(0, 0, 1), ""] }[S.shot];
      const vd = S.shot === "mar_storm" ? V3(-0.15, 0.1, 1) : tgt[0].clone().add(V3(0, 0.1, 0.8)).normalize();
      hero(MAR, vd, S.shot === "mar_lake" ? lerp(3.2, 2.2, ease(k)) : lerp(3.4, 3.1, ease(k)), W * 0.5, H * 0.52, sp, vd.clone().add(V3(0.4, 0.3, 0)).normalize());
      if (S.shot === "mar_storm") { show(haze); haze.material.color.set(0xd08850); haze.material.opacity = 0.75 * ease(clamp(lt / (dur * 0.7))); haze.scale.setScalar(1.012); }
      else { label(labs[0], tgt[0], on(S.s + 0.4), 0, "◯"); labs[0].style.fontSize = "120px"; labs[0].style.color = "rgba(255,214,10,.9)"; label(labs[1], tgt[0], on(S.s + 0.8), 110, tgt[1]); }
      if (S.shot === "mar_valles") { label(labs[0], tgt[0], 0, 0); labAt(labs[2], W * 0.5, H * 0.27, on(S.s + 1.0), "AS LONG AS THE UNITED STATES IS WIDE"); labs[2].style.fontSize = "30px"; labs[2].style.color = "#cfd8e0"; }
      break; }
    case "mar_sunset": { groundView("mar", "marset", V3(0, 1.6, 0), V3(0, 2.0, -40), 10, lerp(2.5, 0.5, k), 50); w.sunLight.intensity = 0.5; w.ambient.intensity = 0.6; w.ambient.color.set(0x5a6a88); skyU.sunS.value = 0.002;
      show(youG); standPose(ASTRO, GROUND.mar.h, 1.2, -6, Math.PI + 0.1, t); seatLander(LANDER_M, "mar", -9, -30, 0.2); RIM.intensity = 1.2; RIM.color.set(0x9ab8ff); RIM.position.set(0.25, 0.05, -1); break; }
    case "mar_life": case "mar_life2": { show(lifeRock); lifeRock.position.set(0, 0, 0); lifeRock.rotation.set(0.2, 0.4 + t * 0.03, 0); setSunDir(V3(0.4, 0.6, 0.8)); w.ambient.intensity = 0.3; w.ambient.color.set(0xa07050);
      w.setBg(skyScene); skyU.zen.value.setRGB(0.3, 0.2, 0.15); skyU.hor.value.setRGB(0.55, 0.38, 0.27); skyU.sunS.value = 0; skyU.glowS.value = 0.2; skyU.stars.value = 0; w.sunSprite.visible = false;
      look(V3(0, 0.25, lerp(3.4, 2.9, ease(k))), V3(0, 0.05, 0), 40);
      labAt(labs[0], W * 0.5, H * 0.8, on(S.s + 0.6), S.shot === "mar_life" ? "\"CHEYAVA FALLS\" · SAMPLE: SAPPHIRE CANYON" : "POSSIBLE BIOSIGNATURE · NOT PROOF"); labs[0].style.fontSize = "32px"; break; }
    // ------------------------------------------------ THE SUN
    case "sun_space": show(sun.mesh); w.sunSprite.visible = false; setSpots(1); look(V3(0, 0, lerp(4.0, 3.5, easeOut(k))), V3(0, 0, 0), 40); break;
    case "sun_size": { show(sun.mesh, earth.group); w.sunSprite.visible = false; sun.mesh.position.set(1.0, 0, 0); earth.group.position.set(-0.32, 0, 0.6); earth.group.scale.setScalar(0.0092); setSunDir(V3(1, 0, 0.1)); earth.spin(t * 0.1);
      look(V3(-0.32, 0.01, lerp(0.75, 2.6, easeIn(clamp(k * 1.2)))), V3(-0.32 + 0.6 * ease(clamp(k * 1.2)), 0, 0), 40); label(labs[0], V3(-0.32, -0.02, 0.6), 1 - clamp((k - 0.4) * 4), 26, "EARTH"); break; }
    case "sun_flare": { show(sun.mesh); w.sunSprite.visible = false; setSpots(1); look(V3(0.4, 0.2, 3.3), V3(0.4, 0, 0), 40);
      const f = ease(clamp((lt - 0.5) / 1.6)); show(flash3); flash3.material.color.set(0xffe8b0); flash3.position.set(0.62, 0.45, 0.65); flash3.scale.setScalar(0.6 * f + 0.1); flash3.material.opacity = 0.9 * (1 - clamp((lt - 2.5) / 2));
      labAt(labs[0], W * 0.75, H * 0.75, on(S.s + 3.0), "MAY 2024: AURORAS OVER FLORIDA + MEXICO"); labs[0].style.fontSize = "30px"; break; }
    case "sun_miss": case "sun_miss2": case "sun_miss3": case "sun_miss4": case "sun_stop": {
      show(orb, sun.mesh); w.sunSprite.visible = false; sun.mesh.scale.setScalar(1.6); oDots.mer.visible = oDots.ven.visible = false;
      const a = S.shot === "sun_miss" ? -0.2 + lt * 0.06 : -0.2; const ep = V3(Math.cos(a) * ORB.ear, 0, -Math.sin(a) * ORB.ear); oDots.ear.position.copy(ep);
      oDots.you.position.copy(ep).add(V3(0, 0.9, 0)); look(V3(0, 72, 20), V3(0, 0, 0), 42);
      const vel = V3(-Math.sin(a), 0, -Math.cos(a)); const toS = ep.clone().negate().normalize();
      if (S.shot === "sun_miss2") { youTrail.visible = true; youTrail.rotation.y = a; youTrail.reveal(clamp(lt / dur) * 0.6); oDots.you.position.copy(V3(Math.cos(a + lt / dur * 0.6 * Math.PI * 2), 0, -Math.sin(a + lt / dur * 0.6 * Math.PI * 2)).multiplyScalar(ORB.ear)).add(V3(0, 0.9, 0));
        label(labs[0], oDots.you.position, 1, 30, "YOU: STILL CIRCLING"); }
      if (S.shot === "sun_miss" || S.shot === "sun_miss3") { setArrow(arV, ep.clone().add(V3(0, 1.5, 0)), vel, 9); label(labs[0], ep.clone().add(vel.clone().multiplyScalar(10)), 1, 30, "107,000 km/h");
        if (S.shot === "sun_miss3") { setArrow(arC, ep.clone().add(V3(0, 1.5, 0)), vel.clone().negate(), 9 * ease(clamp((lt - 0.5) / 1.2))); label(labs[1], ep.clone().add(vel.clone().multiplyScalar(-10)), on(S.s + 0.8), 30, "CANCEL IT ALL"); labs[1].style.color = "#ff5a3c"; } }
      if (S.shot === "sun_miss4") { oRings.ven.visible = true; parkerOrbits.forEach((p, j) => { p.visible = lt > j * dur / 8; p.reveal(1); p.material.opacity = j === Math.min(6, Math.floor(lt / (dur / 8))) ? 0.95 : 0.25; });
        label(labs[0], V3(0, 0, -ORB.ven), 1, 30, "VENUS'S ORBIT"); labs[0].style.color = "#9fd8ff"; }
      if (S.shot === "sun_stop") { const f = easeIn(clamp((lt - 0.4) / (dur - 0.6))); fallLine.visible = true; fallLine.rotation.y = a; fallLine.reveal(f); oDots.you.position.copy(ep.clone().lerp(V3(0, 0, 0), f * 0.92)).add(V3(0, 0.9, 0));
        labAt(labs[0], W * 0.5, H * 0.27, 1, `DAY ${Math.round(65 * f)}`); labs[0].style.fontSize = "56px"; }
      break; }
    case "sun_parker": case "sun_parker2": { show(sun.mesh, parker, shieldGlow); w.sunSprite.visible = false; sun.mesh.scale.setScalar(80); sun.mesh.position.set(0, 0, 160); setSpots(0.6);
      parker.position.set(0, 0, 0); parker.rotation.set(0.05, 0, 0); setSunDir(V3(0, 0, 1)); w.ambient.intensity = 0.9; w.ambient.color.set(0xffd0a0);
      shieldGlow.position.set(0, 0, 1.0); shieldGlow.scale.setScalar(4.2); shieldGlow.material.opacity = 0.5 + 0.1 * Math.sin(t * 9);
      if (S.shot === "sun_parker") { look(V3(-5.2, 1.6, 1.4), V3(0, 0, 0.3), 46); setStreaks(V3(1, 0, 0), 30, 8, lt * 1.6, 0.35, 0xffd0a0); }
      else { look(V3(-3.6, 1.3, 1.6), V3(0, 0, 0.4), 44); label(labs[1], V3(0, -0.5, -0.4), on(S.s + 1.5), -30, "SHADE SIDE"); labs[1].style.color = "#9fd8ff"; }
      break; }
    case "sun_corona": case "sun_corona2": { show(sun.mesh); w.sunSprite.visible = false; setSpots(0.5); const d = S.shot === "sun_corona" ? lerp(2.6, 1.6, ease(k)) : lerp(1.6, 1.45, k);
      look(V3(0, 0.3, d), V3(0, 0.95, 0), 60); sun.corona.scale.setScalar(5.5); setStreaks(V3(0, -0.3, -1), 0.6, 0.2, lt * 0.6, 0.3, 0xffc890); break; }
    case "sun_surface": { show(gran); granU.heat.value = 0.72; const y = loglerp(30000, 2500, ease(k)); look(V3(0, y, y * 0.6), V3(0, 0, -y * 0.2), 60); setStreaks(V3(0, -1, -0.2), y * 0.3, y * 0.08, lt * 1.4, 0.4, 0xffd0a0); break; }
    case "sun_granule": { show(gran); granU.heat.value = 0.72; look(V3(0, 9000, 6000), V3(0, 0, -1000), 55); label(labs[0], V3(0, 0, 0), on(S.s + 0.8), 0, "≈ 1,500 km"); break; }
    case "sun_spots": { show(gran); granU.heat.value = 0.72; granU.spot.value = 1; const d = lerp(52000, 46000, ease(k)); look(V3(-3000, d, d * 0.3), V3(5000, 0, -1500), 50);
      show(earth.group); earth.group.position.set(19000, 8000, 3000); earth.group.scale.setScalar(6371); earth.spin(t * 0.1); setSunDir(V3(-0.6, 0.5, 0.6)); w.ambient.intensity = 0.1;
      earth.group.visible = lt > 0.8; label(labs[0], earth.group.position.clone().add(V3(0, -7500, 0)), on(S.s + 1.0) * (lt > 0.8 ? 1 : 0), -10, "EARTH · TO SCALE"); labs[0].style.fontSize = "26px"; break; }
    case "sun_core": case "sun_core2": { show(xs); xsU.mode.value = 0; xs.position.set(0, 0, 0); look(V3(0, 0, lerp(3.5, 3.2, ease(k))), V3(S.shot === "sun_core" ? 0.2 : 0.0, -0.08, 0), 40);
      if (S.shot === "sun_core") { label(labs[0], V3(0, 0, 0), on(S.s + 0.3), 0, "CORE"); labs[0].style.color = "#0b0d1a"; label(labs[1], V3(0.34, 0.34, 0), on(S.s + 0.8), 0, "RADIATIVE"); labs[1].style.color = "#4a2a00"; labs[1].style.fontSize = "26px"; label(labs[2], V3(-0.6, 0.6, 0), on(S.s + 1.2), 0, "CONVECTIVE"); labs[2].style.color = "#fff3d0"; labs[2].style.fontSize = "24px"; }
      else { photon.visible = true; photon.reveal(ease(clamp((lt - 0.3) / (dur - 0.8)))); labAt(labs[0], W * 0.77, H * 0.5, on(S.s + 0.5), "ONE PHOTON'S PATH (ILLUSTRATION)"); labs[0].style.fontSize = "28px"; labs[0].style.color = "#ffffff"; }
      break; }
    case "sun_future": { const f = ease(clamp((lt - 0.4) / (dur - 0.8))); show(orb, giant); oDots.you.visible = false; w.sunSprite.visible = false;
      const R = lerp(1.6, 23.5, Math.pow(f, 1.25)); giant.scale.setScalar(R); GIANT.uniforms.hot.value = 1 - clamp(f * 2.5);
      const pa = (r, a0) => { const a = a0 + t * 0.6 / Math.pow(r, 1.5) * 10; return V3(Math.cos(a) * r, 0, Math.sin(a) * r); };
      oDots.mer.position.copy(pa(ORB.mer, 3.9)); oDots.ven.position.copy(pa(ORB.ven, 2.3)); oDots.ear.position.copy(pa(ORB.ear, 0.05)); oDots.mer.visible = R < ORB.mer; oDots.ven.visible = R < ORB.ven;
      for (const [kk, rr] of [["mer", ORB.mer], ["ven", ORB.ven]]) { const fe = (R - rr) / 2.0; if (fe > 0 && fe < 1) { show(flash3); flash3.material.color.set(0xffd0a0); flash3.position.copy(oDots[kk].position).add(V3(0, 1, 0)); flash3.scale.setScalar(8 * (1 - fe)); flash3.material.opacity = 1 - fe; } }
      look(V3(0, lerp(52, 58, f), lerp(30, 33, f)), V3(0, 0, 0), 46); label(labs[0], oDots.ear.position, 1, 30, "EARTH?"); labs[0].style.color = "#9fd8ff"; labAt(labs[1], W * 0.5, H * 0.27, on(S.s + 0.5), "IN ≈ 5 BILLION YEARS"); labs[1].style.fontSize = "30px"; break; }
    // ------------------------------------------------ OUTRO
    case "earth_end": case "earth_end2": { show(earth.group); earth.spin(2.4 + t * 0.03); setSunDir(V3(0.6, 0.25, 0.8)); w.ambient.intensity = 0.05;
      const d = S.shot === "earth_end" ? lerp(3.3, 2.9, ease(k)) : lerp(2.9, 3.8, ease(k)); frame(V3(0, 0, 0), V3(-0.25, 0.15, 1), d, W * 0.5, H * 0.5); break; }
    case "bh_tease": { show(bh); bh.rotation.set(0.12, t * 0.05, 0); w.sunSprite.visible = false; w.sky.material.color.setRGB(0.35, 0.35, 0.38);
      const d = lerp(14, 10, ease(k)); look(V3(0, 1.0, d), V3(0, 0, 0), 40); bh.userData.arc.lookAt(w.cam.position); bh.userData.ring.lookAt(w.cam.position); break; }
  }
  if (S.shot !== "bh_tease") w.sky.material.color.setRGB(0.55, 0.55, 0.594);
  w.draw();
}
await run(w, render);
