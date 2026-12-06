// Realistic planetary ground (metres): one polar-grid terrain mesh (dense near the centre, coarse far away, no seams),
// an exact heightAt(x, z) so rocks, landers and the astronaut sit ON the ground, seated rocks and pebbles,
// procedural regolith shading, and a sun shadow map.  Mercury (lunar-like regolith), Venus (Venera-13-style slabs), Mars (Jezero plains).
import { THREE, mulberry32, clamp, lerp } from "./space.js";

// ---------------------------------------------------------------- fast integer-hash value noise
function hi(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s = 0) { const xi = Math.floor(x), yi = Math.floor(y); let xf = x - xi, yf = y - yi; xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
  const a = hi(xi, yi, s), b = hi(xi + 1, yi, s), c = hi(xi, yi + 1, s), d = hi(xi + 1, yi + 1, s); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; }
export function fbm(x, y, o = 5, s = 0) { let v = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { v += a * vnoise(x, y, s + i * 17); n += a; x = x * 2.03 + 1.7; y = y * 2.03 - 3.1; a *= 0.5; } return v / n; }

// craters on a cell grid: one (maybe) per cell, hashed position and radius. Bowl depth ~0.2 r, raised rim.
function craterField(x, z, cell, rMin, rMax, prob, depth, seed) {
  const cx = Math.floor(x / cell), cz = Math.floor(z / cell); let h = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = cx + i, gz = cz + j; if (hi(gx, gz, seed) > prob) continue;
    const px = (gx + hi(gx, gz, seed + 1)) * cell, pz = (gz + hi(gx, gz, seed + 2)) * cell; const r = rMin + Math.pow(hi(gx, gz, seed + 3), 2.2) * (rMax - rMin);
    const q = Math.hypot(x - px, z - pz) / r; if (q > 1.7) continue;
    h += q < 1 ? r * depth * (q * q - 1) : 0; h += r * depth * 0.32 * Math.exp(-Math.pow((q - 1) / 0.22, 2)); }
  return h;
}
// Venus slabs: Voronoi plates, each slightly raised and tilted, with soil-filled cracks between
function slabs(x, z, cell, seed) {
  const cx = Math.floor(x / cell), cz = Math.floor(z / cell); let d1 = 9, d2 = 9, id = [0, 0], c1 = [0, 0];
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = cx + i, gz = cz + j; const px = (gx + 0.15 + 0.7 * hi(gx, gz, seed)) * cell, pz = (gz + 0.15 + 0.7 * hi(gx, gz, seed + 1)) * cell;
    const d = Math.hypot(x - px, z - pz); if (d < d1) { d2 = d1; d1 = d; id = [gx, gz]; c1 = [px, pz]; } else if (d < d2) d2 = d; }
  const edge = (d2 - d1) / cell; const up = 0.02 + 0.04 * hi(id[0], id[1], seed + 5); const tx = (hi(id[0], id[1], seed + 6) - 0.5) * 0.02, tz = (hi(id[0], id[1], seed + 7) - 0.5) * 0.02;
  const plate = up + tx * (x - c1[0]) + tz * (z - c1[1]); const soil = hi(id[0], id[1], seed + 8) < 0.22;   // some cells are soil patches, not rock
  const crack = clamp(edge / 0.06); return { h: soil ? 0.0 : plate * crack, edge, soil };
}

export const WORLDS = {
  mer: { R: 2.44e6, g: 3.7, rock: 0x857f78, soil: [0.30, 0.29, 0.275], soil2: [0.22, 0.21, 0.2], rough: 1 },
  ven: { R: 6.05e6, g: 8.87, rock: 0x6a625a, soil: [0.30, 0.27, 0.24], soil2: [0.2, 0.18, 0.16], rough: 1 },
  mar: { R: 3.39e6, g: 3.71, rock: 0x6e5646, soil: [0.62, 0.42, 0.27], soil2: [0.42, 0.27, 0.17], rough: 1 },
};

