// 10 s demo Short: "Milo found a wallet..." Shot timings come from the voiceover (timing.json).
import * as THREE from './three.module.js';
import { makeCharacter, CAST, POSES, lerpPose, applyPose } from './character.js';
import { buildStreet } from './main.js';

const D = Math.PI / 180;
const W = 1080, H = 1920;
const renderer = window.renderer;
renderer.setSize(W, H, false);
const scene = new THREE.Scene(); buildStreet(scene);
const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 200);

const milo = makeCharacter(CAST.milo); scene.add(milo.root);
const boss = makeCharacter(CAST.boss); boss.setFace('smug'); boss.setPose('hands_hips'); scene.add(boss.root);

const M = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
function makeWallet() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.36), M('#7a4a2a')); b.castShadow = true; g.add(b);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.2), M('#5e3820')); flap.position.set(0, 0.07, 0.08); g.add(flap);
  const bill = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.2), M('#4caf50')); bill.position.set(0.02, 0.06, -0.12); bill.rotation.y = 0.1; g.add(bill);
  return g;
}
const groundWallet = makeWallet(); groundWallet.position.set(0.9, 0.07, 4.0); groundWallet.rotation.y = 0.5; scene.add(groundWallet);
const handWallet = makeWallet(); handWallet.scale.setScalar(0.9); handWallet.rotation.set(Math.PI / 2, 0, 0); handWallet.position.set(0, -0.12, 0.1);
milo.arms.r.hand.add(handWallet); handWallet.visible = false;

function billTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 112; const x = c.getContext('2d');
  x.fillStyle = '#6cc26f'; x.fillRect(0, 0, 256, 112); x.strokeStyle = '#2e7d32'; x.lineWidth = 10; x.strokeRect(8, 8, 240, 96);
  x.fillStyle = '#1b5e20'; x.font = 'bold 64px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$100', 128, 58);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const bt = billTex();
const bills = [];
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.4), new THREE.MeshStandardMaterial({ map: bt, side: THREE.DoubleSide, roughness: 0.8 }));
  m.userData = { x: (i % 5 - 2) * 0.75 + (i > 4 ? 0.35 : 0), z: 4.6 + (i % 3) * 0.4, d: i * 0.07, s: 0.8 + (i * 37 % 10) / 20, r: i * 1.7 };
  m.visible = false; scene.add(m); bills.push(m);
}

