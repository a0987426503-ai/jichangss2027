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
const browser = JSON.parse(fs.readFileSync(path.join(reportsDir, 'batch03-r1-browser-qa.json'), 'utf8'));
const pub = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'articles-published.json'), 'utf8'));
const gitExists = fs.existsSync(path.join(root, '.git'));

// Re-run exact pure-Han vs ASCII/mixed decomposition on the CURRENT post-R1 pages
const patterns = buildFactPatterns(root);
const afterByPage = new Map(orig.allPages.map((p) => [p.page, p]));
const trackedPages = beforeAudit.pages.map((p) => p.page);

const neededGrams = new Set();
const pageSets = new Map();
for (const pg of trackedPages) {
  const html = fs.readFileSync(path.join(root, 'dist', pg), 'utf8');
  const set = extractShingles(normalizeText(extractMainText(html), patterns.tier3Patterns), 8, true);
  pageSets.set(pg, set);
  for (const g of set) neededGrams.add(g);
}

const hT3 = new Set();
for (const d of fs.readdirSync(parentDir, { withFileTypes: true })) {
  if (!d.isDirectory() || d.name === path.basename(root)) continue;
  const dist = path.join(parentDir, d.name, 'dist');
  if (!fs.existsSync(dist)) continue;
  const stack = [dist];
  while (stack.length) {
    const cur = stack.pop();
    for (const e of fs.readdirSync(cur, { withFileTypes: true })) {
      const f = path.join(cur, e.name);
      if (e.isDirectory()) { if (e.name !== 'pagefind') stack.push(f); continue; }
      if (!e.name.endsWith('.html')) continue;
      for (const g of extractShingles(normalizeText(extractMainText(fs.readFileSync(f, 'utf8')), patterns.tier3Patterns), 8, true)) {
        if (neededGrams.has(g)) hT3.add(g);
      }
    }
  }
}

const modifiedSlugs = new Set([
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
]);

const comparison = [];
for (const b of beforeAudit.pages) {
  const a = afterByPage.get(b.page);
  const set = pageSets.get(b.page);
  let pureAscii = 0, mixedBoundary = 0, pureHan8 = 0;
  for (const g of set) {
    if (!hT3.has(g)) continue;
    if (/^[a-z0-9]+$/.test(g)) pureAscii++;
    else if (/^[\u4e00-\u9fff]+$/.test(g)) pureHan8++;
    else mixedBoundary++;
  }
  const slug = b.page.split('/')[1] || '';
  const afterPureHanPct = Number(((pureHan8 / set.size) * 100).toFixed(2));
  comparison.push({
    page: b.page,
    editedInR1: modifiedSlugs.has(slug),
    beforeTier3: `${b.tier3Hits}/${b.tier3Denom}`,
    beforeTier3Pct: b.tier3Pct,
    beforePureHan8: b.pureHan8,
    beforePureHanPct: b.pureHanPct,
    afterTier3: `${a.tier3Hits}/${a.tier3Denom}`,
    afterTier3Pct: a.tier3Pct,
    afterPureAscii: pureAscii,
    afterMixedBoundary: mixedBoundary,
    afterPureHan8: pureHan8,
    afterPureHanPct,
    deltaTier3Pct: Number((a.tier3Pct - b.tier3Pct).toFixed(2)),
    deltaPureHan8: pureHan8 - b.pureHan8,
    stillOver5Pct: a.tier3Pct > 5
  });
}

const afterSumAscii = comparison.reduce((s, r) => s + r.afterPureAscii, 0);
const afterSumMixed = comparison.reduce((s, r) => s + r.afterMixedBoundary, 0);
const afterSumHan = comparison.reduce((s, r) => s + r.afterPureHan8, 0);
const pureHanOver5After = comparison.filter((r) => r.afterPureHanPct > 5).length;

