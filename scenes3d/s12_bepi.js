// Short #12: BepiColombo reaches Mercury after 8 years of falling toward the Sun (ESA/JAXA, Nov-Dec 2026).
// Spacecraft scenes in metres; schematic solar system in arbitrary units (orbits not to scale).
import { THREE, createWorld, makePlanet, makeSun, makeTrail, run, clamp, ease, easeOut, easeIn, lerp, V3, W, H, mulberry32 } from "./lib/space.js";

const SH = window.__SHOTS;
const $ = (id) => document.getElementById(id);
const w = await createWorld({ textures: ["mercury.jpg", "venus.jpg", "earth_day.jpg", "sun.jpg"], exposure: 1.05, sun: [1, 0.12, 0.3] });
const SUN0 = w.SUN.clone();
w.sunLight.intensity = 4.2;

// ---------------------------------------------------------------- Mercury (radius 1 = 2,440 km), no atmosphere
const merc = makePlanet(w, "mercury"); merc.children[0].visible = false; merc.material.roughness = 0.95;
merc.material.bumpMap = w.T.mercury; merc.material.bumpScale = 3;

// ---------------------------------------------------------------- BepiColombo (metres): MPO + Mio + sunshade, optional transfer module
const craft = new THREE.Group(); w.scene.add(craft);
const foil = new THREE.MeshStandardMaterial({ color: 0xd8c07a, roughness: 0.35, metalness: 0.75, envMap: w.env, envMapIntensity: 0.9 });
const white = new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.5, metalness: 0.1, envMap: w.env, envMapIntensity: 0.5 });
const panel = new THREE.MeshStandardMaterial({ color: 0x1b2f63, roughness: 0.3, metalness: 0.6, emissive: 0x050a18, envMap: w.env, envMapIntensity: 1.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.6, metalness: 0.4 });
const mpo = new THREE.Group(); craft.add(mpo);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 3.9), foil); mpo.add(b);
  const rad = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.08, 3.6), white); rad.position.set(0, 1.12, 0); mpo.add(rad);
  for (let i = 0; i < 5; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.35, 0.04), white); fin.position.set(0, 1.3, -1.4 + i * 0.7); fin.rotation.x = 0.5; mpo.add(fin); }
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), dark); arm.rotation.z = Math.PI / 2; arm.position.set(-2.3, -0.3, 0); mpo.add(arm);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.05, 2.2), panel); wing.position.set(-7.1, -0.3, 0); wing.rotation.x = 0.6; mpo.add(wing);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 12, 0, Math.PI * 2, 0, 1.0), white); dish.position.set(1.1, -0.2, 1.6); dish.rotation.x = -1.2; mpo.add(dish);
  const noz = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 16, 1, true), dark); noz.position.set(0, 0, -2.2); noz.rotation.x = -Math.PI / 2; mpo.add(noz); }
const mio = new THREE.Group(); craft.add(mio);
{ const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x3a3f55, roughness: 0.4, metalness: 0.5, envMap: w.env })); mio.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.35, 8), white); band.position.y = 0.55; mio.add(band);
  for (let i = 0; i < 4; i++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3.5, 4), dark); a.rotation.z = Math.PI / 2; a.rotation.y = i * Math.PI / 2; a.position.y = 0; mio.add(a); }
  mio.rotation.x = Math.PI / 2; mio.position.set(0, 0, 2.75); }
const shade = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.6, 1.4, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.8, side: THREE.DoubleSide }));
shade.rotation.x = Math.PI / 2; shade.position.set(0, 0, 2.75); craft.add(shade);
const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.4, 20, 1, true).translate(0, -1.7, 0), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
flame.rotation.x = -Math.PI / 2; flame.position.set(0, 0, -2.45); mpo.add(flame);
const flameGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color: 0xffc080, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
flameGlow.position.set(0, 0, -2.7); flameGlow.scale.set(4, 4, 1); mpo.add(flameGlow);

// ---------------------------------------------------------------- schematic solar system (top view)
const sun = makeSun(w); sun.mesh.visible = false;
const orbs = new THREE.Group(); w.scene.add(orbs);
const circ = (r, n = 240) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push(V3(Math.cos(a) * r, 0, Math.sin(a) * r)); } return p; };
const R = { mercury: 11, venus: 19, earth: 27 };
const rings = Object.entries(R).map(([n, r]) => { const m = makeTrail(w, circ(r), 0.06, 0x9fd8ff, 0.35, 600); w.scene.remove(m); orbs.add(m); return m; });
const dots = {}; for (const [n, r, c, s] of [["mercury", R.mercury, 0xb8b0a8, 0.55], ["venus", R.venus, 0xf0d6a0, 0.8], ["earth", R.earth, 0x6fa8ff, 0.85]]) {
  const d = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 12), new THREE.MeshBasicMaterial({ color: c })); orbs.add(d); dots[n] = d; }
