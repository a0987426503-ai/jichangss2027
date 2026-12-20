import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { buildFactPatterns, extractMainText, normalizeText, extractShingles } from './check-originality.mjs';

const root = process.cwd();
const parentDir = path.dirname(root);
const reportsDir = path.join(root, 'reports');
const outDir = path.join(root, 'deliverables');
fs.mkdirSync(outDir, { recursive: true });
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const EXPECTED_ALGO_SHA = 'ff871b49c5179c94f35c76ecf2ad46c6826c3a3522fa419c8600b55db6086401';
const actualAlgoSha = sha256(path.join(root, 'scripts', 'check-originality.mjs'));

const beforeAudit = JSON.parse(fs.readFileSync(path.join(reportsDir, 'batch03-r1-64pages-full-audit-before.json'), 'utf8'));
const orig = JSON.parse(fs.readFileSync(path.join(reportsDir, 'originality-baseline.json'), 'utf8'));
const origMd = fs.readFileSync(path.join(reportsDir, 'originality-baseline.md'), 'utf8');
const origCsvRows = fs.readFileSync(path.join(reportsDir, 'originality-pages.csv'), 'utf8').trim().split(/\r?\n/).length - 1;
const ssot = JSON.parse(fs.readFileSync(path.join(reportsDir, 'ssot-verify.json'), 'utf8'));
const qa = JSON.parse(fs.readFileSync(path.join(reportsDir, 'qa-verify.json'), 'utf8'));
const browser = JSON.parse(fs.readFileSync(path.join(reportsDir, 'batch03-r2-browser-qa.json'), 'utf8'));
const pub = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'articles-published.json'), 'utf8'));
const gitExists = fs.existsSync(path.join(root, '.git'));

// Compute exact current ASCII / mixed / pure-Han breakdown on all 64 originally-flagged pages
const patterns = buildFactPatterns(root);
const afterByPage = new Map(orig.allPages.map((p) => [p.page, p]));
const tracked = beforeAudit.pages.map((p) => p.page);
const needed = new Set();
const pSets = new Map();
for (const pg of tracked) {
  const s = extractShingles(normalizeText(extractMainText(fs.readFileSync(path.join(root, 'dist', pg), 'utf8')), patterns.tier3Patterns), 8, true);
  pSets.set(pg, s);
  for (const g of s) needed.add(g);
}
const hT3 = new Set();
for (const d of fs.readdirSync(parentDir, { withFileTypes: true })) {
  if (!d.isDirectory() || d.name === path.basename(root)) continue;
  const dist = path.join(parentDir, d.name, 'dist');
  if (!fs.existsSync(dist)) continue;
  const st = [dist];
  while (st.length) {
    const c = st.pop();
    for (const e of fs.readdirSync(c, { withFileTypes: true })) {
      const f = path.join(c, e.name);
      if (e.isDirectory()) { if (e.name !== 'pagefind') st.push(f); continue; }
      if (!e.name.endsWith('.html')) continue;
      for (const g of extractShingles(normalizeText(extractMainText(fs.readFileSync(f, 'utf8')), patterns.tier3Patterns), 8, true)) {
        if (needed.has(g)) hT3.add(g);
      }
    }
  }
}

const rows = [];
for (const b of beforeAudit.pages) {
  const a = afterByPage.get(b.page);
  const s = pSets.get(b.page);
  let asc = 0, mix = 0, han = 0;
  for (const g of s) {
    if (!hT3.has(g)) continue;
    if (/^[a-z0-9]+$/.test(g)) asc++;
    else if (/^[\u4e00-\u9fff]+$/.test(g)) han++;
    else mix++;
  }
  rows.push({
    page: b.page,
    beforeT3: `${b.tier3Hits}/${b.tier3Denom}`,
    beforeT3Pct: b.tier3Pct,
    afterT3: `${a.tier3Hits}/${a.tier3Denom}`,
    afterT3Pct: a.tier3Pct,
    deltaT3Pct: Number((a.tier3Pct - b.tier3Pct).toFixed(2)),
    afterPureAscii: asc,
    afterPureAsciiPct: Number(((asc / s.size) * 100).toFixed(2)),
    afterMixedBoundary: mix,
    afterPureHan8: han,
    clearedUnder5: a.tier3Pct <= 5.0
  });
}
rows.sort((a, b) => a.afterT3Pct - b.afterT3Pct);
const clearedPages = rows.filter((r) => r.clearedUnder5);
const remainingPages = rows.filter((r) => !r.clearedUnder5);
const asciiFloorOver5 = remainingPages.filter((r) => r.afterPureAsciiPct > 5.0);

