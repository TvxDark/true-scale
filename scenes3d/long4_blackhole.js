// LONG #4: What if you fell into a black hole?   1920x1080, seek-driven (HyperFrames).
// Black-hole shots are ray-traced: each pixel's light ray is bent with the Schwarzschild photon equation (units: r_s = 1),
// crossing a thin accretion disc (Doppler beaming + gravitational redshift) or escaping to a lensed starfield.
import { THREE, createWorld, makeEarth, makeSun, makeTrail, run, clamp, ease, easeOut, easeIn, lerp, loglerp, V3, W, H, mulberry32 } from "./lib/space.js";
import { makeAstronaut } from "./lib/astro.js";
import { makeEnv } from "./lib/surface.js";

const SH = window.__SHOTS;
const $ = (id) => document.getElementById(id);
const w = await createWorld({ textures: ["earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "sun.jpg", "moon.jpg"], exposure: 1.05 });
const R = w.renderer; const SUN0 = w.SUN.clone();
w.T.milkyway.generateMipmaps = false; w.T.milkyway.minFilter = THREE.LinearFilter; w.T.milkyway.needsUpdate = true;

// ================================================================ ray-traced black hole (fullscreen pass, rendered at reduced resolution)
const bhU = { camPos: { value: V3(0, 0, 30) }, basis: { value: new THREE.Matrix3() }, tanH: { value: Math.tan(THREE.MathUtils.degToRad(20)) }, aspect: { value: W / H },
  disk: { value: 1 }, diskB: { value: 1 }, rIn: { value: 3 }, rOut: { value: 14 }, time: { value: 0 }, bg: { value: w.T.milkyway }, bgB: { value: 0.55 }, stars: { value: 1 },
  inside: { value: 0 }, inR: { value: 0.6 }, tint: { value: new THREE.Vector3(1, 1, 1) }, flare: { value: 0 }, fade: { value: 1 }, swirl: { value: 1 }, exposure: { value: 1.25 }, pixAng: { value: 0.0005 } };
const bhMat = new THREE.ShaderMaterial({ uniforms: bhU, depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `precision highp float; varying vec2 vUv;
    uniform vec3 camPos, tint; uniform mat3 basis; uniform float tanH, aspect, disk, diskB, rIn, rOut, time, bgB, stars, inside, inR, flare, fade, swirl, exposure, pixAng; uniform sampler2D bg;
    float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y), mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
    vec3 sky(vec3 d, float fp){
      float u = atan(d.z, d.x) / 6.2831853 + 0.5, v = acos(clamp(d.y, -1.0, 1.0)) / 3.14159265;
      vec3 c = textureLod(bg, vec2(u, 1.0 - v), 0.0).rgb * bgB;
      vec3 q = d * 420.0; vec3 cell = floor(q); float s = h31(cell);
      if (s > 0.9965) { vec3 fq = fract(q) - 0.5; float sg = max(0.0125, pow(0.75 * fp * 420.0, 2.0)); float b = exp(-dot(fq, fq) * 0.5 / sg) * (0.0125 / sg) * (0.6 + 3.0 * (s - 0.9965) / 0.0035);
        c += b * mix(vec3(0.65, 0.78, 1.0), vec3(1.0, 0.85, 0.65), h31(cell + 3.1)) * stars; }
      return c;
    }
    vec4 diskCol(vec3 q, vec3 vr, float fw){
      float r = length(q.xz); float x = (r - rIn) / (rOut - rIn);
      float ang = atan(q.z, q.x); float om = sqrt(0.5 / (r * r * r));
      float a2 = ang + om * time * 2.4 * swirl; float lr = log(r);
      // gas streaks stretched along the orbits (as in NASA Goddard's 2019 visualisation); detail too fine for a pixel fades out
      float fA = 1.0 - smoothstep(0.2, 0.5, fw * 30.0 / (6.2831 * r)), fB = 1.0 - smoothstep(0.2, 0.5, fw * 63.0 / (6.2831 * r));
      vec3 P = vec3(cos(a2) * 2.2, sin(a2) * 2.2, lr * 30.0);
      float gn = 0.5 + fA * 0.6 * (vn3(P) - 0.5) + fB * 0.4 * (vn3(P * vec3(2.0, 2.0, 2.1) + 3.7) - 0.5);
      float st = (0.62 + 0.8 * gn) * (1.0 + 0.12 * sin(2.0 * a2 + 5.0 * lr));
      float I = pow(rIn / r, 1.6) * smoothstep(0.0, 0.04, x) * (1.0 - smoothstep(0.55, 1.0, x)) * st;
      vec3 vg = sqrt(0.5 / r) * normalize(vec3(-q.z, 0.0, q.x)); vec3 n = -normalize(vr);
      float b2 = dot(vg, vg); float D = sqrt(1.0 - b2) / (1.0 - dot(vg, n)); float g = sqrt(max(0.0, 1.0 - 1.0 / r));
      float k = D * g; I *= pow(k, 3.0);
      float T = clamp(pow(rIn / r, 0.75) * k, 0.0, 2.0);
      vec3 c = mix(vec3(1.0, 0.32, 0.05), vec3(1.0, 0.72, 0.38), smoothstep(0.25, 0.8, T)); c = mix(c, vec3(1.0, 0.95, 0.88), smoothstep(0.85, 1.5, T));
      return vec4(c * tint * I * 2.6 * diskB * (1.0 + flare), clamp(I * 1.3, 0.0, 0.97));
    }
    void main(){
      vec2 uv = vUv * 2.0 - 1.0; vec3 dir = normalize(basis * vec3(uv.x * tanH * aspect, uv.y * tanH, -1.0));
      vec3 col = vec3(0.0);
      if (inside > 0.5) {               // inside the horizon: the outside universe is a shrinking circle of light behind/above you
        vec3 ov = normalize(camPos); float ca = dot(dir, ov); float ang = acos(clamp(ca, -1.0, 1.0));
        float m = 1.0 - smoothstep(inR * 0.85, inR, ang);
        vec3 wd = normalize(mix(dir, ov, 0.35 * (1.0 - ang / max(inR, 0.01))));
        col = sky(wd, pixAng) * m * (1.6 + 1.5 * (1.0 - ang / max(inR, 0.01))) + vec3(0.06, 0.01, 0.0) * (1.0 - m) * (0.5 + 0.5 * ca);
      } else {
        vec3 p = camPos, v = dir; vec3 hv = cross(p, v); float h2 = dot(hv, hv);
        float alpha = 1.0; bool hit = false; float r0 = length(camPos); float L = 0.0;
        for (int i = 0; i < 190; i++) {
          float r = length(p);
          if (r > max(r0 + 2.0, 30.0) && dot(p, v) > 0.0) break;
          float dt = clamp(0.07 * (r - 0.6), 0.008, 2.5);
          vec3 a = -1.5 * h2 * p / pow(r, 5.0);
          vec3 pn = p + v * dt; v += a * dt; L += dt;
          if (disk > 0.0 && p.y * pn.y < 0.0) {
            vec3 q = mix(p, pn, p.y / (p.y - pn.y)); float rq = length(q.xz);
            if (rq > rIn && rq < rOut) { vec4 dc = diskCol(q, v, pixAng * L / max(abs(normalize(v).y), 0.08)); col += alpha * dc.rgb * disk; alpha *= 1.0 - dc.a * disk; }
          }
          p = pn;
          if (length(p) < 1.0) { hit = true; break; }
          if (alpha < 0.02) break;
        }
        if (!hit) col += alpha * sky(normalize(v), pixAng);
      }
      col *= fade;
      col = 1.0 - exp(-col * exposure);
      float lu = dot(col, vec3(0.299, 0.587, 0.114)); col = clamp(mix(vec3(lu), col, 1.6), 0.0, 1.0);   // tone mapping washes the disc to beige: restore its colour
      gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
    }` });
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const bhScene = new THREE.Scene(); bhScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bhMat));
const RTS = { hi: new THREE.WebGLRenderTarget(2880, 1620), eht: new THREE.WebGLRenderTarget(150, 84), lo: new THREE.WebGLRenderTarget(1920, 1080) };
Object.values(RTS).forEach((t) => { t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; });
const blitU = { tex: { value: null }, eht: { value: 0 }, px: { value: new THREE.Vector2(1 / 1920, 1 / 1080) } };
const blitScene = new THREE.Scene(); blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: blitU, depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `uniform sampler2D tex; uniform float eht; varying vec2 vUv; uniform vec2 px; void main(){ vec3 c = 0.25 * (texture2D(tex, vUv + px * vec2(-0.25, -0.25)).rgb + texture2D(tex, vUv + px * vec2(0.25, -0.25)).rgb + texture2D(tex, vUv + px * vec2(-0.25, 0.25)).rgb + texture2D(tex, vUv + px * vec2(0.25, 0.25)).rgb);
    if (eht > 0.5) { vec3 s = vec3(0.0); for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) s += texture2D(tex, vUv + vec2(float(i), float(j)) * vec2(0.0045, 0.008)).rgb; c = s / 25.0;
      float l = dot(c, vec3(0.3, 0.5, 0.2)); c = mix(vec3(0.0), vec3(1.0, 0.55, 0.12), smoothstep(0.02, 0.5, l)) + vec3(1.0, 0.9, 0.6) * smoothstep(0.5, 0.95, l); }
    gl_FragColor = vec4(c, 1.0); }` })));
