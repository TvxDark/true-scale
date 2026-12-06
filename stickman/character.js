// Code-built 3D stickman character: same model every time, swappable face, outfit and pose.
import * as THREE from './three.module.js';

const D = Math.PI / 180;
const INK = '#1c1c22';

// ---------------------------------------------------------------- faces
// Face is painted on the head's equirectangular texture. Front of head = canvas x 512.
export const EXPRESSIONS = {
  neutral:     { eyes: 'open', brows: [0, 0, 0], mouth: 'flat' },
  happy:       { eyes: 'open', brows: [-6, -6, -6], mouth: 'smile', blush: 0.35 },
  laughing:    { eyes: 'happy', brows: [-14, -14, -10], mouth: 'laugh', blush: 0.5, tearsSmall: true },
  smug:        { eyes: 'half', pupil: [14, 0], brows: [12, -20, 0], mouth: 'smirk' },
  sad:         { eyes: 'open', pupil: [0, 12], brows: [-24, 10, 0], mouth: 'frown' },
  crying:      { eyes: 'closedSad', brows: [-28, 10, 0], mouth: 'cry', tears: true },
  angry:       { eyes: 'angry', pupil: [0, 4], brows: [26, -12, 8], mouth: 'teeth', vein: true },
  shocked:     { eyes: 'wide', pupilR: 13, brows: [-30, -30, -34], mouth: 'bigO' },
  scared:      { eyes: 'wide', pupilR: 11, pupil: [0, -4], brows: [-30, 4, -20], mouth: 'scream', sweat: true, pale: true },
  confused:    { eyes: 'open', pupil: [10, -10], brows: [-30, 14, 0], browSplit: true, mouth: 'wavy', question: true },
  disgusted:   { eyes: 'squintHalf', brows: [22, -6, 6], mouth: 'disgust', green: true },
  embarrassed: { eyes: 'happy', brows: [-16, 8, 0], mouth: 'wavySmall', blush: 0.95, lines: true, sweat: true },
  in_love:     { eyes: 'heart', brows: [-14, -14, -10], mouth: 'smile', blush: 0.8 },
  tired:       { eyes: 'half', pupil: [0, 10], brows: [-6, 12, 6], mouth: 'flatOpen', bags: true },
  determined:  { eyes: 'angry', pupil: [0, 0], brows: [18, -16, 4], mouth: 'smileFirm' },
  nervous:     { eyes: 'open', pupilR: 14, pupil: [-14, 0], brows: [-22, 8, -6], mouth: 'wavy', sweat: true },
  sleeping:    { eyes: 'closed', brows: [0, 0, 4], mouth: 'o' },
};

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function drawEye(ctx, ex, ey, side, e, skin) {
  const t = e.eyes;
  ctx.lineWidth = 11; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const [pdx, pdy] = e.pupil || [0, 0];
  const pr = e.pupilR || 24;
  const openEye = (rx, ry) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx - 4, ry - 4, 0, 0, 7); ctx.clip();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + pdx, ey + pdy, pr, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + pdx + pr * 0.35, ey + pdy - pr * 0.4, pr * 0.32, 0, 7); ctx.fill();
    ctx.restore();
  };
  if (t === 'open') openEye(44, 54);
  else if (t === 'wide') openEye(54, 66);
  else if (t === 'half' || t === 'squintHalf') {
    openEye(44, t === 'half' ? 54 : 46);
    ctx.fillStyle = skin; ctx.fillRect(ex - 60, ey - 80, 120, 80 + (t === 'half' ? 2 : 10));
    ctx.beginPath(); ctx.moveTo(ex - 46, ey + (t === 'half' ? 2 : 10)); ctx.lineTo(ex + 46, ey + (t === 'half' ? 2 : 10)); ctx.stroke();
  } else if (t === 'angry') {
    openEye(44, 52);
    // lid cut, inner side lower
    const inner = side < 0 ? 1 : -1; // left eye: inner is +x
    ctx.fillStyle = skin; ctx.beginPath();
    ctx.moveTo(ex - 70, ey - 90); ctx.lineTo(ex + 70, ey - 90);
    ctx.lineTo(ex + 70, ey + (inner > 0 ? -2 : -34)); ctx.lineTo(ex - 70, ey + (inner > 0 ? -34 : -2)); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(ex - 46, ey + (inner > 0 ? -32 : -4)); ctx.lineTo(ex + 46, ey + (inner > 0 ? -4 : -32)); ctx.stroke();
  } else if (t === 'happy') {
    ctx.lineWidth = 13; ctx.beginPath(); ctx.arc(ex, ey + 18, 36, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  } else if (t === 'closed') {
    ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(ex, ey - 6, 34, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  } else if (t === 'closedSad') {
    ctx.lineWidth = 12; ctx.beginPath();
    ctx.moveTo(ex - 36, ey + (side < 0 ? 8 : -6)); ctx.quadraticCurveTo(ex, ey + 18, ex + 36, ey + (side < 0 ? -6 : 8)); ctx.stroke();
  } else if (t === 'heart') {
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath(); ctx.moveTo(ex, ey + 46);
    ctx.bezierCurveTo(ex - 70, ey, ex - 40, ey - 58, ex, ey - 26);
    ctx.bezierCurveTo(ex + 40, ey - 58, ex + 70, ey, ex, ey + 46); ctx.fill();
    ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - 22, ey - 18, 9, 0, 7); ctx.fill();
  }
}