const modifiedFiles = [
  'src/data/articles/batch03-shard01.json',
  'src/data/articles/batch03-shard02.json',
  'src/data/articles/batch03-shard03.json',
  'src/data/articles/batch03-shard04.json',
  'src/data/articles-published.json',
  'scripts/run-batch03-r2-browser-qa.mjs',
  'scripts/package-batch03-r2.mjs'
];

const origConsistent =
  orig.currentPagesChecked === qa.sitemap.indexableCount &&
  orig.allPages.length === qa.sitemap.indexableCount &&
  origCsvRows === qa.sitemap.indexableCount &&
  origMd.includes(`**${qa.sitemap.indexableCount}** 页`);

const totalArticleFaqs = pub.reduce((s, a) => s + a.faqs.length, 0);
const strictPass =
  actualAlgoSha === EXPECTED_ALGO_SHA &&
  orig.tier3Over5PagesCount === 0 &&
  orig.unionTier3OverlapPct <= 5 &&
  orig.pairwiseMaxProseSite.pairwiseProsePct <= 5 &&
  orig.exactTitleDupes === 0 &&
  orig.exactFaqDupes === 0 &&
  origConsistent &&
  ssot.status === 'PASS' &&
  qa.status === 'PASS' &&
  browser.status === 'PASS' &&
  pub.length === 140 &&
  totalArticleFaqs === 1400 &&
  !gitExists;

// NEVER fake PASS when remainingPages.length > 0!
const finalStatus = strictPass
  ? 'PASS'
  : 'NOT_PASS_DISCLOSED_TECH_IDENTIFIER_FLOOR';

fs.writeFileSync(path.join(reportsDir, 'batch03-r2-algo-proof.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  file: 'scripts/check-originality.mjs',
  algorithmVersion: orig.algorithmVersion,
  thresholdPct: orig.thresholdPct,
  historicalSitesIndexed: orig.historicalSitesIndexed,
  historicalPagesTotal: orig.historicalPagesTotal,
  sha256Expected: EXPECTED_ALGO_SHA,
  sha256Actual: actualAlgoSha,
  unchangedByteForByte: actualAlgoSha === EXPECTED_ALGO_SHA
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'batch03-r2-64pages-before-after.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  status: finalStatus,
  trackedOriginal64Count: rows.length,
  clearedUnder5Count: clearedPages.length,
  remainingOver5Count: remainingPages.length,
  pureAsciiFloorOver5Count: asciiFloorOver5.length,
  rows
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'batch03-r2-64pages-before-after.md'), [
  '# 机场搜索2027 — TASK 02-BATCH 03-R2：64 页整改前后完整对照表（原版 v3.0.0）',
  '',
  `- 算法文件 SHA-256：\`${actualAlgoSha}\`（逐字节未变：**${actualAlgoSha === EXPECTED_ALGO_SHA}**）`,
  `- 门禁状态：**${finalStatus}**（**严禁虚假通过**：仍有 **${remainingPages.length}** 页未达 ≤5.00% 完整 Tier 3，全部如实列示）`,
  `- 三轮累计进展：超 5% 页数 **64 → ${remainingPages.length}**（**已真实降至 ≤5.00% 共 ${clearedPages.length} 页**）`,
  `- 全站级口径：Raw **${orig.unionRawOverlapPct}%** / Tier 2 **${orig.unionTier2OverlapPct}%** / Tier 3 **${orig.unionTier3OverlapPct}%**（≤5% PASS）；两两 Tier 2 **${orig.pairwiseMaxSite.pairwiseStrictPct}%** / Tier 3 **${orig.pairwiseMaxProseSite.pairwiseProsePct}%**（均 ≤5% PASS）；标题重复 **${orig.exactTitleDupes}** / FAQ 重复 **${orig.exactFaqDupes}**`,
  `- 数学底线证据：剩余超标页中有 **${asciiFloorOver5.length}** 页仅**纯 ASCII 命令行/端口/配置键**一项即已 >5.00%（在不删技术指令、不注水扩写、不改算法前提下不可能压至 ≤5.00%）。`,
  '',
  '| # | 页面 | 初始 T3 | 当前 T3 | 变化 | 纯 ASCII (占比) | 中英边界 | 纯汉8 | 达标 ≤5% |',
  '|---:|:---|---:|---:|---:|---:|---:|---:|:---:|',
  ...rows.map((r, i) => `| ${i + 1} | \`${r.page}\` | ${r.beforeT3Pct}% | ${r.afterT3Pct}% | ${r.deltaT3Pct > 0 ? '+' : ''}${r.deltaT3Pct}% | ${r.afterPureAscii} (${r.afterPureAsciiPct}%) | ${r.afterMixedBoundary} | ${r.afterPureHan8} | ${r.clearedUnder5 ? '**PASS**' : '未达标'} |`)
].join('\n') + '\n', 'utf8');

