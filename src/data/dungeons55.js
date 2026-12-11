// 《这车我改定了》v11.0 全战区 55 座极寒深度多层副本总库（6大战区 × 3阶难度 = 165种挑战！）
// 每一座副本拥有独立名称、剧情/情报联动、3~4层探索房间（解密捷径/精英战/关底Boss）与搜打撤撤离机制！

import { SCENE_ASSETS } from './catalog.js?v=110';

export const DUNGEON_SECTORS = [
  { id: 'all',    label: '全部55本' },
  { id: 's1',     label: '死城(10)' },
  { id: 's2',     label: '冰桥(10)' },
  { id: 's3',     label: '酸雨(10)' },
  { id: 's4',     label: '血雾(10)' },
  { id: 's5',     label: '方舟(8)' },
  { id: 's6',     label: '深渊(7)' },
];

const DUNGEON_SEEDS = [
  // === 第一战区 · 冰封死城（0–180km，10座副本） ===
  { id: 'dng_01', sector: 's1', zoneReq: 0,   pow: 68,  fuel: 6,  fac: 'mutant',   banner: SCENE_ASSETS.supermarket,   name: '冰封地下冷链枢纽',     boss: '极寒屠夫 · 冷链收割者',     link: '联动前七天冷库囤货与变异起源第1幕',        drop: '口粮 / 废铁 / 晶核 / 钥匙 / 钻石',       intelKey: null,           flagKey: null,            dia: 25, bp: 2 },
  { id: 'dng_02', sector: 's1', zoneReq: 15,  pow: 74,  fuel: 6,  fac: 'eldritch', banner: SCENE_ASSETS.zoneCity,      name: '地铁3号线冰封停尸站',   boss: '冻轨噬魂者 · 3号列车长',   link: '联动【幽灵列车北极号】故事链第1幕',          drop: '废铁 / 药品 / 晶核 / 钻石',              intelKey: null,           flagKey: 'convoy_s1',     dia: 26, bp: 2 },
  { id: 'dng_03', sector: 's1', zoneReq: 25,  pow: 78,  fuel: 6,  fac: 'mutant',   banner: SCENE_ASSETS.hospital,      name: '市立三甲急诊大楼',     boss: '变异麻醉主刀兽',           link: '联动苏婉医生与【移动学堂孤儿院】线索',      drop: '药品 / 晶核 / 纳米贴片 / 钻石',          intelKey: null,           flagKey: 'refugee_s1',    dia: 28, bp: 2 },
  { id: 'dng_04', sector: 's1', zoneReq: 40,  pow: 84,  fuel: 7,  fac: 'human',    banner: SCENE_ASSETS.garageMod,     name: '城西重汽改装基地',     boss: '焊枪暴徒 · 铁砧老大',       link: '联动老周机械师与前七天汽修厂恩怨',          drop: '废铁 / 柴油 / 空投钥匙 / 钻石',          intelKey: null,           flagKey: 'zhou_hired',    dia: 28, bp: 2 },
  { id: 'dng_05', sector: 's1', zoneReq: 55,  pow: 90,  fuel: 7,  fac: 'human',    banner: SCENE_ASSETS.bank,          name: '市中心金库地下层',     boss: '武装劫钞团 · 金牙队长',     link: '联动金融街套现与鸦爷暗网第一单',            drop: '黄金 / 跨世信托 / 废铁 / 钻石',          intelKey: null,           flagKey: null,            dia: 30, bp: 3 },
  { id: 'dng_06', sector: 's1', zoneReq: 70,  pow: 96,  fuel: 7,  fac: 'mech',     banner: SCENE_ASSETS.monMech,       name: '冻僵高架立交枢纽',     boss: '暴走市政除雪机甲 MK-II',   link: '联动【失控寒霜智脑】故事链源代码',          drop: '军工芯片 / 废铁 / EMP雷 / 钻石',         intelKey: null,           flagKey: 'ai_s1',         dia: 30, bp: 3 },
  { id: 'dng_07', sector: 's1', zoneReq: 90,  pow: 102, fuel: 7,  fac: 'mech',     banner: SCENE_ASSETS.salvageDepot,  name: '城北热电厂煤仓',       boss: '熔炉守卫 · 高压蒸汽机兵',   link: '联动第8天全城大断电真相调查',              drop: '柴油 / 废铁 / 芯片 / 钻石',              intelKey: null,           flagKey: 'meteor_trace',  dia: 32, bp: 3 },
  { id: 'dng_08', sector: 's1', zoneReq: 110, pow: 108, fuel: 7,  fac: 'human',    banner: SCENE_ASSETS.shopArms,      name: '旧世武警战备装备库',   boss: '叛逃特勤重装小队',         link: '联动雷震指挥官与军工残部声望',              drop: '穿甲弹 / 废铁 / 芯片 / 空投钥匙',        intelKey: null,           flagKey: null,            dia: 34, bp: 3 },
  { id: 'dng_09', sector: 's1', zoneReq: 135, pow: 114, fuel: 8,  fac: 'mutant',   banner: SCENE_ASSETS.monMutant,     name: '老旧防空地下商城',     boss: '霜狼母体 · 幽蓝狼王',       link: '联动【极寒变异起源】活体冰晶线索',          drop: '晶核 / 口粮 / 黄金 / 钻石',              intelKey: null,           flagKey: 'bio_sample',    dia: 35, bp: 3 },
  { id: 'dng_10', sector: 's1', zoneReq: 155, pow: 122, fuel: 8,  fac: 'human',    banner: SCENE_ASSETS.freight,       name: '暴雪物流国际分拨中心', boss: '高架车霸 · 铁钩副手',       link: '联动【荒野十冠车王争霸】首轮资格',          drop: '柴油 / 废铁 / 黄金 / 空投钥匙',          intelKey: null,           flagKey: 'arena_s1',      dia: 38, bp: 3 },

  // === 第二战区 · 跨江冰桥（180–380km，10座副本） ===
  { id: 'dng_11', sector: 's2', zoneReq: 180, pow: 138, fuel: 8,  fac: 'mech',     banner: SCENE_ASSETS.zoneBridge,    name: '0714 旧世军工防空洞',  boss: '铁幕泰坦蛛 · 0714守卫',     link: '持有密码【0714】可走免战 VIP 军火捷径！',   drop: '芯片 / 穿甲弹 / EMP雷 / 钥匙 / 钻石',    intelKey: 'bunker_0714',  flagKey: null,            dia: 40, bp: 4 },
  { id: 'dng_12', sector: 's2', zoneReq: 195, pow: 144, fuel: 8,  fac: 'human',    banner: SCENE_ASSETS.evRaider,      name: '跨江大桥南锚碇堡垒',   boss: '桥头税官 · 铁链狂徒',       link: '联动北方铁道商盟护镖支线',                  drop: '黄金 / 柴油 / 废铁 / 钻石',              intelKey: null,           flagKey: null,            dia: 42, bp: 4 },
  { id: 'dng_13', sector: 's2', zoneReq: 215, pow: 150, fuel: 8,  fac: 'eldritch', banner: SCENE_ASSETS.zoneBridge,    name: '冰封巨轮「北极星号」', boss: '冻海幽灵船长',             link: '联动【幽灵列车北极号】江面信号共振',        drop: '黄金 / 晶核 / 驱雾弹 / 钻石',            intelKey: null,           flagKey: 'convoy_s3',     dia: 44, bp: 4 },
  { id: 'dng_14', sector: 's2', zoneReq: 235, pow: 156, fuel: 9,  fac: 'mech',     banner: SCENE_ASSETS.signalTower,   name: '旧世水电站深层涡轮井', boss: '冰涡电磁核心机兵',         link: '联动【失控寒霜智脑】电力节点',              drop: '芯片 / 废铁 / 柴油 / 钻石',              intelKey: null,           flagKey: 'ai_s3',         dia: 44, bp: 4 },
  { id: 'dng_15', sector: 's2', zoneReq: 255, pow: 162, fuel: 9,  fac: 'human',    banner: SCENE_ASSETS.gasStation,    name: '江北地下战备油库',     boss: '油霸武装机枪排',           link: '联动全球短波频道商盟油荒警报',              drop: '海量柴油 / 黄金 / 燃烧弹 / 钻石',        intelKey: null,           flagKey: null,            dia: 46, bp: 4 },
  { id: 'dng_16', sector: 's2', zoneReq: 275, pow: 168, fuel: 9,  fac: 'human',    banner: SCENE_ASSETS.evRaider,      name: '冰桥妇幼避难站外围',   boss: '血手掠夺者先锋营',         link: '联动【老周与小禾寻亲】主线第2幕',          drop: '药品 / 口粮 / 空投钥匙 / 钻石',          intelKey: null,           flagKey: 'zhou_hired',    dia: 48, bp: 4 },
  { id: 'dng_17', sector: 's2', zoneReq: 295, pow: 174, fuel: 9,  fac: 'mech',     banner: SCENE_ASSETS.freight,       name: '冻土铁路重装编组站',   boss: '脱轨装甲车头 · 铁犀',       link: '联动【零号方舟撤离协议】专列残骸',          drop: '废铁 / 芯片 / 钥匙 / 钻石',              intelKey: null,           flagKey: 'arkzero_box',   dia: 48, bp: 4 },
  { id: 'dng_18', sector: 's2', zoneReq: 315, pow: 182, fuel: 9,  fac: 'mutant',   banner: SCENE_ASSETS.monMutant,     name: '江底冰封沉管隧道',     boss: '冰鳞双头鳄王',             link: '联动【移动学堂】过江护送捷径',              drop: '晶核 / 废铁 / 纳米贴片 / 钻石',          intelKey: null,           flagKey: 'refugee_s3',    dia: 50, bp: 5 },
  { id: 'dng_19', sector: 's2', zoneReq: 340, pow: 190, fuel: 9,  fac: 'mech',     banner: SCENE_ASSETS.signalTower,   name: '冰川气象前哨观测站',   boss: '冷核频段防卫炮塔阵',       link: '联动【气象武器阴谋】冷核押运车',            drop: '芯片 / 黄金 / 黑盒碎片 / 钻石',          intelKey: null,           flagKey: 'coldcore_freq', dia: 50, bp: 5 },
  { id: 'dng_20', sector: 's2', zoneReq: 360, pow: 198, fuel: 10, fac: 'human',    banner: SCENE_ASSETS.monBoss,       name: '失联特种装甲旅残骸',   boss: '断桥黑鹰突击连长',         link: '联动【荒野十冠车王争霸】冰桥总决赛',        drop: '芯片 / 黄金 / 绝密黑盒 / 钻石',          intelKey: null,           flagKey: 'arena_s3',      dia: 52, bp: 5 },

  // === 第三战区 · 酸雨重工（380–600km，10座副本） ===
  { id: 'dng_21', sector: 's3', zoneReq: 380, pow: 220, fuel: 10, fac: 'mutant',   banner: SCENE_ASSETS.zoneAcid,      name: '731 酸雨化工母厂',     boss: '蚀骨母皇 · 酸骸巨蜥',       link: '联动【极寒变异起源】林博士血清线！',        drop: '5晶核 / 永久战力 / 绝密黑盒 / 钻石',     intelKey: null,           flagKey: 'bio_sample',    dia: 55, bp: 6 },
  { id: 'dng_22', sector: 's3', zoneReq: 400, pow: 228, fuel: 10, fac: 'mech',     banner: SCENE_ASSETS.zoneAcid,      name: '重型炼钢厂一号高炉',   boss: '熔铁泰坦 · 钢水巨像',       link: '联动熔炉车厢图纸与特种合金锻造',            drop: '海量废铁 / 芯片 / 燃烧弹 / 钻石',        intelKey: null,           flagKey: null,            dia: 56, bp: 6 },
  { id: 'dng_23', sector: 's3', zoneReq: 420, pow: 235, fuel: 10, fac: 'mutant',   banner: SCENE_ASSETS.shopBio,       name: '酸蚀核废水处理池',     boss: '腐液深渊水蛭王',           link: '联动林博士地下实验室样本回收',              drop: '晶核 / 药品 / 永久保暖 / 钻石',          intelKey: null,           flagKey: 'bio_sample',    dia: 58, bp: 6 },
  { id: 'dng_24', sector: 's3', zoneReq: 440, pow: 242, fuel: 10, fac: 'human',    banner: SCENE_ASSETS.evGold,        name: '黑市地下拍卖黑库',     boss: '黑市金库卫队长 · 毒蛇',     link: '持有【拍卖托儿情报】可直穿二楼密道！',      drop: '黄金 / 绝密黑盒 / 跨世信托 / 钻石',      intelKey: 'auction_scam', flagKey: 'smuggler_deal', dia: 60, bp: 6 },
  { id: 'dng_25', sector: 's3', zoneReq: 465, pow: 250, fuel: 11, fac: 'mech',     banner: SCENE_ASSETS.monMech,       name: '废弃主战坦克兵工厂',   boss: '失控99式重装测试车',       link: '联动雷震军工残部重火计划',                  drop: '芯片 / 废铁 / 穿甲弹 / 空投钥匙',        intelKey: null,           flagKey: null,            dia: 60, bp: 6 },
  { id: 'dng_26', sector: 's3', zoneReq: 485, pow: 258, fuel: 11, fac: 'mutant',   banner: SCENE_ASSETS.shopBio,       name: '林博士地下基因冷库',   boss: '失控实验体 · 零号雪猿',     link: '联动【极寒变异共生】第2幕深层秘库',        drop: '晶核 / 永久战力+12 / 钻石',              intelKey: null,           flagKey: 'bio_symbiote',  dia: 62, bp: 7 },
  { id: 'dng_27', sector: 's3', zoneReq: 510, pow: 266, fuel: 11, fac: 'eldritch', banner: SCENE_ASSETS.zoneAcid,      name: '毒雾深层矿井4号坑',    boss: '酸雾掘地虫母',             link: '联动卡特彼勒矿山巨兽图纸残页',              drop: '废铁 / 黄金 / 晶核 / 钻石',              intelKey: null,           flagKey: null,            dia: 64, bp: 7 },
  { id: 'dng_28', sector: 's3', zoneReq: 535, pow: 274, fuel: 11, fac: 'human',    banner: SCENE_ASSETS.shopCaravan,   name: '钢铁商盟酸雨前哨',     boss: '叛变商盟装甲押运团',       link: '联动【商盟与军工争夺战】主线冲突',          drop: '柴油 / 黄金 / 空投钥匙 / 钻石',          intelKey: null,           flagKey: null,            dia: 66, bp: 7 },
  { id: 'dng_29', sector: 's3', zoneReq: 560, pow: 282, fuel: 11, fac: 'mech',     banner: SCENE_ASSETS.monMech,       name: '旧世军用无人机蜂巢',   boss: '蜂群母舰 · 苍穹编织者',     link: '联动【失控寒霜智脑】第5幕核心节点',        drop: '芯片 / EMP雷 / 绝密黑盒 / 钻石',         intelKey: null,           flagKey: 'ai_s5',         dia: 68, bp: 7 },
  { id: 'dng_30', sector: 's3', zoneReq: 580, pow: 292, fuel: 12, fac: 'human',    banner: SCENE_ASSETS.evRaider,      name: '酸雨重工炼油联合体',   boss: '周豪残党 · 狂飙烈焰团',     link: '联动【复仇终幕】林薇薇与周豪余党清剿',      drop: '海量柴油 / 黄金 / 黑盒 / 钻石',          intelKey: null,           flagKey: 'grudge_arc_done',dia: 70, bp: 8 },

  // === 第四战区 · 暗红血雾（600–820km，10座副本） ===
  { id: 'dng_31', sector: 's4', zoneReq: 600, pow: 315, fuel: 12, fac: 'eldritch', banner: SCENE_ASSETS.zoneBlood,     name: '9901 气象武器实验塔',  boss: '寒渊投影 · 冷核原型机',     link: '持有【9901密钥】可免战直入主控机房拿铁证！', drop: '气象铁证 / 黑盒 / 芯片 / 75钻',          intelKey: 'tower_9901',   flagKey: 'coldcore_freq', dia: 75, bp: 9 },
  { id: 'dng_32', sector: 's4', zoneReq: 620, pow: 322, fuel: 12, fac: 'eldritch', banner: SCENE_ASSETS.monEldritch,   name: '血雾深渊地下地铁枢纽', boss: '血轨吞噬者 · 幽灵机车',     link: '联动【幽灵列车北极号】血雾核心章',          drop: '晶核 / 驱雾弹 / 黄金 / 钻石',            intelKey: null,           flagKey: 'convoy_s6',     dia: 76, bp: 9 },
  { id: 'dng_33', sector: 's4', zoneReq: 640, pow: 330, fuel: 12, fac: 'eldritch', banner: SCENE_ASSETS.hospital,      name: '血雾极寒精神病院禁区', boss: '妄念收割者 · 猩红院长',     link: '联动血雾精神污染源头调查',                  drop: '药品 / 晶核 / 绝密黑盒 / 钻石',          intelKey: null,           flagKey: null,            dia: 78, bp: 9 },
  { id: 'dng_34', sector: 's4', zoneReq: 660, pow: 338, fuel: 12, fac: 'mech',     banner: SCENE_ASSETS.signalTower,   name: '失控高能电磁炮阵地',   boss: '轨炮堡垒 · 雷神一号',       link: '联动沈秋武器设计师终极蓝图',                drop: '芯片 / 废铁 / 永久战力 / 钻石',          intelKey: null,           flagKey: null,            dia: 80, bp: 9 },
  { id: 'dng_35', sector: 's4', zoneReq: 680, pow: 346, fuel: 13, fac: 'mutant',   banner: SCENE_ASSETS.monMutant,     name: '霜骨巨兽冰窟繁殖巢',   boss: '极寒巨兽幼皇 · 霜骨霸主',   link: '联动【极寒变异起源】终局巨兽线',            drop: '6晶核 / 永久护甲 / 钻石',                intelKey: null,           flagKey: 'bio_sample',    dia: 82, bp: 10 },
  { id: 'dng_36', sector: 's4', zoneReq: 700, pow: 354, fuel: 13, fac: 'mech',     banner: SCENE_ASSETS.crateBlackbox, name: '红砖水塔跨世黑匣密室', boss: '时间锚点防卫影卫',         link: '联动【跨世轮回黑匣密室】前世坐标',          drop: '黄金 / 芯片 / 绝密黑盒 / 钻石',          intelKey: null,           flagKey: 'loop_vault_coord',dia: 84, bp: 10 },
  { id: 'dng_37', sector: 's4', zoneReq: 725, pow: 362, fuel: 13, fac: 'eldritch', banner: SCENE_ASSETS.zoneBlood,     name: '暗红血雾幽灵船坞',     boss: '猩红破冰舰灵',             link: '联动极寒海岸线废弃舰队档案',                drop: '废铁 / 黄金 / 驱雾弹 / 钻石',            intelKey: null,           flagKey: null,            dia: 86, bp: 10 },
  { id: 'dng_38', sector: 's4', zoneReq: 750, pow: 372, fuel: 13, fac: 'mech',     banner: SCENE_ASSETS.workbench,     name: '旧世科研总院地下9层',  boss: '寒霜智脑分身 · 逻辑审判者', link: '联动【失控寒霜智脑】主脑觉醒章',            drop: '芯片 / 晶核 / 绝密黑盒 / 钻石',          intelKey: null,           flagKey: 'ai_s7',         dia: 88, bp: 10 },
  { id: 'dng_39', sector: 's4', zoneReq: 775, pow: 382, fuel: 14, fac: 'human',    banner: SCENE_ASSETS.evGold,        name: '暗网走私冰雪大地窖',   boss: '血雾走私王 · 断指屠夫',     link: '联动【鸦爷走私帝国】血雾暗网金库',          drop: '8黄金 / 跨世信托 / 黑盒 / 钻石',         intelKey: null,           flagKey: 'smuggler_vault',dia: 90, bp: 11 },
  { id: 'dng_40', sector: 's4', zoneReq: 800, pow: 392, fuel: 14, fac: 'eldritch', banner: SCENE_ASSETS.monEldritch,   name: '血月祭坛冻土裂谷',     boss: '寒渊织梦主宰',             link: '联动血月异变潮与第四战区终极封印',          drop: '晶核 / 芯片 / 绝密黑盒 / 钻石',          intelKey: null,           flagKey: null,            dia: 92, bp: 11 },

  // === 第五战区 · 极夜方舟（820–1000km，8座副本） ===
  { id: 'dng_41', sector: 's5', zoneReq: 820, pow: 430, fuel: 15, fac: 'human',    banner: SCENE_ASSETS.zoneGate,      name: '零号方舟 · 极夜遗迹',  boss: '方舟旧主 · 零号永冻引擎',   link: '联动【零号方舟撤离协议】终极团本！',        drop: '120钻 / 2黑盒 / 15蓝图 / 永久战力',      intelKey: null,           flagKey: 'arkzero_coord', dia: 120, bp: 15 },
  { id: 'dng_42', sector: 's5', zoneReq: 845, pow: 442, fuel: 15, fac: 'mech',     banner: SCENE_ASSETS.zoneGate,      name: '赤道地热主干深井',     boss: '地热钻探巨无霸',           link: '联动赤道方舟供暖核心真相',                  drop: '芯片 / 废铁 / 永久保暖 / 钻石',          intelKey: null,           flagKey: null,            dia: 100, bp: 12 },
  { id: 'dng_43', sector: 's5', zoneReq: 870, pow: 455, fuel: 15, fac: 'human',    banner: SCENE_ASSETS.monBoss,       name: '议会黑手套秘密机场',   boss: '黑手套空降装甲旅长',       link: '联动【气象武器阴谋】终幕截杀团大本营',      drop: '黄金 / 穿甲弹 / 绝密黑盒 / 钻石',        intelKey: null,           flagKey: 'meteor_truth_taken', dia: 105, bp: 13 },
  { id: 'dng_44', sector: 's5', zoneReq: 895, pow: 468, fuel: 15, fac: 'mech',     banner: SCENE_ASSETS.signalTower,   name: '永冻星舰地下发射井',   boss: '近地轨道防卫机皇',         link: '联动高空轨道微波武器发射枢纽',              drop: '芯片 / 绝密黑盒 / 13蓝图 / 钻石',        intelKey: null,           flagKey: 'orbital_support', dia: 110, bp: 13 },
  { id: 'dng_45', sector: 's5', zoneReq: 920, pow: 482, fuel: 16, fac: 'human',    banner: SCENE_ASSETS.monBoss,       name: '方舟外环重型防空炮台', boss: '方舟守门督军 · 铁幕元帅',   link: '联动【四大势力总决战】外环突破',            drop: '黄金 / 芯片 / 钥匙 / 钻石',              intelKey: null,           flagKey: null,            dia: 112, bp: 14 },
  { id: 'dng_46', sector: 's5', zoneReq: 945, pow: 496, fuel: 16, fac: 'human',    banner: SCENE_ASSETS.evGold,        name: '旧世央行极地黄金库',   boss: '极地金库自律重装卫队',     link: '联动跨世暗账终极暴富宝库',                  drop: '12黄金 / 跨世信托+¥8万 / 钻石',          intelKey: null,           flagKey: null,            dia: 115, bp: 14 },
  { id: 'dng_47', sector: 's5', zoneReq: 965, pow: 512, fuel: 16, fac: 'mech',     banner: SCENE_ASSETS.zoneGate,      name: '冰川轨道电梯基座',     boss: '天穹升降机守护巨神',       link: '联动【失控寒霜智脑】终局上传点',            drop: '芯片 / 晶核 / 绝密黑盒 / 钻石',          intelKey: null,           flagKey: 'ai_s9',         dia: 118, bp: 15 },
  { id: 'dng_48', sector: 's5', zoneReq: 985, pow: 528, fuel: 16, fac: 'mutant',   banner: SCENE_ASSETS.monBoss,       name: '极夜核动力破冰母港',   boss: '深海冰鲲 · 核能利维坦',     link: '联动【荒野十冠车王】极夜最终试炼',          drop: '8晶核 / 2黑盒 / 15蓝图 / 钻石',          intelKey: null,           flagKey: 'arena_s9',      dia: 125, bp: 16 },

  // === 无尽极夜 · 深渊环带（1000km+，7座终极团本） ===
  { id: 'dng_49', sector: 's6', zoneReq: 1000, pow: 560, fuel: 18, fac: 'mutant',   banner: SCENE_ASSETS.monMutant,     name: '第一环带 · 寒渊永冻冰窟',   boss: '冰渊始祖 · 万年霜龙',       link: '无尽极夜第1环带专属深渊副本',            drop: '晶核 / 黑盒 / 18蓝图 / 135钻',           intelKey: null,           flagKey: null,            dia: 135, bp: 18 },
  { id: 'dng_50', sector: 's6', zoneReq: 1150, pow: 610, fuel: 18, fac: 'mech',     banner: SCENE_ASSETS.monMech,       name: '第二环带 · 失落自律机械城', boss: '机械大帝 · 零度矩阵',       link: '无尽极夜第2环带专属深渊副本',            drop: '芯片 / 黑盒 / 20蓝图 / 145钻',           intelKey: null,           flagKey: null,            dia: 145, bp: 20 },
  { id: 'dng_51', sector: 's6', zoneReq: 1300, pow: 665, fuel: 18, fac: 'eldritch', banner: SCENE_ASSETS.monEldritch,   name: '第三环带 · 血雾母树核心',   boss: '猩红神树 · 寒渊母体',       link: '无尽极夜第3环带专属深渊副本',            drop: '晶核 / 2黑盒 / 22蓝图 / 155钻',          intelKey: null,           flagKey: null,            dia: 155, bp: 22 },
  { id: 'dng_52', sector: 's6', zoneReq: 1450, pow: 725, fuel: 20, fac: 'human',    banner: SCENE_ASSETS.monBoss,       name: '第四环带 · 永冻泰坦墓场',   boss: '旧世车神军团残影',         link: '无尽极夜第4环带专属深渊副本',            drop: '黄金 / 2黑盒 / 25蓝图 / 165钻',          intelKey: null,           flagKey: null,            dia: 165, bp: 25 },
  { id: 'dng_53', sector: 's6', zoneReq: 1600, pow: 790, fuel: 20, fac: 'eldritch', banner: SCENE_ASSETS.crateBlackbox, name: '第五环带 · 时间黑匣源点',   boss: '轮回观测者 · 镜面之你',     link: '揭晓黑匣轮回终极真相的深渊副本',        drop: '3黑盒 / 28蓝图 / 180钻',                 intelKey: null,           flagKey: null,            dia: 180, bp: 28 },
  { id: 'dng_54', sector: 's6', zoneReq: 1800, pow: 860, fuel: 20, fac: 'mech',     banner: SCENE_ASSETS.zoneGate,      name: '第六环带 · 冷核母舰坠落点', boss: '平流层冷核主脑完全体',     link: '彻底终结全球永冻源头的终极团本',        drop: '3黑盒 / 32蓝图 / 200钻',                 intelKey: null,           flagKey: null,            dia: 200, bp: 32 },
  { id: 'dng_55', sector: 's6', zoneReq: 2000, pow: 940, fuel: 22, fac: 'mech',     banner: SCENE_ASSETS.homeHero,      name: '终焉环带 · 零号创世熔炉',   boss: '新纪元太阳核心守护神',     link: '100h+ 至高荣耀终极副本 · 征服永夜！',    drop: '4黑盒 / 40蓝图 / 260钻 / 永久神话加成',  intelKey: null,           flagKey: null,            dia: 260, bp: 40 },
];

