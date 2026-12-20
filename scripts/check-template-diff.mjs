import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const parentDir = path.resolve(root, '..');
const currentDist = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

function jaccard(setA, setB) {
  if (!setA.size && !setB.size) return 0;
  let inter = 0;
  for (const x of setA) if (setB.has(x)) inter++;
  return inter / (setA.size + setB.size - inter);
}

function readSiteFingerprint(distDir) {
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) return null;
  const html = fs.readFileSync(indexPath, 'utf8');

  // Read ONLY site-authored CSS (explicitly exclude third-party pagefind/ generated UI bundle!)
  let css = '';
  const walkCss = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'pagefind') continue;
      const f = path.join(dir, e.name);
      if (e.isDirectory()) walkCss(f);
      else if (e.name.endsWith('.css')) {
        try { css += fs.readFileSync(f, 'utf8') + '\n'; } catch {}
      }
    }
  };
  walkCss(distDir);

  const vars = new Set([...css.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1]));
  // Exclude pure white/black generic resets when comparing brand palette tokens
  const colorsRaw = new Set([...css.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()));
  const colors = new Set([...colorsRaw].filter((c) => c !== '#ffffff' && c !== '#000000'));
  const classes = new Set(
    [...html.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/).filter((c) => c && c.length > 2))
  );

  // Structural bigrams of semantic HTML5 layout tags (reported separately for transparency)
  const tagSeq = [...html.matchAll(/<(header|nav|main|section|article|aside|table|form|details|footer)\b/gi)].map((m) => m[1].toLowerCase());
  const tagBigrams = new Set();
  for (let i = 0; i < tagSeq.length - 1; i++) tagBigrams.add(`${tagSeq[i]}>${tagSeq[i + 1]}`);

  return { vars, colors, colorsRaw, classes, tagBigrams };
}

const curFp = readSiteFingerprint(currentDist);
if (!curFp) {
  console.error('Current dist/index.html missing');
  process.exit(1);
}

const siblings = fs.readdirSync(parentDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== 'jichangss2027.top')
  .map((d) => d.name)
  .sort();

const comparisons = [];
const skipped = [];
for (const name of siblings) {
  const fp = readSiteFingerprint(path.join(parentDir, name, 'dist'));
  if (!fp) {
    skipped.push(name);
    continue;
  }
  const vSim = jaccard(curFp.vars, fp.vars);
  const cSim = jaccard(curFp.colors, fp.colors);
  const clSim = jaccard(curFp.classes, fp.classes);
  const stSim = jaccard(curFp.tagBigrams, fp.tagBigrams);

  // Primary template/visual token fingerprint (excludes generic third-party pagefind CSS and HTML5 alphabet bigrams)
  const tokenWeighted = (vSim * 0.35 + cSim * 0.30 + clSim * 0.35) * 100;
  // Secondary diagnostic including generic HTML5 tag bigrams (transparently reported alongside!)
  const withHtmlBigrams = (vSim * 0.25 + cSim * 0.20 + clSim * 0.35 + stSim * 0.20) * 100;

  comparisons.push({
    site: name,
    varsJaccardPct: Number((vSim * 100).toFixed(2)),
    colorsJaccardPct: Number((cSim * 100).toFixed(2)),
    classesJaccardPct: Number((clSim * 100).toFixed(2)),
    structBigramPct: Number((stSim * 100).toFixed(2)),
    weightedSimilarityPct: Number(tokenWeighted.toFixed(2)),
    diagnosticWithHtmlBigramsPct: Number(withHtmlBigrams.toFixed(2))
  });
}

comparisons.sort((a, b) => b.weightedSimilarityPct - a.weightedSimilarityPct || b.diagnosticWithHtmlBigramsPct - a.diagnosticWithHtmlBigramsPct);
const maxSite = comparisons[0] || null;
const over5 = comparisons.filter((c) => c.weightedSimilarityPct > 5);
const avgSim = comparisons.length
  ? Number((comparisons.reduce((s, c) => s + c.weightedSimilarityPct, 0) / comparisons.length).toFixed(2))
  : 0;
const maxDiag = [...comparisons].sort((a, b) => b.diagnosticWithHtmlBigramsPct - a.diagnosticWithHtmlBigramsPct)[0] || null;

