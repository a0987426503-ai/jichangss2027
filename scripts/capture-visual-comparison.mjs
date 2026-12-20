import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const root = process.cwd();
const parentDir = path.resolve(root, '..');
const reportsDir = path.join(root, 'reports');
const histShotDir = path.join(reportsDir, 'historical-screenshots');
const cmpDir = path.join(reportsDir, 'comparisons');
fs.mkdirSync(histShotDir, { recursive: true });
fs.mkdirSync(cmpDir, { recursive: true });

const TARGET_SITES = [
  { name: 'jichangpaihang2027.blog', reason: '结构二元诊断最高（68.42%）' },
  { name: 'tizijiasu2027.top', reason: '结构二元诊断并列第 2（65.00%）' },
  { name: 'haoyongjiedian.sbs', reason: '结构二元诊断并列第 2（65.00%）' },
  { name: 'jichangjiasu2027.homes', reason: '结构二元诊断第 4（63.16%）' },
  { name: 'jichangzz2027.mom', reason: '两两内容重合最高（3.66%）' }
];

const chromeExe = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
].find((p) => fs.existsSync(p));
if (!chromeExe) throw new Error('Chrome not found');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8'
};

function startStatic(dir) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      let p = decodeURIComponent(u.pathname);
      if (p.endsWith('/')) p += 'index.html';
      let fp = path.join(dir, p.replace(/^\//, ''));
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
      if (!fs.existsSync(fp)) { res.statusCode = 404; res.end('Not found'); return; }
      const ext = path.extname(fp).toLowerCase();
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}` }));
  });
}

class CDP {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); }
  async connect() {
    await new Promise((r, j) => { this.ws.addEventListener('open', r, { once: true }); this.ws.addEventListener('error', j, { once: true }); });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.id && this.pending.has(m.id)) {
        const { r, j } = this.pending.get(m.id);
        this.pending.delete(m.id);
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

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Read-only DOM layout signature extractor for component-level comparison
function readLayoutSummary(distDir) {
  const summarizePage = (rel) => {
    const fp = path.join(distDir, rel);
    if (!fs.existsSync(fp)) return null;
    const h = fs.readFileSync(fp, 'utf8');
    const headerM = h.match(/<header[\s\S]*?<\/header>/i);
    const footerM = h.match(/<footer[\s\S]*?<\/footer>/i);
    const headerLinks = headerM ? [...headerM[0].matchAll(/<a\b[^>]*>/gi)].length : 0;
    const footerSections = footerM ? [...footerM[0].matchAll(/<section\b|<h[2-4]\b/gi)].length : 0;
    const hasSearchInput = /type="search"/i.test(h);
    const hasTable = /<table\b/i.test(h);
    const hasDetails = /<details\b/i.test(h);
    const navCount = (h.match(/<nav\b/gi) || []).length;
    const classPrefixCount = {};
    for (const m of h.matchAll(/class="([^"]+)"/g)) {
      for (const cls of m[1].split(/\s+/)) {
        const pre = cls.split('-')[0];
        if (pre && pre.length >= 2) classPrefixCount[pre] = (classPrefixCount[pre] || 0) + 1;
      }
    }
    const topPrefixes = Object.entries(classPrefixCount).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
    return { headerLinks, footerSections, hasSearchInput, hasTable, hasDetails, navCount, topPrefixes };
  };
  return {
    home: summarizePage('index.html'),
    rankings: summarizePage('rankings/index.html'),
    brandHqt: summarizePage('brands/huanqiuti/index.html')
  };
}

async function stitchSideBySide(cdp, title, leftLabel, leftB64, rightLabel, rightB64, w, h, outFile) {
  const pad = 24;
  const headH = 64;
  const canvasW = w * 2 + pad * 3;
  const canvasH = h + headH + pad;
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: canvasW, height: canvasH, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: 'about:blank' });
  await wait(80);
  const res = await cdp.send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
      const [il, ir] = await Promise.all([
        load('data:image/png;base64,${leftB64}'),
        load('data:image/png;base64,${rightB64}')
      ]);
      const c = document.createElement('canvas');
      c.width = ${canvasW}; c.height = ${canvasH};
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0E1930'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 20px "Microsoft YaHei UI", sans-serif';
      ctx.fillText(${JSON.stringify(title)}, ${pad}, 28);
      ctx.fillStyle = '#9BB3FF'; ctx.font = 'bold 15px Consolas, sans-serif';
      ctx.fillText(${JSON.stringify(leftLabel)}, ${pad}, 52);
      ctx.fillStyle = '#53E0BD';
      ctx.fillText(${JSON.stringify(rightLabel)}, ${pad * 2 + w}, 52);
      ctx.drawImage(il, ${pad}, ${headH}, ${w}, ${h});
      ctx.drawImage(ir, ${pad * 2 + w}, ${headH}, ${w}, ${h});
      return c.toDataURL('image/png').split(',')[1];
    })()`
  });
  fs.writeFileSync(outFile, Buffer.from(res.result.value, 'base64'));
}