function drawFace(ctx, e, skin) {
  ctx.save(); ctx.translate(512, 566); ctx.scale(1.5, 1.5); ctx.translate(-512, -540);
  drawFace0(ctx, e, skin); ctx.restore();
}
function drawFace0(ctx, e, skin) {
  const cx = 512, eyY = 468, mY = 640, sep = 96;
  for (const s of [-1, 1]) drawEye(ctx, cx + s * sep, eyY, s, e, skin);
  // brows: [inner, outer, base] offsets (+ = down)
  if (e.brows) {
    const [inner, outer, base] = e.brows;
    ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      let i = inner, o = outer;
      if (e.browSplit && s > 0) { i = 6; o = 6; }
      const bx = cx + s * sep, by = eyY - 84 + base;
      ctx.beginPath(); ctx.moveTo(bx - s * 40, by + i); ctx.lineTo(bx + s * 40, by + o); ctx.stroke();
    }
  }
  if (e.bags) {
    ctx.strokeStyle = 'rgba(90,80,120,0.55)'; ctx.lineWidth = 8;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * sep, eyY + 40, 32, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
  }
  if (e.blush) {
    ctx.fillStyle = `rgba(255,110,120,${e.blush * 0.55})`;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 150, 580, 46, 26, 0, 0, 7); ctx.fill(); }
  }
  if (e.lines) {
    ctx.strokeStyle = 'rgba(220,60,80,0.8)'; ctx.lineWidth = 6;
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) {
      const x = cx + s * 150 + k * 22; ctx.beginPath(); ctx.moveTo(x - 8, 566); ctx.lineTo(x + 8, 594); ctx.stroke();
    }
  }
  // mouth
  ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const m = e.mouth;
  const darkFill = () => { ctx.fillStyle = '#3a1418'; ctx.fill(); ctx.stroke(); };
  if (m === 'flat') { ctx.beginPath(); ctx.moveTo(cx - 34, mY); ctx.lineTo(cx + 34, mY); ctx.stroke(); }
  else if (m === 'smile') { ctx.beginPath(); ctx.arc(cx, mY - 40, 52, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
  else if (m === 'smileFirm') { ctx.beginPath(); ctx.moveTo(cx - 40, mY - 6); ctx.quadraticCurveTo(cx, mY + 10, cx + 40, mY - 10); ctx.stroke(); }
  else if (m === 'frown') { ctx.beginPath(); ctx.arc(cx, mY + 40, 46, Math.PI * 1.22, Math.PI * 1.78); ctx.stroke(); }
  else if (m === 'smirk') { ctx.beginPath(); ctx.moveTo(cx - 36, mY + 4); ctx.quadraticCurveTo(cx + 10, mY + 14, cx + 46, mY - 18); ctx.stroke(); }
  else if (m === 'o') { ctx.beginPath(); ctx.ellipse(cx, mY, 14, 18, 0, 0, 7); darkFill(); }
  else if (m === 'bigO') {
    ctx.beginPath(); ctx.ellipse(cx, mY + 8, 34, 48, 0, 0, 7); darkFill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ff7b8a'; ctx.beginPath(); ctx.ellipse(cx, mY + 50, 26, 18, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.ellipse(cx, mY + 8, 34, 48, 0, 0, 7); ctx.stroke();
  } else if (m === 'laugh' || m === 'teeth' || m === 'scream') {
    ctx.beginPath();
    if (m === 'laugh') { ctx.moveTo(cx - 64, mY - 18); ctx.quadraticCurveTo(cx, mY - 12, cx + 64, mY - 18); ctx.quadraticCurveTo(cx + 50, mY + 70, cx, mY + 72); ctx.quadraticCurveTo(cx - 50, mY + 70, cx - 64, mY - 18); }
    else if (m === 'teeth') rr(ctx, cx - 54, mY - 18, 108, 42, 18);
    else rr(ctx, cx - 40, mY - 24, 80, 96, 36);
    ctx.closePath(); ctx.fillStyle = '#3a1418'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(cx - 80, mY - 40, 160, m === 'teeth' ? 36 : 22);
    if (m === 'teeth') { ctx.strokeStyle = '#bbb'; ctx.lineWidth = 4; ctx.fillStyle = '#fff'; ctx.fillRect(cx - 60, mY - 20, 120, 46); for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 28, mY - 18); ctx.lineTo(cx + k * 28, mY + 24); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(cx - 54, mY + 3); ctx.lineTo(cx + 54, mY + 3); ctx.stroke(); }
    else { ctx.fillStyle = '#ff7b8a'; ctx.beginPath(); ctx.ellipse(cx, mY + 70, 40, 26, 0, 0, 7); ctx.fill(); }
    ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.stroke();
  } else if (m === 'cry') {
    ctx.beginPath(); ctx.moveTo(cx - 50, mY + 30); ctx.quadraticCurveTo(cx, mY - 40, cx + 50, mY + 30); ctx.quadraticCurveTo(cx, mY + 10, cx - 50, mY + 30); ctx.closePath(); darkFill();
  } else if (m === 'wavy' || m === 'wavySmall') {
    const w = m === 'wavy' ? 50 : 34; ctx.beginPath();
    for (let k = 0; k <= 24; k++) { const x = cx - w + (2 * w * k) / 24, y = mY + Math.sin(k / 24 * Math.PI * 3) * 9; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  } else if (m === 'disgust') {
    ctx.beginPath(); ctx.moveTo(cx - 50, mY + 10); ctx.quadraticCurveTo(cx - 20, mY - 14, cx, mY + 4); ctx.quadraticCurveTo(cx + 24, mY + 20, cx + 50, mY - 6); ctx.stroke();
    ctx.fillStyle = '#ff7b8a'; ctx.beginPath(); ctx.ellipse(cx + 18, mY + 28, 16, 22, 0.3, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.stroke();
  } else if (m === 'flatOpen') { ctx.beginPath(); ctx.ellipse(cx, mY + 4, 26, 10, 0, 0, 7); darkFill(); }
  // extras
  if (e.tears) {
    ctx.fillStyle = 'rgba(80,170,255,0.9)';
    for (const s of [-1, 1]) { rr(ctx, cx + s * sep - 16, eyY + 14, 32, 200, 16); ctx.fill(); }
  }
  if (e.tearsSmall) {
    ctx.fillStyle = 'rgba(80,170,255,0.9)';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * (sep + 52), eyY + 6, 10, 15, 0, 0, 7); ctx.fill(); }
  }
  if (e.sweat) {
    const x = cx + 150, y = 372; ctx.fillStyle = '#7cc8ff';
    ctx.beginPath(); ctx.moveTo(x, y - 46); ctx.quadraticCurveTo(x + 32, y + 4, x, y + 20); ctx.quadraticCurveTo(x - 32, y + 4, x, y - 46); ctx.fill();
    ctx.strokeStyle = '#2a7fd0'; ctx.lineWidth = 5; ctx.stroke();
  }
  if (e.vein) {
    ctx.strokeStyle = '#e0283c'; ctx.lineWidth = 10; const x = cx + 140, y = 352;
    for (const [a, b] of [[[-26, -6], [-6, -6]], [[6, -6], [26, -6]], [[-26, 6], [-6, 6]], [[6, 6], [26, 6]]]) {
      ctx.beginPath(); ctx.moveTo(x + a[0], y + a[1]); ctx.quadraticCurveTo(x + (a[0] + b[0]) / 2, y + (a[1] > 0 ? 22 : -22), x + b[0], y + b[1]); ctx.stroke();
    }
  }
  if (e.question) {
    ctx.fillStyle = INK; ctx.font = 'bold 110px sans-serif'; ctx.fillText('?', cx + 128, 370);
  }
  if (e.mustache) {
    ctx.fillStyle = '#3b2a20'; ctx.beginPath();
    ctx.ellipse(cx - 34, mY - 34, 40, 16, 0.25, 0, 7); ctx.ellipse(cx + 34, mY - 34, 40, 16, -0.25, 0, 7); ctx.fill();
  }
  if (e.glasses) {
    ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 9;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * sep, eyY, 64, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - sep + 64, eyY - 6); ctx.quadraticCurveTo(cx, eyY - 24, cx + sep - 64, eyY - 6); ctx.stroke();
  }
}

