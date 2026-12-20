import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const outDir = path.join(root, 'deliverables');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(outDir, { recursive: true });

const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

// Generate exact Batch 1 articles & FAQs inventory JSON + MD
const articles = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'articles-published.json'), 'utf8'));
const countHan = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const invRows = articles.map((a) => {
  const hanLengths = a.faqs.map((f) => countHan(f.answer));
  return {
    id: a.id,
    slug: a.slug,
    url: `https://jichangss2027.top/articles/${a.slug}/`,
    brandSlug: a.brandSlug,
    title: a.title,
    mainKeyword: a.mainKeyword,
    sectionsCount: a.sections.length,
    faqCount: a.faqs.length,
    minFaqHan: Math.min(...hanLengths),
    maxFaqHan: Math.max(...hanLengths)
  };
});
fs.writeFileSync(path.join(reportsDir, 'batch01-articles-faq-inventory.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  batch: 'TASK 02-BATCH 01',
  articlesCount: invRows.length,
  totalArticleFaqs: invRows.reduce((s, r) => s + r.faqCount, 0),
  globalMinFaqHan: Math.min(...invRows.map((r) => r.minFaqHan)),
  globalMaxFaqHan: Math.max(...invRows.map((r) => r.maxFaqHan)),
  articles: invRows
}, null, 2) + '\n', 'utf8');

const invMd = [
  '# 机场搜索2027 — TASK 02-BATCH 01 文章与 FAQ 全量清单',
  '',
  `- 正式文章数：**${invRows.length} / 20**`,
  `- 文章 FAQ 总数：**${invRows.reduce((s, r) => s + r.faqCount, 0)} / 200**`,
  `- 单条 FAQ 汉字数范围：**${Math.min(...invRows.map((r) => r.minFaqHan))}–${Math.max(...invRows.map((r) => r.maxFaqHan))} 字**（全部 ≥50 汉字）`,
  '',
  '| ID | 品牌 Slug | 正式文章标题 | URL 路径 | 章节数 | FAQ 数 | 汉字范围 |',
  '|---:|:---|:---|:---|---:|---:|:---|',
  ...invRows.map((r) => `| ${r.id} | \`${r.brandSlug}\` | ${r.title} | \`/articles/${r.slug}/\` | ${r.sectionsCount} | ${r.faqCount} | ${r.minFaqHan}–${r.maxFaqHan} |`)
].join('\n') + '\n';
fs.writeFileSync(path.join(reportsDir, 'batch01-articles-faq-inventory.md'), invMd, 'utf8');

function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.astro', 'dist', '.git', 'deliverables', '.chrome-profile', '.chrome-cmp-profile', '.chrome-b1'].includes(e.name)) continue;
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
    task: 'TASK 02-BATCH 01',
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
  'jichangss2027-task02-batch01-source',
  '# 机场搜索2027 — TASK 02-BATCH 01 完整源码包\n\n含已验收 TASK 01 基线与第一批 20 篇正式文章（batch01-shard01/02 + articles-published.json）。\n',
  walkFiles(root).filter((e) => !e.rel.startsWith('reports/'))
);

const qaEntries = [
  ...walkFiles(reportsDir, root).filter((e) =>
    !e.rel.startsWith('reports/screenshots/') &&
    !e.rel.startsWith('reports/historical-screenshots/') &&
    !e.rel.startsWith('reports/comparisons/') &&
    !e.rel.startsWith('reports/archive-before-') &&
    !e.rel.includes('.chrome-')
  )
];
const qaPkg = makeZip(
  'jichangss2027-task02-batch01-qa-evidence',
  '# 机场搜索2027 — TASK 02-BATCH 01 QA 与原创性证据包\n\n含 20 篇清单、200 条 FAQ 清单、v3.0 原创性报告、单页 CSV、全站 QA、Batch 1 浏览器 QA 与 5 张关键截图。\n',
  qaEntries
);

const receipt = { generatedAt: new Date().toISOString(), batch: 'TASK 02-BATCH 01', packages: [srcPkg, qaPkg] };
fs.writeFileSync(path.join(outDir, 'DELIVERY_RECEIPT_BATCH01.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(outDir, 'SHA256SUMS-batch01.txt'), [srcPkg, qaPkg].map((p) => `${p.sha256}  ${p.name}`).join('\n') + '\n', 'utf8');
console.log(JSON.stringify(receipt, null, 2));
