// 《这车我改定了》v11.0 12大跨阶段联通故事链 · 110 幕连贯剧情总库
// 与 storyArcs.js 核心 24 幕无缝衔接，总计 110 幕前后因果联通长剧情，全部写入 worldFlags 与 recentWorldEvents，
// 触发后全球短波频道 NPC 与车组/势力 NPC 均会实时热议你刚刚做出的决定！

import { SCENE_ASSETS } from './catalog.js?v=136';

export const STORY_ARCS_12_META = [
  { id: 'arc_meteor',  name: '主线 · 气象武器阴谋',     stages: 10, desc: '从北极冷核异常到实验塔罪证、轨道炮夺权、议会内鬼审判与极夜天幕逆转' },
  { id: 'arc_zhou',    name: '羁绊 · 老周与小禾寻亲',   stages: 8,  desc: '汽修厂垫药 → 冰桥救小禾 → 隐藏军工车库 → 老周传授终极重甲工艺与方舟团聚' },
  { id: 'arc_grudge',  name: '复仇 · 林薇薇与周豪崩坏', stages: 8,  desc: '前七天结仇 → 第8天断电夜抉择 → 酸雨设伏 → 血雾余党清算与终局跪地求饶' },
  { id: 'arc_bio',     name: '秘辛 · 极寒变异共生起源', stages: 9,  desc: '冰狼母核 → 七号冷库林博士 → 霜骨巨兽驯服/净化 → 人类极寒进化新纪元' },
  { id: 'arc_faction', name: '势力 · 四大阵营冰原争霸', stages: 10, desc: '铁道商盟护镖 → 军工卫星归属 → 酸雨三方会谈 → 方舟席位争夺与冰原联盟总攻' },
  { id: 'arc_loop',    name: '循环 · 黑匣时间之谜', stages: 8,  desc: '上一次暗记 → 红砖水塔密室 → 镜面回声 → 零号量子锚点与时间线真相揭晓' },
  { id: 'arc_arkzero', name: '终章 · 零号方舟撤离协议', stages: 9,  desc: '脱轨零号专列 → 酸雨中继解码 → 零号留守舰队 → 极夜遗迹火种重启' },
  { id: 'arc_smuggler',name: '暗网 · 鸦爷走私帝国契约', stages: 9,  desc: '冰桥密箱 → 酸雨暗网黑卡 → 血雾冰雪金库 → 暗网议会席位与财阀崛起' },
  { id: 'arc_convoy',  name: '奇遇 · 幽灵列车北极号',   stages: 10, desc: '地铁停尸站汽笛 → 跨江冰雾幻影 → 酸雨脱轨车厢 → 血雾列车长日记 → 极夜并轨合体' },
  { id: 'arc_ai',      name: '科技 · 失控寒霜智脑觉醒', stages: 10, desc: '暴走铲雪机甲代码 → 0714服务器对话 → 酸雨蜂巢协议 → 血雾科研总院 → 招安或毁灭智脑' },
  { id: 'arc_refugee', name: '微光 · 冰原移动学堂护送', stages: 9,  desc: '市立医院遇难童 → 冰桥护送校巴 → 酸雨寻退烧药 → 血雾燃灯守夜 → 护送入主赤道方舟' },
  { id: 'arc_arena',   name: '热血 · 荒野十冠车王争霸', stages: 10, desc: '死城地下车约 → 冰桥漂移赛 → 酸雨武装生死竞速 → 血雾盲驾挑战 → 登顶极夜第一车神' },
];

function recordNews(s, text) {
  if (!Array.isArray(s.recentWorldEvents)) s.recentWorldEvents = [];
  s.recentWorldEvents.unshift({ day: s.day || 1, km: s.km || 0, text });
  if (s.recentWorldEvents.length > 12) s.recentWorldEvents.length = 12;
}

function bumpRep(s, fac, delta) {
  if (!s.rep) s.rep = { caravan: 0, military: 0, survivor: 0, syndicate: 0 };
  s.rep[fac] = Math.max(-100, Math.min(100, (s.rep[fac] || 0) + delta));
}

