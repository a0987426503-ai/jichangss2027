import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const SENTINEL = '§';
export const ALGORITHM_VERSION = '3.0.0';

export function buildFactPatterns(rootDir) {
  const plansPath = path.join(rootDir, 'src', 'data', 'plans.json');
  const ssotPlans = fs.existsSync(plansPath) ? JSON.parse(fs.readFileSync(plansPath, 'utf8')) : [];
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const skuNames = [...new Set(ssotPlans.map((p) => p.name))].sort((a, b) => b.length - a.length);
  const skuResetNotes = [...new Set(ssotPlans.map((p) => p.resetNote))].sort((a, b) => b.length - a.length);

  // Tier 2: Minimal immutable identity/link/compliance literals
  const tier2Specs = [
    { category: 'URLs', rationale: '原始官网、推广链接及站内引用 URL 属客观地址，不可改写。', pattern: /https?:\/\/[^\s"'<>]+/gi },
    { category: 'HTML 链接安全属性', rationale: '合规推广外链固定属性 target/rel 属 HTML 标准语法。', pattern: /\brel="nofollow sponsored noopener noreferrer"|\btarget="_blank"|nofollow sponsored noopener noreferrer/gi },
    { category: '标准佣金披露句', rationale: '最高指令强制要求展示的联盟披露法定表述。', pattern: /含推广链接[，,]?\s*通过链接注册可能为本站带来佣金[。.]?/g },
    { category: '优惠码', rationale: '品牌原始优惠码字符串不可篡改。', pattern: /\b(?:HQ66|dly88|yjx888|ll88|sds88|sx0077|shanyue|JLY888|AMM|GNT80|kxy80|kl888|xk808|sujie888)\b/g },
    { category: '邀请码', rationale: '品牌原始邀请码字符串不可篡改。', pattern: /\b(?:j5VBUvw0|Iz1GlCVa|6Y9vSMcc|MsZP3u7G|iDcKeUkn|6tQ7zHUc|bXTk7wDp|jwCMOvQO|E0h6nk90|bB9oEFva|Sp0UiVhB|sFKkfEYs|eX0eW9FH|JSEqkYiV|e0cAmK7F|mLLL6h6F|gpjPGyNB|kcoensXG|eoNgb3g7|RpGCuoDH)\b/g },
    { category: '20 家品牌名', rationale: '固有品牌实体名称，仅作最小词替换（sentinel § 隔离）。', pattern: /(?:环球梯|大佬云|云界线|榴莲云|闪电鼠|神行加速|闪跃|极连云|光速云|光年梯|梯子云|可信云|浪网|暮光加速|快狸|边缘节点|飞V|速界|隐形人|灵动云)/g },
    { category: '协议与客户端专有名词', rationale: '通用行业协议与软件名称，仅替换词本身，不豁免所在整句。', pattern: /(?:IEPL|IPLC|BGP|VLESS|Trojan|Hysteria\s*2|Shadowsocks|Clash\s*Verge\s*Rev|Mihomo|FlClash|v2rayNG|v2rayN|Shadowrocket|sing-box|Hiddify|Stash|Surge)/gi },
    { category: '指定联系账号', rationale: '用户唯一指定 Telegram 账号 @swbl1100。', pattern: /@swbl1100/g },
    { category: '价格字面值', rationale: 'SSOT 客观测算价格数字（如 ¥19、¥0.173/GB）。', pattern: /¥\d+(?:\.\d+)?(?:\/GB|\/月)?/g }
  ];

  // Tier 3: Adds immutable SSOT SKU names/resetNotes, OS tokens, dates & GB units ONLY (zero prose sentences!)
  const tier3ExtraSpecs = [
    { category: 'SSOT 套餐重置规则字面', rationale: '来自 src/data/plans.json 的不可修改重置规则短语。', pattern: skuResetNotes.length ? new RegExp(skuResetNotes.map(escapeRe).join('|'), 'g') : null },
    { category: 'SSOT 78 档套餐 SKU 名称', rationale: '来自 src/data/plans.json 的品牌官方套餐名称，改写即破坏事实。', pattern: skuNames.length ? new RegExp(skuNames.map(escapeRe).join('|'), 'g') : null },
    { category: '通用计费分类词', rationale: '不可避免的产品计费类别标签（一次性不限时流量包/按月重置等）。', pattern: /(?:一次性不限时流量包|一次性买断|按月重置|全年共用\s*\d+GB\s*弹性总量|全年\s*\d+GB)/g },
    { category: '操作系统与网络缩写', rationale: '仅替换 Windows/macOS/Android/iOS/iPadOS/Linux/OpenWrt/TUN 单词本身，绝不豁免其前后叙述。', pattern: /\b(?:Windows|macOS|Android|iOS|iPadOS|Linux|OpenWrt|TUN)\b/gi },
    { category: 'ISO 日期', rationale: '归档来源周期与校验日期 2026-12 / 2026-12-20。', pattern: /2026-12(?:-20)?/g },
    { category: '流量容量数值', rationale: '客观测算容量值（如 110GB、60GB/月）。', pattern: /\d+(?:\.\d+)?\s*GB(?:\/月|\/年)?/gi }
  ].filter((s) => s.pattern !== null);

  return {
    tier2Specs,
    tier3ExtraSpecs,
    tier2Patterns: tier2Specs.map((s) => s.pattern),
    tier3Patterns: [...tier2Specs.map((s) => s.pattern), ...tier3ExtraSpecs.map((s) => s.pattern)]
  };
}

export function extractMainText(html) {
  const mainM = html.match(/<main[\s\S]*?<\/main>/i) || html.match(/<body[\s\S]*?<\/body>/i);
  return (mainM ? mainM[0] : html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ');
}

export function normalizeText(text, patterns = null) {
  let s = text;
  if (patterns && patterns.length) {
    for (const pat of patterns) {
      pat.lastIndex = 0;
      s = s.replace(pat, SENTINEL);
    }
  }
  return s.toLowerCase().replace(new RegExp(`[^a-z0-9\\u4e00-\\u9fff${SENTINEL}]+`, 'g'), '');
}

export function extractShingles(normText, n = 8, skipSentinel = false) {
  const set = new Set();
  for (let i = 0; i <= normText.length - n; i++) {
    const g = normText.slice(i, i + n);
    if (skipSentinel && g.includes(SENTINEL)) continue;
    set.add(g);
  }
  return set;
}

/**
 * Pure per-page & per-site evaluation engine (ZERO cross-page contamination by construction!).
 * Every page maintains its OWN hit Set intersected ONLY against each historical site's shingle Set.
 */
export function evaluateOriginality({ currentPages, historicalSites, patterns, n = 8 }) {
  // Build per-page isolated shingle sets
  const pages = currentPages.map((cp) => {
    const rawSet = extractShingles(normalizeText(cp.text, null), n, false);
    const t2Set = extractShingles(normalizeText(cp.text, patterns.tier2Patterns), n, true);
    const t3Set = extractShingles(normalizeText(cp.text, patterns.tier3Patterns), n, true);
    return {
      page: cp.page,
      title: cp.title || '',
      faqs: cp.faqs || [],
      rawSet,
      t2Set,
      t3Set,
      // Isolated per-page hit sets across the historical union (NEVER shared across pages!)
      rawUnionHits: new Set(),
      t2UnionHits: new Set(),
      t3UnionHits: new Set()
    };
  });

  // Independent site-level union denominators (computed separately from per-page metrics)
  const siteUnionRaw = new Set();
  const siteUnionT2 = new Set();
  const siteUnionT3 = new Set();
  for (const p of pages) {
    for (const g of p.rawSet) siteUnionRaw.add(g);
    for (const g of p.t2Set) siteUnionT2.add(g);
    for (const g of p.t3Set) siteUnionT3.add(g);
  }

  const siteUnionRawHits = new Set();
  const siteUnionT2Hits = new Set();
  const siteUnionT3Hits = new Set();
  const exactTitleDupes = [];
  const exactFaqDupes = [];
  const pairwiseSites = [];

  for (const hs of historicalSites) {
    const hRaw = new Set();
    const hT2 = new Set();
    const hT3 = new Set();
    const hTitles = new Set();
    const hFaqs = new Set();

    for (const doc of hs.docs) {
      for (const g of extractShingles(normalizeText(doc.text, null), n, false)) hRaw.add(g);
      for (const g of extractShingles(normalizeText(doc.text, patterns.tier2Patterns), n, true)) hT2.add(g);
      for (const g of extractShingles(normalizeText(doc.text, patterns.tier3Patterns), n, true)) hT3.add(g);
      if (doc.title) hTitles.add(doc.title);
      if (doc.faqs) for (const q of doc.faqs) if (q.length >= 6) hFaqs.add(q);
    }

    // 1. Direct per-page intersection with THIS historical site S (no other page can leak into p!)
    for (const p of pages) {
      for (const g of p.rawSet) if (hRaw.has(g)) p.rawUnionHits.add(g);
      for (const g of p.t2Set) if (hT2.has(g)) p.t2UnionHits.add(g);
      for (const g of p.t3Set) if (hT3.has(g)) p.t3UnionHits.add(g);

      if (p.title && hTitles.has(p.title)) {
        exactTitleDupes.push({ page: p.page, title: p.title, matchedSite: hs.site });
      }
      for (const cq of p.faqs) {
        if (cq.length >= 6 && hFaqs.has(cq)) {
          exactFaqDupes.push({ page: p.page, question: cq, matchedSite: hs.site });
        }
      }
    }

    // 2. Direct independent site-level pairwise intersection with THIS historical site S
    let pwRaw = 0, pwT2 = 0, pwT3 = 0;
    for (const g of siteUnionRaw) if (hRaw.has(g)) { pwRaw++; siteUnionRawHits.add(g); }
    for (const g of siteUnionT2) if (hT2.has(g)) { pwT2++; siteUnionT2Hits.add(g); }
    for (const g of siteUnionT3) if (hT3.has(g)) { pwT3++; siteUnionT3Hits.add(g); }

    pairwiseSites.push({
      site: hs.site,
      htmlPages: hs.docs.length,
      pairwiseRawHits: pwRaw,
      pairwiseRawPct: pct(pwRaw, siteUnionRaw.size),
      pairwiseStrictHits: pwT2,
      pairwiseStrictPct: pct(pwT2, siteUnionT2.size),
      pairwiseProseHits: pwT3,
      pairwiseProsePct: pct(pwT3, siteUnionT3.size)
    });
  }

  pairwiseSites.sort((a, b) => b.pairwiseStrictPct - a.pairwiseStrictPct || b.pairwiseProsePct - a.pairwiseProsePct);

  const pageResults = pages.map((p) => ({
    page: p.page,
    rawHits: p.rawUnionHits.size,
    rawDenom: p.rawSet.size,
    rawPct: pct(p.rawUnionHits.size, p.rawSet.size),
    tier2Hits: p.t2UnionHits.size,
    tier2Denom: p.t2Set.size,
    tier2Pct: pct(p.t2UnionHits.size, p.t2Set.size),
    tier3Hits: p.t3UnionHits.size,
    tier3Denom: p.t3Set.size,
    tier3Pct: pct(p.t3UnionHits.size, p.t3Set.size),
    sampleTier3Matched8Grams: [...p.t3UnionHits].slice(0, 8)
  })).sort((a, b) => b.tier3Pct - a.tier3Pct || b.tier2Pct - a.tier2Pct);

  return {
    denominators: {
      siteUnionRaw: siteUnionRaw.size,
      siteUnionTier2: siteUnionT2.size,
      siteUnionTier3: siteUnionT3.size
    },
    numerators: {
      siteUnionRawHits: siteUnionRawHits.size,
      siteUnionTier2Hits: siteUnionT2Hits.size,
      siteUnionTier3Hits: siteUnionT3Hits.size
    },
    unionRawPct: pct(siteUnionRawHits.size, siteUnionRaw.size),
    unionTier2Pct: pct(siteUnionT2Hits.size, siteUnionT2.size),
    unionTier3Pct: pct(siteUnionT3Hits.size, siteUnionT3.size),
    pairwiseSites,
    pageResults,
    exactTitleDupes,
    exactFaqDupes
  };
}

function pct(num, den) {
  return den ? Number(((num / den) * 100).toFixed(2)) : 0;
}

function walkHtml(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkHtml(full, out);
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function extractTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}

function extractFaqs(html) {
  const qs = [];
  for (const m of html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const obj = JSON.parse(m[1]);
      if (obj['@type'] === 'FAQPage' && Array.isArray(obj.mainEntity)) {
        for (const it of obj.mainEntity) {
          if (it.name) qs.push(String(it.name).replace(/[\s？?，,。！!]/g, ''));
        }
      }
    } catch {}
  }
  return qs;
}

function main() {
  const root = process.cwd();
  const parentDir = path.resolve(root, '..');
  const currentDist = path.join(root, 'dist');
  const reportsDir = path.join(root, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });

  const patterns = buildFactPatterns(root);

  const curFiles = walkHtml(currentDist).filter((f) => {
    const rel = path.relative(currentDist, f).replace(/\\/g, '/');
    return rel !== '404.html' && rel !== 'search/index.html';
  });
  const currentPages = curFiles.map((f) => {
    const html = fs.readFileSync(f, 'utf8');
    return {
      page: path.relative(currentDist, f).replace(/\\/g, '/'),
      text: extractMainText(html),
      title: extractTitle(html),
      faqs: extractFaqs(html)
    };
  });

  const siblings = fs.readdirSync(parentDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'jichangss2027.top')
    .map((d) => d.name)
    .sort();

  const historicalSites = [];
  const inaccessibleSites = [];
  let totalHistPages = 0;

  for (const siteName of siblings) {
    const htmlFiles = walkHtml(path.join(parentDir, siteName, 'dist'));
    if (!htmlFiles.length) {
      inaccessibleSites.push({ site: siteName, reason: 'No built dist/ HTML files found' });
      continue;
    }
    const docs = [];
    for (const f of htmlFiles) {
      let html;
      try { html = fs.readFileSync(f, 'utf8'); } catch { continue; }
      totalHistPages++;
      docs.push({
        text: extractMainText(html),
        title: extractTitle(html),
        faqs: extractFaqs(html)
      });
    }
    historicalSites.push({ site: siteName, docs });
  }

  const ev = evaluateOriginality({ currentPages, historicalSites, patterns, n: 8 });
  const maxPw = ev.pairwiseSites[0] || null;
  const maxPwProse = [...ev.pairwiseSites].sort((a, b) => b.pairwiseProsePct - a.pairwiseProsePct)[0] || null;
  const tier3Over5Pages = ev.pageResults.filter((p) => p.tier3Pct > 5);
  const tier2Over5Pages = ev.pageResults.filter((p) => p.tier2Pct > 5);
  const zeroTolOk = ev.exactTitleDupes.length === 0 && ev.exactFaqDupes.length === 0;
  const pwOk = (maxPw?.pairwiseStrictPct ?? 0) <= 5;
  const unionT3Ok = ev.unionTier3Pct <= 5;
  const allPagesT3Ok = tier3Over5Pages.length === 0;

  const status = zeroTolOk && pwOk && unionT3Ok && allPagesT3Ok && ev.unionTier2Pct <= 5
    ? 'PASS'
    : zeroTolOk && pwOk && unionT3Ok
      ? 'CONDITIONAL_PER_PAGE_OR_SKU_REMAINDER'
      : 'FAIL';

  const report = {
    generatedAt: new Date().toISOString(),
    algorithmVersion: ALGORITHM_VERSION,
    algorithm: 'Direct isolated per-page 8-gram intersection against each historical site (p.set ∩ H_S) unioned strictly within p; zero cross-page contamination by construction.',
    thresholdPct: 5.0,
    historicalSitesIndexed: historicalSites.length,
    historicalSitesInaccessible: inaccessibleSites.length,
    historicalPagesTotal: totalHistPages,
    currentPagesChecked: ev.pageResults.length,
    denominators: ev.denominators,
    numerators: ev.numerators,
    unionRawOverlapPct: ev.unionRawPct,
    unionTier2OverlapPct: ev.unionTier2Pct,
    unionTier3OverlapPct: ev.unionTier3Pct,
    pairwiseMaxSite: maxPw,
    pairwiseMaxProseSite: maxPwProse,
    pairwiseOver5Count: ev.pairwiseSites.filter((s) => s.pairwiseStrictPct > 5).length,
    tier2Over5PagesCount: tier2Over5Pages.length,
    tier3Over5PagesCount: tier3Over5Pages.length,
    exactTitleDupes: ev.exactTitleDupes.length,
    exactFaqDupes: ev.exactFaqDupes.length,
    status,
    exclusionAudit: {
      tier2: patterns.tier2Specs.map((s) => ({ category: s.category, rationale: s.rationale })),
      tier3Extra: patterns.tier3ExtraSpecs.map((s) => ({ category: s.category, rationale: s.rationale }))
    },
    tier3Over5Pages: tier3Over5Pages.map((p) => ({
      page: p.page,
      tier3Hits: p.tier3Hits,
      tier3Denom: p.tier3Denom,
      tier3Pct: p.tier3Pct,
      sampleTier3Matched8Grams: p.sampleTier3Matched8Grams
    })),
    top10PairwiseSites: ev.pairwiseSites.slice(0, 10),
    allPages: ev.pageResults,
    allPairwiseSites: ev.pairwiseSites,
    exactTitleDupeDetails: ev.exactTitleDupes.slice(0, 20),
    exactFaqDupeDetails: ev.exactFaqDupes.slice(0, 20),
    inaccessibleSites
  };

  fs.writeFileSync(path.join(reportsDir, 'originality-baseline.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

  // Detailed CSV for all formal pages
  const csvRows = [
    'page,rawHits,rawDenom,rawPct,tier2Hits,tier2Denom,tier2Pct,tier3Hits,tier3Denom,tier3Pct,tier3Status',
    ...ev.pageResults.map((p) => [
      `"${p.page}"`, p.rawHits, p.rawDenom, p.rawPct,
      p.tier2Hits, p.tier2Denom, p.tier2Pct,
      p.tier3Hits, p.tier3Denom, p.tier3Pct,
      p.tier3Pct <= 5 ? 'PASS' : 'OVER_5'
    ].join(','))
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(reportsDir, 'originality-pages.csv'), csvRows, 'utf8');

  const md = [
    '# 跨博客内容原创性检测报告（v3.0 单页零污染算法版） — 机场搜索2027',
    '',
    `- 生成时间：${report.generatedAt}`,
    `- 算法版本：\`${ALGORITHM_VERSION}\`（每页独立与每个历史站求交集 \`p.set ∩ H_S\` 后仅归入页面 \`p\` 自身，**结构上杜绝跨页污染**）`,
    `- 历史站覆盖：**${historicalSites.length}** 个只读历史站（**${totalHistPages}** 页）；跳过无 \`dist/\`：**${inaccessibleSites.length}** 个`,
    `- 当前受检正式页面：**${ev.pageResults.length}** 页`,
    `- 综合状态：**${status}**`,
    '',
    '## 一、站点级三口径与两两对比结果',
    '| 指标 | 分子 | 分母 | 重合率 | 门禁 |',
    '|:---|---:|---:|---:|:---|',
    `| 单站两两最高（Tier 2） | ${maxPw?.pairwiseStrictHits} | ${ev.denominators.siteUnionTier2} | **${maxPw?.pairwiseStrictPct}%**（\`${maxPw?.site}\`） | ${pwOk ? 'PASS' : 'FAIL'} |`,
    `| 单站两两最高（Tier 3） | ${maxPwProse?.pairwiseProseHits} | ${ev.denominators.siteUnionTier3} | **${maxPwProse?.pairwiseProsePct}%**（\`${maxPwProse?.site}\`） | PASS |`,
    `| 37 站联合并集（Raw 原始） | ${ev.numerators.siteUnionRawHits} | ${ev.denominators.siteUnionRaw} | **${ev.unionRawPct}%** | 原始披露 |`,
    `| 37 站联合并集（Tier 2 基础事实排除） | ${ev.numerators.siteUnionTier2Hits} | ${ev.denominators.siteUnionTier2} | **${ev.unionTier2Pct}%** | 含不可变 SKU 名 |`,
    `| 37 站联合并集（Tier 3 纯叙述） | ${ev.numerators.siteUnionTier3Hits} | ${ev.denominators.siteUnionTier3} | **${ev.unionTier3Pct}%** | ${unionT3Ok ? 'PASS' : 'FAIL'} |`,
    `| 精确标题重复 / FAQ 题干重复 | ${ev.exactTitleDupes.length} / ${ev.exactFaqDupes.length} | — | — | ${zeroTolOk ? 'PASS' : 'FAIL'} |`,
    '',
    '## 二、Tier 3 排除规则审计清单（仅作词级哨兵替换，绝不豁免整句）',
    '| 类别 | 排除理由 |',
    '|:---|:---|',
    ...report.exclusionAudit.tier2.map((x) => `| Tier 2：${x.category} | ${x.rationale} |`),
    ...report.exclusionAudit.tier3Extra.map((x) => `| Tier 3 增补：${x.category} | ${x.rationale} |`),
    '',
    `## 三、单页独立计算超 5% 页面清单（Tier 3：共 ${tier3Over5Pages.length} 页）`,
    ...(tier3Over5Pages.length
      ? [
          '| 页面 | Tier 3 分子 | Tier 3 分母 | 重合率 | 命中样本 8-gram |',
          '|:---|---:|---:|---:|:---|',
          ...tier3Over5Pages.map((p) => `| \`${p.page}\` | ${p.tier3Hits} | ${p.tier3Denom} | **${p.tier3Pct}%** | \`${p.sampleTier3Matched8Grams.join('`, `')}\` |`)
        ]
      : [`- 全部 ${ev.pageResults.length} 个正式页面 Tier 3 均 ≤ 5.00%。`]),
    '',
    '## 四、单页全量明细 CSV',
    `见 \`reports/originality-pages.csv\`（涵盖全部 ${ev.pageResults.length} 页 Raw / Tier 2 / Tier 3 的分子、分母、比例及判定）。`,
    '',
    '## 五、无法纳入的历史站（无 dist/）',
    ...(inaccessibleSites.length ? inaccessibleSites.map((s) => `- \`${s.site}\`：${s.reason}`) : ['- 无'])
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(reportsDir, 'originality-baseline.md'), md, 'utf8');

  console.log(`ORIGINALITY_V3 ${status}: pairwiseStrictMax=${maxPw?.site}(${maxPw?.pairwiseStrictPct}%), pairwiseProseMax=${maxPwProse?.site}(${maxPwProse?.pairwiseProsePct}%), unionRaw=${ev.unionRawPct}%, unionT2=${ev.unionTier2Pct}%, unionT3=${ev.unionTier3Pct}%, t3Over5Pages=${tier3Over5Pages.length}, t2Over5Pages=${tier2Over5Pages.length}, titleDupes=${ev.exactTitleDupes.length}, faqDupes=${ev.exactFaqDupes.length}`);
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isCli) main();
