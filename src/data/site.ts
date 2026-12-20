export const SITE = {
  name: '机场搜索2027',
  shortName: '机场搜索2027',
  domain: 'https://jichangss2027.top',
  url: 'https://jichangss2027.top/',
  language: 'zh-CN',
  tagline: '按真实参数检索与比较机场服务',
  description:
    '机场搜索2027 是面向中文用户的机场参数检索、参考榜单、套餐单价比较与客户端配置知识目录。统一汇总 20 家核心品牌公开资料与 78 档参考套餐，区分固定业务排序与客观参数对比。',
  telegramHandle: '@swbl1100',
  telegramUrl: 'https://t.me/swbl1100',
  dataSnapshotDate: '2026-12-20',
  planReferencePeriod: '2026-12',
  affiliateDisclosure:
    '含推广链接，通过链接注册可能为本站带来佣金。推广合作不影响公开参数记录，固定业务排序与客观性能测试严格区分。',
  articleGoal: {
    total: 200,
    batches: [
      { id: 'TASK 02-01', count: 20, label: '第一批' },
      { id: 'TASK 02-02', count: 20, label: '第二批' },
      { id: 'TASK 02-03', count: 100, label: '第三批' },
      { id: 'TASK 02-04', count: 60, label: '第四批收官' }
    ]
  },
  navItems: [
    { href: '/rankings/', label: '排行榜' },
    { href: '/plans/', label: '套餐对比' },
    { href: '/brands/', label: '品牌档案' },
    { href: '/guides/', label: '客户端教程' },
    { href: '/articles/', label: '知识与排障' }
  ]
} as const;
