// Shared realistic-space toolkit for the True Scale 3D Shorts (Three.js r170, HyperFrames seek-driven).
import * as THREE from "./three.module.min.js";
export { THREE };
export const W = 1920, H = 1080;

export function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 4);
export const easeIn = (x) => Math.pow(clamp(x), 3);
export const lerp = (a, b, t) => a + (b - a) * t;
export const loglerp = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const LOGV = { pv: "#include <common>\n#include <logdepthbuf_pars_vertex>\n", v: "#include <logdepthbuf_vertex>\n",
  pf: "#include <common>\n#include <logdepthbuf_pars_fragment>\n", f: "#include <logdepthbuf_fragment>\n",
  out: "#include <tonemapping_fragment>\n#include <colorspace_fragment>\n" };

function glowTexture(stops) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function createWorld({ fov = 40, sun = [1, 0.25, 0.55], textures = [], exposure = 1.05, skyDim = 0.55 } = {}) {
  const canvas = document.getElementById("gl");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.autoClear = false;

  const loader = new THREE.TextureLoader();
  const T = {};
  await Promise.all(["milkyway.jpg", ...textures].map(async (f) => {
    const t = await loader.loadAsync("assets/tex/" + f);
    if (!/clouds|spec/.test(f)) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; T[f.replace(".jpg", "")] = t; }));

  const SUN = new THREE.Vector3(...sun).normalize();
  const glow = glowTexture([[0, "rgba(255,250,235,1)"], [0.08, "rgba(255,235,200,0.9)"], [0.3, "rgba(255,190,120,0.18)"], [1, "rgba(0,0,0,0)"]]);
  const softGlow = glowTexture([[0, "rgba(255,255,255,1)"], [0.25, "rgba(255,255,255,0.35)"], [1, "rgba(255,255,255,0)"]]);

  // background (rotation-only camera)
  const bg = new THREE.Scene(), bgCam = new THREE.PerspectiveCamera(fov, W / H, 0.1, 1000);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 64, 32),
    new THREE.MeshBasicMaterial({ map: T.milkyway, side: THREE.BackSide, color: new THREE.Color(skyDim, skyDim, skyDim * 1.08) }));
  sky.rotation.set(0.5, 2.2, 0.3); bg.add(sky);
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sunSprite.position.copy(SUN).multiplyScalar(400); sunSprite.scale.setScalar(140); bg.add(sunSprite);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.01, 100);
  const ambient = new THREE.AmbientLight(0x223344, 0.12); scene.add(ambient);
  const sunLight = new THREE.DirectionalLight(0xfff4e6, 3.2); sunLight.position.copy(SUN); scene.add(sunLight);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(bg, 0, 0.1, 1000).texture;

  const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const ppuAt = (dist) => H / (2 * dist * tanH);
  // frame `target` from direction `dir` at `dist`, so it lands at screen y = screenY
  function place(target, dir, dist, screenY = 540, roll = 0) {
    const dy = (screenY - H / 2) / ppuAt(dist);
    const d = dir.clone().normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, d).normalize();
    const camUp = new THREE.Vector3().crossVectors(d, right).normalize();
    const p = target.clone().add(d.multiplyScalar(dist)).add(camUp.clone().multiplyScalar(dy));
    cam.position.copy(p); cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(target.clone().add(camUp.multiplyScalar(dy)));
    cam.near = Math.max(1e-4, dist * 0.002); cam.far = dist * 80 + 1e7; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    return ppuAt(dist);
  }
  const proj = (p) => { const q = p.clone().project(cam); return [(q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H, q.z]; };
  // world point on the ray through screen (sx, sy), `dist` from the camera
  const unproj = (sx, sy, dist) => { const d = new THREE.Vector3(sx / W * 2 - 1, -(sy / H * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize();
    return cam.position.clone().add(d.multiplyScalar(dist)); };

  let extraBg = null;
  function draw() {
    bgCam.quaternion.copy(cam.quaternion); bgCam.updateMatrixWorld();
    renderer.clear();
    renderer.render(extraBg || bg, bgCam);
    renderer.clearDepth(); renderer.render(scene, cam);
  }
  return { THREE, renderer, scene, cam, bg, bgCam, sky, sunSprite, sunLight, ambient, SUN, T, glow, softGlow, env, place, proj, unproj, ppuAt, draw,
    setBg(s) { extraBg = s; } };
}

// ---------------------------------------------------------------- Earth
export function makeEarth(w) {
  const { T, SUN } = w;
  const uniforms = { day: { value: T.earth_day }, night: { value: T.earth_night }, spec: { value: T.earth_spec }, sunDir: { value: SUN },
    lights: { value: 1 }, cut: { value: 0 }, green: { value: 0 }, aurora: { value: 0 }, time: { value: 0 }, nightBoost: { value: 1 }, dayAmb: { value: 0.05 } };
  const mat = new THREE.ShaderMaterial({ uniforms,
    vertexShader: LOGV.pv + `varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vO;
      void main(){ vUv = uv; vO = normal; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;\n` + LOGV.v + `}`,
    fragmentShader: LOGV.pf + `uniform sampler2D day, night, spec; uniform vec3 sunDir; uniform float lights, cut, green, aurora, time, nightBoost, dayAmb;
      varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vO;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
      void main(){\n` + LOGV.f + `
        vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
        float d = dot(n, sunDir); float lit = smoothstep(-0.12, 0.22, d);
        float s = texture2D(spec, vUv).r; float land = 1.0 - smoothstep(0.2, 0.6, s);
        vec3 dc = texture2D(day, vUv).rgb;
        dc = mix(dc, dc * vec3(0.62, 1.12, 0.55) + vec3(0.0, 0.025, 0.0), green * land);
        vec3 dayC = dc * (dayAmb + 1.55 * max(d, 0.0));
        float region = vn(vUv * vec2(60.0, 30.0)) * 0.7 + vn(vUv * vec2(240.0, 120.0)) * 0.3;
        float on = lights * smoothstep(cut - 0.04, cut + 0.04, region);
        vec3 nightC = texture2D(night, vUv).rgb * vec3(1.6, 1.25, 0.8) * (1.0 - lit) * 1.4 * on * nightBoost;
        vec3 h = normalize(sunDir + v);
        vec3 glint = vec3(1.0, 0.92, 0.8) * pow(max(dot(n, h), 0.0), 140.0) * s * 0.45 * lit;
        float fr = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 3.0);
        vec3 rim = vec3(0.3, 0.6, 1.0) * fr * (0.15 + 0.85 * lit) * 1.1;
        // aurora ovals around both magnetic poles, night side only
        float lat = asin(clamp(vO.y, -1.0, 1.0)); float lon = atan(vO.z, vO.x);
        float band = exp(-pow((abs(lat) - 1.16) / 0.055, 2.0));
        float curt = 0.55 + 0.45 * sin(lon * 9.0 + time * 1.7 + sin(lon * 23.0 - time) * 1.5);
        vec3 aur = vec3(0.15, 1.0, 0.45) * band * curt * aurora * (1.0 - lit * 0.85) * 2.2
                 + vec3(0.7, 0.2, 0.9) * exp(-pow((abs(lat) - 1.22) / 0.04, 2.0)) * aurora * (1.0 - lit) * 0.7;
        gl_FragColor = vec4(dayC + nightC + glint + rim + aur, 1.0);\n` + LOGV.out + `}`,
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 80), mat);
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.008, 128, 64),
    new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: T.earth_clouds, transparent: true, depthWrite: false, roughness: 1, metalness: 0 }));
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.06, 96, 48), new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: SUN } }, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: LOGV.pv + `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal);
      vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOGV.v + `}`,
    fragmentShader: LOGV.pf + `uniform vec3 sunDir; varying vec3 vN; varying vec3 vW; void main(){\n` + LOGV.f + `
      vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN);
      float i = pow(clamp(1.0 - abs(dot(n, v)), 0.0, 1.0), 2.2);
      float l = 0.25 + 0.75 * smoothstep(-0.3, 0.5, dot(n, sunDir));
      float fade = smoothstep(0.0, 0.35, abs(dot(n, v)));
      gl_FragColor = vec4(vec3(0.3, 0.6, 1.0) * i * l * fade * 1.6, 1.0); }`,
  }));
  const group = new THREE.Group(); const tilt = new THREE.Group(); tilt.rotation.z = 0.41;
  tilt.add(earth, clouds); group.add(tilt, atmo); w.scene.add(group);
  return { group, earth, clouds, atmo, uniforms,
    spin(a) { earth.rotation.y = a; clouds.rotation.y = a * 1.04 + 0.2; },
    // world direction (from Earth centre) of a lat/lon in degrees, given current spin
    dirOf(latDeg, lonDeg) { const la = THREE.MathUtils.degToRad(latDeg), lo = THREE.MathUtils.degToRad(lonDeg);
      // SphereGeometry: u = 0 at -x, longitude 180°W; position.x = -cos(phi) sin(theta)
      const phi = (lo + Math.PI), theta = Math.PI / 2 - la;
      const p = new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
      earth.updateMatrixWorld(true); return p.applyMatrix4(new THREE.Matrix4().extractRotation(earth.matrixWorld)).normalize(); },
  };
}

export function makeMoon(w) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64),
    new THREE.MeshStandardMaterial({ map: w.T.moon, bumpMap: w.T.moon, bumpScale: 2.5, roughness: 1, metalness: 0 }));
  w.scene.add(m); return m;
}

export function makePlanet(w, texName, { emissive = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64),
    new THREE.MeshStandardMaterial({ map: w.T[texName], roughness: 1, metalness: 0 }));
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.03, 64, 32), new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: w.SUN }, col: { value: new THREE.Color(0.35, 0.55, 1.0) } }, side: THREE.BackSide, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: LOGV.pv + `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal);
      vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOGV.v + `}`,
    fragmentShader: LOGV.pf + `uniform vec3 sunDir; uniform vec3 col; varying vec3 vN; varying vec3 vW; void main(){\n` + LOGV.f + `
      vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN);
      float i = pow(clamp(1.0 - abs(dot(n, v)), 0.0, 1.0), 2.5) * smoothstep(0.0, 0.3, abs(dot(n, v)));
      gl_FragColor = vec4(col * i * (0.02 + 0.98 * smoothstep(-0.1, 0.55, dot(n, sunDir))) * 1.2, 1.0); }`,
  }));
  m.add(atmo); w.scene.add(m); return m;
}