// height in metres at world (x, z): the single source of truth for the mesh and for placing things
const H0 = {};
export function heightAt(kind, x, z) { if (H0[kind] === undefined) { H0[kind] = 0; H0[kind] = rawHeight(kind, 0, 0); } return rawHeight(kind, x, z) - H0[kind]; }
function rawHeight(kind, x, z) {
  const d = Math.hypot(x, z); let y = 0;
  if (kind === "mer") {
    y = (fbm(x / 2600, z / 2600, 4, 1) - 0.5) * 140 + (fbm(x / 300, z / 300, 4, 2) - 0.5) * 14 + (fbm(x / 22, z / 22, 4, 3) - 0.5) * 1.0;
    y += craterField(x, z, 2200, 300, 1100, 0.45, 0.12, 11) + craterField(x, z, 380, 30, 160, 0.55, 0.17, 21) + craterField(x, z, 55, 4, 22, 0.5, 0.18, 31);
    if (d < 320) y += craterField(x, z, 7, 0.3, 2.6, 0.45, 0.16, 41) * clamp((320 - d) / 80);
    y += (fbm(x / 2.3, z / 2.3, 3, 4) - 0.5) * 0.09;
  } else if (kind === "ven") {
    y = (fbm(x / 2200, z / 2200, 4, 5) - 0.5) * 60 + (fbm(x / 160, z / 160, 3, 6) - 0.5) * 3;
    const vd = Math.hypot(x - 600, z + 3800); y += 900 * Math.exp(-Math.pow(vd / 1500, 1.6));   // shield volcano on the horizon
    if (d < 260) { const s = slabs(x, z, 2.6, 51); y += s.h * clamp((260 - d) / 60); }
    y += (fbm(x / 1.7, z / 1.7, 3, 7) - 0.5) * 0.03;
  } else if (kind === "mar") {
    y = (fbm(x / 3200, z / 3200, 4, 8) - 0.5) * 70 + (fbm(x / 420, z / 420, 4, 9) - 0.5) * 7 + (fbm(x / 35, z / 35, 3, 10) - 0.5) * 0.7;
    const ang = Math.atan2(z, x); const rim = 4800 + 500 * Math.sin(ang * 3 + 1);          // a distant crater rim on the horizon (Jezero-like)
    y += 320 * Math.exp(-Math.pow((d - rim) / 650, 2)) * (0.55 + 0.45 * fbm(ang * 4, 3, 3, 12));
    y += craterField(x, z, 140, 3, 16, 0.4, 0.07, 61);
    y += 0.035 * Math.sin(x * 2.1 + z * 0.7 + 3 * fbm(x / 6, z / 6, 2, 13)) * clamp(fbm(x / 20, z / 20, 2, 14) * 2 - 0.6);   // wind ripples
    y += (fbm(x / 1.9, z / 1.9, 3, 15) - 0.5) * 0.05;
  }
  y -= d * d / (2 * WORLDS[kind].R);    // planet curvature
  return y;
}
export function normalAt(kind, x, z, e = 0.15) {
  const hx = heightAt(kind, x + e, z) - heightAt(kind, x - e, z), hz = heightAt(kind, x, z + e) - heightAt(kind, x, z - e);
  return new THREE.Vector3(-hx, 2 * e, -hz).normalize();
}
// ground albedo variation (vertex colour, 0..1 mix between soil and soil2)
function albedoAt(kind, x, z) {
  if (kind === "mer") return clamp(0.5 + (fbm(x / 60, z / 60, 4, 70) - 0.5) * 1.4 + (fbm(x / 7, z / 7, 3, 71) - 0.5) * 0.5);
  if (kind === "ven") return clamp(0.55 + (fbm(x / 40, z / 40, 3, 72) - 0.5) * 1.2);
  return clamp(0.4 + (fbm(x / 90, z / 90, 4, 73) - 0.5) * 1.6 + (fbm(x / 9, z / 9, 3, 74) - 0.5) * 0.6);
}