export function faceTexture(exprName, opts = {}) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const ctx = c.getContext('2d');
  const e = { ...(EXPRESSIONS[exprName] || EXPRESSIONS.neutral), ...(opts.face || {}) };
  let skin = opts.skin || '#f4efe6';
  if (e.pale) skin = '#e3e8f0';
  if (e.green) skin = '#e4f0d6';
  ctx.fillStyle = skin; ctx.fillRect(0, 0, 2048, 1024);
  drawFace(ctx, e, skin);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- body
const mat = (color, rough = 0.55) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });

function stripeTexture(a, b) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(0, i * 32, 64, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function limb(len, r, m) {
  const g = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), m);
  g.position.y = -len / 2; g.castShadow = true; return g;
}

// outfit: { top:'hoodie'|'shirt'|'suit'|'stripes'|'dress'|'uniform', color, color2, hair:'spiky'|'bun'|'ponytail'|'bald'|'beanie'|'cap'|'curly', hairColor, shoes, face:{mustache,glasses}, scale }
export function makeCharacter(outfit = {}) {
  const o = { top: 'hoodie', color: '#ff7a1a', color2: '#ffffff', hair: 'spiky', hairColor: '#1f1d24', shoes: '#f2f2f2', shoeSole: '#e8423a', limbs: INK, ...outfit };
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const limbMat = mat(o.limbs, 0.4);

  // torso
  const torso = new THREE.Group(); torso.position.y = 1.08; body.add(torso);
  let torsoMat = mat(o.color);
  if (o.top === 'stripes') torsoMat = new THREE.MeshStandardMaterial({ map: stripeTexture(o.color, o.color2), roughness: 0.6 });
  const tMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.55, 8, 20), torsoMat);
  tMesh.position.y = 0.45; tMesh.scale.set(1, 1, 0.82); tMesh.castShadow = true; torso.add(tMesh);
  if (o.top === 'dress') {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.8, 28, 1, true), mat(o.color)); skirt.position.y = 0.12; skirt.castShadow = true;
    skirt.material.side = THREE.DoubleSide; torso.add(skirt);
  }
  if (o.top === 'hoodie') {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.13, 12, 28), mat(o.color)); hood.rotation.x = Math.PI / 2 - 0.35; hood.position.set(0, 0.92, -0.08); hood.castShadow = true; torso.add(hood);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.06), mat(new THREE.Color(o.color).multiplyScalar(0.82))); pocket.position.set(0, 0.24, 0.31); torso.add(pocket);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26), mat('#ffffff')); st.position.set(s * 0.09, 0.68, 0.33); torso.add(st); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03), mat('#ffffff')); tip.position.set(s * 0.09, 0.55, 0.33); torso.add(tip); }
  }
  if (o.top === 'suit') {
    const v = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 3), mat('#ffffff')); v.rotation.x = Math.PI; v.position.set(0, 0.74, 0.3); v.scale.z = 0.3; torso.add(v);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.03), mat(o.color2)); tie.position.set(0, 0.66, 0.335); torso.add(tie);
  }
  if (o.top === 'uniform') {
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 6), mat('#f2c84b', 0.3)); badge.rotation.x = Math.PI / 2; badge.position.set(0.17, 0.62, 0.33); torso.add(badge);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 32), mat('#1a1a1a')); belt.rotation.x = Math.PI / 2; belt.position.y = 0.16; belt.scale.set(1, 0.82, 1); torso.add(belt);
  }

  // head
  const neck = new THREE.Group(); neck.position.y = 0.98; torso.add(neck);
  const headG = new THREE.Group(); headG.position.y = 0.88; neck.add(headG);
  const headMat = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), headMat); head.scale.set(1, 0.96, 0.96); head.castShadow = true; headG.add(head);
  const hairMat = mat(o.hairColor, 0.7);
  if (o.hair === 'spiky') {
    const spikes = [[0, 22, 0.78], [-32, 26, 0.6], [32, 26, 0.6], [-18, 4, 0.62], [18, 2, 0.6], [0, -14, 0.55], [-40, -6, 0.45], [40, -8, 0.45], [0, -36, 0.45]];
    for (const [az, el, h] of spikes) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.27, h, 12), hairMat); c.castShadow = true;
      const g = new THREE.Group(); g.rotation.set((-el - 2) * D - 0.2, az * D, 0); g.rotation.order = 'YXZ';
      c.position.y = 0.93 + h / 2 - 0.08; g.add(c); headG.add(g);
    }
  } else if (o.hair === 'bun' || o.hair === 'ponytail' || o.hair === 'curly') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.03, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.36), hairMat); cap.rotation.x = -0.32; cap.castShadow = true; headG.add(cap);
    if (o.hair === 'bun') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), hairMat); b.position.set(0, 0.98, -0.42); b.castShadow = true; headG.add(b); }
    if (o.hair === 'ponytail') { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.7, 6, 12), hairMat); p.position.set(0, 0.2, -1.02); p.rotation.x = 0.25; p.castShadow = true; headG.add(p); }
    if (o.hair === 'curly') for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), hairMat); b.position.set(Math.cos(a) * 0.62, 0.82, Math.sin(a) * 0.62 - 0.1); headG.add(b); }
  } else if (o.hair === 'beanie') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat); cap.position.y = 0.06; cap.castShadow = true; headG.add(cap);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.1, 10, 48), mat(new THREE.Color(o.hairColor).multiplyScalar(0.75))); band.rotation.x = Math.PI / 2; band.position.y = 0.36; headG.add(band);
  } else if (o.hair === 'cap') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.88, 0.42, 36), hairMat); crown.position.y = 0.86; crown.castShadow = true; headG.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 32, 1, false, -Math.PI / 2, Math.PI), mat('#111')); brim.position.set(0, 0.66, 0.5); headG.add(brim);
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 6), mat('#f2c84b', 0.3)); badge.rotation.x = Math.PI / 2 - 0.1; badge.position.set(0, 0.9, 0.9); headG.add(badge);
  } else if (o.hair === 'tophat') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.9, 32), hairMat); crown.position.y = 1.28; crown.castShadow = true; headG.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 32), hairMat); brim.position.y = 0.85; headG.add(brim);
  }

  // arms (l = screen-left = -x, r = screen-right = +x)
  const arms = {};
  for (const [k, s] of [['l', -1], ['r', 1]]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.43, 0.82, 0); torso.add(sh);
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), o.top === 'stripes' ? torsoMat : mat(o.color)); sh.add(sleeve);
    sh.add(limb(0.42, 0.055, limbMat));
    const el = new THREE.Group(); el.position.y = -0.44; sh.add(el);
    el.add(limb(0.4, 0.05, limbMat));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), limbMat); hand.position.y = -0.46; hand.castShadow = true; el.add(hand);
    arms[k] = { sh, el, hand };
  }
  // legs
  const legs = {};
  for (const [k, s] of [['l', -1], ['r', 1]]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.17, 1.1, 0); body.add(hip);
    hip.add(limb(0.46, 0.06, limbMat));
    const kn = new THREE.Group(); kn.position.y = -0.5; hip.add(kn);
    kn.add(limb(0.44, 0.055, limbMat));
    const foot = new THREE.Group(); foot.position.y = -0.52; kn.add(foot);
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 6, 12), mat(o.shoes)); shoe.rotation.x = Math.PI / 2; shoe.position.set(0, -0.02, 0.08); shoe.scale.set(1.1, 1, 0.8); shoe.castShadow = true; foot.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.4), mat(o.shoeSole)); sole.position.set(0, -0.1, 0.08); foot.add(sole);
    legs[k] = { hip, kn, foot };
  }

  root.scale.setScalar(o.scale || 1);
  const ch = { root, body, torso, neck, headG, headMat, arms, legs, outfit: o, expr: null };
  ch.setFace = (name, extra) => {
    if (ch.headMat.map) ch.headMat.map.dispose();
    ch.headMat.map = faceTexture(name, { face: { ...(o.face || {}), ...(extra || {}) }, skin: o.skin }); ch.headMat.needsUpdate = true; ch.expr = name;
  };
  ch.setPose = (p) => applyPose(ch, typeof p === 'string' ? POSES[p] : p);
  ch.setFace('neutral'); ch.setPose('idle');
  return ch;
}

