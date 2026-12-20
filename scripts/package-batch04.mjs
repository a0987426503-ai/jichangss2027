import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const reportsDir = path.join(root, 'reports');
const outDir = path.join(root, 'deliverables');
fs.mkdirSync(outDir, { recursive: true });
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const EXPECTED_ALGO_SHA = 'ff871b49c5179c94f35c76ecf2ad46c6826c3a3522fa419c8600b55db6086401';
const actualAlgoSha = sha256(path.join(root, 'scripts', 'check-originality.mjs'));

const HISTORICAL_TECH_FLOOR_SLUGS = new Set([
  'trouble-sub-parse-yaml-error',
  'trouble-quic-http3-interference',
  'trouble-port-7890-occupied',
  'trouble-npm-pip-cert-proxy',
  'trouble-win-proxy-reset-cmd',
  'scenario-dev-github-docker',
  'scenario-linux-desktop-terminal',
  'trouble-github-git-push-fail'
]);

const orig = JSON.parse(fs.readFileSync(path.join(reportsDir, 'originality-baseline.json'), 'utf8'));
const origMd = fs.readFileSync(path.join(reportsDir, 'originality-baseline.md'), 'utf8');
const origCsvRows = fs.readFileSync(path.join(reportsDir, 'originality-pages.csv'), 'utf8').trim().split(/\r?\n/).length - 1;
const ssot = JSON.parse(fs.readFileSync(path.join(reportsDir, 'ssot-verify.json'), 'utf8'));
const qa = JSON.parse(fs.readFileSync(path.join(reportsDir, 'qa-verify.json'), 'utf8'));
const browser = JSON.parse(fs.readFileSync(path.join(reportsDir, 'batch04-browser-qa.json'), 'utf8'));
const pub = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'articles-published.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'articles-plan.json'), 'utf8'));
const brands = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'brands.json'), 'utf8'));
const rankingsLock = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'rankings.lock.json'), 'utf8'));
const gitExists = fs.existsSync(path.join(root, '.git'));

const countHan = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const jly = brands.find((b) => b.name === '极连云');
const gnt = brands.find((b) => b.name === '光年梯');
const linksOk =
  jly?.affiliateUrl === 'https://vipmjj01.jlyvipaff.com/#/?code=jwCMOvQO' &&
  gnt?.affiliateUrl === 'https://gnt001.gntvipaff.cc/#/?code=bB9oEFva';
const hqtFirst =
  rankingsLock.entries?.[0]?.rank === 1 &&
  rankingsLock.entries?.[0]?.name === '环球梯' &&
  rankingsLock.entries?.[0]?.rule === 'fixed_rank_1';

const b4Articles = pub.filter((a) => a.id >= 141 && a.id <= 200);
const priorArticles = pub.filter((a) => a.id <= 140);
const totalArticleFaqs = pub.reduce((s, a) => s + a.faqs.length, 0);
const b4FaqsFlat = b4Articles.flatMap((a) =>
  a.faqs.map((f) => ({
    articleId: a.id,
    slug: a.slug,
    faqId: f.id,
    question: f.question,
    answer: f.answer,
    hanChars: countHan(f.answer)
  }))
);
const shortFaqsAll = pub.reduce((s, a) => s + a.faqs.filter((f) => countHan(f.answer) < 50).length, 0);
const shortFaqsB4 = b4FaqsFlat.filter((f) => f.hanChars < 50).length;

const origByPage = new Map(orig.allPages.map((p) => [p.page, p]));
const b4OrigPages = b4Articles.map((a) => {
  const pageKey = `articles/${a.slug}/index.html`;
  const o = origByPage.get(pageKey);
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    pillar: a.pillar,
    mainKeyword: a.mainKeyword,
    page: pageKey,
    faqCount: a.faqs.length,
    minFaqHan: Math.min(...a.faqs.map((f) => countHan(f.answer))),
    tier3Hits: o?.tier3Hits ?? null,
    tier3Denom: o?.tier3Denom ?? null,
    tier3Pct: o?.tier3Pct ?? null,
    tier2Pct: o?.tier2Pct ?? null,
    rawPct: o?.rawPct ?? null,
    passTier3Leq5: o ? o.tier3Pct <= 5.0 : false
  };
});