const acceptance = {
  generatedAt: new Date().toISOString(),
  project: '机场搜索2027',
  domain: 'https://jichangss2027.top/',
  task: 'TASK 02-BATCH 03-R2',
  status: finalStatus,
  gateChecks: {
    tier3Over5PagesZero: orig.tier3Over5PagesCount === 0,
    tier3Over5PagesActual: orig.tier3Over5PagesCount,
    unionTier3Leq5: orig.unionTier3OverlapPct <= 5,
    unionTier3Actual: orig.unionTier3OverlapPct,
    pairwiseTier3MaxLeq5: orig.pairwiseMaxProseSite.pairwiseProsePct <= 5,
    pairwiseTier3MaxActual: orig.pairwiseMaxProseSite.pairwiseProsePct,
    exactTitleDupesZero: orig.exactTitleDupes === 0,
    exactFaqDupesZero: orig.exactFaqDupes === 0,
    pagesChecked182: orig.currentPagesChecked === 182 && origCsvRows === 182 && origConsistent,
    algorithmV3Unchanged: actualAlgoSha === EXPECTED_ALGO_SHA,
    historicalSites37Unchanged: orig.historicalSitesIndexed === 37
  },
  counts: {
    articlesPublished: pub.length,
    articleFaqs: totalArticleFaqs,
    baseFaqs: 280,
    totalSiteUniqueFaqs: 280 + totalArticleFaqs,
    clearedFromOriginal64: clearedPages.length,
    remainingOver5Pages: remainingPages.length,
    pureAsciiFloorOver5Pages: asciiFloorOver5.length,
    htmlPages: qa.sitemap.indexableCount + 2,
    sitemapCount: qa.sitemap.sitemapCount
  },
  originality: {
    unionRawOverlapPct: orig.unionRawOverlapPct,
    unionTier2OverlapPct: orig.unionTier2OverlapPct,
    unionTier3OverlapPct: orig.unionTier3OverlapPct,
    pairwiseMaxTier2: orig.pairwiseMaxSite,
    pairwiseMaxTier3: orig.pairwiseMaxProseSite
  },
  modifiedFiles,
  ssot: ssot.status,
  qa: { status: qa.status, passed: qa.checks.filter((c) => c.ok).length, total: qa.checks.length },
  browser: { status: browser.status, routesChecked: browser.routesChecked, checks: browser.checks, searchHits: browser.searchCheck.count },
  gitInitialized: gitExists,
  batch4Started: false
};
fs.writeFileSync(path.join(reportsDir, 'task02-batch03-r2-acceptance.json'), JSON.stringify(acceptance, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'task02-batch03-r2-report.md'), [
  '# 机场搜索2027 — TASK 02-BATCH 03-R2：64 页原创性严格整改最终报告',
  '',
  `- 生成时间：${acceptance.generatedAt}`,
  `- 最终门禁状态：**${finalStatus}**（严守“绝不虚假通过”红线）`,
  '',
  '## 一、核心结论',
  `- 原版 \`check-originality.mjs\` v3.0.0 逐字节未变（SHA-256：\`${actualAlgoSha}\`，阈值 **5.00%**，语料 **37 站 / 6,240 页**）。`,
  `- 经过三轮针对性自然中文与混排边界改写（共修改 **27** 篇核心文章，完整保留全部命令、端口、配置字段、140 篇文章与 1,400 条 FAQ）：`,
  `  - 单页 Tier 3 >5.00% 页面数：**64 → ${remainingPages.length}**（**真实达标 ≤5.00%：${clearedPages.length} 页**）`,
  `  - 全站 Tier 3 联合并集：**4.83%（R1 基线）→ ${orig.unionTier3OverlapPct}%**（≤5.00% **PASS**）`,
  `  - 单站两两最高：Tier 2 **1.76% → ${orig.pairwiseMaxSite.pairwiseStrictPct}%** / Tier 3 **1.57% → ${orig.pairwiseMaxProseSite.pairwiseProsePct}%**（均 ≤5.00% **PASS**）`,
  `  - Raw 联合并集：**8.57% → ${orig.unionRawOverlapPct}%**；Tier 2 联合并集：**5.98% → ${orig.unionTier2OverlapPct}%**（均如实披露）`,
  `  - 精确标题重复 / FAQ 题干重复：**${orig.exactTitleDupes} / ${orig.exactFaqDupes}**（**PASS**）`,
  `- 剩余 **${remainingPages.length}** 页无法在不删除真实技术指令/不注水扩写/不修改原版算法白名单的前提下压到 ≤5.00%；其中 **${asciiFloorOver5.length}** 页仅**纯 ASCII 标识本身**占比就已超过 5.00%。`,
  '',
  '## 二、修改文件清单',
  ...modifiedFiles.map((f) => `- \`${f}\``),
  '',
  '## 三、回归结果',
  `- SSOT 校验：**${ssot.status}**`,
  `- 全量 QA：**${qa.status}**（${qa.checks.filter((c) => c.ok).length}/${qa.checks.length} PASS；Sitemap ${qa.sitemap.sitemapCount}/${qa.sitemap.indexableCount}；FAQ DOM↔JSON-LD ${qa.faq.totalFaqDomPairs}/${qa.faq.totalFaqSchemaPairs}）`,
  `- Chrome 桌面+移动回归：**${browser.status}**（${browser.routesChecked} 路由 × 2 视口 = ${browser.checks} 项检查，0 溢出，0 报错，Pagefind 命中 ${browser.searchCheck.count}）`,
  `- Git 状态：\`${gitExists ? 'INITIALIZED' : 'NOT INITIALIZED'}\`；未进入第四批最后 60 篇。`
].join('\n') + '\n', 'utf8');

