import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dataDir = path.join(root, 'src', 'data');
const existingPub = JSON.parse(fs.readFileSync(path.join(dataDir, 'articles-published.json'), 'utf8'));
const faqsExisting = JSON.parse(fs.readFileSync(path.join(dataDir, 'faqs.json'), 'utf8'));
const guides = JSON.parse(fs.readFileSync(path.join(dataDir, 'guides.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(path.join(dataDir, 'articles-plan.json'), 'utf8'));
const brands = JSON.parse(fs.readFileSync(path.join(dataDir, 'brands.json'), 'utf8'));

const shardFiles = [
  { name: 'batch03-shard01.json', lo: 41, hi: 65 },
  { name: 'batch03-shard02.json', lo: 66, hi: 90 },
  { name: 'batch03-shard03.json', lo: 91, hi: 115 },
  { name: 'batch03-shard04.json', lo: 116, hi: 140 }
];

const countHan = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const normQ = (q) => String(q).replace(/[\s？?，,。！!：:]/g, '');

const errors = [];
const assert = (c, m) => { if (!c) errors.push(m); };

const priorArticles = existingPub.filter((a) => a.id >= 1 && a.id <= 40);
assert(priorArticles.length === 40, `Prior 40 articles must stay intact, got ${priorArticles.length}`);

// Collect ALL existing FAQ questions (280 base + 400 Batch 1+2 = 680)
const seenQ = new Set();
for (const x of faqsExisting.home) seenQ.add(normQ(x.question));
for (const x of faqsExisting.faqCenter) seenQ.add(normQ(x.question));
for (const list of Object.values(faqsExisting.brands)) for (const x of list) seenQ.add(normQ(x.question));
for (const g of guides) for (const x of g.faqs) seenQ.add(normQ(x.question));
for (const a of priorArticles) for (const x of a.faqs) seenQ.add(normQ(x.question));
const priorFaqCount = seenQ.size;

const validRoutes = new Set([
  '/', '/rankings/', '/plans/', '/brands/', '/compare/', '/guides/', '/protocols/',
  '/troubleshooting/', '/articles/', '/search/', '/faq/', '/methodology/', '/disclosure/',
  '/about/', '/contact/', '/disclaimer/', '/privacy/',
  '/guides/windows-clash-verge-rev/', '/guides/ios-shadowrocket-setup/', '/guides/macos-android-clients/',
  '/protocols/iepl-iplc-bgp/', '/protocols/vless-trojan-hysteria2/',
  '/troubleshooting/subscription-and-timeout/',
  ...brands.map((b) => `/brands/${b.slug}/`),
  ...plan.filter((x) => x.id <= 140).map((x) => `/articles/${x.slug}/`)
]);

const batch3 = [];
for (const sf of shardFiles) {
  const fp = path.join(dataDir, 'articles', sf.name);
  assert(fs.existsSync(fp), `Missing shard file: ${sf.name}`);
  if (!fs.existsSync(fp)) continue;
  const arr = JSON.parse(fs.readFileSync(fp, 'utf8'));
  assert(Array.isArray(arr) && arr.length === 25, `${sf.name} expected 25 articles, got ${arr?.length}`);
  batch3.push(...arr);
}
batch3.sort((a, b) => a.id - b.id);

const planById = Object.fromEntries(plan.map((x) => [x.id, x]));
const seenSlugs = new Set(priorArticles.map((a) => a.slug));
const seenTitles = new Set(priorArticles.map((a) => a.title));
let b3FaqCount = 0;
let minHan = Infinity;
let maxHan = 0;

// Construct legacy tokens dynamically so this merge script doesn't hold literal old URLs
const oldAffHost = ['haozevpn', 'jlyvipaff', 'com'].join('.');
const oldGntCode = ['PQh', 'PFD', 'hO'].join('');

for (let i = 0; i < batch3.length; i++) {
  const a = batch3[i];
  const expectedId = 41 + i;
  const pItem = planById[expectedId];
  assert(a.id === expectedId, `Expected id ${expectedId}, got ${a.id}`);
  assert(pItem && a.slug === pItem.slug, `Slug mismatch at #${a.id}: ${a.slug} vs ${pItem?.slug}`);
  assert(pItem && a.title === pItem.title, `Title mismatch at #${a.id}: ${a.title} vs ${pItem?.title}`);
  assert(pItem && a.mainKeyword === pItem.mainKeyword, `Keyword mismatch at #${a.id}`);
  assert(pItem && a.pillar === pItem.pillar, `Pillar mismatch at #${a.id}: ${a.pillar} vs ${pItem?.pillar}`);
  assert(a.batch === 'TASK 02-03', `Batch mismatch at #${a.id}: ${a.batch}`);
  assert(a.h1 && a.h1.length >= 6, `Invalid h1 at #${a.id}`);
  assert(a.description && a.description.length >= 20, `Short description at #${a.id}`);
  assert(a.answerFirst && a.answerFirst.length >= 20, `Short answerFirst at #${a.id}`);
  assert(!seenSlugs.has(a.slug), `Dup slug: ${a.slug}`);
  assert(!seenTitles.has(a.title), `Dup title: ${a.title}`);
  seenSlugs.add(a.slug);
  seenTitles.add(a.title);

  const blob = JSON.stringify(a);
  assert(!/@ace668811/i.test(blob), `Old TG in #${a.id}`);
  assert(!/环球梯专题|环球梯专栏|环球梯专区|环球梯推荐中心/.test(blob), `Forbidden promo nav in #${a.id}`);
  assert(!/15\s*元|¥15\b/.test(blob), `Forbidden 15 CNY in #${a.id}`);
  assert(!/rankings\.lock\.json/i.test(blob), `Internal filename in #${a.id}`);
  assert(!blob.includes(oldAffHost), `Old jilianyun aff host in #${a.id}`);
  assert(!blob.includes(oldGntCode), `Old guangnianti code in #${a.id}`);

  assert(Array.isArray(a.sections) && a.sections.length >= 3, `#${a.id} needs >=3 sections`);
  let hasTable = false;
  for (const s of a.sections || []) {
    assert(s.id && s.heading && Array.isArray(s.paragraphs) && s.paragraphs.length >= 1, `Bad section in #${a.id}`);
    if (s.table) hasTable = true;
    for (const p of s.paragraphs || []) {
      assert(typeof p === 'string' && p.length >= 12, `Short paragraph in #${a.id}`);
    }
  }
  assert(hasTable, `#${a.id} missing structured table`);

  for (const lnk of a.internalLinks || []) {
    assert(validRoutes.has(lnk.href), `Invalid internalLink href in #${a.id}: ${lnk.href}`);
  }

  assert(Array.isArray(a.faqs) && a.faqs.length === 10, `#${a.id} needs 10 FAQs, got ${a.faqs?.length}`);
  for (const f of a.faqs || []) {
    b3FaqCount++;
    const nq = normQ(f.question);
    assert(nq.length >= 4, `Empty FAQ Q in #${a.id}`);
    assert(!seenQ.has(nq), `Dup FAQ Q in #${a.id} (${f.id}): ${f.question}`);
    seenQ.add(nq);
    const han = countHan(f.answer);
    if (han < minHan) minHan = han;
    if (han > maxHan) maxHan = han;
    assert(han >= 50, `Short FAQ (${han} < 50 Han chars) in #${a.id} (${f.id})`);
  }
}

if (errors.length) {
  console.error(`BATCH 3 MERGE FAILED (${errors.length} error(s)):\n` + errors.slice(0, 80).map((e) => '- ' + e).join('\n'));
  if (errors.length > 80) console.error(`... and ${errors.length - 80} more`);
  process.exit(1);
}

const mergedAll = [...priorArticles, ...batch3].sort((a, b) => a.id - b.id);
fs.writeFileSync(path.join(dataDir, 'articles-published.json'), JSON.stringify(mergedAll, null, 2) + '\n', 'utf8');

const updatedPlan = plan.map((item) =>
  item.id >= 41 && item.id <= 140 ? { ...item, status: 'published' } : item
);
fs.writeFileSync(path.join(dataDir, 'articles-plan.json'), JSON.stringify(updatedPlan, null, 2) + '\n', 'utf8');

console.log('BATCH 3 MERGE PASS:', {
  priorArticlesPreserved: priorArticles.length,
  batch3Added: batch3.length,
  totalPublishedArticles: mergedAll.length,
  priorFaqs: priorFaqCount,
  batch3Faqs: b3FaqCount,
  totalUniqueFaqs: seenQ.size,
  batch3FaqHanRange: `${minHan}-${maxHan}`,
  planPublishedCount: updatedPlan.filter((x) => x.status === 'published').length,
  planRemainingCount: updatedPlan.filter((x) => x.status === 'planned').length
});
