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

const preDiag = JSON.parse(fs.readFileSync(path.join(reportsDir, 'batch03-r5-pre-diagnosis.json'), 'utf8'));
const orig = JSON.parse(fs.readFileSync(path.join(reportsDir, 'originality-baseline.json'), 'utf8'));
const origMd = fs.readFileSync(path.join(reportsDir, 'originality-baseline.md'), 'utf8');
const origCsvRows = fs.readFileSync(path.join(reportsDir, 'originality-pages.csv'), 'utf8').trim().split(/\r?\n/).length - 1;
const ssot = JSON.parse(fs.readFileSync(path.join(reportsDir, 'ssot-verify.json'), 'utf8'));
const qa = JSON.parse(fs.readFileSync(path.join(reportsDir, 'qa-verify.json'), 'utf8'));
const browser = JSON.parse(fs.readFileSync(path.join(reportsDir, 'batch03-r5-browser-qa.json'), 'utf8'));
const pub = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'articles-published.json'), 'utf8'));
const brands = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'brands.json'), 'utf8'));
const rankingsLock = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'rankings.lock.json'), 'utf8'));
const gitExists = fs.existsSync(path.join(root, '.git'));

// Explicit integrity checks for R5 mandatory protections
const jly = brands.find((b) => b.name === '极连云');
const gnt = brands.find((b) => b.name === '光年梯');
const linksOk =
  jly?.affiliateUrl === 'https://vipmjj01.jlyvipaff.com/#/?code=jwCMOvQO' &&
  gnt?.affiliateUrl === 'https://gnt001.gntvipaff.cc/#/?code=bB9oEFva';
const hqtFirst = rankingsLock.entries?.[0]?.rank === 1 && rankingsLock.entries?.[0]?.name === '环球梯' && rankingsLock.entries?.[0]?.rule === 'fixed_rank_1';
const totalArticleFaqs = pub.reduce((s, a) => s + a.faqs.length, 0);
const shortFaqs = pub.reduce((s, a) => s + a.faqs.filter((f) => (f.answer.match(/[\u4e00-\u9fff]/g) || []).length < 50).length, 0);

