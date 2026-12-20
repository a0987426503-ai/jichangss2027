import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
const shotsDir = path.join(reportsDir, 'screenshots');
fs.mkdirSync(shotsDir, { recursive: true });

const chromeExe = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
].find((p) => fs.existsSync(p));

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.json': 'application/json; charset=utf-8' };

function parseGlobalHeaders() {
  const hdrPath = path.join(root, 'public', '_headers');
  const out = {};
  let inGlobal = false;
  for (const raw of fs.readFileSync(hdrPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (!raw.startsWith(' ') && !raw.startsWith('\t')) { inGlobal = line === '/*'; continue; }
    if (inGlobal) { const i = line.indexOf(':'); if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  }
  return out;
}

function startServer(headers) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      let p = decodeURIComponent(u.pathname);
      if (p === '/favicon.ico') { res.statusCode = 204; res.end(); return; }
      if (p.endsWith('/')) p += 'index.html';
      let fp = path.join(distDir, p.replace(/^\//, ''));
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
      if (!fs.existsSync(fp)) { res.statusCode = 404; res.end('Not found'); return; }
      for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
      res.setHeader('Content-Type', MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream');
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}` }));
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
class CDP {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); }
  async connect() {
    await new Promise((r, j) => { this.ws.addEventListener('open', r, { once: true }); this.ws.addEventListener('error', j, { once: true }); });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.id && this.pending.has(m.id)) {
        const { r, j } = this.pending.get(m.id); this.pending.delete(m.id);
        if (m.error) j(new Error(m.error.message)); else r(m.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((r, j) => { this.pending.set(id, { r, j }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  close() { try { this.ws.close(); } catch {} }
}

const B4_SAMPLES = [
  'vs-huanqiuti-shandianshu-2027',
  'vs-dalaoyun-shenxingjiasu-2027',
  'vs-dalaoyun-shanyue-2027',
  'vs-shanyue-guangsuyun-2027',
  'vs-jilianyun-guangnianti-2027',
  'vs-lingdongyun-langwang-2027',
  'topic-runaway-early-signals',
  'topic-client-supply-chain-safety',
  'topic-browser-extension-vs-tun',
  'topic-doh-dot-doq-basics',
  'topic-annual-quota-carryover',
  'topic-annual-review-audit-2027'
];

async function capture(cdp, filename) {
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(shotsDir, filename), Buffer.from(shot.data, 'base64'));
  return filename;
}

async function run() {
  const routes = [
    '/',
    '/rankings/',
    '/plans/',
    '/brands/huanqiuti/',
    '/compare/',
    '/faq/',
    '/articles/',
    ...B4_SAMPLES.map((s) => `/articles/${s}/`)
  ];
  const { srv, url } = await startServer(parseGlobalHeaders());
  const port = 9420 + Math.floor(Math.random() * 180);
  const profileDir = path.join(reportsDir, '.chrome-b4');
  const chrome = spawn(chromeExe, [`--remote-debugging-port=${port}`, '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', `--user-data-dir=${profileDir}`, 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  const consoleErrs = [], pageErrs = [], overflows = [], screenshots = [];
  let articlesCardCount = 0;
  let footerSections = 0;
  let headerLinks = 0;
  let hasTgFooter = false;
  let visibleRssSitemap = 0;
  try {
    let ws = null;
    for (let i = 0; i < 40; i++) {
      await wait(250);
      try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find((t) => t.type === 'page' && t.webSocketDebuggerUrl); if (p) { ws = p.webSocketDebuggerUrl; break; } } catch {}
    }
    cdp = new CDP(ws);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    cdp.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.method === 'Runtime.exceptionThrown') pageErrs.push(m.params.exceptionDetails?.text || 'err');
      if (m.method === 'Log.entryAdded' && m.params.entry?.level === 'error') consoleErrs.push(m.params.entry.text);
    });

    const viewports = [[1440, 900], [390, 844]];
    for (const rt of routes) {
      for (const [w, h] of viewports) {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
        await cdp.send('Page.navigate', { url: `${url}${rt}` });
        await wait(120);
        const isArticle = rt.startsWith('/articles/') && rt !== '/articles/';
        const ev = await cdp.send('Runtime.evaluate', {
          returnByValue: true,
          expression: `({
            ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            h1: document.querySelectorAll('h1').length,
            faqs: document.querySelectorAll('.ss27-faq-item').length,
            cards: document.querySelectorAll('.ss27-grid-2 .ss27-card').length,
            footerSecs: document.querySelectorAll('footer section, footer .ss27-footer-col, footer nav').length,
            headerLinks: document.querySelectorAll('header nav a').length,
            tgFooter: (document.querySelector('footer')?.innerText || '').includes('@swbl1100'),
            rssSitemap: (document.body?.innerText || '').match(/\\b(RSS|Sitemap)\\b/gi)?.length || 0
          })`
        });
        const m = ev.result.value;
        if (m.ov > 1) overflows.push({ rt, vp: `${w}x${h}`, ov: m.ov });
        if (m.h1 !== 1) pageErrs.push(`H1=${m.h1} at ${rt}`);
        if (isArticle && m.faqs !== 10) pageErrs.push(`FAQ=${m.faqs} at ${rt}`);
        if (rt === '/articles/' && w === 1440) {
          articlesCardCount = m.cards;
          if (m.cards !== 200) pageErrs.push(`articles/index cards=${m.cards} expected=200`);
        }
        if (rt === '/' && w === 1440) {
          footerSections = m.footerSecs;
          headerLinks = m.headerLinks;
          hasTgFooter = m.tgFooter;
          visibleRssSitemap = m.rssSitemap;
          screenshots.push(await capture(cdp, 'batch04-home-desktop.png'));
        }
        if (rt === '/' && w === 390) screenshots.push(await capture(cdp, 'batch04-home-mobile.png'));
        if (rt === '/articles/' && w === 1440) screenshots.push(await capture(cdp, 'batch04-articles-index-desktop.png'));
        if (rt === '/articles/' && w === 390) screenshots.push(await capture(cdp, 'batch04-articles-index-mobile.png'));
        if (rt === '/articles/vs-huanqiuti-shandianshu-2027/' && w === 1440) screenshots.push(await capture(cdp, 'batch04-comparison-desktop.png'));
        if (rt === '/articles/topic-annual-review-audit-2027/' && w === 1440) screenshots.push(await capture(cdp, 'batch04-risk-desktop.png'));
        if (rt === '/articles/topic-annual-review-audit-2027/' && w === 390) screenshots.push(await capture(cdp, 'batch04-risk-mobile.png'));
      }
    }

    const searchQueries = ['年度复盘', 'DoQ', '环球梯 闪电鼠'];
    const searchChecks = [];
    for (const q of searchQueries) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await cdp.send('Page.navigate', { url: `${url}/search/?q=${encodeURIComponent(q)}` });
      await wait(700);
      const sRes = await cdp.send('Runtime.evaluate', { returnByValue: true, expression: `({ count: document.getElementById('ss27-search-output')?.children.length || 0 })` });
      searchChecks.push({ query: q, hits: sRes.result.value.count });
    }

    const allSearchOk = searchChecks.every((s) => s.hits > 0);
    const ok = overflows.length === 0 && pageErrs.length === 0 && consoleErrs.length === 0 &&
      articlesCardCount === 200 && allSearchOk && hasTgFooter && visibleRssSitemap === 0;
    const rep = {
      generatedAt: new Date().toISOString(),
      routesChecked: routes.length,
      checks: routes.length * viewports.length,
      articlesIndexCardsRendered: articlesCardCount,
      layoutChecks: { headerNavLinks: headerLinks, footerSections, hasTgFooter, visibleRssSitemap },
      searchChecks,
      screenshots,
      overflows,
      pageErrs,
      consoleErrs,
      status: ok ? 'PASS' : 'FAIL'
    };
    fs.writeFileSync(path.join(reportsDir, 'batch04-browser-qa.json'), JSON.stringify(rep, null, 2) + '\n', 'utf8');
    console.log(`BATCH04_BROWSER_QA ${rep.status}: routes=${rep.routesChecked}, checks=${rep.checks}, indexCards=${articlesCardCount}, headerLinks=${headerLinks}, footerSecs=${footerSections}, tgFooter=${hasTgFooter}, visibleRss=${visibleRssSitemap}, overflows=${overflows.length}, pageErrs=${pageErrs.length}, consoleErrs=${consoleErrs.length}, search=${JSON.stringify(searchChecks)}, shots=${screenshots.length}`);
    if (!ok) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    srv.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}
run().catch((e) => { console.error(e); process.exit(1); });
