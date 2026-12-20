import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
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

const TECH_SLUGS = [
  'trouble-sub-parse-yaml-error',
  'trouble-quic-http3-interference',
  'trouble-port-7890-occupied',
  'trouble-npm-pip-cert-proxy',
  'trouble-win-proxy-reset-cmd',
  'scenario-dev-github-docker',
  'scenario-linux-desktop-terminal',
  'trouble-github-git-push-fail'
];

async function run() {
  const routes = [
    '/',
    '/rankings/',
    '/plans/',
    '/brands/huanqiuti/',
    '/articles/',
    ...TECH_SLUGS.map((s) => `/articles/${s}/`)
  ];
  const { srv, url } = await startServer(parseGlobalHeaders());
  const port = 9400 + Math.floor(Math.random() * 180);
  const profileDir = path.join(reportsDir, '.chrome-b3r6');
  const chrome = spawn(chromeExe, [`--remote-debugging-port=${port}`, '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', `--user-data-dir=${profileDir}`, 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  const consoleErrs = [], pageErrs = [], overflows = [];
  let articlesCardCount = 0;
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
        await wait(100);
        const isArticle = rt.startsWith('/articles/') && rt !== '/articles/';
        const ev = await cdp.send('Runtime.evaluate', { returnByValue: true, expression: `({ ov: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: document.querySelectorAll('h1').length, faqs: document.querySelectorAll('.ss27-faq-item').length, cards: document.querySelectorAll('.ss27-grid-2 .ss27-card').length })` });
        const m = ev.result.value;
        if (m.ov > 1) overflows.push({ rt, vp: `${w}x${h}`, ov: m.ov });
        if (m.h1 !== 1) pageErrs.push(`H1=${m.h1} at ${rt}`);
        if (isArticle && m.faqs !== 10) pageErrs.push(`FAQ=${m.faqs} at ${rt}`);
        if (rt === '/articles/' && w === 1440) {
          articlesCardCount = m.cards;
          if (m.cards !== 140) pageErrs.push(`articles/index cards=${m.cards} expected=140`);
        }
      }
    }

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${url}/search/?q=${encodeURIComponent('Mihomo')}` });
    await wait(800);
    const sRes = await cdp.send('Runtime.evaluate', { returnByValue: true, expression: `({ count: document.getElementById('ss27-search-output')?.children.length || 0 })` });

    const ok = overflows.length === 0 && pageErrs.length === 0 && consoleErrs.length === 0 && articlesCardCount === 140 && sRes.result.value.count > 0;
    const rep = {
      generatedAt: new Date().toISOString(),
      routesChecked: routes.length,
      checks: routes.length * viewports.length,
      articlesIndexCardsRendered: articlesCardCount,
      overflows,
      pageErrs,
      consoleErrs,
      searchCheck: sRes.result.value,
      status: ok ? 'PASS' : 'FAIL'
    };
    fs.writeFileSync(path.join(reportsDir, 'batch03-r6-browser-qa.json'), JSON.stringify(rep, null, 2) + '\n', 'utf8');
    console.log(`BATCH03_R6_BROWSER_QA ${rep.status}: routes=${rep.routesChecked}, checks=${rep.checks}, indexCards=${articlesCardCount}, overflows=${overflows.length}, pageErrs=${pageErrs.length}, consoleErrs=${consoleErrs.length}, searchHits=${rep.searchCheck.count}`);
    if (!ok) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    srv.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}
run().catch((e) => { console.error(e); process.exit(1); });
