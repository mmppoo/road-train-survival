// 《这车我改定了》v10.0 大世界编年史 × 全阶段全球短波聊天 × 深度NPC对话树 × 极寒五大副本
// 全部内容强联动世界状态标记（worldFlags）、当前天数/战区/载具/势力声望，打造 100h+ 连贯沉浸大世界！

import { SCENE_ASSETS } from './catalog.js?v=110';

// ==========================================
// 1. 完整大世界编年史时间线（从灾变前 D1 到 极夜终局 & 无尽深渊）
// ==========================================
export const WORLD_CHRONICLE = [
  {
    id: 'chr_d1', minDay: 1, phase: 'prep', era: '灾变前第 1-3 天 · 寒潮前兆',
    title: '北极冷核异动与「赤道方舟」密令',
    tempTag: '16℃ → 4℃',
    broadcast: '【国家气象台蓝色预警】受罕见北极极涡南下影响，未来一周我国北方将出现历史级强降温，请市民备好保暖衣物。',
    secretArchive: '绝密背景：真正的元凶并非自然寒潮，而是极地高空「北极冷核计划」实验失控。极少数权贵已在南方赤道带秘密建成「一号热能方舟」，并封锁了真实降温曲线。只有带着上一世黑匣子记忆重生的你，知道第 8 天零点电网将彻底冻崩。',
    banner: SCENE_ASSETS.supermarket,
  },
  {
    id: 'chr_d4', minDay: 4, phase: 'prep', era: '灾变前第 4-7 天 · 全城恐慌抢购潮',
    title: '物价暴涨、燃油限购与暗流涌动',
    tempTag: '2℃ → -8℃',
    broadcast: '【应急广播】受物流结冰影响，全市商超生鲜与柴油出现临时抢购，请勿轻信“零下六十度末日”网络谣言。',
    secretArchive: '银行系统开始出现大额提现排队，城郊汽修厂与五金城挤满了连夜加装柴暖和雪地胎的先知者。北方大型物流车队开始秘密集结——日后称霸冰原的「北方铁道商盟」雏形已现。',
    banner: SCENE_ASSETS.gasStation,
  },
  {
    id: 'chr_d8', minDay: 8, phase: 'highway', era: '第 8-13 天 · 大断电与冰封死城',
    title: '零点全城电网崩塌 · 冰封纪元元年',
    tempTag: '-42℃',
    broadcast: '【残存短波】全城变电站爆裂！手机基站已全部失联，仅剩车载短波电台可用！纸币和电子余额彻底归零，柴油、罐头、抗生素成为新货币！',
    secretArchive: '第一战区「冰封死城高架」瞬间沦为钢铁坟场。未能提前装好柴暖或未备足防冻柴油的车辆在 48 小时内成片熄火。只有真正改好车的幸存者才能杀出城区，踏上 1,000km 南下赤道方舟的血路。',
    banner: SCENE_ASSETS.zoneCity,
  },
  {
    id: 'chr_d14', minDay: 14, phase: 'highway', era: '第 14-19 天 · 冻雨封桥与势力割据',
    title: '跨江冰桥封锁线与 0714 防空洞秘闻',
    tempTag: '-52℃',
    broadcast: '【铁道商盟公频】跨江冰桥已被重装掠夺者与失控军工防卫机甲封锁！单车切勿硬闯，建议组队或先探查桥北 0714 军工防空洞补足军火！',
    secretArchive: '旧时代军工残部退守跨江要塞，与北方商盟、黑市财团三足鼎立。沿途开始出现旧世遗留的防卫机甲与冻土掠夺帮，你在前七天结下的恩怨与招募的专家开始改变你的命运轨迹。',
    banner: SCENE_ASSETS.zoneBridge,
  },
  {
    id: 'chr_d20', minDay: 20, phase: 'highway', era: '第 20-29 天 · 零下六十度大筛选',
    title: '极寒杀戮线：普通柴油全线挂蜡',
    tempTag: '-62℃',
    broadcast: '【幸存者求救频段】-60℃ 寒潮压境！没装驻车柴暖和雪地悬架的车队正在大批掉队……谁有多余防冻柴油？我拿金条换！',
    secretArchive: '极寒催化了第一批适应零下六十度的「冻土变异兽群」，它们胸口凝结出散发生物热能的活体晶核——这正是人类基因进化与末日科技飞跃的双刃剑。',
    banner: SCENE_ASSETS.monMutant,
  },
  {
    id: 'chr_d30', minDay: 30, phase: 'highway', era: '第 30-41 天 · 酸雨重工走廊',
    title: '731 化工厂泄漏与腐蚀酸雪',
    tempTag: '-54℃ · 强酸腐蚀',
    broadcast: '【黑市加密台】第三战区化工厂冷却塔炸裂，强酸雨雪正大面积腐蚀车漆与底盘！没有复合防爆装甲别往 731 化工母厂深处钻！',
    secretArchive: '酸雨区是黑市财团「鸦爷」与废土拍卖会的大本营，也是前世仇敌林薇薇、富二代周豪最后盘踞的修罗场。同时，旧世基因学者林博士正藏在冷库中研究极寒共生血清。',
    banner: SCENE_ASSETS.zoneAcid,
  },
  {
    id: 'chr_d42', minDay: 42, phase: 'highway', era: '第 42-54 天 · 暗红血雾禁区',
    title: '9901 气象实验塔与幕后黑手曝光',
    tempTag: '-60℃ · 精神污染',
    broadcast: '【神秘截获密电】警告！600km 以南出现暗红色气象诱导血雾，指南针失灵、幻听频发！直插云霄的 9901 实验塔正是人工抽取热量的源头！',
    secretArchive: '当年批准「北极冷核计划」的方舟议会高层企图借极寒清洗旧世界并垄断赤道热能。如果你在前面故事链中集齐了冷核频段与 9901 密钥，就能在此夺取铁证与高空轨道炮支援！',
    banner: SCENE_ASSETS.zoneBlood,
  },
  {
    id: 'chr_d55', minDay: 55, phase: 'highway', era: '第 55-67 天 · 太阳磁暴与终局前夜',
    title: '强地磁暴停摆 · 柴油重装封神',
    tempTag: '-65℃ · EMP磁暴',
    broadcast: '【军工残部通告】太阳强地磁暴横扫全球！未加装法拉第护罩的精密电子车大面积死机！距离南方一号赤道方舟已不足两百公里！',
    secretArchive: '方舟议会派出绝密「黑手套刺杀装甲团」封锁最后百公里峡谷，誓要拦截一切携带气象武器罪证的公路列车。所有前期积攒的势力声望、专家羁绊与 T3 终极车魂，将在此迎来总决战！',
    banner: SCENE_ASSETS.zoneGate,
  },
  {
    id: 'chr_d68', minDay: 68, phase: 'highway', era: '第 68 天+ · 极夜永冻与无尽深渊',
    title: '太阳沉没 · 冲破方舟驶入无尽极夜',
    tempTag: '-72℃ · 永夜纪元',
    broadcast: '【赤道一号方舟灯塔】太阳已彻底沉入地平线，唯有方舟地热核心仍在燃烧！但方舟之外的极夜深渊中，仍埋藏着「零号方舟遗迹」与旧时代最后的秘密……',
    secretArchive: '冲破 1,000km 只是序幕！开启「无尽极夜远征」并征服五大极寒副本的炼狱难度与灾变 10 级，方能揭开轮回黑匣子的终极奥秘，成为真正的冰原陆地主宰！',
    banner: SCENE_ASSETS.bg_home_cover_hero || SCENE_ASSETS.homeHero,
  },
];

