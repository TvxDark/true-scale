const fs = require('fs'); const { chromium } = require('playwright');
const lib = fs.readFileSync(__dirname + '/dex.js', 'utf8').replace(/export /g, '');
const page = (body, w, h) => `<!doctype html><html><head><style>

body{margin:0;width:${w}px;height:${h}px;font-family:'Inter',sans-serif;font-weight:800;overflow:hidden}</style></head><body>${body}<script>${lib};
document.querySelectorAll('[data-h]').forEach(g=>g.innerHTML=head(g.dataset.h));
document.querySelectorAll('[data-b]').forEach(g=>g.innerHTML=body(g.dataset.b,g.dataset.p||'stand'));
</script></body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  // 1) character sheet
  const E = ['neutral','deadpan','shocked','terrified','smug','angry','disgusted','sad','evil','dead'];
  const P = [['stand','neutral'],['shrug','deadpan'],['point','smug'],['panic','terrified'],['run','shocked']];
  let cells = E.map((e,i)=>`<g transform="translate(${130+(i%5)*250} ${230+Math.floor(i/5)*250})"><g data-h="${e}"></g><text x="0" y="122" text-anchor="middle" font-size="26">${e.toUpperCase()}</text></g>`).join('');
  cells += P.map(([po,e],i)=>`<g transform="translate(${130+i*250} ${850})"><g data-b="${e}" data-p="${po}"></g><text x="0" y="300" text-anchor="middle" font-size="26">${po.toUpperCase()}</text></g>`).join('');
  const sheet = `<svg width="1300" height="1200" xmlns="http://www.w3.org/2000/svg"><rect width="1300" height="1200" fill="#f3efe6"/>
  <text x="40" y="80" font-size="64" fill="#e8552d">DEX</text><text x="210" y="62" font-size="26" fill="#111">2D adult-doodle style · test · drawn 100% in code (SVG)</text>
  <text x="210" y="96" font-size="20" fill="#666">thick ink outline · stubble · eye bags · deadpan humour · same face every frame</text>${cells}</svg>`;
  await p.setViewportSize({ width: 1300, height: 1200 }); await p.setContent(page(sheet, 1300, 1200)); await p.waitForTimeout(300);
  await p.screenshot({ path: __dirname + '/DEX_sheet_2D.png' });
  // 2) thumbnail mockup 1280x720
  let rats = ''; for (let i = 0; i < 7; i++) rats += `<g transform="translate(${720 + i*70} ${640 - (i%2)*16})"><ellipse rx="26" ry="14" fill="#3a2f2a" stroke="#111" stroke-width="4"/><circle cx="22" cy="-6" r="10" fill="#3a2f2a" stroke="#111" stroke-width="4"/><circle cx="26" cy="-8" r="2.5" fill="#f33"/><path d="M -26 0 q -24 -6 -34 10" stroke="#111" stroke-width="4" fill="none"/></g>`;
  let houses = ''; for (let i = 0; i < 9; i++) { const x = i*150-20, h = 220 + (i*53%120); houses += `<path d="M ${x} 720 V ${720-h} L ${x+70} ${720-h-70} L ${x+140} ${720-h} V 720 Z" fill="#4a3a33" stroke="#111" stroke-width="5"/><rect x="${x+50}" y="${720-h+40}" width="34" height="40" fill="#f6b73c" stroke="#111" stroke-width="4"/>`; }
  const thumb = `<svg width="1280" height="720" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b0d0d"/><stop offset="1" stop-color="#b8441c"/></linearGradient></defs>
  <rect width="1280" height="720" fill="url(#g)"/>${houses}<rect y="600" width="1280" height="120" fill="#3b2a20" opacity="0.85"/>${rats}
  <g transform="translate(330 430) scale(2.35)"><g data-h="terrified"></g></g>
  <text x="1210" y="190" text-anchor="end" font-size="150" fill="#ffd400" stroke="#111" stroke-width="14" paint-order="stroke">1 DAY</text>
  <text x="1210" y="330" text-anchor="end" font-size="118" fill="#fff" stroke="#111" stroke-width="12" paint-order="stroke">YOU'D DIE</text>
  <path d="M 980 380 Q 960 470 860 520" stroke="#ff2a2a" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M 840 470 L 850 540 L 915 520" stroke="#ff2a2a" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const p2 = await b.newPage(); await p2.setViewportSize({ width: 1280, height: 720 }); await p2.setContent(page(thumb, 1280, 720)); await p.waitForTimeout(300);
  await p2.screenshot({ path: __dirname + '/DEX_thumbnail_test.png' });
  await b.close(); console.log('ok');
})();
