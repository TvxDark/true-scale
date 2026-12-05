// Short #11: you have never been still. Earth's spin -> orbit -> galaxy -> the universe (CMB).  Sizes not to scale except where noted.
import { THREE, createWorld, makeEarth, makeSun, makeTrail, run, clamp, ease, easeOut, easeIn, lerp, loglerp, V3, W, H, mulberry32 } from "./lib/space.js";

const SH = window.__SHOTS;
const $ = (id) => document.getElementById(id);
const w = await createWorld({ textures: ["earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "sun.jpg"], exposure: 1.1 });
const SUN0 = w.SUN.clone();
const earth = makeEarth(w);
const sun = makeSun(w); sun.mesh.visible = false;
const tilt = earth.earth.parent;

// ---------------------------------------------------------------- "you": New York on the night side
const LAT = 40.7, LON = -74;
const p0 = (() => { const la = THREE.MathUtils.degToRad(LAT), lo = THREE.MathUtils.degToRad(LON); const phi = lo + Math.PI, th = Math.PI / 2 - la;
  return V3(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th)); })();
const youWorld = () => { earth.earth.updateMatrixWorld(true); return earth.earth.localToWorld(p0.clone().multiplyScalar(1.004)); };
// the path "you" trace in one day: a circle of latitude, fixed in the tilted (non-spinning) frame
const A0 = 0.6;
const spinPts = []; for (let i = 0; i <= 240; i++) { const a = A0 + i / 240 * Math.PI * 2; spinPts.push(p0.clone().applyAxisAngle(V3(0, 1, 0), a).multiplyScalar(1.012)); }
const spinTrail = makeTrail(w, spinPts, 0.006, 0xffd60a, 0.95, 600); w.scene.remove(spinTrail); tilt.add(spinTrail);

// ---------------------------------------------------------------- orbit (Sun at origin)
const RO = 48;
const orbitPts = []; for (let i = 0; i <= 360; i++) { const a = -i / 360 * Math.PI * 2; orbitPts.push(V3(Math.cos(a) * RO, 0, Math.sin(a) * RO)); }
const orbitTrail = makeTrail(w, orbitPts, 0.16, 0xffd60a, 0.85, 1200);
const orbitRing = makeTrail(w, orbitPts, 0.05, 0x9fd8ff, 0.18, 1200);
const earthAt = (a) => V3(Math.cos(-a) * RO, 0, Math.sin(-a) * RO);

// ---------------------------------------------------------------- galaxy (1 unit = 1,000 light-years)
const gal = new THREE.Group(); w.scene.add(gal);
{
  const N = 120000, rnd = mulberry32(7), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  for (let i = 0; i < N; i++) {
    let x, y, z, c;
    if (i < N * 0.22) {                                   // bulge / bar
      const r = Math.abs(gauss()) * 4.2; const th = rnd() * Math.PI * 2; const ph = Math.acos(2 * rnd() - 1);
      x = r * Math.sin(ph) * Math.cos(th) * 1.6; z = r * Math.sin(ph) * Math.sin(th) * 0.8; y = r * Math.cos(ph) * 0.55; c = [1.0, 0.82, 0.55];
    } else {                                              // four log-spiral arms + disc
      const arm = Math.floor(rnd() * 4); const r = 4 + Math.pow(rnd(), 0.8) * 46; const k = 0.24;
      const th = arm * Math.PI / 2 + Math.log(r / 4) / k * 0.42 + gauss() * (0.16 + 3.0 / r);
      const sp = gauss() * (0.6 + r * 0.035);
      x = r * Math.cos(th) + sp * 0.6; z = r * Math.sin(th) + sp * 0.6; y = gauss() * 0.45 * (1 - r / 70);
      const blue = rnd() < 0.55; c = blue ? [0.62, 0.78, 1.0] : [1.0, 0.9, 0.78];
      if (rnd() < 0.015) c = [1.0, 0.45, 0.62];           // pink star-forming knots
    }
    pos.set([x, y, z], i * 3); const b = 0.45 + rnd() * 0.75; col.set([c[0] * b, c[1] * b, c[2] * b], i * 3); siz[i] = 0.6 + Math.pow(rnd(), 6) * 3.2;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("sz", new THREE.BufferAttribute(siz, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { k: { value: 1 }, op: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: `attribute float sz; uniform float k; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = clamp(sz * k * 300.0 / -mv.z, 1.0, 9.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float op; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = exp(-dot(d,d) * 18.0); gl_FragColor = vec4(vC * a * op * 0.55, 1.0); }` });
  gal.add(new THREE.Points(g, m)); gal.userData.mat = m;
  // glow of the core
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color: 0xffd9a0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0.8 }));
  core.scale.set(30, 30, 1); gal.add(core);
}
const RS = 26;                                            // the Sun ~26,000 light-years from the centre
const sunDot = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color: 0xfff0a0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
sunDot.scale.set(3.2, 3.2, 1); gal.add(sunDot);
const galPts = []; for (let i = 0; i <= 360; i++) { const a = i / 360 * Math.PI * 2; galPts.push(V3(Math.cos(a) * RS, 0, Math.sin(a) * RS)); }
const galTrail = makeTrail(w, galPts, 0.12, 0xffd60a, 0.9, 1200); w.scene.remove(galTrail); gal.add(galTrail); galTrail.material.depthTest = false;

// ---------------------------------------------------------------- the oldest light: CMB-like mottled sky, warmer ahead, cooler behind
const cmbScene = new THREE.Scene();
const cmb = new THREE.Mesh(new THREE.SphereGeometry(400, 96, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { dip: { value: 0 }, fwd: { value: V3(1, 0.15, 0).normalize() } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float dip; uniform vec3 fwd; varying vec3 vP;
    float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x), f.y),
                 mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x), f.y), f.z); }
    void main(){ vec3 p = vP * 9.0; float v = n3(p) * 0.5 + n3(p * 2.1) * 0.3 + n3(p * 4.3) * 0.2;
      float d = dot(vP, fwd); float x = clamp(v + dip * d * 0.9 - 0.05, 0.0, 1.0);
      vec3 c = mix(vec3(0.05, 0.12, 0.55), vec3(0.2, 0.75, 0.9), smoothstep(0.25, 0.5, x));
      c = mix(c, vec3(1.0, 0.85, 0.2), smoothstep(0.5, 0.68, x)); c = mix(c, vec3(1.0, 0.25, 0.1), smoothstep(0.68, 0.9, x));
      gl_FragColor = vec4(c * 0.16, 1.0); }` }));
cmbScene.add(cmb);

// ---------------------------------------------------------------- speed streaks (thin lines rushing past the camera)
const NS = 700, sRnd = mulberry32(42), sBase = [];
for (let i = 0; i < NS; i++) sBase.push([sRnd() * 2 - 1, sRnd() * 2 - 1, sRnd() * 2 - 1, sRnd()]);
const sGeo = new THREE.BufferGeometry(); const sPos = new Float32Array(NS * 6); sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
const streaks = new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
streaks.frustumCulled = false; w.scene.add(streaks);
function setStreaks(center, dir, size, len, phase, op) {
  streaks.visible = op > 0; streaks.material.opacity = op; const d = dir.clone().normalize(); const L = size * 2;
  const u = new THREE.Vector3().crossVectors(d, V3(0, 1, 0)).normalize(); const v = new THREE.Vector3().crossVectors(u, d);
  for (let i = 0; i < NS; i++) {
    const [a, b, c, ph] = sBase[i]; const s = (((c * 0.5 + 0.5) + phase * (0.6 + ph)) % 1) * L - size;   // along -dir, wrapping
    const p = center.clone().add(u.clone().multiplyScalar(a * size)).add(v.clone().multiplyScalar(b * size)).add(d.clone().multiplyScalar(-s));
    const q = p.clone().add(d.clone().multiplyScalar(len * (0.4 + ph)));
    sPos.set([p.x, p.y, p.z, q.x, q.y, q.z], i * 6);
  }
  sGeo.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- helpers
const labs = [1, 2, 3, 4].map((i) => $("lab" + i)); const mk = $("mk");
function label(el, pos, op, dy, text, dx = 0) {
  const [x, y, z] = w.proj(pos); el.style.opacity = z < 1 ? op : 0; if (text != null) el.textContent = text;
  el.style.transform = `translate(${x - el.offsetWidth / 2 + dx}px, ${y - dy - 25}px)`;
}
function marker(pos, op, size = 70) { const [x, y, z] = w.proj(pos); mk.style.opacity = z < 1 ? op : 0; mk.style.width = mk.style.height = size + "px";
  mk.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`; }
