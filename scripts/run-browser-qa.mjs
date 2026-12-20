import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
const shotDir = path.join(reportsDir, 'screenshots');
fs.mkdirSync(shotDir, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];
const chromeExe = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromeExe) {
  console.error('No local Chrome/Edge binary found');
  process.exit(1);
}

// Parse CSP & security headers from public/_headers
function parseGlobalHeaders() {
  const hdrPath = path.join(root, 'public', '_headers');
  const out = {};
  if (!fs.existsSync(hdrPath)) return out;
  const lines = fs.readFileSync(hdrPath, 'utf8').split(/\r?\n/);
  let inGlobal = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (!raw.startsWith(' ') && !raw.startsWith('\t')) {
      inGlobal = line === '/*';
      continue;
    }
    if (inGlobal) {
      const idx = line.indexOf(':');
      if (idx > 0) out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return out;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.pf_meta': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream'
};

function startServer(headers) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let p = decodeURIComponent(reqUrl.pathname);
      if (p.endsWith('/')) p += 'index.html';
      if (p === '/favicon.ico') {
        res.statusCode = 204;
        res.end();
        return;
      }
      let filePath = path.join(distDir, p.replace(/^\//, ''));
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        filePath = path.join(distDir, '404.html');
        res.statusCode = 404;
      } else {
        res.statusCode = 200;
      }
      const ext = path.extname(filePath).toLowerCase();
      for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  const secHeaders = parseGlobalHeaders();
  const { server, baseUrl } = await startServer(secHeaders);
  const debugPort = 9222 + Math.floor(Math.random() * 600);
  const userDataDir = path.join(reportsDir, '.chrome-profile');
  fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(chromeExe, [
    `--remote-debugging-port=${debugPort}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: 'ignore' });

  let cdp = null;
  const consoleErrors = [];
  const pageErrors = [];
  const cspViolations = [];
  const overflowFailures = [];
  const h1Failures = [];
  const screenshots = [];

  try {
    let targetWs = null;
    for (let i = 0; i < 40; i++) {
      await wait(250);
      try {
        const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) { targetWs = page.webSocketDebuggerUrl; break; }
      } catch {}
    }
    if (!targetWs) throw new Error('Timed out waiting for Chrome DevTools endpoint');

    cdp = new CDPClient(targetWs);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');

    const failedUrls = [];
    cdp.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.method === 'Network.responseReceived' && msg.params.response?.status >= 400) {
        failedUrls.push(`${msg.params.response.status} ${msg.params.response.url}`);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        pageErrors.push(msg.params.exceptionDetails?.text || 'exception');
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        const txt = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
        consoleErrors.push(txt);
        if (/Content Security Policy|CSP|wasm/i.test(txt)) cspViolations.push(txt);
      } else if (msg.method === 'Log.entryAdded' && msg.params.entry?.level === 'error') {
        const txt = msg.params.entry.text || '';
        consoleErrors.push(txt);
        if (/Content Security Policy|CSP|wasm/i.test(txt)) cspViolations.push(txt);
      }
    });

    const navigate = async (url, width, height) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 640 });
      await cdp.send('Page.navigate', { url });
      await wait(550);
    };

    const evalJs = async (expression) => {
      const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'Eval error');
      return r.result?.value;
    };

    const snap = async (filename, fullPage = false) => {
      const res = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: fullPage });
      const out = path.join(shotDir, filename);
      fs.writeFileSync(out, Buffer.from(res.data, 'base64'));
      screenshots.push(`reports/screenshots/${filename}`);
    };

    // 1. Render public/og-default.png from SVG
    await navigate(`${baseUrl}/og-default.svg`, 1200, 630);
    const ogRes = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(root, 'public', 'og-default.png'), Buffer.from(ogRes.data, 'base64'));
    fs.writeFileSync(path.join(distDir, 'og-default.png'), Buffer.from(ogRes.data, 'base64'));
    console.log('[PASS] Rendered og-default.png (1200x630)');

    // 2. Capture key desktop & mobile screenshots
    const shotRoutes = [
      ['home', '/'],
      ['rankings', '/rankings/'],
      ['plans', '/plans/'],
      ['brands', '/brands/'],
      ['brand-huanqiuti', '/brands/huanqiuti/'],
      ['compare', '/compare/'],
      ['guide-clash', '/guides/windows-clash-verge-rev/'],
      ['faq', '/faq/'],
      ['search', '/search/?q=VLESS']
    ];

    for (const [name, route] of shotRoutes) {
      await navigate(`${baseUrl}${route}`, 1440, 900);
      await wait(350);
      await snap(`${name}-desktop-1440.png`, name === 'home');

      await navigate(`${baseUrl}${route}`, 390, 844);
      await wait(300);
      await snap(`${name}-mobile-390.png`, false);
    }

    // 3. 8-viewport responsive matrix + H1 visibility check
    const viewports = [
      [320, 640], [375, 812], [390, 844], [430, 932],
      [768, 1024], [1024, 768], [1440, 900], [1920, 1080]
    ];
    const matrixRoutes = ['/', '/rankings/', '/plans/', '/brands/', '/brands/huanqiuti/', '/compare/', '/guides/windows-clash-verge-rev/', '/protocols/iepl-iplc-bgp/', '/troubleshooting/subscription-and-timeout/', '/articles/', '/faq/', '/contact/'];

    let checksCount = 0;
    for (const route of matrixRoutes) {
      for (const [w, h] of viewports) {
        checksCount++;
        await navigate(`${baseUrl}${route}`, w, h);
        const metrics = await evalJs(`(() => {
          const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          const h1 = document.querySelector('h1');
          const r = h1 ? h1.getBoundingClientRect() : null;
          const cs = h1 ? getComputedStyle(h1) : null;
          const h1Ok = Boolean(h1 && h1.textContent.trim().length > 0 && r && r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0);
          return { overflow, h1Ok, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth };
        })()`);
        if (metrics.overflow > 1) {
          overflowFailures.push({ route, viewport: `${w}x${h}`, overflowPx: metrics.overflow, scrollW: metrics.scrollW, clientW: metrics.clientW });
        }
        if (!metrics.h1Ok) {
          h1Failures.push({ route, viewport: `${w}x${h}` });
        }
      }
    }

    // 4. Interactive tests + Pagefind WASM under live CSP
    await navigate(`${baseUrl}/`, 390, 844);
    const mobileMenuOk = await evalJs(`(() => {
      const btn = document.getElementById('ss27-menu-toggle');
      const d = document.getElementById('ss27-mobile-drawer');
      if (!btn || !d) return false;
      btn.click();
      return d.getAttribute('data-open') === 'true' && btn.getAttribute('aria-expanded') === 'true';
    })()`);

    await navigate(`${baseUrl}/`, 1440, 900);
    const homeSearchDropdownOk = await evalJs(`(() => {
      const inp = document.getElementById('ss27-home-search');
      const box = document.getElementById('ss27-home-search-listbox');
      if (!inp || !box) return false;
      inp.value = '环球梯';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      return box.getAttribute('data-open') === 'true' && box.textContent.includes('环球梯');
    })()`);

    await navigate(`${baseUrl}/plans/`, 1440, 900);
    const calcOk = await evalJs(`(() => {
      const p = document.getElementById('calc-price');
      const g = document.getElementById('calc-gb');
      const r = document.getElementById('calc-result');
      if (!p || !g || !r) return false;
      p.value = '100'; g.value = '500';
      p.dispatchEvent(new Event('input', { bubbles: true }));
      return r.textContent.includes('¥0.200/GB');
    })()`);

    await navigate(`${baseUrl}/search/?q=VLESS`, 1440, 900);
    await wait(900);
    const searchPageOk = await evalJs(`(() => {
      const s = document.getElementById('ss27-search-status')?.textContent || '';
      const out = document.getElementById('ss27-search-output')?.children.length || 0;
      return { status: s, resultsCount: out, ok: out > 0 };
    })()`);

    const allOk =
      overflowFailures.length === 0 &&
      h1Failures.length === 0 &&
      consoleErrors.length === 0 &&
      pageErrors.length === 0 &&
      cspViolations.length === 0 &&
      mobileMenuOk &&
      homeSearchDropdownOk &&
      calcOk &&
      searchPageOk.ok;

    const report = {
      generatedAt: new Date().toISOString(),
      chromeBinary: chromeExe,
      cspSimulated: secHeaders['Content-Security-Policy'] || null,
      responsiveChecks: checksCount,
      overflowFailures,
      h1Failures,
      consoleErrors,
      failedUrls,
      pageErrors,
      cspViolations,
      interactions: {
        mobileMenuOk,
        homeSearchDropdownOk,
        planCalculatorOk: calcOk,
        pagefindSearchUnderCsp: searchPageOk
      },
      screenshotsCount: screenshots.length,
      screenshots,
      status: allOk ? 'PASS' : 'FAIL'
    };

    fs.writeFileSync(path.join(reportsDir, 'browser-qa.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(`BROWSER_QA ${report.status}: checks=${checksCount}, overflow=${overflowFailures.length}, h1Fail=${h1Failures.length}, consoleErr=${consoleErrors.length}, pageErr=${pageErrors.length}, cspViol=${cspViolations.length}, shots=${screenshots.length}`);
    console.log('INTERACTIONS:', JSON.stringify(report.interactions));
    if (!allOk) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    server.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