// ---------------------------------------------------------------- poses (degrees)
// la/ra: shoulder [x,y,z]; le/re: elbow; ll/rl: hip; lk/rk: knee x; torso, head: [x,y,z]; y: drop
export const POSES = {
  idle:      { la: [0, 0, -10], ra: [0, 0, 10], le: [-8, 0, 0], re: [-8, 0, 0] },
  wave:      { la: [0, 0, -10], ra: [-15, 0, 80], re: [0, 0, 60], head: [0, 0, -6] },
  cheer:     { la: [0, 0, -150], ra: [0, 0, 150], le: [0, 0, 20], re: [0, 0, -20], head: [-12, 0, 0], ll: [0, 0, -8], rl: [0, 0, 8] },
  shrug:     { la: [0, 0, -42], ra: [0, 0, 42], le: [0, 0, 110], re: [0, 0, -110], head: [0, 0, 10], torso: [0, 0, 0] },
  point:     { la: [0, 0, -10], ra: [0, -20, 92], re: [0, 0, 0], head: [0, 18, 0] },
  think:     { la: [-30, 0, -4], le: [-95, 30, 0], ra: [-55, 0, 18], re: [-120, 0, 0], head: [8, 0, 12] },
  sad:       { la: [8, 0, -3], ra: [8, 0, 3], head: [22, 0, 0], torso: [10, 0, 0] },
  angry:     { la: [0, 0, -32], ra: [0, 0, 32], le: [-50, 0, 30], re: [-50, 0, -30], ll: [0, 0, -12], rl: [0, 0, 12], torso: [6, 0, 0] },
  scared:    { la: [-70, 0, -18], ra: [-70, 0, 18], le: [-90, -20, 0], re: [-90, 20, 0], ll: [-20, 0, -10], rl: [-20, 0, 10], lk: 30, rk: 30, torso: [-8, 0, 0], y: 0.12 },
  run:       { la: [50, 0, -10], ra: [-55, 0, 10], le: [-80, 0, 0], re: [-80, 0, 0], ll: [-45, 0, 0], lk: 60, rl: [30, 0, 0], rk: 30, torso: [14, 0, 0], y: 0.05 },
  facepalm:  { ra: [-60, 0, -4], re: [-120, 28, 0], la: [0, 0, -10], head: [24, 0, 0], torso: [6, 0, 0] },
  sit_floor: { ll: [-88, 0, -8], rl: [-88, 0, 8], lk: 0, rk: 0, la: [10, 0, -24], ra: [10, 0, 24], y: 1.02, torso: [-6, 0, 0] },
  hands_hips:{ la: [0, 0, -40], ra: [0, 0, 40], le: [0, 0, 100], re: [0, 0, -100], head: [-6, 0, 0] },
  look_down: { la: [0, 0, -12], ra: [0, 0, 12], head: [30, 0, 0], torso: [12, 0, 0] },
};

