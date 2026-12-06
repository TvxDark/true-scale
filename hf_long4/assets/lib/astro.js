// Jointed astronaut in a bulky pressure suit (metres; 1.9 m tall with helmet).
// Legs are solved with two-bone IK to foot targets, so boots stand ON the ground; arms are posed with angles.
// Motion helpers: stand (breathing), low-gravity walk (planted feet, no sliding), jump (crouch / flight / landing), collapse, ladder step.
import { THREE, clamp, lerp, mulberry32 } from "./space.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L_TH = 0.45, L_SH = 0.44, ANK = 0.1;          // thigh, shin, ankle-to-sole
const HIP_W = 0.11;

function fabricTex() {
  const R = 512, c = document.createElement("canvas"); c.width = c.height = R; const g = c.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, R, R);
  const r = mulberry32(3);
  for (let i = 0; i < 260; i++) { const y = r() * R, x = r() * R, l = 40 + r() * 160; g.strokeStyle = `rgba(${r() < 0.5 ? "60,60,60" : "190,190,190"},${0.12 + r() * 0.2})`; g.lineWidth = 1 + r() * 3;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y + (r() - 0.5) * 30, x + l * 0.6, y + (r() - 0.5) * 30, x + l, y + (r() - 0.5) * 20); g.stroke(); }   // creases
  const im = g.getImageData(0, 0, R, R); for (let i = 0; i < im.data.length; i += 4) { const p = i / 4, x = p % R, y = (p / R) | 0; const wv = ((x >> 1) + (y >> 1)) % 2 ? 6 : -6; const n = (r() - 0.5) * 14;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = clamp((im.data[i] + wv + n) / 255) * 255; } g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.NoColorSpace; return t;
}

// a tapered limb segment along -Y from the joint, length len, radii r0 (top) -> r1 (bottom)
function limb(len, r0, r1, mat) {
  const pts = []; const N = 14; for (let i = 0; i <= N; i++) { const u = i / N; const y = -u * len; const bulge = 1 + 0.08 * Math.sin(u * Math.PI);
    let r = lerp(r0, r1, u) * bulge; if (u < 0.08) r *= Math.sqrt(u / 0.08) * 0.5 + 0.5; if (u > 0.92) r *= Math.sqrt((1 - u) / 0.08) * 0.5 + 0.5; pts.push(new THREE.Vector2(Math.max(0.001, r), y)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), mat); m.castShadow = true; m.receiveShadow = true; return m;
}
const ring = (r, t, mat, y = 0) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 24), mat); m.rotation.x = Math.PI / 2; m.position.y = y; m.castShadow = true; return m; };
function rbox(w, h, d, r, mat) { // rounded box via a scaled, squashed sphere-ish shape (capsule-like corners)
  const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6); const p = g.attributes.position; const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const cx = clamp(v.x, -w / 2 + r, w / 2 - r), cy = clamp(v.y, -h / 2 + r, h / 2 - r), cz = clamp(v.z, -d / 2 + r, d / 2 - r);
    const dv = V(v.x - cx, v.y - cy, v.z - cz); if (dv.length() > 1e-6) dv.setLength(r); p.setXYZ(i, cx + dv.x, cy + dv.y, cz + dv.z); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