// regolith detail texture (tileable 1024, grains + tiny pebbles), shared by all kinds and tinted per world
let DETAIL = null;
function detailTex() {
  if (DETAIL) return DETAIL;
  const R = 1024, c = document.createElement("canvas"); c.width = c.height = R; const g = c.getContext("2d"); const im = g.createImageData(R, R); const P = 64;
  const tn = (x, y, p, s) => { const xi = Math.floor(x), yi = Math.floor(y); let xf = x - xi, yf = y - yi; xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
    const m = (a) => ((a % p) + p) % p; const A = hi(m(xi), m(yi), s), B = hi(m(xi + 1), m(yi), s), C = hi(m(xi), m(yi + 1), s), D = hi(m(xi + 1), m(yi + 1), s); return A + (B - A) * xf + (C - A) * yf + (A - B - C + D) * xf * yf; };
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { let v = 0, a = 0.5, f = 1, n = 0;
    for (let o = 0; o < 5; o++) { v += a * tn(x / R * P / 8 * f, y / R * P / 8 * f, P / 8 * f, 90 + o); n += a; a *= 0.55; f *= 2; } v /= n;
    const grain = hi(x, y, 99); const i = (y * R + x) * 4; const k = clamp(0.62 + (v - 0.5) * 0.9 + (grain - 0.5) * 0.22); im.data[i] = im.data[i + 1] = im.data[i + 2] = k * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  const r = mulberry32(5); for (let k = 0; k < 2600; k++) { const x = r() * R, y = r() * R, s = 0.8 + Math.pow(r(), 3) * 5; const l = 120 + r() * 120;
    for (const [ox, oy] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) { g.fillStyle = `rgba(20,20,20,0.35)`; g.beginPath(); g.ellipse(x + ox + s * 0.35, y + oy + s * 0.35, s, s * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = `rgb(${l},${l},${l})`; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * 0.8, r() * 3, 0, 7); g.fill(); } }
  DETAIL = new THREE.CanvasTexture(c); DETAIL.wrapS = DETAIL.wrapT = THREE.RepeatWrapping; DETAIL.colorSpace = THREE.NoColorSpace; DETAIL.anisotropy = 8; DETAIL.generateMipmaps = true;
  return DETAIL;
}

// rock geometries: irregular, flat-bottomed (they rest on the ground), a few variants
function rockGeo(seed, detail, flat) {
  const g = new THREE.IcosahedronGeometry(1, detail); const p = g.attributes.position; const r = mulberry32(seed); const o = [r() * 9, r() * 9, r() * 9];
  const cuts = []; for (let i = 0; i < 3; i++) cuts.push([new THREE.Vector3(r() - 0.5, r() * 0.8, r() - 0.5).normalize(), 0.55 + r() * 0.35]);   // facets: planar chips
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let s = 0.78 + 0.32 * fbm(v.x * 1.3 + o[0], v.y * 1.3 + v.z * 0.7 + o[1], 4, seed) + 0.06 * (fbm(v.x * 6 + o[2], v.z * 6 + v.y * 3, 2, seed + 1) - 0.5);
    v.multiplyScalar(s); for (const [n, d] of cuts) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e * 0.85); }
    if (v.y < -0.15) v.y = -0.15 - (v.y + 0.15) * 0.15;      // flattened base
    p.setXYZ(i, v.x, v.y * flat, v.z); }
  g.computeVertexNormals(); return g;
}