// ---------------------------------------------------------------- Sun (photosphere + spots + corona)
export function makeSun(w, { spots = [] } = {}) {
  const N = 6;
  const sd = [], sr = [];
  for (let i = 0; i < N; i++) { const s = spots[i]; sd.push(s ? s[0].clone().normalize() : new THREE.Vector3(0, -1, 0)); sr.push(s ? s[1] : 0); }
  const uniforms = { map: { value: w.T.sun }, time: { value: 0 }, spotDir: { value: sd }, spotR: { value: sr }, bright: { value: 1 }, heat: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms,
    vertexShader: LOGV.pv + `varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vO;
      void main(){ vUv = uv; vO = normal; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;\n` + LOGV.v + `}`,
    fragmentShader: LOGV.pf + `uniform sampler2D map; uniform float time, bright, heat; uniform vec3 spotDir[${N}]; uniform float spotR[${N}];
      varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vO;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
      void main(){\n` + LOGV.f + `
        vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW); float mu = clamp(dot(n, v), 0.0, 1.0);
        vec3 c1 = texture2D(map, vUv + vec2(time * 0.0012, 0.0)).rgb;
        vec3 c2 = texture2D(map, vUv * 2.3 + vec2(-time * 0.0009, time * 0.0007)).rgb;
        float g = dot(c1 * 0.6 + c2 * 0.4, vec3(0.333));
        float limb = 0.28 + 0.72 * pow(mu, 0.55);
        vec3 base = mix(vec3(1.0, 0.42, 0.06), vec3(1.0, 0.86, 0.55), smoothstep(0.25, 0.85, g * limb * 1.25));
        float I = (0.55 + 0.9 * g) * limb;
        // sunspots: dark umbra, streaky penumbra, ragged edge
        float spot = 1.0;
        for (int k = 0; k < ${N}; k++) {
          if (spotR[k] <= 0.0) continue;
          vec3 sdn = spotDir[k]; float ang = acos(clamp(dot(normalize(vO), sdn), -1.0, 1.0));
          vec3 t1 = normalize(cross(sdn, abs(sdn.y) < 0.9 ? vec3(0,1,0) : vec3(1,0,0))); vec3 t2 = cross(sdn, t1);
          vec3 p = normalize(vO) - sdn * dot(normalize(vO), sdn); float th = atan(dot(p, t2), dot(p, t1));
          float rr = spotR[k] * (1.0 + 0.16 * sin(th * 3.0 + float(k)) + 0.08 * sin(th * 7.0 + 2.0 * float(k)) + 0.05 * (vn(vec2(th * 6.0, float(k) * 3.1)) - 0.5));
          float x = ang / rr;
          float fil = 0.75 + 0.25 * sin(th * 90.0 + vn(vec2(th * 20.0, x * 6.0)) * 6.0);
          float pen = mix(0.38 * fil, 1.0, smoothstep(0.92, 1.0, x));
          float um = mix(0.07, pen, smoothstep(0.38, 0.5, x * (1.0 + 0.1 * sin(th * 5.0))));
          spot = min(spot, um);
        }
        vec3 col = base * I * spot * 2.4 * bright;
        col = mix(col, vec3(1.0, 0.95, 0.85) * 4.0, heat);
        gl_FragColor = vec4(col, 1.0);\n` + LOGV.out + `}`,
  });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), mat);
  const coronaTex = glowTexture([[0, "rgba(255,240,200,1)"], [0.42, "rgba(255,200,120,0.9)"], [0.5, "rgba(255,170,80,0.35)"], [0.65, "rgba(255,140,60,0.10)"], [1, "rgba(0,0,0,0)"]]);
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: coronaTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  corona.scale.setScalar(4.2); sun.add(corona);
  w.scene.add(sun);
  return { mesh: sun, uniforms, corona,
    spotWorld(i) { sun.updateMatrixWorld(true); return sd[i].clone().applyMatrix4(new THREE.Matrix4().extractRotation(sun.matrixWorld)).normalize(); } };
}