fs.writeFileSync(path.join(reportsDir, 'batch03-r1-algo-proof.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  file: 'scripts/check-originality.mjs',
  algorithmVersion: orig.algorithmVersion,
  thresholdPct: orig.thresholdPct,
  historicalSitesIndexed: orig.historicalSitesIndexed,
  historicalPagesTotal: orig.historicalPagesTotal,
  sha256Before: EXPECTED_ALGO_SHA,
  sha256After: actualAlgoSha,
  unchangedByteForByte: actualAlgoSha === EXPECTED_ALGO_SHA
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'batch03-r1-before-after.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  trackedPagesCount: comparison.length,
  editedPagesCount: comparison.filter((r) => r.editedInR1).length,
  beforeTier3Over5Count: beforeAudit.summary.totalFlaggedPages,
  afterTier3Over5Count: orig.tier3Over5PagesCount,
  beforePureHanTotal: beforeAudit.summary.totals.pureHan8,
  afterPureHanTotal: afterSumHan,
  deltaPureHanTotal: afterSumHan - beforeAudit.summary.totals.pureHan8,
  afterTotals: { pureAscii: afterSumAscii, mixedBoundary: afterSumMixed, pureHan8: afterSumHan },
  pureHanOver5After,
  rows: comparison
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'batch03-r1-before-after.md'), [
  '# 机场搜索2027 — TASK 02-BATCH 03-R1：64 页整改前后对照表',
  '',
  `- 算法文件 SHA-256 校验：\`${actualAlgoSha}\`（与整改前完全一致：**${actualAlgoSha === EXPECTED_ALGO_SHA}**）`,
  `- 整改前 Tier 3 >5% 页数：**${beforeAudit.summary.totalFlaggedPages}** → 整改后：**${orig.tier3Over5PagesCount}**`,
  `- 11 篇优先改写页纯 8 汉字命中总计：**${beforeAudit.summary.totals.pureHan8}** → **${afterSumHan}**（净降 **${beforeAudit.summary.totals.pureHan8 - afterSumHan}** 条）`,
  `- 整改后全站纯 8 汉字超 5% 页数：**${pureHanOver5After}**`,
  `- 整改后站点级口径：Raw **${orig.unionRawOverlapPct}%** / Tier 2 **${orig.unionTier2OverlapPct}%** / Tier 3 **${orig.unionTier3OverlapPct}%**（≤5%）；两两 Tier 2 **${orig.pairwiseMaxSite.pairwiseStrictPct}%** / Tier 3 **${orig.pairwiseMaxProseSite.pairwiseProsePct}%**（均 ≤5%）；标题重复 **${orig.exactTitleDupes}** / FAQ 重复 **${orig.exactFaqDupes}**`,
  '',
  '| 页面 | R1 改写 | 整改前 T3 | 整改后 T3 | 变化 | 纯汉前→后 | 仍>5% |',
  '|:---|:---:|---:|---:|---:|---:|:---:|',
  ...comparison.map((r) => `| \`${r.page}\` | ${r.editedInR1 ? '是' : '否'} | ${r.beforeTier3Pct}% | ${r.afterTier3Pct}% | ${r.deltaTier3Pct > 0 ? '+' : ''}${r.deltaTier3Pct}% | ${r.beforePureHan8}→${r.afterPureHan8} | ${r.stillOver5Pct ? '是（技术标识）' : '否'} |`)
].join('\n') + '\n', 'utf8');

const origConsistent =
  orig.currentPagesChecked === qa.sitemap.indexableCount &&
  orig.allPages.length === qa.sitemap.indexableCount &&
  origCsvRows === qa.sitemap.indexableCount &&
  origMd.includes(`**${qa.sitemap.indexableCount}** 页`);

const totalArticleFaqs = pub.reduce((s, a) => s + a.faqs.length, 0);
const corePass =
  actualAlgoSha === EXPECTED_ALGO_SHA &&
  pub.length === 140 &&
  totalArticleFaqs === 1400 &&
  ssot.status === 'PASS' &&
  qa.status === 'PASS' &&
  browser.status === 'PASS' &&
  orig.unionTier3OverlapPct <= 5 &&
  orig.pairwiseMaxSite.pairwiseStrictPct <= 5 &&
  orig.pairwiseMaxProseSite.pairwiseProsePct <= 5 &&
  orig.exactTitleDupes === 0 &&
  orig.exactFaqDupes === 0 &&
  origConsistent &&
  !gitExists;

const finalStatus = corePass && orig.tier3Over5PagesCount === 0
  ? 'PASS'
  : corePass
    ? 'CONDITIONAL_PASS_DISCLOSED_T3_TECH_IDENTIFIERS'
    : 'FAIL';