function setRot(obj, a) { obj.rotation.set((a?.[0] || 0) * D, (a?.[1] || 0) * D, (a?.[2] || 0) * D); }
export function applyPose(ch, p) {
  setRot(ch.arms.l.sh, p.la); setRot(ch.arms.r.sh, p.ra);
  setRot(ch.arms.l.el, p.le); setRot(ch.arms.r.el, p.re);
  setRot(ch.legs.l.hip, p.ll); setRot(ch.legs.r.hip, p.rl);
  ch.legs.l.kn.rotation.set((p.lk || 0) * D, 0, 0); ch.legs.r.kn.rotation.set((p.rk || 0) * D, 0, 0);
  ch.legs.l.foot.rotation.set(-(p.lk || 0) * D * 0.5 - ((p.ll?.[0] || 0) * D) * 0.3, 0, 0);
  ch.legs.r.foot.rotation.set(-(p.rk || 0) * D * 0.5 - ((p.rl?.[0] || 0) * D) * 0.3, 0, 0);
  setRot(ch.torso, p.torso); setRot(ch.headG, p.head);
  ch.body.position.y = -(p.y || 0);
}
export function lerpPose(a, b, t) {
  const A = POSES[a] || a, B = POSES[b] || b, out = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const va = A[k] ?? (Array.isArray(B[k]) ? [0, 0, 0] : 0), vb = B[k] ?? (Array.isArray(A[k]) ? [0, 0, 0] : 0);
    out[k] = Array.isArray(va) ? va.map((v, i) => v + (vb[i] - v) * t) : va + (vb - va) * t;
  }
  return out;
}