let BH = null;   // per-frame: { rt } when the ray-traced view is on
function bhView(camPos, target, fov = 40, opts = {}, up = V3(0, 1, 0)) {
  w.cam.position.copy(camPos); w.cam.up.copy(up); w.cam.lookAt(target); w.cam.fov = fov; w.cam.near = 0.01; w.cam.far = 5000; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
  bhU.camPos.value.copy(camPos); bhU.basis.value.setFromMatrix4(w.cam.matrixWorld); bhU.tanH.value = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const d = { disk: 1, diskB: 1, rIn: 3, rOut: 14, bgB: 0.55, stars: 1, inside: 0, inR: 0.6, tint: [1, 1, 1], flare: 0, fade: 1, swirl: 1, exposure: 1.25, ...opts };
  for (const k of ["disk", "diskB", "rIn", "rOut", "bgB", "stars", "inside", "inR", "flare", "fade", "swirl", "exposure"]) bhU[k].value = d[k];
  bhU.tint.value.set(...d.tint); BH = { rt: RTS[d.res || "hi"], eht: d.res === "eht" }; bhU.pixAng.value = 2 * bhU.tanH.value / BH.rt.height;
}

// ================================================================ scene objects (world units vary by shot; noted inline)
const glowSprite = (color, op = 1, tex = w.glow) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); w.scene.add(s); return s; };
const earth = makeEarth(w);
const sun = makeSun(w, { spots: [[V3(0.3, 0.25, 1), 0.05], [V3(-0.2, -0.3, 1), 0.04]] });
// a big star (MeshBasic with the sun texture, tinted)
const star = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.MeshBasicMaterial({ map: w.T.sun, color: 0xbfd4ff })); w.scene.add(star);
const starGlow = glowSprite(0x9fc0ff, 0.9); const flash = glowSprite(0xffffff, 1); const coreGlow = glowSprite(0xfff2d0, 1);
// supernova shell (particles)
const NOVA = 9000; const novaDir = new Float32Array(NOVA * 3), novaPos = new Float32Array(NOVA * 3), novaSp = new Float32Array(NOVA);
{ const r = mulberry32(11); for (let i = 0; i < NOVA; i++) { const u = r() * 2 - 1, t = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); novaDir.set([s * Math.cos(t), u, s * Math.sin(t)], i * 3); novaSp[i] = 0.6 + 0.4 * r() * (r() < 0.3 ? 1.4 : 1); } }
const novaGeo = new THREE.BufferGeometry(); novaGeo.setAttribute("position", new THREE.BufferAttribute(novaPos, 3));
const nova = new THREE.Points(novaGeo, new THREE.PointsMaterial({ color: 0xffc890, size: 0.22, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: w.glow }));
nova.frustumCulled = false; w.scene.add(nova);
function setNova(R0, op, col = 0xffc890) { nova.visible = op > 0; nova.material.opacity = op; nova.material.color.set(col);
  for (let i = 0; i < NOVA; i++) { const s = R0 * novaSp[i]; novaPos[i * 3] = novaDir[i * 3] * s; novaPos[i * 3 + 1] = novaDir[i * 3 + 1] * s; novaPos[i * 3 + 2] = novaDir[i * 3 + 2] * s; }
  novaGeo.attributes.position.needsUpdate = true; }
// small black hole "token" for schematics (black sphere + photon ring + soft glow)
function bhToken(c = 0xffb060) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.16, 96), new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 })); gl.scale.setScalar(5);
  g.add(gl, b, ring); g.userData = { ring, gl }; w.scene.add(g); return g; }
const tokA = bhToken(), tokB = bhToken(), tokC = bhToken(0xff8a50);
const faceCam = (g) => g.userData.ring.quaternion.copy(w.cam.quaternion);
// neutron star
const ns = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: 0xcfe0ff })); w.scene.add(ns); const nsGlow = glowSprite(0x9fc8ff, 1);
const beams = new THREE.Group(); w.scene.add(beams);
for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  c.position.y = s * 4.5; c.rotation.z = s > 0 ? Math.PI : 0; beams.add(c); }
// jets for the quasar
const jets = new THREE.Group(); w.scene.add(jets);
for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 2.2, 60, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  c.position.y = s * 31; c.rotation.z = s > 0 ? 0 : Math.PI; jets.add(c); }

// "you": the astronaut (shared realistic rig: layered suit, PLSS, gold visor, gloved hands; posed by IK)
const ASTRO = makeAstronaut(w, { env: makeEnv(w, [0.03, 0.03, 0.045], [0.01, 0.01, 0.012], V3(0.4, 0.5, 1), [5, 4.6, 4.2]) });
const you = new THREE.Group(); w.scene.add(you); you.add(ASTRO.root); ASTRO.root.position.y = -0.15;
const suitMat = ASTRO.materials.suit; const SUIT0 = suitMat.color.clone();
const youMats = []; ASTRO.root.traverse((o) => { if (o.material && !youMats.includes(o.material)) youMats.push(o.material); });
const EM0 = youMats.map((m) => (m.emissive ? m.emissive.clone() : null));
function youLook({ col = null, em = null, op = 1 } = {}) { if (col) suitMat.color.copy(col);
  youMats.forEach((m, j) => { if (m.emissive) m.emissive.copy(em || EM0[j]); m.transparent = op < 1; m.opacity = op; m.depthWrite = op >= 1; }); }
// drifting in free fall: limbs loose, slow breathing sway
function floatPose(t) { const a = Math.sin(t * 0.9), b = Math.sin(t * 0.7 + 1);
  ASTRO.pose({ pelvisPos: V3(0, 0, 0), yaw: 0, lean: 0.22, feet: { [-1]: { p: V3(-0.17, -0.9, 0.12 + 0.05 * a), pitch: -0.4 }, [1]: { p: V3(0.2, -0.86, -0.05 - 0.05 * a), pitch: -0.5 } },
    arms: { [-1]: { fwd: 0.45 + 0.2 * b, out: 0.62, elbow: 0.8 }, [1]: { fwd: 0.15 - 0.2 * b, out: 0.7, elbow: 0.6 } } }); }
let curT = 0;
const youKey = new THREE.PointLight(0xffffff, 0, 30); w.scene.add(youKey);
// a stream of atoms (spaghettification)
const NST = 1600; const stPos = new Float32Array(NST * 3); const stGeo = new THREE.BufferGeometry(); stGeo.setAttribute("position", new THREE.BufferAttribute(stPos, 3));
const stream = new THREE.Points(stGeo, new THREE.PointsMaterial({ color: 0xffe0c0, size: 0.05, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: w.glow })); stream.frustumCulled = false; w.scene.add(stream);
const stR = mulberry32(3); const stBase = []; for (let i = 0; i < NST; i++) stBase.push([stR(), stR() - 0.5, stR() - 0.5]);

