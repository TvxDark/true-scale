// node shoot.js <projdir> <outdir> <scale> t1 t2 ...   -> outdir/t.jpg (canvas only)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const [proj, out, scale, ...ts] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.wav': 'audio/wav' };
const srv = http.createServer((q, r) => { const f = path.join(proj, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const port = srv.address().port; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('PAGE', m.type(), m.text().slice(0, 300)); });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  const t0 = Date.now(); await p.goto(`http://127.0.0.1:${port}/test.html`); await p.waitForFunction(() => window.__ok === 1, null, { timeout: 600000 });
  console.log('init', (Date.now() - t0) / 1000);
  for (const t of ts) { const t1 = Date.now(); await p.evaluate((t) => window.__render3d(t), +t);
    const d = await p.evaluate((s) => { const c = document.getElementById('gl'); const o = document.createElement('canvas'); o.width = 1920 * s; o.height = 1080 * s; o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.88); }, +scale);
    fs.writeFileSync(path.join(out, `${t}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(t, (Date.now() - t1) / 1000); }
  await b.close(); srv.close();
});