export function makeAstronaut(w, { env = null } = {}) {
  const ft = fabricTex();
  const suit = new THREE.MeshStandardMaterial({ color: 0xecebe4, roughness: 0.88, metalness: 0, normalMap: null, bumpMap: ft, bumpScale: 1.5, envMap: env, envMapIntensity: 0.35 });
  const suit2 = new THREE.MeshStandardMaterial({ color: 0xd9d7cf, roughness: 0.8, metalness: 0, envMap: env, envMapIntensity: 0.35 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.3, metalness: 1, envMap: env, envMapIntensity: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.7, metalness: 0.2, envMap: env, envMapIntensity: 0.3 });
  const boot = new THREE.MeshStandardMaterial({ color: 0xd2d0c8, roughness: 0.9, metalness: 0, bumpMap: ft, bumpScale: 1 });
  const visor = new THREE.MeshStandardMaterial({ color: 0xffc35a, roughness: 0.04, metalness: 1, envMap: env, envMapIntensity: 1.6 });
  const shell = new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.35, metalness: 0.05, envMap: env, envMapIntensity: 0.6 });
  const glove = new THREE.MeshStandardMaterial({ color: 0xcfd0d0, roughness: 0.75, metalness: 0.05 });

  const root = new THREE.Group(); w.scene.add(root);          // root = point on the ground between the feet; yaw only
  const pelvis = new THREE.Group(); root.add(pelvis);
  { const hips = rbox(0.42, 0.26, 0.3, 0.1, suit); hips.position.y = 0.02; pelvis.add(hips); pelvis.add(ring(0.2, 0.025, suit2, 0.15)); }
  const spine = new THREE.Group(); spine.position.y = 0.12; pelvis.add(spine);
  const chest = new THREE.Group(); chest.position.y = 0.16; spine.add(chest);
  { const torso = rbox(0.54, 0.6, 0.36, 0.15, suit); torso.position.y = 0.2; chest.add(torso);
    const dcm = rbox(0.26, 0.13, 0.09, 0.03, suit2); dcm.position.set(0, 0.2, 0.21); dcm.rotation.x = -0.25; chest.add(dcm);
    for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), dark); k.rotation.x = Math.PI / 2 - 0.25; k.position.set(-0.08 + i * 0.055, 0.215, 0.26); chest.add(k); }
    for (const s of [-1, 1]) { const con = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 14), metal); con.rotation.x = Math.PI / 2; con.position.set(s * 0.12, 0.02, 0.2); chest.add(con); }
    const pack = rbox(0.5, 0.66, 0.24, 0.07, shell); pack.position.set(0, 0.22, -0.3); chest.add(pack);
    const ops = rbox(0.44, 0.14, 0.22, 0.05, shell); ops.position.set(0, 0.62, -0.3); chest.add(ops);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 6), metal); ant.position.set(0.18, 0.84, -0.36); chest.add(ant);
    chest.add(ring(0.15, 0.03, metal, 0.53)); }
  const head = new THREE.Group(); head.position.y = 0.56; chest.add(head);
  { const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.19, 40, 28), shell); bubble.position.y = 0.16; bubble.castShadow = true; head.add(bubble);
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.196, 40, 28, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.26, Math.PI * 0.42), visor); v.position.y = 0.16; v.rotation.y = Math.PI / 2; head.add(v);
    const eve = new THREE.Mesh(new THREE.SphereGeometry(0.203, 40, 20, -Math.PI * 0.46, Math.PI * 0.92, Math.PI * 0.12, Math.PI * 0.16), shell); eve.position.y = 0.16; eve.rotation.y = Math.PI / 2; head.add(eve);
    for (const s of [-1, 1]) { const lamp = rbox(0.05, 0.04, 0.06, 0.012, dark); lamp.position.set(s * 0.17, 0.27, 0.06); head.add(lamp); } }
  // arms: shoulder -> upper arm -> elbow -> forearm -> hand
  const arm = {};
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.33, 0.4, 0); chest.add(sh);
    sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), suit)); sh.children[0].castShadow = true;
    const up = limb(0.29, 0.1, 0.085, suit); sh.add(up); sh.add(ring(0.098, 0.016, suit2, -0.04));
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el); el.add(ring(0.086, 0.018, suit2, 0)); el.add(ring(0.084, 0.016, suit2, -0.04));
    const fo = limb(0.26, 0.082, 0.07, suit); el.add(fo);
    const wr = new THREE.Group(); wr.position.y = -0.26; el.add(wr); wr.add(ring(0.065, 0.018, metal, 0));
    const hand = new THREE.Group(); hand.position.y = -0.03; wr.add(hand);
    { const palm = rbox(0.085, 0.1, 0.045, 0.02, glove); palm.position.y = -0.05; hand.add(palm);
      for (let f = 0; f < 4; f++) { const fg = new THREE.Group(); fg.position.set(-0.03 + f * 0.02, -0.1, 0.005); hand.add(fg); const a = limb(0.07 - Math.abs(f - 1.5) * 0.008, 0.011, 0.009, glove); fg.add(a); fg.rotation.x = 0.35; }
      const th = new THREE.Group(); th.position.set(s * -0.045, -0.035, 0.015); hand.add(th); const tb = limb(0.055, 0.012, 0.01, glove); th.add(tb); th.rotation.set(0.5, 0, s * 0.6); }
    arm[s] = { sh, el, wr, hand };
  }
  // legs: hip (IK) -> thigh -> knee -> shin -> ankle -> boot
  const leg = {};
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * HIP_W, 0, 0); pelvis.add(hip);
    const th = limb(L_TH, 0.12, 0.1, suit); hip.add(th);
    const kn = new THREE.Group(); kn.position.y = -L_TH; hip.add(kn); kn.add(ring(0.1, 0.02, suit2, 0.02)); kn.add(ring(0.098, 0.02, suit2, -0.03)); kn.add(ring(0.096, 0.02, suit2, -0.08));
    const sn = limb(L_SH, 0.1, 0.088, suit); kn.add(sn);
    const an = new THREE.Group(); an.position.y = -L_SH; kn.add(an);
    const ft = new THREE.Group(); an.add(ft);
    { const b = rbox(0.15, 0.13, 0.31, 0.05, boot); b.position.set(0, -0.045, 0.05); ft.add(b);
      const sole = rbox(0.16, 0.035, 0.32, 0.015, dark); sole.position.set(0, -ANK + 0.018, 0.05); ft.add(sole);
      const cuff = ring(0.095, 0.022, suit2, 0.02); ft.add(cuff); }
    leg[s] = { hip, kn, an, ft };
  }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // ---------------------------------------------------------------- posing
  const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), tmp = V(0, 0, 0);
  // orient a bone group so that its local -Y points along worldDir, local +Z toward worldPole
  function aim(obj, worldDir, worldPole) {
    const y = worldDir.clone().normalize().negate(); const z = worldPole.clone().addScaledVector(y, -worldPole.dot(y)).normalize(); const x = V(0, 0, 0).crossVectors(y, z);
    m4.makeBasis(x, y, z); const wq = new THREE.Quaternion().setFromRotationMatrix(m4);
    obj.parent.updateMatrixWorld(true); const pq = obj.parent.getWorldQuaternion(new THREE.Quaternion()); obj.quaternion.copy(pq.invert().multiply(wq)); obj.updateMatrixWorld(true);
  }
  function solveLeg(s, ankleTarget, footYaw, footPitch, pole) {
    const L = leg[s]; L.hip.updateMatrixWorld(true); const hipP = L.hip.getWorldPosition(V(0, 0, 0));
    const d = ankleTarget.clone().sub(hipP); let len = d.length(); const maxL = L_TH + L_SH - 0.002; if (len > maxL) { d.setLength(maxL); len = maxL; } len = Math.max(len, 0.25);
    const dn = d.clone().normalize(); const a = (L_TH * L_TH - L_SH * L_SH + len * len) / (2 * len); const h = Math.sqrt(Math.max(0, L_TH * L_TH - a * a));
    const pn = pole.clone().addScaledVector(dn, -pole.dot(dn)).normalize(); const knee = hipP.clone().addScaledVector(dn, a).addScaledVector(pn, h);
    aim(L.hip, knee.clone().sub(hipP), pole); const ank = hipP.clone().add(d);
    aim(L.kn, ank.clone().sub(knee), pole);
    // boot: flat on the ground, facing footYaw, pitched by footPitch
    L.an.parent.updateMatrixWorld(true); const pq = L.an.parent.getWorldQuaternion(new THREE.Quaternion());
    const wq = new THREE.Quaternion().setFromEuler(new THREE.Euler(footPitch, footYaw, 0, "YXZ")); L.an.quaternion.copy(pq.invert().multiply(wq));
  }
  const UA = 0.29, FA = 0.26 + 0.1;
  function solveArm(s, target, pole) {
    const A = arm[s]; A.sh.parent.updateMatrixWorld(true); A.sh.updateMatrixWorld(true); const sp = A.sh.getWorldPosition(V(0, 0, 0));
    const d = target.clone().sub(sp); let len = Math.min(d.length(), UA + FA - 0.002); len = Math.max(len, 0.12); d.setLength(len); const dn = d.clone().normalize();
    const a = (UA * UA - FA * FA + len * len) / (2 * len); const h = Math.sqrt(Math.max(0, UA * UA - a * a));
    const pn = pole.clone().addScaledVector(dn, -pole.dot(dn)).normalize(); const elb = sp.clone().addScaledVector(dn, a).addScaledVector(pn, h);
    const fwdW = V(0, 0, 1).applyQuaternion(pelvis.getWorldQuaternion(new THREE.Quaternion()));
    aim(A.sh, elb.clone().sub(sp), fwdW); aim(A.el, sp.clone().add(d).sub(elb), pole.clone().negate()); A.wr.rotation.set(0, 0, 0);
  }
  function setArm(s, { fwd = 0.15, out = 0.18, twist = 0, elbow = 0.35, wrist = 0, grip = 0.35 } = {}) {
    const A = arm[s]; A.sh.rotation.set(-fwd, twist * s, s * out, "XYZ"); A.el.rotation.set(-elbow, 0, 0); A.wr.rotation.set(-wrist, 0, 0);
    A.hand.children.forEach((c, i) => { if (i > 0 && i < 5) c.rotation.x = 0.2 + grip; });
  }
  // full pose: pelvis world position, yaw, torso lean (forward), feet (world ankle targets + pitch), arms
  function pose({ pelvisPos, yaw = 0, lean = 0.08, sideLean = 0, twist = 0, headPitch = 0, feet, arms = {} }) {
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
    pelvis.position.copy(pelvisPos); pelvis.rotation.set(lean * 0.4, yaw + twist * 0.3, sideLean, "YXZ");
    spine.rotation.set(lean * 0.6, -twist * 0.6, 0); chest.rotation.set(0, -twist * 0.4, 0); head.rotation.set(headPitch - lean * 0.5, 0, 0);
    pelvis.updateMatrixWorld(true);
    const fwdW = V(Math.sin(yaw), 0, Math.cos(yaw));
    for (const s of [-1, 1]) { const f = feet[s]; solveLeg(s, f.p, f.yaw ?? yaw, f.pitch ?? 0, (f.pole || fwdW).clone()); }
    for (const s of [-1, 1]) { const a = arms[s] || {}; if (a.hand) { const rtW = V(Math.cos(yaw), 0, -Math.sin(yaw)); solveArm(s, a.hand, a.pole || rtW.multiplyScalar(s).add(V(0, -0.8, 0)).add(fwdW.clone().multiplyScalar(-0.3))); } else setArm(s, a); }
    root.updateMatrixWorld(true);
  }
  const headPos = () => head.localToWorld(V(0, 0.16, 0));
  return { root, pelvis, head, headPos, arm, leg, pose, ANK, LEG: L_TH + L_SH, materials: { suit, visor, shell, metal, boot } };
}