// ---------------------------------------------------------------- cast
export const CAST = {
  milo:    { name: 'MILO (main)', top: 'hoodie', color: '#ff7a1a', hair: 'spiky', hairColor: '#1f1d24', shoes: '#f4f4f4', shoeSole: '#e8423a' },
  boss:    { name: 'The Boss', top: 'suit', color: '#2f3442', color2: '#c4232f', hair: 'bald', shoes: '#2a1d16', shoeSole: '#111', face: { mustache: true } },
  grandma: { name: 'Grandma', top: 'dress', color: '#8b5fbf', hair: 'bun', hairColor: '#cfcfd6', shoes: '#6b4a3a', shoeSole: '#3a2a20', face: { glasses: true } },
  thief:   { name: 'The Thief', top: 'stripes', color: '#22232b', color2: '#f1f1f1', hair: 'beanie', hairColor: '#2b2b33', shoes: '#333', shoeSole: '#111' },
  officer: { name: 'Officer', top: 'uniform', color: '#2d5bd1', hair: 'cap', hairColor: '#1d2e66', shoes: '#151515', shoeSole: '#000' },
  girl:    { name: 'Lily', top: 'dress', color: '#e8435a', hair: 'ponytail', hairColor: '#5a3220', shoes: '#ffffff', shoeSole: '#e8435a' },
};