export function makeGround(w, kind, { rings = 720, segs = 512, r0 = 0.25, r1 = 30000, rocks = true, rockSeed = 7 } = {}) {
  const Wd = WORLDS[kind];
  // ---- polar terrain mesh: rings spaced geometrically, so resolution follows distance from the centre (where the camera is)
  const nV = (rings + 1) * segs + 1; const pos = new Float32Array(nV * 3), col = new Float32Array(nV * 3); const idx = [];
  const q = Math.pow(r1 / r0, 1 / rings); const s1 = Wd.soil, s2 = Wd.soil2;
  const put = (k, x, z) => { const y = heightAt(kind, x, z); pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; const a = albedoAt(kind, x, z);
    col[k * 3] = lerp(s2[0], s1[0], a); col[k * 3 + 1] = lerp(s2[1], s1[1], a); col[k * 3 + 2] = lerp(s2[2], s1[2], a); };
  put(0, 0, 0);
  for (let i = 0; i <= rings; i++) { const r = r0 * Math.pow(q, i); for (let j = 0; j < segs; j++) { const a = (j + (i % 2) * 0.5) / segs * Math.PI * 2; put(1 + i * segs + j, Math.cos(a) * r, Math.sin(a) * r); } }
  for (let j = 0; j < segs; j++) idx.push(0, 1 + (j + 1) % segs, 1 + j);
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = 1 + i * segs + j, b = 1 + i * segs + (j + 1) % segs, c = 1 + (i + 1) * segs + j, d = 1 + (i + 1) * segs + (j + 1) % segs;
    if (i % 2 === 0) idx.push(a, b, c, b, d, c); else idx.push(a, d, c, a, b, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const dt = detailTex();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, map: dt, bumpMap: dt, bumpScale: 1.2 });
  const U = { tint: { value: new THREE.Color(1, 1, 1) } };
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    // the map/bump are sampled in world xz at two scales (0.9 m and 6.1 m) and faded out with distance, so they never tile visibly
    const samp = `vec2 wA = vWp.xz / 0.9, wB = mat2(0.825, 0.565, -0.565, 0.825) * vWp.xz / 6.1 + 0.37; float dist = length(vViewPosition); float fA = 1.0 - smoothstep(6.0, 30.0, dist), fB = 1.0 - smoothstep(25.0, 140.0, dist);`;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform vec3 tint;")
      .replace("#include <map_fragment>", `${samp}
        float dA = texture2D(map, wA).r, dB = texture2D(map, wB).r; float dtl = mix(1.0, dA / 0.62, fA) * mix(1.0, dB / 0.62, fB * 0.7);
        diffuseColor.rgb *= tint * dtl;
        #ifdef VENUS
        { vec2 p = vWp.xz / 2.6; p += 0.35 * vec2(sin(p.y * 1.7 + sin(p.x * 0.9)), sin(p.x * 1.9 + sin(p.y * 1.1))) + 0.12 * vec2(sin(p.y * 6.3), sin(p.x * 5.7)); vec2 ip = floor(p), fp = fract(p); float d1 = 8.0, d2 = 8.0; vec2 id = ip;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 h = fract(sin(vec2(dot(ip + g, vec2(127.1, 311.7)), dot(ip + g, vec2(269.5, 183.3)))) * 43758.5453);
            float d = length(g + 0.15 + 0.7 * h - fp); if (d < d1) { d2 = d1; d1 = d; id = ip + g; } else if (d < d2) d2 = d; }
          float e = d2 - d1; float hid = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453); float soil = step(hid, 0.2);
          float fv = 1.0 - smoothstep(25.0, 90.0, dist);
          float crack = smoothstep(0.012, 0.05, e); float lip = 1.0 + 0.25 * (1.0 - smoothstep(0.05, 0.12, e));
          vec3 plate = vec3(1.25, 1.18, 1.1) * (0.85 + 0.3 * hid) * lip * mix(1.0, dA / 0.62, 0.5);
          vec3 c = mix(vec3(0.74, 0.66, 0.6), plate, crack * (1.0 - soil));
          diffuseColor.rgb *= mix(vec3(1.0), c, fv); }
        #endif`)
      .replace("#include <bumpmap_pars_fragment>", `#ifdef USE_BUMPMAP
        uniform sampler2D bumpMap; uniform float bumpScale;
        vec2 dHdxy_fwd() { vec2 wA = vWp.xz / 0.9, wB = mat2(0.825, 0.565, -0.565, 0.825) * vWp.xz / 6.1 + 0.37; float dist = length(vViewPosition); float fA = 1.0 - smoothstep(6.0, 30.0, dist), fB = 1.0 - smoothstep(25.0, 140.0, dist);
          vec2 dSTdx = dFdx(wA), dSTdy = dFdy(wA); float H = texture2D(bumpMap, wA).x * fA;
          float dBx = bumpScale * (texture2D(bumpMap, wA + dSTdx).x * fA - H), dBy = bumpScale * (texture2D(bumpMap, wA + dSTdy).x * fA - H);
          vec2 dSTdx2 = dFdx(wB), dSTdy2 = dFdy(wB); float H2 = texture2D(bumpMap, wB).x * fB;
          dBx += bumpScale * 0.6 * (texture2D(bumpMap, wB + dSTdx2).x * fB - H2); dBy += bumpScale * 0.6 * (texture2D(bumpMap, wB + dSTdy2).x * fB - H2);
          return vec2(dBx, dBy); }
        vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
          vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) ); vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) ); vec3 vN = surf_norm;
          vec3 R1 = cross( vSigmaY, vN ); vec3 R2 = cross( vN, vSigmaX ); float fDet = dot( vSigmaX, R1 ) * faceDirection;
          vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 ); return normalize( abs( fDet ) * surf_norm - vGrad ); }
        #endif`); };
  if (kind === "ven") mat.defines = { VENUS: "" };
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.frustumCulled = false;
  const group = new THREE.Group(); group.add(mesh);

  // ---- rocks, seated: each is sunk into the ground by a third of its height and tilted to the local slope
  const rockMat = new THREE.MeshStandardMaterial({ color: Wd.rock, roughness: 0.92, metalness: 0, map: dt, bumpMap: dt, bumpScale: 2.5 });
  const pebbleMat = rockMat;
  const flat = kind === "ven" ? 0.32 : kind === "mer" ? 0.75 : 0.62;
  const gBig = [rockGeo(rockSeed + 1, 4, flat), rockGeo(rockSeed + 2, 4, flat * 0.9), rockGeo(rockSeed + 3, 4, flat * 1.1)];
  const gSmall = rockGeo(rockSeed + 9, 1, flat);
  const placed = [];
  if (rocks) {
    const r = mulberry32(rockSeed * 101 + kind.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const big = gBig.map((gg) => { const m = new THREE.InstancedMesh(gg, rockMat, 260); m.castShadow = true; m.receiveShadow = true; m.count = 0; m.frustumCulled = false; group.add(m); return m; });
    const small = new THREE.InstancedMesh(gSmall, pebbleMat, 9000); small.receiveShadow = true; small.castShadow = true; small.count = 0; small.frustumCulled = false; group.add(small);
    const dens = { mer: [0.55, 1.0], ven: [0.35, 0.7], mar: [0.9, 1.3] }[kind];
    const add = (im, x, z, s, sy) => { const y = heightAt(kind, x, z); const n = normalAt(kind, x, z, Math.max(0.1, s));
      Q.setFromUnitVectors(up, n).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.283));
      M.compose(new THREE.Vector3(x, y - s * sy * 0.12, z), Q, new THREE.Vector3(s * (0.8 + r() * 0.5), s * sy, s * (0.8 + r() * 0.5))); im.setMatrixAt(im.count++, M); };
    // boulders and rocks (0.15 - 2 m), denser near the centre where the camera is
    for (let i = 0; i < 2400 && big.some((m) => m.count < 260); i++) { const d = 3 + Math.pow(r(), 2.2) * 400, a = r() * 6.283, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const s = (0.12 + Math.pow(r(), 5) * (kind === "mar" ? 1.4 : 1.2) * dens[1]) * clamp(0.25 + d / 25, 0.25, 1); if (r() > dens[0]) continue; const m = big[i % 3]; if (m.count >= 260) continue;
      add(m, x, z, s, kind === "ven" ? 0.8 : 1); placed.push([x, z, s]); }
    // pebbles (2 - 15 cm), only near the camera
    for (let i = 0; i < (kind === "ven" ? 2500 : 9000); i++) { const d = 0.8 + Math.pow(r(), 1.6) * 45, a = r() * 6.283, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const s = 0.02 + Math.pow(r(), 3) * 0.13 * dens[1]; add(small, x, z, s, 1); }
    big.forEach((m) => (m.instanceMatrix.needsUpdate = true)); small.instanceMatrix.needsUpdate = true;
    group.userData.rockMeshes = [...big, small];
  }
  w.scene.add(group); group.visible = false;
  return { group, mesh, mat, rockMat, U, kind, placed,
    // keep a clear patch (e.g. where a lander or astronaut stands): hide rocks inside radius rr of (x, z)
    clear(x, z, rr) { for (const m of group.userData.rockMeshes || []) { const M = new THREE.Matrix4(), p = new THREE.Vector3();
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); p.setFromMatrixPosition(M); if (Math.hypot(p.x - x, p.z - z) < rr) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); } } m.instanceMatrix.needsUpdate = true; } },
    h: (x, z) => heightAt(kind, x, z), n: (x, z) => normalAt(kind, x, z) };
}