// ---------------------------------------------------------------- motions (all deterministic functions of time)
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
// stand still on uneven ground at (x, z), facing yaw; gentle breathing sway
export function standPose(A, H, x, z, yaw, t, { stance = 0.2, crouch = 0, arms } = {}) {
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw)), rt = V(Math.cos(yaw), 0, -Math.sin(yaw));
  const feet = {}; let gy = 0;
  for (const s of [-1, 1]) { const fx = x + rt.x * s * stance * 0.62 + fw.x * s * 0.04, fz = z + rt.z * s * stance * 0.62 + fw.z * s * 0.04; const y = H(fx, fz); gy += y / 2;
    feet[s] = { p: V(fx, y + A.ANK, fz), yaw: yaw + s * 0.12 }; }
  const br = Math.sin(t * 1.6) * 0.008;
  A.pose({ pelvisPos: V(x, Math.max(feet[-1].p.y, feet[1].p.y) + A.LEG - 0.06 - crouch + br, z), yaw, lean: 0.06 + br, feet,
    arms: arms || { [-1]: { fwd: 0.12, out: 0.2, elbow: 0.4 + br * 4 }, [1]: { fwd: 0.1, out: 0.2, elbow: 0.45 - br * 4 } } });
}
// walk along a straight path from (x0, z0) toward yaw at speed v (m/s); low-gravity stride; feet planted while in stance
export function walkPose(A, H, x0, z0, yaw, v, t, { cadence = 0.85, stance = 0.55, lift = 0.12, g = 3.7 } = {}) {
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw)), rt = V(Math.cos(yaw), 0, -Math.sin(yaw));
  const stride = v / cadence;                                  // distance per full cycle (each foot steps once per cycle)
  const body = (tt) => V(x0 + fw.x * v * tt, 0, z0 + fw.z * v * tt);
  const feet = {}; let minY = 1e9;
  for (const s of [-1, 1]) {
    const ph = t * cadence + (s > 0 ? 0.5 : 0); const n = Math.floor(ph), u = ph - n;
    const plant = (k) => { const b = body((k + stance / 2 - (s > 0 ? 0.5 : 0)) / cadence); return V(b.x + rt.x * s * 0.13, 0, b.z + rt.z * s * 0.13); };
    let p, pitch = 0;
    if (u < stance) { p = plant(n); pitch = lerp(-0.12, 0.25, u / stance) * (u / stance > 0.75 ? 1 : 0.3); }
    else { const k = (u - stance) / (1 - stance); const a = plant(n), b = plant(n + 1); const e = smooth(k); p = a.clone().lerp(b, e); p.y = Math.sin(Math.PI * k) * lift; pitch = Math.sin(Math.PI * k) * 0.35 - 0.1; }
    const gy = H(p.x, p.z); p.y += gy + A.ANK; minY = Math.min(minY, gy);
    feet[s] = { p, pitch, yaw: yaw + s * 0.06 };
  }
  const b = body(t); const ph = t * cadence * 2 * Math.PI;
  const bob = 0.035 * Math.abs(Math.sin(ph)) - 0.03;              // rises over each support leg
  const gy = (H(b.x, b.z) + feet[-1].p.y + feet[1].p.y - 2 * A.ANK) / 3;
  const swing = Math.sin(ph) * 0.22;
  A.pose({ pelvisPos: V(b.x, gy + A.LEG - 0.12 + bob, b.z), yaw, lean: 0.16, sideLean: Math.sin(ph) * 0.03, twist: Math.sin(ph) * 0.08, feet,
    arms: { [-1]: { fwd: 0.05 + swing, out: 0.22, elbow: 0.45 + Math.max(0, swing) * 0.6 }, [1]: { fwd: 0.05 - swing, out: 0.22, elbow: 0.45 + Math.max(0, -swing) * 0.6 } } });
  return b;
}
// jump straight up at (x, z): crouch 0..0.45 s, push to 0.62, flight (gravity g, apex height hJump), landing absorb 0.45 s
export function jumpPose(A, H, x, z, yaw, t, { hJump = 1.3, g = 3.71 } = {}) {
  const v0 = Math.sqrt(2 * g * hJump), tf = 2 * v0 / g; const T1 = 0.45, T2 = 0.62, T3 = T2 + tf, T4 = T3 + 0.5;
  const gy = H(x, z); let lift = 0, crouch = 0, tuck = 0, armUp = 0;
  if (t < T1) { crouch = 0.28 * smooth(t / T1); armUp = -0.6 * smooth(t / T1); }
  else if (t < T2) { const k = (t - T1) / (T2 - T1); crouch = 0.28 * (1 - smooth(k)); armUp = lerp(-0.6, 0.9, smooth(k)); lift = 0; }
  else if (t < T3) { const tt = t - T2; lift = v0 * tt - 0.5 * g * tt * tt; tuck = Math.sin(Math.PI * tt / tf) * 0.3; armUp = lerp(0.9, 0.35, tt / tf); }
  else if (t < T4) { const k = (t - T3) / (T4 - T3); crouch = 0.25 * Math.sin(Math.PI * Math.min(1, k * 1.4)) * (1 - k * 0.3); armUp = lerp(0.5, 0.1, smooth(k)); }
  else { armUp = 0.1; }
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw)), rt = V(Math.cos(yaw), 0, -Math.sin(yaw)); const feet = {};
  for (const s of [-1, 1]) { const fx = x + rt.x * s * 0.14, fz = z + rt.z * s * 0.14; const y = H(fx, fz);
    feet[s] = { p: V(fx + fw.x * tuck * 0.3, y + A.ANK + lift + tuck * 0.9, fz + fw.z * tuck * 0.3), yaw: yaw + s * 0.1, pitch: lift > 0.05 ? -0.35 : 0 }; }
  A.pose({ pelvisPos: V(x, gy + A.LEG - 0.06 - crouch + lift, z), yaw, lean: 0.06 + crouch * 1.2 + tuck * 0.5, feet,
    arms: { [-1]: { fwd: armUp, out: 0.16, elbow: 0.7 }, [1]: { fwd: armUp, out: 0.16, elbow: 0.7 } } });
  return { lift, takeoff: T2, land: T3, end: T4 };
}
// stagger and collapse to the knees (k: 0..1)
export function collapsePose(A, H, x, z, yaw, t, k) {
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw)), rt = V(Math.cos(yaw), 0, -Math.sin(yaw)); const feet = {};
  const kk = smooth(k); const sway = Math.sin(t * 2.3) * 0.05 * (1 - kk);
  for (const s of [-1, 1]) { const fx = x + rt.x * s * 0.16 - fw.x * kk * 0.25, fz = z + rt.z * s * 0.16 - fw.z * kk * 0.25; feet[s] = { p: V(fx, H(fx, fz) + A.ANK + kk * 0.05, fz), yaw, pitch: kk * 1.1 }; }
  const gy = H(x, z);
  A.pose({ pelvisPos: V(x + fw.x * kk * 0.1, gy + lerp(A.LEG - 0.06, 0.62, kk), z + fw.z * kk * 0.1), yaw, lean: lerp(0.08, 0.55, kk), sideLean: sway, feet,
    arms: { [-1]: { fwd: lerp(0.3, 0.9, kk), out: 0.25, elbow: lerp(1.6, 0.3, kk) }, [1]: { fwd: lerp(0.3, 0.9, kk), out: 0.25, elbow: lerp(1.6, 0.3, kk) } } });
}