// ==========================================
// 2. 全阶段动态适配「全球短波聊天频道」消息库 + 可互动帖子
// ==========================================
export const GLOBAL_CHAT_STAGES = {
  prep_early: [
    { sender: '城东外卖小哥', tag: '本地群', text: '天气预报说明天骤降 12 度，超市泡面都快被抢光了，至于吗？' },
    { sender: '二手车老陈', tag: '车友群', text: '怪事！这两天一堆人疯了一样问我收五菱、皮卡和旧房车，还非要加装驻车柴暖！' },
    { sender: '气象局实习生', tag: '匿名帖', text: '别外传……我们机房北极冷核云图全紫了，内部领导全在悄悄买飞赤道的机票！' },
    { sender: '囤货狂人阿伟', tag: '实拍', text: '刚从仓储超市拉了三车真空酱牛肉和负 35 号柴油，楼下大伯笑我神经病，等下周看谁哭！' },
    { sender: '急诊室苏医生', tag: '医院前线', text: '药房的抗生素、冻伤膏和退烧药快断货了，真怕来大寒潮，有条件赶紧备两盒。' },
  ],
  prep_panic: [
    { sender: '加油站夜班老张', tag: '现场播报', text: '城郊油站排了三公里长龙！负 35 号防冻柴油半小时前涨价 30%，再不来真没油了！' },
    { sender: '汽配城老板', tag: '急单', text: '工位全满！装雪地钉胎和驻车柴暖排队排到后天，现结现金的优先进车间！' },
    { sender: '金融街老王', tag: '爆料', text: '好几家银行大额取现要预约了，听说有人直接刷爆所有信用卡去 4S 店全款提越野车！' },
    { sender: '北方物流车队', tag: '商盟雏形', text: '全城货运急单运费翻三倍！有大货舱的兄弟抓紧跑两趟，够你直接换台硬派车！' },
    { sender: '匿名预言家', tag: '置顶警报', text: '记住我的话：第 8 天零点全城电网必崩！没装柴暖的铁皮车就是移动冰棺！' },
  ],
  zone1: [
    { sender: '冰封高架幸存者', tag: '紧急求救', text: '停电了！手机全没信号了！室外 -42℃ 我的电车趴窝在三环高架上，谁能拉我一把！' },
    { sender: '老王的武装五菱', tag: '公路频道', text: '哈哈哈前天笑我焊铁皮的邻居全冻僵在楼道里！兄弟们把车焊硬点，前面地下冷链枢纽有成吨冻肉！' },
    { sender: '北方铁道商盟·陆沉', tag: '官方广播', text: '商盟已沿南下高速设立流动补给点，接受废铁、药品与黄金易物，纸币概不接收！' },
    { sender: '极寒拾荒客', tag: '目击报告', text: '卧槽！前面加油站废墟里钻出一群发蓝光的变异冰狼，普通撞角根本撞不死，得用铝热燃烧弹！' },
    { sender: '汽修老周', tag: '频道提醒', text: '新手别超载！货舱塞爆油耗飙升 25%，跑两步没油了在零下四十度直接变冰棍！' },
  ],
  zone2: [
    { sender: '深圳陈工', tag: '绝密遗言', text: '跨江桥北头【0714 军工防空洞】门禁密码就是 0714！里面全是大把军工芯片和空投钥匙！' },
    { sender: '林姐医疗队', tag: '广播', text: '跨江冰桥上冻雨太狠，低趴超跑没改雪地悬架千万别硬冲，底盘托底直接报废！' },
    { sender: '旧世军工·雷震', tag: '军方频道', text: '桥头防卫机甲因磁暴失控敌我不分！进防空洞副本前务必手搓 EMP 脉冲雷破它们的能量护盾！' },
    { sender: '阿强的核能大巴', tag: '炫耀', text: '刚把温室车和医疗舱紧挨着挂上，触发了【生机循环】羁绊！车里 +22℃ 天天吃新鲜蔬菜！' },
    { sender: '逃亡卡车司机', tag: '警报', text: '桥南头盘踞着一伙重装掠夺者，听说带头的是个开炫彩豪车的富二代，见人就抢！' },
  ],
  zone3: [
    { sender: '渝州老赵', tag: '黑市警告', text: '酸雨区黑市拍卖会二楼穿黑衣服的是托儿！抬到 25 废铁直接撒手坑死他！' },
    { sender: '黑市鸦爷', tag: '加密广播', text: '731 酸雨化工母厂深处藏着能永久加战力的变异母核，胆子大的车队尽管来【副本】里拿命换！' },
    { sender: '港岛阿杰', tag: '六驱长龙', text: '这强酸雪腐蚀太猛了，刚在废土工坊焊了双层防爆装甲才顶住，准备突破 T2 分支重装！' },
    { sender: '基因学者林博士', tag: '微弱信号', text: '如果有人带着第一战区的纯净活体晶核，请务必到酸雨地下冷库找我，我有逆转极寒的血清！' },
    { sender: '铁道商盟哨兵', tag: '通告', text: '商盟声望达到 30 的尊贵盟友，在全冰原五大废土商店一律享永久 8 折！' },
  ],
  zone4: [
    { sender: '北境孤狼', tag: '血雾前线', text: '进入 600km 暗红血雾了！车灯照不出五米，全靠车顶紫外强光阵列才看清那些漂浮的寒渊怪谈！' },
    { sender: '武器师沈秋', tag: '加密频段', text: '9901 气象实验塔就在血雾核心！谁手里有 9901 密钥和冷核磁盘，攻进实验塔副本就能揭穿灭世真相！' },
    { sender: '方舟外围哨站', tag: '警告', text: '检测到未授权车辆携带气象塔机密数据！方舟议会已派出「黑手套刺杀装甲团」全面封锁 900km 峡谷！' },
    { sender: '幸存者领袖·林清', tag: '全频动员', text: '兄弟们！别让议会黑手套把真相埋进雪里！只要有人冲进赤道方舟广播铁证，全人类就有救了！' },
    { sender: '矿山大亨', tag: 'T3巨兽', text: '终于把卡特彼勒巨兽突破到 T3 终极车魂形态了！四节满星车厢挂满，准备硬刚极夜永冻！' },
  ],
  zone5: [
    { sender: '赤道一号方舟塔台', tag: '全频灯塔', text: '这里是南方一号赤道热能方舟！外围气温已跌破 -72℃，地热巨门仅为拥有 1000km 通行战力的强者开启！' },
    { sender: '无尽远征先驱', tag: '深渊信号', text: '我已经冲破 1,000km 进入无尽极夜深渊！250km 一座环带霸主，还有【零号方舟遗迹】5层团本掉海量钻石和蓝图！' },
    { sender: '旧世军工·雷震', tag: '最高致敬', text: '太阳磁暴已毁掉九成电子车，能开到这里的全是真正靠双手焊出来的钢铁传奇！' },
    { sender: '黑市鸦爷', tag: '终极悬赏', text: '谁能打通炼狱难度五大副本、征服灾变 10 级，整个废土地下暗网奉你为新世之主！' },
  ],
};