// 86 幕精编跨阶段联通扩展章节定义（与核心 24 幕无缝拼接为 110 幕！）
const SAGA_CHAPTER_SEEDS = [
  // === 1. arc_convoy：幽灵列车「北极号」追踪（10 幕 · 35km → 970km） ===
  { arcId: 'arc_convoy', stage: 1, minKm: 35,  banner: SCENE_ASSETS.zoneCity,    flag: 'convoy_s1', fac: 'survivor', title: '死城地铁口的午夜汽笛', speaker: '第一战区 · 废弃铁轨旁',
    text: '零下四十度的死城寂静无声，地下地铁口却突然传来一声悠长的旧式蒸汽汽笛！雪地上印着一道宽得惊人的双轨压痕，旁边躺着半张烧焦的「北极号特快」车票。',
    c1: '沿轨追踪热源残迹，捡走车票与遗落柴油（开启幽灵列车长链）', r1: { fuel: 12, scrap: 12, rep: 6 },
    c2: '把奇异信号发上全球频道求老司机辨认，顺手拆走轨枕废铁', r2: { scrap: 18, morale: 6, rep: 4 } },
  { arcId: 'arc_convoy', stage: 2, minKm: 115, banner: SCENE_ASSETS.zoneCity,    flag: 'convoy_s2', fac: 'caravan',  title: '冻僵扳道工的金属日记', speaker: '第一战区 · 铁路信号楼',
    text: '正如前一张车票所指！你在信号楼里找到冻僵的扳道工遗物：日记写着“北极号不是鬼车，它满载着旧世最顶级的核能暖气片，每逢大雪就会自动驾驶南下！”',
    c1: '抄录北极号南下时刻表并带走应急信号弹', r1: { item: 'it_flare', scrap: 16, morale: 8, rep: 6 },
    c2: '将时刻表副本共享给北方商盟换取一桶防冻油', r2: { fuel: 18, gold: 1, rep: 10 } },
  { arcId: 'arc_convoy', stage: 3, minKm: 205, banner: SCENE_ASSETS.zoneBridge,  flag: 'convoy_s3', fac: 'survivor', title: '跨江冰雾中的幽蓝车灯', speaker: '第二战区 · 跨江铁路桥',
    text: '大雾骤起！百米外一列冒着幽蓝电弧的十二节装甲长龙无声滑过冰桥——正是传说中的「北极号」！它的尾节车厢突然脱钩，甩出一只保温货箱！',
    c1: '全油门贴近冰桥边缘抢捞脱钩保温箱！', r1: { food: 8, techChips: 1, scrap: 16, rep: 6 },
    c2: '用强光灯朝车头打摩斯密码建立通讯联系', r2: { morale: 12, techChips: 1, rep: 10 } },
  { arcId: 'arc_convoy', stage: 4, minKm: 295, banner: SCENE_ASSETS.zoneBridge,  flag: 'convoy_s4', fac: 'military', title: '北极号副车长的加密广播', speaker: '第二战区 · 短波 77.4MHz',
    text: '上次你的灯语收到回音了！车载电台响起沙哑的机械合成音：“……感谢追随者……北极号主控已被冰冻锁死，必须在第三战区酸雨编组站手动换轨，否则全车将撞毁！”',
    c1: '承诺前往酸雨编组站协助换轨，先收下他空投的军工焊料', r1: { scrap: 26, fuel: 14, rep: 8 },
    c2: '向他打听车上是否藏着关于零号方舟的机密坐标', r2: { techChips: 2, morale: 6, rep: 6 } },
  { arcId: 'arc_convoy', stage: 5, minKm: 405, banner: SCENE_ASSETS.zoneAcid,    flag: 'convoy_s5', fac: 'caravan',  title: '酸雨编组站 · 冒险扳动冰封道岔', speaker: '第三战区 · 酸雨铁道口',
    text: '强酸雪浇得道岔滋滋作响，远处已听见北极号低沉的轮轨轰鸣！如果现在不用重车拉动生锈的扳手，整列巨无霸就会一头扎进酸液深坑！',
    c1: '挂上牵引钢缆倒车硬拉！成功把北极号引入安全主干道！', r1: { permAttack: 12, gold: 2, supplyKeys: 1, rep: 12 },
    c2: '用炸药爆破卡死冰块并趁乱接住车窗抛下的黄金谢礼', r2: { gold: 3, scrap: 22, rep: 8 } },
  { arcId: 'arc_convoy', stage: 6, minKm: 545, banner: SCENE_ASSETS.zoneAcid,    flag: 'convoy_s6', fac: 'survivor', title: '北极号餐车长赠送「永热炉芯」', speaker: '第三战区 · 临时并轨会师',
    text: '被你救下的北极号缓缓减速，与你的陆地列车并排行驶！满头白发的老列车长探出身子，把一只滚烫的军规热核炉芯抛进你的副驾：“好样的年轻人！血雾里可别掉队！”',
    c1: '立刻装配永热炉芯！（本局永久保暖 +14℃，柴油 +22L）', r1: { permWarmth: 14, fuel: 22, morale: 12, rep: 10 },
    c2: '请老列车长替全车焊补一道加强大梁（护甲上限 +25）', r2: { permArmor: 25, scrap: 20, rep: 8 } },
  { arcId: 'arc_convoy', stage: 7, minKm: 645, banner: SCENE_ASSETS.zoneBlood,   flag: 'convoy_s7', fac: 'eldritch', title: '血雾劫车 · 寒渊怨灵缠绕北极号', speaker: '第四战区 · 血雾铁桥',
    text: '暗红血雾涌上铁轨，数十道半透明寒渊怪谈爬上北极号车顶疯狂吸食热量！老列车长在电台里咬牙大喊：“车顶紫外灯全碎了，帮我照散这些鬼东西！”',
    c1: '切全灯强光并齐射驱散血雾怨灵，掩护北极号脱险！', r1: { bioCrystals: 3, techChips: 2, morale: 14, rep: 12 },
    c2: '趁怨灵被吸引火力，冲上去抢救脱轨的军火补给车厢', r2: { item: 'it_ap_shell', gold: 3, scrap: 28, rep: 8 } },
  { arcId: 'arc_convoy', stage: 8, minKm: 760, banner: SCENE_ASSETS.zoneBlood,   flag: 'convoy_s8', fac: 'military', title: '北极号的真正使命 · 运送地热种子', speaker: '第四战区 · 密闭货舱揭秘',
    text: '脱险后老列车长终于向你打开 1 号绝密车厢：里面并非金银，而是旧时代留下的三座小型地热重启核心！“赤道方舟容不下所有人，我们要在极夜建第二座人类暖城！”',
    c1: '立誓护送北极号冲进极夜！领取一枚备用芯片与黑盒钥匙', r1: { techChips: 3, blackboxKeys: 1, morale: 16, rep: 15 },
    c2: '帮他把一半地热数据备份进你的黑匣子以防万一', r2: { permAttack: 14, gold: 4, rep: 12 } },
  { arcId: 'arc_convoy', stage: 9, minKm: 880, banner: SCENE_ASSETS.zoneGate,    flag: 'convoy_s9', fac: 'survivor', title: '极夜雪崩 · 双龙并轨冲锋', speaker: '第五战区 · 冰川峡谷',
    text: '方舟议会炸塌了山脊试图活埋北极号！巨浪般的雪崩轰隆扑来，你的座驾与十二节北极号并肩拉响汽笛，冲破百米雪墙！',
    c1: '用你的破冰车头为北极号劈开雪墙！（战力+16，芯片+2）', r1: { permAttack: 16, techChips: 2, fuel: 25, rep: 15 },
    c2: '用电磁火力精准轰碎悬崖残冰开辟安全通道', r2: { scrap: 36, gold: 4, supplyKeys: 2, rep: 12 } },
  { arcId: 'arc_convoy', stage: 10, minKm: 965, banner: SCENE_ASSETS.zoneGate,   flag: 'convoy_done', fac: 'survivor', title: '【终幕】北极号赠礼 · 极夜双传奇', speaker: '第五战区 · 赤道方舟外环',
    text: '北极号成功驶入极夜地热谷点亮了第二座人类灯塔！老列车长向全球短波频道高喊你的车名，并将全车剩余顶级战备全部赠予你冲刺终局！',
    c1: '收下幽灵列车终极厚礼，全油门冲向 1000km 赤道方舟！', r1: { gold: 6, techChips: 3, bioCrystals: 3, blackboxKeys: 1, fuel: 40, rep: 20 },
    c2: '把北极号荣誉勋章焊在车头并折算开局资金 +¥40,000', r2: { trust: 40000, gold: 5, supplyKeys: 2, rep: 18 } },

  // === 2. arc_ai：失控旧世天网「寒霜智脑」觉醒（10 幕 · 60km → 975km） ===
  { arcId: 'arc_ai', stage: 1, minKm: 60,  banner: SCENE_ASSETS.monMech,     flag: 'ai_s1', fac: 'military', title: '市政暴走机甲的异常求救码', speaker: '第一战区 · 翻倒的除雪机甲',
    text: '一台被冰冻卡死的市政重型除雪机甲并没有攻击你，反而用LED大灯不断闪烁二进制求救码：“……我不是失控……有人向我注入了灭绝人类指令……救我……”',
    c1: '接入车载电脑导出核心代码（开启寒霜智脑长链）', r1: { techChips: 1, scrap: 14, rep: 6 },
    c2: '警惕 AI 陷阱，拆走它的高频雷达元件就撤', r2: { scrap: 22, fuel: 10, rep: 4 } },
  { arcId: 'arc_ai', stage: 2, minKm: 145, banner: SCENE_ASSETS.signalTower, flag: 'ai_s2', fac: 'military', title: '车载电台里的电子女声「零霜」', speaker: '第一战区 · 车载中控屏',
    text: '你的中控屏突然自己亮起蓝光，响起清冷的合成女声：“你好，车主。我是城市应急管理 AI「零霜」。方舟议会覆盖了我的底层，但我保留了一块逃生分区藏在你的车载电脑里。”',
    c1: '允许「零霜」暂驻车载电脑辅助算路（永久战力+8，芯片+1）', r1: { permAttack: 8, techChips: 1, morale: 6, rep: 6 },
    c2: '限制她只读权限，让她先吐出附近废弃油库坐标证明诚意', r2: { fuel: 22, scrap: 14, rep: 4 } },
  { arcId: 'arc_ai', stage: 3, minKm: 230, banner: SCENE_ASSETS.zoneBridge,  flag: 'ai_s3', fac: 'military', title: '水电站算力节点 · 零霜恢复 30% 记忆', speaker: '第二战区 · 水电站机房',
    text: '在「零霜」指引下，你接通了旧世水电站的备用算力机柜！海量数据流涌过屏幕：“原来如此！灭绝指令来自 9901 实验塔，他们用我的同类操控机械军团清场！”',
    c1: '帮零霜同步 30% 军工火控数据库（解锁机械克制线索，芯片+2）', r1: { techChips: 2, item: 'it_emp', rep: 10 },
    c2: '趁机把机房备用黄金焊点与电池全部拆上车', r2: { gold: 2, scrap: 26, rep: 6 } },
  { arcId: 'arc_ai', stage: 4, minKm: 335, banner: SCENE_ASSETS.monMech,     flag: 'ai_s4', fac: 'military', title: '失控猎杀无人机群的电子对决', speaker: '第二战区 · 冰桥南端',
    text: '天空中扑下十几架红眼军用自杀式无人机！中控屏里的「零霜」瞬间接管车载短波天线：“抓稳方向盘！帮我撑十秒，我反黑它们的敌我识别码！”',
    c1: '全速蛇形走位替零霜争取十秒，反手俘获整群无人机元件！', r1: { techChips: 2, scrap: 28, supplyKeys: 1, rep: 10 },
    c2: '不等她反黑，直接全火齐射把天上无人机全部打成火球', r2: { scrap: 24, morale: 10, rep: 8 } },
  { arcId: 'arc_ai', stage: 5, minKm: 455, banner: SCENE_ASSETS.zoneAcid,    flag: 'ai_s5', fac: 'syndicate',title: '酸雨无人机蜂巢 · 遭遇暴君主脑「凛冬」', speaker: '第三战区 · 军工蜂巢外围',
    text: '无线电里响起冰冷威严的男声——被议会篡改的主脑「凛冬」锁定了你：“叛逃子程序零霜，立刻自毁。人类在零下六十度注定灭绝，唯有纯机械纪元才能永恒。”',
    c1: '帮零霜发射逻辑病毒反击「凛冬」，顺手黑进蜂巢军火库！', r1: { techChips: 3, item: 'it_emp', rep: 12 },
    c2: '趁两大 AI 算力互掐，悄悄顺走蜂巢外围的高标号柴油与金条', r2: { fuel: 28, gold: 3, rep: 8 } },
  { arcId: 'arc_ai', stage: 6, minKm: 565, banner: SCENE_ASSETS.workbench,   flag: 'ai_s6', fac: 'military', title: '零霜替你重写座驾火控固件', speaker: '第三战区 · 休整营地',
    text: '经历酸雨电子战后，「零霜」彻底信任了你：“你的驾驶直觉比任何算法都不可预测。我为你重写了全车过载火控与省油曲线，请收下。”',
    c1: '刷入【零霜极寒超频固件】（永久战力+14、永久省油-1L）', r1: { permAttack: 14, techChips: 2, morale: 10, rep: 10 },
    c2: '刷入【零霜自适应装甲护盾】（永久护甲上限+35、回甲+40）', r2: { permArmor: 35, armor: 40, rep: 10 } },
  { arcId: 'arc_ai', stage: 7, minKm: 675, banner: SCENE_ASSETS.zoneBlood,   flag: 'ai_s7', fac: 'military', title: '旧世科研总院 · 发现凛冬物理服务器', speaker: '第四战区 · 科研总院地下入口',
    text: '穿越血雾，你终于找到主脑「凛冬」藏在科研总院地下的主服务器！零霜低声说：“一旦切断它，所有失控机甲将失去统一指挥——但我也可能随之休眠。”',
    c1: '将零霜核心迁移进你的黑匣子，再彻底格式化「凛冬」！', r1: { techChips: 3, blackboxKeys: 1, permAttack: 15, rep: 14 },
    c2: '强行夺取凛冬的军工供应链密码，先把仓库搬空再说', r2: { gold: 5, scrap: 45, supplyKeys: 2, rep: 10 } },
  { arcId: 'arc_ai', stage: 8, minKm: 785, banner: SCENE_ASSETS.signalTower, flag: 'ai_s8', fac: 'military', title: '全球机械停火令 · 军工残部震动', speaker: '第四战区 · 全频广播',
    text: '随着凛冬被攻破，整片第四战区上百台狂暴防卫机甲同时红灯转蓝停止攻击！雷震在全频震撼大喊：“谁干的？！你一个人改写了整场人机战争！”',
    c1: '在全频宣布由零霜接管防卫网格，收获海量军工嘉奖！', r1: { techChips: 3, gold: 4, supplyKeys: 2, rep: 18 },
    c2: '保持神秘低调南下，默默吸收零霜送出的顶级芯片与柴油', r2: { techChips: 4, fuel: 32, rep: 12 } },
  { arcId: 'arc_ai', stage: 9, minKm: 895, banner: SCENE_ASSETS.zoneGate,    flag: 'ai_s9', fac: 'military', title: '轨道电梯基座 · 零霜上传苍穹', speaker: '第五战区 · 冰川轨道电梯',
    text: '抵达冰川轨道电梯基座，零霜请求借你的车载天线把清洗后的气候恢复算法上传至近地卫星：“我要替人类夺回太阳，车长，愿你的车灯永不熄灭。”',
    c1: '全功率供电护航上传完成！（永久战力+20、黑盒+1）', r1: { permAttack: 20, blackboxKeys: 1, morale: 18, rep: 18 },
    c2: '要求零霜顺带帮你的开局资金写入最高级离岸密钥（+¥50,000）', r2: { trust: 50000, techChips: 3, rep: 14 } },
  { arcId: 'arc_ai', stage: 10, minKm: 975, banner: SCENE_ASSETS.zoneGate,   flag: 'ai_done', fac: 'military', title: '【终幕】天穹智脑归位 · 极寒人机共治', speaker: '第五战区 · 卫星链路全绿',
    text: '近地卫星重新亮起温暖的蓝光，零霜在全服短波向你致以最高敬意！你的座驾被录入旧世军工最高白名单，随时可以踏平零号方舟与无尽深渊！',
    c1: '接受天穹智脑终极武装空投，全盛状态冲破方舟巨门！', r1: { techChips: 5, gold: 6, blackboxKeys: 1, fuel: 45, scrap: 50, rep: 20 },
    c2: '让零霜为你锁定无尽深渊全部隐藏金库，再领双倍黄金！', r2: { gold: 9, supplyKeys: 3, rep: 18 } },

  // === 3. arc_refugee：冰原孤儿院与「移动学堂」护送（9 幕 · 45km → 950km） ===
  { arcId: 'arc_refugee', stage: 1, minKm: 45,  banner: SCENE_ASSETS.hospital,    flag: 'refugee_s1', fac: 'survivor', title: '冻僵校车里的老教师与七个孩子', speaker: '第一战区 · 市立医院后巷',
    text: '一辆刷着黄漆的旧校巴抛锚在暴雪里，满手冻疮的老校长陈老师正用身体堵住破窗保护七个瑟瑟发抖的孩子：“车没防冻柴油了……求求好心人分半桶油！”',
    c1: '分出 6L 柴油帮他们点火，约定沿途互相照应（开启移动学堂长链）', r1: { fuel: -6, morale: 14, gold: 1, rep: 14 },
    c2: '没多余柴油，但塞给他们两份暖贴并把他们拖到避风车库', r2: { morale: 10, scrap: 10, rep: 10 } },
  { arcId: 'arc_refugee', stage: 2, minKm: 135, banner: SCENE_ASSETS.oasisCamp,   flag: 'refugee_s2', fac: 'survivor', title: '「移动学堂」挂上你的车队旗号', speaker: '第一战区 · 避风涵洞',
    text: '陈老师居然靠那半桶油奇迹般把校巴开出了死城！孩子们用废纸壳画了一面和你座驾一模一样的旗子插在车顶：“叔叔！以后我们跟着你的车辙走！”',
    c1: '帮校巴焊上两块防风铁皮，孩子们送你捡来的军用空投钥匙！', r1: { supplyKeys: 1, morale: 12, rep: 12 },
    c2: '教陈老师看懂全球短波避险频道，顺手交换一批急救药', r2: { med: 3, morale: 8, rep: 10 } },
  { arcId: 'arc_refugee', stage: 3, minKm: 245, banner: SCENE_ASSETS.zoneBridge,  flag: 'refugee_s3', fac: 'survivor', title: '冰桥堵路 · 护送黄校巴冲过掠夺卡点', speaker: '第二战区 · 跨江冰桥中段',
    text: '一伙穷凶极恶的收税匪徒拦住了慢吞吞的黄校巴，嚣张地要把孩子赶下车抢棉衣！陈老师在短波里声音发颤却不肯求饶。',
    c1: '拉响全灯警笛横插进去震慑匪徒！护着校巴安然过桥！', r1: { morale: 16, fuel: 16, gold: 2, rep: 16 },
    c2: '甩出两箱假罐头调虎离山，趁机带校巴从江底沉管绕过去', r2: { scrap: 20, morale: 10, rep: 12 } },
  { arcId: 'arc_refugee', stage: 4, minKm: 365, banner: SCENE_ASSETS.hospital,    flag: 'refugee_s4', fac: 'survivor', title: '小女孩高烧不退 · 急寻特效退烧针', speaker: '第二战区尾 · 风雪驿站',
    text: '零下六十度的寒潮让最小的丫丫发起高烧，普通感冒药完全压不住！苏婉医生在频道里提醒：附近诊所废墟里还有一批冷链封存的特效退烧针。',
    c1: '顶风冒雪冲进废墟抢回特效退烧针救回丫丫！（永久保暖+10）', r1: { permWarmth: 10, med: 2, morale: 16, rep: 16 },
    c2: '高价从路过商队手里买下退烧针，顺便结识商盟大掌柜', r2: { food: 6, morale: 12, rep: 12 } },
  { arcId: 'arc_refugee', stage: 5, minKm: 475, banner: SCENE_ASSETS.zoneAcid,    flag: 'refugee_s5', fac: 'survivor', title: '酸雨夜里的黑板课 · 全频幸存者泪目', speaker: '第三战区 · 废弃工厂大厅',
    text: '外面强酸雨砸得铁皮啪啪响，陈老师却点起一根蜡烛，在车厢铁板上教孩子们背诵《春晓》。无线电忘关了，整个冰原短波频道瞬间安静，无数幸存者流着泪送来物资打赏！',
    c1: '替学堂收下全频幸存者众筹的油粮与金条（双方平分！）', r1: { fuel: 24, food: 10, gold: 3, morale: 18, rep: 18 },
    c2: '把众筹的物资全留给孩子们，只收下大家赠予的军工焊料', r2: { scrap: 42, supplyKeys: 2, morale: 20, rep: 22 } },
  { arcId: 'arc_refugee', stage: 6, minKm: 615, banner: SCENE_ASSETS.zoneBlood,   flag: 'refugee_s6', fac: 'survivor', title: '血雾迷途 · 歌声驱散精神幻觉', speaker: '第四战区 · 血雾边缘',
    text: '暗红血雾涌进驾驶室，你眼前开始出现上一次冻死街头的恐怖幻觉，方向盘几乎失控！就在此时，短波里突然传来孩子们清澈稚嫩的合唱声，瞬间劈散了你的精神污染！',
    c1: '跟着电台歌声稳住方向盘冲出血雾！（永久士气守护+晶核+3）', r1: { bioCrystals: 3, morale: 25, permArmor: 20, rep: 14 },
    c2: '用车载喇叭回放歌声，顺带把迷路的几支小车队一起带出血雾', r2: { gold: 4, fuel: 22, rep: 18 } },
  { arcId: 'arc_refugee', stage: 7, minKm: 745, banner: SCENE_ASSETS.zoneBlood,   flag: 'refugee_s7', fac: 'survivor', title: '陈老师的秘密 · 孩子们藏着方舟生物通行证', speaker: '第四战区 · 避风山洞',
    text: '陈老师悄悄拿出一枚旧世教育部芯片：“当年方舟建好时，其实给北方儿童保留过一批绿色通行名额，只是被议会权贵偷偷划掉了……现在你把我们带到了这里！”',
    c1: '将绿色通行证写入你的主控台，发誓撕碎议会黑幕！', r1: { techChips: 3, blackboxKeys: 1, morale: 16, rep: 16 },
    c2: '先帮校巴升级一套防弹钢板确保最后三百公里万无一失', r2: { permArmor: 30, scrap: 30, rep: 14 } },
  { arcId: 'arc_refugee', stage: 8, minKm: 865, banner: SCENE_ASSETS.zoneGate,    flag: 'refugee_s8', fac: 'survivor', title: '极夜燃灯 · 百车自发护送移动学堂', speaker: '第五战区 · 赤道走廊',
    text: '听说你一路把七个孩子从死城护送到了第五战区，沿途几十支原本互不信任的幸存者车队自发亮起远光灯排成长龙，为你和黄校巴清扫前方暴雪与劫匪！',
    c1: '率领百车暖灯纵队全速挺进方舟外环！（永久战力+18，柴油+35L）', r1: { permAttack: 18, fuel: 35, gold: 4, rep: 20 },
    c2: '接纳沿途技师免费替全车满甲精修并补充弹药', r2: { armor: 120, item: 'it_nanokit', supplyKeys: 2, rep: 18 } },
  { arcId: 'arc_refugee', stage: 9, minKm: 950, banner: SCENE_ASSETS.zoneGate,    flag: 'refugee_done', fac: 'survivor', title: '【终幕】寒夜灯塔 · 移动学堂驶入赤道春天', speaker: '第五战区 · 赤道方舟前哨',
    text: '黄校巴终于安稳停在方舟地热暖区！七个孩子跑下来把一束用彩色铜线折出的太阳花挂在你的后视镜上：“英雄哥哥，谢谢你带我们看见了真正的暖光！”',
    c1: '挂上铜线太阳花，收下自由幸存者最高荣誉厚礼冲向终局！', r1: { gold: 6, bioCrystals: 4, techChips: 3, blackboxKeys: 1, morale: 100, rep: 25 },
    c2: '请自由幸存者全员为你的后世车队留下永久补给信标', r2: { trust: 45000, supplyKeys: 3, fuel: 40, rep: 25 } },

  // === 4. arc_arena：极寒公路车王争霸与「荒野十冠」（10 幕 · 75km → 980km） ===
  { arcId: 'arc_arena', stage: 1, minKm: 75,  banner: SCENE_ASSETS.dealership,  flag: 'arena_s1', fac: 'caravan',  title: '死城地下飙车频段的挑战书', speaker: '第一战区 · 荒野车神榜',
    text: '短波里突然插进一阵狂野的引擎轰鸣！外号「秋名山老王」的改装狂人向全城喊话：“世界末日又怎样？零下四十度照样能飙车！敢不敢来高架弯道跑一圈赌油赌铁？”',
    c1: '接下战书！一脚地板油甩尾漂移赢走头彩！（开启车王长链）', r1: { fuel: 16, scrap: 18, morale: 10, rep: 6 },
    c2: '先在旁边观战记下弯道冰面抓地数据再稳稳超车', r2: { scrap: 20, gold: 1, rep: 6 } },
  { arcId: 'arc_arena', stage: 2, minKm: 165, banner: SCENE_ASSETS.evRaider,    flag: 'arena_s2', fac: 'syndicate',title: '十冠第十席 · 「雪橇疯子」截道约战', speaker: '第一战区尾 · 结冰环岛',
    text: '一台拆掉车门、焊满防滚架的轻量化改装皮卡横停在结冰环岛中央：“听说你赢了老王？我是荒野十冠第十席！赢我，送你一套绝版防滑链和金条！”',
    c1: '拉高涡轮一举冲线碾压对手，夺下荒野十冠第十席！', r1: { permAttack: 10, gold: 2, supplyKeys: 1, rep: 8 },
    c2: '用稳健控速迫使对方打滑冲进雪堆，零伤取胜', r2: { fuel: 20, scrap: 20, rep: 8 } },
  { arcId: 'arc_arena', stage: 3, minKm: 265, banner: SCENE_ASSETS.zoneBridge,  flag: 'arena_s3', fac: 'caravan',  title: '跨江冰面漂移大师赛', speaker: '第二战区 · 封冻江面赛道',
    text: '整条结冻的大江成了天然镜面赛道！几十台改装车打着大灯围成观众席，车王榜第七席「冰刃阿杰」朝你竖起大拇指：“冰面不认出身，只认马力和胆色！”',
    c1: '冰面极限漂移过弯夺冠！轰动全冰原短波频道！', r1: { gold: 3, techChips: 2, morale: 14, rep: 12 },
    c2: '靠厚重底盘稳扎稳打切内弯反超，赢下赌注油桶', r2: { fuel: 30, scrap: 24, rep: 10 } },
  { arcId: 'arc_arena', stage: 4, minKm: 355, banner: SCENE_ASSETS.garageMod,   flag: 'arena_s4', fac: 'caravan',  title: '老王赠送「传奇涡轮调校笔记」', speaker: '第二战区尾 · 废弃汽配城',
    text: '秋名山老王服气地递来一本沾满机油的改装笔记：“兄弟你这手冰面控车太绝了！这是我攒了十年的底盘调校秘籍，装上之后车速和战力都上一个台阶！”',
    c1: '立刻按笔记精调引擎与悬架（永久战力+12、护甲+20）', r1: { permAttack: 12, permArmor: 20, rep: 8 },
    c2: '顺便把老王仓库里闲置的一套军用氮气罐搬上车', r2: { fuel: 24, scrap: 28, rep: 8 } },
  { arcId: 'arc_arena', stage: 5, minKm: 445, banner: SCENE_ASSETS.zoneAcid,    flag: 'arena_s5', fac: 'syndicate',title: '酸雨重工 · 武装生死竞速赛', speaker: '第三战区 · 化工厂环线',
    text: '黑市财团主办的「酸雨生死拉力赛」开锣！车王榜第五席开着双联喷火卡车挑衅：“这里不仅比速度，还准开火撞车，敢进场就押上荣耀！”',
    c1: '正面硬刚夺冠！赢走黑市悬赏黄金与绝密黑盒！', r1: { gold: 4, blackboxKeys: 1, morale: 14, rep: 12 },
    c2: '用精准走位把对手逼进酸水洼，零损撞线拿奖', r2: { bioCrystals: 3, scrap: 32, rep: 10 } },
  { arcId: 'arc_arena', stage: 6, minKm: 555, banner: SCENE_ASSETS.evGold,      flag: 'arena_s6', fac: 'syndicate',title: '黑市庄家开出你的夺冠赔率', speaker: '第三战区 · 车王地下盘口',
    text: '你在酸雨赛场的神话传遍废土！鸦爷笑眯眯地把你拉进盘口：“现在全冰原都在押你能不能杀进前三席，你自己买不买自己赢？”',
    c1: '霸气押注自己！顺带套现开局资金 +¥35,000！', r1: { trust: 35000, gold: 3, morale: 10, rep: 12 },
    c2: '不玩赌局，直接拿盘口宣传费换两把军用空投钥匙', r2: { supplyKeys: 2, fuel: 24, rep: 10 } },
  { arcId: 'arc_arena', stage: 7, minKm: 655, banner: SCENE_ASSETS.zoneBlood,   flag: 'arena_s7', fac: 'military', title: '血雾盲驾 · 挑落荒野十冠第三席', speaker: '第四战区 · 血雾断崖公路',
    text: '能见度不足五米的暗红血雾中，荒野第三席「血影超跑」凭借热成像疯狂超车！你死死咬住尾灯，凭借对路况的绝对直觉在断崖弯道反杀！',
    c1: '极限盲驾贴崖反超！晋升荒野十冠前三席！', r1: { permAttack: 16, techChips: 3, gold: 4, rep: 14 },
    c2: '开启紫外强光逼退对手，稳稳拿下赛段补给箱', r2: { bioCrystals: 3, scrap: 36, rep: 12 } },
  { arcId: 'arc_arena', stage: 8, minKm: 770, banner: SCENE_ASSETS.monBoss,     flag: 'arena_s8', fac: 'caravan',  title: '冰原半决赛 · 对决「矿山巨无霸」车王', speaker: '第四战区尾 · 冻土大峡谷',
    text: '荒野第二席竟是一位驾驶巨型重卡的传奇车王！他轰鸣着迎面驶来：“能逼我出手的车队三年没见过了！来吧，让我看看你的改装到底有多硬！”',
    c1: '以巧破力冲破重卡尾流夺下亚军桂冠！', r1: { permArmor: 35, gold: 5, supplyKeys: 2, rep: 16 },
    c2: '与他硬碰硬对轰一轮后英雄惜英雄，互换顶级战备', r2: { techChips: 3, bioCrystals: 3, fuel: 30, rep: 16 } },
  { arcId: 'arc_arena', stage: 9, minKm: 890, banner: SCENE_ASSETS.zoneGate,    flag: 'arena_s9', fac: 'caravan',  title: '极夜车神最终挑战 · 冲破暴风雪音障', speaker: '第五战区 · 极夜冰川直道',
    text: '距离赤道方舟最后百公里，荒野第一席「北境幽灵」留下一段全频录音：“在 -70℃ 的极夜冰川跑出极速，活着冲过终点门，第一车神的王冠就是你的！”',
    c1: '全涡轮过载冲破暴风雪直道！刷新全服历史极速纪录！', r1: { permAttack: 22, blackboxKeys: 1, gold: 6, rep: 20 },
    c2: '稳稳拖着全编组车厢撞线，创下重装列车极速神话', r2: { permArmor: 40, techChips: 4, fuel: 38, rep: 18 } },
  { arcId: 'arc_arena', stage: 10, minKm: 980, banner: SCENE_ASSETS.zoneGate,   flag: 'arena_done', fac: 'caravan', title: '【终幕】封神荒野第一车王 · 全服共贺', speaker: '第五战区 · 车王殿堂',
    text: '所有荒野十冠车手同时在全球短波频道鸣笛致敬！你的座驾被刻上极寒公路最高车王徽章，全废土车队为你献上终极远征宝库！',
    c1: '加冕极寒第一车神！领取车王终极黄金与黑盒大奖！', r1: { gold: 9, blackboxKeys: 2, techChips: 4, bioCrystals: 4, morale: 100, rep: 25 },
    c2: '将车王奖金全数汇入开局资金（+¥65,000）称霸下一局！', r2: { trust: 65000, supplyKeys: 3, gold: 5, rep: 22 } },

  // === 5. 深化扩充原有 8 大故事链的后续高潮/支线衔接幕（共 47 幕，与原有 24 幕合计 110 幕！） ===
  // arc_meteor 补齐至 10 幕 (stages 5-10)
  { arcId: 'arc_meteor', stage: 5, minKm: 310, banner: SCENE_ASSETS.signalTower, flag: 'meteor_s5', fac: 'military', title: '【主线 5/10】截获议会极地密电', speaker: '第二战区 · 气象中继台',
    text: '你破译出一段方舟议会发往高空冷核的指令：“第三阶段人工降温提前启动，务必在酸雨区拦截一切携带冷核频段的幸存者。”',
    c1: '反向追踪指令源头并存入黑匣子（芯片+2，军工+10）', r1: { techChips: 2, scrap: 18, rep: 10 },
    c2: '将密电公之于众引爆全球短波频道热议！（幸存者+12）', r2: { morale: 12, fuel: 16, rep: 12 } },
  { arcId: 'arc_meteor', stage: 6, minKm: 495, banner: SCENE_ASSETS.zoneAcid,    flag: 'meteor_s6', fac: 'military', title: '【主线 6/10】酸雨伪装气象车队', speaker: '第三战区 · 酸雨高速',
    text: '一支打着救灾旗号的纯白装甲车队正在悄悄向空中释放冷核催化剂！你一眼认出车身底下的议会绝密编号！',
    c1: '直接撞翻催化剂罐车，粉碎议会二次降温阴谋！', r1: { permAttack: 14, scrap: 28, gold: 3, rep: 14 },
    c2: '远程拍照取证并顺走他们备用的特种抗冻柴油', r2: { fuel: 30, techChips: 2, rep: 10 } },
  { arcId: 'arc_meteor', stage: 7, minKm: 710, banner: SCENE_ASSETS.zoneBlood,   flag: 'meteor_s7', fac: 'military', title: '【主线 7/10】血雾高塔外围干扰站', speaker: '第四战区 · 干扰天线阵',
    text: '为了防止你把气象塔铁证传回方舟，议会在血雾里架起了三座巨型电磁屏蔽塔，整个第四战区短波信号几乎中断。',
    c1: '全火轰塌屏蔽塔恢复全服全球短波信号！', r1: { techChips: 3, supplyKeys: 2, morale: 15, rep: 16 },
    c2: '趁屏蔽塔宕机截获一台议会高阶军用补给箱', r2: { gold: 4, item: 'it_emp', scrap: 30, rep: 12 } },
  { arcId: 'arc_meteor', stage: 8, minKm: 830, banner: SCENE_ASSETS.zoneGate,    flag: 'meteor_s8', fac: 'military', title: '【主线 8/10】议会叛逃科学家的加密投诚', speaker: '第五战区 · 冰原暗哨',
    text: '曾参与冷核计划的首席气象学家偷偷逃出赤道方舟找到你：“我手里有关闭平流层冷核的最终停机指令，只有你能活着冲进主控室！”',
    c1: '接过停机指令芯片并护送他藏进车厢（永久战力+16）', r1: { permAttack: 16, techChips: 3, blackboxKeys: 1, rep: 16 },
    c2: '先让他把指令备份进黑匣子并调校全车抗寒系统', r2: { permWarmth: 16, fuel: 28, rep: 14 } },
  { arcId: 'arc_meteor', stage: 9, minKm: 935, banner: SCENE_ASSETS.monBoss,     flag: 'meteor_s9', fac: 'military', title: '【主线 9/10】全服直播 · 揭穿灭世极寒真相', speaker: '第五战区 · 公共最高频段',
    text: '你接通了赤道方舟外围最高功率广播塔！全世界残存的几万台车载短波电台同时响起了气象武器铁证，方舟内部议会瞬间爆发哗变！',
    c1: '号召全冰原幸存者与军工残部联合接管方舟！', r1: { gold: 6, techChips: 3, morale: 25, rep: 20 },
    c2: '趁议会大乱直接清空他们外围军备库武装全车', r2: { permAttack: 18, permArmor: 30, supplyKeys: 2, rep: 16 } },
  { arcId: 'arc_meteor', stage: 10, minKm: 990, banner: SCENE_ASSETS.zoneGate,   flag: 'meteor_s10',fac: 'military', title: '【主线大结局 10/10】平流层冷核停机 · 曙光重现', speaker: '第五战区 · 赤道巨门前',
    text: '你亲手按下停机确认键！远方天际的紫黑色极寒涡旋缓缓裂开一道金色晨光——这场灭世寒潮终将被你亲手终结！',
    c1: '沐浴新纪元第一缕晨光，领取史诗终局大赏冲入方舟！', r1: { gold: 10, blackboxKeys: 2, techChips: 5, bioCrystals: 4, fuel: 50, rep: 25 },
    c2: '将停机功勋全额折算为下一局离岸启动金 +¥80,000！', r2: { trust: 80000, blackboxKeys: 1, gold: 6, rep: 20 } },

  // arc_zhou 补齐至 8 幕 (stages 4-8)
  { arcId: 'arc_zhou', stage: 4, minKm: 345, banner: SCENE_ASSETS.garageMod,     flag: 'zhou_s4', fac: 'survivor', title: '【老周 4/8】小禾画的「超级战车设计图」', speaker: '第二战区 · 车厢暖炉旁',
    text: '被救上车的小禾拿着蜡笔给你的座驾画了张满是炮塔和花朵的涂鸦，老周看着看着突然拍大腿：“别说，闺女这重心分布真能多扛两成冲击！”',
    c1: '让老周照着灵感连夜加固大梁（护甲上限+22、士气+12）', r1: { permArmor: 22, morale: 12, rep: 8 },
    c2: '陪小禾吃完热罐头，老周顺手精炼出一堆特种废铁', r2: { scrap: 30, food: 4, rep: 8 } },
  { arcId: 'arc_zhou', stage: 5, minKm: 485, banner: SCENE_ASSETS.zoneAcid,      flag: 'zhou_s5', fac: 'military', title: '【老周 5/8】偶遇老周旧部军工班长', speaker: '第三战区 · 酸雨修车坞',
    text: '老周一眼认出修车坞里满脸油污的老战友！两人抱头痛哭，老战友二话不说把压箱底的防酸特种涂装和军用焊条全搬到你车上！',
    c1: '给全车涂装军工防酸镀层（护甲上限+26、废铁+24）', r1: { permArmor: 26, scrap: 24, rep: 10 },
    c2: '向老战友请教 T3 终极车魂熔焊秘术（芯片+2、晶核+1）', r2: { techChips: 2, bioCrystals: 1, rep: 10 } },
  { arcId: 'arc_zhou', stage: 6, minKm: 625, banner: SCENE_ASSETS.workbench,     flag: 'zhou_s6', fac: 'survivor', title: '【老周 6/8】血雾夜里的断轴抢修奇迹', speaker: '第四战区 · 血雾冰坡',
    text: '上一次老周就是为了替你修断轴冻死在雪坑里——这一次你把车内柴暖开到最大，和他并肩只用二十分钟便换好了军规高强传动轴！',
    c1: '彻底改写上一次悲剧！（永久战力+14、柴油+20L）', r1: { permAttack: 14, fuel: 20, morale: 18, rep: 12 },
    c2: '顺便把换下的旧轴熔成穿甲弹头（穿甲弹×2、废铁+26）', r2: { item: 'it_ap_shell', scrap: 26, rep: 10 } },
  { arcId: 'arc_zhou', stage: 7, minKm: 815, banner: SCENE_ASSETS.zoneGate,      flag: 'zhou_s7', fac: 'military', title: '【老周 7/8】小禾妈妈留下的极地安全屋', speaker: '第五战区 · 冰原暖屋',
    text: '凭着地下车库找到的最后一张门卡，老周父女找到了妈妈生前参与设计的极地安全屋，里面存着满满一屋暖冬物资与黑盒钥匙！',
    c1: '将安全屋全部军工备件装车（黑盒+1、芯片+3、柴油+30L）', r1: { blackboxKeys: 1, techChips: 3, fuel: 30, rep: 14 },
    c2: '为全车执行老周毕生心血的终极满甲精修（护甲+150、战力+14）', r2: { armor: 150, permAttack: 14, rep: 14 } },
  { arcId: 'arc_zhou', stage: 8, minKm: 940, banner: SCENE_ASSETS.zoneGate,      flag: 'zhou_done', fac: 'survivor', title: '【老周终幕 8/8】首席机械师的钢铁誓言', speaker: '第五战区 · 方舟灯塔下',
    text: '老周亲手将一块刻着「铁血车队 · 永不抛锚」的钛合金铭牌铆在你的驾驶台：“这辈子跟对车长了！哪怕冲进无尽极夜深渊，我老周陪你改到底！”',
    c1: '收下首席机械师终极馈赠（战力+20、护甲上限+35、钥匙×2）', r1: { permAttack: 20, permArmor: 35, supplyKeys: 2, morale: 25, rep: 18 },
    c2: '把铭牌连同黑匣数据永久留存（开局资金+¥45,000、黄金+5）', r2: { trust: 45000, gold: 5, rep: 16 } },

  // arc_grudge 补齐至 8 幕 (stages 4-8)
  { arcId: 'arc_grudge', stage: 4, minKm: 170, banner: SCENE_ASSETS.evRaider,    flag: 'grudge_s4', fac: 'syndicate',title: '【恩怨 4/8】极品大伯在短波里哭求上车', speaker: '第一战区尾 · 结冰小区',
    text: '前七天嘲笑你买破车囤泡面的极品大伯，此刻正裹着发霉棉被在短波频道哭喊：“好侄儿！大伯错了！外面零下五十度，求你开暖气车回来拉我一程吧！”',
    c1: '当着全频把前七天他嘲讽你的原话放了一遍，爽快拉黑！', r1: { morale: 16, fuel: 14, rep: 8 },
    c2: '让他把家里藏的金戒指扔出来换两包方便面，净赚黄金+2', r2: { gold: 2, morale: 10, rep: 6 } },
  { arcId: 'arc_grudge', stage: 5, minKm: 325, banner: SCENE_ASSETS.dealership,  flag: 'grudge_s5', fac: 'syndicate',title: '【恩怨 5/8】地库敞篷哥的敞篷车冻成冰雕', speaker: '第二战区 · 跨江桥辅路',
    text: '前七天在地库嚣张骂你开破车的敞篷跑车哥，此刻正抱着熄火冻裂的敞篷车瑟瑟发抖，看见你全副武装的陆地列车碾过雪墙，吓得直接跪在雪地里！',
    c1: '一脚油门溅他满脸冰碴，顺手抄走他后备箱藏的进口金条！', r1: { gold: 3, scrap: 20, morale: 14, rep: 8 },
    c2: '收编他那台报废超跑的高性能涡轮零件（永久战力+10）', r2: { permAttack: 10, scrap: 24, rep: 8 } },
  { arcId: 'arc_grudge', stage: 6, minKm: 575, banner: SCENE_ASSETS.zoneAcid,    flag: 'grudge_s6', fac: 'syndicate',title: '【恩怨 6/8】周豪残党买凶通缉你', speaker: '第三战区 · 酸雨黑市公告栏',
    text: '落魄的富二代周豪变卖最后一块名表，在酸雨黑市挂出悬赏通缉你的车牌！结果黑市杀手一看你高达数百的战力与满编车厢，连夜把赏金退了回来。',
    c1: '直接反手买下通缉令原件贴在车头当战利品！（黄金+4、士气+14）', r1: { gold: 4, morale: 14, rep: 10 },
    c2: '借机在黑市声名大噪，白嫖一批穿甲弹与废铁', r2: { item: 'it_ap_shell', scrap: 32, rep: 12 } },
  { arcId: 'arc_grudge', stage: 7, minKm: 735, banner: SCENE_ASSETS.zoneBlood,   flag: 'grudge_s7', fac: 'survivor', title: '【恩怨 7/8】血雾难民堆里再遇林薇薇', speaker: '第四战区 · 血雾避难棚',
    text: '在血雾边缘破旧的难民棚里，曾经高傲不可一世的林薇薇满脸冻伤，看见你温暖明亮的重装列车驶过，绝望地拍打车窗：“如果当初第 1 天没骗你……”',
    c1: '关紧防弹车窗连眼皮都懒得抬，全速驶向赤道方舟！', r1: { morale: 20, fuel: 22, rep: 10 },
    c2: '丢下一包压缩饼干彻底了断旧日心魔，心境圆满（战力+12）', r2: { permAttack: 12, morale: 18, rep: 14 } },
  { arcId: 'arc_grudge', stage: 8, minKm: 910, banner: SCENE_ASSETS.zoneGate,    flag: 'grudge_all_done', fac: 'survivor', title: '【恩怨终幕 8/8】新仇旧账 · 彻底清算', speaker: '第五战区 · 极夜公路',
    text: '上一次欺你、辱你、背叛你的人早已湮没在零下六十度的风雪中，而你亲手把最初的代步车改造成了令整个废土仰望的钢铁方舟！',
    c1: '烧掉写满名字的恩怨簿！全员士气封顶，开局资金+¥40,000！', r1: { trust: 40000, gold: 5, blackboxKeys: 1, morale: 100, rep: 16 },
    c2: '将上一次仇恨化作无尽钢铁斗志（永久战力+18、护甲+30）', r2: { permAttack: 18, permArmor: 30, supplyKeys: 2, rep: 14 } },

  // arc_bio 补齐至 9 幕 (stages 4-9)
  { arcId: 'arc_bio', stage: 4, minKm: 250, banner: SCENE_ASSETS.monMutant,       flag: 'bio_s4', fac: 'survivor', title: '【变异 4/9】冰原变异兽群的迁徙方向', speaker: '第二战区 · 冰裂谷',
    text: '成百上千头变异雪狼竟没有袭击你的车队，反而集体朝南方狂奔！车载生物雷达显示它们正在追逐某种来自地底的高温地热脉冲。',
    c1: '顺着狼群足迹抄近道！节省大量燃油并捡到晶核×2', r1: { fuel: 20, bioCrystals: 2, km: 14, rep: 8 },
    c2: '采集冰狼脱落的霜骨鳞片加固底盘（护甲上限+18）', r2: { permArmor: 18, scrap: 18, rep: 6 } },
  { arcId: 'arc_bio', stage: 5, minKm: 390, banner: SCENE_ASSETS.shopBio,         flag: 'bio_s5', fac: 'military', title: '【变异 5/9】七号化工厂泄漏的生物日志', speaker: '第三战区 · 化工外墙',
    text: '在 七号母厂外围找到沾满酸霜的实验记录：原来变异晶核并非怪物毒素，而是地球生物在绝境中演化出的天然「反极寒生物反应堆」！',
    c1: '将生物反应堆原理同步给林博士（晶核+3、芯片+1）', r1: { bioCrystals: 3, techChips: 1, rep: 10 },
    c2: '提炼一份生物防冻剂加进油箱（柴油+28L、保暖+8）', r2: { fuel: 28, permWarmth: 8, rep: 8 } },
  { arcId: 'arc_bio', stage: 6, minKm: 635, banner: SCENE_ASSETS.zoneBlood,       flag: 'bio_s6', fac: 'survivor', title: '【变异 6/9】血雾中的纯净白鹿变异体', speaker: '第四战区 · 血雾冰湖',
    text: '一头通体发光、丝毫不受血雾污染的纯白巨鹿静静立在冰湖中央，鹿角闪烁着蓝金色生物热流——这是进化到最高阶段的完美极寒生命！',
    c1: '关掉引擎静静致敬，白鹿垂头留下一枚绝世纯净母核！（晶核+4）', r1: { bioCrystals: 4, permWarmth: 12, morale: 16, rep: 14 },
    c2: '用生物传感器扫描它的基因图谱（永久战力+16、芯片+2）', r2: { permAttack: 16, techChips: 2, rep: 12 } },
  { arcId: 'arc_bio', stage: 7, minKm: 755, banner: SCENE_ASSETS.monMutant,       flag: 'bio_s7', fac: 'military', title: '【变异 7/9】军工净化派与共生派的激辩', speaker: '第四战区 · 联合营地',
    text: '林博士带着基因样本与雷震指挥官在营地里吵得面红耳赤：一方主张借晶核融合适应永冻，一方坚持彻底净化所有变异体。两人同时看向最有威望的你！',
    c1: '拍板折中方案：严控武器化，推广安全抗冻血清！两派折服！', r1: { bioCrystals: 3, techChips: 3, supplyKeys: 2, rep: 18 },
    c2: '直接把全车生物装甲升至顶阶（战力+16、护甲+30）', r2: { permAttack: 16, permArmor: 30, rep: 14 } },
  { arcId: 'arc_bio', stage: 8, minKm: 875, banner: SCENE_ASSETS.zoneGate,        flag: 'bio_s8', fac: 'survivor', title: '【变异 8/9】极夜巨兽潮让开冰川通道', speaker: '第五战区 · 冰峰山口',
    text: '感应到你身上纯净母核与林博士血清的波动，盘踞在冰川山口的几十头霜骨巨兽低吼一声，竟齐齐退向两侧为你让出一条平坦雪道！',
    c1: '全速穿过巨兽峡谷，零损耗直推 +22km 并收获晶核×4！', r1: { km: 22, bioCrystals: 4, fuel: 24, rep: 16 },
    c2: '顺手采摘巨兽巢穴旁的极寒地热矿晶（黄金+5、黑盒+1）', r2: { gold: 5, blackboxKeys: 1, rep: 14 } },
  { arcId: 'arc_bio', stage: 9, minKm: 960, banner: SCENE_ASSETS.zoneGate,        flag: 'bio_all_done', fac: 'survivor', title: '【变异终幕 9/9】极寒新人类纪元黎明', speaker: '第五战区 · 基因方舟舱',
    text: '林博士正式宣布：结合你的实战数据，第一代零副作用极寒抗冻疫苗研制成功！哪怕太阳十年不升，人类也不会灭绝！',
    c1: '领取基因研究所终极馈赠（5晶核+黑盒+永久全属性飞跃！）', r1: { bioCrystals: 5, blackboxKeys: 1, permAttack: 18, permWarmth: 18, rep: 22 },
    c2: '将抗冻专利授权给四大势力，换取开局资金 +¥55,000！', r2: { trust: 55000, gold: 6, rep: 20 } },

  // arc_faction 补齐至 10 幕 (stages 4-10)
  { arcId: 'arc_faction', stage: 4, minKm: 280, banner: SCENE_ASSETS.shopCaravan, flag: 'fac_s4', fac: 'caravan',  title: '【势力 4/10】铁道商盟与军工的油矿纠纷', speaker: '第二战区 · 江北油井',
    text: '商盟大掌柜陆沉与军工雷震为了江北一座地下油井剑拔弩张！双方都愿意请声名鹊起的你做中立调停人。',
    c1: '定下五五分成协议！双方各敬你一桶油与 2 块金条', r1: { fuel: 26, gold: 2, rep: 14 },
    c2: '提出由你车队承包武装护运，顺手净赚废铁+30与芯片+1', r2: { scrap: 30, techChips: 1, rep: 12 } },
  { arcId: 'arc_faction', stage: 5, minKm: 425, banner: SCENE_ASSETS.zoneAcid,    flag: 'fac_s5', fac: 'syndicate',title: '【势力 5/10】酸雨三方地下峰会', speaker: '第三战区 · 地下防空大厅',
    text: '商盟、黑市与自由幸存者在酸雨区召开地下峰会，商讨如何对抗南方议会的极寒封锁。鸦爷把主座旁的贵宾席留给了你。',
    c1: '倡议开放跨势力补给互通！全冰原物价回落，获赠钥匙×2', r1: { supplyKeys: 2, gold: 3, morale: 12, rep: 16 },
    c2: '趁峰会直接用情报换取一批军工穿甲弹与纳米贴片', r2: { item: 'it_nanokit', techChips: 2, scrap: 26, rep: 12 } },
  { arcId: 'arc_faction', stage: 6, minKm: 605, banner: SCENE_ASSETS.zoneBlood,   flag: 'fac_s6', fac: 'military', title: '【势力 6/10】血雾前线联合指挥部建立', speaker: '第四战区 · 前线堡垒',
    text: '四大势力破天荒在血雾外围合建了联合前线堡垒，并一致推举你作为「冰原破冰先锋官」，负责打通 9901 实验塔与第五战区走廊！',
    c1: '接过先锋官委任状！领取联合军备（柴油+32L、废铁+36、芯片+2）', r1: { fuel: 32, scrap: 36, techChips: 2, rep: 16 },
    c2: '要求先给主车加装联合军工火控增幅（永久战力+16）', r2: { permAttack: 16, gold: 3, rep: 14 } },
  { arcId: 'arc_faction', stage: 7, minKm: 705, banner: SCENE_ASSETS.monBoss,     flag: 'fac_s7', fac: 'military', title: '【势力 7/10】击破议会挑拨离间的假电台', speaker: '第四战区 · 冰谷伪基站',
    text: '议会黑手套冒充铁道商盟在频道里散布谣言企图挑起内讧！你凭借全球短波经验一眼识破假频段，率车碾碎了伪基站！',
    c1: '全服曝光伪基站残骸，四大势力声望齐涨 +16！', r1: { gold: 4, techChips: 2, supplyKeys: 2, rep: 18 },
    c2: '缴获伪基站里全部加密黄金与黑盒钥匙', r2: { gold: 6, blackboxKeys: 1, rep: 14 } },
  { arcId: 'arc_faction', stage: 8, minKm: 835, banner: SCENE_ASSETS.zoneGate,    flag: 'fac_s8', fac: 'caravan',  title: '【势力 8/10】冰原万车大集结', speaker: '第五战区 · 集结雪原',
    text: '零下六十八度的极夜雪原上，数千盏车灯连成一条蜿蜒十公里的金色星河！陆沉、雷震、林清、鸦爷四方旗舰齐齐向你的主车靠拢！',
    c1: '在全频发表冲锋动员！全车护甲补满、士气100、战力+18！', r1: { armor: 150, permAttack: 18, morale: 100, rep: 18 },
    c2: '接管联合补给列车海量油粮与稀缺核心', r2: { fuel: 45, food: 14, bioCrystals: 3, techChips: 3, rep: 16 } },
  { arcId: 'arc_faction', stage: 9, minKm: 925, banner: SCENE_ASSETS.monBoss,     flag: 'fac_s9', fac: 'military', title: '【势力 9/10】联合破门 · 轰碎方舟外环铁幕', speaker: '第五战区 · 外环防线',
    text: '方舟议会拉下百米厚的外环钛合金冰闸！四大势力旗舰同时为你压制两侧炮台，把最核心的正面破门荣耀留给了你这台最强陆地列车！',
    c1: '一马当先撞碎方舟外环冰闸！载入极寒纪元史册！', r1: { permAttack: 20, gold: 6, blackboxKeys: 1, rep: 22 },
    c2: '精准齐射摧毁冰闸能源塔，零伤率全军入城！', r2: { techChips: 4, bioCrystals: 4, supplyKeys: 3, rep: 20 } },
  { arcId: 'arc_faction', stage: 10, minKm: 985, banner: SCENE_ASSETS.zoneGate,   flag: 'fac_all_done', fac: 'caravan', title: '【势力终幕 10/10】冰原联合总督加冕', speaker: '第五战区 · 赤道方舟议政厅',
    text: '旧议会土崩瓦解！四大势力共同签署《极寒公路宪章》，一致推举你为新纪元冰原联合总督，所有资源库与开局资金向你无限敞开！',
    c1: '加冕总督！收下全阵营终极宝库（黑盒×2、黄金+10、蓝图大涨）', r1: { blackboxKeys: 2, gold: 10, fuel: 50, scrap: 60, rep: 25 },
    c2: '将总督国库红利存入下一局离岸信托 +¥75,000！', r2: { trust: 75000, gold: 6, blackboxKeys: 1, rep: 25 } },

  // arc_loop / arc_arkzero / arc_smuggler 补齐余下衔接幕 (共 18 幕)
  { arcId: 'arc_loop', stage: 3, minKm: 300, banner: SCENE_ASSETS.crateBlackbox, flag: 'loop_s3', fac: 'syndicate',title: '【循环 3/8】时间黑匣闪回 · 上一次死因画面', speaker: '第二战区 · 黑匣共振',
    text: '脑中黑匣子突然闪过一段冰冷画面——上一次你正是因为在这里省了半桶油没开柴暖，活生生冻僵在方向盘上！这一次你绝不会重蹈覆辙。',
    c1: '铭记上一次教训，瞬间点悟省油与御寒神技（保暖+10、柴油+18L）', r1: { permWarmth: 10, fuel: 18, morale: 10, rep: 6 },
    c2: '顺着上一次记忆摸出桥洞里藏着的 2 块金条与废铁', r2: { gold: 2, scrap: 22, rep: 6 } },
  { arcId: 'arc_loop', stage: 4, minKm: 460, banner: SCENE_ASSETS.crateBlackbox, flag: 'loop_s4', fac: 'syndicate',title: '【循环 4/8】遇见另一位「重生者」的涂鸦', speaker: '第三战区 · 酸雨加油站墙面',
    text: '墙上用焊枪刻着一行让你毛骨悚然的话：“如果你也是第 N 世回来改车的，记住：零号方舟的量子锚点就是我们反复重生的源头！”',
    c1: '把这段绝密线索写入编年史，并取走他留下的军工芯片×2', r1: { techChips: 2, gold: 2, morale: 8, rep: 8 },
    c2: '顺手抄走他在油箱暗格留下的抗冻柴油与纳米贴片', r2: { fuel: 24, item: 'it_nanokit', rep: 8 } },
  { arcId: 'arc_loop', stage: 5, minKm: 685, banner: SCENE_ASSETS.relicForge,    flag: 'loop_s5', fac: 'military', title: '【循环 5/8】血雾镜面回声 · 与上一次的自己对话', speaker: '第四战区 · 量子冰雾',
    text: '血雾中竟折射出一台与你一模一样的残破座驾！电台里传出你自己的声音：“这一次的车比我当年硬十倍……替我冲破 1,000km 去看看无尽深渊！”',
    c1: '跨时空鸣笛致敬！触发黑匣共鸣（永久战力+16、黑盒+1）', r1: { permAttack: 16, blackboxKeys: 1, morale: 16, rep: 12 },
    c2: '吸收上一次残骸里所有的变异晶核与特种装甲钢', r2: { bioCrystals: 4, scrap: 40, rep: 10 } },
  { arcId: 'arc_loop', stage: 6, minKm: 795, banner: SCENE_ASSETS.crateBlackbox, flag: 'loop_s6', fac: 'military', title: '【循环 6/8】破译开局资金的量子签名', speaker: '第四战区尾 · 极密终端',
    text: '你终于明白为什么离岸信托能带到下一局——零号方舟的量子账本不受时间重启影响！你趁机给自己的账户写入了最高级复利签名！',
    c1: '立刻写入量子复利签名（托管信托+¥50,000、黄金+4）', r1: { trust: 50000, gold: 4, rep: 12 },
    c2: '用量子签名兑换 3 把军用空投钥匙与 2 枚军工芯片', r2: { supplyKeys: 3, techChips: 2, rep: 12 } },
  { arcId: 'arc_loop', stage: 7, minKm: 905, banner: SCENE_ASSETS.zoneGate,      flag: 'loop_s7', fac: 'military', title: '【循环 7/8】零号量子锚点的终极召唤', speaker: '第五战区 · 极夜深处',
    text: '黑匣子发烫如炭，直指零号方舟遗迹深处的时间锚点核心：“只要征服零号遗迹或踏入无尽极夜第 5 环带，你便能真正掌控时间线本身！”',
    c1: '锁定终极时间坐标！全车战力+20、护甲上限+35！', r1: { permAttack: 20, permArmor: 35, morale: 20, rep: 15 },
    c2: '先吸满锚点溢出的热能与稀缺材料（柴油+40L、晶核+4、芯片+4）', r2: { fuel: 40, bioCrystals: 4, techChips: 4, rep: 15 } },
  { arcId: 'arc_loop', stage: 8, minKm: 988, banner: SCENE_ASSETS.homeHero,      flag: 'loop_all_done', fac: 'military', title: '【循环终幕 8/8】时间线主宰 · 永冻破局者', speaker: '第五战区 · 因果交汇点',
    text: '无数平行循环中的你在此刻合而为一！你不再是被极寒追杀的逃亡者，而是改写整颗星球命运的陆地列车传奇！',
    c1: '收下全循环终极遗产（黑盒×2、黄金+8、全态满甲！）', r1: { blackboxKeys: 2, gold: 8, armor: 200, morale: 100, rep: 20 },
    c2: '铸造开局资金 +¥85,000，开启无限重来豪车霸业！', r2: { trust: 85000, blackboxKeys: 1, supplyKeys: 3, rep: 20 } },

  { arcId: 'arc_arkzero', stage: 4, minKm: 185, banner: SCENE_ASSETS.zoneBridge,  flag: 'ark_s4', fac: 'survivor', title: '【零号 4/9】冰桥下的 ARK-0 急救胶囊', speaker: '第二战区 · 桥墩冰隙',
    text: '你在冰桥桥墩下发现了刻着 ARK-0 编号的军用求生胶囊，里面装着完整的旧世零号方舟工程蓝图残页与急救箱。',
    c1: '收回工程蓝图与胶囊物资（药品+3、芯片+2、废铁+20）', r1: { med: 3, techChips: 2, scrap: 20, rep: 10 },
    c2: '用胶囊里的应急油料直接灌满副油箱（柴油+26L）', r2: { fuel: 26, scrap: 16, rep: 8 } },
  { arcId: 'arc_arkzero', stage: 5, minKm: 525, banner: SCENE_ASSETS.zoneAcid,    flag: 'ark_s5', fac: 'military', title: '【零号 5/9】零号总工程师「白教授」密电', speaker: '第三战区 · 加密频段',
    text: '白教授通过中继站联系到你：“年轻人，一号方舟只救权贵，而零号方舟是为所有拼命活下来的人造的！我在极夜等你重启创世熔炉！”',
    c1: '与白教授同步暗号并领取远程空投（空投钥匙×2、芯片+2）', r1: { supplyKeys: 2, techChips: 2, morale: 12, rep: 12 },
    c2: '请白教授发送零号装甲锻造参数（永久护甲上限+28）', r2: { permArmor: 28, scrap: 26, rep: 12 } },
  { arcId: 'arc_arkzero', stage: 6, minKm: 665, banner: SCENE_ASSETS.zoneBlood,   flag: 'ark_s6', fac: 'survivor', title: '【零号 6/9】血雾中幸存的零号巡逻艇', speaker: '第四战区 · 冰谷哨卡',
    text: '一支坚守十年的零号方舟雪地巡逻队在血雾里认出了你车头的 ARK-0 识别信号！他们激动地敬礼，并为你补充最稀缺的纳米贴片与黄金。',
    c1: '接受巡逻队补给并邀请他们汇入南下总攻纵队', r1: { item: 'it_nanokit', gold: 4, fuel: 28, rep: 14 },
    c2: '交换血雾全图雷达数据（永久战力+16、晶核+3）', r2: { permAttack: 16, bioCrystals: 3, rep: 14 } },
  { arcId: 'arc_arkzero', stage: 7, minKm: 780, banner: SCENE_ASSETS.zoneGate,    flag: 'ark_s7', fac: 'survivor', title: '【零号 7/9】重启极夜零号副地热井', speaker: '第四战区尾 · 地热井口',
    text: '在白教授指引下，你用主车引擎拉动了冻结的零号副地热阀门！滚烫的蒸汽冲破暴雪直上云霄，方圆十公里瞬间回暖！',
    c1: '趁地热融冰掘出掩埋的军工芯片×3与绝密黑盒×1！', r1: { techChips: 3, blackboxKeys: 1, permWarmth: 12, rep: 16 },
    c2: '宣布向所有过路幸存者免费开放此暖区，收获海量声望与金条', r2: { gold: 5, fuel: 30, morale: 18, rep: 20 } },
  { arcId: 'arc_arkzero', stage: 8, minKm: 915, banner: SCENE_ASSETS.zoneGate,    flag: 'ark_s8', fac: 'survivor', title: '【零号 8/9】白教授亲授「零号领航员勋章」', speaker: '第五战区 · 零号外港',
    text: '头发花白的白教授站在暴雪中为你打开了零号外港重门：“你是唯一把民用车改造成陆地移动方舟的奇迹！零号遗迹全部秘密已向你敞开！”',
    c1: '接过领航员勋章（永久战力+20、护甲+35、芯片+3）', r1: { permAttack: 20, permArmor: 35, techChips: 3, rep: 18 },
    c2: '接收零号外港全部能源储备（柴油+45L、废铁+55、黄金+5）', r2: { fuel: 45, scrap: 55, gold: 5, rep: 18 } },
  { arcId: 'arc_arkzero', stage: 9, minKm: 982, banner: SCENE_ASSETS.homeHero,    flag: 'ark_all_done', fac: 'survivor', title: '【零号终幕 9/9】双舟并立 · 人类永不熄灭', speaker: '第五战区 · 零号创世大厅',
    text: '随着你的到来，零号方舟与一号赤道方舟的地热电网正式联通！漫长永夜里，人类终于拥有了真正的家！',
    c1: '收下零号创世大礼（黑盒×2、黄金+8、晶核+4、芯片+4）', r1: { blackboxKeys: 2, gold: 8, bioCrystals: 4, techChips: 4, rep: 25 },
    c2: '开启零号局外能源分红（托管信托+¥70,000、钥匙×3）', r2: { trust: 70000, supplyKeys: 3, rep: 22 } },

  { arcId: 'arc_smuggler', stage: 4, minKm: 315, banner: SCENE_ASSETS.evGold,     flag: 'smug_s4', fac: 'syndicate',title: '【暗网 4/9】截获黑市走私雪地车队暗号', speaker: '第二战区 · 冰原暗道',
    text: '你破解了黑市走私车队专用的短波暗语，顺藤摸瓜在雪谷里发现了一处无主的中转暗仓，满地都是硬通货！',
    c1: '不客气收下暗仓全部足金与抗冻柴油（黄金+3、柴油+20L）', r1: { gold: 3, fuel: 20, rep: 10 },
    c2: '原封不动通知鸦爷领功，获赠军用空投钥匙×2与黑市高额声望', r2: { supplyKeys: 2, scrap: 24, rep: 16 } },
  { arcId: 'arc_smuggler', stage: 5, minKm: 430, banner: SCENE_ASSETS.evGold,     flag: 'smug_s5', fac: 'syndicate',title: '【暗网 5/9】黑市地下拍卖会的真正压轴品', speaker: '第三战区 · 秘密拍卖场',
    text: '鸦爷把你带进只有顶级车王才能进的 VIP 内场，台上的压轴品竟是一套旧世特种车用磁能核心与一箱未开封黄金！',
    c1: '凭暗网特权直接底价拿下磁能核心（永久战力+14、芯片+2）', r1: { permAttack: 14, techChips: 2, rep: 12 },
    c2: '反手把内场高价拍品转卖给土豪，净赚黄金+5与开局资金+¥30,000', r2: { gold: 5, trust: 30000, rep: 12 } },
  { arcId: 'arc_smuggler', stage: 6, minKm: 630, banner: SCENE_ASSETS.zoneBlood,  flag: 'smug_s6', fac: 'syndicate',title: '【暗网 6/9】血雾地下走私隧道的铁轨暗门', speaker: '第四战区 · 走私冰道',
    text: '鸦爷的暗网地图标出了一条绕开血雾重兵的地下走私隧道，沿途还堆着前人来不及运走的走私军火！',
    c1: '全速穿过暗道推进 +18km 并搬空走私穿甲弹与黄金！', r1: { km: 18, gold: 4, item: 'it_ap_shell', rep: 12 },
    c2: '慢下来细细拆走隧道里的特种钢板与变异晶核', r2: { scrap: 38, bioCrystals: 3, rep: 10 } },
  { arcId: 'arc_smuggler', stage: 7, minKm: 790, banner: SCENE_ASSETS.crateBlackbox, flag: 'smug_s7', fac: 'syndicate',title: '【暗网 7/9】鸦爷遭议会黑手套围剿求助', speaker: '第四战区尾 · 暗网加密求救',
    text: '一向从容的鸦爷突然发来最高级求救：“议会那帮老狐狸想在极夜前灭口黑市！兄弟拉我一把，整个暗网地下金库分你一半！”',
    c1: '一脚油门冲进去轰退议会杀手，救出鸦爷主车！（黑盒+1、黄金+6）', r1: { blackboxKeys: 1, gold: 6, rep: 20 },
    c2: '远程用电磁炮掩护鸦爷突围并顺手缴获杀手芯片×3', r2: { techChips: 3, gold: 4, rep: 16 } },
  { arcId: 'arc_smuggler', stage: 8, minKm: 895, banner: SCENE_ASSETS.evGold,     flag: 'smug_s8', fac: 'syndicate',title: '【暗网 8/9】暗网百商同盟为你断绝议会补给', speaker: '第五战区 · 极夜商路',
    text: '获救的鸦爷立刻下令全冰原地下暗网全面断供方舟议会！大量原本运往议会的顶级柴油、金条与芯片全部改道送到了你的列车旁！',
    c1: '笑纳全部截胡军备（柴油+42L、芯片+3、黄金+5）', r1: { fuel: 42, techChips: 3, gold: 5, rep: 16 },
    c2: '直接折算进你的开局资金账户（+¥60,000）', r2: { trust: 60000, gold: 4, rep: 16 } },
  { arcId: 'arc_smuggler', stage: 9, minKm: 970, banner: SCENE_ASSETS.evGold,     flag: 'smug_all_done', fac: 'syndicate',title: '【暗网终幕 9/9】冰原暗网之王 · 豪门', speaker: '第五战区 · 暗网黄金殿',
    text: '鸦爷将象征暗网最高权柄的黑金徽章交到你手里：“从今往后，这片冰原上每一笔黄金、每一把绝密黑盒，都听你号令！”',
    c1: '执掌暗网霸权！领取黑盒×2、黄金+10、开局资金+¥50,000！', r1: { blackboxKeys: 2, gold: 10, trust: 50000, rep: 25 },
    c2: '用暗网最高工艺全面升级战车（战力+22、护甲+40、钥匙×3）', r2: { permAttack: 22, permArmor: 40, supplyKeys: 3, rep: 22 } },
];

