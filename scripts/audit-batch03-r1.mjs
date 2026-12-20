import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildFactPatterns, extractMainText, normalizeText, extractShingles } from './check-originality.mjs';

const root = process.cwd();
const parentDir = path.dirname(root);
const reportsDir = path.join(root, 'reports');
const algoPath = path.join(root, 'scripts', 'check-originality.mjs');
const algoSha256 = crypto.createHash('sha256').update(fs.readFileSync(algoPath)).digest('hex');

const orig = JSON.parse(fs.readFileSync(path.join(reportsDir, 'originality-baseline.json'), 'utf8'));
const targetPages = orig.tier3Over5Pages.map((p) => p.page);
const patterns = buildFactPatterns(root);

// Map each shingle appearing in our 64 target pages to which historical site(s) contain it
const targetSets = new Map();
const neededGrams = new Set();
for (const pg of targetPages) {
  const html = fs.readFileSync(path.join(root, 'dist', pg), 'utf8');
  const set = extractShingles(normalizeText(extractMainText(html), patterns.tier3Patterns), 8, true);
  targetSets.set(pg, set);
  for (const g of set) neededGrams.add(g);
}

const gramSources = new Map(); // gram -> Set(site)
for (const d of fs.readdirSync(parentDir, { withFileTypes: true })) {
  if (!d.isDirectory() || d.name === path.basename(root)) continue;
  const dist = path.join(parentDir, d.name, 'dist');
  if (!fs.existsSync(dist)) continue;
  const stack = [dist];
  while (stack.length) {
    const cur = stack.pop();
    for (const e of fs.readdirSync(cur, { withFileTypes: true })) {
      const f = path.join(cur, e.name);
      if (e.isDirectory()) { if (e.name !== 'pagefind') stack.push(f); continue; }
      if (!e.name.endsWith('.html')) continue;
      const html = fs.readFileSync(f, 'utf8');
      for (const g of extractShingles(normalizeText(extractMainText(html), patterns.tier3Patterns), 8, true)) {
        if (!neededGrams.has(g)) continue;
        let s = gramSources.get(g);
        if (!s) { s = new Set(); gramSources.set(g, s); }
        s.add(d.name);
      }
    }
  }
}

// Known unavoidable technical identifier tokens (for audit classification ONLY — NEVER used to alter check-originality.mjs!)
const TECH_ID_RE = /(?:clash|verge|mihomo|party|flclash|v2ray|shadow|rocket|quantum|ultx|openclash|nekobox|karing|hiddify|stash|surge|singbox|xray|vless|trojan|hysteria|tuic|quic|http3|http2|https|socks|proxy|rule|provid|nameserv|fallback|fakeip|redir|host|dns|doh|dot|ipv4|ipv6|aaaa|webrtc|stun|utls|ja3|reality|xtls|vision|aead|blake3|aes128|aes256|gcm|127001|192168|100008|17216|19818|7890|10808|10809|17890|9090|443|80|22|53|123|github|gitlab|docker|npm|pnpm|yarn|pip|python|node|git|ssh|curl|wget|powershell|cmd|bash|zsh|bashrc|zshrc|systemd|journalctl|netstat|lsof|ss|wintun|winhttp|wininet|registry|proxyenable|autoconfig|hyperv|wsl|firefox|chrome|edge|safari|icloud|appstore|appleid|apple|silicon|arm64|amd64|x64|geosite|geoip|srs|mrs|yaml|json|base64|uri|url|ua|useragent|direct|reject|match|final|global|tun|tap|tproxy|nat|fullcone|udp|tcp|icmp|ping|tcping|tls|ssl|cert|sni|alpn|pbk|sid|shortid|publickey|fingerprint|mitm|pinning|cloudflare|netflix|youtube|disney|tiktok|chatgpt|claude|gemini|openai|steam|epic|xbox|discord|telegram|zoom|teams|parsec|todesk|rdp|av1|vp9|h264|hdr|4k|1080p|kbps|mbps|gbps|ddns|nas|lan|wan|dhcp|vlan|mac|ssid|bssid|mcc|mnc|gps|drm|mdm|oom|fup|qos|rtt|jitter|bgp|iepl|iplc|asn|isp|idc|cdn|waf|ntp|utc|cmos|cr2032|readme|config|allowinsecure|skipcert|noresolve|alwaysrealip|skipproxy|excluded|filter|override|merge|module|script|rewrite|activity|requests|profile|region|china|connect|ondemand|network|extension|helper|launchdaemon|plist|gatekeeper|rosetta|perapp|workprofile|battery|doze|lmk|errproxy|errcert|timeout|refused|reset|syscall|forbidden|unmarshal|mapping|invalid|expired|panic|fatal|killed|error|warning|debug|info|eof|403|404|401|429|502|105|118|101|73|83|204|05x|1x|2x|3x|5x|min|max|gb|mb|ms|fps|dnsfailed|ipifnonmatch|ipondemand|asis|gvisor|system|mixed|strictroute|autoroute|cachefile|rule_set|sniffer|sniff|udp443|tcp443|ports|hopping|brutal|bbr|cubic|0rtt|multiplex|mux|grpc|ws|websocket|rc4|cfb|md5|chacha20|poly1305|ed25519|rsa|sshconfig|gitconfig|npmrc|pipini|pipconf|goproxy|buildarg|strictssl|sslverify|postbuffer|proxycommand|noproxy|allproxy|httpproxy|httpsproxy|socks5h|socks5|env|grep|findstr|tasklist|netsh|ipconfig|flushdns|routeprint|aboutconfig|flags|quicprotocol|altsvc|cookie|mdns|local|srflx|star|originals|statsfornerds|connectionspeed|droppedframes|bufferhealth|private|public|corporate|corp|edu|cn|com|net|org|io)/i;

