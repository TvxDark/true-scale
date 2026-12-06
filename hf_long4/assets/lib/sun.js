// The Sun as real telescopes show it (SDO/HMI continuum, NSF Inouye): golden photosphere with limb darkening,
// fine granulation, faculae near the limb, and SMALL sunspot groups: dark brown umbra (never pure black) inside a lighter,
// filamented penumbra.  Also a red giant: few huge convection cells, deep limb darkening, soft edge (as in VLT images of pi1 Gruis).
import { THREE, mulberry32 } from "./space.js";

const NOISE = `
  float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  vec3 h33(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm3(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * vn3(p); p = p * 2.03 + 1.7; a *= 0.5; } return v; }
  // Worley: x = distance to nearest cell centre, y = edge distance (d2 - d1)
  vec2 worley(vec3 p, float t){ vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 g = vec3(float(x), float(y), float(z));
      vec3 o = h33(i + g); o = 0.5 + 0.4 * sin(t + 6.2831 * o); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    return vec2(d1, d2 - d1); }`;
const LOGV = { pv: "#include <common>\n#include <logdepthbuf_pars_vertex>\n", v: "#include <logdepthbuf_vertex>\n",
  pf: "#include <common>\n#include <logdepthbuf_pars_fragment>\n", f: "#include <logdepthbuf_fragment>\n", out: "#include <tonemapping_fragment>\n#include <colorspace_fragment>\n" };

