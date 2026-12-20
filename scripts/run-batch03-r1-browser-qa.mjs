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

const MODIFIED_SLUGS = [
  'client-clash-mi-import-2027',
  'client-v2rayng-import-2027',
  'trouble-sub-convert-risk',
  'client-clash-verge-rev-import-2027',
  'client-nekobox-desktop-import-2027',
  'trouble-system-time-skew',
  'client-shadowrocket-import-2027',
  'trouble-macos-helper-permission',
  'client-flclash-rules-dns-2027',
  'scenario-student-dorm-campus-net',
  'client-v2rayn-rules-dns-2027'
];

async function run() {
  const { srv, url } = await startServer(parseGlobalHeaders());
  const port = 9500 + Math.floor(Math.random() * 180);
  const profileDir = path.join(reportsDir, '.chrome-b3r1');
  const chrome = spawn(chromeExe, [`--remote-debugging-port=${port}`, '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', `--user-data-dir=${profileDir}`, 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  const consoleErrs = [], pageErrs = [], overflows = [];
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
    for (const slug of MODIFIED_SLUGS) {
      const rt = `/articles/${slug}/`;
      for (const [w, h] of viewports) {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
        await cdp.send('Page.navigate', { url: `${url}${rt}` });
        await wait(160);
        const ev = await cdp.send('Runtime.evaluate', { returnByValue: true, expression: `({ ov: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: document.querySelectorAll('h1').length, faqs: document.querySelectorAll('.ss27-faq-item').length })` });
        const m = ev.result.value;
        if (m.ov > 1) overflows.push({ rt, vp: `${w}x${h}`, ov: m.ov });
        if (m.h1 !== 1) pageErrs.push(`H1=${m.h1} at ${rt}`);
        if (m.faqs !== 10) pageErrs.push(`FAQ=${m.faqs} at ${rt}`);
      }
    }

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${url}/search/?q=${encodeURIComponent('Clash Mi')}` });
    await wait(800);
    const sRes = await cdp.send('Runtime.evaluate', { returnByValue: true, expression: `({ count: document.getElementById('ss27-search-output')?.children.length || 0 })` });

    const ok = overflows.length === 0 && pageErrs.length === 0 && consoleErrs.length === 0 && sRes.result.value.count > 0;
    const rep = {
      generatedAt: new Date().toISOString(),
      routesChecked: MODIFIED_SLUGS.length,
      checks: MODIFIED_SLUGS.length * viewports.length,
      overflows,
      pageErrs,
      consoleErrs,
      searchCheck: sRes.result.value,
      status: ok ? 'PASS' : 'FAIL'
    };
    fs.writeFileSync(path.join(reportsDir, 'batch03-r1-browser-qa.json'), JSON.stringify(rep, null, 2) + '\n', 'utf8');
    console.log(`BATCH03_R1_BROWSER_QA ${rep.status}: routes=${rep.routesChecked}, checks=${rep.checks}, overflows=${overflows.length}, pageErrs=${pageErrs.length}, consoleErrs=${consoleErrs.length}, searchHits=${rep.searchCheck.count}`);
    if (!ok) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    srv.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}
run().catch((e) => { console.error(e); process.exit(1); });
