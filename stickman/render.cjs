// usage: node render.cjs <jobs.json>  -- jobs: [{fn:'cell'|'hero', args:{...}, out:'file.png'}]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = __dirname;
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); });
}).listen(0, async () => {
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('console', m => { if (m.type() === 'error') console.log('PAGE', m.text()); });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:${port}/${process.argv[3] || ''}`);
  await p.waitForFunction('window.ready === true', null, { timeout: 60000 });
  const jobs = JSON.parse(fs.readFileSync(process.argv[2]));
  for (const j of jobs) {
    const url = await p.evaluate(([fn, a]) => window[fn](a), [j.fn, j.args || {}]);
    fs.writeFileSync(path.join(root, j.out), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close(); srv.close(); console.log('done', jobs.length);
});
