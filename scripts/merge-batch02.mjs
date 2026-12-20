import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dataDir = path.join(root, 'src', 'data');
const existingPub = JSON.parse(fs.readFileSync(path.join(dataDir, 'articles-published.json'), 'utf8'));
const s1 = JSON.parse(fs.readFileSync(path.join(dataDir, 'articles', 'batch02-shard01.json'), 'utf8'));
const s2 = JSON.parse(fs.readFileSync(path.join(dataDir, 'articles', 'batch02-shard02.json'), 'utf8'));
const faqsExisting = JSON.parse(fs.readFileSync(path.join(dataDir, 'faqs.json'), 'utf8'));
const guides = JSON.parse(fs.readFileSync(path.join(dataDir, 'guides.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(path.join(dataDir, 'articles-plan.json'), 'utf8'));

const countHan = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const normQ = (q) => String(q).replace(/[\s？?，,。！!：:]/g, '');

const errors = [];
const assert = (c, m) => { if (!c) errors.push(m); };

const batch1 = existingPub.filter((a) => a.id >= 1 && a.id <= 20);
assert(batch1.length === 20, `Batch 1 must stay intact (20), got ${batch1.length}`);
assert(s1.length === 10, `Shard 1 expected 10, got ${s1.length}`);
assert(s2.length === 10, `Shard 2 expected 10, got ${s2.length}`);

// Collect ALL existing FAQ questions (280 base + 200 Batch 1 = 480)
const seenQ = new Set();
for (const x of faqsExisting.home) seenQ.add(normQ(x.question));
for (const x of faqsExisting.faqCenter) seenQ.add(normQ(x.question));
for (const list of Object.values(faqsExisting.brands)) for (const x of list) seenQ.add(normQ(x.question));
for (const g of guides) for (const x of g.faqs) seenQ.add(normQ(x.question));
for (const a of batch1) for (const x of a.faqs) seenQ.add(normQ(x.question));
const priorFaqCount = seenQ.size;

const planById = Object.fromEntries(plan.map((x) => [x.id, x]));
const batch2 = [...s1, ...s2].sort((a, b) => a.id - b.id);
const seenSlugs = new Set(batch1.map((a) => a.slug));
const seenTitles = new Set(batch1.map((a) => a.title));
let b2FaqCount = 0;

for (let i = 0; i < batch2.length; i++) {
  const a = batch2[i];
  const expectedId = 21 + i;
  const pItem = planById[expectedId];
  assert(a.id === expectedId, `Expected id ${expectedId}, got ${a.id}`);
  assert(pItem && a.slug === pItem.slug, `Slug mismatch at #${a.id}: ${a.slug} vs ${pItem?.slug}`);
  assert(pItem && a.title === pItem.title, `Title mismatch at #${a.id}: ${a.title} vs ${pItem?.title}`);
  assert(pItem && a.mainKeyword === pItem.mainKeyword, `Keyword mismatch at #${a.id}`);
  assert(pItem && a.pillar === pItem.pillar, `Pillar mismatch at #${a.id}`);
  assert(a.batch === 'TASK 02-02', `Batch mismatch at #${a.id}`);
  assert(!seenSlugs.has(a.slug), `Dup slug: ${a.slug}`);
  assert(!seenTitles.has(a.title), `Dup title: ${a.title}`);
  seenSlugs.add(a.slug); seenTitles.add(a.title);

  const blob = JSON.stringify(a);
  assert(!/@ace668811/i.test(blob), `Old TG in #${a.id}`);
  assert(!/环球梯专题|环球梯专栏|环球梯专区|环球梯推荐中心/.test(blob), `Forbidden promo nav in #${a.id}`);
  assert(!/15\s*元|¥15\b/.test(blob), `Forbidden 15 CNY in #${a.id}`);
  assert(!/rankings\.lock\.json/i.test(blob), `Internal filename in #${a.id}`);
  assert(Array.isArray(a.sections) && a.sections.length >= 3, `#${a.id} needs >=3 sections`);
  assert(Array.isArray(a.faqs) && a.faqs.length === 10, `#${a.id} needs 10 FAQs`);

  for (const f of a.faqs || []) {
    b2FaqCount++;
    const nq = normQ(f.question);
    assert(!seenQ.has(nq), `Dup FAQ Q in #${a.id}: ${f.question}`);
    seenQ.add(nq);
    const han = countHan(f.answer);
    assert(han >= 50, `Short FAQ (${han} < 50 Han chars) in ${f.id}`);
  }
}

if (errors.length) {
  console.error('BATCH 2 MERGE FAILED:\n' + errors.map((e) => '- ' + e).join('\n'));
  process.exit(1);
}

const mergedAll = [...batch1, ...batch2].sort((a, b) => a.id - b.id);
fs.writeFileSync(path.join(dataDir, 'articles-published.json'), JSON.stringify(mergedAll, null, 2) + '\n', 'utf8');

const updatedPlan = plan.map((item) =>
  item.id >= 21 && item.id <= 40 ? { ...item, status: 'published' } : item
);
fs.writeFileSync(path.join(dataDir, 'articles-plan.json'), JSON.stringify(updatedPlan, null, 2) + '\n', 'utf8');

console.log('BATCH 2 MERGE PASS:', {
  batch1Preserved: batch1.length,
  batch2Added: batch2.length,
  totalPublishedArticles: mergedAll.length,
  priorFaqs: priorFaqCount,
  batch2Faqs: b2FaqCount,
  totalUniqueFaqs: seenQ.size,
  planPublishedCount: updatedPlan.filter((x) => x.status === 'published').length,
  planRemainingCount: updatedPlan.filter((x) => x.status === 'planned').length
});
