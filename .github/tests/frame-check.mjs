// Opens the published frames in Chrome: no script error, every view drawn, totals equal to the totals of Board.
// Run: npm install --no-save playwright-core && node .github/tests/frame-check.mjs
import http from 'http'; import fs from 'fs'; import path from 'path'; import { chromium } from 'playwright-core';
const ROOT = process.env.SITE_ROOT || new URL('../..', import.meta.url).pathname, TYPES = { '.html': 'text/html', '.json': 'application/json', '.js': 'text/javascript', '.csv': 'text/csv' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/iframes/, '')); if (!f.startsWith(path.resolve(ROOT)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port + '/iframes/multiframe_02/app/';
const APPS = [
  ['0.27.0-v3', '&group=Test', ['overview,cfo,score', 'map,revenue,market', 'category,product,brand', 'allstores,stock,staff', 'parcel,channels&kpis=0', 'plants,allfac&kpis=0', 'allwh&kpis=0', 'transport,network,supply&kpis=0', 'forecast,workflow', 'esg&kpis=0', 'pnl,balance,costs', 'sop,assort']],
  ['0.28.0-xmas', '&group=xmas&theme=xmas', ['overview', 'forecast', 'pnl']]];
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cx = await b.newContext({ viewport: { width: 1600, height: 900 }, bypassCSP: true }); // the security policy of the page also blocks the test driver
let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok   ' : 'FAIL ') + t); if (!ok) bad++; };
for (const [app, opt, lists] of APPS) {
  if (!fs.existsSync(path.join(ROOT, 'multiframe_02/app', app))) { say(false, app + ' is missing'); continue; }
  let control = null;
  for (const l of lists) {
    const pg = await cx.newPage(), er = []; pg.on('pageerror', e => er.push(String(e.message).slice(0, 200)));
    await pg.goto(base + app + '/index.html?host=board&lang=en&month=Nov.26&version=Actual' + opt + '&views=' + l);
    const drawn = await pg.waitForFunction(() => document.querySelectorAll('.screen.on .card, .screen.on canvas, .screen.on table').length > 0, null, { timeout: 60000 }).then(() => true, () => false);
    await pg.waitForTimeout(2500); if (!control) control = await pg.evaluate(() => typeof BSY === 'undefined' ? null : BSY.chk);
    say(drawn && !er.length, app + ' ' + l.split('&')[0] + (er.length ? ': ' + er[0] : drawn ? '' : ': nothing drawn')); await pg.close();
  }
  if (!control) say(process.env.CONTROL_OPTIONAL === '1', app + ' no control total published by Board yet');
  else { say(!control.gaps.length, app + ' reconciled with Board: ' + control.ok + ' of ' + control.n + ' totals, control of ' + control.at); control.gaps.slice(0, 10).forEach(g => console.log('     ', g.scenario, g.month, 'net sales', g.sales, 'units', g.units)); }
}
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
