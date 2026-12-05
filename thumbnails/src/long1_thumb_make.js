// Thumbnail for the long video. Serve a folder holding this page (as index.html) plus assets/tex and assets/lib from hf_long1 on :8765, then:
// P="jr=240&jx=1175&jy=50&jry=5.1&rx=0.42&rz=-0.12&sx=905&sy=468&nx=560&ny=60&ad=4.2&arx=0.25&ary=0.3&alr=-2.8&arr=2.75&as=0.45&ax=752&ay=200&arz=-2.3"
// A: TT=95 node long1_thumb_make.js A.jpg "$P&ux=390&uy=600&ur=40" a
// B: TT=95 TAGY=548 TAGF=32 node long1_thumb_make.js B.jpg "$P&ux=330&uy=455&ur=40" b
// node make.js OUT.jpg "query" [variant]   -> renders the 3D layers, then composes text on top (1280x720)
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
const [OUT, Q = "", V = "a"] = process.argv.slice(2);
const dir = __dirname;
(async () => {
  const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await br.newPage({ viewport: { width: 2560, height: 1440 } });
  p.on("console", (m) => m.type() === "error" && console.log("PAGE:", m.text())); p.on("pageerror", (e) => console.log("PAGEERR:", e.message));
  await p.goto("http://localhost:8765/index.html?" + Q); await p.waitForFunction("window.ready === true", null, { timeout: 120000 });
  const full = await p.evaluate(() => window.shoot("full")), front = await p.evaluate(() => window.shoot("front")), info = await p.evaluate(() => window.info);
  const save = (d, f) => fs.writeFileSync(path.join(dir, f), Buffer.from(d.split(",")[1], "base64"));
  save(full, "l_full.png"); save(front, "l_front.png");
  const b64 = (f) => "data:image/png;base64," + fs.readFileSync(path.join(dir, f)).toString("base64");
  const [hx, hy] = info.head, [fx, fy] = info.feet;
  const cx = (hx + fx) / 2, cy = (hy + fy) / 2, [sx0, sy0] = info.sat;
  const ang = Math.atan2(cy - sy0, cx - sx0) * 180 / Math.PI;           // trail points away from Saturn (behind the fall)
  const tag = V === "b" ? `<div class="tag">WHICH ONE KILLS YOU FIRST?</div>` : "";
  const html = `<html><head><style>
  body{margin:0;width:1280px;height:720px;overflow:hidden;background:#000;font-family:Inter,'Montserrat','Arial Black',sans-serif}
  .l{position:absolute;inset:0;background-size:1280px 720px}
  .neb{position:absolute;inset:0;background:radial-gradient(ellipse 520px 380px at 300px 330px,#3a1f7a55,#0000 70%),radial-gradient(ellipse 600px 420px at 1000px 380px,#ff8a2a1e,#0000 70%);mix-blend-mode:screen}
  .shade{position:absolute;inset:0;background:linear-gradient(90deg,#0009 0%,#0005 28%,#0000 46%)}
  .vig{position:absolute;inset:0;box-shadow:inset 0 0 160px 40px #000c}
  .t{position:absolute;left:40px;top:${process.env.TT || (V === "b" ? 118 : 150)}px;font-weight:900;color:#fff;line-height:.9}
  .a{font-size:70px;letter-spacing:-1px;text-shadow:0 4px 0 #000,0 0 22px #000;-webkit-text-stroke:2px #000;paint-order:stroke fill}
  .b{font-size:168px;letter-spacing:-5px;color:#FFD60A;margin-top:10px;-webkit-text-stroke:5px #1a0d00;paint-order:stroke fill;
     text-shadow:2px 2px 0 #e9a400,4px 4px 0 #d18f00,6px 6px 0 #b87a00,8px 8px 0 #9c6400,10px 10px 0 #7d4f00,12px 12px 0 #5a3800,16px 18px 26px #000e}
  .tag{position:absolute;left:0;top:${process.env.TAGY || 470}px;white-space:nowrap;padding:12px 24px;border-radius:14px;background:#ff2d20;color:#fff;font-size:${process.env.TAGF || 36}px;letter-spacing:-.5px;
     box-shadow:0 6px 0 #9e130a,0 10px 30px #000c;transform:rotate(-2deg)}
  .trail{position:absolute;left:${cx}px;top:${cy}px;width:330px;height:120px;transform-origin:0 50%;transform:rotate(${ang}deg) translateY(-50%);
     background:radial-gradient(ellipse 100% 42% at 0% 50%,#ffd9a055,#ff8a2a22 45%,#0000 75%);filter:blur(3px);mix-blend-mode:screen}
  .trail i{position:absolute;left:30px;height:3px;border-radius:3px;background:linear-gradient(90deg,#fff9,#fff0)}
  .you{position:absolute;left:${cx + (+process.env.YX || 60)}px;top:${cy - (+process.env.YY || 150)}px;color:#fff;font-weight:900;font-size:44px;padding:4px 16px;border-radius:12px;background:#ff2d20;
     box-shadow:0 4px 0 #9e130a,0 6px 20px #000a}
  .arrow{position:absolute;left:${cx + (+process.env.YX || 60)}px;top:${cy - (+process.env.YY || 150) + 58}px;width:50px;height:62px}
  </style></head><body>
  <div class="l" style="background-image:url(${b64("l_full.png")})"></div><div class="neb"></div><div class="shade"></div><div class="vig"></div>
  <div class="t"><div class="a">WHAT IF YOU</div><div class="b">FELL IN?</div>${tag}</div>
  <div class="trail"><i style="top:34px;width:230px"></i><i style="top:58px;width:290px"></i><i style="top:82px;width:200px"></i></div>
  <div class="l" style="background-image:url(${b64("l_front.png")})"></div>
  <div class="you">YOU</div>
  <svg class="arrow" viewBox="0 0 50 62"><path d="M40 4 Q 20 20 12 50" stroke="#000" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M40 4 Q 20 20 12 50" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M2 38 L12 56 L26 42" stroke="#000" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 38 L12 56 L26 42" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </body></html>`;
  const q = await br.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await q.setContent(html); await q.waitForTimeout(400); await q.screenshot({ path: OUT, type: "jpeg", quality: 94 });
  console.log(JSON.stringify(info)); await br.close();
})();