// 可在「全球短波频道」中直接点击互动的实时世界事件帖！
export const GLOBAL_CHAT_INTERACTIVE = [
  {
    id: 'gci_prep_tip', phase: 'prep', sender: '城郊冷库调度员', tag: '限时急单',
    text: '【急转】老板跑路前留了半车冷冻真空牛肉和两桶防冻油，谁现在给 ¥3,500 现金直接拉走！（不耗时间！）',
    btnLabel: '¥3,500 秒收', costType: 'cash', cost: 3500,
    reward: { food: 7, fuel: 14 },
    resultText: '你在短波群里秒速截胡这批冷库尾货！口粮 +7 天、柴油 +14L！',
  },
  {
    id: 'gci_prep_bunker', phase: 'prep', sender: '退役工程兵老赵', tag: '绝密图纸',
    text: '【内部消息】谁愿意赞助 ¥4,000 给我买两箱降压药，我把城南 0714 军工防空洞的真实门禁密码发给你！',
    btnLabel: '¥4,000 换密码', costType: 'cash', cost: 4000,
    reward: { intel: 'bunker_0714', repSurvivor: 8 },
    resultText: '老赵发来加密短信：0714 防空洞密码永久写入黑匣子！进【0714防空洞副本】可免战直穿防爆门！',
  },
  {
    id: 'gci_hw_sos', phase: 'highway', minKm: 20, sender: '暴雪被困母女车', tag: '全频SOS',
    text: '【求救】我们被困在冰坡没油了，谁能空投 10L 柴油救命？车里有老伴留下的 2 块足金金条和 1 枚军工芯片全部相赠！',
    btnLabel: '支援 10L 油', costType: 'fuel', cost: 10,
    reward: { goldLoot: 2, techChips: 1, repSurvivor: 12, morale: 10 },
    resultText: '你绕道送去 10L 防冻柴油，全频幸存者为你刷屏致敬！黄金 +2、军工芯片 +1、自由幸存者声望 +12！',
  },
  {
    id: 'gci_hw_swap', phase: 'highway', minKm: 100, sender: '北方铁道商盟巡逻车', tag: '频道易物',
    text: '【商盟调拨】前线修桥急缺特种废铁！用 18 废铁即可换 28L 负 50 号抗冻柴油 + 1 把军用空投钥匙！',
    btnLabel: '18废铁换油+钥匙', costType: 'scrap', cost: 18,
    reward: { fuel: 28, supplyKeys: 1, repCaravan: 10 },
    resultText: '铁道商盟无人机完成交接！柴油 +28L、军用空投钥匙 +1、商盟声望 +10！',
  },
  {
    id: 'gci_hw_crystal', phase: 'highway', minKm: 280, sender: '黑市财团·鸦爷', tag: '加密收购',
    text: '【高价悬赏】急收 2 块黄金换 3 颗纯净【变异晶核】+ 2 枚【铝热燃烧弹】，打通 731 化工母厂副本必备！',
    btnLabel: '2黄金换晶核弹药', costType: 'goldLoot', cost: 2,
    reward: { bioCrystals: 3, item: { id: 'it_thermite', qty: 2 }, repSyndicate: 10 },
    resultText: '鸦爷的走私雪地摩托准时送达！变异晶核 +3、铝热燃烧弹 ×2、黑市声望 +10！',
  },
  {
    id: 'gci_hw_tower', phase: 'highway', minKm: 520, sender: '气象局匿名逃亡者', tag: '终极密档',
    text: '【绝密交易】拿 2 颗军工芯片换【9901 气象实验塔门禁密钥】与 1 把绝密黑盒钥匙，彻底揭穿方舟议会阴谋！',
    btnLabel: '2芯片换9901密钥', costType: 'techChips', cost: 2,
    reward: { intel: 'tower_9901', blackboxKeys: 1, repMilitary: 12 },
    resultText: '获得门禁密钥【9901】与绝密黑盒钥匙 ×1！攻打【9901气象实验塔副本】与主线将触发完美破解！',
  },
];

