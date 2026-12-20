import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { evaluateOriginality, buildFactPatterns, extractShingles, normalizeText, SENTINEL } from './check-originality.mjs';

const patterns = buildFactPatterns(process.cwd());
const tests = [];
const runTest = (name, fn) => {
  fn();
  tests.push({ name, status: 'PASS' });
  console.log(`[PASS] ${name}`);
};

// Test 1: Zero cross-page contamination (phrase in Page A must NEVER leak into Page B)
runTest('Zero cross-page hit contamination', () => {
  const sharedHistPhrase = '这是一段明确存在于历史站的重复测试文本用来核验算法隔离效果';
  const res = evaluateOriginality({
    currentPages: [
      { page: 'page-a.html', text: sharedHistPhrase + '以及只属于甲页面的独特说明尾巴内容', title: 'A', faqs: [] },
      { page: 'page-b.html', text: '乙页面完全重写采用全新结构且不包含任何历史重复样本的独立表达', title: 'B', faqs: [] }
    ],
    historicalSites: [
      { site: 'hist-1', docs: [{ text: sharedHistPhrase, title: 'H1', faqs: [] }] }
    ],
    patterns,
    n: 8
  });

  const pa = res.pageResults.find((p) => p.page === 'page-a.html');
  const pb = res.pageResults.find((p) => p.page === 'page-b.html');
  assert.ok(pa.rawHits > 0, 'Page A should match historical phrase');
  assert.equal(pb.rawHits, 0, 'Page B MUST have 0 hits (no leakage from Page A)');
  assert.equal(pb.tier2Hits, 0, 'Page B Tier 2 MUST be 0');
  assert.equal(pb.tier3Hits, 0, 'Page B Tier 3 MUST be 0');
  assert.equal(pa.rawPct, Number(((pa.rawHits / pa.rawDenom) * 100).toFixed(2)), 'Exact formula check');
});

// Test 2: Sentinel isolation (excluding Windows/Android MUST NOT exempt the rest of the sentence!)
runTest('Token exclusion does not exempt surrounding sentence', () => {
  const sentence = '在 Windows 系统上运行这段完全重复的叙述句子用来验证单词哨兵机制';
  const norm = normalizeText(sentence, patterns.tier3Patterns);
  assert.ok(norm.includes(SENTINEL), 'Windows token should be replaced with sentinel');
  const shingles = extractShingles(norm, 8, true);
  assert.ok(shingles.size > 10, 'Surrounding sentence MUST still produce valid 8-grams for testing');
  for (const g of shingles) {
    assert.ok(!g.includes(SENTINEL), 'No shingle may bridge across sentinel boundary');
  }
});

// Test 3: Pairwise independence across multiple historical sites
runTest('Site union and per-page rates remain mathematically consistent', () => {
  const res = evaluateOriginality({
    currentPages: [
      { page: 'p1.html', text: '甲站命中的独特长句测试样例abcdefgh', title: 'T1', faqs: [] },
      { page: 'p2.html', text: '乙站命中的独特长句测试样例ijklmnop', title: 'T2', faqs: [] }
    ],
    historicalSites: [
      { site: 's1', docs: [{ text: '甲站命中的独特长句测试样例abcdefgh', title: 'S1', faqs: [] }] },
      { site: 's2', docs: [{ text: '乙站命中的独特长句测试样例ijklmnop', title: 'S2', faqs: [] }] }
    ],
    patterns,
    n: 8
  });

  const p1 = res.pageResults.find((p) => p.page === 'p1.html');
  const p2 = res.pageResults.find((p) => p.page === 'p2.html');
  assert.equal(p1.rawHits, p1.rawDenom, 'p1 matches 100% of itself against s1');
  assert.equal(p2.rawHits, p2.rawDenom, 'p2 matches 100% of itself against s2');
  assert.equal(res.pairwiseSites.find((s) => s.site === 's1').pairwiseRawPct < 100, true, 'Pairwise s1 should be ~50% of combined current site');
  assert.equal(res.unionRawPct, 100, 'Independent site union matches 100% across s1 U s2');
});

const outPath = path.join(process.cwd(), 'reports', 'originality-algo-test.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify({
  generatedAt: new Date().toISOString(),
  algorithmVersion: '3.0.0',
  totalTests: tests.length,
  passedTests: tests.length,
  status: 'PASS',
  tests
}, null, 2) + '\n', 'utf8');
console.log(`ALL ${tests.length} ORIGINALITY ALGORITHM UNIT TESTS PASSED!`);