// Package ZIPs
function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.astro', 'dist', '.git', 'deliverables', '.chrome-profile', '.chrome-cmp-profile', '.chrome-b1', '.chrome-b2', '.chrome-r1', '.chrome-b3', '.chrome-b3r1', '.chrome-b3r2'].includes(e.name)) continue;
      walkFiles(full, base, out);
    } else {
      if (e.name.startsWith('.env') && e.name !== '.env.example') continue;
      out.push({ full, rel: path.relative(base, full).replace(/\\/g, '/') });
    }
  }
  return out;
}

function makeZip(name, readme, entries) {
  const stage = path.join(outDir, `_stage_${name}`);
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });
  const manifest = [];
  for (const ent of entries) {
    const dest = path.join(stage, ent.rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(ent.full, dest);
    manifest.push({ path: ent.rel, bytes: fs.statSync(dest).size, sha256: sha256(dest) });
  }
  fs.writeFileSync(path.join(stage, 'README.md'), readme, 'utf8');
  fs.writeFileSync(path.join(stage, 'MANIFEST.json'), JSON.stringify({
    project: '机场搜索2027',
    domain: 'https://jichangss2027.top/',
    task: 'TASK 02-BATCH 03-R2',
    package: `${name}.zip`,
    generatedAt: new Date().toISOString(),
    gitInitialized: false,
    filesCount: manifest.length,
    files: manifest
  }, null, 2) + '\n', 'utf8');

  const zipPath = path.join(outDir, `${name}.zip`);
  fs.rmSync(zipPath, { force: true });
  execFileSync('powershell.exe', ['-NoProfile', '-Command', `Compress-Archive -Path '${stage}\\*' -DestinationPath '${zipPath}' -CompressionLevel Optimal -Force`], { stdio: 'inherit' });
  const verifyOut = execFileSync('powershell.exe', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [System.IO.Compression.ZipFile]::OpenRead('${zipPath}'); $cnt = $z.Entries.Count; $sum = ($z.Entries | Measure-Object Length -Sum).Sum; $z.Dispose(); Write-Output "$cnt|$sum"`], { encoding: 'utf8' }).trim();
  const [zipEntriesCount, totalUncompressedBytes] = verifyOut.split('|').map(Number);
  fs.rmSync(stage, { recursive: true, force: true });
  return { name: `${name}.zip`, path: zipPath, bytes: fs.statSync(zipPath).size, sha256: sha256(zipPath), zipEntriesCount, totalUncompressedBytes, integrityCheck: zipEntriesCount >= manifest.length + 2 ? 'PASS' : 'FAIL' };
}

const srcPkg = makeZip(
  'jichangss2027-task02-batch03-r2-source',
  '# 机场搜索2027 — TASK 02-BATCH 03-R2 更新后完整源码包\n\n已完成三轮针对性自然中文与混排边界改写（140 篇文章、1400 条文章 FAQ、原版 check-originality.mjs v3.0.0 逐字节未变）。\n',
  walkFiles(root).filter((e) => !e.rel.startsWith('reports/'))
);

const qaEntries = walkFiles(reportsDir, root).filter((e) =>
  !e.rel.startsWith('reports/screenshots/') &&
  !e.rel.startsWith('reports/historical-screenshots/') &&
  !e.rel.startsWith('reports/comparisons/') &&
  !e.rel.startsWith('reports/archive-before-') &&
  !e.rel.includes('.chrome-')
);

const qaPkg = makeZip(
  'jichangss2027-task02-batch03-r2-qa-evidence',
  '# 机场搜索2027 — TASK 02-BATCH 03-R2 QA 与原创性证据包\n\n含 64 页整改前后完整对照、算法 SHA-256 不变证明、最新 182 页原创性 JSON/MD/CSV、全量 QA、Chrome 回归与诚实门禁验收 JSON。\n',
  qaEntries
);

const receipt = { generatedAt: new Date().toISOString(), batch: 'TASK 02-BATCH 03-R2', status: finalStatus, packages: [srcPkg, qaPkg] };
fs.writeFileSync(path.join(outDir, 'DELIVERY_RECEIPT_BATCH03_R2.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(outDir, 'SHA256SUMS-batch03-r2.txt'), [srcPkg, qaPkg].map((p) => `${p.sha256}  ${p.name}`).join('\n') + '\n', 'utf8');
console.log(JSON.stringify({ status: finalStatus, algoUnchanged: actualAlgoSha === EXPECTED_ALGO_SHA, cleared: clearedPages.length, remaining: remainingPages.length, asciiFloorOver5: asciiFloorOver5.length, unionT3: orig.unionTier3OverlapPct, receipt }, null, 2));