// ==========================================
// 3. 深度多阶段 NPC 聊天与支线交互系统（5 车组专家 + 4 势力首领）
// ==========================================
export const FACTION_LEADERS = [
  {
    id: 'npc_luchen', factionId: 'caravan', name: '陆沉', role: '北方铁道商盟 · 大掌柜',
    portrait: SCENE_ASSETS.shopCaravan,
    stageGreetings: {
      prep: '“现在趁早囤负 35 号柴油和压缩牛肉吧，等第 8 天断电，我手里的商队会掌控整条南下商路。”',
      zone1: '“冰封死城只是开胃菜！多帮商盟运货攒够 30 声望，全废土五大商店给你永久打 8 折。”',
      zone2: '“跨江冰桥上掠夺者猖獗，顺便替我打探一下 0714 防空洞的库存，商盟绝不亏待你。”',
      zone3: '“酸雨走廊黑市水深得很，二楼坐着的托儿坑了不少愣头青，别被鸦爷那帮人宰了。”',
      zone4: '“冲进血雾禁区的车队百不存一！只要你能打通商路，赤道方舟里我给你留首席商会席位。”',
      zone5: '“你真开到了极夜永冻……整个冰原商盟都在传颂你的陆地长龙！”',
    },
    topics: [
      { id: 't_world', label: '打听当前战区商路与物价情报', reward: { scrap: 8 }, repDelta: 4, text: '陆沉摊开极寒商路图：“前方的废弃油库和流浪商队每逢商队大集全线 8 折，手里多余的废铁和药材别贱卖，换柴油和黄金最划算。”（废铁 +8，商盟声望 +4）' },
      { id: 't_dungeon', label: '询问【冰封冷链枢纽】与【0714防空洞】攻略', reward: { fuel: 10 }, repDelta: 4, text: '陆沉压低声音：“冷链枢纽底层 Boss 弱火，带铝热燃烧弹秒破它！0714 防空洞里全是机械炮蛛，没 EMP 雷就靠 0714 密码走通风管道绕开！”（赠送柴油 +10L，商盟声望 +4）' },
      { id: 't_deal', label: '申请商盟特派补给（需商盟声望 ≥ 20）', reqRep: { caravan: 20 }, reward: { fuel: 22, goldLoot: 2 }, repDelta: 2, text: '陆沉豪爽拍桌：“自家大掌柜客气什么！来人，给兄弟加满 22L 抗冻柴油，再塞两块商盟信物金条！”（柴油 +22L，黄金 +2）' },
    ],
  },
  {
    id: 'npc_leizhen', factionId: 'military', name: '雷震', role: '旧世军工残部 · 铁血指挥官',
    portrait: SCENE_ASSETS.shopArms,
    stageGreetings: {
      prep: '“和平年代不许私改武器，但你先把车架加固、把重型牵引方口装好——第 8 天之后，火炮和装甲才是硬道理！”',
      zone1: '“死城里的暴走铲雪机甲本来是我们的救灾装备，磁暴让它们疯了，用电磁脉冲武器教它们做人！”',
      zone2: '“0714 防空洞是我们撤离前封存的军火库！你有密码的话直接拿走里面的军工芯片，别留给掠夺者！”',
      zone3: '“731 化工厂的酸雨和变异母皇太危险，我们净化分队损失惨重，需要你这样的重装列车支援！”',
      zone4: '“9901 气象实验塔就是方舟议会瞒天过海的罪证！拿下实验塔副本，我率军工残部为你开路！”',
      zone5: '“太阳磁暴过后，只有你这台重装钢铁巨兽还完好无损！向你致敬，铁血指挥官！”',
    },
    topics: [
      { id: 't_world', label: '追问「北极冷核计划」军方内幕', reward: { techChips: 1 }, repDelta: 4, text: '雷震脸色铁青：“高层骗我们说冷核计划是用来调节气候的，结果他们故意引爆极寒清洗旧城！这块军工芯片你收好，用来造你的 T3 终极车魂！”（军工芯片 +1，军工声望 +4）' },
      { id: 't_tactics', label: '请教四大怪物谱系克制与打断重击要领', reward: { item: { id: 'it_emp', qty: 1 } }, repDelta: 4, text: '雷震拍了拍装甲板：“记住！敌人头顶亮起【蓄力重击】红警时，立刻按【破冰冲撞】打断它，既免伤又能给对方挂上 +35% 易伤破绽！这枚 EMP 脉冲雷送你防身！”（EMP 脉冲雷 ×1，军工声望 +4）' },
      { id: 't_armory', label: '调拨军工重火弹药箱（需军工声望 ≥ 20）', reqRep: { military: 20 }, reward: { item: { id: 'it_ap_shell', qty: 2 }, scrap: 24 }, repDelta: 2, text: '雷震直接下令开库：“你是军工残部最信任的战友！高爆穿甲弹两发、特种装甲钢 24 份全部装车！”（穿甲弹 ×2，废铁 +24）' },
    ],
  },
  {
    id: 'npc_linqing', factionId: 'survivor', name: '林清', role: '冰原自由幸存者 · 守望领袖',
    portrait: SCENE_ASSETS.loc_oasis_camp || SCENE_ASSETS.oasisCamp,
    stageGreetings: {
      prep: '“超市和医院的老人孩子最先扛不住寒潮，如果你有余力，末日路上遇到幸存者避难站请拉一把。”',
      zone1: '“谢谢你没像掠夺者那样见人就抢。只要你在全球频道响应求救，沿途难民都会为你指明安全近路。”',
      zone2: '“听说你车上带着老周？冰桥妇幼避难站还关着不少孩子，我们的侦察兵正在拼死寻找小禾！”',
      zone3: '“酸雨摧毁了三个避难营地，很多人开始动摇了……你的列车灯塔是我们活下去的信念。”',
      zone4: '“血雾让人发疯，幸好你带回了希望的消息！千万小心议会黑手套，他们不会放过说真话的人。”',
      zone5: '“赤道方舟的灯光就在前方！无论你选择入主方舟还是继续挺进极夜深渊，自由幸存者永远追随你！”',
    },
    topics: [
      { id: 't_world', label: '了解各地避难所现状与隐秘近路', reward: { food: 4, morale: 8 }, repDelta: 5, text: '林清为你端来一碗热土豆汤：“难民们沿着高速标记了所有避风驿站，避风点既能烤火休整还能避开普通匪帮——但守关 Boss 的封锁线必须硬打过去！”（口粮 +4 天，士气 +8，幸存者声望 +5）' },
      { id: 't_beacon', label: '共享医疗与御寒经验', reward: { med: 2 }, repDelta: 4, text: '林清递来两盒急救药：“记住零下五十度一定要装驻车柴暖，一旦车内跌破零度，人会持续失温掉血掉士气！”（药品 +2，幸存者声望 +4）' },
      { id: 't_rally', label: '领取幸存者众筹补给（需幸存者声望 ≥ 20）', reqRep: { survivor: 20 }, reward: { food: 8, med: 2, supplyKeys: 1 }, repDelta: 2, text: '避难站众人纷纷塞来省下的牛肉干和一把捡来的军用空投钥匙：“英雄，替我们冲进赤道方舟！”（口粮 +8，药品 +2，空投钥匙 +1）' },
    ],
  },
  {
    id: 'npc_yaye', factionId: 'syndicate', name: '鸦爷', role: '废土黑市财团 · 暗网中间人',
    portrait: SCENE_ASSETS.crateBlackbox,
    stageGreetings: {
      prep: '“嘿嘿，前七天趁金融网没崩赶紧套现买豪车或者存进离岸信托——只要熬过第 8 天，那笔钱就能跨世滚雪球！”',
      zone1: '“死城里最值钱的不是废铁，是黄金和绝密黑盒！跟我混黑市，你提兰博超跑和矿山巨兽的速度快三倍！”',
      zone2: '“听说你在打听 0714 防空洞和零号方舟？有黄金的话，暗网里连方舟议会的底裤都能买到。”',
      zone3: '“欢迎来到酸雨区黑市大本营！二楼拍卖会玩的就是心跳，只要你眼神够毒，连托儿都能反手坑杀！”',
      zone4: '“9901 实验塔里的黑匣子值连城！你要是打通实验塔副本，我拿神话级线索和你换！”',
      zone5: '“能把车开进零号方舟遗迹的狠人，整个废土暗网已经把你列为 SSS 级传奇车主！”',
    },
    topics: [
      { id: 't_world', label: '套取黑市跨世暗账与黄金暴利秘籍', reward: { goldLoot: 1 }, repDelta: 4, text: '鸦爷晃了晃手指上的金戒：“每块末日黄金结算都能折算成下一世的高额启动暗账！再配上鉴宝估价眼或黑匣典当行，三世之内你就能全款提走卡特彼勒矿山巨兽！”（黄金 +1，黑市声望 +4）' },
      { id: 't_auction', label: '打探酸雨黑市二楼拍卖托儿底细', reward: { intel: 'auction_scam' }, repDelta: 4, text: '鸦爷嗤笑一声：“看你小子顺眼，透露个内部消息——二楼穿黑大衣的瘦猴是拍卖行雇的托儿，下次遇到拍卖会直接把暗号亮出来坑死他！”（永久获得黑匣情报【拍卖托儿底细】，黑市声望 +4）' },
      { id: 't_vault', label: '开启黑市暗网分红（需黑市声望 ≥ 20）', reqRep: { syndicate: 20 }, reward: { goldLoot: 3, blackboxKeys: 1 }, repDelta: 2, text: '鸦爷随手丢来一袋金条和一把黑漆漆的绝密黑盒钥匙：“合作愉快，新晋冰原大鳄！”（黄金 +3，绝密黑盒钥匙 +1）' },
    ],
  },
];