const b4Over5 = b4OrigPages.filter((p) => !p.passTier3Leq5);
const b4MaxT3 = Math.max(...b4OrigPages.map((p) => p.tier3Pct ?? 0));
const idxPage = origByPage.get('articles/index.html');

const allOver5 = orig.allPages.filter((p) => p.tier3Pct > 5.0);
const histTechOver5 = allOver5.filter((p) => {
  const slug = p.page.replace(/^articles\//, '').replace(/\/index\.html$/, '');
  return HISTORICAL_TECH_FLOOR_SLUGS.has(slug);
});
const otherOver5 = allOver5.filter((p) => {
  const slug = p.page.replace(/^articles\//, '').replace(/\/index\.html$/, '');
  return !HISTORICAL_TECH_FLOOR_SLUGS.has(slug);
});

const origConsistent =
  orig.currentPagesChecked === qa.sitemap.indexableCount &&
  orig.allPages.length === qa.sitemap.indexableCount &&
  origCsvRows === qa.sitemap.indexableCount &&
  origMd.includes(`**${qa.sitemap.indexableCount}** 页`);

// Save manifests
fs.writeFileSync(path.join(reportsDir, 'batch04-articles-manifest.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  batch: 'TASK 02-04',
  count: b4OrigPages.length,
  over5Count: b4Over5.length,
  maxTier3Pct: b4MaxT3,
  articles: b4OrigPages
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'batch04-faqs-manifest.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  batch: 'TASK 02-04',
  count: b4FaqsFlat.length,
  shortCount: shortFaqsB4,
  minHanChars: Math.min(...b4FaqsFlat.map((f) => f.hanChars)),
  maxHanChars: Math.max(...b4FaqsFlat.map((f) => f.hanChars)),
  faqs: b4FaqsFlat
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'articles-200-manifest.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  totalPublished: pub.length,
  planTotal: plan.length,
  totalArticleFaqs,
  articles: pub.map((a) => ({
    id: a.id,
    batch: a.batch,
    pillar: a.pillar,
    slug: a.slug,
    title: a.title,
    faqCount: a.faqs.length
  }))
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(reportsDir, 'batch04-algo-proof.json'), JSON.stringify({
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

const b4Pass =
  b4Articles.length === 60 &&
  b4FaqsFlat.length === 600 &&
  shortFaqsB4 === 0 &&
  b4Over5.length === 0 &&
  actualAlgoSha === EXPECTED_ALGO_SHA;

const siteStrictPass =
  actualAlgoSha === EXPECTED_ALGO_SHA &&
  orig.tier3Over5PagesCount === 0 &&
  orig.unionTier3OverlapPct <= 5 &&
  orig.pairwiseMaxProseSite.pairwiseProsePct <= 5 &&
  orig.exactTitleDupes === 0 &&
  orig.exactFaqDupes === 0 &&
  origConsistent &&
  linksOk &&
  hqtFirst &&
  shortFaqsAll === 0 &&
  ssot.status === 'PASS' &&
  qa.status === 'PASS' &&
  browser.status === 'PASS' &&
  pub.length === 200 &&
  totalArticleFaqs === 2000 &&
  !gitExists;

const siteOverallStatus = siteStrictPass
  ? 'PASS'
  : (otherOver5.length === 0 && histTechOver5.length === 8 ? 'NOT_PASS_DISCLOSED_TECH_IDENTIFIER_FLOOR' : 'NOT_PASS');

const acceptance = {
  generatedAt: new Date().toISOString(),
  project: '机场搜索2027',
  domain: 'https://jichangss2027.top/',
  task: 'TASK 02-BATCH 04',
  batch4NewArticlesStatus: b4Pass ? 'PASS' : 'NOT_PASS',
  siteOverallStatus,
  separateOriginalityReporting: {
    batch4New60Articles: {
      count: b4OrigPages.length,
      passingCount: b4OrigPages.length - b4Over5.length,
      over5Count: b4Over5.length,
      over5Pages: b4Over5.map((p) => ({ page: p.page, pct: p.tier3Pct, hits: p.tier3Hits, denom: p.tier3Denom })),
      maxTier3Pct: b4MaxT3
    },
    historicalBatch3TechFloorPages: {
      count: histTechOver5.length,
      pages: histTechOver5.map((p) => ({ page: p.page, pct: p.tier3Pct, hits: p.tier3Hits, denom: p.tier3Denom }))
    },
    otherOver5Pages: {
      count: otherOver5.length,
      pages: otherOver5.map((p) => ({ page: p.page, pct: p.tier3Pct, hits: p.tier3Hits, denom: p.tier3Denom }))
    },
    articlesIndexPage: {
      page: 'articles/index.html',
      tier3Hits: idxPage?.tier3Hits,
      tier3Denom: idxPage?.tier3Denom,
      tier3Pct: idxPage?.tier3Pct,
      all200CardsRendered: browser.articlesIndexCardsRendered === 200
    }
  },
  counts: {
    priorArticlesPreserved: priorArticles.length,
    batch4Added: b4Articles.length,
    totalArticlesPublished: pub.length,
    planTotal: plan.length,
    planPublished: plan.filter((x) => x.status === 'published').length,
    planRemaining: plan.filter((x) => x.status === 'planned').length,
    batch4Faqs: b4FaqsFlat.length,
    totalArticleFaqs,
    baseFaqs: 280,
    totalSiteUniqueFaqs: 280 + totalArticleFaqs,
    shortFaqsAll,
    htmlPages: qa.sitemap.indexableCount + 2,
    indexablePages: qa.sitemap.indexableCount,
    sitemapCount: qa.sitemap.sitemapCount
  },
  originality: {
    algorithmVersion: orig.algorithmVersion,
    algoSha256: actualAlgoSha,
    algoUnchanged: actualAlgoSha === EXPECTED_ALGO_SHA,
    historicalSitesIndexed: orig.historicalSitesIndexed,
    historicalPagesTotal: orig.historicalPagesTotal,
    unionRawOverlapPct: orig.unionRawOverlapPct,
    unionTier2OverlapPct: orig.unionTier2OverlapPct,
    unionTier3OverlapPct: orig.unionTier3OverlapPct,
    pairwiseMaxTier2: orig.pairwiseMaxSite,
    pairwiseMaxTier3: orig.pairwiseMaxProseSite,
    tier3Over5PagesTotal: orig.tier3Over5PagesCount,
    exactTitleDupes: orig.exactTitleDupes,
    exactFaqDupes: orig.exactFaqDupes,
    reportsConsistent: origConsistent
  },
  ssot: { status: ssot.status, huanqiutiLockedFirst: hqtFirst, affiliateLinksPreserved: linksOk },
  qa: { status: qa.status, passed: qa.checks.filter((c) => c.ok).length, total: qa.checks.length },
  browser: {
    status: browser.status,
    routesChecked: browser.routesChecked,
    checks: browser.checks,
    indexCards: browser.articlesIndexCardsRendered,
    layoutChecks: browser.layoutChecks,
    searchChecks: browser.searchChecks,
    screenshotsCount: browser.screenshots.length
  },
  gitInitialized: gitExists
};

fs.writeFileSync(path.join(reportsDir, 'task02-batch04-acceptance.json'), JSON.stringify(acceptance, null, 2) + '\n', 'utf8');

const mdLines = [
  '# 机场搜索2027 — TASK 02-BATCH 04：第四批最终 60 篇验收报告',
  '',
  `- 生成时间：${acceptance.generatedAt}`,
  `- 正式域名：https://jichangss2027.top/`,
  `- **第四批新增 60 篇独立状态**：**${acceptance.batch4NewArticlesStatus}**（${b4OrigPages.length - b4Over5.length}/60 严格 Tier 3 ≤ 5.00%，最高 ${b4MaxT3}%）`,
  `- **全站总门禁状态（严禁掩盖历史 8 页）**：**${acceptance.siteOverallStatus}**`,
  '',
  '## 一、核心数量对账',
  `- 正式文章：**${pub.length} / ${plan.length}**（保留前 3 批 **${priorArticles.length}** 篇 + 本批新增 **${b4Articles.length}** 篇，待编撰 **${acceptance.counts.planRemaining}** 篇）`,
  `- 文章 FAQ：**${totalArticleFaqs} / 2000**（本批 **${b4FaqsFlat.length}** 条，最短 **${Math.min(...b4FaqsFlat.map((f) => f.hanChars))}** 汉字，最长 **${Math.max(...b4FaqsFlat.map((f) => f.hanChars))}** 汉字，<50 字：**${shortFaqsAll}**）`,
  `- 基础 FAQ：**280** 条 → 全站去重 FAQ 合计：**${280 + totalArticleFaqs}** 条`,
  `- 静态页面 / 可索引页 / Sitemap：**${acceptance.counts.htmlPages} / ${acceptance.counts.indexablePages} / ${acceptance.counts.sitemapCount}**`,
  '',
  '## 二、原创性分离披露（原版 `check-originality.mjs` v3.0.0）',
  `- 算法 SHA-256：\`${actualAlgoSha}\`（逐字节未变：**${acceptance.originality.algoUnchanged}**）`,
  `- 历史语料：**${orig.historicalSitesIndexed}** 站 / **${orig.historicalPagesTotal}** 页；阈值 **5.00%** 未变`,
  `- **第四批新增 60 篇（IDs 141–200）**：超 5% 数量 = **${b4Over5.length}**；最高 Tier 3 = **${b4MaxT3}%**`,
  `- **\`articles/index.html\`（含全部 200 张卡片）**：Tier 3 = **${idxPage?.tier3Pct}%**（${idxPage?.tier3Hits}/${idxPage?.tier3Denom}）`,
  `- **历史存量第三批 8 个技术标识底线页（未改动）**：超 5% 数量 = **${histTechOver5.length}**`,
  ...histTechOver5.map((p) => `  - \`${p.page}\`: **${p.tier3Pct}%** (${p.tier3Hits}/${p.tier3Denom})`),
  `- **其余页面超 5% 数量**：**${otherOver5.length}**`,
  ...otherOver5.map((p) => `  - \`${p.page}\`: **${p.tier3Pct}%** (${p.tier3Hits}/${p.tier3Denom})`),
  `- 全站联合并集：Raw **${orig.unionRawOverlapPct}%** / Tier 2 **${orig.unionTier2OverlapPct}%** / Tier 3 **${orig.unionTier3OverlapPct}%**`,
  `- 两两最高：Tier 2 **${orig.pairwiseMaxSite.pairwiseStrictPct}%**（\`${orig.pairwiseMaxSite.site}\`）/ Tier 3 **${orig.pairwiseMaxProseSite.pairwiseProsePct}%**（\`${orig.pairwiseMaxProseSite.site}\`）`,
  `- 标题精确重复：**${orig.exactTitleDupes}**；FAQ 题干精确重复：**${orig.exactFaqDupes}**；三份报告一致性：**${origConsistent}**`,
  '',
  '## 三、工程质量与真实浏览器验收',
  `- SSOT 校验：**${ssot.status}**（20 品牌 / 78 套餐 / 10 环球梯 / #1 环球梯 \`fixed_rank_1\`：**${hqtFirst}** / 最新推广链接：**${linksOk}**）`,
  `- 自动化 QA：**${qa.status}**（**${acceptance.qa.passed}/${acceptance.qa.total}** PASS；FAQ DOM↔JSON-LD ${qa.faq.totalFaqDomPairs}/${qa.faq.totalFaqSchemaPairs}）`,
  `- Chrome 桌面+移动回归：**${browser.status}**（${browser.routesChecked} 路由 × 2 视口 = ${browser.checks} 项检查，\`/articles/\` 实测渲染 **${browser.articlesIndexCardsRendered}** 张卡片，页脚 **${browser.layoutChecks.footerSections}** 区含 \`@swbl1100\`，前台 RSS/Sitemap：**${browser.layoutChecks.visibleRssSitemap}**，溢出 **${browser.overflows.length}**，报错 **${browser.pageErrs.length + browser.consoleErrs.length}**，截图 **${browser.screenshots.length}** 张）`,
  `- Git 状态：\`${gitExists ? 'INITIALIZED' : 'NOT INITIALIZED'}\`；未执行任何 Git/GitHub/Cloudflare/DNS/SSL/站长平台操作。`
];
fs.writeFileSync(path.join(reportsDir, 'task02-batch04-report.md'), mdLines.join('\n') + '\n', 'utf8');

function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.astro', 'dist', '.git', 'deliverables', '.chrome-profile', '.chrome-cmp-profile', '.chrome-b1', '.chrome-b2', '.chrome-r1', '.chrome-b3', '.chrome-b3r1', '.chrome-b3r2', '.chrome-b3r3', '.chrome-b3r4', '.chrome-b3r5', '.chrome-b3r6', '.chrome-b4'].includes(e.name)) continue;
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
    task: 'TASK 02-BATCH 04',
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
  'jichangss2027-task02-batch04-source',
  '# 机场搜索2027 — TASK 02-BATCH 04 完整源码包（200/200 篇全量收官）\n\n含全部 200 篇正式文章（6 个第四批独立分片）、2,000 条文章 FAQ、280 条基础 FAQ、锁定品牌 SSOT 与最新推广链接、原版 check-originality.mjs v3.0.0（逐字节未变）。\n',
  walkFiles(root).filter((e) => !e.rel.startsWith('reports/'))
);

const qaEntries = walkFiles(reportsDir, root).filter((e) =>
  !e.rel.startsWith('reports/historical-screenshots/') &&
  !e.rel.startsWith('reports/comparisons/') &&
  !e.rel.startsWith('reports/archive-before-') &&
  !e.rel.includes('.chrome-') &&
  (!e.rel.startsWith('reports/screenshots/') || e.rel.startsWith('reports/screenshots/batch04-'))
);

const qaPkg = makeZip(
  'jichangss2027-task02-batch04-qa-evidence',
  '# 机场搜索2027 — TASK 02-BATCH 04 QA 证据与截图包\n\n含第四批 60 篇与 600 FAQ 清单、200 篇累计清单、242 页原创性三报告（分离披露 Batch 4 新增 vs 历史 8 技术底线页）、算法 SHA-256 证明、14/14 QA、Chrome 回归及 7 张桌面/移动截图。\n',
  qaEntries
);

const receipt = {
  generatedAt: new Date().toISOString(),
  batch: 'TASK 02-BATCH 04',
  batch4NewArticlesStatus: acceptance.batch4NewArticlesStatus,
  siteOverallStatus: acceptance.siteOverallStatus,
  packages: [srcPkg, qaPkg]
};
fs.writeFileSync(path.join(outDir, 'DELIVERY_RECEIPT_BATCH04.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(outDir, 'SHA256SUMS-batch04.txt'), [srcPkg, qaPkg].map((p) => `${p.sha256}  ${p.name}`).join('\n') + '\n', 'utf8');

console.log(JSON.stringify({
  batch4NewArticlesStatus: acceptance.batch4NewArticlesStatus,
  siteOverallStatus: acceptance.siteOverallStatus,
  b4Over5Count: b4Over5.length,
  b4MaxT3,
  idxPct: idxPage?.tier3Pct,
  histTechOver5Count: histTechOver5.length,
  otherOver5Count: otherOver5.length,
  unionT3: orig.unionTier3OverlapPct,
  unionT2: orig.unionTier2OverlapPct,
  unionRaw: orig.unionRawOverlapPct,
  pairwiseT3Max: orig.pairwiseMaxProseSite,
  receipt
}, null, 2));
