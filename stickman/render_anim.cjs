// usage: node render_anim.cjs <fps> <seconds> <outdir> [t1,t2,... test times]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = __dirname;
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/anim.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': u.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); });
}).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction('window.animReady === true', null, { timeout: 60000 });
  const [fps, secs, out, tests] = [+process.argv[2], +process.argv[3], process.argv[4], process.argv[5]];
  fs.mkdirSync(path.join(root, out), { recursive: true });
  const times = tests ? tests.split(',').map(Number) : [...Array(Math.round(fps * secs)).keys()].map(i => i / fps);
  for (let i = 0; i < times.length; i++) {
    const url = await p.evaluate(t => window.frame(t), times[i]);
    fs.writeFileSync(path.join(root, out, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close(); srv.close(); console.log('frames', times.length);
});
