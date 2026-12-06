import * as THREE from './three.module.js';
import { makeCharacter, CAST, POSES, lerpPose, applyPose } from './character.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

function gradient(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, top); g.addColorStop(1, bottom); x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function lights(scene, shadowSize = 8) {
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8a58f', 1.5));
  const key = new THREE.DirectionalLight('#fff3e2', 2.4); key.position.set(4, 8, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0005;
  Object.assign(key.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 0.5, far: 40 });
  scene.add(key);
  const rim = new THREE.DirectionalLight('#cfe3ff', 1.1); rim.position.set(-5, 5, -6); scene.add(rim);
}

// ---------------------------------------------------------------- studio cells for the sheets
window.cell = ({ cast = 'milo', expr = 'neutral', pose = 'idle', view = 'head', bg = ['#fdf3e3', '#f6d9b8'], w = 512, h = 512, yaw = 0 }) => {
  renderer.setSize(w, h, false);
  const scene = new THREE.Scene(); scene.background = gradient(...bg); lights(scene, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ch = makeCharacter(CAST[cast]); ch.setFace(expr); ch.setPose(pose); ch.root.rotation.y = yaw; scene.add(ch.root);
  const cam = new THREE.PerspectiveCamera(view === 'head' ? 26 : 26, w / h, 0.1, 100);
  if (view === 'head') { cam.position.set(0, 3.0, 7.2); cam.lookAt(0, 2.72, 0); }
  else { cam.position.set(0, 2.3, 13.5); cam.lookAt(0, 2.05, 0); }
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png');
};

// ---------------------------------------------------------------- 3D street world
function windowsTex(base, win) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 7; r++) for (let k = 0; k < 3; k++) {
    x.fillStyle = Math.random() < 0.25 ? '#ffe9a8' : win; x.fillRect(28 + k * 74, 30 + r * 68, 50, 44);
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(28 + k * 74, 74 + r * 68, 50, 6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const M = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

export function buildStreet(scene) {
  scene.background = gradient('#7fc8ff', '#e6f5ff');
  scene.fog = new THREE.Fog('#dff1ff', 30, 90);
  lights(scene, 14);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 14), M('#565b64')); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -9); road.receiveShadow = true; scene.add(road);
  for (let i = -20; i < 20; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.25), M('#f2f2f2')); d.rotation.x = -Math.PI / 2; d.position.set(i * 5, 0.01, -9); scene.add(d); }
  const walk = new THREE.Mesh(new THREE.BoxGeometry(200, 0.24, 12), M('#d9d2c6')); walk.position.set(0, -0.12, 4); walk.receiveShadow = true; scene.add(walk);
  for (let i = -40; i < 40; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 12), M('#bfb7aa')); l.position.set(i * 2.5, 0.005, 4); scene.add(l); }
  const curb = new THREE.Mesh(new THREE.BoxGeometry(200, 0.3, 0.4), M('#b9b1a4')); curb.position.set(0, 0, -2); curb.castShadow = true; scene.add(curb);
  const backWalk = new THREE.Mesh(new THREE.PlaneGeometry(200, 10), M('#d9d2c6')); backWalk.rotation.x = -Math.PI / 2; backWalk.position.set(0, 0.01, -21); scene.add(backWalk);
  const cols = [['#f2b880', '#7aa9c9'], ['#9ad1d4', '#3f6f8f'], ['#f6d6a8', '#6d8fb0'], ['#c3b1e1', '#5a6f9a'], ['#ef8f7c', '#7fa6c4'], ['#b7d98b', '#5d7fa0']];
  let x = -60; let i = 0;
  while (x < 60) {
    const w = 7 + (i * 37 % 5), h = 9 + (i * 53 % 9), [b, wn] = cols[i % cols.length];
    const tex = windowsTex(b, wn); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 7, h / 12);
    const bd = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), [M(b), M(b), M(new THREE.Color(b).multiplyScalar(0.8)), M(b), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), M(b)]);
    bd.position.set(x + w / 2, h / 2, -29); bd.castShadow = bd.receiveShadow = true; scene.add(bd);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.4, 6.4), M(new THREE.Color(b).multiplyScalar(0.7))); roof.position.set(x + w / 2, h + 0.2, -29); scene.add(roof);
    x += w + 0.6; i++;
  }
  // trees + lamps on the near sidewalk edge
  for (let k = -5; k <= 5; k++) {
    const tx = k * 9 + 3;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.6, 10), M('#7a5236')); trunk.position.set(tx, 1.3, -0.6); trunk.castShadow = true; scene.add(trunk);
    for (const [dx, dy, r] of [[0, 3.2, 1.3], [0.7, 2.7, 0.95], [-0.7, 2.8, 0.9]]) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), M('#5fae4f', 0.9)); s.position.set(tx + dx, dy, -0.6); s.castShadow = true; scene.add(s); }
    const lx = k * 9 - 1.5;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5, 8), M('#3c4048', 0.4)); pole.position.set(lx, 2.5, -0.8); pole.castShadow = true; scene.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), M('#3c4048', 0.4)); arm.position.set(lx + 0.4, 4.95, -0.8); scene.add(arm);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), M('#fff6d0', 0.3)); lamp.position.set(lx + 0.8, 4.8, -0.8); scene.add(lamp);
  }
  // a parked car
  const car = new THREE.Group();
  const cb = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1, 1.9), M('#e94b3c', 0.4)); cb.position.y = 0.8; car.add(cb);
  const ct = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.8, 1.7), M('#bfe3ff', 0.2)); ct.position.set(-0.2, 1.65, 0); car.add(ct);
  for (const [wx, wz] of [[-1.3, 0.95], [1.3, 0.95], [-1.3, -0.95], [1.3, -0.95]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16), M('#222')); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.42, wz); car.add(wh); }
  car.traverse(m => { if (m.isMesh) m.castShadow = true; }); car.position.set(-7, 0, -4.2); scene.add(car);
}

window.hero = ({ w = 1080, h = 1920 } = {}) => {
  renderer.setSize(w, h, false);
  const scene = new THREE.Scene(); buildStreet(scene);
  const order = ['grandma', 'thief', 'milo', 'boss', 'officer', 'girl'];
  const exprs = { milo: 'happy', boss: 'smug', grandma: 'happy', thief: 'nervous', officer: 'determined', girl: 'in_love' };
  const poses = { milo: 'wave', boss: 'hands_hips', grandma: 'idle', thief: 'scared', officer: 'point', girl: 'idle' };
  order.forEach((k, i) => {
    const ch = makeCharacter(CAST[k]); ch.setFace(exprs[k]); ch.setPose(poses[k]);
    const xpos = (i - 2.5) * 2.25; ch.root.position.set(xpos, 0, k === 'milo' ? 3.6 : 2.6);
    ch.root.rotation.y = -xpos * 0.05; if (k === 'milo') ch.root.scale.setScalar(1.08); scene.add(ch.root);
  });
  const cam = new THREE.PerspectiveCamera(32, w / h, 0.1, 200); cam.position.set(0, 3.0, 16); cam.lookAt(0, 2.5, 0);
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png');
};

window.THREE = THREE; window.makeCharacter = makeCharacter; window.CAST = CAST; window.POSES = POSES;
window.lerpPose = lerpPose; window.applyPose = applyPose; window.renderer = renderer; window.buildStreet = buildStreet; window.gradient = gradient;
window.ready = true;
