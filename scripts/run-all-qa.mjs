import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });
const DOMAIN = 'https://jichangss2027.top';

function walkHtml(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkHtml(full, out);
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function htmlPathToUrlPath(filePath) {
  const rel = path.relative(distDir, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
}

function stripTags(s) {
  return s.replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ').trim();
}

const checks = [];
const record = (name, ok, detail) => {
  checks.push({ name, ok, detail });
  console.log(`${ok ? '[PASS]' : '[FAIL]'} ${name}: ${detail}`);
};

const htmlFiles = walkHtml(distDir);
const pages = [];
const titlesMap = new Map();
const allInternalLinks = new Set();
const brokenLinks = [];
const rssSitemapVisibleHits = [];
const forbiddenTgHits = [];
const hqtPromoNavHits = [];
const banned15Hits = [];
const sensitiveHits = [];
const faqParityFailures = [];
let totalFaqSchemaPairs = 0;
let totalFaqDomPairs = 0;
let faqPages = 0;
let validTgFooterCount = 0;

for (const file of htmlFiles) {
  const urlPath = htmlPathToUrlPath(file);
  const fullUrl = DOMAIN + urlPath;
  const html = fs.readFileSync(file, 'utf8');

  const titleM = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleM ? stripTags(titleM[1]) : '';
  const descM = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const desc = descM ? descM[1].trim() : '';
  const canonM = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const canonical = canonM ? canonM[1].trim() : '';
  const robotsM = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i);
  const robots = robotsM ? robotsM[1].trim() : '';
  const isNoindex = /noindex/i.test(robots);
  const is404 = urlPath === '/404.html';
  const indexable = !isNoindex && !is404;

  // H1 check
  const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const h1Text = h1Matches.length ? stripTags(h1Matches[0][1]) : '';

  if (indexable) {
    if (!titlesMap.has(title)) titlesMap.set(title, []);
    titlesMap.get(title).push(urlPath);
  }

  // Visible content checks (strip <head> and <script>/<style>)
  const bodyM = html.match(/<body[\s\S]*?<\/body>/i);
  const bodyHtml = bodyM ? bodyM[0] : html;
  const bodyText = stripTags(bodyHtml);

  // RSS / Sitemap visible entry ban
  const rssLinks = [...bodyHtml.matchAll(/href="[^"]*(rss\.xml|sitemap[^"]*)"/gi)];
  const rssWords = bodyText.match(/(?:RSS\s*订阅|RSS\s*Feed|\bSitemap\b|网站地图|站点地图)/gi) || [];
  if (rssLinks.length || rssWords.length) {
    rssSitemapVisibleHits.push({ urlPath, links: rssLinks.length, words: rssWords });
  }

  // Telegram check
  if (/@ace668811/i.test(html)) forbiddenTgHits.push(urlPath);
  if (/href="https:\/\/t\.me\/swbl1100"/i.test(bodyHtml) && /@swbl1100/.test(bodyText)) {
    validTgFooterCount++;
  }

  // Banned brand promo nav check
  if (/环球梯专题|环球梯专栏|环球梯专区|环球梯推荐中心|环球梯精选/.test(bodyText)) {
    hqtPromoNavHits.push(urlPath);
  }

  // Banned 15 CNY active plan check
  if (/环球梯[^。]{0,40}15\s*元|15\s*元\s*\/\s*月|¥15\b/.test(bodyText)) {
    banned15Hits.push(urlPath);
  }

  // Sensitive leakage check
  const sensPatterns = [
    /D:\\公司赞助/i,
    /C:\\Users\\Administrator/i,
    /http:\/\/localhost/i,
    /http:\/\/127\.0\.0\.1(?!:(?:7890|10808|10809|17890)\b)/i,
    /\.env\.local/i,
    /API_KEY\s*[:=]/i,
    /BEGIN PRIVATE KEY/i
  ];
  for (const pat of sensPatterns) {
    if (pat.test(html)) sensitiveHits.push({ urlPath, pat: String(pat) });
  }

  // Internal link harvest
  for (const m of bodyHtml.matchAll(/href="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) {
    const target = m[1];
    if (target.startsWith('/_ss_assets/') || target.startsWith('/pagefind/') || target.match(/\.(svg|png|jpg|css|js|xml|txt)$/i)) continue;
    allInternalLinks.add(target);
    const normTarget = target === '/' ? 'index.html' : target.replace(/^\//, '').replace(/\/$/, '') + '/index.html';
    if (!fs.existsSync(path.join(distDir, normTarget)) && !fs.existsSync(path.join(distDir, target.replace(/^\//, '')))) {
      brokenLinks.push({ from: urlPath, to: target });
    }
  }

  // JSON-LD parsing & FAQ DOM parity
  const jsonLdBlocks = [...html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const faqSchemaItems = [];
  for (const blk of jsonLdBlocks) {
    try {
      const obj = JSON.parse(blk[1]);
      if (obj['@type'] === 'FAQPage' && Array.isArray(obj.mainEntity)) {
        for (const q of obj.mainEntity) {
          faqSchemaItems.push({
            q: String(q.name || '').trim(),
            a: String(q.acceptedAnswer?.text || '').trim()
          });
        }
      }
    } catch (e) {
      faqParityFailures.push({ urlPath, reason: 'Invalid JSON-LD: ' + e.message });
    }
  }

  const domFaqMatches = [...bodyHtml.matchAll(/<summary[^>]*class="ss27-faq-question"[^>]*>([\s\S]*?)<\/summary>\s*<div[^>]*class="ss27-faq-answer"[^>]*>([\s\S]*?)<\/div>/gi)];
  const domFaqItems = domFaqMatches.map((m) => ({
    q: stripTags(m[1]),
    a: stripTags(m[2])
  }));

  if (domFaqItems.length > 0 || faqSchemaItems.length > 0) {
    faqPages++;
    totalFaqDomPairs += domFaqItems.length;
    totalFaqSchemaPairs += faqSchemaItems.length;
    if (domFaqItems.length !== faqSchemaItems.length) {
      faqParityFailures.push({ urlPath, reason: `DOM(${domFaqItems.length}) != Schema(${faqSchemaItems.length})` });
    } else {
      for (let i = 0; i < domFaqItems.length; i++) {
        if (domFaqItems[i].q !== faqSchemaItems[i].q || domFaqItems[i].a !== faqSchemaItems[i].a) {
          faqParityFailures.push({ urlPath, reason: `Mismatch at FAQ #${i + 1}` });
          break;
        }
      }
    }
  }

  pages.push({
    urlPath,
    fullUrl,
    canonical,
    robots,
    indexable,
    title,
    desc,
    h1Count: h1Matches.length,
    h1Text,
    faqDomCount: domFaqItems.length,
    faqSchemaCount: faqSchemaItems.length
  });
}

// Duplicate titles
const dupTitles = [...titlesMap.entries()].filter(([, urls]) => urls.length > 1);

// Sitemap Index & child bidirectional check
const smIndexPath = path.join(distDir, 'sitemap-index.xml');
const smIndexXml = fs.existsSync(smIndexPath) ? fs.readFileSync(smIndexPath, 'utf8') : '';
const childLocs = [...smIndexXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
const smUrls = [];
for (const cLoc of childLocs) {
  const rel = cLoc.replace(DOMAIN, '').replace(/^\//, '');
  const full = path.join(distDir, rel);
  if (fs.existsSync(full)) {
    const xml = fs.readFileSync(full, 'utf8');
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      smUrls.push(m[1].trim());
    }
  }
}
const smUnique = new Set(smUrls);
const smDupes = smUrls.length - smUnique.size;
const invalidDomain = smUrls.filter((u) => !u.startsWith(DOMAIN + '/'));
const indexableUrls = new Set(pages.filter((p) => p.indexable).map((p) => p.fullUrl));
const missingInSm = [...indexableUrls].filter((u) => !smUnique.has(u));
const extraInSm = [...smUnique].filter((u) => !indexableUrls.has(u));

// Orphan pages (excluding '/' and '/404.html' and '/search/')
const orphans = pages
  .filter((p) => p.indexable && p.urlPath !== '/' && !allInternalLinks.has(p.urlPath))
  .map((p) => p.urlPath);

// Machine files presence
const machineFiles = ['robots.txt', 'sitemap-index.xml', 'sitemap-0.xml', 'rss.xml', 'llms.txt', 'llms-full.txt', '_headers', '_redirects', 'favicon.svg', 'logo.svg', 'og-default.svg'];
const missingMachine = machineFiles.filter((f) => !fs.existsSync(path.join(distDir, f)));
const hasPagefind = fs.existsSync(path.join(distDir, 'pagefind', 'pagefind.js'));

record('HTML Pages Scanned', htmlFiles.length > 0, `${htmlFiles.length} total, ${indexableUrls.size} indexable`);
record('Sitemap Bidirectional Parity', missingInSm.length === 0 && extraInSm.length === 0 && smDupes === 0 && invalidDomain.length === 0,
  `indexable=${indexableUrls.size}, sitemap=${smUnique.size}, missing=${missingInSm.length}, extra=${extraInSm.length}, dupes=${smDupes}, invalidDomain=${invalidDomain.length}`);
record('Unique Titles', dupTitles.length === 0, `${dupTitles.length} duplicates`);
record('Exact 1 H1 Per Page', pages.every((p) => p.h1Count === 1 && p.h1Text.length > 0),
  `${pages.filter((p) => p.h1Count !== 1 || !p.h1Text).length} invalid`);
record('Canonical Exact Match', pages.filter((p) => p.indexable).every((p) => p.canonical === p.fullUrl),
  `${pages.filter((p) => p.indexable && p.canonical !== p.fullUrl).length} mismatches`);
record('FAQ DOM <-> JSON-LD 1:1', faqParityFailures.length === 0 && totalFaqDomPairs === totalFaqSchemaPairs,
  `pages=${faqPages}, domPairs=${totalFaqDomPairs}, schemaPairs=${totalFaqSchemaPairs}, failures=${faqParityFailures.length}`);
record('Internal Links Valid', brokenLinks.length === 0, `${brokenLinks.length} broken`);
record('Zero Orphan Pages', orphans.length === 0, `${orphans.length} orphans ${orphans.join(',')}`);
record('Zero Visible RSS/Sitemap', rssSitemapVisibleHits.length === 0, `${rssSitemapVisibleHits.length} hits`);
record('Telegram @swbl1100 Present & Old Banned', validTgFooterCount === htmlFiles.length && forbiddenTgHits.length === 0,
  `validPages=${validTgFooterCount}/${htmlFiles.length}, oldHits=${forbiddenTgHits.length}`);
record('Zero Brand Promo Nav (环球梯专题等)', hqtPromoNavHits.length === 0, `${hqtPromoNavHits.length} hits`);
record('Zero Cancelled 15 CNY Active Plan', banned15Hits.length === 0, `${banned15Hits.length} hits`);
record('Zero Sensitive Data Leakage', sensitiveHits.length === 0, `${sensitiveHits.length} hits`);
record('Machine Endpoints & Pagefind', missingMachine.length === 0 && hasPagefind,
  `missing=[${missingMachine.join(',')}], pagefind=${hasPagefind}`);

const allPass = checks.every((c) => c.ok);
fs.writeFileSync(path.join(reportsDir, 'qa-verify.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  status: allPass ? 'PASS' : 'FAIL',
  checks,
  sitemap: {
    indexableCount: indexableUrls.size,
    sitemapCount: smUnique.size,
    childSitemaps: childLocs,
    missingInSm,
    extraInSm,
    dupes: smDupes,
    invalidDomain
  },
  faq: {
    faqPages,
    totalFaqDomPairs,
    totalFaqSchemaPairs,
    failures: faqParityFailures
  },
  brokenLinks,
  orphans,
  rssSitemapVisibleHits,
  forbiddenTgHits,
  hqtPromoNavHits,
  banned15Hits,
  sensitiveHits,
  dupTitles
}, null, 2) + '\n', 'utf8');

// sitemap-audit.md
const smMd = [
  '# Sitemap 双向核验报告 — 机场搜索2027',
  '',
  `- 正式域名：${DOMAIN}/`,
  `- 检查时间：${new Date().toISOString()}`,
  `- 构建产物目录：\`dist/\``,
  `- Sitemap Index：\`${DOMAIN}/sitemap-index.xml\``,
  `- 子 Sitemap：${childLocs.map((c) => `\`${c}\``).join(', ')}`,
  `- 正式可索引 URL 数：${indexableUrls.size}`,
  `- Sitemap 去重 URL 数：${smUnique.size}`,
  `- missing：${missingInSm.length}`,
  `- extra：${extraInSm.length}`,
  `- duplicates：${smDupes}`,
  `- invalidDomain：${invalidDomain.length}`,
  `- 本地双向集合一致：${missingInSm.length === 0 && extraInSm.length === 0 && smDupes === 0 ? 'PASS (100%)' : 'FAIL'}`,
  '- 公网线上实检：未执行（本阶段严禁部署/公网操作）',
  '- Bing Webmaster Tools 提交/读取/发现/抓取/收录：未执行（用户本人负责）',
  '',
  '## 排除页面',
  ...pages.filter((p) => !p.indexable).map((p) => `- \`${p.urlPath}\`（robots: \`${p.robots}\`）`),
  '',
  '## 正式可索引 URL 明细',
  '| 路径 | Canonical | Sitemap | H1 数量 |',
  '|:---|:---|:---|---:|',
  ...pages.filter((p) => p.indexable).map((p) => `| \`${p.urlPath}\` | \`${p.canonical}\` | ${smUnique.has(p.fullUrl) ? 'HIT' : 'MISS'} | ${p.h1Count} |`)
].join('\n') + '\n';
fs.writeFileSync(path.join(reportsDir, 'sitemap-audit.md'), smMd, 'utf8');

// faq-audit.md
const faqMd = [
  '# FAQ 审计报告 — 机场搜索2027',
  '',
  `- 含 FAQ 页面数：${faqPages}`,
  `- DOM 渲染 FAQ 对总数：${totalFaqDomPairs}`,
  `- JSON-LD FAQPage 声明对总数：${totalFaqSchemaPairs}`,
  `- DOM 与 JSON-LD 一致性失败数：${faqParityFailures.length}`,
  '',
  '| 页面路径 | DOM FAQ 条数 | Schema FAQ 条数 | 状态 |',
  '|:---|---:|---:|:---|',
  ...pages.filter((p) => p.faqDomCount > 0 || p.faqSchemaCount > 0).map((p) =>
    `| \`${p.urlPath}\` | ${p.faqDomCount} | ${p.faqSchemaCount} | ${p.faqDomCount === p.faqSchemaCount ? 'PASS' : 'FAIL'} |`
  )
].join('\n') + '\n';
fs.writeFileSync(path.join(reportsDir, 'faq-audit.md'), faqMd, 'utf8');

// url-h1-mapping.csv
const csvEsc = (s) => `"${String(s || '').replace(/"/g, '""')}"`;
const csvLines = [
  'urlPath,fullUrl,canonical,robots,indexable,inSitemap,title,h1Count,h1Text,description,faqDomCount',
  ...pages.map((p) => [
    csvEsc(p.urlPath), csvEsc(p.fullUrl), csvEsc(p.canonical), csvEsc(p.robots),
    p.indexable, smUnique.has(p.fullUrl), csvEsc(p.title), p.h1Count,
    csvEsc(p.h1Text), csvEsc(p.desc), p.faqDomCount
  ].join(','))
].join('\n') + '\n';
fs.writeFileSync(path.join(reportsDir, 'url-h1-mapping.csv'), csvLines, 'utf8');

if (!allPass) {
  process.exit(1);
}
console.log('ALL QA CHECKS PASSED!');
