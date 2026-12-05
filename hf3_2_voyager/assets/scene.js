import { THREE, createWorld, makeEarth, makeMoon, makePlanet, makeSun, makeProbe, makeGlow, run, shot, clamp, ease, easeOut, easeIn, lerp, loglerp, V3, W, H } from "./lib/space.js";

const C = window.__CUTS; // [0, 3.92, 8.26, 10.74, 19.78, 22.99, 25.62, 28.13, end]
const L = [10.74, 13.6, 15.15, 17.1, 19.78]; // ladder sub-shots
const $ = (id) => document.getElementById(id);

const w = await createWorld({ textures: ["earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "moon.jpg", "sun.jpg", "neptune.jpg"] });
const earth = makeEarth(w), moon = makeMoon(w), nep = makePlanet(w, "neptune"), sun = makeSun(w), probe = makeProbe(w);
const pulse = makeGlow(w, 0xbfe6ff, w.softGlow), ring = makeGlow(w, 0x9fd8ff, w.softGlow);
const tails = [...Array(8)].map(() => makeGlow(w, 0x9fd8ff, w.softGlow));
const SUN = w.SUN, UP = V3(0, 1, 0), SIDE = new THREE.Vector3().crossVectors(SUN, UP).normalize();
probe.quaternion.setFromUnitVectors(V3(0, 0, 1), SUN);
probe.rotateZ(0.5);

// beam line (unit length along +z, scaled per shot)
const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
w.scene.add(beam);
// orbit ring for "circle Earth 7.5 times"
const orb = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.004, 8, 256),
  new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
orb.rotation.set(1.25, 0.2, 0.15); w.scene.add(orb);

const all = [earth.group, moon, nep, sun.mesh, probe, pulse, ring, beam, orb, ...tails];
const marker = $("marker"), mlabel = $("marker-label");
function mark(p, label, on) {
  const [x, y] = w.proj(p); marker.style.opacity = on; mlabel.style.opacity = on; mlabel.textContent = label;
  marker.style.transform = `translate(${x}px, ${y}px)`; mlabel.style.transform = `translate(${x}px, ${y}px) translate(-50%, -105px)`;
}
const fmt = (n) => Math.round(n).toLocaleString("en-US");

function render(t) {
  all.forEach((o) => (o.visible = false));
  w.sunSprite.visible = true; w.sunSprite.scale.setScalar(140); w.sunLight.intensity = 3.2;
  mark(V3(0, 0, 0), "", 0); $("ladder").style.opacity = 0; $("clock").style.opacity = 0;
  earth.spin(0.9 + t * 0.035); earth.uniforms.time.value = t; sun.uniforms.time.value = t;
  const [sc, lt, dur, k] = shot(C, t);
  const awayDir = (a, up = 0.2) => SUN.clone().multiplyScalar(Math.cos(a)).add(SIDE.clone().multiplyScalar(Math.sin(a))).add(UP.clone().multiplyScalar(up));

  if (sc === 0) {                       // probe hero
    probe.visible = true; w.sunSprite.scale.setScalar(30);
    w.place(V3(0, 1.2, 0), awayDir(lerp(1.05, 0.85, k), 0.28), lerp(17, 14.5, easeOut(k)), 760);
  } else if (sc === 1 || sc === 2) {    // pull back until Voyager is a speck
    probe.visible = true; w.sunSprite.scale.setScalar(30);
    const f = sc === 1 ? ease(k) * 0.75 : 0.75 + 0.25 * easeOut(k);
    const d = loglerp(14.5, 2.5e4, f);
    w.place(V3(0, 1.2, 0), awayDir(lerp(0.85, 0.35, f), lerp(0.28, 0.5, f)), d, 760);
    mark(V3(0, 0, 0), "VOYAGER 1", clamp((f - 0.45) * 6));
    if (sc === 2) $("cnt").textContent = fmt(26e9 * easeOut(clamp(lt / 1.6)));
  } else if (sc === 3) {                // light-travel ladder
    $("ladder").style.opacity = 1;
    const sub = t < L[1] ? 0 : t < L[2] ? 1 : t < L[3] ? 2 : 3, st = t - L[sub], sd = L[sub + 1] - L[sub];
    const rowT = [11.77, 13.86, 15.23, 17.17];
    rowT.forEach((r, i) => { const el = $("r" + i); el.style.opacity = clamp((t - r + 0.1) * 5); el.classList.toggle("on", i === sub && t >= r); });
    if (sub === 0) {                    // Earth -> Moon, real distance (60 Earth radii)
      earth.group.visible = moon.visible = true; earth.group.position.set(0, 0, 0);
      const M = V3(-6, 18, -57).normalize().multiplyScalar(60.3); moon.position.copy(M); moon.scale.setScalar(0.273); moon.rotation.y = 3.5;
      w.cam.position.set(2.6, -1.25, 3.4 - st * 0.08); w.cam.up.set(0, 1, 0); w.cam.lookAt(M.clone().multiplyScalar(0.42).add(V3(-0.6, -5.2, 0)));
      w.cam.near = 0.01; w.cam.far = 1e4; w.cam.updateProjectionMatrix(); w.cam.updateMatrixWorld(true);
      const f = clamp((t - 11.55) / 1.3);           // ~1.3 s at true light speed
      const a = M.clone().normalize().multiplyScalar(1.02), p = a.clone().lerp(M, easeIn(f) * 0.15 + f * 0.85);
      beam.visible = f > 0; beam.position.copy(a); beam.lookAt(M); beam.scale.set(0.012, 0.012, Math.max(1e-3, p.distanceTo(a)));
      pulse.visible = f > 0 && f < 1; pulse.position.copy(p); pulse.scale.setScalar(0.5);
      mark(M, "MOON", clamp((t - 11.7) * 5));
    } else if (sub === 1) {             // Sun
      sun.mesh.visible = true; sun.mesh.position.set(0, 0, 0); sun.mesh.scale.setScalar(1); w.sunSprite.visible = false;
      sun.mesh.rotation.y = 0.3 + t * 0.02;
      w.place(V3(0, 0, 0), V3(0.25, 0.1, 1), lerp(5.8, 5.2, st / sd), 780);
    } else if (sub === 2) {             // Neptune
      nep.visible = true; nep.position.set(0, 0, 0); nep.rotation.y = t * 0.05;
      w.place(V3(0, 0, 0), awayDir(0.95, 0.15), lerp(5.4, 4.9, st / sd), 780);
    } else {                            // Voyager: a full day
      probe.visible = true; w.sunSprite.scale.setScalar(30);
      w.place(V3(0, 1.2, 0), awayDir(lerp(-0.7, -0.9, st / sd), 0.2), lerp(22, 19, easeOut(st / sd)), 800);
    }
  } else if (sc === 4) {                // light laps Earth 7.5 times in one second
    earth.group.visible = orb.visible = pulse.visible = true; earth.group.position.set(0, 0, 0);
    tails.forEach((s) => (s.visible = true));
    w.place(V3(0, 0, 0), V3(-0.35, 0.2, 1), lerp(8.4, 7.8, k), 820);
    const f = clamp((t - 20.2) / 2.5); const laps = 7.5 * f;
    $("cnt2").textContent = "×" + (Math.floor(laps * 2) / 2).toFixed(1).replace(".0", "");
    orb.material.opacity = 0.15 + 0.5 * clamp(laps / 2);
    const at = (a) => V3(Math.cos(a) * 1.13, 0, Math.sin(a) * 1.13).applyEuler(orb.rotation);
    const a0 = laps * Math.PI * 2;
    pulse.position.copy(at(a0)); pulse.scale.setScalar(0.32);
    tails.forEach((s, i) => { s.position.copy(at(a0 - (i + 1) * 0.11)); s.scale.setScalar(0.24 * (1 - i / 9)); s.material.opacity = 0.7 * (1 - i / 8); });
    if (f >= 1) { pulse.visible = false; tails.forEach((s) => (s.visible = false)); }
  } else if (sc === 5) {                // ...and it still takes a whole day
    earth.group.visible = beam.visible = pulse.visible = true; earth.group.position.set(0, 0, 0);
    w.place(V3(0, 0, 0), V3(0.3, -0.25, 1), lerp(11, 13, k), 900);
    const dir = V3(0.55, 1, -0.6).normalize(), a = dir.clone().multiplyScalar(1.02);
    const len = lerp(0.5, 40, easeOut(k * 1.2));
    beam.position.copy(a); beam.lookAt(a.clone().add(dir)); beam.scale.set(0.02, 0.02, len);
    pulse.position.copy(a.clone().add(dir.clone().multiplyScalar(len))); pulse.scale.setScalar(0.6);
    $("clock").style.opacity = clamp(lt * 4);
    const h = 24 * easeOut(clamp(lt / (dur - 0.3)));
    $("clockarc").setAttribute("stroke-dashoffset", (540.4 * (1 - h / 24)).toFixed(1)); $("clocktxt").textContent = Math.floor(h) + " h";
  } else if (sc === 6) {                // farthest human-made object: from behind, the Sun a bright star beyond
    probe.visible = true; w.sunSprite.scale.setScalar(26); w.sunLight.intensity = 2.6;
    w.place(V3(0, 1.0, 0), awayDir(lerp(2.55, 2.4, k), 0.12), lerp(16, 13.5, easeOut(k)), 780);
  } else {                              // your message arrives
    probe.visible = true; w.sunSprite.scale.setScalar(30);
    w.place(V3(0, 1.0, 0), awayDir(lerp(1.35, 1.25, k), 0.22), lerp(16, 14, easeOut(k)), 760);
    const hit = 29.94, f = clamp((t - 28.25) / (hit - 28.25));
    const dish = probe.localToWorld(V3(0, 0, 0.8)), from = dish.clone().add(SUN.clone().multiplyScalar(40));
    if (t < hit) { pulse.visible = beam.visible = true; const p = from.clone().lerp(dish, easeIn(f) * 0.4 + f * 0.6);
      pulse.position.copy(p); pulse.scale.setScalar(1.6); beam.position.copy(from); beam.lookAt(dish); beam.scale.set(0.03, 0.03, p.distanceTo(from)); }
    else { ring.visible = true; const e = t - hit; ring.position.copy(dish); ring.scale.setScalar(2 + e * 16); ring.material.opacity = clamp(1 - e / 1.2); }
  }
  w.draw();
}
await run(w, render);
