import rankingsLockRaw from '@/data/rankings.lock.json';
import brandsRaw from '@/data/brands.json';
import plansRaw from '@/data/plans.json';
import hqtSsotRaw from '@/data/huanqiuti-ssot.json';
import faqsRaw from '@/data/faqs.json';
import guidesRaw from '@/data/guides.json';
import articlesPlanRaw from '@/data/articles-plan.json';
import articlesPublishedRaw from '@/data/articles-published.json';
import {
  RankingsLockSchema,
  BrandSchema,
  PlanSchema,
  FaqItemSchema,
  GuideSchema,
  ArticlePlanItemSchema,
  PublishedArticleSchema,
  type Brand,
  type Plan,
  type FaqItem,
  type Guide,
  type PublishedArticle
} from '@/data/schema';
import { z } from 'zod';

export const rankingsLock = RankingsLockSchema.parse(rankingsLockRaw);
export const allBrands: Brand[] = z.array(BrandSchema).length(20).parse(brandsRaw).sort((a, b) => a.rank - b.rank);
export const allPlans: Plan[] = z.array(PlanSchema).length(78).parse(plansRaw);
export const hqtSsot = hqtSsotRaw;
export const allGuides: Guide[] = z.array(GuideSchema).parse(guidesRaw);
export const articlePlan = z.array(ArticlePlanItemSchema).length(200).parse(articlesPlanRaw);
export const publishedArticles: PublishedArticle[] = z.array(PublishedArticleSchema).parse(articlesPublishedRaw).sort((a, b) => a.id - b.id);

const FaqsBundleSchema = z.object({
  home: z.array(FaqItemSchema),
  faqCenter: z.array(FaqItemSchema),
  brands: z.record(z.string(), z.array(FaqItemSchema).length(10))
});

export const faqsBundle = FaqsBundleSchema.parse(faqsRaw);

export function getBrandBySlug(slug: string): Brand | undefined {
  return allBrands.find((b) => b.slug === slug);
}

export function getPlansByBrand(slug: string): Plan[] {
  return allPlans.filter((p) => p.brandSlug === slug).sort((a, b) => a.priceCny - b.priceCny);
}

export function getBrandFaqs(slug: string): FaqItem[] {
  return faqsBundle.brands[slug] ?? [];
}

export function getLowestMonthlyPlan(slug: string): Plan | undefined {
  const monthly = getPlansByBrand(slug).filter((p) => p.cycle === 'monthly');
  return monthly.length ? monthly[0] : undefined;
}

export function getLowestAnnualPlan(slug: string): Plan | undefined {
  const annual = getPlansByBrand(slug).filter((p) => p.cycle === 'annual' || p.cycle === 'custom');
  return annual.length ? annual[0] : undefined;
}

export function getLowestOnetimePlan(slug: string): Plan | undefined {
  const onetime = getPlansByBrand(slug).filter((p) => p.cycle === 'onetime');
  return onetime.length ? onetime[0] : undefined;
}

export function getLowestUnitCostPlan(slug: string): Plan | undefined {
  const plans = getPlansByBrand(slug);
  if (!plans.length) return undefined;
  return [...plans].sort((a, b) => a.unitCostCnyPerGb - b.unitCostCnyPerGb)[0];
}

export function getGuidesByCategory(cat: Guide['category']): Guide[] {
  return allGuides.filter((g) => g.category === cat);
}

export function formatCycleLabel(cycle: Plan['cycle']): string {
  switch (cycle) {
    case 'monthly':
      return '月付';
    case 'annual':
      return '年付';
    case 'onetime':
      return '不限时';
    case 'custom':
      return '年度总量';
  }
}

export function formatRankRuleLabel(rule: Brand['rankRule']): string {
  switch (rule) {
    case 'fixed_rank_1':
    case 'fixed_rank_2':
    case 'fixed_rank_3':
    case 'fixed_rank_7':
    case 'fixed_rank_8':
    case 'fixed_rank_9':
      return '固定业务顺位';
    case 'persisted_random_4_to_6':
      return '第 4–6 名持久化顺位';
    case 'persisted_random_10_to_20':
      return '第 10–20 名持久化顺位';
  }
}

export function formatPrice(val: number): string {
  return Number.isInteger(val) ? `¥${val}` : `¥${val.toFixed(2).replace(/0$/, '')}`;
}

export function formatUnitCost(val: number): string {
  return `¥${val.toFixed(3)}/GB`;
}

export function getAllSearchIndexItems() {
  const brandItems = allBrands.map((b) => {
    const lowM = getLowestMonthlyPlan(b.slug);
    const lowA = getLowestAnnualPlan(b.slug);
    return {
      title: `${b.name}（第 ${b.rank} 名）`,
      type: '品牌档案',
      url: `/brands/${b.slug}/`,
      meta: `${b.lineType} · ${b.protocols.join('/')}${lowM ? ` · 月付 ${formatPrice(lowM.priceCny)}/${lowM.quotaGb}GB` : ''}${lowA ? ` · 年付 ${formatPrice(lowA.priceCny)}` : ''}${b.couponCode ? ` · 码 ${b.couponCode}` : ''}`
    };
  });

  const guideItems = allGuides.map((g) => ({
    title: g.h1,
    type: g.categoryLabel,
    url: `/${g.category}/${g.slug}/`,
    meta: g.keyword
  }));

  const articleItems = publishedArticles.map((a) => ({
    title: a.title,
    type: '深度解析',
    url: `/articles/${a.slug}/`,
    meta: a.mainKeyword
  }));

  const pageItems = [
    { title: '20 家品牌参考排行榜', type: '栏目', url: '/rankings/', meta: '排名 排序 榜单 环球梯 大佬云 云界线' },
    { title: '78 档参考套餐对比与单 GB 计算', type: '工具', url: '/plans/', meta: '套餐 价格 月付 年付 不限时 单价 计算器' },
    { title: '品牌横向参数对比工具', type: '工具', url: '/compare/', meta: '对比 横评 参数 协议 优惠码' },
    { title: '常见问题解答中心', type: '问答', url: '/faq/', meta: 'FAQ 问题 排名 披露 套餐' },
    { title: '评测与排序方法论', type: '说明', url: '/methodology/', meta: '方法 口径 数据来源' },
    { title: '商业推广披露', type: '说明', url: '/disclosure/', meta: '佣金 推广 声明' },
    { title: '关于与联系', type: '说明', url: '/contact/', meta: 'Telegram @swbl1100 联系' }
  ];

  return [...brandItems, ...articleItems, ...guideItems, ...pageItems];
}

export function getExactFaqStats() {
  const brandFaqCount = Object.values(faqsBundle.brands).reduce((sum, list) => sum + list.length, 0);
  const guideFaqCount = allGuides.reduce((sum, g) => sum + g.faqs.length, 0);
  const articleFaqCount = publishedArticles.reduce((sum, a) => sum + a.faqs.length, 0);
  const faqCenterCount = faqsBundle.faqCenter.length;
  const homeFaqCount = faqsBundle.home.length;
  return {
    brandFaqCount,
    guideFaqCount,
    articleFaqCount,
    faqCenterCount,
    homeFaqCount,
    totalUnique: brandFaqCount + guideFaqCount + articleFaqCount + faqCenterCount + homeFaqCount
  };
}
