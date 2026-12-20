import type { APIRoute } from 'astro';
import { SITE } from '@/data/site';
import { allBrands, allPlans, allGuides, publishedArticles } from '@/lib/data';

export const GET: APIRoute = () => {
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `- 正式域名：${SITE.url}`,
    `- 核心品牌档案：${allBrands.length} 家`,
    `- 归档参考套餐：${allPlans.length} 档（参考周期 ${SITE.planReferencePeriod}）`,
    `- 已上线基础参考手册：${allGuides.length} 篇`,
    `- 已发布正式文章：${publishedArticles.length} 篇`,
    `- 联系渠道：Telegram ${SITE.telegramHandle} (${SITE.telegramUrl})`,
    '',
    '## 主要栏目',
    `- [首页检索](${SITE.domain}/)`,
    `- [综合参考排行榜](${SITE.domain}/rankings/)`,
    `- [78 档套餐对比与计算](${SITE.domain}/plans/)`,
    `- [20 家品牌档案目录](${SITE.domain}/brands/)`,
    `- [品牌横向参数对比](${SITE.domain}/compare/)`,
    `- [客户端教程](${SITE.domain}/guides/)`,
    `- [协议与线路知识](${SITE.domain}/protocols/)`,
    `- [连接故障排查](${SITE.domain}/troubleshooting/)`,
    `- [FAQ 解答中心](${SITE.domain}/faq/)`,
    `- [排序与数据方法论](${SITE.domain}/methodology/)`,
    `- [商业推广披露](${SITE.domain}/disclosure/)`,
    '',
    '## 数据边界',
    '综合榜单含固定业务顺位与一次性持久化随机顺位，非客观测速排名；未独立验证的测速与流媒体字段均标注为“未独立测试”。'
  ];
  return new Response(lines.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
};