const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const outBack = t => { t = Math.min(Math.max(t, 0), 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
let lastFace = {};
function face(ch, name, extra) { const k = name + JSON.stringify(extra || {}); if (lastFace[ch.outfit.name] !== k) { ch.setFace(name, extra); lastFace[ch.outfit.name] = k; } }

function walkPose(ph, amt) {
  const s = Math.sin(ph);
  return {
    la: [-s * 28 * amt, 0, -8], ra: [s * 28 * amt, 0, 8], le: [-25 * amt, 0, 0], re: [-25 * amt, 0, 0],
    ll: [s * 30 * amt, 0, 0], rl: [-s * 30 * amt, 0, 0], lk: Math.max(0, -Math.cos(ph)) * 40 * amt, rk: Math.max(0, Math.cos(ph)) * 40 * amt, torso: [4 * amt, 0, 0],
  };
}

window.frame = (t) => {
  let shake = 0;
  bills.forEach(b => b.visible = false);
  if (t < 2.35) {                                   // A: walking, finds the wallet
    boss.root.visible = false; handWallet.visible = false; groundWallet.visible = true;
    const k = ease(t / 1.45);
    milo.root.position.set(-2.0 + 2.4 * k, 0, 3.3);
    const walking = t < 1.45;
    const turn = ease((t - 1.4) / 0.4);
    milo.root.rotation.y = (90 - 62 * turn) * D;
    let p = walkPose(t * 2 * Math.PI * 1.7, walking ? 1 : Math.max(0, 1 - (t - 1.45) * 5));
    if (!walking) p = lerpPose(p, { ...POSES.look_down, head: [16, 0, 0], torso: [8, 0, 0] }, ease((t - 1.5) / 0.4));
    applyPose(milo, p);
    milo.root.position.y = walking ? Math.abs(Math.sin(t * 2 * Math.PI * 1.7)) * 0.07 : 0;
    face(milo, t < 1.6 ? 'happy' : 'confused');
    const c = ease(t / 2.35);
    cam.position.set(1.6 - 0.6 * c, 3.6, 14.5 - 1.5 * c); cam.lookAt(0, 2.0, 3.3);
  } else if (t < 4.4) {                             // B: close-up, money
    const u = t - 2.35;
    boss.root.visible = false; groundWallet.visible = false; handWallet.visible = true;
    milo.root.position.set(0.4, 0, 3.3); milo.root.rotation.y = 0; milo.root.position.y = 0;
    applyPose(milo, { la: [-40, 0, -30], le: [-30, 0, 50], ra: [-62, 0, 14], re: [-70, -10, 0], head: [-6, 0, 0], torso: [-4, 0, 0] });
    face(milo, 'shocked');
    const z = 10.2 - 1.4 * outBack(u / 0.3);
    shake = u < 0.35 ? (0.35 - u) * 0.12 : 0;
    cam.position.set(0.4 + Math.sin(t * 90) * shake, 3.15 + Math.cos(t * 77) * shake, z); cam.lookAt(0.4, 2.75, 3.3);
    bills.forEach(b => {
      const q = u - 0.15 - b.userData.d; if (q < 0) return;
      b.visible = true; b.position.set(0.4 + b.userData.x + Math.sin(q * 3 + b.userData.r) * 0.2, 0.9 + q * 2.2 * b.userData.s, b.userData.z);
      b.rotation.set(q * 3 + b.userData.r, q * 2, b.userData.r);
    });
  } else if (t < 6.8) {                             // C: looks around, nervous
    const u = t - 4.4;
    boss.root.visible = false; groundWallet.visible = false; handWallet.visible = true;
    milo.root.position.set(0.4, 0, 3.3); milo.root.rotation.y = 0;
    const yaw = u < 0.25 ? 0 : u < 0.95 ? -38 * ease((u - 0.25) / 0.3) : u < 1.75 ? -38 + 76 * ease((u - 0.95) / 0.35) : 38 - 38 * ease((u - 1.75) / 0.3);
    applyPose(milo, { la: [-25, 0, -6], le: [-60, 20, 0], ra: [-30, 0, 8], re: [-75, -20, 0], head: [0, yaw, 0], torso: [6, 0, 0], ll: [0, 0, -3], rl: [0, 0, 3] });
    face(milo, 'nervous', { pupil: [yaw < -10 ? -16 : yaw > 10 ? 16 : 0, 0] });
    const c = ease(u / 2.4);
    cam.position.set(-0.3, 3.1, 10.8 - 0.8 * c); cam.lookAt(0.4, 2.3, 3.3);
  } else {                                          // D: the man behind him
    const u = t - 6.8;
    groundWallet.visible = false; handWallet.visible = true; boss.root.visible = true;
    milo.root.position.set(-0.3, 0, 3.6); milo.root.rotation.y = 0;
    const bx = 5.0 - 3.0 * ease(u / 0.55);
    boss.root.position.set(bx, 0, 1.2); boss.root.rotation.y = -18 * D; boss.root.scale.setScalar(1.12);
    face(boss, 'smug');
    const turn = ease((u - 0.9) / 0.35);
    const pa = { la: [-25, 0, -6], le: [-60, 20, 0], ra: [-30, 0, 8], re: [-75, -20, 0], head: [0, 0, 0], torso: [6, 0, 0] };
    const pb = { ...POSES.scared, head: [-6, 30, 0] };
    applyPose(milo, lerpPose(pa, pb, turn));
    milo.root.position.y = turn > 0 && turn < 1 ? Math.sin(turn * Math.PI) * 0.25 : 0;
    face(milo, u < 0.95 ? 'nervous' : 'scared', u < 0.95 ? { pupil: [0, 0] } : { pupil: [10, -4] });
    const c = ease(u / 3.6);
    cam.position.set(-1.6 + 0.5 * c, 3.5, 12.2 - 1.6 * c); cam.lookAt(0.6, 2.7, 2.4);
  }
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
};
window.animReady = true;
