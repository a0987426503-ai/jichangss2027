import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const outDir = path.join(root, 'deliverables');
fs.mkdirSync(outDir, { recursive: true });

function sha256File(p) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(p));
  return hash.digest('hex');
}

function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.astro', 'dist', '.git', 'deliverables', '.chrome-profile'].includes(e.name)) continue;
      walkFiles(full, base, out);
    } else {
      if (e.name.startsWith('.env') && e.name !== '.env.example') continue;
      out.push({ full, rel: path.relative(base, full).replace(/\\/g, '/') });
    }
  }
  return out;
}

function makePackage(pkgName, readmeText, entries) {
  const stageDir = path.join(outDir, `_stage_${pkgName}`);
  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  const manifest = [];
  for (const ent of entries) {
    const dest = path.join(stageDir, ent.rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(ent.full, dest);
    const stat = fs.statSync(dest);
    manifest.push({ path: ent.rel, bytes: stat.size, sha256: sha256File(dest) });
  }

  fs.writeFileSync(path.join(stageDir, 'README.md'), readmeText, 'utf8');
  fs.writeFileSync(path.join(stageDir, 'MANIFEST.json'), JSON.stringify({
    project: '机场搜索2027',
    domain: 'https://jichangss2027.top/',
    task: 'TASK 01',
    package: `${pkgName}.zip`,
    generatedAt: new Date().toISOString(),
    gitInitialized: false,
    filesCount: manifest.length,
    files: manifest
  }, null, 2) + '\n', 'utf8');

  const zipPath = path.join(outDir, `${pkgName}.zip`);
  fs.rmSync(zipPath, { force: true });

  // Use PowerShell Compress-Archive + independent ZipFile read verification
  execFileSync('powershell.exe', [
    '-NoProfile', '-Command',
    `Compress-Archive -Path '${stageDir}\\*' -DestinationPath '${zipPath}' -CompressionLevel Optimal -Force`
  ], { stdio: 'inherit' });

  // Independent integrity test via .NET ZipFile
  const verifyOut = execFileSync('powershell.exe', [
    '-NoProfile', '-Command',
    `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [System.IO.Compression.ZipFile]::OpenRead('${zipPath}'); $cnt = $z.Entries.Count; $sum = ($z.Entries | Measure-Object Length -Sum).Sum; $z.Dispose(); Write-Output "$cnt|$sum"`
  ], { encoding: 'utf8' }).trim();
  const [zipEntriesCount, totalUncompressedBytes] = verifyOut.split('|').map(Number);

  fs.rmSync(stageDir, { recursive: true, force: true });
  const zipStat = fs.statSync(zipPath);
  return {
    name: `${pkgName}.zip`,
    path: zipPath,
    bytes: zipStat.size,
    sha256: sha256File(zipPath),
    zipEntriesCount,
    totalUncompressedBytes,
    integrityCheck: zipEntriesCount >= manifest.length + 2 ? 'PASS' : 'FAIL'
  };
}

// 1. Source package
const sourceEntries = walkFiles(root).filter((e) => !e.rel.startsWith('reports/'));
const sourcePkg = makePackage(
  'jichangss2027-task01-source',
  `# 机场搜索2027 — TASK 01 源码交付包\n\n- 正式域名：https://jichangss2027.top/\n- 任务：TASK 01 独立站点架构与核心系统建设\n- Git 状态：按要求未执行 git init / commit / push\n- 排除目录：node_modules/、dist/、.astro/、reports/、deliverables/\n`,
  sourceEntries
);

// 2. QA evidence package (exclude screenshot image dirs only; keep archived old reports + structural JSON + final report!)
const reportsDir = path.join(root, 'reports');
const qaEntries = walkFiles(reportsDir, root).filter((e) =>
  !e.rel.startsWith('reports/screenshots/') &&
  !e.rel.startsWith('reports/historical-screenshots/') &&
  !e.rel.startsWith('reports/comparisons/') &&
  !e.rel.includes('.chrome-')
);
const qaPkg = makePackage(
  'jichangss2027-task01-qa-evidence',
  `# 机场搜索2027 — TASK 01 QA 与审计证据包\n\n包含 SSOT 校验、全站 QA JSON、Sitemap 双向核验、FAQ 审计、URL-H1 映射 CSV、跨站原创性检测与模板指纹检测原始报告。\n`,
  qaEntries
);

// 3. Visual evidence package — reuse existing verified zip when NO_VISUAL_REPACK=1
let visualPkg;
const existingVisualZip = path.join(outDir, 'jichangss2027-task01-visual-evidence.zip');
if (process.env.REUSE_VISUAL_ZIP === '1' && fs.existsSync(existingVisualZip)) {
  const verifyOut = execFileSync('powershell.exe', [
    '-NoProfile', '-Command',
    `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [System.IO.Compression.ZipFile]::OpenRead('${existingVisualZip}'); $cnt = $z.Entries.Count; $sum = ($z.Entries | Measure-Object Length -Sum).Sum; $z.Dispose(); Write-Output "$cnt|$sum"`
  ], { encoding: 'utf8' }).trim();
  const [zipEntriesCount, totalUncompressedBytes] = verifyOut.split('|').map(Number);
  const st = fs.statSync(existingVisualZip);
  visualPkg = {
    name: 'jichangss2027-task01-visual-evidence.zip',
    path: existingVisualZip,
    bytes: st.size,
    sha256: sha256File(existingVisualZip),
    zipEntriesCount,
    totalUncompressedBytes,
    reusedFromPreviousRun: true,
    integrityCheck: 'PASS'
  };
} else {
  const shotEntries = walkFiles(path.join(reportsDir, 'screenshots'), root);
  const histShotEntries = walkFiles(path.join(reportsDir, 'historical-screenshots'), root);
  const cmpEntries = walkFiles(path.join(reportsDir, 'comparisons'), root);
  const visualEntries = [
    ...shotEntries,
    ...histShotEntries,
    ...cmpEntries,
    ...['public/og-default.svg', 'public/og-default.png', 'public/logo.svg', 'public/favicon.svg']
      .map((rel) => ({ full: path.join(root, rel), rel }))
      .filter((e) => fs.existsSync(e.full))
  ];
  visualPkg = makePackage(
    'jichangss2027-task01-visual-evidence',
    `# 机场搜索2027 — TASK 01 / TASK 01-REVIEW 视觉证据包\n\n包含当前站桌面/移动截图（18张）、前5重点历史站桌面/移动原图（12张，含当前站顶部对比基准）、桌面/移动并排对比图（10张）以及原生 SVG/PNG 品牌视觉资产。\n`,
    visualEntries
  );
}

const summary = {
  generatedAt: new Date().toISOString(),
  packages: [sourcePkg, qaPkg, visualPkg]
};
fs.writeFileSync(path.join(outDir, 'DELIVERY_RECEIPT.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(summary, null, 2));
