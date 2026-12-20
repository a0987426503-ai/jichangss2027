import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dataDir = path.join(root, 'src', 'data');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));

const lock = readJson('rankings.lock.json');
const brands = readJson('brands.json');
const plans = readJson('plans.json');
const hqt = readJson('huanqiuti-ssot.json');
const faqs = readJson('faqs.json');
const guides = readJson('guides.json');
const articlesPlan = readJson('articles-plan.json');

const errors = [];
const assert = (cond, msg) => { if (!cond) errors.push(msg); };
const countHan = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;

// 1. Rankings lock
assert(lock.siteDomain === 'https://jichangss2027.top/', 'lock siteDomain mismatch');
assert(lock.entries.length === 20, `lock entries expected 20, got ${lock.entries.length}`);
const byRank = Object.fromEntries(lock.entries.map((e) => [e.rank, e]));
assert(byRank[1]?.slug === 'huanqiuti', 'rank 1 must be huanqiuti');
assert(byRank[2]?.slug === 'dalaoyun', 'rank 2 must be dalaoyun');
assert(byRank[3]?.slug === 'yunjiexian', 'rank 3 must be yunjiexian');
const g46 = [byRank[4]?.slug, byRank[5]?.slug, byRank[6]?.slug].sort();
assert(JSON.stringify(g46) === JSON.stringify(['liulianyun', 'shandianshu', 'shenxingjiasu']), `ranks 4-6 invalid: ${g46}`);
assert(byRank[7]?.slug === 'shanyue', 'rank 7 must be shanyue');
assert(byRank[8]?.slug === 'jilianyun', 'rank 8 must be jilianyun');
assert(byRank[9]?.slug === 'guangsuyun', 'rank 9 must be guangsuyun');

// 2. Brands exact alignment
assert(brands.length === 20, `brands count expected 20, got ${brands.length}`);
const bMap = Object.fromEntries(brands.map((b) => [b.slug, b]));
assert(bMap.huanqiuti?.affiliateUrl === 'https://123pps01.huanqiutiaff.com/#/?code=j5VBUvw0', 'huanqiuti affiliateUrl mismatch');
assert(bMap.huanqiuti?.inviteCode === 'j5VBUvw0', 'huanqiuti inviteCode mismatch');
assert(bMap.huanqiuti?.couponCode === 'HQ66', 'huanqiuti couponCode mismatch');
assert(bMap.guangsuyun?.officialUrl === 'https://gscloud.icu/', 'guangsuyun officialUrl mismatch');
assert(bMap.dalaoyun?.affiliateUrl === 'https://ppsvip01.dalaoyunaff.com/#/?code=Iz1GlCVa', 'dalaoyun affiliateUrl mismatch');
assert(bMap.yunjiexian?.affiliateUrl === 'https://pps12.yunjiexianaff.com/#/?code=6Y9vSMcc', 'yunjiexian affiliateUrl mismatch');
assert(bMap.jilianyun?.affiliateUrl === 'https://vipmjj01.jlyvipaff.com/#/?code=jwCMOvQO', 'jilianyun affiliateUrl mismatch');
assert(bMap.jilianyun?.inviteCode === 'jwCMOvQO', 'jilianyun inviteCode mismatch');
assert(bMap.guangnianti?.affiliateUrl === 'https://gnt001.gntvipaff.cc/#/?code=bB9oEFva', 'guangnianti affiliateUrl mismatch');
assert(bMap.guangnianti?.inviteCode === 'bB9oEFva', 'guangnianti inviteCode mismatch');

for (const e of lock.entries) {
  assert(bMap[e.slug]?.rank === e.rank, `brand ${e.slug} rank mismatch vs lock`);
  assert(bMap[e.slug]?.rankRule === e.rule, `brand ${e.slug} rankRule mismatch vs lock`);
}