// spot groups: [centre direction, [ [offset x, offset y, umbra radius], ... ] ] ; radii in radians of the unit sphere (Earth's radius = 0.0046)
export const SPOT_GROUPS = [
  [[0.32, 0.22, 1], [[0, 0, 0.0085], [0.03, -0.006, 0.006], [0.055, 0.004, 0.0035], [-0.022, 0.012, 0.0028], [0.075, -0.01, 0.0022]]],
  [[-0.38, -0.18, 1], [[0, 0, 0.006], [0.022, 0.005, 0.0035], [-0.015, -0.008, 0.002]]],
  [[0.05, -0.28, 1], [[0, 0, 0.0045], [0.018, 0.004, 0.0025]]],
  [[-0.1, 0.35, 1], [[0, 0, 0.0028], [0.012, -0.004, 0.0018]]],
  [[0.55, -0.05, 1], [[0, 0, 0.003]]],
];
export function makeSun2(w, { groups = SPOT_GROUPS } = {}) {
  const dirs = [], rads = [];
  for (const [c, list] of groups) { const n = new THREE.Vector3(...c).normalize(); const t1 = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize(); const t2 = new THREE.Vector3().crossVectors(t1, n);
    for (const [ox, oy, r] of list) { dirs.push(n.clone().addScaledVector(t1, ox).addScaledVector(t2, oy).normalize()); rads.push(r); } }
  const N = dirs.length;
  const uniforms = { time: { value: 0 }, spots: { value: 1 }, spotScale: { value: 1 }, bright: { value: 1 }, heat: { value: 0 }, dirs: { value: dirs }, rads: { value: rads }, gran: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms,
    vertexShader: LOGV.pv + `varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){ vO = normal; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOGV.v + `}`,
    fragmentShader: LOGV.pf + NOISE + `uniform float time, spots, spotScale, bright, heat, gran; uniform vec3 dirs[${N}]; uniform float rads[${N}];
      varying vec3 vN; varying vec3 vW; varying vec3 vO;
      void main(){\n` + LOGV.f + `
        vec3 n = normalize(vN), o = normalize(vO); float mu = clamp(dot(n, normalize(cameraPosition - vW)), 0.0, 1.0);
        // limb darkening (quadratic law) and its reddening toward the edge
        float I = 1.0 - 0.6 * (1.0 - mu) - 0.22 * (1.0 - mu) * (1.0 - mu);
        // granulation (fades out when the disc is small on screen) + supergranulation
        float px = length(fwidth(o)); float gFade = (1.0 - smoothstep(0.004, 0.012, px)) * gran;
        vec2 wg = worley(o * 260.0, time * 0.15); float g = mix(0.78, 1.04, smoothstep(0.0, 0.12, wg.y)) * (1.03 - 0.12 * wg.x);
        I *= mix(1.0, g, gFade * 0.55) * (0.97 + 0.06 * fbm3(o * 18.0));
        // faculae: bright mottling near the limb
        I *= 1.0 + 0.18 * smoothstep(0.55, 0.15, mu) * smoothstep(0.55, 0.75, fbm3(o * 40.0 + 3.0));
        // sunspots: umbra ~20% (dark brown), penumbra ~70% with radial filaments, ragged edges
        float S = 1.0; float pen = 0.0;
        for (int k = 0; k < ${N}; k++) { float r = rads[k] * spotScale; if (r <= 0.0 || spots <= 0.0) continue; vec3 d = dirs[k]; float ang = acos(clamp(dot(o, d), -1.0, 1.0)); if (ang > r * 3.2) continue;
          vec3 t1 = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0,1,0) : vec3(1,0,0))); vec3 t2 = cross(d, t1); vec3 q = o - d * dot(o, d); float th = atan(dot(q, t2), dot(q, t1));
          float edge = 1.0 + 0.18 * (fbm3(vec3(th * 2.0, float(k) * 7.0, 1.0)) - 0.5) * 2.0; float x = ang / (r * edge);
          float fil = 0.82 + 0.18 * sin(th * 70.0 + 4.0 * fbm3(vec3(th * 9.0, x * 3.0, float(k))));
          float um = smoothstep(1.0, 1.15, x); float pe = smoothstep(2.4, 2.25, x * (1.0 + 0.08 * sin(th * 5.0 + float(k))));
          float v = mix(0.2, mix(0.68 * fil, 1.0, 1.0 - pe), um); S = min(S, mix(1.0, v, spots)); pen = max(pen, (1.0 - um) * spots); }
        vec3 cC = vec3(1.0, 0.6, 0.19), cL = vec3(0.92, 0.32, 0.05);
        vec3 col = mix(cL, cC, pow(mu, 0.45)) * I * S;
        col = mix(col, col * vec3(1.0, 0.55, 0.38), pen * 0.6);        // the umbra is a deep red-brown, not black
        col *= 0.92 * bright; col = mix(col, vec3(1.0, 0.95, 0.85) * 4.0, heat);
        gl_FragColor = vec4(col, 1.0);\n` + LOGV.out + `}` });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), mat);
  const c = document.createElement("canvas"); c.width = c.height = 256; const g2 = c.getContext("2d"); const grd = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
  [[0, "rgba(255,180,90,0.32)"], [0.4, "rgba(255,180,90,0.32)"], [0.47, "rgba(255,160,70,0.16)"], [0.62, "rgba(255,140,60,0.05)"], [1, "rgba(0,0,0,0)"]].forEach(([o, s]) => grd.addColorStop(o, s));
  g2.fillStyle = grd; g2.fillRect(0, 0, 256, 256); const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace;
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75 })); corona.scale.setScalar(4.4); sun.add(corona);
  w.scene.add(sun);
  return { mesh: sun, uniforms, corona, dirs };
}

// red giant: big boiling cells, strong limb darkening, a soft extended edge (halo shell)
export function makeGiant(w) {
  const uniforms = { time: { value: 0 }, hot: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms,
    vertexShader: LOGV.pv + `varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){ vO = normal; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n` + LOGV.v + `}`,
    fragmentShader: LOGV.pf + NOISE + `uniform float time, hot; varying vec3 vN; varying vec3 vW; varying vec3 vO;
      void main(){\n` + LOGV.f + `
        vec3 n = normalize(vN), o = normalize(vO); float mu = clamp(dot(n, normalize(cameraPosition - vW)), 0.0, 1.0);
        vec2 c = worley(o * 2.2 + vec3(0.0, 0.0, time * 0.015), time * 0.06);
        float b1 = fbm3(o * 2.4 + vec3(time * 0.02)); float b2 = fbm3(o * 5.5 - vec3(time * 0.03));
        float m = 0.5 + 0.9 * (b1 - 0.5) + 0.35 * (b2 - 0.5) + 0.25 * (1.0 - smoothstep(0.0, 0.6, c.x));
        float I = pow(mu, 1.1) * clamp(m, 0.15, 1.2);
        vec3 col = mix(vec3(0.55, 0.08, 0.02), vec3(1.0, 0.45, 0.16), clamp(I * 1.2, 0.0, 1.0));
        col = mix(col, mix(vec3(0.95, 0.4, 0.1), vec3(1.0, 0.7, 0.35), clamp(I, 0.0, 1.0)), hot) * (0.25 + 1.2 * I);
        gl_FragColor = vec4(col, 1.0);\n` + LOGV.out + `}` });
  const g = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), mat);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.18, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { k: { value: 0.6 } },
    vertexShader: LOGV.pv + `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
` + LOGV.v + `}`,
    fragmentShader: LOGV.pf + `uniform float k; varying vec3 vN; varying vec3 vW; void main(){
` + LOGV.f + ` float mu = abs(dot(normalize(vN), normalize(cameraPosition - vW))); float a = pow(mu, 3.0) * k; gl_FragColor = vec4(vec3(1.0, 0.35, 0.12) * a, 1.0); }` }));
  g.add(halo); w.scene.add(g);
  return { mesh: g, uniforms, halo };
}
