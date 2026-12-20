import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dataDir = path.join(root, 'src', 'data');
const shard1Path = path.join(dataDir, 'articles', 'batch01-shard01.json');
const shard2Path = path.join(dataDir, 'articles', 'batch01-shard02.json');

const s1 = JSON.parse(fs.readFileSync(shard1Path, 'utf8'));
const s2 = JSON.parse(fs.readFileSync(shard2Path, 'utf8'));
const faqsExisting = JSON.parse(fs.readFileSync(path.join(dataDir, 'faqs.json'), 'utf8'));
const guides = JSON.parse(fs.readFileSync(path.join(dataDir, 'guides.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(path.join(dataDir, 'articles-plan.json'), 'utf8'));

const countHan = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const normQ = (q) => String(q).replace(/[\s？?，,。！!：:]/g, '');

const errors = [];
const assert = (c, m) => { if (!c) errors.push(m); };

assert(s1.length === 10, `Shard 1 expected 10 articles, got ${s1.length}`);
assert(s2.length === 10, `Shard 2 expected 10 articles, got ${s2.length}`);

const merged = [...s1, ...s2].sort((a, b) => a.id - b.id);
assert(merged.length === 20, `Merged expected 20 articles, got ${merged.length}`);

// Collect all existing FAQ questions (280 from TASK 01)
const seenQ = new Set();
for (const x of faqsExisting.home) seenQ.add(normQ(x.question));
for (const x of faqsExisting.faqCenter) seenQ.add(normQ(x.question));
for (const list of Object.values(faqsExisting.brands)) for (const x of list) seenQ.add(normQ(x.question));
for (const g of guides) for (const x of g.faqs) seenQ.add(normQ(x.question));
const existingFaqCount = seenQ.size;

const seenIds = new Set();
const seenSlugs = new Set();
const seenTitles = new Set();
let articleFaqCount = 0;

for (let i = 0; i < merged.length; i++) {
  const a = merged[i];
  const expectedId = i + 1;
  assert(a.id === expectedId, `Non-continuous id: expected ${expectedId}, got ${a.id}`);
  assert(!seenIds.has(a.id), `Dup id: ${a.id}`);
  assert(!seenSlugs.has(a.slug), `Dup slug: ${a.slug}`);
  assert(!seenTitles.has(a.title), `Dup title: ${a.title}`);
  seenIds.add(a.id); seenSlugs.add(a.slug); seenTitles.add(a.title);

  const blob = JSON.stringify(a);
  assert(!/@ace668811/i.test(blob), `Forbidden old TG in article #${a.id}`);
  assert(!/环球梯专题|环球梯专栏|环球梯专区|环球梯推荐中心/.test(blob), `Forbidden promo nav phrase in article #${a.id}`);
  assert(!/15\s*元|¥15\b/.test(blob), `Forbidden 15 CNY hit in article #${a.id}`);
  assert(!/rankings\.lock\.json/i.test(blob), `Internal filename leak in article #${a.id}`);
  assert(Array.isArray(a.sections) && a.sections.length >= 3, `Article #${a.id} needs >=3 sections`);
  assert(Array.isArray(a.faqs) && a.faqs.length === 10, `Article #${a.id} needs 10 FAQs, got ${a.faqs?.length}`);

  for (const f of a.faqs || []) {
    articleFaqCount++;
    const nq = normQ(f.question);
    assert(!seenQ.has(nq), `Dup FAQ question in article #${a.id}: ${f.question}`);
    seenQ.add(nq);
    const han = countHan(f.answer);
    assert(han >= 50, `Short FAQ (${han} < 50 Han chars) in ${f.id}`);
  }
}

if (errors.length) {
  console.error('MERGE FAILED:\n' + errors.map((e) => '- ' + e).join('\n'));
  process.exit(1);
}

// Write merged published file
fs.writeFileSync(path.join(dataDir, 'articles-published.json'), JSON.stringify(merged, null, 2) + '\n', 'utf8');

// Update plan status for IDs 1..20 ONLY (syncing exact title while locking id/slug/batch/pillar/kw!)
const mergedById = Object.fromEntries(merged.map((a) => [a.id, a]));
const updatedPlan = plan.map((item) => {
  if (mergedById[item.id]) {
    return {
      ...item,
      title: mergedById[item.id].title,
      status: 'published'
    };
  }
  return item;
});
fs.writeFileSync(path.join(dataDir, 'articles-plan.json'), JSON.stringify(updatedPlan, null, 2) + '\n', 'utf8');

console.log('MERGE PASS:', {
  shard1: s1.length,
  shard2: s2.length,
  mergedArticles: merged.length,
  existingFaqs: existingFaqCount,
  articleFaqs: articleFaqCount,
  totalUniqueFaqs: seenQ.size,
  planPublishedCount: updatedPlan.filter((x) => x.status === 'published').length,
  planRemainingCount: updatedPlan.filter((x) => x.status === 'planned').length
});