// 3. Plans & Huanqiuti SSOT
assert(plans.length === 78, `plans count expected 78, got ${plans.length}`);
assert(hqt.plans.length === 10, `huanqiuti SSOT plans expected 10, got ${hqt.plans.length}`);
const hqtPlans = plans.filter((p) => p.brandSlug === 'huanqiuti');
assert(hqtPlans.length === 10, `plans.json huanqiuti count expected 10, got ${hqtPlans.length}`);
assert(!hqtPlans.some((p) => p.priceCny === 15), 'BANNED: huanqiuti 15 CNY plan detected!');
assert(hqtPlans.some((p) => p.cycle === 'monthly' && p.priceCny === 19 && p.quotaGb === 110), 'missing huanqiuti 19 CNY / 110GB monthly');
assert(hqtPlans.some((p) => p.cycle === 'annual' && p.priceCny === 96 && p.quotaGb === 60), 'missing huanqiuti 96 CNY annual student');

// 4. Articles plan (200 = 20 + 20 + 100 + 60)
assert(articlesPlan.length === 200, `articles-plan expected 200, got ${articlesPlan.length}`);
const bc = {};
const apSlugs = new Set();
const apTitles = new Set();
for (const a of articlesPlan) {
  bc[a.batch] = (bc[a.batch] || 0) + 1;
  assert(!apSlugs.has(a.slug), `dup article plan slug: ${a.slug}`);
  assert(!apTitles.has(a.title), `dup article plan title: ${a.title}`);
  apSlugs.add(a.slug);
  apTitles.add(a.title);
}
assert(bc['TASK 02-01'] === 20 && bc['TASK 02-02'] === 20 && bc['TASK 02-03'] === 100 && bc['TASK 02-04'] === 60, `batch split mismatch: ${JSON.stringify(bc)}`);

// 5. FAQs uniqueness & >=50 Han chars
const seenQ = new Set();
const checkFaq = (list, label) => {
  for (const item of list) {
    const norm = item.question.replace(/[\s？?，,。！!：:]/g, '');
    assert(!seenQ.has(norm), `dup FAQ question (${label}): ${item.question}`);
    seenQ.add(norm);
    const han = countHan(item.answer);
    assert(han >= 50, `FAQ too short (${han} Han chars) at ${item.id}`);
  }
};
checkFaq(faqs.home, 'home');
checkFaq(faqs.faqCenter, 'faqCenter');
for (const b of brands) {
  assert(Array.isArray(faqs.brands[b.slug]) && faqs.brands[b.slug].length === 10, `brand ${b.slug} must have 10 FAQs`);
  checkFaq(faqs.brands[b.slug], b.slug);
}
for (const g of guides) {
  assert(g.faqs.length === 10, `guide ${g.slug} must have 10 FAQs`);
  checkFaq(g.faqs, g.slug);
}

const stats = {
  brands: brands.length,
  plans: plans.length,
  huanqiutiPlans: hqtPlans.length,
  guides: guides.length,
  articlesPlanned: articlesPlan.length,
  batchCounts: bc,
  faqHome: faqs.home.length,
  faqCenter: faqs.faqCenter.length,
  faqBrands: Object.values(faqs.brands).reduce((s, a) => s + a.length, 0),
  faqGuides: guides.reduce((s, g) => s + g.faqs.length, 0),
  faqUniqueTotal: seenQ.size,
  rankingsSummary: lock.entries.slice(0, 9).map((e) => `#${e.rank} ${e.name}`)
};

const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });
fs.writeFileSync(path.join(reportsDir, 'ssot-verify.json'), JSON.stringify({ status: errors.length ? 'FAIL' : 'PASS', stats, errors }, null, 2) + '\n', 'utf8');

if (errors.length) {
  console.error('SSOT VERIFY FAILED:\n' + errors.map((e) => '- ' + e).join('\n'));
  process.exit(1);
}
console.log('SSOT VERIFY PASS:', JSON.stringify(stats));