const auditRows = [];
for (const pg of targetPages) {
  const set = targetSets.get(pg);
  const matched = [];
  const siteCounts = new Map();
  let pureAscii = 0, mixedBoundary = 0, pureHan8 = 0;
  let techTagged = 0, pureHanProseMatches = 0;
  const pureHanGrams = [];

  for (const g of set) {
    const srcs = gramSources.get(g);
    if (!srcs) continue;
    const srcList = [...srcs].sort();
    for (const s of srcList) siteCounts.set(s, (siteCounts.get(s) || 0) + 1);
    const kind = /^[a-z0-9]+$/.test(g) ? 'pure_ascii' : (/^[\u4e00-\u9fff]+$/.test(g) ? 'pure_han8' : 'mixed_boundary');
    if (kind === 'pure_ascii') pureAscii++;
    else if (kind === 'mixed_boundary') mixedBoundary++;
    else { pureHan8++; pureHanGrams.push({ gram: g, sources: srcList }); }

    const isTech = kind !== 'pure_han8' && TECH_ID_RE.test(g);
    if (isTech) techTagged++;
    if (kind === 'pure_han8') pureHanProseMatches++;

    matched.push({ gram: g, kind, isTechId: isTech, sources: srcList });
  }

  const topSources = [...siteCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([site, count]) => ({ site, count }));
  const totalHits = matched.length;
  const denom = set.size;
  const t3Pct = Number(((totalHits / denom) * 100).toFixed(2));
  const pureHanPct = Number(((pureHan8 / denom) * 100).toFixed(2));
  const nonTechCount = totalHits - techTagged;

  // Substantive review flag: any page with >= 2.0% pure-Han OR >= 40 pure-Han 8-grams gets prioritized for prose rewrite!
  const needsProseReview = pureHanPct >= 2.0 || pureHan8 >= 40;

  auditRows.push({
    page: pg,
    tier3Hits: totalHits,
    tier3Denom: denom,
    tier3Pct: t3Pct,
    pureAscii,
    mixedBoundary,
    pureHan8,
    pureHanPct,
    techIdHits: techTagged,
    nonTechHits: nonTechCount,
    needsProseReview,
    topHistoricalSources: topSources,
    pureHanSamples: pureHanGrams.slice(0, 12).map((x) => `${x.gram} (${x.sources.slice(0, 2).join(',')})`),
    allMatched8Grams: matched
  });
}

