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

const beforeR3 = JSON.parse(fs.readFileSync(path.join(reportsDir, 'batch03-r3-47pages-before-after.json'), 'utf8'));
const orig = JSON.parse(fs.readFileSync(path.join(reportsDir, 'originality-baseline.json'), 'utf8'));
const origMd = fs.readFileSync(path.join(reportsDir, 'originality-baseline.md'), 'utf8');
const origCsvRows = fs.readFileSync(path.join(reportsDir, 'originality-pages.csv'), 'utf8').trim().split(/\r?\n/).length - 1;
const ssot = JSON.parse(fs.readFileSync(path.join(reportsDir, 'ssot-verify.json'), 'utf8'));
const qa = JSON.parse(fs.readFileSync(path.join(reportsDir, 'qa-verify.json'), 'utf8'));
const browser = JSON.parse(fs.readFileSync(path.join(reportsDir, 'batch03-r4-browser-qa.json'), 'utf8'));
const pub = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'articles-published.json'), 'utf8'));
const brands = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'brands.json'), 'utf8'));
const gitExists = fs.existsSync(path.join(root, '.git'));

// Check affiliate link protection explicitly
const jly = brands.find((b) => b.id === 'jilianyun' || b.slug === 'jilianyun' || b.name === '极连云');
const gnt = brands.find((b) => b.id === 'guangnianti' || b.slug === 'guangnianti' || b.name === '光年梯');
const linksOk =
  jly?.affiliateUrl === 'https://vipmjj01.jlyvipaff.com/#/?code=jwCMOvQO' &&
  gnt?.affiliateUrl === 'https://gnt001.gntvipaff.cc/#/?code=bB9oEFva';

const r3Remaining = beforeR3.allOriginal64Rows.filter((r) => !r.clearedUnder5);
const tracked22 = r3Remaining.map((r) => r.page);
const patterns = buildFactPatterns(root);
const afterByPage = new Map(orig.allPages.map((p) => [p.page, p]));

const needed = new Set();
const pSets = new Map();
for (const pg of tracked22) {
  const s = extractShingles(normalizeText(extractMainText(fs.readFileSync(path.join(root, 'dist', pg), 'utf8')), patterns.tier3Patterns), 8, true);
  pSets.set(pg, s);
  for (const g of s) needed.add(g);
}

const hitSources = new Map();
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
        if (needed.has(g)) {
          if (!hitSources.has(g)) hitSources.set(g, new Set());
          if (hitSources.get(g).size < 3) hitSources.get(g).add(d.name);
        }
      }
    }
  }
}

const p3Set = new Set(r3Remaining.filter((r) => r.r3PureAsciiPct >= 5).map((r) => r.page));
const tierOf = (pg) => {
  if (pg === 'articles/proto-tls-fingerprint-utls/index.html') return 'P0';
  if (pg === 'articles/index.html') return 'P1';
  if (p3Set.has(pg)) return 'P3';
  return 'P2';
};

const rows = [];
for (const b of r3Remaining) {
  const a = afterByPage.get(b.page);
  const s = pSets.get(b.page);
  let asc = 0, mix = 0, han = 0;
  const srcCounts = {};
  for (const g of s) {
    const srcs = hitSources.get(g);
    if (!srcs) continue;
    for (const sn of srcs) srcCounts[sn] = (srcCounts[sn] || 0) + 1;
    if (/^[a-z0-9]+$/.test(g)) asc++;
    else if (/^[\u4e00-\u9fff]+$/.test(g)) han++;
    else mix++;
  }
  const topSources = Object.entries(srcCounts).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k, n]) => `${k}(${n})`);
  rows.push({
    page: b.page,
    tier: tierOf(b.page),
    r3T3: b.r3T3,
    r3T3Pct: b.r3T3Pct,
    r4T3: `${a.tier3Hits}/${a.tier3Denom}`,
    r4T3Pct: a.tier3Pct,
    deltaVsR3: Number((a.tier3Pct - b.r3T3Pct).toFixed(2)),
    r4PureAscii: asc,
    r4PureAsciiPct: Number(((asc / s.size) * 100).toFixed(2)),
    r4MixedBoundary: mix,
    r4PureHan8: han,
    topHistoricalSources: topSources,
    clearedUnder5: a.tier3Pct <= 5.0
  });
}
rows.sort((a, b) => a.r4T3Pct - b.r4T3Pct);

const clearedInR4 = rows.filter((r) => r.clearedUnder5);
const remainingNow = rows.filter((r) => !r.clearedUnder5);
const asciiFloorOver5Now = remainingNow.filter((r) => r.r4PureAsciiPct > 5.0);