// the spiral path: from Earth's orbit inward, looping past Venus, then many loops near Mercury
const path = []; for (let i = 0; i <= 900; i++) { const f = i / 900; const a = f * Math.PI * 2 * 7.5;
  const r = f < 0.35 ? lerp(R.earth, R.venus, ease(f / 0.35)) : f < 0.6 ? lerp(R.venus, R.mercury + 2.5, ease((f - 0.35) / 0.25)) : lerp(R.mercury + 2.5, R.mercury + 0.4, (f - 0.6) / 0.4);
  path.push(V3(Math.cos(a) * r * (1 + 0.06 * Math.sin(a * 0.5)), 0, Math.sin(a) * r)); }
const spiral = makeTrail(w, path, 0.12, 0xffd60a, 0.95, 3000); w.scene.remove(spiral); orbs.add(spiral);
const probeDot = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color: 0xffe066, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
probeDot.scale.set(3, 3, 1); orbs.add(probeDot);
// flyby pops: 1 Earth, 2 Venus, 6 Mercury (at their fractions along the path)
const FLY = [["earth", 0.04], ["venus", 0.3], ["venus", 0.42], ["mercury", 0.62], ["mercury", 0.68], ["mercury", 0.75], ["mercury", 0.82], ["mercury", 0.89], ["mercury", 0.95]];
const pops = FLY.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: w.glow, color: 0xff7a3a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); orbs.add(s); return s; });

// ---------------------------------------------------------------- orbits around Mercury: planned (58 h) vs actual (75 h)
const ell = (a, e, n = 300) => { const p = []; for (let i = 0; i <= n; i++) { const th = i / n * Math.PI * 2; const r = a * (1 - e * e) / (1 + e * Math.cos(th)); p.push(V3(Math.cos(th) * r - a * e * 0 , 0, Math.sin(th) * r)); } return p; };
const oPlan = makeTrail(w, ell(5.2, 0.62), 0.03, 0x9fd8ff, 0.5, 800); const oReal = makeTrail(w, ell(6.2, 0.68), 0.045, 0xffd60a, 0.95, 800);

// ---------------------------------------------------------------- helpers
const labs = [1, 2, 3, 4].map((i) => $("lab" + i)); const mk = $("mk");
function label(el, pos, op, dy, text, dx = 0) { const [x, y, z] = w.proj(pos); el.style.opacity = z < 1 ? op : 0; if (text != null) el.textContent = text;
  const lx = Math.min(Math.max(x - el.offsetWidth / 2 + dx, 36), 1080 - 36 - el.offsetWidth);
  el.style.transform = `translate(${lx}px, ${y - dy - 25}px)`; }
function setSunDir(v) { w.SUN.copy(v).normalize(); w.sunLight.position.copy(w.SUN); w.sunSprite.position.copy(w.SUN).multiplyScalar(400); }
function look(pos, target, fov = 40, roll = 0) {
  w.cam.position.copy(pos); w.cam.up.set(Math.sin(roll), Math.cos(roll), 0); w.cam.lookAt(target); w.cam.fov = fov;
  const d = pos.distanceTo(target); w.cam.near = Math.max(1e-3, d * 0.002); w.cam.far = d * 2000 + 1e6; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
  w.bgCam.fov = fov; w.bgCam.updateProjectionMatrix();
}
function reset() {
  merc.visible = false; merc.position.set(0, 0, 0); merc.scale.setScalar(1); craft.visible = false; craft.position.set(0, 0, 0); craft.rotation.set(0, 0, 0);
  mio.position.set(0, 0, 2.75); mio.rotation.set(Math.PI / 2, 0, 0); shade.visible = true; flame.visible = flameGlow.visible = false;
  sun.mesh.visible = false; orbs.visible = false; oPlan.visible = oReal.visible = false; w.sunSprite.visible = true; w.sunSprite.scale.setScalar(140);
  setSunDir(SUN0); labs.forEach((l) => { l.style.opacity = 0; l.style.color = ""; }); mk.style.opacity = 0; w.ambient.intensity = 0.06;
  rings.forEach((r) => (r.visible = true)); spiral.visible = true; Object.values(dots).forEach((d) => (d.visible = true)); probeDot.visible = true; probeDot.scale.set(3, 3, 1);
}
const MP = V3(17000, -9000, 9000);                       // Mercury far behind the craft (km-ish scale doesn't matter on screen)