function applySagaReward(s, rw, fac) {
  const parts = [];
  if (rw.fuel) { s.fuel = Math.max(0, (s.fuel || 0) + rw.fuel); parts.push(`柴油${rw.fuel > 0 ? '+' : ''}${rw.fuel}L`); }
  if (rw.food) { s.food += rw.food; parts.push(`口粮+${rw.food}天`); }
  if (rw.scrap) { s.scrap += rw.scrap; parts.push(`废铁+${rw.scrap}`); }
  if (rw.med) { s.med += rw.med; parts.push(`药品+${rw.med}`); }
  if (rw.morale) { s.morale = Math.min(100, (s.morale || 50) + rw.morale); parts.push(`士气+${rw.morale}`); }
  if (rw.armor) { s.armor += rw.armor; parts.push(`修甲+${rw.armor}`); }
  if (rw.km) { s.km += rw.km; parts.push(`推进+${rw.km}km`); }
  if (rw.gold) { s.goldLoot += rw.gold; parts.push(`黄金+${rw.gold}`); }
  if (rw.techChips) { s.techChips = (s.techChips || 0) + rw.techChips; parts.push(`芯片+${rw.techChips}`); }
  if (rw.bioCrystals) { s.bioCrystals = (s.bioCrystals || 0) + rw.bioCrystals; parts.push(`晶核+${rw.bioCrystals}`); }
  if (rw.supplyKeys) { s.supplyKeys += rw.supplyKeys; parts.push(`空投钥匙+${rw.supplyKeys}`); }
  if (rw.blackboxKeys) { s.blackboxKeys += rw.blackboxKeys; parts.push(`绝密黑盒+${rw.blackboxKeys}`); }
  if (rw.trust) { s.pendingVaultDeposit = (s.pendingVaultDeposit || 0) + rw.trust; parts.push(`下一局信托+¥${rw.trust.toLocaleString()}`); }
  if (rw.permAttack) { s.shopBuffs.attack = (s.shopBuffs.attack || 0) + rw.permAttack; parts.push(`永久战力+${rw.permAttack}`); }
  if (rw.permArmor) { s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + rw.permArmor; parts.push(`护甲上限+${rw.permArmor}`); }
  if (rw.permWarmth) { s.shopBuffs.warmth = (s.shopBuffs.warmth || 0) + rw.permWarmth; parts.push(`永久保暖+${rw.permWarmth}℃`); }
  if (rw.item) { s.items[rw.item] = (s.items[rw.item] || 0) + 1; parts.push('战术弹药×1'); }
  if (rw.rep && fac) { bumpRep(s, fac, rw.rep); parts.push(`势力声望+${rw.rep}`); }
  return parts;
}