// ---------------------------------------------------------------- sun shadows (directional light, box around a focus point)
export function enableShadows(w, size = 4096) {
  w.renderer.shadowMap.enabled = true; w.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const L = w.sunLight; L.castShadow = true; L.shadow.mapSize.set(size, size); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; L.shadow.radius = 2;
  if (!L.target.parent) w.scene.add(L.target);
  return function shadowBox(focus, half = 20, on = true) {
    L.castShadow = on; if (!on) return; const d = w.SUN.clone().normalize();
    L.position.copy(focus).addScaledVector(d, half * 4); L.target.position.copy(focus); L.target.updateMatrixWorld();
    const c = L.shadow.camera; c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = half * 0.5; c.far = half * 8; c.updateProjectionMatrix(); L.shadow.needsUpdate = true;
  };
}

// ---------------------------------------------------------------- environment map for metal and visors (sky above, ground below)
export function makeEnv(w, sky, ground, sunDir, sunCol = [6, 5.6, 5]) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { sky: { value: new THREE.Color(...sky) }, gr: { value: new THREE.Color(...ground) }, sd: { value: sunDir.clone().normalize() }, sc: { value: new THREE.Color(...sunCol) } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 sky, gr, sd, sc; varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = mix(gr, sky, smoothstep(-0.04, 0.06, d.y)); c = mix(c, gr * 1.6, smoothstep(0.02, -0.02, d.y) * smoothstep(-0.4, -0.02, d.y));
      c += sc * pow(max(dot(d, sd), 0.0), 600.0) * 20.0 + sc * pow(max(dot(d, sd), 0.0), 12.0) * 0.15; gl_FragColor = vec4(c, 1.0); }` })));
  const pm = new THREE.PMREMGenerator(w.renderer); const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}
