import { z } from 'zod';

export const RankRuleSchema = z.enum([
  'fixed_rank_1',
  'fixed_rank_2',
  'fixed_rank_3',
  'persisted_random_4_to_6',
  'fixed_rank_7',
  'fixed_rank_8',
  'fixed_rank_9',
  'persisted_random_10_to_20'
]);

export const RankingEntrySchema = z.object({
  rank: z.number().int().min(1).max(20),
  slug: z.string().min(1),
  name: z.string().min(1),
  rule: RankRuleSchema
});

export const RankingsLockSchema = z.object({
  schemaVersion: z.string(),
  siteDomain: z.literal('https://jichangss2027.top/'),
  lockedAt: z.string(),
  policyNote: z.string(),
  entries: z.array(RankingEntrySchema).length(20)
});

export const PlanCycleSchema = z.enum(['monthly', 'annual', 'onetime', 'custom']);

export const PlanSchema = z.object({
  id: z.string().min(1),
  brandSlug: z.string().min(1),
  brandName: z.string().min(1),
  name: z.string().min(1),
  cycle: PlanCycleSchema,
  priceCny: z.number().positive(),
  quotaGb: z.number().positive(),
  quotaRule: z.enum(['monthly_reset', 'annual_pool', 'never_reset']),
  annualTotalGb: z.number().positive().nullable(),
  effectiveMonthlyCny: z.number().positive().nullable(),
  unitCostCnyPerGb: z.number().positive(),
  resetNote: z.string().min(1),
  status: z.literal('active'),
  sourcePeriod: z.string().min(1)
});

export const BrandSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  rank: z.number().int().min(1).max(20),
  rankRule: RankRuleSchema,
  officialUrl: z.string().url().nullable(),
  affiliateUrl: z.string().url(),
  inviteCode: z.string().min(1),
  couponCode: z.string().min(1).nullable(),
  lineType: z.string().min(1),
  protocols: z.array(z.string().min(1)).min(1),
  speedTestStatus: z.literal('未独立测试'),
  streamingStatus: z.literal('未独立测试'),
  refundPolicyStatus: z.literal('未公开'),
  deviceLimitStatus: z.literal('未公开'),
  summary: z.string().min(20),
  positioning: z.string().min(10),
  highlights: z.array(z.string().min(6)).min(2),
  considerations: z.array(z.string().min(6)).min(2),
  suitableFor: z.array(z.string().min(4)).min(2),
  lastVerifiedAt: z.string(),
  sourcePeriod: z.string()
});

export const FaqItemSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(6),
  answer: z.string().min(50)
});

export const GuideSectionSchema = z.object({
  id: z.string().min(1),
  heading: z.string().min(2),
  paragraphs: z.array(z.string().min(12)).min(1),
  table: z
    .object({
      headers: z.array(z.string().min(1)).min(2),
      rows: z.array(z.array(z.string())).min(1)
    })
    .optional(),
  bullets: z.array(z.string().min(4)).optional()
});

export const GuideSchema = z.object({
  slug: z.string().min(1),
  category: z.enum(['guides', 'protocols', 'troubleshooting']),
  categoryLabel: z.string().min(2),
  title: z.string().min(6),
  h1: z.string().min(6),
  description: z.string().min(20),
  keyword: z.string().min(2),
  answerFirst: z.string().min(25),
  applicableEnv: z.string().min(4),
  datePublished: z.string(),
  dateModified: z.string(),
  relatedBrandSlugs: z.array(z.string()).default([]),
  sections: z.array(GuideSectionSchema).min(3),
  faqs: z.array(FaqItemSchema).length(10)
});

export const ArticlePlanItemSchema = z.object({
  id: z.number().int().min(1).max(200),
  batch: z.enum(['TASK 02-01', 'TASK 02-02', 'TASK 02-03', 'TASK 02-04']),
  pillar: z.enum(['brand-review', 'comparison', 'pricing', 'client-guide', 'protocol-line', 'scenario', 'troubleshooting', 'risk-guide']),
  slug: z.string().min(3),
  title: z.string().min(6),
  mainKeyword: z.string().min(2),
  searchIntent: z.string().min(4),
  targetFaqCount: z.literal(10),
  status: z.enum(['planned', 'published'])
});

export const PublishedArticleSchema = z.object({
  id: z.number().int().min(1).max(200),
  batch: z.enum(['TASK 02-01', 'TASK 02-02', 'TASK 02-03', 'TASK 02-04']),
  pillar: z.enum(['brand-review', 'comparison', 'pricing', 'client-guide', 'protocol-line', 'scenario', 'troubleshooting', 'risk-guide']),
  brandSlug: z.string().optional(),
  slug: z.string().min(3),
  title: z.string().min(6),
  h1: z.string().min(6),
  description: z.string().min(20),
  mainKeyword: z.string().min(2),
  searchIntent: z.string().min(4),
  datePublished: z.string(),
  dateModified: z.string(),
  answerFirst: z.string().min(20),
  sections: z.array(GuideSectionSchema).min(3),
  internalLinks: z.array(z.object({ href: z.string().min(1), label: z.string().min(1) })).default([]),
  faqs: z.array(FaqItemSchema).length(10)
});

export type Brand = z.infer<typeof BrandSchema>;
export type Plan = z.infer<typeof PlanSchema>;
export type FaqItem = z.infer<typeof FaqItemSchema>;
export type Guide = z.infer<typeof GuideSchema>;
export type PublishedArticle = z.infer<typeof PublishedArticleSchema>;
export type RankingEntry = z.infer<typeof RankingEntrySchema>;