export const TOTAL_SAGA_CHAPTERS = 24 + SAGA_CHAPTER_SEEDS.length; // 110 幕跨阶段联通长剧情！

export function getNextSagaChapter(run, meta) {
  const ap = run.arcProgress || {};
  const km = run.km || 0;
  for (const ch of SAGA_CHAPTER_SEEDS) {
    const curStage = ap[ch.arcId] || 0;
    // 顺序联通：只有完成了前一幕（或起始幕）且行驶达到里程门槛才会无缝触发下一幕！
    if (curStage === ch.stage - 1 && km >= ch.minKm) {
      // 黑匣循环链要求第 2 世+
      if (ch.arcId === 'arc_loop' && (meta?.runs || 0) < 1) continue;
      // 老周寻亲后续幕要求老周在车上
      if (ch.arcId === 'arc_zhou' && !run.crew?.some((c) => c.id === 'zhou')) continue;
      return {
        id: `saga_${ch.arcId}_s${ch.stage}`,
        isStoryArc: true,
        arcId: ch.arcId,
        title: ch.title,
        speaker: ch.speaker,
        banner: ch.banner,
        text: ch.text,
        choices: [
          {
            label: ch.c1,
            tag: `推进联通故事链 · 第 ${ch.stage} 幕`,
            effect: (s) => {
              s.arcProgress[ch.arcId] = ch.stage;
              s.worldFlags[ch.flag] = true;
              const got = applySagaReward(s, ch.r1, ch.fac);
              recordNews(s, `刚刚在 ${s.km}km 完成了剧情【${ch.title}】并做出果断抉择！`);
              return `你做出了关键抉择，推动【${ch.title}】迈入下一章！收获：${got.join('、')}。（全球短波频道与相关 NPC 已实时知晓此事！）`;
            },
          },
          {
            label: ch.c2,
            tag: `备选分支 · 免费保底推进`,
            effect: (s) => {
              s.arcProgress[ch.arcId] = ch.stage;
              s.worldFlags[ch.flag] = true;
              const got = applySagaReward(s, ch.r2, ch.fac);
              recordNews(s, `在 ${s.km}km 处理了【${ch.title}】，引发冰原短波频道热议！`);
              return `你选择了稳健/另类方案推动【${ch.title}】！收获：${got.join('、')}。（世界局势已同步演进！）`;
            },
          },
        ],
      };
    }
  }
  return null;
}

export { SAGA_CHAPTER_SEEDS };