auditRows.sort((a, b) => b.tier3Pct - a.tier3Pct);

const summary = {
  generatedAt: new Date().toISOString(),
  algorithmFile: 'scripts/check-originality.mjs',
  algorithmVersion: orig.algorithmVersion,
  algorithmSha256: algoSha256,
  thresholdPct: 5,
  historicalSitesIndexed: orig.historicalSitesIndexed,
  historicalPagesTotal: orig.historicalPagesTotal,
  totalFlaggedPages: auditRows.length,
  needsProseReviewCount: auditRows.filter((r) => r.needsProseReview).length,
  totals: {
    allMatched8Grams: auditRows.reduce((s, r) => s + r.tier3Hits, 0),
    pureAscii: auditRows.reduce((s, r) => s + r.pureAscii, 0),
    mixedBoundary: auditRows.reduce((s, r) => s + r.mixedBoundary, 0),
    pureHan8: auditRows.reduce((s, r) => s + r.pureHan8, 0),
    techIdTagged: auditRows.reduce((s, r) => s + r.techIdHits, 0),
    nonTechHits: auditRows.reduce((s, r) => s + r.nonTechHits, 0)
  }
};

// Save full JSON (with ALL matched 8-grams + sources!)
fs.writeFileSync(path.join(reportsDir, 'batch03-r1-64pages-full-audit-before.json'), JSON.stringify({ summary, pages: auditRows }, null, 2) + '\n', 'utf8');

// Save concise Markdown audit table (all 64 pages)
const md = [
  '# 机场搜索2027 — TASK 02-BATCH 03-R1：64 个 Tier 3 超标页面整改前逐页审查表',
  '',
  `- 生成时间：${summary.generatedAt}`,
  `- 检测算法：\`scripts/check-originality.mjs\` v${summary.algorithmVersion}`,
  `- 算法文件 SHA-256：\`${algoSha256}\`（**零修改证明**）`,
  `- 历史语料：**${summary.historicalSitesIndexed}** 个只读历史站 / **${summary.historicalPagesTotal}** 页；阈值 **5.00%**`,
  `- 待优先改写叙述页（纯 8 汉字 ≥2.0% 或 ≥40 条）：**${summary.needsProseReviewCount} / ${summary.totalFlaggedPages}** 页`,
  `- 总命中分解：总计 **${summary.totals.allMatched8Grams}**（纯 ASCII **${summary.totals.pureAscii}** + 中英边界 **${summary.totals.mixedBoundary}** + 纯 8 汉字 **${summary.totals.pureHan8}**；其中命中已知技术标识词元 **${summary.totals.techIdTagged}**，其余 **${summary.totals.nonTechHits}**）`,
  '- 完整逐条 8-gram 与历史站来源清单见：`reports/batch03-r1-64pages-full-audit-before.json`',
  '',
  '| # | 页面 | 分子/分母 | Tier 3 | ASCII | 边界 | 纯汉8 | 纯汉% | 主要历史来源 | 需优先审改 |',
  '|---:|:---|---:|---:|---:|---:|---:|---:|:---|:---|',
  ...auditRows.map((r, i) => `| ${i + 1} | \`${r.page}\` | ${r.tier3Hits}/${r.tier3Denom} | ${r.tier3Pct}% | ${r.pureAscii} | ${r.mixedBoundary} | ${r.pureHan8} | ${r.pureHanPct}% | ${r.topHistoricalSources.slice(0, 2).map((s) => `${s.site}(${s.count})`).join(', ')} | ${r.needsProseReview ? '**是**' : '否（纯标识为主）'} |`)
].join('\n') + '\n';
fs.writeFileSync(path.join(reportsDir, 'batch03-r1-64pages-full-audit-before.md'), md, 'utf8');

console.log(JSON.stringify(summary, null, 2));
console.log('--- PAGES NEEDING PROSE REVIEW ---');
for (const r of auditRows.filter((x) => x.needsProseReview)) {
  console.log(r.page, `t3=${r.tier3Pct}%`, `han=${r.pureHan8}(${r.pureHanPct}%)`, r.pureHanSamples.slice(0, 4).join(' | '));
}