// galaxy (1 unit = 1,000 light-years)
const gal = new THREE.Group(); w.scene.add(gal);
{ const N = 120000, rnd = mulberry32(7), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  for (let i = 0; i < N; i++) { let x, y, z, c;
    if (i < N * 0.22) { const r = Math.abs(gauss()) * 4.2; const th = rnd() * Math.PI * 2; const ph = Math.acos(2 * rnd() - 1);
      x = r * Math.sin(ph) * Math.cos(th) * 1.6; z = r * Math.sin(ph) * Math.sin(th) * 0.8; y = r * Math.cos(ph) * 0.55; c = [1.0, 0.82, 0.55]; }
    else { const arm = Math.floor(rnd() * 4); const r = 4 + Math.pow(rnd(), 0.8) * 46; const th = arm * Math.PI / 2 + Math.log(r / 4) / 0.24 * 0.42 + gauss() * (0.16 + 3.0 / r);
      const sp = gauss() * (0.6 + r * 0.035); x = r * Math.cos(th) + sp * 0.6; z = r * Math.sin(th) + sp * 0.6; y = gauss() * 0.45 * (1 - r / 70);
      c = rnd() < 0.55 ? [0.62, 0.78, 1.0] : [1.0, 0.9, 0.78]; if (rnd() < 0.015) c = [1.0, 0.45, 0.62]; }
    pos.set([x, y, z], i * 3); const b = 0.45 + rnd() * 0.75; col.set([c[0] * b, c[1] * b, c[2] * b], i * 3); siz[i] = 0.6 + Math.pow(rnd(), 6) * 3.2; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("sz", new THREE.BufferAttribute(siz, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { k: { value: 1 }, op: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: `attribute float sz; uniform float k; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = clamp(sz * k * 300.0 / -mv.z, 1.0, 9.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float op; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = exp(-dot(d,d) * 18.0); gl_FragColor = vec4(vC * a * op * 0.55, 1.0); }` });
  gal.add(new THREE.Points(g, m)); gal.userData.mat = m;
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color: 0xffd9a0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0.8 })); core.scale.set(30, 30, 1); gal.add(core); }

// nearby stars that go dark (hook)
const NSTAR = 260; const hs = []; { const r = mulberry32(21); for (let i = 0; i < NSTAR; i++) { const s = glowSprite([0xffffff, 0xcfe0ff, 0xffe0b0, 0xffc0a0][i % 4], 1);
  s.position.set((r() - 0.5) * 120, (r() - 0.5) * 66, -40 - r() * 60); const k = 0.6 + Math.pow(r(), 5) * 4; s.scale.setScalar(k); s.userData = { k, off: r() }; hs.push(s); } }

// orbit schematic helpers
const orb = new THREE.Group(); w.scene.add(orb);
const circ = (r, n = 360, e = 0) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; const rr = e ? r * (1 - e * e) / (1 + e * Math.cos(a)) : r; p.push(V3(Math.cos(a) * rr, 0, Math.sin(a) * rr)); } return p; };
const ringOf = (r, c = 0x9fd8ff, op = 0.35, th = 0.05) => { const m = makeTrail(w, circ(r), th, c, op, 720); w.scene.remove(m); orb.add(m); return m; };
const earthOrbit = ringOf(20); const neptuneOrbit = ringOf(1, 0x9fd8ff, 0.9, 0.012);
const dot = (c, s) => { const d = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 12), new THREE.MeshBasicMaterial({ color: c })); orb.add(d); return d; };
const eDot = dot(0x6fa8ff, 0.8), sDot = dot(0xfff0b0, 0.35), sDot2 = dot(0xffd9a0, 0.3);
const sunBig = glowSprite(0xffe9b0, 1); sunBig.scale.setScalar(9);
// S-star orbits (schematic; S2: e = 0.88)
const sOrbits = []; const SPAR = [[9, 0.88, 0.3, 0.2, 16], [12, 0.6, 1.4, -0.4, 22], [7, 0.75, 2.6, 0.6, 9], [14, 0.4, 4.1, 0.1, 30], [10, 0.9, 5.2, -0.6, 14]];
for (const [a, e, rot, tilt] of SPAR) { const p = circ(a * (1 - e * e), 600, e).map((v) => v.applyAxisAngle(V3(0, 1, 0), rot).applyAxisAngle(V3(1, 0, 0), tilt)); const m = makeTrail(w, p, 0.05, 0x9fd8ff, 0.5, 900); w.scene.remove(m); orb.add(m); sOrbits.push(m); }
const sDots = SPAR.map(() => dot(0xcfe0ff, 0.35));
function kepler(a, e, rot, tilt, P, t) { let M = (t / P) * Math.PI * 2, E = M; for (let i = 0; i < 8; i++) E = M + e * Math.sin(E);
  const x = a * (Math.cos(E) - e), z = a * Math.sqrt(1 - e * e) * Math.sin(E); return V3(x, 0, z).applyAxisAngle(V3(0, 1, 0), rot).applyAxisAngle(V3(1, 0, 0), tilt); }
// light rays around a black hole, integrated with the same photon equation as the shader (units r_s = 1)
function photonPath(b, x0 = -40) { const p = V3(x0, b, 0), v = V3(1, 0, 0); const h2 = b * b; const pts = [p.clone()];
  for (let i = 0; i < 3000; i++) { const r = p.length(); if (r < 1.0) break; if (r > 45 && p.dot(v) > 0) break; const dt = Math.min(0.5, 0.05 * r);
    const a = p.clone().multiplyScalar(-1.5 * h2 / Math.pow(r, 5)); p.addScaledVector(v, dt); v.addScaledVector(a, dt); if (i % 3 === 0) pts.push(p.clone()); } pts.push(p.clone()); return pts; }
const rays = [1.2, 1.9, 2.4, 2.62, 2.75, 3.3, 4.5, 6.5].map((b, i) => { const pts = photonPath(b); const m = makeTrail(w, pts, 0.05, b < 2.6 ? 0xff5a3c : 0xffd60a, 0.95, Math.max(60, pts.length)); w.scene.remove(m); orb.add(m); return m; });
// gravitational-wave grid
const gridGeo = new THREE.PlaneGeometry(80, 80, 160, 160); gridGeo.rotateX(-Math.PI / 2); const grid0 = gridGeo.attributes.position.array.slice();
const grid = new THREE.Mesh(gridGeo, new THREE.MeshBasicMaterial({ color: 0x4a8acc, wireframe: true, transparent: true, opacity: 0.35 })); w.scene.add(grid);
function setGrid(t, amp, ph, holes = []) { const p = gridGeo.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) { const x = grid0[i], z = grid0[i + 2], r = Math.hypot(x, z); let y = 0;
    for (const [hx, hz, m] of holes) y -= m / (Math.hypot(x - hx, z - hz) + 1.2);
    y += amp * Math.sin(2 * Math.atan2(z, x) - r * 0.55 + ph) * Math.exp(-r * 0.02) * clamp((r - 2) / 4); p[i + 1] = y; }
  gridGeo.attributes.position.needsUpdate = true; }