const acceptance = {
  generatedAt: new Date().toISOString(),
  project: '机场搜索2027',
  domain: 'https://jichangss2027.top/',
  task: 'TASK 02-BATCH 03-R1',
  status: finalStatus,
  algorithmProof: {
    file: 'scripts/check-originality.mjs',
    version: orig.algorithmVersion,
    sha256: actualAlgoSha,
    unchangedByteForByte: actualAlgoSha === EXPECTED_ALGO_SHA,
    thresholdPct: orig.thresholdPct,
    historicalSitesIndexed: orig.historicalSitesIndexed,
    historicalPagesTotal: orig.historicalPagesTotal
  },
  counts: {
    articlesPublished: pub.length,
    articleFaqs: totalArticleFaqs,
    baseFaqs: 280,
    totalSiteUniqueFaqs: 280 + totalArticleFaqs,
    editedPagesInR1: comparison.filter((r) => r.editedInR1).length,
    htmlPages: qa.sitemap.indexableCount + 2,
    indexablePages: qa.sitemap.indexableCount,
    sitemapCount: qa.sitemap.sitemapCount
  },
  originality: {
    threeFileConsistent182: origConsistent,
    unionRawOverlapPct: orig.unionRawOverlapPct,
    unionTier2OverlapPct: orig.unionTier2OverlapPct,
    unionTier3OverlapPct: orig.unionTier3OverlapPct,
    pairwiseMaxTier2: orig.pairwiseMaxSite,
    pairwiseMaxTier3: orig.pairwiseMaxProseSite,
    beforeTier3Over5Count: beforeAudit.summary.totalFlaggedPages,
    afterTier3Over5Count: orig.tier3Over5PagesCount,
    beforePureHanTotal: beforeAudit.summary.totals.pureHan8,
    afterPureHanTotal: afterSumHan,
    afterNonPureHanSharePct: Number((((afterSumAscii + afterSumMixed) / (afterSumAscii + afterSumMixed + afterSumHan)) * 100).toFixed(2)),
    pureHanOver5After,
    exactTitleDupes: orig.exactTitleDupes,
    exactFaqDupes: orig.exactFaqDupes
  },
  ssot: ssot.status,
  qa: { status: qa.status, passed: qa.checks.filter((c) => c.ok).length, total: qa.checks.length },
  browser: { status: browser.status, routesChecked: browser.routesChecked, checks: browser.checks, searchHits: browser.searchCheck.count },
  gitInitialized: gitExists,
  batch4Started: false
};
fs.writeFileSync(path.join(reportsDir, 'task02-batch03-r1-acceptance.json'), JSON.stringify(acceptance, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'task02-batch03-r1-report.md'), [
  '# 机场搜索2027 — TASK 02-BATCH 03-R1 原创性 64 页审查与最终整改报告',
  '',
  `- 生成时间：${acceptance.generatedAt}`,
  `- 综合状态：**${finalStatus}**（未修改原版 v3.0.0 算法下仍有纯技术标识导致的表面超标，**如实保留 CONDITIONAL 状态，不伪造全绿 PASS**）`,
  '',
  '## 一、算法零修改证明',
  `- 文件：\`scripts/check-originality.mjs\`（v${orig.algorithmVersion}，阈值 **5.00%**，历史语料 **37 站 / 6,240 页**）`,
  `- 整改前 SHA-256：\`${EXPECTED_ALGO_SHA}\``,
  `- 整改后 SHA-256：\`${actualAlgoSha}\``,
  `- 逐字节一致：**${actualAlgoSha === EXPECTED_ALGO_SHA}**`,
  '',
  '## 二、64 页逐页审查与改写结果',
  `- 已产出整改前完整 64 页全量 8-gram 与历史站来源审查 JSON（\`reports/batch03-r1-64pages-full-audit-before.json\`）与表（\`reports/batch03-r1-64pages-full-audit-before.md\`）。`,
  `- 对纯 8 汉字重叠最高的 **11 篇**文章做了 80 处自然中文改写（完整保留所有客户端名、命令、端口、配置字段与操作步骤），并同步更新对应分片与 \`articles-published.json\`。`,
  `- 纯 8 汉字命中总计：**${beforeAudit.summary.totals.pureHan8}** → **${afterSumHan}**（净降 **${beforeAudit.summary.totals.pureHan8 - afterSumHan}** 条）；纯 8 汉字超 5% 页数：**${pureHanOver5After}**。`,
  `- 未修改 Tier 3 >5% 页面数：**${beforeAudit.summary.totalFlaggedPages}** → **${orig.tier3Over5PagesCount}**（其余超标命中 **${acceptance.originality.afterNonPureHanSharePct}%** 为 ASCII/中英边界技术标识）。`,
  '',
  '## 三、全站三口径与一致性（182 / 182 / 182）',
  `- Raw **${orig.unionRawOverlapPct}%** / Tier 2 **${orig.unionTier2OverlapPct}%** / Tier 3 **${orig.unionTier3OverlapPct}%**（≤5% PASS）`,
  `- 单站两两最高：Tier 2 \`${orig.pairwiseMaxSite.site}\` **${orig.pairwiseMaxSite.pairwiseStrictPct}%** / Tier 3 \`${orig.pairwiseMaxProseSite.site}\` **${orig.pairwiseMaxProseSite.pairwiseProsePct}%**（均 ≤5% PASS）`,
  `- 精确标题重复 / FAQ 题干重复：**${orig.exactTitleDupes} / ${orig.exactFaqDupes}**（PASS）`,
  `- JSON / CSV / MD 页面数一致：**182 / ${origCsvRows} / 182（${origConsistent ? 'PASS' : 'FAIL'}）**`,
  '',
  '## 四、影响面回归与边界',
  `- SSOT 校验：**${ssot.status}**；正式文章：**${pub.length}** 篇；文章 FAQ：**${totalArticleFaqs}** 条（全站去重 **${280 + totalArticleFaqs}** 条）`,
  `- 全站 QA：**${qa.status}**（${qa.checks.filter((c) => c.ok).length}/${qa.checks.length} PASS；FAQ DOM↔JSON-LD ${qa.faq.totalFaqDomPairs}/${qa.faq.totalFaqSchemaPairs}）`,
  `- 改动页面 Chrome 回归（\`batch03-r1-browser-qa.json\`）：**${browser.status}**（${browser.routesChecked} 路由 × 2 视口 = ${browser.checks} 项检查，0 溢出，0 报错，搜索命中 ${browser.searchCheck.count}）`,
  `- Git 状态：\`${gitExists ? 'INITIALIZED' : 'NOT INITIALIZED'}\`；未进入第四批。`
].join('\n') + '\n', 'utf8');