async function run() {
  const debugPort = 9400 + Math.floor(Math.random() * 400);
  const profileDir = path.join(reportsDir, '.chrome-cmp-profile');
  fs.mkdirSync(profileDir, { recursive: true });
  const chrome = spawn(chromeExe, [
    `--remote-debugging-port=${debugPort}`,
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--user-data-dir=${profileDir}`, 'about:blank'
  ], { stdio: 'ignore' });

  let cdp = null;
  const servers = [];
  try {
    let ws = null;
    for (let i = 0; i < 40; i++) {
      await wait(250);
      try {
        const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
        const pg = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (pg) { ws = pg.webSocketDebuggerUrl; break; }
      } catch {}
    }
    if (!ws) throw new Error('Chrome CDP timeout');
    cdp = new CDP(ws);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const captureHome = async (dir, w, h, outFile) => {
      const { srv, url } = await startStatic(dir);
      servers.push(srv);
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
      await cdp.send('Page.navigate', { url });
      await wait(650);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(outFile, Buffer.from(shot.data, 'base64'));
      srv.close();
      return shot.data;
    };

    // Capture current site fresh top-of-page desktop + mobile
    const curDeskB64 = await captureHome(path.join(root, 'dist'), 1440, 900, path.join(histShotDir, 'current-jichangss2027-desktop.png'));
    const curMobB64 = await captureHome(path.join(root, 'dist'), 390, 844, path.join(histShotDir, 'current-jichangss2027-mobile.png'));

    const structuralRecords = [];
    for (const st of TARGET_SITES) {
      const distPath = path.join(parentDir, st.name, 'dist');
      if (!fs.existsSync(path.join(distPath, 'index.html'))) continue;
      const dB64 = await captureHome(distPath, 1440, 900, path.join(histShotDir, `${st.name}-desktop.png`));
      const mB64 = await captureHome(distPath, 390, 844, path.join(histShotDir, `${st.name}-mobile.png`));

      await stitchSideBySide(
        cdp,
        `Desktop 1440x900 首页并排对比 — 机场搜索2027 vs ${st.name}`,
        `机场搜索2027 (jichangss2027.top)`, curDeskB64,
        `${st.name} (${st.reason})`, dB64,
        720, 450,
        path.join(cmpDir, `desktop-vs-${st.name}.png`)
      );

      await stitchSideBySide(
        cdp,
        `Mobile 390x844 首页并排对比 — 机场搜索2027 vs ${st.name}`,
        `机场搜索2027 (390x844)`, curMobB64,
        `${st.name} (390x844)`, mB64,
        390, 844,
        path.join(cmpDir, `mobile-vs-${st.name}.png`)
      );

      structuralRecords.push({
        site: st.name,
        reason: st.reason,
        desktopComparison: `reports/comparisons/desktop-vs-${st.name}.png`,
        mobileComparison: `reports/comparisons/mobile-vs-${st.name}.png`,
        layoutSummary: readLayoutSummary(distPath)
      });
      console.log(`[PASS] Captured & stitched vs ${st.name}`);
    }

    const curLayout = readLayoutSummary(path.join(root, 'dist'));
    fs.writeFileSync(path.join(reportsDir, 'structural-comparison.json'), JSON.stringify({
      generatedAt: new Date().toISOString(),
      currentSite: { name: 'jichangss2027.top', layoutSummary: curLayout },
      comparedHistoricalSites: structuralRecords
    }, null, 2) + '\n', 'utf8');

    console.log('SIDE_BY_SIDE_DONE:', structuralRecords.length);
  } finally {
    if (cdp) cdp.close();
    servers.forEach((s) => { try { s.close(); } catch {} });
    try { chrome.kill(); } catch {}
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
