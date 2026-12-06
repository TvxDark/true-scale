// DEX: 2D adult-doodle stick figure, drawn as SVG so he looks identical every time.
const INK = '#111';
const EXPR = {
  neutral:   { brows: [0, 0], eyes: 'open', pupil: [0, 0], mouth: 'M -18 0 L 18 0' },
  deadpan:   { brows: [6, 6], eyes: 'half', pupil: [0, 4], mouth: 'M -16 2 L 16 2', bags: true },
  shocked:   { brows: [-14, -14], eyes: 'wide', pupil: [0, 0], mouth: 'o', sweat: true },
  terrified: { brows: [-16, 8], eyes: 'wide', pupil: [0, -2], mouth: 'scream', sweat: true, pale: true },
  smug:      { brows: [8, -10], eyes: 'half', pupil: [6, 2], mouth: 'M -18 4 Q 4 10 22 -8' },
  angry:     { brows: [14, 14], eyes: 'angry', pupil: [0, 2], mouth: 'teeth' },
  disgusted: { brows: [10, -6], eyes: 'squint', pupil: [0, 0], mouth: 'M -22 6 Q -8 -6 4 4 Q 14 12 24 -2', green: true },
  sad:       { brows: [-12, 6], eyes: 'open', pupil: [0, 6], mouth: 'M -18 8 Q 0 -8 18 8', tear: true },
  evil:      { brows: [16, 16], eyes: 'angry', pupil: [0, 0], mouth: 'M -26 -4 Q 0 22 26 -4', grin: true },
  dead:      { brows: [0, 0], eyes: 'x', mouth: 'M -14 4 Q 0 -2 14 4', tongue: true },
};

function eye(x, y, e, side) {
  const [px, py] = e.pupil || [0, 0];
  if (e.eyes === 'x') return `<path d="M ${x - 12} ${y - 12} L ${x + 12} ${y + 12} M ${x + 12} ${y - 12} L ${x - 12} ${y + 12}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
  const ry = e.eyes === 'wide' ? 24 : e.eyes === 'squint' ? 10 : 18, rx = e.eyes === 'wide' ? 20 : 16;
  const pr = e.eyes === 'wide' ? 5 : 7;
  let s = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="4.5"/>`;
  s += `<circle cx="${x + px}" cy="${y + py}" r="${pr}" fill="${INK}"/>`;
  if (e.eyes === 'half') s += `<path d="M ${x - rx - 3} ${y - ry - 3} H ${x + rx + 3} V ${y + 1} H ${x - rx - 3} Z" fill="var(--skin)"/><path d="M ${x - rx} ${y} H ${x + rx}" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  if (e.eyes === 'angry') { const inX = side < 0 ? x + rx : x - rx, outX = side < 0 ? x - rx : x + rx; s += `<path d="M ${outX - side * 4} ${y - ry - 4} L ${inX + side * 4} ${y - ry - 4} L ${inX + side * 4} ${y - 2} Z" fill="var(--skin)"/><path d="M ${outX} ${y - ry + 4} L ${inX} ${y - 3}" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`; }
  if (e.bags) s += `<path d="M ${x - 12} ${y + 24} Q ${x} ${y + 30} ${x + 12} ${y + 24}" stroke="#8a7d9c" stroke-width="3" fill="none"/>`;
  return s;
}

export function head(exprName, o = {}) {
  const e = EXPR[exprName] || EXPR.neutral;
  const skin = e.pale ? '#e6ebf2' : e.green ? '#e3eccf' : '#fbf6ec';
  let s = `<g style="--skin:${skin}">`;
  s += `<ellipse cx="0" cy="0" rx="92" ry="86" fill="${skin}" stroke="${INK}" stroke-width="6"/>`;
  // stubble (adult cue)
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.18 + 0.64 * (i / 25)); const r = 70 + (i % 3) * 6; s += `<circle cx="${(Math.cos(a) * r * 0.95).toFixed(1)}" cy="${(Math.sin(a) * r * 0.86 + 6).toFixed(1)}" r="1.8" fill="#9a958c"/>`; }
  // hair: messy black crown
  s += `<path d="M -84 -30 Q -96 -70 -60 -84 L -52 -104 L -30 -88 L -14 -112 L 6 -90 L 28 -110 L 40 -86 L 66 -98 L 64 -72 Q 96 -60 86 -28 Q 60 -58 26 -60 Q -10 -50 -40 -62 Q -66 -52 -84 -30 Z" fill="${INK}"/>`;
  s += eye(-34, -6, e, -1) + eye(34, -6, e, 1);
  const [bl, br] = e.brows;
  s += `<path d="M -54 ${-36 - bl * -0.2} L -16 ${-36 + bl}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
  s += `<path d="M 16 ${-36 + br} L 54 ${-36 - br * -0.2}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
  // mouth
  const my = 42;
  if (e.mouth === 'o') s += `<ellipse cx="0" cy="${my + 4}" rx="14" ry="20" fill="#3b1216" stroke="${INK}" stroke-width="5"/>`;
  else if (e.mouth === 'scream') s += `<path d="M -22 ${my - 8} Q 0 ${my - 14} 22 ${my - 8} Q 20 ${my + 34} 0 ${my + 34} Q -20 ${my + 34} -22 ${my - 8} Z" fill="#3b1216" stroke="${INK}" stroke-width="5"/><path d="M -18 ${my - 6} H 18" stroke="#fff" stroke-width="6"/>`;
  else if (e.mouth === 'teeth') s += `<rect x="-26" y="${my - 8}" width="52" height="20" rx="6" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M -9 ${my - 8} V ${my + 12} M 9 ${my - 8} V ${my + 12} M -26 ${my + 2} H 26" stroke="${INK}" stroke-width="3"/>`;
  else s += `<g transform="translate(0 ${my})"><path d="${e.mouth}" stroke="${INK}" stroke-width="6" fill="${e.grin ? '#3b1216' : 'none'}" stroke-linecap="round" stroke-linejoin="round"/>${e.grin ? '<path d="M -22 0 Q 0 6 22 0" stroke="#fff" stroke-width="5" fill="none"/>' : ''}</g>`;
  if (e.tongue) s += `<path d="M 2 ${my + 4} q 8 18 16 2" fill="#e8798a" stroke="${INK}" stroke-width="3"/>`;
  if (e.sweat) s += `<path d="M 74 -50 q 14 22 0 30 q -14 -8 0 -30 Z" fill="#8fd0ff" stroke="#2a78c2" stroke-width="3"/>`;
  if (e.tear) s += `<path d="M 40 14 q 8 16 0 22 q -8 -6 0 -22 Z" fill="#8fd0ff" stroke="#2a78c2" stroke-width="3"/>`;
  return s + '</g>';
}