function render(t) {
  let i = 0; for (let j = 0; j < SH.length; j++) if (t >= SH[j].s) i = j;
  const S = SH[i], lt = t - S.s, dur = S.e - S.s, k = clamp(lt / dur); reset(); const sh = S.shot;
  if (sh === "hook") {                                     // the craft in the Sun's glare
    craft.visible = true; craft.rotation.set(0.15, 0.2 + t * 0.03, 0.05); setSunDir(V3(0.7, 0.45, 0.6)); w.ambient.intensity = 0.15;
    look(V3(lerp(19, 16, ease(k)), 5, lerp(15, 12.5, ease(k))), V3(-3, -0.5, 0.5), 44, 0.08);
    { const vd = V3(-3, -0.5, 0.5).sub(w.cam.position).normalize(); w.sunSprite.position.copy(vd.add(V3(0, 0.22, 0)).normalize().multiplyScalar(400)); w.sunSprite.scale.setScalar(lerp(120, 170, k)); }
    label(labs[0], V3(0, 2, 0), clamp((lt - 0.6) * 3), 110, "BEPICOLOMBO · ESA + JAXA");
  } else if (sh === "mercury" || sh === "end") {           // Mercury hero
    merc.visible = true; merc.rotation.y = 2.2 + t * 0.03; setSunDir(V3(0.35, 0.3, 1));
    const d = sh === "end" ? lerp(3.0, 4.2, ease(k)) : lerp(4.6, 3.3, easeOut(k));
    look(V3(-0.6, 0.35, 1).normalize().multiplyScalar(d), V3(0, sh === "end" ? -0.1 : 0.15, 0), 40);
    if (sh === "mercury") label(labs[0], V3(0, 0, 0), clamp((lt - 0.8) * 3), -560, "SMALLEST PLANET · CLOSEST TO THE SUN");
  } else if (sh === "brake" || sh === "fly") {             // schematic: spiralling in toward the Sun
    orbs.visible = true; sun.mesh.visible = true; sun.mesh.scale.setScalar(3.2); w.sunSprite.visible = false; sun.uniforms.time.value = t * 3;
    for (const [n, r] of Object.entries(R)) { const a = t * (n === "mercury" ? 0.5 : n === "venus" ? 0.2 : 0.12) + (n === "earth" ? 0 : 1.5); dots[n].position.set(Math.cos(a) * r, 0, Math.sin(a) * r); }
    const f = sh === "brake" ? lerp(0, 0.35, ease(k)) : lerp(0.35, 1.0, clamp(lt / (dur - 0.4)));
    spiral.reveal(f); const pp = spiral.curve.getPoint(clamp(f)); probeDot.position.copy(pp);
    pops.forEach((p, j) => { const g = (f - FLY[j][1]) * 14; p.visible = g > 0; const tgt = spiral.curve.getPoint(FLY[j][1]); p.position.copy(tgt); p.scale.setScalar(4 * clamp(g) * (1.4 - 0.4 * clamp(g - 1))); p.material.opacity = 1 - 0.5 * clamp(g - 1); });
    look(V3(0, lerp(80, 72, ease(k)), lerp(42, 38, ease(k))), V3(0, 0, sh === "brake" ? 3 : 0), 44);
    if (sh === "brake") { label(labs[0], pp, clamp(lt * 3), 50, "BEPICOLOMBO"); label(labs[1], V3(0, 0, 0), clamp((lt - 1.5) * 3), -90, "FALLING IN = SPEEDING UP"); }
    else {
      const nE = FLY.filter((x) => x[0] === "earth" && f > x[1]).length, nV = FLY.filter((x) => x[0] === "venus" && f > x[1]).length, nM = FLY.filter((x) => x[0] === "mercury" && f > x[1]).length;
      label(labs[0], V3(0, 0, 0), 1, -620, `EARTH ×${nE}   VENUS ×${nV}   MERCURY ×${nM}`);
      label(labs[1], pp, clamp(lt * 3), 50, "BEPICOLOMBO");
    }
  } else if (sh === "arrive" || sh === "glitch") {         // the capture burn, then the glitch
    craft.visible = true; shade.visible = true; merc.visible = true; merc.position.copy(MP); merc.scale.setScalar(6000); merc.rotation.y = 2.5;
    setSunDir(V3(-0.2, 0.6, 0.8)); w.ambient.intensity = 0.12;
    const burning = sh === "arrive" ? clamp(lt * 2) : (k < 0.32 ? 1 : 0);
    const flick = 0.85 + 0.15 * Math.sin(t * 61) * Math.sin(t * 23);
    flame.visible = flameGlow.visible = burning > 0; flame.scale.set(1, burning * flick * (sh === "glitch" && k > 0.25 ? 1 - (k - 0.25) * 14 : 1), 1);
    craft.rotation.set(0.1, 0.5 + t * 0.01, 0.02);
    const shake = sh === "glitch" && k > 0.32 ? 0.1 * Math.sin(t * 50) * Math.exp(-(k - 0.32) * 6) : 0;
    look(V3(lerp(-15, -13, ease(k)) + shake, 3.5 + shake, lerp(-9, -7.5, ease(k))), V3(0, 1.2, -1.5), 46, 0.05);
    { const vd = V3(0, 1.2, -1.5).sub(w.cam.position).normalize(); const up = V3(0, 1, 0).applyQuaternion(w.cam.quaternion);
      merc.position.copy(w.cam.position).addScaledVector(vd, 30000).addScaledVector(up, -10500); }
    if (sh === "arrive") label(labs[0], V3(0, -2.5, -3.5), clamp((lt - 0.6) * 3), -40, "BRAKING INTO ORBIT");
    else { label(labs[0], V3(0, -2.5, -3.5), clamp((k - 0.3) * 6), -40, "⚠ BURN CUT SHORT"); labs[0].style.color = "#ff5a3c"; }
  } else if (sh === "orbit") {                             // planned vs actual orbit
    merc.visible = true; merc.rotation.y = 1.5 + t * 0.03; setSunDir(V3(1, 0.35, 0.3)); oPlan.visible = oReal.visible = true;
    oPlan.reveal(1); oReal.reveal(ease(clamp((lt - 0.6) / 1.4)));
    const th = lt * 0.7; const pr = oReal.curve.getPoint((th / (Math.PI * 2)) % 1); probeDot.visible = true; orbs.visible = true;
    rings.forEach((r) => (r.visible = false)); spiral.visible = false; Object.values(dots).forEach((d) => (d.visible = false)); pops.forEach((p) => (p.visible = false));
    probeDot.position.copy(pr); probeDot.scale.setScalar(1.2);
    { const tg = V3(-2.9, 0, 0); w.cam.position.set(-2.9, lerp(35, 33, ease(k)), 0.01); w.cam.up.set(1, 0, 0); w.cam.lookAt(tg); w.cam.fov = 40; w.cam.near = 0.1; w.cam.far = 1e5; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true); }
    label(labs[0], oPlan.curve.getPoint(0.5), clamp((lt - 0.3) * 3), 330, "PLANNED · 58 h"); labs[0].style.color = "#9fd8ff";
    label(labs[1], oReal.curve.getPoint(0.5), clamp((lt - 1.2) * 3), 40, "ACTUAL · 75 h", 250);
  } else if (sh === "hot") {                                // day 430 C, night -180 C
    merc.visible = true; merc.rotation.y = 0.8; setSunDir(V3(1, 0.05, -0.05)); w.ambient.intensity = 0.02;
    look(V3(0, 0.3, lerp(5.8, 5.4, ease(k))), V3(0, -0.15, 0), 42);
    label(labs[0], V3(0.6, 0.35, 0.75), clamp((lt - 0.2) * 3), 0, "430°C ☀"); labs[0].style.color = "#ff8c3c";
    label(labs[1], V3(-0.6, -0.2, 0.75), clamp((lt - 2.2) * 3), 0, "−180°C ❄"); labs[1].style.color = "#9fd8ff";
  } else if (sh === "split") {                              // MPO and Mio go their separate ways
    craft.visible = true; shade.visible = false; merc.visible = true; merc.position.set(-15000, -9000, 15000); merc.scale.setScalar(6000); setSunDir(V3(0.6, 0.5, 0.6)); w.ambient.intensity = 0.12;
    const g = ease(clamp((lt - 0.8) / (dur - 1.0)));
    mio.position.set(0, g * 2.0, 2.75 + g * 9); mio.rotation.set(Math.PI / 2, g * 6, 0);
    craft.rotation.set(0.1, 0.3, 0); look(V3(25, 8, 13 + g * 5), V3(0, 1, 1.3 + g * 4.5), 48);
    const mw = mio.getWorldPosition(new THREE.Vector3()), pw = mpo.getWorldPosition(new THREE.Vector3());
    label(labs[0], pw, clamp((lt - 1.2) * 3), 120, "MPO · EUROPE (ESA)"); label(labs[1], mw, clamp((lt - 1.6) * 3), 90, "MIO · JAPAN (JAXA)"); labs[1].style.color = "#ff7a8a";
  }
  w.draw();
}
await run(w, render);