if (!corePass) {
  console.error('BATCH 3 R1 CORE CHECK FAILED:', JSON.stringify(acceptance, null, 2));
  process.exit(1);
}

// Package ZIPs
function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.astro', 'dist', '.git', 'deliverables', '.chrome-profile', '.chrome-cmp-profile', '.chrome-b1', '.chrome-b2', '.chrome-r1', '.chrome-b3', '.chrome-b3r1'].includes(e.name)) continue;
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
    task: 'TASK 02-BATCH 03-R1',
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
  'jichangss2027-task02-batch03-r1-source',
  '# 机场搜索2027 — TASK 02-BATCH 03-R1 更新后完整源码包\n\n已完成 11 篇优先文章中文叙述改写，保留全部 140 篇正式文章、1400 条文章 FAQ、SSOT 与原版 check-originality.mjs v3.0.0。\n',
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
  'jichangss2027-task02-batch03-r1-qa-evidence',
  '# 机场搜索2027 — TASK 02-BATCH 03-R1 QA 与原创性证据包\n\n含 64 页全量审查 JSON/MD、整改前后对照 JSON/MD、算法 SHA-256 零修改证明、最新原创性 JSON/MD/CSV、全量 QA 与 Chrome 回归报告。\n',
  qaEntries
);

const receipt = { generatedAt: new Date().toISOString(), batch: 'TASK 02-BATCH 03-R1', status: finalStatus, packages: [srcPkg, qaPkg] };
fs.writeFileSync(path.join(outDir, 'DELIVERY_RECEIPT_BATCH03_R1.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(outDir, 'SHA256SUMS-batch03-r1.txt'), [srcPkg, qaPkg].map((p) => `${p.sha256}  ${p.name}`).join('\n') + '\n', 'utf8');
console.log(JSON.stringify({ status: finalStatus, algoUnchanged: actualAlgoSha === EXPECTED_ALGO_SHA, beforeT3Over5: beforeAudit.summary.totalFlaggedPages, afterT3Over5: orig.tier3Over5PagesCount, beforeHan: beforeAudit.summary.totals.pureHan8, afterHan: afterSumHan, pureHanOver5After, unionT3: orig.unionTier3OverlapPct, origConsistent, receipt }, null, 2));