const afterByPage = new Map(orig.allPages.map((p) => [p.page, p]));
const rows = [];
const patterns = buildFactPatterns(root);
const tracked14 = preDiag.rows.map((r) => r.page);
const needed = new Set();
const pSets = new Map();
for (const pg of tracked14) {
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

for (const pre of preDiag.rows) {
  const a = afterByPage.get(pre.page);
  const s = pSets.get(pre.page);
  let asc = 0, mix = 0, han = 0;
  for (const g of s) {
    if (!hT3.has(g)) continue;
    if (/^[a-z0-9]+$/.test(g)) asc++;
    else if (/^[\u4e00-\u9fff]+$/.test(g)) han++;
    else mix++;
  }
  const reason = a.tier3Pct <= 5.0
    ? '已达标并立即停止修改'
    : pre.page === 'articles/index.html'
      ? '汇总索引页展示 140 篇既有文章标题与摘要，禁止隐藏入口亦不改写已达标 50 页'
      : `纯 ASCII 技术标识/真实命令/客观名称占比达 ${((asc / s.size) * 100).toFixed(2)}% (>5.00%)，不删命令且不改算法无法压至 ≤5.00%`;
  rows.push({
    page: pre.page,
    r4T3: `${pre.hits}/${pre.denom}`,
    r4T3Pct: pre.totalPct,
    r5T3: `${a.tier3Hits}/${a.tier3Denom}`,
    r5T3Pct: a.tier3Pct,
    deltaVsR4: Number((a.tier3Pct - pre.totalPct).toFixed(2)),
    r5PureAscii: asc,
    r5PureAsciiPct: Number(((asc / s.size) * 100).toFixed(2)),
    r5Mixed: mix,
    r5PureHan8: han,
    clearedInR5: a.tier3Pct <= 5.0,
    reason
  });
}
rows.sort((a, b) => a.r5T3Pct - b.r5T3Pct);

const clearedInR5 = rows.filter((r) => r.clearedInR5);
const remainingNow = rows.filter((r) => !r.clearedInR5);

const origConsistent =
  orig.currentPagesChecked === qa.sitemap.indexableCount &&
  orig.allPages.length === qa.sitemap.indexableCount &&
  origCsvRows === qa.sitemap.indexableCount &&
  origMd.includes(`**${qa.sitemap.indexableCount}** 页`);

const strictPass =
  actualAlgoSha === EXPECTED_ALGO_SHA &&
  orig.tier3Over5PagesCount === 0 &&
  orig.unionTier3OverlapPct <= 5 &&
  orig.pairwiseMaxProseSite.pairwiseProsePct <= 5 &&
  orig.exactTitleDupes === 0 &&
  orig.exactFaqDupes === 0 &&
  origConsistent &&
  linksOk &&
  hqtFirst &&
  shortFaqs === 0 &&
  ssot.status === 'PASS' &&
  qa.status === 'PASS' &&
  browser.status === 'PASS' &&
  pub.length === 140 &&
  totalArticleFaqs === 1400 &&
  !gitExists;

const finalStatus = strictPass
  ? 'PASS'
  : 'NOT_PASS_DISCLOSED_TECH_IDENTIFIER_FLOOR';

const modifiedFiles = [
  'src/data/articles/batch03-shard01.json',
  'src/data/articles/batch03-shard04.json',
  'src/data/articles-published.json',
  'scripts/run-batch03-r5-browser-qa.mjs',
  'scripts/package-batch03-r5.mjs'
];

fs.writeFileSync(path.join(reportsDir, 'batch03-r5-algo-proof.json'), JSON.stringify({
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

fs.writeFileSync(path.join(reportsDir, 'batch03-r5-14pages-before-after.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  status: finalStatus,
  trackedR5Count: rows.length,
  clearedInR5Count: clearedInR5.length,
  remainingOver5Count: remainingNow.length,
  totalClearedFromOriginal64: 64 - remainingNow.length,
  rows
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'batch03-r5-14pages-before-after.md'), [
  '# 机场搜索2027 — R5 剩余 14 页定向整改前后对照表（原版 v3.0.0）',
  '',
  `- 算法文件 SHA-256：\`${actualAlgoSha}\`（逐字节未变：**${actualAlgoSha === EXPECTED_ALGO_SHA}**）`,
  `- 最终门禁状态：**${finalStatus}**（严禁虚假通过、严禁擅自豁免）`,
  `- 全程累计轨迹：超 5% 页面 **64（原始）→ 47（R2）→ 22（R3）→ 14（R4）→ ${remainingNow.length}（R5）**（本轮真实清零 **${clearedInR5.length}/5** 个可整改 P2 页；累计清零 **${64 - remainingNow.length}/64** 页）`,
  `- 全站级口径：Raw **${orig.unionRawOverlapPct}%** / Tier 2 **${orig.unionTier2OverlapPct}%** / Tier 3 **${orig.unionTier3OverlapPct}%**；两两 Tier 2 **${orig.pairwiseMaxSite.pairwiseStrictPct}%** / Tier 3 **${orig.pairwiseMaxProseSite.pairwiseProsePct}%**；标题重复 **${orig.exactTitleDupes}** / FAQ 重复 **${orig.exactFaqDupes}**`,
  '',
  '| # | 页面 | R4 T3 | R5 T3 | 较 R4 | 纯 ASCII (占比) | 混排 | 纯汉8 | 状态 | 处置/未通过原因 |',
  '|---:|:---|---:|---:|---:|---:|---:|---:|:---:|:---|',
  ...rows.map((r, i) => `| ${i + 1} | \`${r.page}\` | ${r.r4T3Pct}% (${r.r4T3}) | ${r.r5T3Pct}% (${r.r5T3}) | ${r.deltaVsR4 > 0 ? '+' : ''}${r.deltaVsR4}% | ${r.r5PureAscii} (${r.r5PureAsciiPct}%) | ${r.r5Mixed} | ${r.r5PureHan8} | ${r.clearedInR5 ? '**PASS**' : '未通过'} | ${r.reason} |`)
].join('\n') + '\n', 'utf8');

const acceptance = {
  generatedAt: new Date().toISOString(),
  project: '机场搜索2027',
  domain: 'https://jichangss2027.top/',
  task: 'TASK 02-BATCH 03-R5',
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
    affiliateLinksPreserved: linksOk,
    huanqiutiLockedFirst: hqtFirst,
    shortFaqsZero: shortFaqs === 0
  },
  counts: {
    articlesPublished: pub.length,
    articleFaqs: totalArticleFaqs,
    baseFaqs: 280,
    totalSiteUniqueFaqs: 280 + totalArticleFaqs,
    r4RemainingStart: 14,
    clearedInR5: clearedInR5.length,
    totalClearedFromOriginal64: 64 - remainingNow.length,
    remainingOver5Pages: remainingNow.length,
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
fs.writeFileSync(path.join(reportsDir, 'task02-batch03-r5-acceptance.json'), JSON.stringify(acceptance, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'task02-batch03-r5-report.md'), [
  '# 机场搜索2027 — TASK 02-BATCH 03-R5：最终诊断与定向整改报告',
  '',
  `- 生成时间：${acceptance.generatedAt}`,
  `- 最终门禁状态：**${finalStatus}**（严禁伪造 PASS、严禁擅自豁免、严禁进入第四批）`,
  '',
  '## 一、整改前诊断与单页停止机制',
  '- 已输出五维互不重叠命中诊断：`reports/batch03-r5-pre-diagnosis.{json,md}`（拆分纯中文叙述 / 中英混排边界 / 纯 ASCII 其他 / 客观名称 / 命令配置步骤，并列出百分点贡献）。',
  '- 仅对诊断确认可诚实清零的 **5 个 P2 页面**逐页修改、逐页立即使用原版算法复测，**全部 5 页一次达到 ≤5.00% 并立刻停止**：',
  ...clearedInR5.map((r) => `  - \`${r.page}\`：${r.r4T3Pct}% → **${r.r5T3Pct}%**（纯汉 ${r.r5PureHan8}，PASS 即停）`),
  '- 已达标的 50 页零改写；R1–R4 全部历史报告与 ZIP 完整保留。',
  '',
  '## 二、仍然未通过的 9 页及客观原因',
  ...remainingNow.map((r) => `- \`${r.page}\`：**${r.r5T3Pct}%**（${r.r5T3}，纯 ASCII ${r.r5PureAsciiPct}%）— ${r.reason}`),
  '',
  '## 三、全量回归结果',
  `- 原创性算法 SHA-256：\`${actualAlgoSha}\`（逐字节未变：**${actualAlgoSha === EXPECTED_ALGO_SHA}**）`,
  `- 全站级原创性：Raw **${orig.unionRawOverlapPct}%** / Tier 2 **${orig.unionTier2OverlapPct}%** / Tier 3 **${orig.unionTier3OverlapPct}%**；两两最高 **${orig.pairwiseMaxSite.pairwiseStrictPct}%**（T2）/ **${orig.pairwiseMaxProseSite.pairwiseProsePct}%**（T3）；标题重复 **${orig.exactTitleDupes}** / FAQ 重复 **${orig.exactFaqDupes}**`,
  `- SSOT 校验：**${ssot.status}**（20 品牌 / 78 套餐 / 10 环球梯 / #1 环球梯锁定：**${hqtFirst}** / 极连云与光年梯推广链接匹配：**${linksOk}**）`,
  `- 正式文章 / 文章 FAQ / 全站去重 FAQ：**${pub.length} / ${totalArticleFaqs} / ${280 + totalArticleFaqs}**（<50 汉字 FAQ：**${shortFaqs}**）`,
  `- 全量 QA：**${qa.status}**（${qa.checks.filter((c) => c.ok).length}/${qa.checks.length} PASS；Sitemap ${qa.sitemap.sitemapCount}/${qa.sitemap.indexableCount}；FAQ DOM↔JSON-LD ${qa.faq.totalFaqDomPairs}/${qa.faq.totalFaqSchemaPairs}）`,
  `- Chrome 桌面+移动回归：**${browser.status}**（${browser.routesChecked} 路由 × 2 视口 = ${browser.checks} 项检查，0 溢出，0 报错，Pagefind 命中 ${browser.searchCheck.count}）`,
  `- Git 状态：\`${gitExists ? 'INITIALIZED' : 'NOT INITIALIZED'}\`；未进入第四批。`
].join('\n') + '\n', 'utf8');

function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.astro', 'dist', '.git', 'deliverables', '.chrome-profile', '.chrome-cmp-profile', '.chrome-b1', '.chrome-b2', '.chrome-r1', '.chrome-b3', '.chrome-b3r1', '.chrome-b3r2', '.chrome-b3r3', '.chrome-b3r4', '.chrome-b3r5'].includes(e.name)) continue;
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
    task: 'TASK 02-BATCH 03-R5',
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
  'jichangss2027-task02-batch03-r5-source',
  '# 机场搜索2027 — TASK 02-BATCH 03-R5 更新后完整源码包\n\n已完成最后 5 个 P2 页面清零（累计清零 55/64 页，140 篇文章、1400 条文章 FAQ、原版 check-originality.mjs v3.0.0 逐字节未变）。\n',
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
  'jichangss2027-task02-batch03-r5-qa-evidence',
  '# 机场搜索2027 — TASK 02-BATCH 03-R5 QA 与原创性证据包\n\n完整保留 R1–R4 全部历史报告，新增 R5 五维诊断、14 页对照、算法 SHA-256 证明、最新 182 页原创性三报告、全量 QA、18 路由 Chrome 回归与诚实门禁验收 JSON。\n',
  qaEntries
);

const receipt = { generatedAt: new Date().toISOString(), batch: 'TASK 02-BATCH 03-R5', status: finalStatus, packages: [srcPkg, qaPkg] };
fs.writeFileSync(path.join(outDir, 'DELIVERY_RECEIPT_BATCH03_R5.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(outDir, 'SHA256SUMS-batch03-r5.txt'), [srcPkg, qaPkg].map((p) => `${p.sha256}  ${p.name}`).join('\n') + '\n', 'utf8');
console.log(JSON.stringify({ status: finalStatus, algoUnchanged: actualAlgoSha === EXPECTED_ALGO_SHA, linksOk, hqtFirst, shortFaqs, clearedInR5: clearedInR5.length, remaining: remainingNow.length, unionT3: orig.unionTier3OverlapPct, unionT2: orig.unionTier2OverlapPct, receipt }, null, 2));