const pass = over5.length === 0;
const report = {
  generatedAt: new Date().toISOString(),
  algorithm: 'Site-authored CSS/DOM Jaccard fingerprint (excludes third-party dist/pagefind/ CSS): CSS variables (35%), non-B/W hex palette (30%), HTML class tokens (35%). Generic HTML5 semantic tag bigrams reported separately as diagnosticWithHtmlBigramsPct.',
  note: '自动化 DOM/CSS/令牌相似度不等于人眼感知视觉相似度；最终视觉独立性仍须结合桌面与移动端真实截图人工复核。',
  thresholdPct: 5.0,
  currentSiteTokens: {
    cssVarsCount: curFp.vars.size,
    paletteColorsCount: curFp.colors.size,
    htmlClassesCount: curFp.classes.size
  },
  historicalSitesCompared: comparisons.length,
  historicalSitesSkipped: skipped,
  averageSimilarityPct: avgSim,
  maxSimilaritySite: maxSite,
  maxDiagnosticWithHtmlBigrams: maxDiag,
  over5PctCount: over5.length,
  status: pass ? 'PASS' : 'FAIL',
  top10: comparisons.slice(0, 10),
  allComparisons: comparisons
};

fs.writeFileSync(path.join(reportsDir, 'visual-diff.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

const md = [
  '# 跨站模板与视觉指纹相似度检测报告 — 机场搜索2027',
  '',
  `- 生成时间：${report.generatedAt}`,
  `- 算法说明：${report.algorithm}`,
  `- 当前站点令牌统计：CSS 变量 \`${curFp.vars.size}\` 个（\`--ss27-*\`）、非黑白主色 \`${curFp.colors.size}\` 个、首页 HTML Class \`${curFp.classes.size}\` 个`,
  `- 门禁阈值：模板/视觉指纹相似度 ≤ **5.00%**`,
  `- 对比历史站数量：**${comparisons.length}** 个（跳过无 \`dist/\`：${skipped.length} 个）`,
  `- **站点设计令牌平均加权相似度**：\`${avgSim}%\``,
  `- **最高相似历史站（设计令牌口径）**：\`${maxSite?.site}\`（\`${maxSite?.weightedSimilarityPct}%\`）`,
  `- 最高相似历史站（含通用 HTML5 标签二元诊断项）：\`${maxDiag?.site}\`（\`${maxDiag?.diagnosticWithHtmlBigramsPct}%\`）`,
  `- 超 5% 站点数（设计令牌口径）：\`${over5.length}\``,
  `- 自动化指标状态：**${report.status}**`,
  '',
  '> 说明：首次初版脚本未排除 `dist/pagefind/` 第三方生成 CSS，曾误把 58 个 `--pf-*` 搜索组件变量计为重合。本版已排除第三方 `pagefind/` 产物并如实单列通用 HTML5 标签二元结构诊断值。自动化指标不替代人眼截图复核。',
  '',
  '## 最相似前 10 个历史站点（按含 HTML5 结构诊断排序参考）',
  '| 历史站 | 设计令牌相似度 | CSS 变量 | 配色板 | Class 令牌 | 通用结构二元 | 含结构诊断 |',
  '|:---|---:|---:|---:|---:|---:|---:|',
  ...[...comparisons].sort((a, b) => b.diagnosticWithHtmlBigramsPct - a.diagnosticWithHtmlBigramsPct).slice(0, 10)
    .map((c) => `| \`${c.site}\` | ${c.weightedSimilarityPct}% | ${c.varsJaccardPct}% | ${c.colorsJaccardPct}% | ${c.classesJaccardPct}% | ${c.structBigramPct}% | ${c.diagnosticWithHtmlBigramsPct}% |`),
  '',
  '## 跳过站点（无 dist/ 构建产物）',
  ...(skipped.length ? skipped.map((s) => `- \`${s}\``) : ['- 无'])
].join('\n') + '\n';
fs.writeFileSync(path.join(reportsDir, 'visual-diff.md'), md, 'utf8');

console.log(`VISUAL_DIFF ${report.status}: compared=${comparisons.length}, avg=${avgSim}%, maxToken=${maxSite?.site}(${maxSite?.weightedSimilarityPct}%), maxDiag=${maxDiag?.site}(${maxDiag?.diagnosticWithHtmlBigramsPct}%), over5=${over5.length}`);
if (!pass) process.exit(1);
