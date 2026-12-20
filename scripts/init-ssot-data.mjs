import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = process.cwd();
const dataDir = path.join(root, 'src', 'data');
fs.mkdirSync(dataDir, { recursive: true });

function shuffleCrypto(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const BRAND_MASTER = [
  {
    slug: 'huanqiuti',
    name: '环球梯',
    group: 'fixed_1',
    officialUrl: null,
    affiliateUrl: 'https://123pps01.huanqiutiaff.com/#/?code=j5VBUvw0',
    inviteCode: 'j5VBUvw0',
    couponCode: 'HQ66',
    lineType: 'IEPL 物理专线',
    protocols: ['VLESS'],
    positioning: '业务固定第 1 顺位，覆盖学生年付、月付与一次性不限时三类计费结构。',
    summary: '环球梯在本站业务顺位中列第 1 位，当前归档参考资料共含 10 档套餐，覆盖年付学生档（¥96/年，按月 60GB）、多档月付（¥19/110GB 起）以及 4 档一次性不限时流量包。公开资料标示为 IEPL 物理专线与 VLESS 协议；具体节点速度、解锁表现与退款细节以品牌实际服务为准。',
    highlights: ['套餐周期结构完整，同时提供月付、年付学生档及不限时流量包', '归档资料提供优惠码 HQ66，结账前可核对当前是否可用', '低月付入门 ¥19/110GB 与年付折合 ¥8.00/月覆盖轻中重度需求'],
    considerations: ['未公开独立无参主域名，本站仅记录原始带参推广入口', '本站尚未完成独立晚高峰测速与流媒体解锁验证'],
    suitableFor: ['希望月付与不限时包灵活搭配的用户', '月均流量在 60GB 至 1200GB 区间的常规用户']
  },
  {
    slug: 'dalaoyun',
    name: '大佬云',
    group: 'fixed_2',
    officialUrl: null,
    affiliateUrl: 'https://ppsvip01.dalaoyunaff.com/#/?code=Iz1GlCVa',
    inviteCode: 'Iz1GlCVa',
    couponCode: 'dly88',
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS'],
    positioning: '业务固定第 2 顺位，提供 7 档归档参考套餐，兼顾月付梯度与买断包。',
    summary: '大佬云在本站业务顺位中列第 2 位，2026-12 归档参考资料包含 7 档套餐，涵盖 ¥96/年活动包、¥19.99/100GB 至 ¥73/600GB 的 4 档月付方案以及 2 档不限时买断流量包。公开信息标注线路类型为 IEPL / IPLC 专线与 VLESS 协议，结账页请以实际显示为准。',
    highlights: ['提供 7 档阶梯式套餐，覆盖月付、年付和 78GB/160GB 买断包', '归档资料标注优惠码 dly88，可于下单前测试有效状态', '月付中档 300GB 与 600GB 选项方便按需升级'],
    considerations: ['独立无参官方主域未另行核实，仅保存原始推广链接', '实测延迟、丢包及售后细则尚未经本站独立检验'],
    suitableFor: ['偏好月付与买断备用并行选择的用户', '需要 100GB 至 600GB 月度配额的日常使用者']
  },
  {
    slug: 'yunjiexian',
    name: '云界线',
    group: 'fixed_3',
    officialUrl: null,
    affiliateUrl: 'https://pps12.yunjiexianaff.com/#/?code=6Y9vSMcc',
    inviteCode: '6Y9vSMcc',
    couponCode: 'yjx888',
    lineType: 'IEPL 专线',
    protocols: ['VLESS'],
    positioning: '业务固定第 3 顺位，参考资料结构精简，集中于入门月付与年付特惠。',
    summary: '云界线在本站业务顺位中列第 3 位，当前归档参考资料记录了 2 档精简套餐：月付 150GB（¥22）及年付特惠 60GB/月（¥96）。公开字段显示采用 IEPL 专线与 VLESS 协议，并附有参考优惠码 yjx888，适合倾向少档位清晰选购的访客核对。',
    highlights: ['套餐结构极简，仅保留月付 150GB 与年付 60GB/月两档参考项', '单 GB 月付参考成本约为 ¥0.147/GB，便于横向比价', '归档优惠码 yjx888 可在结账环节核实适用范围'],
    considerations: ['未列出一次性不限时流量包与超大流量高档位', '独立无参官网及节点测速记录尚未公开验证'],
    suitableFor: ['不喜欢复杂档位、只需常规 150GB 月付的用户', '关注低决策成本年付轻量配额的用户']
  },
  {
    slug: 'shenxingjiasu',
    name: '神行加速',
    group: 'rand_4_6',
    officialUrl: null,
    affiliateUrl: 'https://pps123.shenxingaff.com/#/?code=6tQ7zHUc',
    inviteCode: '6tQ7zHUc',
    couponCode: 'sx0077',
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS'],
    positioning: '第 4–6 名持久化顺位组成员，以 4 档常规月付与年付特惠为主。',
    summary: '神行加速隶属第 4 至第 6 名持久化随机分组，归档参考资料包含 4 档方案：年付特惠 60GB/月（¥96）以及 ¥23/120GB、¥40/260GB、¥72/520GB 三档月付套餐。资料标注 IEPL / IPLC 专线及 VLESS 协议，并保留参考优惠码 sx0077。',
    highlights: ['三档月付由 120GB 覆盖至 520GB，每 GB 单价随档位递减', '附带年付特惠 60GB/月选项，折合 ¥8.00/月', '归档参考优惠码 sx0077 方便核验当期折扣'],
    considerations: ['未记录一次性不限时买断流量包选项', '公开资料未包含独立测速数据与明确退款周期'],
    suitableFor: ['月均流量需求在 120GB 至 520GB 之间的用户', '偏好传统按月重置计费方式的使用者']
  },
  {
    slug: 'liulianyun',
    name: '榴莲云',
    group: 'rand_4_6',
    officialUrl: null,
    affiliateUrl: 'https://pps123.liulianyunaff.com/#/?code=MsZP3u7G',
    inviteCode: 'MsZP3u7G',
    couponCode: 'll88',
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS'],
    positioning: '第 4–6 名持久化顺位组成员，覆盖 140GB 至 750GB 多档月付。',
    summary: '榴莲云隶属第 4 至第 6 名持久化随机分组，2026-12 归档参考资料共 5 档套餐，包含 ¥96/年特惠包及 ¥24/140GB、¥40/260GB、¥60/420GB、¥100/750GB 四档月付。资料标注 IEPL / IPLC 专线和 VLESS 协议，参考优惠码为 ll88。',
    highlights: ['月付最高延伸至 750GB（¥100），单位流量参考成本 ¥0.133/GB', '包含 ¥96/年付 60GB/月档位便于对比轻量长期预算', '提供参考优惠码 ll88，下单前可验证当期活动'],
    considerations: ['无一次性不限时流量包归档记录', '缺少独立官网主域与第三方实测速率报告'],
    suitableFor: ['中高频月度流量消耗且希望档位平滑递进的用户', '关注 400GB–750GB 区间单价的读者']
  },
  {
    slug: 'shandianshu',
    name: '闪电鼠',
    group: 'rand_4_6',
    officialUrl: null,
    affiliateUrl: 'https://ppsvip01.shandianshuaff.com/#/?code=iDcKeUkn',
    inviteCode: 'iDcKeUkn',
    couponCode: 'sds88',
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS'],
    positioning: '第 4–6 名持久化顺位组成员，提供 4 档精简月付及年付小包。',
    summary: '闪电鼠按现行统一规则纳入第 4 至第 6 名持久化随机分组（非历史旧版第 1 名），归档参考资料记录 4 档方案：年付 60GB/月（¥96）、轻快版 120GB（¥22）、疾速版 250GB（¥40）与雷霆版 500GB（¥70）。协议标注 VLESS，参考优惠码 sds88。',
    highlights: ['月付 120GB 起步参考价 ¥22，250GB/500GB 梯度清晰', '雷霆版 500GB 折合参考单价 ¥0.140/GB', '归档参考优惠码 sds88 便于结账时核验'],
    considerations: ['按最新统一规则已不再处于旧版第一顺位，请勿混淆历史资料', '未列出不限时流量包与独立测速数据'],
    suitableFor: ['希望比较 120GB–500GB 月付专线选项的用户', '重视清晰阶梯定价的常规用户']
  },
  {
    slug: 'shanyue',
    name: '闪跃',
    group: 'fixed_7',
    officialUrl: null,
    affiliateUrl: 'https://pps123.flashleapaff.com/#/?code=bXTk7wDp',
    inviteCode: 'bXTk7wDp',
    couponCode: 'shanyue',
    lineType: 'IEPL 专线',
    protocols: ['VLESS'],
    positioning: '业务固定第 7 顺位，包含超轻月付及全年弹性 1TB 总量包。',
    summary: '闪跃在本站业务顺位中列第 7 位，归档参考资料共 6 档方案，特色在于涵盖极轻月付微光 Mini 5GB（¥8）以及按全年共用 1024GB 弹性分配的跃迁 Warp 1TB（¥134），同时提供 150GB/300GB/600GB 月付及 ¥96/年常规档。',
    highlights: ['同时拥有 ¥8/5GB 极低月付保活档与 ¥134/全年 1TB 弹性总量档', '按全年 1024GB 折算，跃迁档单位参考成本约为 ¥0.131/GB', '保留参考优惠码 shanyue 供下单核对'],
    considerations: ['年度总量包并非按月重置，适合流量峰谷不均的使用者', '无公开独立测速成绩与明确退款条款'],
    suitableFor: ['仅需极低月流量保活的轻度备用用户', '月度用量波动较大、偏好全年流量池的用户']
  },
  {
    slug: 'jilianyun',
    name: '极连云',
    group: 'fixed_8',
    officialUrl: null,
    affiliateUrl: 'https://vipmjj01.jlyvipaff.com/#/?code=jwCMOvQO',
    inviteCode: 'jwCMOvQO',
    couponCode: 'JLY888',
    lineType: 'IPLC / IEPL 专线',
    protocols: ['Trojan', 'VLESS'],
    positioning: '业务固定第 8 顺位，主打低门槛月付并同时标注 Trojan 与 VLESS 双协议。',
    summary: '极连云在本站业务顺位中列第 8 位，2026-12 归档参考资料收录 3 档月付方案：¥9.9/60GB、¥18/100GB 与 ¥30.5/200GB。其公开参数标注支持 Trojan 与 VLESS 双协议及 IPLC / IEPL 专线，参考优惠码为 JLY888。',
    highlights: ['月付门槛 ¥9.9/60GB，属于归档名单中较低的月付入口', '同时标注 Trojan 与 VLESS 协议，便于兼容更多客户端内核', '归档参考优惠码 JLY888 可于购买前核实'],
    considerations: ['归档未列出 200GB 以上月付档、年付档或不限时包', '实际速度、设备并发限制及退款细则尚未独立验证'],
    suitableFor: ['预算敏感、月流量在 60GB–200GB 范围内的用户', '需要兼顾 Trojan 与 VLESS 协议兼容性的客户端用户']
  },
  {
    slug: 'guangsuyun',
    name: '光速云',
    group: 'fixed_9',
    officialUrl: 'https://gscloud.icu/',
    affiliateUrl: 'https://qscvd.guangzssytt.buzz/#/?code=E0h6nk90',
    inviteCode: 'E0h6nk90',
    couponCode: 'AMM',
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS'],
    positioning: '业务固定第 9 顺位，为 20 家归档名单中唯一另行记录独立无参官网的品牌。',
    summary: '光速云在本站业务顺位中列第 9 位，当前归档参考资料包含 3 档方案：月付 100GB（¥18）、月付 200GB（¥28）与年付特惠 60GB/月（¥96）。本站同时记录其无参官网 https://gscloud.icu/ 与带参推广入口，两字段严格区分。',
    highlights: ['20 家核心品牌中唯一独立记录无参主域（gscloud.icu）的品牌', '进阶月付 200GB（¥28）折合参考单价 ¥0.140/GB', '保留参考优惠码 AMM 供结账前验证'],
    considerations: ['未提供 200GB 以上大流量月付或不限时流量包记录', '站点尚未对节点延迟与解锁情况进行独立实测'],
    suitableFor: ['关注独立官网记录与轻量/中档月付的用户', '需要 100GB–200GB 常规配额的读者']
  },
  {
    slug: 'guangnianti',
    name: '光年梯',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://gnt001.gntvipaff.cc/#/?code=bB9oEFva',
    inviteCode: 'bB9oEFva',
    couponCode: 'GNT80',
    lineType: 'IEPL 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，提供精简入门月付与低价年付。',
    summary: '光年梯归属第 10 至第 20 名持久化随机分组，归档参考资料共 3 档套餐：入门月付 110GB（¥18）、晋级月付 220GB（¥34）及年付 50GB/月（¥89）。资料标注 IEPL 专线、VLESS 协议及参考优惠码 GNT80。',
    highlights: ['年付 50GB/月参考总价 ¥89，属于入门较低总价档位', '入门月付 110GB 参考价 ¥18，单位成本约 ¥0.164/GB', '附有归档参考优惠码 GNT80 可核验折扣'],
    considerations: ['缺少 220GB 以上高流量月付及不限时流量包选项', '公开资料未含独立实测数据与退款政策详情'],
    suitableFor: ['寻求百元内年付轻量方案的用户', '日常流量不超过 220GB 的轻中度用户']
  },
  {
    slug: 'tiziyun',
    name: '梯子云',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://hbgfko.ladderttt.sbs/#/?code=Sp0UiVhB',
    inviteCode: 'Sp0UiVhB',
    couponCode: null,
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，兼具月付、年付保活与不限时流量包。',
    summary: '梯子云归属第 10 至第 20 名持久化随机分组，归档参考资料记录 4 档套餐：月付 125GB（¥25）、中阶 350GB（¥60）、年付保活 60GB/月（¥89）与一次性不限时 120GB（¥169）。资料标注 IEPL / IPLC 专线和 VLESS 协议。',
    highlights: ['覆盖月付、年付和一次性不限时买断 120GB 三种计费模式', '年付保活档 60GB/月参考总价 ¥89，折合约 ¥7.42/月', '买断包适合作为低频备用线路留存'],
    considerations: ['当前归档资料暂无公开可用优惠码', '未公开独立无参主域与独立测速结果'],
    suitableFor: ['需要同时备选年付保活与不限时包的用户', '中等月度用量（125GB–350GB）使用者']
  },
  {
    slug: 'kexinyun',
    name: '可信云',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://everett7623.kosingaff.com/#/?code=sFKkfEYs',
    inviteCode: 'sFKkfEYs',
    couponCode: 'kxy80',
    lineType: 'IPLC / IEPL 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，保留基础月付与年费礼包两档结构。',
    summary: '可信云归属第 10 至第 20 名持久化随机分组，2026-12 归档参考资料包含 2 档方案：基础版 150GB 月付（¥25）与年费礼包 60GB/月（¥96）。公开字段标注 IPLC / IEPL 专线、VLESS 协议及参考优惠码 kxy80。',
    highlights: ['两档结构清晰明了，直接对应常规月付与轻量年付', '基础月付 150GB 参考单位成本约为 ¥0.167/GB', '归档保留参考优惠码 kxy80 供下单时测试'],
    considerations: ['未列出高流量月付梯度或不限时买断流量包', '缺乏公开测速、并发限制及退款条款信息'],
    suitableFor: ['需求简单、无需大流量高档位的常规用户', '关注基础 150GB 月付的比价读者']
  },
  {
    slug: 'langwang',
    name: '浪网',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://nasitj.wavenetttt.sbs/#/?code=eX0eW9FH',
    inviteCode: 'eX0eW9FH',
    couponCode: null,
    lineType: 'BGP 多线 / 专线出口',
    protocols: ['VLESS', 'Trojan'],
    positioning: '第 10–20 名持久化顺位成员，双协议且覆盖月付、年付与不限时包。',
    summary: '浪网归属第 10 至第 20 名持久化随机分组，归档参考资料包含 4 档方案：月付 150GB（¥30）、进阶 400GB（¥70）、年付标准 80GB/月（¥119）与一次性不限时 180GB（¥239）。标注 BGP 多线 / 专线出口，支持 VLESS 与 Trojan。',
    highlights: ['同时标注 VLESS 与 Trojan 双协议，客户端兼容性范围较宽', '年付标准档每月 80GB（全年 960GB），比常见 60GB 年付更宽松', '兼具一次性不限时 180GB 买断选择'],
    considerations: ['月付入门价格（¥30/150GB）高于同名单部分入门品牌，且暂无公开优惠码', '未公开独立测速报告与售后细则'],
    suitableFor: ['偏好多协议支持与每月 80GB 年付余量的用户', '愿意为更大买断包（180GB）支付较高预算的用户']
  },
  {
    slug: 'muguangjiasu',
    name: '暮光加速',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://wfsdaz.twilightttt.sbs/#/?code=JSEqkYiV',
    inviteCode: 'JSEqkYiV',
    couponCode: null,
    lineType: 'IPLC / BGP 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，提供月付、全年轻量总量与买断包。',
    summary: '暮光加速归属第 10 至第 20 名持久化随机分组，归档参考资料收录 4 档套餐：月付 120GB（¥20）、标准 300GB（¥40）、年付轻量 70GB/年（¥109，全年共用总量）及一次性不限时 150GB（¥219）。',
    highlights: ['标准月付 300GB 参考价 ¥40，折合 ¥0.133/GB', '同时提供按年弹性总量包与一次性不限时流量包', '月付起步 ¥20/120GB，门槛相对适中'],
    considerations: ['年付 70GB 为全年共用总量而非每月重置，选购前须看清口径', '当前归档无公开优惠码及独立实测数据'],
    suitableFor: ['关注 300GB 中档月付单价的用户', '偶发使用、需要全年弹性小流量包的用户']
  },
  {
    slug: 'kuaili',
    name: '快狸',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://fanxiaobin.kuailiaff.com/#/?code=e0cAmK7F',
    inviteCode: 'e0cAmK7F',
    couponCode: 'kl888',
    lineType: 'IPLC / 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，归档资料仅记录单一年度套餐项。',
    summary: '快狸归属第 10 至第 20 名持久化随机分组，当前归档参考资料仅收录 1 档年付套餐：年付 30–50GB/月（¥120，本站按 30GB 下限保守计算单价）。公开信息标注 IPLC / 专线、VLESS 协议及参考优惠码 kl888。',
    highlights: ['归档提供参考优惠码 kl888，购买前可核对当期是否有效', '年付方案面向低频轻量且不想每月续费的用户'],
    considerations: ['归档资料仅含 1 档年付且未提供月付试用梯度', '流量范围 30–50GB/月存在波动区间，按 30GB 下限折算单价偏高'],
    suitableFor: ['只考虑轻量年付并能接受先核对具体流量的读者', '希望保留小额度备用年付入口的用户']
  },
  {
    slug: 'bianyuanjiedian',
    name: '边缘节点',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://wep.edgenovaaff.com/#/?code=mLLL6h6F',
    inviteCode: 'mLLL6h6F',
    couponCode: 'xk808',
    lineType: 'IPLC / VLESS 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，聚焦常规 120GB 月付与 45GB 年付。',
    summary: '边缘节点归属第 10 至第 20 名持久化随机分组，归档参考资料收录 2 档套餐：标准月付 120GB（¥22）与年付 45GB/月（¥98）。公开参数标注 IPLC / VLESS 专线，并保留参考优惠码 xk808。',
    highlights: ['保留月付与年付双基础选项，便于低复杂度对比', '归档参考优惠码 xk808 可在下单前确认适用性'],
    considerations: ['年付每月 45GB 配额低于同价位常见的 60GB 水平', '未提供大流量月付梯度或不限时买断流量包'],
    suitableFor: ['月均流量在 45GB–120GB 的轻度常规用户', '关注基础 VLESS 专线选项的比价访客']
  },
  {
    slug: 'feiv',
    name: '飞V',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://5qf0zkp6ut.flyvttt.sbs/#/?code=gpjPGyNB',
    inviteCode: 'gpjPGyNB',
    couponCode: null,
    lineType: 'IEPL / BGP 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，月付梯度延伸至 800GB 并附带买断包。',
    summary: '飞V 归属第 10 至第 20 名持久化随机分组，归档参考资料共 4 档套餐：月付 150GB（¥25）、进阶 380GB（¥50）、高端 800GB（¥110）以及一次性不限时 130GB（¥189）。标注 IEPL / BGP 专线及 VLESS 协议。',
    highlights: ['进阶 380GB（¥50）折合参考单价 ¥0.132/GB，处于中大流量优势区间', '最高提供 800GB 月付档，另有 130GB 买断包可选'],
    considerations: ['当前归档资料无年付特惠小包且暂无公开优惠码', '未公开独立官网与第三方实测测速数据'],
    suitableFor: ['月均消耗 300GB–800GB 的中重度用户', '偏好按月续费或大额度买断备用的用户']
  },
  {
    slug: 'sujie',
    name: '速界',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://pygllc.speedworldaff.cc/#/?code=kcoensXG',
    inviteCode: 'kcoensXG',
    couponCode: 'sujie888',
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，主打极简月付 150GB 与 70GB/月年付。',
    summary: '速界归属第 10 至第 20 名持久化随机分组，归档参考资料包含 2 档方案：极速版 150GB 月付（¥25）与年付 70GB/月（¥90，全年合计 840GB）。资料标注 IEPL / IPLC 专线、VLESS 协议及参考优惠码 sujie888。',
    highlights: ['年付 70GB/月仅 ¥90，在 20 家归档年付中单位流量参考单价极具竞争力（¥0.107/GB）', '附有参考优惠码 sujie888 方便核验当期活动'],
    considerations: ['未列出 150GB 以上高流量月付档或不限时包', '公开测速、并发设备数与退款政策尚未验证'],
    suitableFor: ['注重年付每 GB 成本且每月约需 70GB 的用户', '喜欢精简套餐结构的轻中度读者']
  },
  {
    slug: 'yinxingren',
    name: '隐形人',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://rfadteb.invisibleattt.sbs/#/?code=eoNgb3g7',
    inviteCode: 'eoNgb3g7',
    couponCode: null,
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS'],
    positioning: '第 10–20 名持久化顺位成员，覆盖 144GB/360GB 月付、年付与不限时包。',
    summary: '隐形人归属第 10 至第 20 名持久化随机分组，归档参考资料包含 4 档套餐：月付 144GB（¥24）、黄金 360GB（¥48）、年付轻量 80GB/月（¥109）与一次性不限时 160GB（¥229）。标注 IEPL / IPLC 专线及 VLESS 协议。',
    highlights: ['三种计费周期齐全（月付、年付、一次性买断 160GB）', '黄金 360GB 月付折合参考单价 ¥0.133/GB，年付档月配额 80GB'],
    considerations: ['暂无公开可用优惠码记录', '缺少独立官网主域与实测速度数据'],
    suitableFor: ['希望在单家品牌内切换月付/年付/买断包的用户', '月流量需求在 144GB–360GB 的常规使用者']
  },
  {
    slug: 'lingdongyun',
    name: '灵动云',
    group: 'rand_10_20',
    officialUrl: null,
    affiliateUrl: 'https://eascaa.lingdongyunttt.homes/#/?code=RpGCuoDH',
    inviteCode: 'RpGCuoDH',
    couponCode: null,
    lineType: 'IEPL / IPLC 专线',
    protocols: ['VLESS', 'Trojan'],
    positioning: '第 10–20 名持久化顺位成员，支持双协议及全年总量/买断组合。',
    summary: '灵动云归属第 10 至第 20 名持久化随机分组，归档参考资料收录 4 档套餐：月付 100GB（¥20）、进阶 300GB（¥50）、年付 70GB/年（¥99，全年共用总量）及一次性不限时 150GB（¥199）。支持 VLESS 与 Trojan 双协议。',
    highlights: ['支持 VLESS 与 Trojan 双协议，客户端选择灵活', '同时提供月付、全年弹性总量包与一次性不限时 150GB 买断包'],
    considerations: ['年付 70GB 为全年共用总量而非每月重置，选购前需留意规则差异', '暂无公开可用优惠码及独立测速成绩'],
    suitableFor: ['需要双协议兼容性与不限时备选包的读者', '常规 100GB–300GB 月度用量用户']
  }
];

// 1. Persisted rankings lock (NEVER overwrite if already exists)
const lockPath = path.join(dataDir, 'rankings.lock.json');
let lock;
if (fs.existsSync(lockPath)) {
  lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  console.log('Keeping existing rankings.lock.json');
} else {
  const r46 = shuffleCrypto(BRAND_MASTER.filter((b) => b.group === 'rand_4_6'));
  const r1020 = shuffleCrypto(BRAND_MASTER.filter((b) => b.group === 'rand_10_20'));
  const bySlug = Object.fromEntries(BRAND_MASTER.map((b) => [b.slug, b]));
  const ordered = [
    { ...bySlug.huanqiuti, rank: 1, rule: 'fixed_rank_1' },
    { ...bySlug.dalaoyun, rank: 2, rule: 'fixed_rank_2' },
    { ...bySlug.yunjiexian, rank: 3, rule: 'fixed_rank_3' },
    ...r46.map((b, i) => ({ ...b, rank: 4 + i, rule: 'persisted_random_4_to_6' })),
    { ...bySlug.shanyue, rank: 7, rule: 'fixed_rank_7' },
    { ...bySlug.jilianyun, rank: 8, rule: 'fixed_rank_8' },
    { ...bySlug.guangsuyun, rank: 9, rule: 'fixed_rank_9' },
    ...r1020.map((b, i) => ({ ...b, rank: 10 + i, rule: 'persisted_random_10_to_20' }))
  ];
  lock = {
    schemaVersion: '1.0.0',
    siteDomain: 'https://jichangss2027.top/',
    lockedAt: '2026-12-20T00:00:00+08:00',
    policyNote: '环球梯/大佬云/云界线固定第1-3名，闪跃/极连云/光速云固定第7-9名；第4-6名与第10-20名使用加密随机一次性生成并持久化锁定。',
    entries: ordered.map((e) => ({ rank: e.rank, slug: e.slug, name: e.name, rule: e.rule }))
  };
  fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n', 'utf8');
  console.log('Generated fresh rankings.lock.json');
}

const rankMap = Object.fromEntries(lock.entries.map((e) => [e.slug, e]));

// 2. brands.json
const brands = BRAND_MASTER.map((b) => ({
  slug: b.slug,
  name: b.name,
  rank: rankMap[b.slug].rank,
  rankRule: rankMap[b.slug].rule,
  officialUrl: b.officialUrl,
  affiliateUrl: b.affiliateUrl,
  inviteCode: b.inviteCode,
  couponCode: b.couponCode,
  lineType: b.lineType,
  protocols: b.protocols,
  speedTestStatus: '未独立测试',
  streamingStatus: '未独立测试',
  refundPolicyStatus: '未公开',
  deviceLimitStatus: '未公开',
  summary: b.summary,
  positioning: b.positioning,
  highlights: b.highlights,
  considerations: b.considerations,
  suitableFor: b.suitableFor,
  lastVerifiedAt: '2026-12-20',
  sourcePeriod: '2026-12'
})).sort((a, b) => a.rank - b.rank);

fs.writeFileSync(path.join(dataDir, 'brands.json'), JSON.stringify(brands, null, 2) + '\n', 'utf8');

// 3. plans.json (Huanqiuti read directly from huanqiuti-ssot.json!)
const hqt = JSON.parse(fs.readFileSync(path.join(dataDir, 'huanqiuti-ssot.json'), 'utf8'));
const round4 = (n) => Math.round(n * 10000) / 10000;
const round2 = (n) => Math.round(n * 100) / 100;

function mkPlan(brandSlug, brandName, id, name, cycle, priceCny, quotaGb, quotaRule, resetNote) {
  let annualTotalGb = null;
  let effectiveMonthlyCny = null;
  let unitCostCnyPerGb;
  if (cycle === 'monthly') {
    effectiveMonthlyCny = priceCny;
    unitCostCnyPerGb = round4(priceCny / quotaGb);
  } else if (cycle === 'annual' && quotaRule === 'monthly_reset') {
    annualTotalGb = quotaGb * 12;
    effectiveMonthlyCny = round2(priceCny / 12);
    unitCostCnyPerGb = round4(priceCny / annualTotalGb);
  } else if (cycle === 'custom' && quotaRule === 'annual_pool') {
    annualTotalGb = quotaGb;
    effectiveMonthlyCny = round2(priceCny / 12);
    unitCostCnyPerGb = round4(priceCny / quotaGb);
  } else {
    unitCostCnyPerGb = round4(priceCny / quotaGb);
  }
  return {
    id,
    brandSlug,
    brandName,
    name,
    cycle,
    priceCny,
    quotaGb,
    quotaRule,
    annualTotalGb,
    effectiveMonthlyCny,
    unitCostCnyPerGb,
    resetNote,
    status: 'active',
    sourcePeriod: '2026-12'
  };
}

const otherPlans = [
  // 大佬云 (7)
  mkPlan('dalaoyun', '大佬云', 'dly-annual-60', '年付活动包 60GB/月', 'annual', 96, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  mkPlan('dalaoyun', '大佬云', 'dly-m-100', '月付 100GB', 'monthly', 19.99, 100, 'monthly_reset', '按月续费 · 每月重计 100GB'),
  mkPlan('dalaoyun', '大佬云', 'dly-m-150', '进阶 150GB', 'monthly', 25, 150, 'monthly_reset', '按月续费 · 每月重计 150GB'),
  mkPlan('dalaoyun', '大佬云', 'dly-m-300', '凌云·基础版 300GB', 'monthly', 43, 300, 'monthly_reset', '按月续费 · 每月重计 300GB'),
  mkPlan('dalaoyun', '大佬云', 'dly-m-600', '御云·高级版 600GB', 'monthly', 73, 600, 'monthly_reset', '按月续费 · 每月重计 600GB'),
  mkPlan('dalaoyun', '大佬云', 'dly-ot-78', '闲云·随心包 78GB', 'onetime', 99, 78, 'never_reset', '一次性买断 · 不清零'),
  mkPlan('dalaoyun', '大佬云', 'dly-ot-160', '悠云·长享包 160GB', 'onetime', 199, 160, 'never_reset', '一次性买断 · 不清零'),
  // 云界线 (2)
  mkPlan('yunjiexian', '云界线', 'yjx-m-150', '月付 150GB', 'monthly', 22, 150, 'monthly_reset', '按月续费 · 每月重计 150GB'),
  mkPlan('yunjiexian', '云界线', 'yjx-a-60', '年付特惠 60GB/月', 'annual', 96, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  // 榴莲云 (5)
  mkPlan('liulianyun', '榴莲云', 'lly-a-60', '榴莲包·年付特惠版 60GB/月', 'annual', 96, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  mkPlan('liulianyun', '榴莲云', 'lly-m-140', '轻享包 140GB', 'monthly', 24, 140, 'monthly_reset', '按月续费 · 每月重计 140GB'),
  mkPlan('liulianyun', '榴莲云', 'lly-m-260', '畅享包 260GB', 'monthly', 40, 260, 'monthly_reset', '按月续费 · 每月重计 260GB'),
  mkPlan('liulianyun', '榴莲云', 'lly-m-420', '尊享包 420GB', 'monthly', 60, 420, 'monthly_reset', '按月续费 · 每月重计 420GB'),
  mkPlan('liulianyun', '榴莲云', 'lly-m-750', '榴莲王 750GB', 'monthly', 100, 750, 'monthly_reset', '按月续费 · 每月重计 750GB'),
  // 闪电鼠 (4)
  mkPlan('shandianshu', '闪电鼠', 'sds-a-60', '限时钜惠小包 60GB/月', 'annual', 96, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  mkPlan('shandianshu', '闪电鼠', 'sds-m-120', '闪电鼠·轻快版 120GB', 'monthly', 22, 120, 'monthly_reset', '按月续费 · 每月重计 120GB'),
  mkPlan('shandianshu', '闪电鼠', 'sds-m-250', '闪电鼠·疾速版 250GB', 'monthly', 40, 250, 'monthly_reset', '按月续费 · 每月重计 250GB'),
  mkPlan('shandianshu', '闪电鼠', 'sds-m-500', '闪电鼠·雷霆版 500GB', 'monthly', 70, 500, 'monthly_reset', '按月续费 · 每月重计 500GB'),
  // 神行加速 (4)
  mkPlan('shenxingjiasu', '神行加速', 'sx-a-60', '神行·年付特惠版 60GB/月', 'annual', 96, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  mkPlan('shenxingjiasu', '神行加速', 'sx-m-120', '神行·尝鲜包 120GB', 'monthly', 23, 120, 'monthly_reset', '按月续费 · 每月重计 120GB'),
  mkPlan('shenxingjiasu', '神行加速', 'sx-m-260', '神行·基础包 260GB', 'monthly', 40, 260, 'monthly_reset', '按月续费 · 每月重计 260GB'),
  mkPlan('shenxingjiasu', '神行加速', 'sx-m-520', '神行·尊享包 520GB', 'monthly', 72, 520, 'monthly_reset', '按月续费 · 每月重计 520GB'),
  // 闪跃 (6)
  mkPlan('shanyue', '闪跃', 'sy-m-5', '微光 Mini 5GB', 'monthly', 8, 5, 'monthly_reset', '按月续费 · 每月重计 5GB'),
  mkPlan('shanyue', '闪跃', 'sy-m-150', '闪动 Flicker 150GB', 'monthly', 24, 150, 'monthly_reset', '按月续费 · 每月重计 150GB'),
  mkPlan('shanyue', '闪跃', 'sy-m-300', '飞跃 Leap 300GB', 'monthly', 44, 300, 'monthly_reset', '按月续费 · 每月重计 300GB'),
  mkPlan('shanyue', '闪跃', 'sy-m-600', '瞬移 Teleport 600GB', 'monthly', 84, 600, 'monthly_reset', '按月续费 · 每月重计 600GB'),
  mkPlan('shanyue', '闪跃', 'sy-c-1024', '跃迁 Warp 1TB（全年总量）', 'custom', 134, 1024, 'annual_pool', '年付 · 全年共用 1024GB 弹性总量'),
  mkPlan('shanyue', '闪跃', 'sy-a-60', '闪跃年付版 60GB/月', 'annual', 96, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  // 极连云 (3)
  mkPlan('jilianyun', '极连云', 'jly-m-60', '轻量月付 60GB', 'monthly', 9.9, 60, 'monthly_reset', '按月续费 · 每月重计 60GB'),
  mkPlan('jilianyun', '极连云', 'jly-m-100', '标准月付 100GB', 'monthly', 18, 100, 'monthly_reset', '按月续费 · 每月重计 100GB'),
  mkPlan('jilianyun', '极连云', 'jly-m-200', '进阶 200GB', 'monthly', 30.5, 200, 'monthly_reset', '按月续费 · 每月重计 200GB'),
  // 光速云 (3)
  mkPlan('guangsuyun', '光速云', 'gsy-m-100', '入门月付 100GB', 'monthly', 18, 100, 'monthly_reset', '按月续费 · 每月重计 100GB'),
  mkPlan('guangsuyun', '光速云', 'gsy-m-200', '进阶月付 200GB', 'monthly', 28, 200, 'monthly_reset', '按月续费 · 每月重计 200GB'),
  mkPlan('guangsuyun', '光速云', 'gsy-a-60', '年付特惠 60GB/月', 'annual', 96, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  // 光年梯 (3)
  mkPlan('guangnianti', '光年梯', 'gnt-m-110', '入门月付 110GB', 'monthly', 18, 110, 'monthly_reset', '按月续费 · 每月重计 110GB'),
  mkPlan('guangnianti', '光年梯', 'gnt-m-220', '晋级 220GB', 'monthly', 34, 220, 'monthly_reset', '按月续费 · 每月重计 220GB'),
  mkPlan('guangnianti', '光年梯', 'gnt-a-50', '年付 50GB/月', 'annual', 89, 50, 'monthly_reset', '按年续费 · 每月重计 50GB（全年 600GB）'),
  // 梯子云 (4)
  mkPlan('tiziyun', '梯子云', 'tzy-m-125', '月付 125GB', 'monthly', 25, 125, 'monthly_reset', '按月续费 · 每月重计 125GB'),
  mkPlan('tiziyun', '梯子云', 'tzy-m-350', '中阶 350GB', 'monthly', 60, 350, 'monthly_reset', '按月续费 · 每月重计 350GB'),
  mkPlan('tiziyun', '梯子云', 'tzy-a-60', '年付保活 60GB/月', 'annual', 89, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  mkPlan('tiziyun', '梯子云', 'tzy-ot-120', '一次性不限时流量包 120GB', 'onetime', 169, 120, 'never_reset', '一次性买断 · 不清零'),
  // 可信云 (2)
  mkPlan('kexinyun', '可信云', 'kxy-m-150', '基础版 150GB', 'monthly', 25, 150, 'monthly_reset', '按月续费 · 每月重计 150GB'),
  mkPlan('kexinyun', '可信云', 'kxy-a-60', '年费礼包 60GB/月', 'annual', 96, 60, 'monthly_reset', '按年续费 · 每月重计 60GB（全年 720GB）'),
  // 浪网 (4)
  mkPlan('langwang', '浪网', 'lw-m-150', '月付 150GB', 'monthly', 30, 150, 'monthly_reset', '按月续费 · 每月重计 150GB'),
  mkPlan('langwang', '浪网', 'lw-m-400', '进阶 400GB', 'monthly', 70, 400, 'monthly_reset', '按月续费 · 每月重计 400GB'),
  mkPlan('langwang', '浪网', 'lw-a-80', '年付标准 80GB/月', 'annual', 119, 80, 'monthly_reset', '按年续费 · 每月重计 80GB（全年 960GB）'),
  mkPlan('langwang', '浪网', 'lw-ot-180', '一次性不限时流量包 180GB', 'onetime', 239, 180, 'never_reset', '一次性买断 · 不清零'),
  // 暮光加速 (4)
  mkPlan('muguangjiasu', '暮光加速', 'mg-m-120', '月付 120GB', 'monthly', 20, 120, 'monthly_reset', '按月续费 · 每月重计 120GB'),
  mkPlan('muguangjiasu', '暮光加速', 'mg-m-300', '标准 300GB', 'monthly', 40, 300, 'monthly_reset', '按月续费 · 每月重计 300GB'),
  mkPlan('muguangjiasu', '暮光加速', 'mg-c-70', '年付轻量 70GB/年（全年总量）', 'custom', 109, 70, 'annual_pool', '年付 · 全年共用 70GB 弹性总量'),
  mkPlan('muguangjiasu', '暮光加速', 'mg-ot-150', '一次性不限时流量包 150GB', 'onetime', 219, 150, 'never_reset', '一次性买断 · 不清零'),
  // 快狸 (1)
  mkPlan('kuaili', '快狸', 'kl-a-30', '年付 30~50GB/月', 'annual', 120, 30, 'monthly_reset', '按年续费 · 每月重计 30–50GB（按 30GB 下限折算）'),
  // 边缘节点 (2)
  mkPlan('bianyuanjiedian', '边缘节点', 'by-m-120', '标准 120GB', 'monthly', 22, 120, 'monthly_reset', '按月续费 · 每月重计 120GB'),
  mkPlan('bianyuanjiedian', '边缘节点', 'by-a-45', '年付 45GB/月', 'annual', 98, 45, 'monthly_reset', '按年续费 · 每月重计 45GB（全年 540GB）'),
  // 飞V (4)
  mkPlan('feiv', '飞V', 'fv-m-150', '月付 150GB', 'monthly', 25, 150, 'monthly_reset', '按月续费 · 每月重计 150GB'),
  mkPlan('feiv', '飞V', 'fv-m-380', '进阶 380GB', 'monthly', 50, 380, 'monthly_reset', '按月续费 · 每月重计 380GB'),
  mkPlan('feiv', '飞V', 'fv-m-800', '高端 800GB', 'monthly', 110, 800, 'monthly_reset', '按月续费 · 每月重计 800GB'),
  mkPlan('feiv', '飞V', 'fv-ot-130', '一次性不限时流量包 130GB', 'onetime', 189, 130, 'never_reset', '一次性买断 · 不清零'),
  // 速界 (2)
  mkPlan('sujie', '速界', 'sj-m-150', '极速版 150GB', 'monthly', 25, 150, 'monthly_reset', '按月续费 · 每月重计 150GB'),
  mkPlan('sujie', '速界', 'sj-a-70', '年付 70GB/月', 'annual', 90, 70, 'monthly_reset', '按年续费 · 每月重计 70GB（全年 840GB）'),
  // 隐形人 (4)
  mkPlan('yinxingren', '隐形人', 'yxr-m-144', '月付 144GB', 'monthly', 24, 144, 'monthly_reset', '按月续费 · 每月重计 144GB'),
  mkPlan('yinxingren', '隐形人', 'yxr-m-360', '黄金 360GB', 'monthly', 48, 360, 'monthly_reset', '按月续费 · 每月重计 360GB'),
  mkPlan('yinxingren', '隐形人', 'yxr-a-80', '年付轻量 80GB/月', 'annual', 109, 80, 'monthly_reset', '按年续费 · 每月重计 80GB（全年 960GB）'),
  mkPlan('yinxingren', '隐形人', 'yxr-ot-160', '一次性不限时流量包 160GB', 'onetime', 229, 160, 'never_reset', '一次性买断 · 不清零'),
  // 灵动云 (4)
  mkPlan('lingdongyun', '灵动云', 'ldy-m-100', '月付 100GB', 'monthly', 20, 100, 'monthly_reset', '按月续费 · 每月重计 100GB'),
  mkPlan('lingdongyun', '灵动云', 'ldy-m-300', '进阶 300GB', 'monthly', 50, 300, 'monthly_reset', '按月续费 · 每月重计 300GB'),
  mkPlan('lingdongyun', '灵动云', 'ldy-c-70', '年付 70GB/年（全年总量）', 'custom', 99, 70, 'annual_pool', '年付 · 全年共用 70GB 弹性总量'),
  mkPlan('lingdongyun', '灵动云', 'ldy-ot-150', '一次性不限时流量包 150GB', 'onetime', 199, 150, 'never_reset', '一次性买断 · 不清零')
];

const hqtPlans = hqt.plans.map((p) => ({
  id: p.id,
  brandSlug: hqt.brandSlug,
  brandName: hqt.brandName,
  name: p.name,
  cycle: p.cycle,
  priceCny: p.priceCny,
  quotaGb: p.quotaGb,
  quotaRule: p.quotaRule,
  annualTotalGb: p.annualTotalGb,
  effectiveMonthlyCny: p.effectiveMonthlyCny,
  unitCostCnyPerGb: p.unitCostCnyPerGb,
  resetNote: p.resetNote,
  status: p.status,
  sourcePeriod: p.sourcePeriod
}));

const allPlans = [...hqtPlans, ...otherPlans];
if (allPlans.length !== 78) {
  throw new Error(`Plan count mismatch: expected 78, got ${allPlans.length}`);
}
fs.writeFileSync(path.join(dataDir, 'plans.json'), JSON.stringify(allPlans, null, 2) + '\n', 'utf8');

// 4. articles-plan.json (200 unique planned topics: 20 + 20 + 100 + 60)
const planItems = [];
let nextId = 1;
const usedSlugs = new Set();
const usedTitles = new Set();
const addPlan = (batch, pillar, slug, title, mainKeyword, searchIntent) => {
  if (usedSlugs.has(slug) || usedTitles.has(title)) {
    throw new Error(`Duplicate plan item: ${slug} / ${title}`);
  }
  usedSlugs.add(slug);
  usedTitles.add(title);
  planItems.push({
    id: nextId++,
    batch,
    pillar,
    slug,
    title,
    mainKeyword,
    searchIntent,
    targetFaqCount: 10,
    status: 'planned'
  });
};

// Batch 1 (TASK 02-01): 20 deep brand dossiers
for (const b of brands) {
  addPlan(
    'TASK 02-01',
    'brand-review',
    `brand-dossier-${b.slug}-2027`,
    `${b.name} 2027 套餐结构、协议参数与选购边界解析`,
    `${b.name} 机场评测 2027`,
    `评估 ${b.name} 的计费梯度、单位流量成本及适用人群`
  );
}

// Batch 2 (TASK 02-02): 20 core comparison & pricing decision guides
const batch2Defs = [
  ['comparison', 'top-entry-monthly-under-25-2027', '月付 25 元以内机场套餐横评：流量配额与重置规则对照', '便宜月付机场推荐 2027', '筛选预算在 25 元以内且口径清晰的月付选项'],
  ['pricing', 'annual-96-cny-packages-audit-2027', '百元内年付机场套餐盘点：每月重置与全年总量如何区分', '年付机场推荐 2027', '核对 89–98 元年付档位的实际年总流量与折合单价'],
  ['pricing', 'onetime-never-expire-traffic-packs-2027', '一次性不限时流量包汇总：低频备用场景的回本测算', '不限时机场流量包 2027', '对比所有含买断不限时包的品牌与每 GB 单价'],
  ['pricing', 'unit-cost-per-gb-benchmark-2027', '78 档参考套餐每 GB 单价阶梯图谱与计算口径说明', '机场单GB价格对比', '用统一公式折算月付/年付/不限时包的真实每 GB 成本'],
  ['comparison', 'huanqiuti-vs-dalaoyun-plans-2027', '环球梯与大佬云套餐梯度对照：月付及不限时包结构差异', '环球梯 大佬云 对比', '对比第 1 与第 2 顺位品牌在档位密度和单价上的差异'],
  ['comparison', 'huanqiuti-vs-yunjiexian-structure-2027', '环球梯与云界线对比：十档全覆盖与双档精简模式分析', '环球梯 云界线 对比', '比较全档位矩阵与极简两档方案的适用人群'],
  ['comparison', 'dual-protocol-vless-trojan-brands-2027', '同时标注 VLESS 与 Trojan 双协议的机场清单与兼容考量', '双协议机场推荐', '聚焦极连云、浪网与灵动云的协议覆盖特点'],
  ['comparison', 'heavy-traffic-over-500gb-monthly-2027', '月均 500GB 以上大流量套餐横向筛选与单价边界', '大流量机场推荐 2027', '对比 500GB–1200GB 高档位月付的价格与重置说明'],
  ['comparison', 'midrange-250-to-420gb-comparison-2027', '250GB–420GB 中档月付对照：常见主力档位性价比检视', '中档流量机场对比', '分析主力人群高频选择的 250–420GB 区间差异'],
  ['comparison', 'brands-with-coupon-codes-index-2027', '附带公开参考优惠码的机场档案汇总与下单核验步骤', '机场优惠码汇总 2027', '集中核查 14 个带码品牌的原始参数与使用注意'],
  ['comparison', 'backup-airport-pairing-strategy-2027', '主力月付与低频备用组合策略：避免单一节点失效断连', '主力备用机场搭配', '说明按年保活与不限时包搭配月付的成本结构'],
  ['comparison', 'student-budget-under-10-monthly-2027', '折合月均 10 元以内方案检视：学生与轻度用户选购要点', '学生机场推荐 2027', '筛查所有折合月均不超过 10 元的年付与极轻月付档位'],
  ['comparison', 'shenxing-liulian-shandian-group-2027', '神行加速、榴莲云与闪电鼠横向对照：第 4–6 顺位套餐拆解', '神行加速 榴莲云 闪电鼠 对比', '对比三家同组品牌在月付档位与优惠码上的差别'],
  ['comparison', 'shanyue-warp-vs-monthly-plans-2027', '全年 1TB 弹性总量包与按月重置 100GB 对比：峰谷用量决策', '弹性流量池机场', '解析年度总量池对比常规月重置的利弊边界'],
  ['comparison', 'jilianyun-guangsuyun-entry-2027', '极连云与光速云入门月付对比：低门槛与双协议 vs 独立官网', '极连云 光速云 对比', '从月付门槛、协议与官网记录维度对照第 8 与第 9 名'],
  ['comparison', 'flyv-vs-yinxingren-pricing-2027', '飞V与隐形人参数对比：大流量阶梯与不限时买断包差异', '飞V 隐形人 对比', '聚焦两家多档位品牌的中高流量和买断单价'],
  ['comparison', 'muguang-vs-lingdongyun-annual-pool-2027', '暮光加速与灵动云对照：全年共用 70GB 口径与月付差异', '暮光加速 灵动云 对比', '剖析两家全年弹性总量包的计费细节'],
  ['comparison', 'sujie-vs-guangnianti-annual-2027', '速界与光年梯年付对比：70GB/月 vs 50GB/月单价差额', '速界 光年梯 对比', '量化比较百元内两档轻量年付的年度总流量'],
  ['comparison', 'langwang-vs-tiziyun-backup-2027', '浪网与梯子云买断流量包比较：180GB 与 120GB 适用场景', '浪网 梯子云 对比', '衡量大容量不限时包与低价年付保活的选择逻辑'],
  ['risk-guide', 'how-to-read-airport-pricing-traps-2027', '机场标价阅读避坑清单：区分月付均价、年付总额与流量倍率', '机场套餐避坑 2027', '识别常见标价口径误区与未公开售后条款风险']
];
for (const [pillar, slug, title, kw, intent] of batch2Defs) {
  addPlan('TASK 02-02', pillar, slug, title, kw, intent);
}

// Batch 3 (TASK 02-03): 100 unique client, protocol, scenario & troubleshooting articles
const clients = [
  ['clash-verge-rev', 'Clash Verge Rev', 'Windows 与桌面端'],
  ['mihomo-party', 'Mihomo 内核与 GUI', '跨平台桌面端'],
  ['flclash', 'FlClash', 'Android 与桌面端'],
  ['v2rayn', 'v2rayN', 'Windows 系统'],
  ['v2rayng', 'v2rayNG', 'Android 手机'],
  ['shadowrocket', 'Shadowrocket（小火箭）', 'iOS 与 iPadOS'],
  ['stash', 'Stash', 'iOS 与 macOS'],
  ['surge-ios-mac', 'Surge', 'macOS 与 iOS'],
  ['quantumult-x', 'Quantumult X', 'iOS 生态'],
  ['sing-box-cli', 'sing-box', '多平台核心'],
  ['hiddify-next', 'Hiddify', '跨平台客户端'],
  ['karing-app', 'Karing', '跨平台新手端'],
  ['openclash-router', 'OpenClash', 'OpenWrt 路由器'],
  ['clash-mi', 'Clash Mi', '移动端 Mihomo'],
  ['nekobox-desktop', 'NekoBox', '桌面与安卓端']
];
for (const [cs, cname, plat] of clients) {
  addPlan('TASK 02-03', 'client-guide', `client-${cs}-import-2027`, `${cname} 订阅导入与基础配置参考（${plat}）`, `${cname} 教程`, `指导用户完成 ${cname} 订阅链接导入与基础验证`);
  addPlan('TASK 02-03', 'client-guide', `client-${cs}-rules-dns-2027`, `${cname} 分流规则、TUN 与 DNS 配置要点`, `${cname} 分流 DNS`, `解释 ${cname} 下规则分流与 DNS 防泄漏设置`);
}
// 30 added so far in Batch 3; add 70 more across protocols, scenarios, troubleshooting, and risk
const protoTopics = [
  ['iepl-entry-architecture', 'IEPL 国际以太网专线入口架构与普通公网中转区别', 'IEPL 专线原理'],
  ['iplc-point-to-point', 'IPLC 点对点内网专线概念、成本来源与适用判断', 'IPLC 专线解析'],
  ['bgp-multi-line-exit', 'BGP 多线接入在跨境中转环节中的实际作用边界', 'BGP 线路作用'],
  ['direct-vs-relay-routes', '直连节点与中转线路在延迟波动和抗干扰上的差异', '直连 中转 区别'],
  ['native-ip-vs-broadcast', '原生 IP、广播 IP 与机房住宅标签的常见辨析', '原生 IP 区别'],
  ['dedicated-ip-scenarios', '独享 IP 适用场景评估：是否值得为独立出口付费', '独享 IP 机场'],
  ['vless-vision-xtls', 'VLESS 协议与 XTLS-Vision 传输特征技术通解', 'VLESS Vision 原理'],
  ['vless-reality-basics', 'REALITY 伪装握手机制原理与客户端版本兼容门槛', 'VLESS REALITY 教程'],
  ['trojan-tls-overview', 'Trojan 基于 TLS 封装的协议特性与常见端口特征', 'Trojan 协议说明'],
  ['shadowsocks-2022-notes', 'Shadowsocks 与 SS-2022 AEAD 加密演进及兼容提示', 'SS 2022 协议'],
  ['hysteria2-udp-congestion', 'Hysteria 2 基于 QUIC/UDP 的拥塞控制与限速特征', 'Hysteria 2 原理'],
  ['tuic-v5-comparison', 'TUIC 与 Hysteria 2 在弱网移动环境下的机制比较', 'TUIC Hysteria 2'],
  ['traffic-multiplier-math', '机场节点流量倍率计算公式：0.5x、1x、2x 与实际耗量', '流量倍率计算'],
  ['peak-hour-latency-jitter', '晚高峰测速为何关注抖动与丢包率而不止峰值带宽', '晚高峰 丢包 抖动'],
  ['hk-jp-sg-us-node-guide', '香港、日本、新加坡与美国节点地理位置与用途匹配', '节点地区选择'],
  ['fake-ip-vs-redir-host', 'Fake-IP 与 Redir-Host DNS 模式差异及兼容影响', 'Fake-IP 原理'],
  ['ipv6-leak-prevention', '双栈网络下 IPv6 流量旁路原因与客户端拦截思路', 'IPv6 泄漏防护'],
  ['webrtc-browser-exposure', '浏览器 WebRTC 本地地址暴露机制与检查步骤', 'WebRTC 检查'],
  ['tls-fingerprint-utls', 'uTLS 指纹模拟参数在客户端配置中的含义说明', 'uTLS 指纹'],
  ['subscription-yaml-vs-uri', 'YAML 订阅配置文件与通用 Base64 节点链接格式区别', '订阅格式区别']
];
for (const [s, t, k] of protoTopics) {
  addPlan('TASK 02-03', 'protocol-line', `proto-${s}`, t, k, `客观解释 ${k} 的技术边界与选购相关性`);
}
// 50 in Batch 3; add 25 scenario guides
const scenarios = [
  ['remote-work-stable', '远程办公与跨国会议对机场线路稳定性的选择指标', '办公机场选择'],
  ['cross-border-ecommerce', '跨境电商多账号运营中的出口 IP 隔离与风险提示', '跨境电商 网络环境'],
  ['ai-tools-chatgpt-notes', '访问 ChatGPT 时常见地区风控因素与网络排障思路', 'ChatGPT 机场选择'],
  ['ai-tools-claude-notes', 'Claude 账号风控敏感场景下出口节点切换注意事项', 'Claude 网络要求'],
  ['ai-tools-gemini-notes', 'Gemini 服务地区可用性与 DNS 分流规则排查要点', 'Gemini 网络配置'],
  ['dev-github-docker', '开发者加速 GitHub、npm 与 Docker 镜像的分流设置', '开发者 代理分流'],
  ['streaming-netflix-tiers', 'Netflix 解锁机制差异：自制剧与非自制剧区域限制', 'Netflix 节点要求'],
  ['streaming-youtube-4k', 'YouTube 4K 播放卡顿排查：码率、单线程与节点负载', 'YouTube 4K 测速方法'],
  ['streaming-disney-region', 'Disney+ 地区内容库差异与节点 IP 归属核查方式', 'Disney+ 解锁说明'],
  ['tiktok-mobile-setup', 'TikTok 移动端访问环境中的 SIM、时区与节点关联因素', 'TikTok 网络环境'],
  ['mobile-cellular-5g', '手机 4G/5G 切换 Wi-Fi 时代理断连与节能保活设置', '手机机场掉线'],
  ['macos-office-battery', 'macOS 笔记本常驻代理客户端的功耗与 TUN 模式取舍', 'macOS 代理耗电'],
  ['windows-corp-vpn-coexist', 'Windows 同时运行办公 VPN 与代理客户端的路由冲突', 'VPN 代理 共存'],
  ['linux-desktop-terminal', 'Linux 桌面与命令行终端环境变量 HTTP/SOCKS 代理配置', 'Linux 终端代理'],
  ['home-multi-device-lan', '家庭多设备共用网络：局域网共享与软路由方案比较', '家庭多设备 代理'],
  ['student-dorm-campus-net', '校园网认证环境下订阅更新与系统代理端口冲突排查', '校园网 代理'],
  ['light-backup-travel', '出差与低频查阅资料场景下的不限时流量包选用指南', '出差 备用机场'],
  ['heavy-video-downloader', '大文件下载与流媒体高用量用户如何控制单 GB 成本', '大流量 省钱策略'],
  ['gaming-proxy-vs-booster', '普通机场节点与专业游戏加速器在 UDP 路由上的差别', '机场 游戏加速器 区别'],
  ['vpn-vs-airport-concept', '商业 VPN 与机场订阅服务在协议、架构和计费上的区别', 'VPN 与机场 区别'],
  ['free-vpn-privacy-risk', '免费 VPN 与免费机场常见商业模式与隐私安全风险', '免费机场 风险'],
  ['paid-vpn-comparison-guide', '付费传统 VPN 与专线机场在灵活性上的适用对比', '付费 VPN 对比'],
  ['ios-multi-app-switch', 'iPhone 在多个代理应用间迁移订阅配置时的注意事项', 'iPhone 机场切换'],
  ['android-work-profile', 'Android 工作资料与分应用代理绕过配置方法', 'Android 分应用代理'],
  ['router-guest-bypass', '家庭路由器为智能家居设备配置直连白名单思路', '路由器 绕过代理']
];
for (const [s, t, k] of scenarios) {
  addPlan('TASK 02-03', 'scenario', `scenario-${s}`, t, k, `结合真实使用约束指导 ${k} 的决策路径`);
}
// 75 in Batch 3; add 25 troubleshooting guides
const troubleTopics = [
  ['sub-fetch-timeout', '订阅更新超时报错：网络拦截、DNS 与 UA 参数排查', '订阅更新超时'],
  ['sub-parse-yaml-error', '订阅解析失败提示 YAML 格式错误的定位与修正方法', 'YAML 订阅报错'],
  ['node-all-timeout', '客户端全部节点显示超时（Timeout）的系统排查顺序', '全部节点超时'],
  ['system-time-skew', '本地系统时间偏差导致 TLS/VMess/VLESS 握手失败修复', '时间不同步 节点连不上'],
  ['tun-adapter-missing', 'Windows 开启 TUN 模式提示虚拟网卡创建失败处理', 'TUN 模式失败'],
  ['port-7890-occupied', '本地代理端口 7890 被占用导致客户端无法启动解决', '端口被占用 代理'],
  ['browser-err-proxy', '浏览器出现 ERR_PROXY_CONNECTION_FAILED 残留代理清理', 'ERR_PROXY_CONNECTION_FAILED'],
  ['dns-pollution-leak', '启用代理后仍发生国内/海外 DNS 解析异常排查清单', 'DNS 泄漏排查'],
  ['ssl-cert-mismatch', '访问海外网站提示 SSL 证书不信任的可能原因与处理', 'SSL 证书异常'],
  ['wechat-lan-slowdown', '开启全局代理导致微信、网盘或内网服务变慢的分流修正', '代理 国内软件变慢'],
  ['ios-vpn-disconnect', 'iOS 锁屏后 Shadowrocket/Stash 自动断开原因梳理', 'iOS 代理锁屏断开'],
  ['android-battery-kill', 'Android 后台杀进程导致代理中断的保活设置参考', '安卓 代理后台被杀'],
  ['macos-helper-permission', 'macOS 授权代理辅助服务失败与系统扩展清理步骤', 'macOS 辅助服务失败'],
  ['udp-voice-call-fail', '语音通话或远程桌面卡顿：检查 UDP 转发与分流规则', '代理 UDP 故障'],
  ['speed-slow-single-node', '单节点突然降速而测速正常时的本地链路瓶颈检查', '机场突然变慢'],
  ['github-git-push-fail', 'Git Push 与 SSH 连接无法走代理时的配置修正方法', 'Git 代理配置'],
  ['npm-pip-cert-proxy', 'npm、pip 等包管理器在代理环境下连接超时排查', 'npm 代理超时'],
  ['steam-store-region-err', '游戏平台商店加载异常与直连规则排除排查', '游戏平台 分流异常'],
  ['sub-convert-risk', '使用第三方在线订阅转换服务的隐私风险与替代方式', '订阅转换 安全风险'],
  ['domain-blocked-login', '机场后台官网临时打不开时的官方通知核实渠道', '机场官网打不开'],
  ['quota-burn-fast', '流量消耗异常偏快：检查后台更新、倍率节点与循环重试', '机场流量跑太快'],
  ['rule-set-update-fail', '分流规则集（Rule Provider）下载失败导致启动报错处理', '规则集更新失败'],
  ['win-proxy-reset-cmd', '异常退出客户端后 Windows 系统代理未关闭快速恢复', '系统代理 恢复'],
  ['quic-http3-interference', '部分网络对 HTTP/3 QUIC 限速引起网页白屏的关闭方案', 'QUIC 白屏 排查'],
  ['clash-core-crash', '内核进程意外崩溃时的日志抓取与最小配置回滚流程', 'Clash 内核崩溃']
];
for (const [s, t, k] of troubleTopics) {
  addPlan('TASK 02-03', 'troubleshooting', `trouble-${s}`, t, k, `定位并解决 ${k} 问题，附检查步骤与回滚思路`);
}

// Batch 4 (TASK 02-04): 60 remaining articles (risk governance, deeper comparisons, client version audits, FAQ deep dives)
const batch4Defs = [];
const pairs = [
  ['huanqiuti', 'shandianshu'], ['huanqiuti', 'liulianyun'], ['huanqiuti', 'shenxingjiasu'],
  ['huanqiuti', 'shanyue'], ['huanqiuti', 'jilianyun'], ['huanqiuti', 'guangsuyun'],
  ['dalaoyun', 'yunjiexian'], ['dalaoyun', 'liulianyun'], ['dalaoyun', 'shandianshu'],
  ['dalaoyun', 'shenxingjiasu'], ['dalaoyun', 'shanyue'], ['dalaoyun', 'jilianyun'],
  ['yunjiexian', 'shanyue'], ['yunjiexian', 'jilianyun'], ['yunjiexian', 'guangsuyun'],
  ['liulianyun', 'shenxingjiasu'], ['liulianyun', 'shandianshu'], ['shenxingjiasu', 'shandianshu'],
  ['shanyue', 'jilianyun'], ['shanyue', 'guangsuyun'], ['jilianyun', 'guangnianti'],
  ['guangsuyun', 'guangnianti'], ['tiziyun', 'kexinyun'], ['tiziyun', 'muguangjiasu'],
  ['kexinyun', 'bianyuanjiedian'], ['langwang', 'yinxingren'], ['feiv', 'dalaoyun'],
  ['feiv', 'liulianyun'], ['sujie', 'tiziyun'], ['lingdongyun', 'langwang']
];
const brandBySlug = Object.fromEntries(brands.map((b) => [b.slug, b]));
for (const [a, b] of pairs) {
  const ba = brandBySlug[a];
  const bb = brandBySlug[b];
  batch4Defs.push([
    'comparison',
    `vs-${a}-${b}-2027`,
    `${ba.name} vs ${bb.name}：套餐价格、流量重置与协议差异对照`,
    `${ba.name} ${bb.name} 对比`,
    `在统一参数表口径下对照 ${ba.name} 与 ${bb.name}`
  ]);
}
const extraRisk = [
  ['runaway-early-signals', '机场异常运营常见前置信号辨析：区分维护公告与失联风险', '机场跑路预警'],
  ['refund-policy-reading', '购买前核对机场退款条款与工单响应边界的实用清单', '机场退款政策'],
  ['long-term-sub-risk', '年付低价诱惑与短期月付试错的风险收益平衡分析', '年付机场风险'],
  ['fake-speedtest-identify', '识别失真测速截图的五个维度：时间、地区、节点与单线程', '虚假测速识别'],
  ['privacy-log-policy', '代理服务商无日志声明与订阅链接保密的现实边界', '机场隐私保护'],
  ['subscription-leak-actions', '订阅链接疑似泄露后的重置密钥与设备清理操作步骤', '订阅泄露处理'],
  ['airport-shutdown-migrate', '原有服务停止运营后的账单留证与平滑迁移选购步骤', '机场替代 平替'],
  ['pricing-change-history', '建立个人套餐价格快照记录以对比续费涨幅与缩水', '机场涨价追踪'],
  ['payment-channel-caution', '不同支付方式下的资金隐私与纠纷处理限制提示', '机场支付安全'],
  ['client-supply-chain-safety', '从官方开源仓库下载客户端并校验 SHA-256 哈希步骤', '客户端安全校验'],
  ['node-region-latency-method', '自建标准测速流程记录延迟、抖动与晚高峰丢包样本', '机场测速方法'],
  ['speed-unit-mbps-mbs', 'Mbps 与 MB/s 换算误差及套餐带宽上限标注解释', '带宽单位换算'],
  ['multi-device-concurrency', '同时在线设备数与并发连接限制对家庭用户的影响', '机场多设备限制'],
  ['ip-change-account-safety', '频繁切换跨国出口 IP 对邮件与社交账号风控的影响', '出口 IP 切换'],
  ['browser-extension-vs-tun', '浏览器代理插件、系统代理与全局 TUN 三层接管范围对比', '系统代理 TUN 区别'],
  ['split-tunnel-china-sites', '避免国内高频域名绕行海外节点的分流规则维护思路', '国内直连分流'],
  ['adblock-dns-conflict', '去广告 DNS 规则与正常网站加载失败的冲突定位方法', '去广告 DNS 冲突'],
  ['doh-dot-doq-basics', 'DoH、DoT 与 DoQ 加密 DNS 协议差异及配置参考', 'DoH DoT 区别'],
  ['ntp-time-sync-fix', 'Windows 与 macOS 自动校时异常排查与备用 NTP 设置', 'NTP 校时修复'],
  ['ipv4-only-vs-dual-stack', '仅 IPv4 出口与双栈环境在实际访问中的兼容性差异', '双栈 IPv4 IPv6'],
  ['annual-quota-carryover', '按月重置套餐剩余流量为何不滚存与如何估算月度需求', '流量清零规则'],
  ['budget-ladder-selection', '按月度预算 10、20、40、70 元分层建立个人筛选表', '机场预算筛选'],
  ['coupon-validity-check', '验证机场优惠码是否叠加活动价及续费是否同价的方法', '机场优惠码注意'],
  ['official-domain-verify', '如何区分推广跳转页与无参主域名并核验收藏地址', '机场官网辨别'],
  ['client-migration-backup', '重装系统或更换手机前导出代理规则与配置的备份清单', '客户端配置备份'],
  ['home-nas-proxy-design', 'NAS 设备单独配置容器代理而非全局路由器的隔离方案', 'NAS 代理配置'],
  ['remote-ssh-bypass', '开发机使用 SSH 与远程桌面时避免代理劫持的排除项', 'SSH 绕过代理'],
  ['streaming-dns-unlock', '流媒体解锁测试维度说明：为什么单次截图不代表长期可用', '流媒体解锁说明'],
  ['support-ticket-etiquette', '提交节点异常工单时应附带的最小诊断信息模板', '节点反馈模板'],
  ['annual-review-audit-2027', '2027 年度机场订阅复盘框架：续费、降档与更换决策表', '机场年度复盘']
];
for (const [s, t, k] of extraRisk) {
  batch4Defs.push(['risk-guide', `topic-${s}`, t, k, `帮助用户建立对 ${k} 的客观判断框架`]);
}
for (const [pillar, slug, title, kw, intent] of batch4Defs) {
  addPlan('TASK 02-04', pillar, slug, title, kw, intent);
}

if (planItems.length !== 200) {
  throw new Error(`articles-plan count mismatch: expected 200, got ${planItems.length}`);
}
const batchCounts = planItems.reduce((acc, item) => {
  acc[item.batch] = (acc[item.batch] || 0) + 1;
  return acc;
}, {});
console.log('Batch counts:', batchCounts);
fs.writeFileSync(path.join(dataDir, 'articles-plan.json'), JSON.stringify(planItems, null, 2) + '\n', 'utf8');
console.log(`Wrote brands.json (${brands.length}), plans.json (${allPlans.length}), articles-plan.json (${planItems.length})`);