// ---------------------------------------------------------------- asteroid
export function makeRock(w, seed = 2026, { sx = 1.22, sy = 0.85, sz = 0.88, craters = 24, color = 0xb8a690 } = {}) {
  const rnd = mulberry32(seed);
  const P = []; for (let i = 0; i < craters; i++) P.push([new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(), 0.08 + rnd() * 0.22, 1 + rnd() * 5]);
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6];
  const g = new THREE.IcosahedronGeometry(1, 64); const pos = g.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize(); let r = 1;
    for (const [c, a, f] of P) r -= a * 0.35 * Math.pow(Math.max(0, v.dot(c) - (1 - 0.02 * f)) * (1 / (0.02 * f)), 2) * 0.6;
    for (let k = 1; k <= 4; k++) r += Math.sin(v.x * 3.1 * k + ph[0] * k) * Math.sin(v.y * 2.7 * k + ph[1] * k) * Math.sin(v.z * 3.3 * k + ph[2]) * 0.07 / k;
    pos.setXYZ(i, v.x * r * sx, v.y * r * sy, v.z * r * sz);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: w.T.moon, bumpMap: w.T.moon, bumpScale: 3, color, roughness: 0.97, metalness: 0 }));
  w.scene.add(m); return m;
}

export function makeGlow(w, color = 0xffe9c0, tex) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex || w.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color }));
  w.scene.add(s); return s;
}