// full body. pose: arm end points relative to shoulders, legs
const POSES = {
  stand:  { l: [-30, 95], r: [30, 95], legs: [[-26, 100], [26, 100]] },
  shrug:  { l: [-70, -10], r: [70, -10], legs: [[-24, 100], [24, 100]] },
  point:  { l: [-30, 95], r: [110, -20], legs: [[-26, 100], [26, 100]] },
  panic:  { l: [-60, -80], r: [60, -80], legs: [[-40, 96], [40, 96]] },
  run:    { l: [-70, 40], r: [60, -30], legs: [[-60, 80], [50, 90]] },
};
export function body(exprName, poseName = 'stand', o = {}) {
  const p = POSES[poseName] || POSES.stand;
  const coat = o.coat || '#2f3a4a', trim = o.trim || '#e8552d';
  let s = '<g>';
  // legs
  for (const [lx, ly] of p.legs) s += `<path d="M ${Math.sign(lx) * 14} 150 L ${lx} ${150 + ly}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><ellipse cx="${lx + Math.sign(lx) * 6}" cy="${150 + ly + 4}" rx="18" ry="9" fill="${INK}"/>`;
  // arms (behind hands drawn on top later)
  const sh = [[-44, 36], [44, 36]];
  const ends = [p.l, p.r];
  for (let i = 0; i < 2; i++) { const [sx, sy] = sh[i], [ex, ey] = ends[i]; s += `<path d="M ${sx} ${sy} Q ${sx + ex * 0.4} ${sy + ey * 0.6 + 10} ${sx + ex} ${sy + ey}" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="${sx + ex}" cy="${sy + ey}" r="10" fill="${INK}"/>`; }
  // torso: jacket
  s += `<path d="M -50 40 Q -56 110 -40 160 L 40 160 Q 56 110 50 40 Q 0 22 -50 40 Z" fill="${coat}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  s += `<path d="M 0 34 L 0 158" stroke="${INK}" stroke-width="3"/><path d="M -48 52 Q 0 40 48 52" stroke="${trim}" stroke-width="7" fill="none"/>`;
  s += `<g transform="translate(0 -52) scale(0.9)">${head(exprName)}</g>`;
  return s + '</g>';
}
export const EXPRESSIONS = Object.keys(EXPR);
