import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
const shotDir = path.join(reportsDir, 'r1-screenshots');
fs.mkdirSync(shotDir, { recursive: true });

const EXPECTED_URLS = {
  '/brands/jilianyun/': 'https://vipmjj01.jlyvipaff.com/#/?code=jwCMOvQO',
  '/brands/guangnianti/': 'https://gnt001.gntvipaff.cc/#/?code=bB9oEFva'
};
const VALID_AFF_URLS = new Set(Object.values(EXPECTED_URLS));

const chromeExe = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
].find((p) => fs.existsSync(p));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8'
};

function parseGlobalHeaders() {
  const hdrPath = path.join(root, 'public', '_headers');
  const out = {};
  let inGlobal = false;
  for (const raw of fs.readFileSync(hdrPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (!raw.startsWith(' ') && !raw.startsWith('\t')) { inGlobal = line === '/*'; continue; }
    if (inGlobal) {
      const i = line.indexOf(':');
      if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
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

async function run() {
  const { srv, url } = await startServer(parseGlobalHeaders());
  const port = 9800 + Math.floor(Math.random() * 180);
  const profileDir = path.join(reportsDir, '.chrome-r1');
  const chrome = spawn(chromeExe, [
    `--remote-debugging-port=${port}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--user-data-dir=${profileDir}`,
    'about:blank'
  ], { stdio: 'ignore' });
  let cdp = null;
  const consoleErrs = [];
  const pageErrs = [];
  const checks = [];
  const shots = [];

  try {
    let ws = null;
    for (let i = 0; i < 40; i++) {
      await wait(250);
      try {
        const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        const p = l.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (p) { ws = p.webSocketDebuggerUrl; break; }
      } catch {}
    }
    if (!ws) throw new Error('Chrome DevTools WebSocket not available');

    cdp = new CDP(ws);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    cdp.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.method === 'Runtime.exceptionThrown') pageErrs.push(m.params.exceptionDetails?.text || 'exception');
      if (m.method === 'Log.entryAdded' && m.params.entry?.level === 'error') consoleErrs.push(m.params.entry.text);
    });

    const viewports = [[1440, 900], [390, 844]];
    const routes = [
      '/brands/jilianyun/',
      '/brands/guangnianti/',
      '/rankings/',
      '/articles/sujie-vs-guangnianti-annual-2027/'
    ];

    for (const rt of routes) {
      for (const [w, h] of viewports) {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
        await cdp.send('Page.navigate', { url: `${url}${rt}` });
        await wait(260);
        const ev = await cdp.send('Runtime.evaluate', {
          returnByValue: true,
          expression: `(() => {
            const html = document.documentElement.outerHTML;
            const links = Array.from(document.querySelectorAll('a[href]')).map(a => ({ href: a.getAttribute('href'), cls: a.className, text: (a.textContent || '').trim().slice(0, 40) }));
            const primaryLinks = links.filter(l => (l.cls || '').includes('ss27-btn-primary'));
            const unexpectedAffHosts = links
              .filter(l => l.href && (l.href.includes('jlyvipaff.com') || l.href.includes('gntvipaff.cc')))
              .filter(l => !${JSON.stringify(Object.values(EXPECTED_URLS))}.includes(l.href))
              .map(l => l.href);
            return {
              ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              h1: document.querySelectorAll('h1').length,
              primaryLinks,
              matchingAffLinks: links.filter(l => l.href && (l.href.includes('jlyvipaff.com') || l.href.includes('gntvipaff.cc'))),
              bannedHits: unexpectedAffHosts
            };
          })()`
        });
        const m = ev.result.value;
        const expected = EXPECTED_URLS[rt] || null;
        const exactHrefOk = expected
          ? m.matchingAffLinks.length > 0 && m.matchingAffLinks.every((l) => l.href === expected)
          : m.bannedHits.length === 0;
        const ok = m.ov <= 1 && m.h1 === 1 && m.bannedHits.length === 0 && exactHrefOk;
        checks.push({
          route: rt,
          viewport: `${w}x${h}`,
          overflow: m.ov,
          h1Count: m.h1,
          expectedUrl: expected,
          matchingAffLinks: m.matchingAffLinks,
          exactHrefOk,
          bannedHits: m.bannedHits,
          status: ok ? 'PASS' : 'FAIL'
        });

        if (rt in EXPECTED_URLS && w === 1440) {
          const slug = rt.includes('jilianyun') ? 'jilianyun' : 'guangnianti';
          const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
          const fname = `r1-brand-${slug}-desktop-1440.png`;
          fs.writeFileSync(path.join(shotDir, fname), Buffer.from(r.data, 'base64'));
          shots.push(`reports/r1-screenshots/${fname}`);
        }
        if (rt in EXPECTED_URLS && w === 390) {
          const slug = rt.includes('jilianyun') ? 'jilianyun' : 'guangnianti';
          const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
          const fname = `r1-brand-${slug}-mobile-390.png`;
          fs.writeFileSync(path.join(shotDir, fname), Buffer.from(r.data, 'base64'));
          shots.push(`reports/r1-screenshots/${fname}`);
        }
      }
    }

    const allOk = checks.every((c) => c.status === 'PASS') && consoleErrs.length === 0 && pageErrs.length === 0;
    const rep = {
      generatedAt: new Date().toISOString(),
      chromeExe,
      routesChecked: routes.length,
      checksCount: checks.length,
      consoleErrors: consoleErrs,
      pageErrors: pageErrs,
      shots,
      checks,
      status: allOk ? 'PASS' : 'FAIL'
    };
    fs.writeFileSync(path.join(reportsDir, 'r1-browser-qa.json'), JSON.stringify(rep, null, 2) + '\n', 'utf8');
    console.log(`R1_BROWSER_QA ${rep.status}: checks=${checks.length}, consoleErrs=${consoleErrs.length}, pageErrs=${pageErrs.length}, shots=${shots.length}`);
    for (const c of checks) {
      if (c.status !== 'PASS') console.error('FAIL:', JSON.stringify(c));
    }
    if (!allOk) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    srv.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
