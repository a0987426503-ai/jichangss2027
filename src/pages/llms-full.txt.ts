import type { APIRoute } from 'astro';
import { SITE } from '@/data/site';
import { allBrands, allPlans, getPlansByBrand, formatPrice, formatUnitCost, allGuides, publishedArticles } from '@/lib/data';

export const GET: APIRoute = () => {
  const sections: string[] = [
    `# ${SITE.name} — 完整索引摘要`,
    '',
    `正式域名：${SITE.url}`,
    `参考周期：${SITE.planReferencePeriod}（非实时结账价）`,
    `总品牌数：${allBrands.length} 家；总归档套餐数：${allPlans.length} 档`,
    '',
    '## 20 家核心品牌档案摘要',
    ...allBrands.map((b) => {
      const bp = getPlansByBrand(b.slug);
      const minU = [...bp].sort((a, c) => a.unitCostCnyPerGb - c.unitCostCnyPerGb)[0];
      return `- #${b.rank} ${b.name} (${SITE.domain}/brands/${b.slug}/) | 线路: ${b.lineType} | 协议: ${b.protocols.join('/')} | 档位: ${bp.length} | 最低参考单价: ${formatUnitCost(minU.unitCostCnyPerGb)} (${formatPrice(minU.priceCny)}) | 优惠码: ${b.couponCode ?? '未公开'}`;
    }),
    '',
    '## 基础参考手册',
    ...allGuides.map((g) => `- ${g.h1} (${SITE.domain}/${g.category}/${g.slug}/) — ${g.description}`),
    '',
    '## 已发布正式文章',
    ...publishedArticles.map((a) => `- #${a.id} ${a.title} (${SITE.domain}/articles/${a.slug}/) — ${a.description}`),
    '',
    '## 披露声明',
    SITE.affiliateDisclosure
  ];

  return new Response(sections.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
};