// a thin glowing line (tube) along points, revealed with drawRange
export function makeTrail(w, pts, radius, color = 0xffd60a, opacity = 0.9, segs = 800) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 8, false),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  w.scene.add(m); const count = m.geometry.index.count;
  m.reveal = (f) => m.geometry.setDrawRange(0, Math.floor(clamp(f) * count / 3) * 3);
  m.curve = curve; return m;
}

// ---------------------------------------------------------------- Voyager-style probe (metres)
export function makeProbe(w) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.45, metalness: 0.15, envMap: w.env, envMapIntensity: 0.6, side: THREE.DoubleSide });
  const foil = new THREE.MeshStandardMaterial({ color: 0x9a7a3a, roughness: 0.28, metalness: 0.9, envMap: w.env, envMapIntensity: 1.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.6, metalness: 0.6, envMap: w.env });
  const metal = new THREE.MeshStandardMaterial({ color: 0xb0b0b8, roughness: 0.35, metalness: 0.85, envMap: w.env, envMapIntensity: 1 });
  // dish: paraboloid 3.66 m wide, opening toward +z
  const prof = []; for (let i = 0; i <= 40; i++) { const r = 1.83 * i / 40; prof.push(new THREE.Vector2(r, r * r / (4 * 1.6))); }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), white); dish.rotation.x = -Math.PI / 2; dish.position.z = 0.1; g.add(dish);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.83, 0.03, 8, 96), metal); rim.position.z = 0.1 + 1.83 * 1.83 / 6.4; g.add(rim);
  // feed + struts
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.35, 16), dark); feed.rotation.x = Math.PI / 2; feed.position.z = 1.45; g.add(feed);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.75, 6), metal);
    const p0 = new THREE.Vector3(Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0.1 + 1.6 * 1.6 / 6.4), p1 = new THREE.Vector3(0, 0, 1.3);
    s.position.copy(p0).add(p1).multiplyScalar(0.5); s.lookAt(p1); s.rotateX(Math.PI / 2); g.add(s); }
  // bus (decagon) behind the dish
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.47, 10), foil); bus.rotation.x = Math.PI / 2; bus.position.z = -0.3; g.add(bus);
  const busTop = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 10), dark); busTop.rotation.x = Math.PI / 2; busTop.position.z = -0.65; g.add(busTop);
  // RTG boom (-x) with three finned generators
  const rtgBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 8), metal); rtgBoom.rotation.z = Math.PI / 2; rtgBoom.position.set(-2.1, -0.2, -0.35); g.add(rtgBoom);
  for (let i = 0; i < 3; i++) { const r = new THREE.Group(); r.position.set(-2.2 - i * 0.55, -0.2, -0.35);
    r.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 16), dark));
    for (let f = 0; f < 6; f++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.48, 0.42), dark); fin.rotation.y = f * Math.PI / 6; r.add(fin); }
    r.rotation.z = Math.PI / 2; g.add(r); }
  // science boom (+x) with instrument platform
  const sciBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 8), metal); sciBoom.rotation.z = Math.PI / 2; sciBoom.position.set(2.0, -0.1, -0.35); g.add(sciBoom);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.45), foil); plat.position.set(3.15, -0.1, -0.35); g.add(plat);
  const camA = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 16), dark); camA.rotation.x = Math.PI / 2; camA.position.set(3.15, 0.18, -0.05); g.add(camA);
  const camB = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.7, 16), white); camB.rotation.x = Math.PI / 2; camB.position.set(3.4, -0.12, 0.0); g.add(camB);
  // magnetometer boom (long, thin, up and back)
  const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 9, 6), metal); mag.position.set(0.6, 4.9, -0.45); mag.rotation.z = -0.12; g.add(mag);
  // plasma-wave antennas
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 6, 4), metal); a.position.set(s * 1.8, -2.6, -0.5); a.rotation.z = s * 0.6; g.add(a); }
  w.scene.add(g); return g;
}

// ---------------------------------------------------------------- titles helper (CSS blur-in, used by every video)
export function bindDom(ids) { const o = {}; ids.forEach((i) => (o[i] = document.getElementById(i))); return o; }

// boot: hook the seek event, precompile, then tell HyperFrames the scene is ready
export async function run(w, render) {
  window.addEventListener("hf-seek", (e) => render(e.detail.time));
  render(0);
  await w.renderer.compileAsync(w.scene, w.cam); await w.renderer.compileAsync(w.bg, w.bgCam);
  render(0); const px = new Uint8Array(4); w.renderer.getContext().readPixels(0, 0, 1, 1, 0x1908, 0x1401, px);
  window.__render3d = render; window.__threeReady();
}
// which shot are we in: returns [index, localTime, duration, k]
export function shot(C, t) { let i = 0; for (let j = 0; j < C.length - 1; j++) if (t >= C[j]) i = j; const d = C[i + 1] - C[i]; return [i, t - C[i], d, (t - C[i]) / d]; }