// ==========================================
// 4. 极寒五大深度多层副本（多房间探索 + 情报/故事链捷径 + 搜打撤风险博弈 + 3 阶难度！）
// ==========================================
export const DUNGEON_DIFFICULTIES = [
  { tier: 1, name: '普通探索', powerMult: 1.0,  rewardMult: 1.0,  badge: 'T1 普通', color: '#38bdf8' },
  { tier: 2, name: '困难清剿', powerMult: 1.55, rewardMult: 1.8,  badge: 'T2 困难', color: '#f59e0b' },
  { tier: 3, name: '炼狱绝境', powerMult: 2.35, rewardMult: 3.1,  badge: 'T3 炼狱', color: '#f43f5e' },
];

export const DUNGEON_CATALOG = [
  {
    id: 'dng_coldchain',
    name: '冰封地下冷链枢纽',
    short: '冷链枢纽',
    zoneReq: 0,
    recommendedPower: 68,
    fuelEntry: 6,
    banner: SCENE_ASSETS.supermarket,
    faction: 'mutant',
    storyLink: '与第一战区「冻土变异起源」及前七天冷库囤货紧密联动',
    dropSummary: '口粮 / 废铁 / 变异晶核 / 军用空投钥匙 / 钻石',
    clearReward: { scrap: 35, food: 12, bioCrystals: 2, supplyKeys: 1, bp: 2, diamonds: 25 },
    rooms: [
      {
        title: '第 1 层 · 结冰卸货气闸门',
        banner: SCENE_ASSETS.loc_salvage_depot || SCENE_ASSETS.salvageDepot,
        desc: '厚达半米的黑冰封死了自动化冷库大门，门旁应急配电箱还在滋滋冒着蓝火花。强行破冰会惊动里面的变异冰狼，但也能顺手拆走整排铜缆。',
        choices: [
          { label: '用破冰撞角/钢钎暴力破门，顺手搜刮门口冷柜', tag: '安全推进 · 废铁+12 口粮+4', kind: 'loot', reward: { scrap: 12, food: 4 }, armorDmg: 6 },
          { label: '【机械师/拆解】撬开应急电箱重启液压闸门（无伤潜入！）', tag: '精准解密 · 废铁+16 芯片+1', kind: 'loot', reward: { scrap: 16, techChips: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '第 2 层 · 零下五十度肉类冷藏库',
        banner: SCENE_ASSETS.monMutant,
        desc: '成排冻结的牛肉货架间窜出两头胸口泛着蓝光的【霜爪冷库猎狼】！它们正死守着一台装满军用自热粮与晶核的冷链托盘！',
        choices: [
          { label: '开火清剿冷库变异狼群，搬空军用冷链托盘！', tag: '副本精英战 · 爆晶核与口粮', kind: 'combat', enemyName: '霜爪冷库猎狼群', faction: 'mutant', power: 62, isBoss: false, reward: { food: 8, bioCrystals: 2, scrap: 14 } },
          { label: '丢出诱饵从通风检修道绕过去（避战直奔底层）', tag: '潜行绕过 · 耗口粮 2 天', kind: 'bypass', costFood: 2, reward: { scrap: 8 } },
        ],
      },
      {
        title: '第 3 层 · 中央氨冷机房（关底 Boss）',
        banner: SCENE_ASSETS.monMutant,
        desc: '整座冷链枢纽的绝对霸主——身披厚冰甲的巨型变异体【极寒屠夫 · 冷链收割者】盘踞在氨气压缩机前！击杀它即可彻底占领整座冷库并解锁高阶困难模式！',
        choices: [
          { label: '全火力强攻关底 Boss「极寒屠夫 · 冷链收割者」！', tag: '副本关底 Boss · 爆钥匙+晶核+钻石', kind: 'combat', enemyName: '极寒屠夫 · 冷链收割者', faction: 'mutant', power: 78, isBoss: true, reward: { bioCrystals: 2, goldLoot: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_bunker0714',
    name: '0714 旧世军工防空洞',
    short: '0714防空洞',
    zoneReq: 180,
    recommendedPower: 138,
    fuelEntry: 8,
    banner: SCENE_ASSETS.zoneBridge,
    faction: 'mech',
    storyLink: '与深圳陈工遗言、老赵密码【0714】及军工残部故事链深度联动！',
    dropSummary: '军工芯片 / 穿甲弹 / EMP雷 / 绝密黑盒 / 钻石',
    clearReward: { scrap: 48, techChips: 3, goldLoot: 3, supplyKeys: 2, bp: 4, diamonds: 40 },
    rooms: [
      {
        title: '第 1 层 · 0714 重型防爆密封门',
        banner: SCENE_ASSETS.loc_signal_tower || SCENE_ASSETS.signalTower,
        desc: '厚重的旧世军工防爆门上红灯闪烁，门禁终端要求输入四位战备密码。强行爆破会触发走廊自动机枪哨戒！',
        choices: [
          { label: '【黑匣情报联动】输入密码「0714」无伤开启 VIP 军火通道！', tag: '持有 0714 密码专属捷径 · 芯片+2', kind: 'loot', reqIntel: 'bunker_0714', reward: { techChips: 2, scrap: 20, item: { id: 'it_emp', qty: 1 } }, armorDmg: 0 },
          { label: '硬扛外围警戒机枪强行切开防爆门', tag: '强行破门 · 车甲-14 废铁+18', kind: 'loot', reward: { scrap: 18, fuel: 10 }, armorDmg: 14 },
        ],
      },
      {
        title: '第 2 层 · 失控自动哨戒廊道',
        banner: SCENE_ASSETS.monMech,
        desc: '两台六足军工自动炮蛛从天花板滑轨降下，蓝色激光锁死了你的车头！走廊尽头摆着一排未拆封的军用穿甲弹箱。',
        choices: [
          { label: '正面碾碎自动炮蛛编队，抢空军用弹药架！', tag: '机械系精英战 · 爆芯片+穿甲弹', kind: 'combat', enemyName: '防空洞自动炮蛛编队', faction: 'mech', power: 128, isBoss: false, reward: { techChips: 2, item: { id: 'it_ap_shell', qty: 2 } } },
          { label: '切断配电总闸摸黑穿行（少拿战利品避战）', tag: '避战潜行 · 耗柴油 6L', kind: 'bypass', costFuel: 6, reward: { scrap: 10 } },
        ],
      },
      {
        title: '第 3 层 · 地下战备主库（关底 Boss）',
        banner: SCENE_ASSETS.monMech,
        desc: '旧世防卫核心【铁幕泰坦蛛 · 0714号守卫】激活了重型能量护盾！击毁它，整座军工战备库的绝密芯片与黑盒都将归你所有！',
        choices: [
          { label: '迎战防空洞关底 Boss「铁幕泰坦蛛 · 0714守卫」！', tag: '副本关底 Boss · 爆芯片+黑盒+钻石', kind: 'combat', enemyName: '铁幕泰坦蛛 · 0714守卫', faction: 'mech', power: 152, isBoss: true, reward: { techChips: 3, goldLoot: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_acidplant',
    name: '731 酸雨化工母厂',
    short: '731化工母厂',
    zoneReq: 380,
    recommendedPower: 220,
    fuelEntry: 10,
    banner: SCENE_ASSETS.zoneAcid,
    faction: 'mutant',
    storyLink: '与【极寒变异起源】故事链、林博士基因血清及黑市鸦爷悬赏深度联动！',
    dropSummary: '变异晶核 / 永久战力血清 / 黄金 / 绝密黑盒 / 钻石',
    clearReward: { bioCrystals: 5, goldLoot: 4, scrap: 55, blackboxKeys: 1, bp: 6, diamonds: 55 },
    rooms: [
      {
        title: '第 1 层 · 腐蚀泄压泵房',
        banner: SCENE_ASSETS.zoneAcid,
        desc: '墨绿色强酸蒸汽从破裂的管道狂喷而出，控制室里封存着一箱耐酸特种合金与军用纳米贴片。',
        choices: [
          { label: '冲进酸雾抢出特种合金与纳米速修贴片', tag: '高收益 · 废铁+26 纳米贴片×1', kind: 'loot', reward: { scrap: 26, item: { id: 'it_nanokit', qty: 1 } }, armorDmg: 16 },
          { label: '先关闭泄压阀再稳步推进（装有防爆甲无伤！）', tag: '稳妥排险 · 废铁+18', kind: 'loot', reward: { scrap: 18, fuel: 12 }, armorDmg: 4 },
        ],
      },
      {
        title: '第 2 层 · 地下基因培养舱',
        banner: SCENE_ASSETS.shopBio,
        desc: '整面墙的荧光培养舱碎裂一地，一台完好的离心机里还留着半管未受污染的原始极寒基因原液！',
        choices: [
          { label: '【共生路线联动】提取纯净基因原液注入强化（永久战力+12！）', tag: '故事链强化 · 战力+12 晶核+2', kind: 'loot', reqFlag: 'bio_sample', reward: { permAttack: 12, bioCrystals: 2 }, armorDmg: 0 },
          { label: '强行拆走培养舱全部变异晶核并清剿酸蚀游荡者', tag: '精英战 · 爆晶核×3', kind: 'combat', enemyName: '酸蚀生化游荡群', faction: 'mutant', power: 205, isBoss: false, reward: { bioCrystals: 3, scrap: 24 } },
        ],
      },
      {
        title: '第 3 层 · 强酸反应主炉（关底 Boss）',
        banner: SCENE_ASSETS.monMutant,
        desc: '吞噬了整座化工厂泄漏原液的恐怖巨兽【蚀骨母皇 · 酸骸巨蜥】破炉而出！它周身酸血沸腾，唯有最硬的陆地列车才能将其斩杀！',
        choices: [
          { label: '死战 731 关底 Boss「蚀骨母皇 · 酸骸巨蜥」！', tag: '副本关底 Boss · 爆5晶核+黑盒+钻石', kind: 'combat', enemyName: '蚀骨母皇 · 酸骸巨蜥', faction: 'mutant', power: 238, isBoss: true, reward: { bioCrystals: 4, goldLoot: 4 } },
        ],
      },
    ],
  },
  {
    id: 'dng_weathertower',
    name: '9901 气象武器实验塔',
    short: '9901实验塔',
    zoneReq: 600,
    recommendedPower: 315,
    fuelEntry: 12,
    banner: SCENE_ASSETS.zoneBlood,
    faction: 'eldritch',
    storyLink: '与【气象武器阴谋】4幕主线、9901 密钥及沈秋羁绊深度联动！',
    dropSummary: '气象铁证 / 绝密黑盒 / 芯片+晶核 / 蓝图积分 / 钻石',
    clearReward: { techChips: 5, bioCrystals: 4, goldLoot: 6, blackboxKeys: 1, supplyKeys: 2, bp: 9, diamonds: 75 },
    rooms: [
      {
        title: '第 1 层 · 暗红血雾封锁大厅',
        banner: SCENE_ASSETS.zoneBlood,
        desc: '浓稠如血的电磁诱导雾吞噬了整座高塔底层，耳边不断回荡着冷核共振的诡异低语，大厅闸机需要 9901 密钥。',
        choices: [
          { label: '【9901 密钥联动】直接接管高塔安防，跳过底层守卫直达机房！', tag: '持有 9901 密钥完美破解 · 芯片+3', kind: 'loot', reqIntel: 'tower_9901', reward: { techChips: 3, morale: 15, item: { id: 'it_flare', qty: 2 } }, armorDmg: 0 },
          { label: '迎着血雾强行杀穿寒渊怨灵巡逻队！', tag: '怪谈精英战 · 爆驱动芯片与晶核', kind: 'combat', enemyName: '血雾寒渊巡逻群', faction: 'eldritch', power: 292, isBoss: false, reward: { bioCrystals: 3, techChips: 2 } },
        ],
      },
      {
        title: '第 2 层 · 高空冷核主控机房',
        banner: SCENE_ASSETS.loc_signal_tower || SCENE_ASSETS.signalTower,
        desc: '三排巨型服务器正将赤道以外的热量抽向平流层！你发现了完整的气象武器罪证磁带与备用轨道炮接口！',
        choices: [
          { label: '下载全部气象武器罪证并超频吸收备用军工模块！', tag: '真结局铁证 + 永久战力+16', kind: 'loot', reward: { weatherTruth: true, permAttack: 16, techChips: 2 }, armorDmg: 8 },
          { label: '顺手撬开方舟议会机密金库搬空黄金储备', tag: '暴富 · 黄金+5 柴油+24L', kind: 'loot', reward: { goldLoot: 5, fuel: 24 }, armorDmg: 10 },
        ],
      },
      {
        title: '第 3 层 · 塔顶平流层冷核发射井（关底 Boss）',
        banner: SCENE_ASSETS.monEldritch,
        desc: '由人工冷核与血雾精神场融合诞生的终极诡异体【寒渊投影 · 人工冷核原型机】张开百米冰翼！摧毁它，你将彻底重创幕后黑手！',
        choices: [
          { label: '决战实验塔关底 Boss「寒渊投影 · 冷核原型机」！', tag: '副本关底 Boss · 爆黑盒+9蓝图+75钻', kind: 'combat', enemyName: '寒渊投影 · 冷核原型机', faction: 'eldritch', power: 335, isBoss: true, reward: { techChips: 4, bioCrystals: 4, goldLoot: 5 } },
        ],
      },
    ],
  },
  {
    id: 'dng_arkzero',
    name: '零号方舟 · 极夜深渊遗迹',
    short: '零号方舟遗迹',
    zoneReq: 820,
    recommendedPower: 430,
    fuelEntry: 15,
    banner: SCENE_ASSETS.zoneGate,
    faction: 'human',
    storyLink: '与【零号方舟撤离协议】、【轮回黑匣秘密】与无尽极夜远征终极联动！',
    dropSummary: '海量钻石 / 绝密黑盒×2 / 跨世蓝图积分+15 / 传奇车魂',
    clearReward: { goldLoot: 10, techChips: 6, bioCrystals: 6, blackboxKeys: 2, supplyKeys: 3, bp: 15, diamonds: 120 },
    rooms: [
      {
        title: '第 1 层 · 冰封零号地下航站楼',
        banner: SCENE_ASSETS.zoneGate,
        desc: '这里是最早废弃的「零号方舟」实验基地，雪层下埋着旧时代最顶级的核动力机车残骸与满箱跨世金条。',
        choices: [
          { label: '深度搜刮零号航站楼战备舱，补满油甲再战！', tag: '战前整备 · 柴油+35L 废铁+45 黄金+4', kind: 'loot', reward: { fuel: 35, scrap: 45, goldLoot: 4 }, armorDmg: 0 },
        ],
      },
      {
        title: '第 2 层 · 方舟议会黑手套重装防线',
        banner: SCENE_ASSETS.monBoss,
        desc: '议会最精锐的死忠重装旅封锁了零号核心大厅：“任何闯入零号遗迹窥探轮回真相的人，格杀勿论！”',
        choices: [
          { label: '正面碾碎方舟黑手套禁卫装甲团！', tag: '高难人系团战 · 爆穿甲弹与黄金', kind: 'combat', enemyName: '零号黑手套禁卫团', faction: 'human', power: 398, isBoss: true, reward: { goldLoot: 5, techChips: 3, item: { id: 'it_nanokit', qty: 2 } } },
        ],
      },
      {
        title: '第 3 层 · 失控永冻核反应大厅',
        banner: SCENE_ASSETS.bg_relic_forge || SCENE_ASSETS.relicForge,
        desc: '巨大的球形黑匣子共振阵列正在缓缓旋转——原来你每次死后能够带着记忆与暗账转世回前七天，正是零号方舟量子锚点的产物！',
        choices: [
          { label: '共鸣量子锚点！全车永久战力 +24、护甲上限 +50 并满甲回复！', tag: '轮回真相共鸣 · 永久大幅强化', kind: 'loot', reward: { permAttack: 24, permArmor: 50, fullHeal: true }, armorDmg: 0 },
        ],
      },
      {
        title: '第 4 层 · 零号永冻核心（终极团本 Boss）',
        banner: SCENE_ASSETS.monBoss,
        desc: '守护零号方舟最终真相的超级复合体【方舟旧主 · 零号永冻引擎】苏醒！击碎它，你将在极夜纪元封神并斩获 120 钻石、双绝密黑盒与 15 跨世蓝图积分！',
        choices: [
          { label: '终极一战！轰碎「方舟旧主 · 零号永冻引擎」！', tag: '终极团本 Boss · 120钻+2黑盒+15蓝图', kind: 'combat', enemyName: '方舟旧主 · 零号永冻引擎', faction: 'mech', power: 468, isBoss: true, reward: { goldLoot: 8, techChips: 5, bioCrystals: 5 } },
        ],
      },
    ],
  },
];