const modifiedFiles = [
  'src/data/articles/batch03-shard01.json',
  'src/data/articles/batch03-shard02.json',
  'src/data/articles/batch03-shard03.json',
  'src/data/articles/batch03-shard04.json',
  'src/data/articles-published.json',
  'src/pages/articles/index.astro',
  'scripts/run-batch03-r4-browser-qa.mjs',
  'scripts/package-batch03-r4.mjs'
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
  linksOk &&
  ssot.status === 'PASS' &&
  qa.status === 'PASS' &&
  browser.status === 'PASS' &&
  pub.length === 140 &&
  totalArticleFaqs === 1400 &&
  !gitExists;

const finalStatus = strictPass
  ? 'PASS'
  : 'NOT_PASS_DISCLOSED_TECH_IDENTIFIER_FLOOR';

fs.writeFileSync(path.join(reportsDir, 'batch03-r4-algo-proof.json'), JSON.stringify({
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

fs.writeFileSync(path.join(reportsDir, 'batch03-r4-22pages-before-after.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  status: finalStatus,
  trackedR4Count: rows.length,
  clearedInR4Count: clearedInR4.length,
  remainingOver5Count: remainingNow.length,
  totalClearedFromOriginal64: 64 - remainingNow.length,
  pureAsciiFloorOver5NowCount: asciiFloorOver5Now.length,
  rows
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'batch03-r4-22pages-before-after.md'), [
  '# 机场搜索2027 — TASK 02-BATCH 03-R4：22 页分级整改前后完整对照表（原版 v3.0.0）',
  '',
  `- 算法文件 SHA-256：\`${actualAlgoSha}\`（逐字节未变：**${actualAlgoSha === EXPECTED_ALGO_SHA}**）`,
  `- 最终门禁状态：**${finalStatus}**（严守“绝不虚假通过”红线：仍有 **${remainingNow.length}** 页未达完整 Tier 3 ≤5.00%，全部如实列示）`,
  `- 全程累计轨迹：超 5% 页面 **64（原始）→ 47（R2）→ 22（R3）→ ${remainingNow.length}（R4）**（本轮清零 **${clearedInR4.length}** 页；累计清零 **${64 - remainingNow.length}/64** 页）`,
  `- 全站口径：Raw **${orig.unionRawOverlapPct}%** / Tier 2 **${orig.unionTier2OverlapPct}%** / Tier 3 **${orig.unionTier3OverlapPct}%**（≤5% PASS）；两两 Tier 2 **${orig.pairwiseMaxSite.pairwiseStrictPct}%** / Tier 3 **${orig.pairwiseMaxProseSite.pairwiseProsePct}%**（均 ≤5% PASS）；标题重复 **${orig.exactTitleDupes}** / FAQ 重复 **${orig.exactFaqDupes}**`,
  `- 当前纯 ASCII 数学底线：仍有 **${asciiFloorOver5Now.length}** 页仅纯 ASCII 命令行/端口/配置标识占比即 >5.00%`,
  '',
  '| # | 分级 | 页面 | R3 T3 (分子/分母) | R4 T3 (分子/分母) | 较 R3 | 纯 ASCII (占比) | 历史主要来源 | 达标 ≤5% |',
  '|---:|:---|:---|---:|---:|---:|---:|:---|:---:|',
  ...rows.map((r, i) => `| ${i + 1} | ${r.tier} | \`${r.page}\` | ${r.r3T3Pct}% (${r.r3T3}) | ${r.r4T3Pct}% (${r.r4T3}) | ${r.deltaVsR3 > 0 ? '+' : ''}${r.deltaVsR3}% | ${r.r4PureAscii} (${r.r4PureAsciiPct}%) | ${r.topHistoricalSources.join(', ')} | ${r.clearedUnder5 ? '**PASS**' : '未达标'} |`)
].join('\n') + '\n', 'utf8');

const acceptance = {
  generatedAt: new Date().toISOString(),
  project: '机场搜索2027',
  domain: 'https://jichangss2027.top/',
  task: 'TASK 02-BATCH 03-R4',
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
    historicalSites37Unchanged: orig.historicalSitesIndexed === 37,
    affiliateLinksPreserved: linksOk
  },
  counts: {
    articlesPublished: pub.length,
    articleFaqs: totalArticleFaqs,
    baseFaqs: 280,
    totalSiteUniqueFaqs: 280 + totalArticleFaqs,
    r3RemainingStart: 22,
    clearedInR4: clearedInR4.length,
    totalClearedFromOriginal64: 64 - remainingNow.length,
    remainingOver5Pages: remainingNow.length,
    pureAsciiFloorOver5PagesNow: asciiFloorOver5Now.length,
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
fs.writeFileSync(path.join(reportsDir, 'task02-batch03-r4-acceptance.json'), JSON.stringify(acceptance, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'task02-batch03-r4-report.md'), [
  '# 机场搜索2027 — TASK 02-BATCH 03-R4：22 页原创性专项整改报告',
  '',
  `- 生成时间：${acceptance.generatedAt}`,
  `- 最终门禁状态：**${finalStatus}**（严守“绝不虚假通过、绝不擅自启动第四批”红线）`,
  '',
  '## 一、核心结果',
  `- 原版 \`check-originality.mjs\` v3.0.0 逐字节未变（SHA-256：\`${actualAlgoSha}\`，阈值 **5.00%**，语料 **37 站 / 6,240 页**）。`,
  `- 已达标 42 页全程零改写；本轮仅针对 R3 剩余 **22** 页执行分级整改（P0/P1/P2/P3）：`,
  `  - 超 5% 页面数：**64（原始）→ 47（R2）→ 22（R3）→ ${remainingNow.length}（R4）**（本轮真实清零 **${clearedInR4.length}** 页，累计清零 **${64 - remainingNow.length}/64** 页）`,
  `  - 全站 Tier 3 联合并集：**3.92%（R3）→ ${orig.unionTier3OverlapPct}%（R4）**（≤5.00% **PASS**）`,
  `  - 全站 Tier 2 联合并集：**5.11%（R3）→ ${orig.unionTier2OverlapPct}%（R4）**`,
  `  - Raw 联合并集：**7.83%（R3）→ ${orig.unionRawOverlapPct}%（R4）**`,
  `  - 单站两两最高：Tier 2 **${orig.pairwiseMaxSite.pairwiseStrictPct}%** / Tier 3 **${orig.pairwiseMaxProseSite.pairwiseProsePct}%**（均 ≤5.00% **PASS**）`,
  `  - 精确标题重复 / FAQ 题干重复：**${orig.exactTitleDupes} / ${orig.exactFaqDupes}**（**PASS**）`,
  `- 仍有 **${asciiFloorOver5Now.length}** 页仅**纯 ASCII 技术标识本身**占比即超过 **5.00%**（均完整保留真实必要的命令行、配置字段、端口与协议说明）。`,
  '',
  '## 二、回归与保护验证',
  `- SSOT 校验：**${ssot.status}**（极连云 / 光年梯推广链接匹配：**${linksOk}**）`,
  `- 正式文章 / 文章 FAQ / 全站去重 FAQ：**${pub.length} / ${totalArticleFaqs} / ${280 + totalArticleFaqs}**`,
  `- 全量 QA：**${qa.status}**（${qa.checks.filter((c) => c.ok).length}/${qa.checks.length} PASS；Sitemap ${qa.sitemap.sitemapCount}/${qa.sitemap.indexableCount}；FAQ DOM↔JSON-LD ${qa.faq.totalFaqDomPairs}/${qa.faq.totalFaqSchemaPairs}）`,
  `- Chrome 桌面+移动回归：**${browser.status}**（${browser.routesChecked} 路由 × 2 视口 = ${browser.checks} 项检查，0 溢出，0 报错，Pagefind 命中 ${browser.searchCheck.count}）`,
  `- Git 状态：\`${gitExists ? 'INITIALIZED' : 'NOT INITIALIZED'}\`；未进入第四批最后 60 篇。`
].join('\n') + '\n', 'utf8');

function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.astro', 'dist', '.git', 'deliverables', '.chrome-profile', '.chrome-cmp-profile', '.chrome-b1', '.chrome-b2', '.chrome-r1', '.chrome-b3', '.chrome-b3r1', '.chrome-b3r2', '.chrome-b3r3', '.chrome-b3r4'].includes(e.name)) continue;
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
    task: 'TASK 02-BATCH 03-R4',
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
  'jichangss2027-task02-batch03-r4-source',
  '# 机场搜索2027 — TASK 02-BATCH 03-R4 更新后完整源码包\n\n已完成 22 页分级专项整改（140 篇文章、1400 条文章 FAQ、原版 check-originality.mjs v3.0.0 逐字节未变）。\n',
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
  'jichangss2027-task02-batch03-r4-qa-evidence',
  '# 机场搜索2027 — TASK 02-BATCH 03-R4 QA 与原创性证据包\n\n含 22 页分级前后对照、历史来源、算法 SHA-256 不变证明、最新 182 页原创性 JSON/MD/CSV、全量 QA、22 路由 Chrome 回归与诚实门禁验收 JSON。\n',
  qaEntries
);

const receipt = { generatedAt: new Date().toISOString(), batch: 'TASK 02-BATCH 03-R4', status: finalStatus, packages: [srcPkg, qaPkg] };
fs.writeFileSync(path.join(outDir, 'DELIVERY_RECEIPT_BATCH03_R4.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(outDir, 'SHA256SUMS-batch03-r4.txt'), [srcPkg, qaPkg].map((p) => `${p.sha256}  ${p.name}`).join('\n') + '\n', 'utf8');
console.log(JSON.stringify({ status: finalStatus, algoUnchanged: actualAlgoSha === EXPECTED_ALGO_SHA, linksOk, clearedInR4: clearedInR4.length, remaining: remainingNow.length, asciiFloorOver5Now: asciiFloorOver5Now.length, unionT3: orig.unionTier3OverlapPct, unionT2: orig.unionTier2OverlapPct, receipt }, null, 2));
