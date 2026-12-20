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
  { name: 'batch04-shard01.json', lo: 141, hi: 150 },
  { name: 'batch04-shard02.json', lo: 151, hi: 160 },
  { name: 'batch04-shard03.json', lo: 161, hi: 170 },
  { name: 'batch04-shard04.json', lo: 171, hi: 180 },
  { name: 'batch04-shard05.json', lo: 181, hi: 190 },
  { name: 'batch04-shard06.json', lo: 191, hi: 200 }
];

const countHan = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const normQ = (q) => String(q).replace(/[\s？?，,。！!：:]/g, '');

const errors = [];
const assert = (c, m) => { if (!c) errors.push(m); };

// Protect ALL 140 prior published articles (IDs 1-140) byte-for-byte
const priorArticles = existingPub.filter((a) => a.id >= 1 && a.id <= 140);
assert(priorArticles.length === 140, `Prior 140 articles must stay intact, got ${priorArticles.length}`);

// Collect ALL existing FAQ questions (280 base + 1400 Batch 1-3 = 1680)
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
  ...plan.map((x) => `/articles/${x.slug}/`)
]);

const batch4 = [];
for (const sf of shardFiles) {
  const fp = path.join(dataDir, 'articles', sf.name);
  assert(fs.existsSync(fp), `Missing shard file: ${sf.name}`);
  if (!fs.existsSync(fp)) continue;
  const arr = JSON.parse(fs.readFileSync(fp, 'utf8'));
  assert(Array.isArray(arr) && arr.length === 10, `${sf.name} expected 10 articles, got ${arr?.length}`);
  batch4.push(...arr);
}
batch4.sort((a, b) => a.id - b.id);

const planById = Object.fromEntries(plan.map((x) => [x.id, x]));
const seenSlugs = new Set(priorArticles.map((a) => a.slug));
const seenTitles = new Set(priorArticles.map((a) => a.title));
let b4FaqCount = 0;
let minHan = Infinity;
let maxHan = 0;

const oldAffHost = ['haozevpn', 'jlyvipaff', 'com'].join('.');
const oldGntCode = ['PQh', 'PFD', 'hO'].join('');

for (let i = 0; i < batch4.length; i++) {
  const a = batch4[i];
  const expectedId = 141 + i;
  const pItem = planById[expectedId];
  assert(a.id === expectedId, `Expected id ${expectedId}, got ${a.id}`);
  assert(pItem && a.slug === pItem.slug, `Slug mismatch at #${a.id}: ${a.slug} vs ${pItem?.slug}`);
  assert(pItem && a.title === pItem.title, `Title mismatch at #${a.id}: ${a.title} vs ${pItem?.title}`);
  assert(pItem && a.mainKeyword === pItem.mainKeyword, `Keyword mismatch at #${a.id}`);
  assert(pItem && a.pillar === pItem.pillar, `Pillar mismatch at #${a.id}: ${a.pillar} vs ${pItem?.pillar}`);
  assert(a.batch === 'TASK 02-04', `Batch mismatch at #${a.id}: ${a.batch}`);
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
    assert(typeof s.id === 'string' && s.id && s.heading && Array.isArray(s.paragraphs) && s.paragraphs.length >= 1, `Bad section in #${a.id}`);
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
    b4FaqCount++;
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
  console.error(`BATCH 4 MERGE FAILED (${errors.length} error(s)):\n` + errors.slice(0, 80).map((e) => '- ' + e).join('\n'));
  process.exit(1);
}

const mergedAll = [...priorArticles, ...batch4].sort((a, b) => a.id - b.id);
fs.writeFileSync(path.join(dataDir, 'articles-published.json'), JSON.stringify(mergedAll, null, 2) + '\n', 'utf8');

const updatedPlan = plan.map((item) =>
  item.id >= 141 && item.id <= 200 ? { ...item, status: 'published' } : item
);
fs.writeFileSync(path.join(dataDir, 'articles-plan.json'), JSON.stringify(updatedPlan, null, 2) + '\n', 'utf8');

console.log('BATCH 4 MERGE PASS:', {
  priorArticlesPreserved: priorArticles.length,
  batch4Added: batch4.length,
  totalPublishedArticles: mergedAll.length,
  priorFaqs: priorFaqCount,
  batch4Faqs: b4FaqCount,
  totalUniqueFaqs: seenQ.size,
  batch4FaqHanRange: `${minHan}-${maxHan}`,
  planPublishedCount: updatedPlan.filter((x) => x.status === 'published').length,
  planRemainingCount: updatedPlan.filter((x) => x.status === 'planned').length
});