function buildDungeonFromSeed(s) {
  const tierScale = Math.max(1, Math.round(s.pow / 70));
  const midPow = Math.round(s.pow * 0.88);
  const bossPow = Math.round(s.pow * 1.12);

  const room1Choices = [];
  if (s.intelKey) {
    room1Choices.push({
      label: `【黑匣情报联动】使用已破译的绝密密钥直接开启内部通道（零伤！）`,
      tag: '情报专属捷径 · 芯片+2 废铁+20',
      kind: 'loot',
      reqIntel: s.intelKey,
      reward: { techChips: 2, scrap: 20, item: { id: 'it_emp', qty: 1 } },
      armorDmg: 0,
    });
  }
  if (s.flagKey) {
    room1Choices.push({
      label: `【故事链因果联动】凭前序剧情线索避开陷阱，直取隐藏补给箱（零伤！）`,
      tag: '故事链专属回报 · 战力/稀缺物资',
      kind: 'loot',
      reqFlag: s.flagKey,
      reward: { scrap: 14 + tierScale * 4, goldLoot: Math.min(4, 1 + Math.floor(tierScale / 2)), permAttack: tierScale >= 3 ? 6 : 0 },
      armorDmg: 0,
    });
  }
  room1Choices.push({
    label: `稳扎稳打拆解外围封锁门，搜索前厅战备物资`,
    tag: `安全推进 · 废铁+${12 + tierScale * 4} 柴油+${6 + tierScale * 2}L`,
    kind: 'loot',
    reward: { scrap: 12 + tierScale * 4, fuel: 6 + tierScale * 2 },
    armorDmg: Math.min(14, 4 + tierScale),
  });
  room1Choices.push({
    label: `精密排查门禁与应急电路（零伤潜入并搜集高阶零件）`,
    tag: `零伤解密 · 废铁+${10 + tierScale * 3} 芯片+1`,
    kind: 'loot',
    reward: { scrap: 10 + tierScale * 3, techChips: 1 },
    armorDmg: 0,
  });

  const room2Choices = [
    {
      label: `正面击溃【${s.name}】中层精英守卫群，夺走全部密封战备箱！`,
      tag: `精英车战（战力 ${midPow}）· 爆晶核/芯片/黄金`,
      kind: 'combat',
      enemyName: `${s.name.slice(0, 6)}精英守卫`,
      faction: s.fac,
      power: midPow,
      isBoss: false,
      reward: {
        scrap: 14 + tierScale * 4,
        bioCrystals: s.fac === 'mutant' || s.fac === 'eldritch' ? 1 + Math.floor(tierScale / 2) : 1,
        techChips: s.fac === 'mech' ? 1 + Math.floor(tierScale / 2) : 1,
        goldLoot: Math.min(4, 1 + Math.floor(tierScale / 3)),
      },
    },
    {
      label: `借检修通道潜行绕过中层守卫，保留满血状态直奔关底 Boss`,
      tag: '战术潜行 · 免费无伤跳过',
      kind: 'loot',
      reward: { scrap: 8 + tierScale * 2 },
      armorDmg: 0,
    },
  ];

  const room3Choices = [
    {
      label: `终极突击！决战关底 Boss「${s.boss}」（战力 ${bossPow}）`,
      tag: `关底 Boss · 爆 ${s.dia}钻 + ${s.bp}蓝图 + 稀缺核心`,
      kind: 'combat',
      enemyName: s.boss,
      faction: s.fac,
      power: bossPow,
      isBoss: true,
      reward: {
        goldLoot: Math.max(2, tierScale + 1),
        bioCrystals: s.fac === 'mutant' || s.fac === 'eldritch' ? Math.max(2, tierScale) : 1,
        techChips: s.fac === 'mech' || s.fac === 'human' ? Math.max(2, tierScale) : 1,
      },
    },
  ];

  const rooms = [
    {
      title: `第 1 层 · ${s.name}外围气闸与封锁区`,
      banner: s.banner,
      desc: `暴雪深埋了【${s.name}】的入口闸门，门内传出低沉的机械轰鸣与未知嘶吼（${s.link}）。选择最稳妥的切入方式！`,
      choices: room1Choices,
    },
    {
      title: `第 2 层 · 核心枢纽与高危警戒廊道`,
      banner: s.fac === 'mech' ? SCENE_ASSETS.monMech : s.fac === 'mutant' ? SCENE_ASSETS.monMutant : s.fac === 'eldritch' ? SCENE_ASSETS.monEldritch : SCENE_ASSETS.evRaider,
      desc: `深入【${s.name}】中层腹地！强敌巡逻队守在满载军工零件与物资箱的中央大厅，你可以强攻掠夺，也可以潜行保留状态直冲底层。`,
      choices: room2Choices,
    },
    {
      title: `第 3 层 · 终极密室（关底 Boss：${s.boss}）`,
      banner: s.pow >= 400 ? SCENE_ASSETS.monBoss : s.banner,
      desc: `整座【${s.name}】的霸主【${s.boss}】正死守在最后一道绝密金库前！击败它即可彻底通关领取海量钻石、跨世蓝图积分并解锁更高阶难度！`,
      choices: room3Choices,
    },
  ];

  return {
    id: s.id,
    sector: s.sector,
    name: s.name,
    short: s.name.slice(0, 7),
    zoneReq: s.zoneReq,
    recommendedPower: s.pow,
    fuelEntry: s.fuel,
    banner: s.banner,
    faction: s.fac,
    storyLink: s.link,
    dropSummary: s.drop,
    clearReward: {
      scrap: 24 + tierScale * 6,
      fuel: 8 + tierScale * 2,
      food: s.sector === 's1' ? 8 : 4,
      goldLoot: Math.max(2, Math.floor(tierScale * 1.2)),
      bioCrystals: s.fac === 'mutant' || s.fac === 'eldritch' ? Math.max(2, tierScale) : Math.max(1, Math.floor(tierScale / 2)),
      techChips: s.fac === 'mech' || s.fac === 'human' ? Math.max(2, tierScale) : Math.max(1, Math.floor(tierScale / 2)),
      supplyKeys: s.pow >= 200 ? 2 : 1,
      blackboxKeys: s.pow >= 220 ? (s.pow >= 480 ? 2 : 1) : 0,
      bp: s.bp,
      diamonds: s.dia,
    },
    rooms,
  };
}

export const DUNGEONS_55 = DUNGEON_SEEDS.map(buildDungeonFromSeed);