// stream of gas from the companion star (Cygnus X-1)
const gasStream = makeTrail(w, [V3(9, 0.5, -2), V3(6, 0.3, 1), V3(3.5, 0.1, 3), V3(1.5, 0, 3.6), V3(-1, 0, 3.2)], 0.12, 0x9fc8ff, 0.7, 200);
// wormhole tunnel
const tunTex = (() => { const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d"); g.fillStyle = "#02030a"; g.fillRect(0, 0, 512, 512); const rr = mulberry32(77);
  for (let i = 0; i < 520; i++) { const x = rr() * 512, y = rr() * 512, L = 20 + rr() * 140, hue = 190 + rr() * 90; g.strokeStyle = `hsla(${hue},80%,${50 + rr() * 25}%,${0.1 + rr() * 0.45})`; g.lineWidth = 0.6 + rr() * 1.8;
    for (const oy of [0, -512]) { g.beginPath(); g.moveTo(x, y + oy); g.lineTo(x, y + oy + L); g.stroke(); } }   // drawn twice so the texture wraps without a gap
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + rr() * 0.6})`; g.fillRect(rr() * 512, rr() * 512, 1.5, 1.5 + rr() * 6); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 18); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 400, 64, 40, true), new THREE.MeshBasicMaterial({ map: tunTex, side: THREE.BackSide, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
tunnel.rotation.x = Math.PI / 2; tunnel.position.z = -203; w.scene.add(tunnel);   // starts 3 m ahead: no smeared bars at the screen edges
// information bits (paradox)
const bits = []; for (let i = 0; i < 24; i++) { const el = document.createElement("div"); bits.push(el); }

// ================================================================ helpers
const labs = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => $("lab" + i));
function label(el, pos, op, dy, text, dx = 0) { const [x, y, z] = w.proj(pos); el.style.opacity = z < 1 ? op : 0; if (text != null) el.textContent = text;
  el.style.transform = `translate(${x - el.offsetWidth / 2 + dx}px, ${y - dy - 20}px)`; }
const labAt = (el, x, y, op, text, size, color) => { el.style.opacity = op; if (text != null) el.textContent = text; if (size) el.style.fontSize = size; if (color) el.style.color = color;
  el.style.transform = `translate(${x - el.offsetWidth / 2}px, ${y - 20}px)`; };
function setSunDir(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function look(pos, target, fov = 40, up = V3(0, 1, 0)) {
  w.cam.position.copy(pos); w.cam.up.copy(up); w.cam.lookAt(target); w.cam.fov = fov; const d = pos.distanceTo(target);
  w.cam.near = Math.max(1e-3, d * 0.002); w.cam.far = d * 400 + 1e5; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true); w.bgCam.fov = fov; w.bgCam.updateProjectionMatrix(); }
const show = (...o) => o.forEach((x) => (x.visible = true));
const ALL = [earth.group, sun.mesh, star, starGlow, flash, coreGlow, nova, tokA, tokB, tokC, ns, nsGlow, beams, jets, you, stream, gal, orb, sunBig, grid, gasStream, tunnel, ...hs];
function reset() {
  ALL.forEach((o) => (o.visible = false)); BH = null;
  orb.children.forEach((c) => (c.visible = false)); orb.position.set(0, 0, 0); orb.rotation.set(0, 0, 0); orb.scale.setScalar(1);
  earth.group.position.set(0, 0, 0); earth.group.scale.setScalar(1); earth.uniforms.lights.value = 1; sun.mesh.position.set(0, 0, 0); sun.mesh.scale.setScalar(1); sun.uniforms.bright.value = 1;
  star.position.set(0, 0, 0); star.scale.setScalar(1); star.material.color.set(0xbfd4ff); star.material.opacity = 1; star.material.transparent = false;
  [tokA, tokB, tokC].forEach((g) => { g.position.set(0, 0, 0); g.scale.setScalar(1); g.userData.gl.material.opacity = 0.5; });
  you.position.set(0, 0, 0); you.rotation.set(0, 0, 0); you.scale.set(1, 1, 1); youLook({ col: SUIT0 }); youKey.intensity = 0; stream.material.size = 0.05; stream.material.opacity = 1; stream.material.color.set(0xffe0c0);
  gal.position.set(0, 0, 0); gal.rotation.set(0, 0, 0); gal.userData.mat.uniforms.op.value = 1; jets.scale.setScalar(1);
  w.sky.material.color.setRGB(0.55, 0.55, 0.594); w.sky.visible = true; w.sunSprite.visible = false; w.sunLight.intensity = 3.2; w.ambient.color.set(0x223344); w.ambient.intensity = 0.15; setSunDir(SUN0);
  labs.forEach((l) => { l.style.opacity = 0; l.style.color = ""; l.style.fontSize = ""; }); w.cam.fov = 40; w.bgCam.fov = 40; w.bgCam.updateProjectionMatrix();
}
const fmt = (n) => Math.round(n).toLocaleString("en-US");
function draw() {
  if (!BH) { w.draw(); return; }
  R.setRenderTarget(BH.rt); R.clear(); R.render(bhScene, ortho); R.setRenderTarget(null);
  blitU.tex.value = BH.rt.texture; blitU.eht.value = BH.eht ? 1 : 0; R.clear(); R.render(blitScene, ortho); R.clearDepth(); R.render(w.scene, w.cam);
}
// astronaut lit by a key light near the camera
function youAt(pos, s = 1, rot = [0.3, 0.6, 0.2], key = 1.2) { show(you); floatPose(curT); you.position.copy(pos); you.scale.setScalar(s); you.rotation.set(...rot);
  youKey.intensity = key * 40 * s * s; youKey.distance = 30 * s; youKey.position.copy(w.cam.position).lerp(pos, 0.5).add(V3(0, s, 0)); w.ambient.intensity = 0.35; }

function render(t) {
  let i = 0; for (let j = 0; j < SH.length; j++) if (t >= SH[j].s) i = j;
  const S = SH[i], lt = t - S.s, dur = S.e - S.s, k = clamp(lt / dur); reset(); curT = t;
  const on = (at, f = 3) => clamp((t - at) * f); bhU.time.value = 8 + lt;   // shot-local: absolute time winds the disc pattern into fine, aliasing stripes late in the video
  switch (S.shot) {
    // ------------------------------------------------ HOOK
    case "hook_stars": { w.sky.material.color.setRGB(0.3, 0.3, 0.33); look(V3(0, 0, 10), V3(0, 0, -50), 50);
      hs.forEach((s) => { s.visible = true; const off = s.userData.off * dur * 0.9; const f = clamp((lt - off) * 2); s.material.opacity = 1 - f; s.scale.setScalar(s.userData.k * (1 + 0.6 * Math.exp(-Math.pow((lt - off) * 4, 2)))); }); break; }
    case "hook_reveal": bhView(V3(0, lerp(4, 2.5, ease(k)), lerp(42, 30, ease(k))), V3(0, 0, 0), 40, { diskB: ease(clamp(lt / 1.8)) }); break;
    case "hook_fall": { const d = loglerp(30, 9, ease(k)); bhView(V3(0, d * 0.1, d), V3(0, 0, 0), 50, { diskB: 1 }); break; }
    case "hook_spag": { bhView(V3(0, 0.4, 14), V3(0, 0, 0), 40, { disk: 0, bgB: 0.7 }); const s = 1 + 5 * easeIn(k);
      youAt(V3(1.6, 0, 6), 0.7, [0, 0.4 + lt * 0.06, Math.PI / 2]); you.scale.set(0.7 / Math.sqrt(s), 0.7 * s, 0.7 / Math.sqrt(s)); break; }
    case "hook_ton": { const d = lerp(10, 5.5, ease(k)); bhView(V3(0, lerp(1.4, 0.7, ease(k)), d), V3(0, 0, 0), 60, { diskB: 1.1 }); youAt(V3(0.55, 0.05, d - 1.6), 0.07, [0.3, 0.8 + t * 0.15, 0.25], 2); break; }
    case "hook_push": bhView(V3(lerp(6, 0, ease(k)), lerp(3.5, 1.6, ease(k)), lerp(36, 24, ease(k))), V3(0, 0, 0), 40, {}); break;
    // ------------------------------------------------ THE BIRTH
    case "star_big": case "star_burn": { show(star, starGlow); star.rotation.y = t * 0.05; starGlow.scale.setScalar(7); look(V3(0, S.shot === "star_burn" ? 0.05 : 0.3, S.shot === "star_burn" ? lerp(5.4, 5.0, ease(k)) : lerp(4.2, 3.6, ease(k))), V3(S.shot === "star_big" ? -0.9 : 0, S.shot === "star_burn" ? 0.25 : 0, 0), 40);
      if (S.shot === "star_burn") { show(coreGlow); coreGlow.scale.setScalar(1.6 + 0.2 * Math.sin(t * 3)); coreGlow.position.set(0, 0, 1.2); star.material.transparent = true; star.material.opacity = 0.65;
        labAt(labs[0], W * 0.5, H * 0.3, on(S.s + 0.5), "GRAVITY PULLS IN", "34px", "#9fd8ff"); labAt(labs[1], W * 0.5, H * 0.72, on(S.s + 1.2), "FUSION PUSHES OUT", "34px", "#ffd60a"); }
      if (S.shot === "star_big") labAt(labs[0], W * 0.72, H * 0.5, on(S.s + 0.8), "≥ 20 × THE SUN'S MASS", "40px", "#ffd60a"); break; }
    case "history": case "history2": { show(tokA); tokA.position.set(0, 0, 0); tokA.scale.setScalar(1.4); faceCam(tokA); look(V3(0, 0, 14), V3(S.shot === "history" ? -3 : 3, 0, 0), 40);
      labAt(labs[0], W * (S.shot === "history" ? 0.75 : 0.25), H * 0.5, on(S.s + 0.6), S.shot === "history" ? "JOHN MICHELL" : "\"SCHWARZSCHILD RADIUS\"", "44px", "#ffd60a");
      labAt(labs[1], W * (S.shot === "history" ? 0.75 : 0.25), H * 0.58, on(S.s + 1.0), S.shot === "history" ? "ENGLISH CLERGYMAN · 1783" : "THE EDGE OF A BLACK HOLE", "30px", "#cfd8e0"); break; }
    case "star_collapse": { const f = easeIn(clamp((lt - 0.3) / Math.min(1.5, dur * 0.5))); show(star, starGlow); star.scale.setScalar(lerp(1, 0.08, f)); starGlow.scale.setScalar(lerp(7, 1.2, f)); star.material.color.setRGB(lerp(0.75, 1, f), lerp(0.83, 0.6, f), lerp(1, 0.3, f));
      look(V3(0, 0.2, 4), V3(0, 0, 0), 40); break; }
    case "star_nova": { const f = easeOut(clamp(lt / (dur * 0.9))); setNova(lerp(0.2, 9, f), 1 - 0.5 * f); show(flash, coreGlow, starGlow); flash.scale.setScalar(lerp(4, 30, f)); flash.material.opacity = Math.max(0.25, Math.exp(-lt * 1.0)); starGlow.material.color.set(0xff9a50); starGlow.scale.setScalar(lerp(3, 22, f)); starGlow.material.opacity = 0.6 * (1 - 0.6 * f);
      coreGlow.scale.setScalar(1.2); coreGlow.position.set(0, 0, 0); look(V3(0, 0, lerp(12, 15, f)), V3(0, 0, 0), 50); break; }
    case "neutron": { show(ns, nsGlow, beams); ns.scale.setScalar(0.5); nsGlow.scale.setScalar(4); beams.rotation.set(0.5, t * 1.2, 0.3); look(V3(0, 0.5, lerp(9, 8, k)), V3(0, 0, 0), 40);
      labAt(labs[0], W * 0.72, H * 0.45, on(S.s + 0.6), "NEUTRON STAR · ≈ 20 km WIDE", "34px", "#9fd8ff"); break; }
    case "star_bh": { const f = ease(clamp((lt - 0.3) / (dur * 0.7))); if (f < 0.5) { show(ns, nsGlow); ns.scale.setScalar(lerp(0.5, 0.05, f * 2)); nsGlow.scale.setScalar(lerp(4, 1, f * 2)); look(V3(0, 0.5, 8), V3(0, 0, 0), 40); }
      else bhView(V3(0, 0.6, lerp(60, 40, f)), V3(0, 0, 0), 40, { disk: 0, bgB: 0.7 }); break; }
    case "squeeze_sun": { show(sun.mesh); const f = ease(clamp((lt - 0.4) / (dur * 0.7))); sun.mesh.scale.setScalar(loglerp(1, 0.003, f)); look(V3(0, 0, 3.4), V3(0, 0, 0), 40);
      show(coreGlow); coreGlow.scale.setScalar(Math.max(0.08, sun.mesh.scale.x * 3)); coreGlow.material.opacity = f > 0.98 ? 0 : 0.8;
      if (f > 0.98) { show(tokA); tokA.scale.setScalar(0.02); faceCam(tokA); sun.mesh.visible = false; }
      labAt(labs[0], W * 0.5, H * 0.72, 1, `${fmt(loglerp(1392000, 6, f))} km ACROSS`, "52px", "#ffd60a"); break; }
    case "squeeze_earth": { show(earth.group); earth.spin(t * 0.1); setSunDir(V3(0.6, 0.3, 1)); const f = ease(clamp((lt - 0.4) / (dur * 0.7))); earth.group.scale.setScalar(Math.max(0.035, loglerp(1, 0.004, f))); look(V3(0, 0, 3.4), V3(0, 0, 0), 40);
      const km = loglerp(12742, 0.000018, f); labAt(labs[0], W * 0.5, H * 0.72, 1, km > 1 ? `${fmt(km)} km` : `${(km * 1e5).toFixed(1)} cm`, "52px", "#ffd60a"); break; }
    case "escape": { show(earth.group, tokA); earth.group.position.set(-4, 0, 0); earth.spin(t * 0.1); setSunDir(V3(0.3, 0.3, 1)); tokA.position.set(4, 0, 0); tokA.scale.setScalar(0.9); faceCam(tokA); look(V3(0, 0, 14), V3(0, 0, 0), 40);
      labAt(labs[0], W * 0.27, H * 0.73, on(S.s + 0.5), "11 km/s", "54px", "#9fd8ff"); labAt(labs[1], W * 0.73, H * 0.73, on(S.s + 1.5), "MORE THAN LIGHT", "54px", "#ffd60a"); break; }
    case "horizon": bhView(V3(0, 1.2, lerp(16, 12, ease(k))), V3(0, 0, 0), 40, { disk: 0, bgB: 0.75 }); labAt(labs[0], W * 0.5, H * 0.73, on(S.s + 0.8), "NOTHING COMES BACK OUT", "34px", "#ff8c3c"); break;
    case "horizon2": { show(orb); rays.forEach((r, j) => { r.visible = true; r.reveal(clamp((lt - j * 0.15) / 2)); }); show(tokA); tokA.scale.setScalar(1); faceCam(tokA); look(V3(-8, 0, 30), V3(-8, 0, 0), 45);
      labAt(labs[0], W * 0.5, H * 0.8, on(S.s + 1.5), "COMPUTED LIGHT PATHS · RED = FALLS IN", "28px", "#cfd8e0"); break; }
    case "sun_bh": case "sun_bh2": case "sun_bh3": { show(orb); earthOrbit.visible = true; eDot.visible = true; const a = t * 0.25; eDot.position.set(Math.cos(a) * 20, 0, Math.sin(a) * 20); look(V3(0, 92, 33), V3(0, 0, -2.5), 42);
      const f = S.shot === "sun_bh" ? ease(clamp((lt - 0.8) / 1.2)) : 1;
      if (f < 1) { show(sunBig); sunBig.scale.setScalar(9 * (1 - f) + 0.5); } show(tokA); tokA.scale.setScalar(0.8 * f); faceCam(tokA);
      if (S.shot === "sun_bh2") { const d = clamp((lt - 1.2) / 2); eDot.material.color.setRGB(lerp(0.44, 0.15, d), lerp(0.66, 0.2, d), lerp(1, 0.35, d)); labAt(labs[0], W * 0.5, H * 0.27, 1, `${Math.floor(Math.min(500, lt * 120) / 60)} min ${Math.floor(Math.min(500, lt * 120) % 60)} s`, "48px", "#ffd60a"); }
      else eDot.material.color.set(0x6fa8ff);
      label(labs[1], eDot.position, 1, 30, "EARTH"); labs[1].style.color = "#9fd8ff";
      if (S.shot === "sun_bh3") { sDots.forEach((d, j) => { d.visible = true; const r = 6 + j * 2.5, aa = t * (1.3 - j * 0.15) + j; d.position.set(Math.cos(aa) * r, 0, Math.sin(aa) * r); }); labAt(labs[0], W * 0.5, H * 0.27, on(S.s + 0.6), "ORBITS STAY ORBITS", "34px", "#9fd8ff"); }
      break; }
    // ------------------------------------------------ THE REAL ONES
    case "gaia": case "gaia2": { show(orb, star, starGlow); orb.children.forEach((c) => (c.visible = false)); const a = t * 0.5; star.scale.setScalar(0.6); star.material.color.set(0xfff0c0); starGlow.scale.setScalar(4); starGlow.material.color.set(0xffe0a0);
      star.position.set(Math.cos(a) * 7, 0, Math.sin(a) * 4.5); starGlow.position.copy(star.position); earthOrbit.visible = true; earthOrbit.scale.set(0.35, 1, 0.225);
      look(V3(0, 9, 16), V3(0, 0, 0), 40); if (S.shot === "gaia2") { label(labs[0], V3(0, 0, 0), on(S.s + 0.5), 0, "?"); labs[0].style.fontSize = "80px"; labs[0].style.color = "#ffd60a"; }
      else labAt(labs[0], W * 0.74, H * 0.72, on(S.s + 0.6), "GAIA BH1 · ≈ 1,560 LIGHT-YEARS", "34px", "#ffd60a"); break; }
    case "rogue": bhView(V3(lerp(-14, 14, k), 0.5, 26), V3(lerp(-14, 14, k), 0, 0), 40, { disk: 0, bgB: 0.9 }); labAt(labs[0], W * 0.5, H * 0.73, on(S.s + 1.5), "OGLE-2011-BLG-0462 · FIRST LONE BLACK HOLE", "28px", "#cfd8e0"); break;
    case "cygnus": { bhView(V3(-4, 3.5, 34), V3(-3, 0, 0), 40, { rOut: 10, tint: [0.85, 0.95, 1.2] }); show(star, starGlow); star.position.set(10, 0.5, -3); star.scale.setScalar(4.2); starGlow.position.copy(star.position); starGlow.scale.setScalar(16);
      gasStream.visible = true; gasStream.reveal(1); break; }
    case "sgr": { show(gal); const d = loglerp(160, 14, ease(k)); look(V3(0, d * 0.55, d), V3(0, 0, 0), 45); if (k > 0.6) labAt(labs[0], W * 0.5, H * 0.6, on(S.s + dur * 0.65), "SAGITTARIUS A*", "40px", "#ffd60a"); break; }
    case "sgr_stars": case "sgr_stars2": { show(orb, tokC); tokC.scale.setScalar(0.4); faceCam(tokC); sOrbits.forEach((m) => { m.visible = true; m.reveal(1); });
      SPAR.forEach((p, j) => { sDots[j].visible = true; sDots[j].position.copy(kepler(p[0], p[1], p[2], p[3], p[4], t + j * 3)); });
      sOrbits[0].material.color.set(0xffd60a); sOrbits[0].material.opacity = 0.9; label(labs[0], sDots[0].position, 1, 26, "S2"); look(V3(0, 26, 20), V3(0, 0, 0), 42);
      if (S.shot === "sgr_stars2") labAt(labs[1], W * 0.5, H * 0.27, on(S.s + 0.6), "GENZEL + GHEZ · NOBEL 2020 (WITH PENROSE)", "30px", "#ffd60a"); break; }
    case "sgr_flare": { const fl = Math.exp(-Math.pow((lt - dur * 0.45) / 0.5, 2)) * 3; bhView(V3(0, 4, 32), V3(0, 0, 0), 40, { flare: fl, tint: [1, 0.9, 0.8] }); break; }
    case "sgr2": case "m87": case "m87b": { const inc = S.shot === "sgr2" ? 1.25 : 0.3;
      bhView(V3(0, Math.sin(inc) * 30, Math.cos(inc) * 30), V3(0, 0, 0), 22, { res: "eht", rIn: 2.6, rOut: 7, bgB: 0, stars: 0, exposure: 2.2 });
      labAt(labs[0], W * 0.5, H * 0.75, on(S.s + 0.5), "OUR SIMULATION · STYLED LIKE THE EHT IMAGE", "26px", "#cfd8e0"); break; }
    case "m87c": { show(earth.group); earth.spin(2.2 + t * 0.05); setSunDir(V3(0.6, 0.3, 1)); look(V3(0, 0, lerp(3.4, 3.0, ease(k))), V3(0, 0, 0), 40);
      const sites = [[19.8, -155.5], [37.1, -3.4], [-23, -67.8], [32.7, -109.9], [-90, 0], [78, 15], [45, 6]].map(([la, lo]) => earth.dirOf ? earth.dirOf(la, lo) : null).filter(Boolean);
      sites.forEach((p, j) => { label(labs[j], p.clone().multiplyScalar(1.01), on(S.s + 0.3 + j * 0.15), 0, "●"); labs[j].style.color = "#ffd60a"; labs[j].style.fontSize = "30px"; });
      labAt(labs[7], W * 0.5, H * 0.27, on(S.s + 1.2), "≈ 5 PETABYTES · FLOWN ON HARD DRIVES", "30px", "#ffd60a"); break; }
    case "ligo": case "ligo2": case "ligo3": { show(grid); const merge = S.shot === "ligo" ? 0 : 1; const a = t * 3; const sep = merge ? 0 : lerp(5, 2, k);
      const p1 = V3(Math.cos(a) * sep, 1.5, Math.sin(a) * sep), p2 = p1.clone().multiply(V3(-1, 1, -1)); show(tokA, tokB); tokA.position.copy(p1); tokB.position.copy(p2); tokA.scale.setScalar(merge ? 1.4 : 1); tokB.visible = !merge;
      if (merge) tokA.position.set(0, 1.5, 0); faceCam(tokA); faceCam(tokB);
      setGrid(t, merge ? 2.5 * Math.exp(-lt * 0.3) + 0.4 : 0.8 + 1.5 * k, -t * 6, merge ? [[0, 0, 4]] : [[p1.x, p1.z, 2.4], [p2.x, p2.z, 2.4]]);
      look(V3(0, 14, 30), V3(0, -1, 0), 45);
      if (S.shot === "ligo2") { show(flash); flash.position.set(0, 1.5, 0); flash.scale.setScalar(12); flash.material.opacity = Math.exp(-lt * 2); labAt(labs[0], W * 0.5, H * 0.27, on(S.s + 2), "STRETCHED EARTH BY LESS THAN A PROTON'S WIDTH", "28px", "#9fd8ff"); }
      if (S.shot === "ligo3") labAt(labs[0], W * 0.5, H * 0.27, on(S.s + 0.6), "GW231123 · ANNOUNCED 2025", "30px", "#ffd60a"); break; }
    case "ton": case "ton2": case "ton4": { const big = S.shot === "ton4";
      bhView(V3(0, 5, lerp(40, 34, ease(k))), V3(0, 0, 0), 40, { diskB: big ? 2.6 : 1.6, rOut: 18, tint: [1, 0.92, 0.95], bgB: 0.4 }); break; }
    case "ton3": { show(orb, tokA); orb.children.forEach((c) => (c.visible = false)); tokA.scale.setScalar(6.5); tokA.position.set(0, 0, 0); look(V3(0, 0, lerp(44, 41, ease(k))), V3(0, 0, 0), 40); faceCam(tokA); tokA.userData.gl.material.opacity = 0.25;
      label(labs[2], V3(0, 0, 0), on(S.s + 0.8), -18, "●"); labs[2].style.fontSize = "13px"; labs[2].style.color = "#9fd8ff";
      label(labs[0], V3(0, 0, 0), on(S.s + 0.8), 36, "NEPTUNE'S ORBIT (TO SCALE)"); labs[0].style.fontSize = "22px"; labs[0].style.color = "#9fd8ff";
      label(labs[1], V3(0, -6.5, 0), on(S.s + 0.3), -45, "TON 618's EVENT HORIZON"); break; }
    case "ton5": case "quasar_far": { look(V3(0, 0, 10), V3(0, 0, -50), 40); show(coreGlow); coreGlow.position.set(S.shot === "ton5" ? 0 : 6, 0, -60); coreGlow.scale.setScalar(S.shot === "ton5" ? 8 : 2.5); coreGlow.material.opacity = 0.6 + 0.4 * Math.sin(t * 4) ** 2;
      if (S.shot === "ton5") labAt(labs[0], W * 0.5, H * 0.72, 1, `LIGHT TRAVELLING: ${(11 * ease(clamp(lt / (dur * 0.8)))).toFixed(1)} BILLION YEARS`, "40px", "#ffd60a");
      else label(labs[0], coreGlow.position, on(S.s + 0.6), 60, "MOST DISTANT QUASAR (2026)"); break; }
    // ------------------------------------------------ THE SMALL ONE (10 solar masses, r_s ≈ 30 km)
    case "small_app": bhView(V3(0, 0.6, lerp(40, 22, ease(k))), V3(0, 0, 0), 40, { disk: 0, bgB: 0.8 }); youAt(V3(0.9, -0.5, lerp(40, 22, ease(k)) - 4), 0.6, [0.2, Math.PI + 0.3 + t * 0.1, 0.1]); break;
    case "small_lens": bhView(V3(0, 0, lerp(9, 6, ease(k))), V3(0, 0, 0), 55, { disk: 0, bgB: 0.9 }); break;
    case "small_tide": case "small_tide2": { look(V3(0, 0, 5), V3(0, 0, 0), 40); youAt(V3(0, -0.05, 0), 1.0, [0, 0.3, 0]); you.rotation.set(0, 0.3, 0);
      const g = S.shot === "small_tide" ? 1 : 1 + 4 * ease(k); labAt(labs[0], W * 0.4, H * 0.36, 1, "↑", `${Math.round(40 + 0 * g)}px`, "#9fd8ff");
      labAt(labs[1], W * 0.4, H * 0.68, 1, "↓", `${Math.round(40 * g)}px`, "#ff5a3c"); labAt(labs[2], W * 0.72, H * 0.33, on(S.s + 0.4), "HEAD: WEAKER PULL", "30px", "#9fd8ff"); labAt(labs[3], W * 0.72, H * 0.62, on(S.s + 0.8), "FEET: STRONGER PULL", "30px", "#ff5a3c"); break; }
    case "spag": case "spag2": { bhView(V3(0, 0.3, 12), V3(0, 0, 0), 40, { disk: 0, bgB: 1.25 }); stream.material.size = 0.12; const s = S.shot === "spag" ? 1 + 7 * easeIn(k) : 8;
      if (S.shot === "spag") { youAt(V3(0, 0, 5), 0.6, [0, 0.4, Math.PI / 2]); you.scale.set(0.6 / Math.sqrt(s), 0.6 * s, 0.6 / Math.sqrt(s)); }
      else { show(stream); for (let j = 0; j < NST; j++) { const [u, a, b] = stBase[j]; const x = lerp(6, -0.5, (u + lt * 0.25) % 1); stPos.set([x, a * 0.06, 5 + b * 0.06 - (6 - x) * 0.4], j * 3); } stGeo.attributes.position.needsUpdate = true; }
      break; }
    case "spag3": bhView(V3(0, 0.3, lerp(12, 5, ease(k))), V3(0, 0, 0), 50, { disk: 0, bgB: 1.25, fade: 1 - 0.7 * easeIn(clamp((k - 0.6) / 0.4)) }); break;
    // ------------------------------------------------ THE GIANT (Sgr A*-like; disc for the look)
    case "big_app": bhView(V3(lerp(-8, 0, ease(k)), lerp(4, 2.6, ease(k)), lerp(44, 34, ease(k))), V3(0, 0, 0), 40, {}); break;
    case "big_app2": { bhView(V3(0, 0.2, 30), V3(0, 0, 0), 30, { disk: 0, bgB: 0.75 }); const ppu = H / (2 * 30 * Math.tan(THREE.MathUtils.degToRad(15)));
      labAt(labs[0], W * 0.5, H * 0.5 - 2.6 * ppu - 30, on(S.s + 0.5), "SHADOW: ≈ 2.6 × THE HORIZON", "28px", "#ffd60a");
      labAt(labs[1], W * 0.5, H * 0.5 - 18, on(S.s + 1.3), "◯", `${Math.round(2 * ppu * 1.3)}px`, "rgba(159,216,255,.9)"); labAt(labs[2], W * 0.5, H * 0.5 + ppu + 18, on(S.s + 1.3), "TRUE HORIZON", "24px", "#9fd8ff"); break; }
    case "big_disk": bhView(V3(Math.sin(t * 0.05) * 6, 3.2, 30), V3(0, 0, 0), 40, {}); break;
    case "big_disk2": bhView(V3(0, lerp(1, 5, ease(k)), 24), V3(0, 0, 0), 45, {}); break;
    case "big_disk3": bhView(V3(0, 2.2, 26), V3(0, 0, 0), 40, {}); labAt(labs[0], W * 0.22, H * 0.66, on(S.s + 1), "COMING TOWARD YOU", "30px", "#ffd60a"); labAt(labs[1], W * 0.78, H * 0.66, on(S.s + 1.4), "MOVING AWAY", "30px", "#ff8c3c"); break;
    case "big_spin": bhView(V3(0, 9, 26), V3(0, 0, 0), 40, { swirl: 1.8 }); break;
    case "big_ring": bhView(V3(0, 0, 1.6), V3(2, lerp(0.03, -0.03, ease(k)), lerp(1.16, 1.08, ease(k))), 62, { disk: 0, bgB: 1.3 }); break;
    case "big_time": case "big_time3": { const close = S.shot === "big_time3"; bhView(V3(0, close ? 1.1 : 1.5, close ? lerp(3.4, 2.6, ease(k)) : 26), V3(0, close ? -0.4 : 0, 0), close ? 75 : 40, { disk: 1, diskB: close ? 0.8 : 1, bgB: close ? 1.2 : 0.55 });
      const tau = lt * (close ? 1 : 1); const far = close ? lt * 3200 : lt * 1.8;
      labAt(labs[0], W * 0.22, H * 0.3, 1, `YOU  ${String(Math.floor(tau / 60)).padStart(2, "0")}:${String(Math.floor(tau % 60)).padStart(2, "0")}`, "42px", "#ffd60a");
      labAt(labs[1], W * 0.78, H * 0.3, 1, close ? `HOME  ${(far / 86400 / 365 * 30).toFixed(1)} yr` : `FRIEND  ${String(Math.floor(far / 60)).padStart(2, "0")}:${String(Math.floor(far % 60)).padStart(2, "0")}`, "42px", "#9fd8ff");
      if (close) labAt(labs[2], W * 0.5, H * 0.75, on(S.s + 1.0), "HYPOTHETICAL · HOVERING JUST ABOVE THE HORIZON", "26px", "#cfd8e0"); break; }
    case "big_time2": { bhView(V3(0, 2.5, 26), V3(0, 0, 0), 40, {}); const f = 1 - Math.exp(-lt * 0.8); youAt(V3(lerp(0, 0, f), lerp(3.5, 3.2, f), lerp(16, 9.5, f)), 0.35 * (1 - 0.4 * f), [0.3, 0.6, 0.2]);
      youLook({ col: new THREE.Color(1, lerp(1, 0.3, f), lerp(1, 0.2, f)).multiply(SUIT0), op: 1 - 0.95 * f }); break; }
    case "big_cross": case "big_cross2": { const r = S.shot === "big_cross" ? lerp(3, 1.05, ease(k)) : lerp(1.05, 0.95, k);
      if (S.shot === "big_cross") { const d = lerp(16, 9, ease(k)); bhView(V3(0, 1.6, d), V3(0, 0, 0), 50, {}); youAt(V3(-0.6, 0.6, d - lerp(3, 6, ease(k))), 0.22, [0.2, 0.9 + t * 0.12, 0.3], 2); } else bhView(V3(0, 0, r), V3(0, 0, -1), 70, { inside: 1, inR: 1.5 }, V3(0, 1, 0));
      if (S.shot === "big_cross2") { youAt(V3(0.2, -0.05, r - 0.5), 0.05, [0.4, 0.7 + t * 0.1, 0.3], 2.5); youLook({ em: new THREE.Color(0.25, 0.08, 0.02) }); }
      if (S.shot === "big_cross2") labAt(labs[0], W * 0.5, H * 0.73, on(S.s + 1.2), "YOU ARE NOW INSIDE", "34px", "#ff8c3c"); break; }
    case "look_back": bhView(V3(0, 0, 0.9), V3(0, 0, 2), 70, { inside: 1, inR: lerp(1.3, 0.45, ease(k)) }); break;
    case "inside": case "inside2": case "inside3": case "inside_sky": { const r = 0.85 - 0.25 * k;
      bhView(V3(0, 0, r), S.shot === "inside_sky" ? V3(0, 0, 2) : V3(0, 0, -1), 70, { inside: 1, inR: S.shot === "inside_sky" ? 0.45 : 0.35, exposure: 1.6 });
      if (S.shot !== "inside_sky") { youAt(V3(S.shot === "inside" ? 0.18 : -0.2, -0.04, r - 0.55), 0.05, [0.4, 0.7 + t * 0.1, 0.3], 2.5); youLook({ em: new THREE.Color(0.25, 0.08, 0.02) }); }
      if (S.shot === "inside3") labAt(labs[0], W * 0.5, H * 0.5, 1, `${Math.max(0, 60 - lt * 4).toFixed(0)} s`, "120px", "#ff8c3c");
      if (S.shot === "inside") labAt(labs[0], W * 0.5, H * 0.75, on(S.s + 1.5), "SPACE AND TIME SWAP", "40px", "#ffd60a"); break; }
    case "single": { look(V3(0, 0, 10), V3(0, 0, 0), 40); w.sky.visible = false; show(coreGlow); coreGlow.position.set(0, 0, 0); coreGlow.scale.setScalar(0.6 + 0.08 * Math.sin(t * 1.6)); coreGlow.material.opacity = 0.5;
      label(labs[0], V3(0, 0, 0), on(S.s + 1.2), 90, "?"); labs[0].style.fontSize = "120px"; labs[0].style.color = "#ffd60a"; break; }
    case "wormhole": { show(tunnel); tunnel.material.map.offset.set(lt * 0.015, -lt * 0.09); look(V3(0, 0, 0), V3(0, 0, -10), 58); w.sky.visible = false; show(coreGlow); coreGlow.position.set(0, 0, -150); coreGlow.scale.setScalar(30);
      labAt(labs[0], W * 0.5, H * 0.75, on(S.s + 1.0), "ILLUSTRATION · HYPOTHETICAL", "26px", "#cfd8e0"); break; }
    case "paradox": { bhView(V3(0, 2, 18), V3(0, 0, 0), 40, { disk: 0, bgB: 0.7 }); for (let j = 0; j < 6; j++) { const ph = (lt * 0.35 + j / 6) % 1; const a = j * 1.05;
        labAt(labs[j], W * 0.5 + Math.cos(a) * lerp(700, 40, ph), H * 0.5 + Math.sin(a) * lerp(380, 25, ph), (1 - ph) * clamp(ph * 6), ["0", "1", "1", "0", "1", "0"][j], `${Math.round(lerp(60, 14, ph))}px`, "#9fd8ff"); }
      break; }
    // ------------------------------------------------ OUTRO
    case "evap": case "evap2": case "evap3": { const f = S.shot === "evap" ? 0 : ease(k);
      if (S.shot === "evap3") { look(V3(0, 0, 20), V3(0, 0, 0), 45); w.sky.material.color.setRGB(0.12, 0.12, 0.14); [tokA, tokB, tokC].forEach((g, j) => { show(g); g.position.set((j - 1) * 7, (j % 2) * 2 - 1, 0); const st = Math.max(0.8, (dur - 1.5) / 3); const o = 1 - clamp((lt - 0.8 - j * st) / (st * 0.8)); g.scale.setScalar(0.8 * Math.max(0.001, o)); g.userData.gl.material.opacity = 0.6 * o; faceCam(g); }); break; }
      bhView(V3(0, 1, lerp(18, 16, k)), V3(0, 0, 0), 40, { disk: 0, bgB: 0.55 }); show(stream);
      for (let j = 0; j < NST; j++) { const [u, a, b] = stBase[j]; const rr = 2.7 + ((u + lt * 0.15) % 1) * 9; const th = a * 12.6, ph2 = b * 6.3; stPos.set([rr * Math.cos(th) * Math.cos(ph2), rr * Math.sin(ph2) * 0.9, rr * Math.sin(th) * Math.cos(ph2)], j * 3); }
      stGeo.attributes.position.needsUpdate = true; stream.material.opacity = 0.35; stream.material.color.set(0xffd0a0);
      if (S.shot === "evap2") labAt(labs[0], W * 0.5, H * 0.73, on(S.s + 1), "10⁶⁷ YEARS", "60px", "#ffd60a"); break; }
    case "eras": { show(gal); gal.rotation.set(0.5, t * 0.02, 0); gal.userData.mat.uniforms.op.value = 1 - 0.6 * ease(clamp((lt - 1) / (dur - 1.5))); look(V3(0, 40, 90), V3(0, 0, 0), 45); w.sky.material.color.setRGB(0.3, 0.3, 0.33); break; }
    case "family": case "family2": { if (S.shot === "family") { const f = easeOut(clamp(lt / dur)); setNova(lerp(3, 7, f), 0.8, 0xff9a70); look(V3(0, 0, 16), V3(0, 0, 0), 45); show(earth.group); earth.group.position.set(5, -2.5, 4); earth.group.scale.setScalar(0.9); earth.spin(t * 0.1); setSunDir(V3(-0.6, 0.3, 1)); }
      else { show(earth.group, tokA); earth.group.position.set(-3.2, 0, 0); earth.spin(t * 0.1); setSunDir(V3(0.6, 0.3, 1)); tokA.position.set(3.2, 0, 0); tokA.scale.setScalar(1); faceCam(tokA); look(V3(0, 0, 12), V3(0, 0, 0), 40);
        labAt(labs[0], W * 0.5, H * 0.5, on(S.s + 0.8), "♥", "70px", "#ff5a7a"); } break; }
    case "end_q": { show(tokA, tokB); tokA.position.set(-4.5, 0, 0); tokA.scale.setScalar(0.4); tokB.position.set(3.5, 0, 0); tokB.scale.setScalar(2.8); faceCam(tokA); faceCam(tokB); look(V3(0, 0, 16), V3(0, 0, 0), 40);
      labAt(labs[0], W * 0.27, H * 0.7, on(S.s + 0.4), "THE SMALL ONE", "38px", "#9fd8ff"); labAt(labs[1], W * 0.9, H * 0.5, on(S.s + 0.8), "THE GIANT", "38px", "#ffd60a"); break; }
    case "end_sub": bhView(V3(0, lerp(3, 1.8, ease(k)), lerp(34, 26, ease(k))), V3(0, 0, 0), 40, {}); break;
  }
  draw();
}
await run(w, render);