function setSunDir(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function look(pos, target, fov = 40, roll = 0) {
  w.cam.position.copy(pos); w.cam.up.set(Math.sin(roll), Math.cos(roll), 0); w.cam.lookAt(target); w.cam.fov = fov;
  const d = pos.distanceTo(target); w.cam.near = Math.max(1e-3, d * 0.002); w.cam.far = d * 100 + 2000; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
  w.bgCam.fov = fov; w.bgCam.updateProjectionMatrix();
}
function reset() {
  earth.group.visible = true; earth.group.position.set(0, 0, 0); earth.group.scale.setScalar(1); sun.mesh.visible = false; w.sunSprite.visible = true;
  spinTrail.visible = orbitTrail.visible = orbitRing.visible = false; gal.visible = false; streaks.visible = false; w.setBg(null);
  setSunDir(SUN0); labs.forEach((l) => { l.style.opacity = 0; l.style.color = ""; }); mk.style.opacity = 0; w.ambient.intensity = 0.12; earth.uniforms.nightBoost.value = 1;
  w.cam.fov = 40; w.bgCam.fov = 40; w.bgCam.updateProjectionMatrix(); gal.userData.mat.uniforms.op.value = 1; gal.userData.mat.uniforms.k.value = 1;
}
const nightDir = SUN0.clone().negate();
const sideDir = (yaw, up) => nightDir.clone().applyAxisAngle(V3(0, 1, 0), yaw).add(V3(0, up, 0)).normalize();

function render(t) {
  let i = 0; for (let j = 0; j < SH.length; j++) if (t >= SH[j].s) i = j;
  const S = SH[i], lt = t - S.s, dur = S.e - S.s, k = clamp(lt / dur); reset();
  const sh = S.shot; earth.uniforms.time.value = t;
  if (sh === "you" || sh === "you2" || sh === "end") {     // night-side close-up on New York, slowly drifting
    const a = sh === "end" ? 2.6 + 0.02 * lt : 2.55 + 0.02 * t; earth.spin(a);
    earth.uniforms.nightBoost.value = 1.5;
    const yw = youWorld(); const out = yw.clone().normalize();
    const camDir = out.clone().lerp(sideDir(0.5, 0.1), 0.35).normalize();
    const dist = sh === "you" ? lerp(1.45, 1.25, ease(k)) : sh === "you2" ? lerp(1.3, 3.6, easeIn(k)) : lerp(1.6, 1.3, ease(k));
    look(yw.clone().add(camDir.multiplyScalar(dist)), yw.clone().multiplyScalar(sh === "you2" ? lerp(1, 0, ease(k)) : 1), 40, 0.1);
    marker(yw, clamp(lt * 2) * (sh === "you2" ? 1 - clamp((k - 0.5) * 3) : 1), lerp(80, 60, k));
    label(labs[0], yw, clamp(lt * 2) * (sh === "you2" ? 1 - clamp((k - 0.5) * 3) : 1), 70, "YOU");
    if (sh === "end") setStreaks(yw, V3(1, 0.1, -0.2), 1.2, 0.5, lt * 0.5, 0.5 * clamp(lt));
  } else if (sh === "spin") {                              // a whole day in a few seconds; your path traced in yellow
    const g = clamp(lt / (dur - 0.3)); const a = A0 + g * Math.PI * 2; earth.spin(a);
    spinTrail.visible = true; spinTrail.reveal(g);
    look(sideDir(-0.9, 0.55).multiplyScalar(lerp(4.6, 4.0, ease(k))), V3(0, 0.25, 0), 40, 0);
    const yw = youWorld(); marker(yw, clamp(lt * 3), 50); label(labs[0], yw, clamp(lt * 3), 52, "YOU");
  } else if (sh === "orbit" || sh === "orbit2") {          // Earth racing around the Sun (not to scale)
    sun.mesh.visible = true; sun.mesh.scale.setScalar(6); w.sunSprite.visible = false; sun.uniforms.time.value = t * 3;
    const a0 = 0.35, a = a0 + (sh === "orbit" ? k * 0.55 : 0.55 + k * 0.25); const ep = earthAt(a);
    earth.group.position.copy(ep); earth.group.scale.setScalar(sh === "orbit" ? 2.4 : 1.3); earth.spin(t * 2.5); setSunDir(ep.clone().negate());
    orbitTrail.visible = orbitRing.visible = true; orbitTrail.reveal((a - a0 + 0.02) / (Math.PI * 2)); orbitTrail.geometry.setDrawRange(0, 0);
    // trail from start angle to the Earth: rebuild via draw range on a rotated copy
    orbitTrail.rotation.y = a0; orbitTrail.reveal((a - a0) / (Math.PI * 2));
    w.ambient.intensity = 0.25;
    if (sh === "orbit") {
      const tg = ep.clone().multiplyScalar(0.5), out = ep.clone().normalize();      // Sun at the bottom, Earth at the top of the tall frame
      const cp = tg.clone().add(V3(0, lerp(138, 128, ease(k)), 0)).add(out.clone().multiplyScalar(-30));
      w.cam.position.copy(cp); w.cam.up.copy(out); w.cam.lookAt(tg); w.cam.fov = 40; w.cam.near = 0.5; w.cam.far = 5000; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
      label(labs[0], ep, clamp(lt * 3), 70, "EARTH"); label(labs[1], V3(0, 0, 0), clamp((lt - 0.3) * 3), -130, "SUN");
    } else {                                               // chase camera: the trail streams out behind us
      const vel = earthAt(a + 0.01).sub(ep).normalize(); const side = new THREE.Vector3().crossVectors(vel, V3(0, 1, 0));
      look(ep.clone().add(vel.clone().multiplyScalar(-7)).add(side.multiplyScalar(-7)).add(V3(0, 4.5, 0)), ep.clone().add(vel.clone().multiplyScalar(2)), 46);
      setStreaks(ep, vel, 14, 2.2, lt * 0.9, 0.55); orbitTrail.visible = false;
      label(labs[0], ep, clamp(lt * 3), 70, "30 km EVERY SECOND");
    }
  } else if (sh === "gal" || sh === "lap") {               // the Milky Way, the Sun's orbit
    earth.group.visible = false; gal.visible = true; w.ambient.intensity = 0;
    const ang = sh === "gal" ? -0.2 - k * 0.5 : -0.7 - ease(clamp(lt / (dur - 0.5))) * Math.PI * 2;
    gal.rotation.y = 0.4; const sp = V3(Math.cos(ang) * RS, 0, Math.sin(ang) * RS); sunDot.position.copy(sp);
    galTrail.visible = true; galTrail.rotation.y = 0; galTrail.geometry.setDrawRange(0, 0);
    // draw the trail behind the Sun (from its start angle) by rotating the circle so it starts there
    const st = sh === "gal" ? -0.2 : -0.7; galTrail.rotation.y = -st; galTrail.scale.set(1, 1, -1);
    galTrail.reveal(Math.abs(ang - st) / (Math.PI * 2));
    gal.updateMatrixWorld(true); const swp = gal.localToWorld(sp.clone());
    if (sh === "gal") {
      look(V3(lerp(-20, 0, ease(k)), lerp(55, 70, ease(k)), lerp(75, 80, ease(k))), V3(0, -6, 0), 50, 0);
      label(labs[0], swp, clamp(lt * 3), 40, "THE SUN · YOU"); marker(swp, clamp(lt * 3), 46);
    } else {
      look(V3(0, 95, 36), V3(0, -4, 0), 50, 0);
      label(labs[0], swp, clamp(lt * 3), 40, "THE SUN"); marker(swp, clamp(lt * 3), 46);
      label(labs[1], V3(0, 0, 0), clamp((k - 0.62) * 4), -230, "LAST TIME HERE:");
      label(labs[2], V3(0, 0, 0), clamp((k - 0.62) * 4), -290, "THE FIRST DINOSAURS");
    }
  } else if (sh === "cmb") {                               // the whole galaxy flying through the oldest light
    earth.group.visible = false; gal.visible = true; w.ambient.intensity = 0; w.setBg(cmbScene);
    cmb.material.uniforms.dip.value = 0.5 * ease(clamp(lt / 2)); gal.userData.mat.uniforms.op.value = 2.2; gal.userData.mat.uniforms.k.value = 1.8; gal.rotation.y = 0.4 + t * 0.02;
    const d = lerp(150, 230, ease(k)); look(V3(-d * 0.55, d * 0.42, d * 0.72), V3(0, 0, 0), 46, 0);
    setStreaks(V3(0, 0, 0), V3(1, 0.15, 0), 90, 30, lt * 0.35, 0.45 * clamp(lt));
    label(labs[0], V3(0, 0, 0), clamp((lt - 0.4) * 3), 330, "THE MILKY WAY");
  } else {                                                 // end2: Earth hero with streaks
    earth.spin(2.0 + t * 0.06); setSunDir(V3(1, 0.3, 0.6));
    look(V3(0.6, 0.4, 3.4).multiplyScalar(lerp(1.0, 0.92, ease(k))), V3(0, -0.18, 0), 40);
    setStreaks(V3(0, 0, 0), V3(1, 0.05, -0.3), 3.2, 1.0, lt * 0.5, 0.45);
  }
  w.draw();
}
await run(w, render);
