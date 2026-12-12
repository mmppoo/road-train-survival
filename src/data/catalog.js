// 《这车我改定了 · 极寒前七天》v3.0 深度扩展完整配置库
// v3.0 重磅升级：
// 1) 12 大真实品牌民用原厂车（¥1.8万→¥98万全谱系），每台车自带 2 条专属【T2 末日分支进化路线】(24种构筑) + 1 个【T3 终极魔改核心】！
// 2) 4 大怪物谱系（掠夺者武装 / 极寒变异兽 / 失控军工机械 / 寒渊血雾怪谈）× 16 种具名怪物与精英悬赏，附带真实弱点克制 + 晶核/芯片专属掉落！
// 3) 末日公路 5 大特种商店（军火黑市 / 流浪商队 / 晶核基因诊所 / 地堡工坊 / 黑匣子典当行）+ 5 种战斗/战术消耗品！

export const GAME_TITLE = '这车我改定了';
export const GAME_SUBTITLE = '极寒前七天 · 12车双分支进化 × 四大怪群 × 废土商路';

export const SCENE_ASSETS = {
  homeHero: './assets/images/bg_home_cover_hero.jpg',
  prepGarage: './assets/images/bg_garage_prep.jpg',
  highwayBlizzard: './assets/images/bg_highway_blizzard.jpg',
  supermarket: './assets/images/loc_supermarket_scene.jpg',
  hospital: './assets/images/loc_hospital_scene.jpg',
  garageMod: './assets/images/loc_garage_mod_scene.jpg',
  freight: './assets/images/loc_freight_station.jpg',
  workbench: './assets/images/loc_workbench_scene.jpg',
  signalTower: './assets/images/loc_signal_tower.jpg',
  oasisCamp: './assets/images/loc_oasis_camp.jpg',
  salvageDepot: './assets/images/loc_salvage_depot.jpg',
  relicForge: './assets/images/bg_relic_forge.jpg',
  gasStation: './assets/images/loc_gas_station.jpg',
  dealership: './assets/images/loc_dealership.jpg',
  bank: './assets/images/loc_bank.jpg',
  snowStuck: './assets/images/ev_snow_stuck.jpg',
  crateMilitary: './assets/images/crate_military.jpg',
  crateBlackbox: './assets/images/crate_blackbox.jpg',
  evRaider: './assets/images/ev_raider_convoy.jpg',
  evGold: './assets/images/ev_gold_convoy.jpg',
  zoneCity: './assets/images/zone_ruined_city.jpg',
  zoneBridge: './assets/images/zone_frozen_river.jpg',
  zoneAcid: './assets/images/zone_acid_industrial.jpg',
  zoneBlood: './assets/images/zone_blood_mist.jpg',
  zoneGate: './assets/images/zone_sanctuary_gate.jpg',
  monMutant: './assets/images/mon_mutant_pack.jpg',
  monMech: './assets/images/mon_rogue_mech.jpg',
  monEldritch: './assets/images/mon_eldritch_tide.jpg',
  monBoss: './assets/images/mon_boss_leviathan.jpg',
  shopArms: './assets/images/shop_arms_market.jpg',
  shopBio: './assets/images/shop_bio_clinic.jpg',
  shopCaravan: './assets/images/shop_caravan_hub.jpg',
};

export const VEHICLE_CATEGORIES = [
  { id: 'all',     label: '全部19款' },
  { id: 'starter', label: '两轮三轮' },
  { id: 'entry',   label: '实用民用' },
  { id: 'offroad', label: '硬派越野' },
  { id: 'luxury',  label: '豪车超跑' },
  { id: 'heavy',   label: '特种巨兽' },
  { id: 'pixel',   label: '跨次元像素' },
];

export const HIGHWAY_ZONES = [
  {
    id: 'z1_city', index: 1, name: '第一战区 · 冰封死城高架', short: '冰封死城',
    kmStart: 0, kmEnd: 180, baseTemp: -44, banner: SCENE_ASSETS.zoneCity,
    bossKm: 175, bossName: '高架清道夫「铁钩帮主」', bossFaction: 'human', bossPower: 76,
    desc: '电网刚瘫痪的巨型都市高架，满街抛锚轿车、摩托劫匪、冰狼群与暴走市政铲雪机甲。',
  },
  {
    id: 'z2_bridge', index: 2, name: '第二战区 · 跨江冰桥走廊', short: '跨江冰桥',
    kmStart: 180, kmEnd: 380, baseTemp: -58, banner: SCENE_ASSETS.zoneBridge,
    bossKm: 370, bossName: '冰桥霸主「重卡战神·赵莽」', bossFaction: 'human', bossPower: 188,
    desc: '横跨冰封大江的三十公里高速桥，掠夺者联军焊死了桥头堡，冰面下游荡着白骨雪熊与失控炮蛛。',
  },
  {
    id: 'z3_acid', index: 3, name: '第三战区 · 酸雨重工废墟', short: '酸雨重工',
    kmStart: 380, kmEnd: 600, baseTemp: -52, banner: SCENE_ASSETS.zoneAcid,
    bossKm: 590, bossName: '炼钢厂铁幕「熔炉机甲团」', bossFaction: 'mech', bossPower: 235,
    desc: '化工厂爆炸引发的腐蚀酸雪走廊，重工机甲全面失控，地底钻出酸沼冰蠕虫，但遍地都是军工芯片。',
  },
  {
    id: 'z4_blood', index: 4, name: '第四战区 · 暗红血雾禁区', short: '血雾禁区',
    kmStart: 600, kmEnd: 820, baseTemp: -64, banner: SCENE_ASSETS.zoneBlood,
    bossKm: 810, bossName: '血雾母巢「霜骨巨兽车骸」', bossFaction: 'eldritch', bossPower: 429,
    desc: '暗红异变雾气笼罩的极寒荒原，旧时代气象实验基地与寒渊寄生体就埋在冻土之下。',
  },
  {
    id: 'z5_gate', index: 5, name: '第五战区 · 极夜赤道巨门', short: '赤道巨门',
    kmStart: 820, kmEnd: 1000, baseTemp: -70, banner: SCENE_ASSETS.zoneGate,
    bossKm: 980, bossName: '北境掠夺者联军总旗舰「霜狼号」', bossFaction: 'human', bossPower: 472,
    desc: '通往南方赤道一号热能方舟的最后一百八十公里，所有幸存巨头与极夜巨兽在此决出新纪元主宰。',
  },
];

// 各战区敌人战力倍数（守关、刷怪、剧情战斗、随机事件战斗、无尽环带都按所在战区乘这个数）
// 新号认真打第一局大约三成能通关，多数死在第四、五战区；之后靠转世积累一局比一局走得远
export const ZONE_POWER_MULT = [1, 1.2, 2.7, 3.5, 4.6];

export const DRIVING_STANCES = [
  { id: 'stealth', name: '熄灯潜行', icon: 'stealth', fuelMult: 0.8, speedDelta: -4, desc: '油耗 -20%，易避开强敌；若遇弱匪把你当肥羊挑衅，反手开火「扮猪吃虎」额外缴获 50% 战利品。' },
  { id: 'cruise',  name: '匀速巡航', icon: 'cruise',  fuelMult: 1.0, speedDelta: 0,  desc: '标准耗油与推进速度，各项奇遇与商路均衡触发，适合稳扎稳打。' },
  { id: 'dominant',name: '全灯鸣笛', icon: 'horn',    fuelMult: 1.22,speedDelta: 7,  desc: '推进 +7km/天，直接威压震慑低战力匪帮不战而降缴保护费；但油耗 +22% 且更易引出高战力强敌与镜像。' },
];

export const PREP_NEWS_TICKER = [
  { minHours: 97,  priceMult: 1.0,  label: '物价正常 (1.0x)', text: '【都市早报】气象台称本月下旬将有较强冷空气南下，超市货源充足，各大 4S 店年底促销。' },
  { minHours: 49,  priceMult: 1.15, label: '抢购涨价 (+15%)', text: '【紧急播报】北极极地涡旋异常断裂！多地超市羽绒服与方便面遭抢购，物价普涨 15%！' },
  { minHours: 0,   priceMult: 1.30, label: '恐慌飙涨 (+30%)', text: '【全城预警】气温骤降至零下十度，超市货架告急、油站排起长龙，物价暴涨 30%！距大断电不足两天！' },
];

export const CASH_OUT_OPTIONS = [
  { id: 'co_gadgets',  name: '变卖数码家电与闲置手表', hours: 10, gain: 18000, desc: '跑一趟二手回收与典当行（往返+清点耗时 10h），快进快出立刻变现。' },
  { id: 'co_credit',   name: '刷爆各大银行信用卡与消费贷', hours: 16, gain: 48000, desc: '跑遍网点与套现渠道（耗时 16h），反正第 8 天银行服务器全冻成冰块！' },
  { id: 'co_mortgage', name: '低价急抛车位/房产抵押过桥', hours: 24, gain: 95000, demoBonus: 50000, desc: '整日奔走签加急抵押协议套出大额现金（耗时 24h，拆迁户额外多套 ¥50,000）。' },
];

export const ORIGINS = [
  {
    id: 'worker', name: '普通打工人', tag: '真实起步 ¥26,000', cash: 26000,
    unlockType: 'free', diamondCost: 0, unlockText: '初始免费解锁',
    desc: '银行卡里就躺着攒了三年的两万六。第一世从单车/电驴/五菱精打细算，靠转世滚雪球提超跑与矿山巨兽。',
    bonusText: '现金 ¥26,000 ｜ 转世继承金永久 +25%',
    carDiscount: 0, inheritanceBonus: 0.25, initScrap: 16, initFood: 5, initFuel: 16, initMed: 2,
  },
  {
    id: 'dealer', name: '二手车贩', tag: '4S与汽修 -30%', cash: 58000,
    unlockType: 'milestone', milestoneKm: 120, diamondCost: 80, unlockText: '累计行驶 120km 或 80 钻石解锁',
    desc: '旧车市场老油条，熟知全品牌底盘底价，进车行拿车和汽修厂合法改装一律内部 7 折。',
    bonusText: '现金 ¥58,000 ｜ 买车与汽修厂改装永久 7 折',
    carDiscount: 0.3, initScrap: 26, initFood: 4, initFuel: 18, initMed: 2,
  },
  {
    id: 'warehouse', name: '冷库仓管', tag: '超市囤货 +45%', cash: 48000,
    unlockType: 'milestone', milestoneDay: 14, diamondCost: 120, unlockText: '存活达第 14 天 或 120 钻石解锁',
    desc: '管着全城大型仓储冷库的进货单，扫超市和搜废墟冷链货车总能多拖半车好货。',
    bonusText: '现金 ¥48,000 ｜ 囤粮与柴油收益 +45%，自带 10 天口粮',
    carDiscount: 0, supplyBonus: 0.45, initScrap: 15, initFood: 10, initFuel: 20, initMed: 2,
  },
  {
    id: 'sapper', name: '退役工兵', tag: '底盘加固专精', cash: 52000,
    unlockType: 'milestone', milestoneKills: 5, diamondCost: 160, unlockText: '累计击杀 5 怪 或 160 钻石解锁',
    desc: '干过特种车辆抢修与防御工事，自带一套合法加强防撞钢梁与 1 枚穿甲火箭弹。',
    bonusText: '现金 ¥52,000 ｜ 初始战力 +22，自带防撞钢梁+穿甲弹',
    carDiscount: 0, initCombat: 22, initUpgrades: ['bumper'], initItems: { it_ap_shell: 1 }, initScrap: 28, initFood: 5, initFuel: 18, initMed: 3,
  },
  {
    id: 'doctor', name: '急诊外科医生', tag: '黑市药神', cash: 66000,
    unlockType: 'milestone', milestoneKm: 350, diamondCost: 200, unlockText: '最远推进 350km 或 200 钻石解锁',
    desc: '自带全套院前急救箱，零下六十度懂得防失温，在末日商队与黑诊所极其吃香。',
    bonusText: '现金 ¥66,000 ｜ 自带 8 份急救药，士气衰减 -30%',
    carDiscount: 0, initScrap: 16, initFood: 5, initFuel: 18, initMed: 8,
  },
  {
    id: 'trucker', name: '川藏老司机', tag: '极寒省油 -25%', cash: 62000,
    unlockType: 'milestone', milestoneKm: 600, diamondCost: 260, unlockText: '最远推进 600km 或 260 钻石解锁',
    desc: '跑了十五年青藏线冰川国道，冰雪路面操控极稳，一箱油能当别人两箱烧。',
    bonusText: '现金 ¥62,000 ｜ 每日耗油 -25%，推进 +5km/天',
    carDiscount: 0.1, fuelSavePct: 0.25, speedBonus: 5, initScrap: 22, initFood: 6, initFuel: 28, initMed: 2,
  },
  {
    id: 'professor', name: '车辆工程教授', tag: '牵引与羁绊专精', cash: 85000,
    unlockType: 'milestone', milestoneWin: 1, diamondCost: 350, unlockText: '首次通关赤道方舟 或 350 钻石解锁',
    desc: '高校特种车辆实验室带头人，天生多 1 节拖挂挂钩上限，车厢羁绊回路增效。',
    bonusText: '现金 ¥85,000 ｜ 初始挂钩 +1 节，相邻羁绊 +15%',
    carDiscount: 0.1, extraTrailerSlot: 1, synergyBonus: 0.15, initScrap: 32, initFood: 4, initFuel: 18, initMed: 2,
  },
  {
    id: 'demolition', name: '拆迁暴发户', tag: '开局 ¥190,000', cash: 190000,
    unlockType: 'milestone', milestoneAsc: 2, diamondCost: 480, unlockText: '通关灾变 2 级 或 480 钻石解锁',
    desc: '拆迁款刚打进卡，开局就能直提猛禽、赛博皮卡甚至攒几世全款提兰博与矿山巨兽！',
    bonusText: '现金 ¥190,000 ｜ 抵押变现额外 +¥50,000，亲戚敲竹杠翻倍',
    carDiscount: 0, initScrap: 14, initFood: 4, initFuel: 18, initMed: 2,
  },
];

// ==========================================
// 15 款全谱系载具（3款接地气初始两轮/三轮 + 12大品牌民用车）× 30双分支 × 15 T3核心
// ==========================================
export const VEHICLE_CATALOG = [
  {
    id: 'bicycle', brand: '捷安特', category: 'starter',
    stockName: '捷安特 · 山地越野自行车', evoName: '末日重装 · 雪地履带助力战车',
    shortName: '山地自行车', evoShortName: '履带战单车', classLabel: '极简起步 · 零油耗人力',
    unlockType: 'free', diamondCost: 0, unlockText: '初始免费解锁',
    price: 1200, tier: 0, maxArmor: 58, maxFuel: 45, fuelBurn: 2, baseWarmth: 12, baseAttack: 9, speedBonus: -4, maxTrailers: 0, maxCargo: 32,
    stockImageUrl: './assets/images/car_bicycle_stock.jpg', evoImageUrl: './assets/images/car_bicycle.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '仅需 ¥1,200 即可入手！几乎不耗柴油，但几乎无防寒与装甲，适合极限省钱留现金炒货或挑战硬核通关。',
    desc: '最接地气的零油耗起步坐骑，末日居然也能硬核焊装雪地履带与电助力电池包！',
    tag: '超低价 ¥1,200 · 几乎零油耗',
    branches: [
      { id: 'bike_track', name: '雪地履带电助力战车', tag: '雪地穿梭 · 克变异兽', desc: '加装微型锂电助力与雪地短履带：车甲+65、战力+40、保暖+18、挂钩+1，对【变异兽】战力 +22%！', bonus: { maxArmor: 65, maxFuel: 30, warmth: 18, attack: 40, speedBonus: 6, maxTrailers: 1, counterFactions: ['mutant'] } },
      { id: 'bike_ghost', name: '极寒静音幽灵侦察车', tag: '极速潜行 · 零声响', desc: '全碳纤轻量化与隐蔽雪披风：极速+9、省油-1L、战力+36、保暖+16，克制【寒渊怪谈】！', bonus: { maxArmor: 55, maxFuel: 35, warmth: 16, attack: 36, speedBonus: 9, fuelSave: 1, counterFactions: ['eldritch'] } },
    ],
    t3Upgrade: { id: 't3_bicycle', name: 'T3 · 核电池磁悬浮单车核心', t3Title: '冰原骑士·零油耗传说单车', scrapCost: 55, chipCost: 2, crystalCost: 2, desc: '传奇硬核改装：车甲+85、战力+62、极速+10、每日自动回甲+10、全系增伤 +15%！', bonus: { maxArmor: 85, attack: 62, warmth: 20, speedBonus: 10, dailyHeal: 10, allCounter: 0.15 } },
  },
  {
    id: 'ebike', brand: '雅迪', category: 'starter',
    stockName: '雅迪 · 冠能长续航电动车', evoName: '末日重装 · 高压电弧突击摩托',
    shortName: '雅迪电动车', evoShortName: '电弧战驹', classLabel: '都市通勤 · 极速电驴',
    unlockType: 'free', diamondCost: 0, unlockText: '初始免费解锁',
    price: 3800, tier: 0, maxArmor: 74, maxFuel: 75, fuelBurn: 3, baseWarmth: 16, baseAttack: 12, speedBonus: -1, maxTrailers: 1, maxCargo: 44,
    stockImageUrl: './assets/images/car_ebike_stock.jpg', evoImageUrl: './assets/images/car_ebike.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '仅需 ¥3,800，留足两万多现金疯狂扫超市！低耗能且灵巧，但寒潮来袭前务必换装保暖设施。',
    desc: '国民电动车逆袭末日！后期可直接爆改高压电弧突击摩托，专克失控机甲！',
    tag: '仅 ¥3,800 · 留钱狠囤货',
    branches: [
      { id: 'ebike_arc', name: '高压电弧突击电摩', tag: '电弧破盾 · 克失控机械', desc: '串联 12 组电池释放高压电弧：车甲+72、战力+48、极速+7，对【失控机械】战力 +30%！', bonus: { maxArmor: 72, maxFuel: 35, warmth: 16, attack: 48, speedBonus: 7, maxTrailers: 1, counterFactions: ['mech'] } },
      { id: 'ebike_courier', name: '极寒闪电外卖战驹', tag: '超快极速 · 货箱扩容', desc: '加装双层保温外卖箱与防滑雪链：极速+9、车甲+65、保暖+22、每日产粮+1！', bonus: { maxArmor: 65, maxFuel: 40, warmth: 22, attack: 38, speedBonus: 9, dailyFood: 1, counterFactions: ['human'] } },
    ],
    t3Upgrade: { id: 't3_ebike', name: 'T3 · 固态超导雷霆电驱核', t3Title: '暴雪骑手·雷霆电驴王', scrapCost: 60, chipCost: 2, crystalCost: 2, desc: '车甲+90、战力+68、极速+10、省油-2L、全系增伤 +15%！', bonus: { maxArmor: 90, attack: 68, warmth: 20, speedBonus: 10, fuelSave: 2, allCounter: 0.15 } },
  },
  {
    id: 'tricycle', brand: '金彭', category: 'starter',
    stockName: '金彭 · 棚顶货运电动三轮车', evoName: '末日重装 · 三轮装甲炮艇',
    shortName: '货运三轮车', evoShortName: '装甲三轮', classLabel: '拉货神器 · 棚顶铁驴',
    unlockType: 'free', diamondCost: 0, unlockText: '初始免费解锁',
    price: 6800, tier: 1, maxArmor: 92, maxFuel: 95, fuelBurn: 5, baseWarmth: 20, baseAttack: 14, speedBonus: -2, maxTrailers: 1, maxCargo: 82,
    stockImageUrl: './assets/images/car_tricycle_stock.jpg', evoImageUrl: './assets/images/car_tricycle_gunboat.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '仅需 ¥6,800 却拥有高达 82 格超能装货斗！前七天跑货运急单、拉肉拉钢板神器！',
    desc: '打工人前七天拉货挣钱的神器！进入末日后焊上厚钢板和双联机枪，化身横扫冰原的装甲炮艇三轮！',
    tag: '仅 ¥6,800 · 82格超大货斗',
    branches: [
      { id: 'trike_gunboat', name: '三轮装甲重炮铁驴', tag: '后斗架炮 · 克掠夺者', imageUrl: './assets/images/car_tricycle_gunboat.jpg', desc: '货斗全焊钢板并架设双联机枪塔：车甲+88、战力+54、保暖+16，对【掠夺者】战力 +28%！', bonus: { maxArmor: 88, maxFuel: 35, warmth: 16, attack: 54, speedBonus: 4, maxTrailers: 1, counterFactions: ['human'] } },
      { id: 'trike_haven', name: '移动煤炭暖棚三轮', tag: '大货仓 · 每日产铁产粮', imageUrl: './assets/images/car_tricycle_haven.jpg', desc: '货斗改建双层暖棚与废铁回收斗：车甲+78、保暖+26、挂钩+2、每日产废铁+8！', bonus: { maxArmor: 78, maxFuel: 45, warmth: 26, attack: 38, speedBonus: 2, maxTrailers: 2, dailyScrap: 8 } },
    ],
    t3Upgrade: { id: 't3_tricycle', name: 'T3 · 三轮钢铁霸王重工核', t3Title: '冰原倒骑驴·三轮移动堡垒', imageUrl: './assets/images/car_tricycle_t3.jpg', scrapCost: 62, chipCost: 2, crystalCost: 2, desc: '车甲+105、战力+70、保暖+22、挂钩+1、全系增伤 +16%！', bonus: { maxArmor: 105, attack: 70, warmth: 22, maxTrailers: 1, allCounter: 0.16 } },
  },
  {
    id: 'wuling', brand: '五菱', category: 'entry',
    stockName: '五菱 · 宏光 S 实用版', evoName: '末日重装 · 雪地破冰五菱',
    shortName: '五菱宏光S', evoShortName: '破冰五菱', classLabel: '国产神车 · MPV',
    unlockType: 'free', diamondCost: 0, unlockText: '初始免费解锁',
    price: 18000, tier: 1, maxArmor: 105, maxFuel: 120, fuelBurn: 8, baseWarmth: 22, baseAttack: 16, speedBonus: 0, maxTrailers: 1, maxCargo: 55,
    stockImageUrl: './assets/images/car_wuling_stock.jpg', evoImageUrl: './assets/images/car_wuling.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '原厂车厢省油耐造、维修最省废铁，但极寒保温偏弱，建议前七天必装驻车柴暖。',
    desc: '国民神车起步首选，可演化为极速破冰突击车或超大货仓移动百货！',
    tag: '两万六起步首选',
    branches: [
      { id: 'wuling_ram', name: '破冰突击五菱', tag: '冲撞暴击 · 克变异兽', desc: '强化前桥破冰倒刺与后驱漂移调校：车甲+85、战力+52、极速+5，对【变异兽】战力 +25%！', bonus: { maxArmor: 85, maxFuel: 30, warmth: 14, attack: 52, speedBonus: 5, maxTrailers: 1, counterFactions: ['mutant'] } },
      { id: 'wuling_cargo', name: '秋名山移动百货', tag: '省油拉货 · 双倍挂钩', desc: '全车拆座椅扩装折叠货仓与副油箱：车甲+70、油箱+65、省油-2L、挂钩+2、每日自动产废铁+6！', bonus: { maxArmor: 70, maxFuel: 65, warmth: 18, attack: 34, speedBonus: 2, maxTrailers: 2, fuelSave: 2, dailyScrap: 6 } },
    ],
    t3Upgrade: { id: 't3_wuling', name: 'T3 · 秋名山神车灵魂核心', t3Title: '不灭神车·冰原之王', scrapCost: 65, chipCost: 2, crystalCost: 2, desc: '全车植入钛合金防滚架与传说级神车贴纸：战力+65、车甲+90、每日免费修甲+12、对全怪系增伤 +15%！', bonus: { maxArmor: 90, attack: 65, warmth: 16, speedBonus: 6, dailyHeal: 12, allCounter: 0.15 } },
  },
  {
    id: 'tank300', brand: '坦克', category: 'offroad',
    stockName: '坦克 · 300 征服者越野版', evoName: '末日重装 · 极地破阵坦克300',
    shortName: '坦克300', evoShortName: '破阵坦克', classLabel: '硬派方盒 · 4x4越野',
    unlockType: 'milestone', milestoneKm: 120, diamondCost: 100, unlockText: '最远推进 120km 或 100 钻石解锁',
    price: 46000, tier: 2, maxArmor: 138, maxFuel: 135, fuelBurn: 10, baseWarmth: 28, baseAttack: 26, speedBonus: 3, maxTrailers: 2, maxCargo: 68,
    stockImageUrl: './assets/images/car_tank300_stock.jpg', evoImageUrl: './assets/images/car_tank300.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '原厂自带三把差速锁与非承载式大梁，冰面与雪坑通过性极强，性价比最高的中坚战车。',
    desc: '二手车贩与普通玩家第二世最易上手的硬派方盒越野，既能改重装突击也能改荒野猎手。',
    tag: '三把锁 · 性价比越野王',
    branches: [
      { id: 'tank_assault', name: '重装防暴破阵车', tag: '正面铁甲 · 克掠夺者', desc: '全车加焊反应装甲与车顶榴弹架：车甲+105、战力+58，对【掠夺者】战力 +28%！', bonus: { maxArmor: 105, maxFuel: 35, warmth: 16, attack: 58, speedBonus: 3, maxTrailers: 1, counterFactions: ['human'] } },
      { id: 'tank_hunter', name: '冰原夜袭猎杀者', tag: '全地形猎怪 · 晶核收割', desc: '加装红外夜视探照与重型绞盘：极速+7、战力+50、车甲+75，对【变异兽/怪谈】战力 +22%！', bonus: { maxArmor: 75, maxFuel: 45, warmth: 18, attack: 50, speedBonus: 7, maxTrailers: 1, counterFactions: ['mutant', 'eldritch'] } },
    ],
    t3Upgrade: { id: 't3_tank300', name: 'T3 · 三锁全地形坦克履带套件', t3Title: '极寒铁甲·破阵战神', scrapCost: 70, chipCost: 3, crystalCost: 2, desc: '四轮换装快拆三角雪地履带与高压炮控：车甲+110、战力+75、保暖+18、无视冻雨酸雪！', bonus: { maxArmor: 110, attack: 75, warmth: 18, speedBonus: 5, allCounter: 0.12 } },
  },
  {
    id: 'rv', brand: '依维柯', category: 'entry',
    stockName: '依维柯 · 欧胜 C型房车', evoName: '末日重装 · 极寒装甲房车',
    shortName: '依维柯房车', evoShortName: '装甲房车', classLabel: '豪华旅居 · C型房车',
    unlockType: 'milestone', milestoneKm: 200, diamondCost: 140, unlockText: '最远推进 200km 或 140 钻石解锁',
    price: 78000, tier: 2, maxArmor: 145, maxFuel: 150, fuelBurn: 11, baseWarmth: 44, baseAttack: 22, speedBonus: 2, maxTrailers: 2, maxCargo: 98,
    stockImageUrl: './assets/images/car_rv_stock.jpg', evoImageUrl: './assets/images/car_rv.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '原厂自带双层发泡保温层与独立生活舱，第 8 天断电夜直接恒温吃火锅。',
    desc: '顶级保暖与生活保障，可进化为自给自足移动家园或移动军火堡垒！',
    tag: '顶级保暖 · 2节挂钩',
    branches: [
      { id: 'rv_haven', name: '恒温生态方舟房车', tag: '永不冻伤 · 自产粮药', desc: '全舱升级气凝胶恒温层与水培壁柜：保暖+28、每日产粮+2、每日士气+8、每日修甲+10，克制【寒渊怪谈】！', bonus: { maxArmor: 80, maxFuel: 45, warmth: 28, attack: 38, speedBonus: 2, maxTrailers: 2, dailyFood: 2, dailyMorale: 8, dailyHeal: 10, counterFactions: ['eldritch'] } },
      { id: 'rv_gunship', name: '伪装武装炮艇房车', tag: '掀顶藏炮 · 火力压制', desc: '车厢侧板改装隐藏式双联火炮窗口：车甲+110、战力+66、挂钩+1，克制【掠夺者】！', bonus: { maxArmor: 110, maxFuel: 40, warmth: 18, attack: 66, speedBonus: 3, maxTrailers: 1, counterFactions: ['human'] } },
    ],
    t3Upgrade: { id: 't3_rv', name: 'T3 · 地热微堆恒温核心', t3Title: '零下七十度·恒温移动家园', scrapCost: 75, chipCost: 2, crystalCost: 3, desc: '车底植入微型地热供能仓：省油-4L、保暖+32、车甲+95、战力+60、全员士气永不崩盘！', bonus: { maxArmor: 95, attack: 60, warmth: 32, fuelSave: 4, dailyMorale: 10 } },
  },
  {
    id: 'ambulance', brand: '奔驰', category: 'heavy',
    stockName: '奔驰 · 凌特院前救护车', evoName: '末日重装 · 战地生化医疗战车',
    shortName: '奔驰救护车', evoShortName: '战地医车', classLabel: '特种医疗 · 奔驰凌特',
    unlockType: 'milestone', milestoneKm: 320, diamondCost: 190, unlockText: '最远推进 320km 或 190 钻石解锁',
    price: 112000, tier: 3, maxArmor: 162, maxFuel: 155, fuelBurn: 11, baseWarmth: 40, baseAttack: 26, speedBonus: 5, maxTrailers: 2, maxCargo: 92,
    stockImageUrl: './assets/images/car_ambulance_stock.jpg', evoImageUrl: './assets/images/car_ambulance.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '原厂自带独立医疗供电舱、氧气瓶与无菌恒温室，每日自动稳定士气且免疫初期冻伤。',
    desc: '急诊医生最爱的末日神车！可走圣光救世方舱路线，也可走冷酷生化收割变异体路线！',
    tag: '战地续航 · 克变异与怪谈',
    branches: [
      { id: 'amb_hospital', name: '战地移动方舱医院', tag: '超高回血 · 免疫怪谈', desc: '强化无菌护盾与高频紫外净化灯：车甲+95、每日修甲+16、每日士气+10、保暖+24，对【寒渊怪谈】战力 +35%！', bonus: { maxArmor: 95, maxFuel: 40, warmth: 24, attack: 48, speedBonus: 4, maxTrailers: 1, dailyHeal: 16, dailyMorale: 10, counterFactions: ['eldritch'] } },
      { id: 'amb_reaper', name: '生化血清收割战车', tag: '基因掠夺 · 专克变异', desc: '加装高压生化喷淋与晶核萃取舱：战力+68、车甲+80，对【变异兽】战力 +35%，击杀变异怪额外爆晶核！', bonus: { maxArmor: 80, maxFuel: 40, warmth: 16, attack: 68, speedBonus: 5, maxTrailers: 1, counterFactions: ['mutant'] } },
    ],
    t3Upgrade: { id: 't3_ambulance', name: 'T3 · 纳米再生医疗矩阵', t3Title: '不死方舱·生命主宰', scrapCost: 80, chipCost: 2, crystalCost: 4, desc: '全车覆盖自修复生物纳米涂层：车甲+120、战力+72、每日自动回甲+22、极寒抗性拉满！', bonus: { maxArmor: 120, attack: 72, warmth: 26, dailyHeal: 22, allCounter: 0.15 } },
  },
  {
    id: 'truck', brand: '福特', category: 'offroad',
    stockName: '福特 · F150 猛禽皮卡', evoName: '末日重装 · 六驱装甲军卡',
    shortName: '福特猛禽', evoShortName: '六驱军卡', classLabel: '美式重型 · 越野皮卡',
    unlockType: 'milestone', milestoneKm: 420, diamondCost: 240, unlockText: '最远推进 420km 或 240 钻石解锁',
    price: 148000, tier: 3, maxArmor: 190, maxFuel: 180, fuelBurn: 14, baseWarmth: 30, baseAttack: 40, speedBonus: 5, maxTrailers: 3, maxCargo: 118,
    stockImageUrl: './assets/images/car_truck_stock.jpg', evoImageUrl: './assets/images/car_truck.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '大排量高离地间隙，无视初雪积冰，原生重型拖拽底盘自带 3 节挂钩。',
    desc: '陆地公路列车最经典的重型牵引主力，可扩轴升级为六驱列车头或重炮突击军卡！',
    tag: '陆地列车主力 · 3挂钩',
    branches: [
      { id: 'truck_6x6', name: '六驱重型列车牵引头', tag: '超大牵引 · 5节长龙', desc: '加长后桥升级 6×6 驱动与加强牵引鞍座：挂钩+2、车甲+110、油箱+60、战力+58，自带全车厢羁绊增幅！', bonus: { maxArmor: 110, maxFuel: 60, warmth: 18, attack: 58, speedBonus: 4, maxTrailers: 2, counterFactions: ['human'] } },
      { id: 'truck_artillery', name: '废土火箭炮突击皮卡', tag: '暴力重火 · 碾压Boss', desc: '后斗架设多管火箭巢与双联重机枪：战力+82、车甲+90、极速+6，对【掠夺者/变异兽】战力 +25%！', bonus: { maxArmor: 90, maxFuel: 45, warmth: 14, attack: 82, speedBonus: 6, maxTrailers: 1, counterFactions: ['human', 'mutant'] } },
    ],
    t3Upgrade: { id: 't3_truck', name: 'T3 · V12 双涡轮核动力总成', t3Title: '钢铁长龙·暴雪火车头', scrapCost: 85, chipCost: 3, crystalCost: 3, desc: '彻底重造动力总成：战力+88、车甲+120、省油-4L、极速+7、挂钩+1！', bonus: { maxArmor: 120, attack: 88, warmth: 20, speedBonus: 7, fuelSave: 4, maxTrailers: 1 } },
  },
  {
    id: 'cybertruck', brand: '特斯拉', category: 'offroad',
    stockName: '特斯拉 · 赛博皮卡民用版', evoName: '末日重装 · 磁暴雷霆赛博堡垒',
    shortName: '赛博皮卡', evoShortName: '磁暴赛博', classLabel: '防弹不锈钢 · 电动皮卡',
    unlockType: 'milestone', milestoneKm: 550, diamondCost: 300, unlockText: '最远推进 550km 或 300 钻石解锁',
    price: 195000, tier: 3, maxArmor: 205, maxFuel: 170, fuelBurn: 10, baseWarmth: 36, baseAttack: 44, speedBonus: 8, maxTrailers: 2, maxCargo: 112,
    stockImageUrl: './assets/images/car_cybertruck_stock.jpg', evoImageUrl: './assets/images/car_cybertruck.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '原厂防弹不锈钢外骨骼 + 超级节能电混增程，油耗极低；极寒下需注意装光伏/核电续航。',
    desc: '自带未来工业美学的防弹皮卡，末日爆改可化身电磁雷霆炮塔或无人蜂群母舰！',
    tag: '超低油耗 · 专克机械怪',
    branches: [
      { id: 'cyber_tesla', name: '磁暴雷霆电磁堡垒', tag: '高压电弧 · 专克机甲', desc: '后斗架设巨型特斯拉电磁线圈：战力+76、车甲+100、省油-3L，对【失控机械】战力 +40%！', bonus: { maxArmor: 100, maxFuel: 50, warmth: 20, attack: 76, speedBonus: 6, maxTrailers: 1, fuelSave: 3, counterFactions: ['mech'] } },
      { id: 'cyber_carrier', name: '无人蜂群战术母舰', tag: '蜂群洗地 · 零损收割', desc: '全车改装全自动蜂群弹舱与雷达阵：战力+68、车甲+90、每日自动回收废铁+10，对【掠夺者/机械】战力 +25%！', bonus: { maxArmor: 90, maxFuel: 45, warmth: 18, attack: 68, speedBonus: 5, maxTrailers: 2, dailyScrap: 10, counterFactions: ['human', 'mech'] } },
    ],
    t3Upgrade: { id: 't3_cyber', name: 'T3 · 固态超导核电池阵列', t3Title: '零能耗·磁暴天罚战舰', scrapCost: 90, chipCost: 5, crystalCost: 2, desc: '彻底摆脱柴油掣肘：每日省油-5L、战力+95、车甲+110、全系战力 +18%！', bonus: { maxArmor: 110, attack: 95, warmth: 24, speedBonus: 8, fuelSave: 5, allCounter: 0.18 } },
  },
  {
    id: 'bus', brand: '宇通', category: 'heavy',
    stockName: '宇通 · 豪华长途客车', evoName: '末日重装 · 防爆堡垒大巴',
    shortName: '宇通客车', evoShortName: '堡垒大巴', classLabel: '重型商旅 · 大型客车',
    unlockType: 'milestone', milestoneKm: 700, diamondCost: 360, unlockText: '最远推进 700km 或 360 钻石解锁',
    price: 240000, tier: 4, maxArmor: 248, maxFuel: 210, fuelBurn: 16, baseWarmth: 48, baseAttack: 46, speedBonus: 2, maxTrailers: 3, maxCargo: 170,
    stockImageUrl: './assets/images/car_bus_stock.jpg', evoImageUrl: './assets/images/car_bus.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '超大底盘行李舱与高耐久骨架，可轻松承载全套专家团队与海量物资。',
    desc: '移动防爆堡垒！可改造成双层装甲巡洋舰，或者容纳百人幸存者的末日移动社区！',
    tag: '超高耐久 · 移动仓库',
    branches: [
      { id: 'bus_citadel', name: '双层装甲陆地巡洋舰', tag: '钢铁巨墙 · 绝对防线', desc: '车顶加焊双层射击碉堡与重型防爆钢裙：车甲+150、战力+75、挂钩+1，对【掠夺者/机械】战力 +22%！', bonus: { maxArmor: 150, maxFuel: 50, warmth: 22, attack: 75, speedBonus: 2, maxTrailers: 1, counterFactions: ['human', 'mech'] } },
      { id: 'bus_ark', name: '寒夜灯塔移动避难所', tag: '全员Buff · 自循环生产', desc: '车厢改建生活舱、暖气炉与工坊：保暖+30、每日产粮+3、每日产铁+8、每日士气+12、挂钩+2！', bonus: { maxArmor: 115, maxFuel: 60, warmth: 30, attack: 55, speedBonus: 2, maxTrailers: 2, dailyFood: 3, dailyScrap: 8, dailyMorale: 12, counterFactions: ['eldritch'] } },
    ],
    t3Upgrade: { id: 't3_bus', name: 'T3 · 重装陆地航母复合舰桥', t3Title: '冰原移动要塞·不沉巨舰', scrapCost: 95, chipCost: 4, crystalCost: 3, desc: '全车升级战列舰级装甲与主炮塔：车甲+160、战力+92、每日修甲+16、挂钩+1！', bonus: { maxArmor: 160, attack: 92, warmth: 26, dailyHeal: 16, maxTrailers: 1 } },
  },
  {
    id: 'porsche', brand: '保时捷', category: 'luxury',
    stockName: '保时捷 · 帕拉梅拉猎装版', evoName: '末日重装 · 冰原幽灵猎装战车',
    shortName: '帕拉梅拉GT', evoShortName: '幽灵猎装', classLabel: '德系豪车 · 性能猎装GT',
    unlockType: 'milestone', milestoneKm: 850, diamondCost: 450, unlockText: '最远推进 850km 或 450 钻石解锁',
    price: 295000, tier: 4, maxArmor: 168, maxFuel: 165, fuelBurn: 12, baseWarmth: 38, baseAttack: 52, speedBonus: 14, maxTrailers: 2, maxCargo: 78,
    prestige: true, lowGroundClearance: true,
    stockImageUrl: './assets/images/car_porsche_stock.jpg', evoImageUrl: './assets/images/car_porsche.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '兼具顶级奢华打脸气场与猎装大尾箱！原厂低趴需装雪地悬架或末日爆改，进化后成为雪原最致命的拉力战神。',
    desc: '比纯超跑更实用的四驱猎装豪车，既能前七天震慑全场，末日爆改达喀尔拉力战车后风驰电掣！',
    tag: '豪车猎装 · 极速拉力',
    branches: [
      { id: 'porsche_rally', name: '达喀尔宽体冰雪拉力战车', tag: '极速狂飙 · 破雪撕裂', desc: '升高氮气避震+加宽雪地钉胎+双旋炮：极速+14、战力+78、车甲+95，对【变异兽/掠夺者】战力 +26%！', bonus: { maxArmor: 95, maxFuel: 45, warmth: 18, attack: 78, speedBonus: 14, maxTrailers: 1, counterFactions: ['mutant', 'human'] } },
      { id: 'porsche_ghost', name: '暗影光学潜行猎装车', tag: '超低油耗 · 猎杀怪谈', desc: '涂装反雷达吸波层与高亮激光阵列：省油-4L、极速+10、战力+72、每日士气+8，对【寒渊怪谈/机械】战力 +30%！', bonus: { maxArmor: 85, maxFuel: 50, warmth: 24, attack: 72, speedBonus: 10, maxTrailers: 1, fuelSave: 4, dailyMorale: 8, counterFactions: ['eldritch', 'mech'] } },
    ],
    t3Upgrade: { id: 't3_porsche', name: 'T3 · 航空煤油混合增压引擎', t3Title: '银色幽灵·雪原极速传奇', scrapCost: 95, chipCost: 4, crystalCost: 3, desc: '极速推进再跃升：极速+12、战力+96、车甲+105、全系克制 +18%！', bonus: { maxArmor: 105, attack: 96, warmth: 20, speedBonus: 12, allCounter: 0.18 } },
  },
  {
    id: 'supercar', brand: '兰博', category: 'luxury',
    stockName: '兰博 · 飓风 V10 民用超跑', evoName: '末日重装 · 废土宽体越野超跑',
    shortName: '兰博超跑', evoShortName: '废土超跑', classLabel: '意大利超跑 · 民用旗舰',
    unlockType: 'milestone', milestoneWin: 1, diamondCost: 580, unlockText: '首次通关 1000km 或 580 钻石解锁',
    price: 360000, tier: 4, maxArmor: 155, maxFuel: 165, fuelBurn: 12, baseWarmth: 34, baseAttack: 60, speedBonus: 18, maxTrailers: 2, maxCargo: 50,
    prestige: true, lowGroundClearance: true,
    stockImageUrl: './assets/images/car_supercar_stock.jpg', evoImageUrl: './assets/images/car_supercar.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '前七天全城顶级装逼打脸神车！原厂低趴底盘怕深雪（需装雪地悬架或末日爆改），一旦爆改宽体越野形态直接封神！',
    desc: '多世攒钱圆梦的终极速度图腾！可爆改为疯狂麦克斯宽体掠食者或高压脉冲幽灵超跑！',
    tag: '多世圆梦 · 极速天花板',
    branches: [
      { id: 'sc_madmax', name: '疯狂麦克斯 · 荒原掠食者', tag: '暴力极速 · 一击必杀', desc: '全车宽体铆钉护甲+V10外露双涡轮+双联机炮：极速+16、战力+96、车甲+95，对【掠夺者/变异兽】战力 +30%！', bonus: { maxArmor: 95, maxFuel: 45, warmth: 16, attack: 96, speedBonus: 16, maxTrailers: 1, counterFactions: ['human', 'mutant'] } },
      { id: 'sc_phantom', name: '暗夜幻影 · 脉冲超跑', tag: '电磁撕裂 · 专克重甲', desc: '安装高频电磁轨与智能避障系统：极速+14、战力+88、省油-3L、车甲+90，对【失控机械/怪谈】战力 +35%！', bonus: { maxArmor: 90, maxFuel: 50, warmth: 22, attack: 88, speedBonus: 14, maxTrailers: 1, fuelSave: 3, counterFactions: ['mech', 'eldritch'] } },
    ],
    t3Upgrade: { id: 't3_supercar', name: 'T3 · V10 超临界极寒氮气核心', t3Title: '暴雪超跑·零下七十度神话', scrapCost: 105, chipCost: 4, crystalCost: 4, desc: '彻底解放超跑究极形态：极速+16、战力+115、车甲+110、全怪系增伤 +22%！', bonus: { maxArmor: 110, attack: 115, warmth: 22, speedBonus: 16, allCounter: 0.22 } },
  },
  {
    id: 'armored_van', brand: '依维柯', category: 'heavy',
    stockName: '依维柯 · 银行防弹运钞车', evoName: '末日重装 · 移动金库重装要塞',
    shortName: '防弹运钞车', evoShortName: '金库要塞', classLabel: '特种防弹 · 押运重车',
    unlockType: 'milestone', milestoneAsc: 4, diamondCost: 1800, unlockText: '通关灾变 4 级 或 1800 钻石解锁',
    price: 460000, tier: 4, maxArmor: 285, maxFuel: 205, fuelBurn: 14, baseWarmth: 44, baseAttack: 66, speedBonus: 5, maxTrailers: 3, maxCargo: 148,
    prestige: true,
    stockImageUrl: './assets/images/car_armored_van_stock.jpg', evoImageUrl: './assets/images/car_armored_van.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '原厂即具备民用最高等级 B7 防弹钢板与金库保险柜，搜刮与战斗额外容易捡到末日黄金！',
    desc: '行走的钢铁金库！可爆改为重炮押运堡垒，或者自带黄金磁吸与财富滚雪球的掠金战车！',
    tag: '原厂防弹 · 滚雪球印钞机',
    branches: [
      { id: 'van_vault', name: '掠金者 · 移动金库战车', tag: '黄金暴增 · 越打越富', desc: '加装金属探测雷达与保险库扩容：车甲+130、战力+78、每日有概率自动挖出黄金，克制【掠夺者】！', bonus: { maxArmor: 130, maxFuel: 50, warmth: 20, attack: 78, speedBonus: 4, maxTrailers: 2, goldBonus: 1, counterFactions: ['human'] } },
      { id: 'van_juggernaut', name: '重炮审判 · 钢铁巨盾', tag: '防弹重炮 · 碾碎机甲', desc: '外挂双层爆反装甲与车顶 30mm 机关炮：车甲+170、战力+96，对【失控机械/掠夺者】战力 +30%！', bonus: { maxArmor: 170, maxFuel: 45, warmth: 20, attack: 96, speedBonus: 3, maxTrailers: 1, counterFactions: ['mech', 'human'] } },
    ],
    t3Upgrade: { id: 't3_armored_van', name: 'T3 · 贫铀复合装甲金库核心', t3Title: '不动明王·移动黄金堡垒', scrapCost: 110, chipCost: 5, crystalCost: 4, desc: '全车无敌防御架构：车甲+185、战力+105、每战大幅减伤、全系增伤 +20%！', bonus: { maxArmor: 185, attack: 105, warmth: 26, dailyHeal: 18, allCounter: 0.2 } },
  },
  {
    id: 'crawler', brand: '乌尼莫克', category: 'heavy',
    stockName: '乌尼莫克 · 极地科考重卡', evoName: '末日重装 · SSR 极地履带战车',
    shortName: '乌尼莫克', evoShortName: '极地战车', classLabel: '德系越野王 · 极地科考',
    unlockType: 'milestone', milestoneAsc: 8, diamondCost: 3400, unlockText: '通关灾变 8 级 或 3400 钻石解锁',
    price: 620000, tier: 5, maxArmor: 320, maxFuel: 255, fuelBurn: 15, baseWarmth: 64, baseAttack: 84, speedBonus: 10, maxTrailers: 4, maxCargo: 190,
    prestige: true,
    stockImageUrl: './assets/images/car_crawler_stock.jpg', evoImageUrl: './assets/images/car_crawler.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '原厂即为极地科考级底盘，无视常规暴雪与低温，原生 4 节牵引挂钩。',
    desc: '极地冰原之王！可进化为四履带冰川主战战车，或科研级全频谱气象破雾指挥车！',
    tag: '极地旗舰 · 4节挂钩',
    branches: [
      { id: 'crawler_titan', name: '四履带 · 冰川主战坦克', tag: '履带平推 · 全系重火', desc: '全车换装独立四履带与双管重炮：车甲+160、战力+108、极速+8、挂钩+1，对【变异兽/机械】战力 +30%！', bonus: { maxArmor: 160, maxFuel: 60, warmth: 24, attack: 108, speedBonus: 8, maxTrailers: 1, counterFactions: ['mutant', 'mech'] } },
      { id: 'crawler_command', name: '极地气象 · 破雾总指挥车', tag: '全图掌控 · 破灭怪谈', desc: '车顶架设气象反制雷达与六节重型牵引座：挂钩+2、保暖+35、战力+95、每日修甲+16，对【寒渊怪谈/掠夺者】战力 +32%！', bonus: { maxArmor: 135, maxFuel: 70, warmth: 35, attack: 95, speedBonus: 7, maxTrailers: 2, dailyHeal: 16, counterFactions: ['eldritch', 'human'] } },
    ],
    t3Upgrade: { id: 't3_crawler', name: 'T3 · 极地核熔炉推进总成', t3Title: '冰原霸主·SSR极地圣殿', scrapCost: 120, chipCost: 5, crystalCost: 5, desc: '极寒终极形态：车甲+190、战力+128、省油-5L、保暖+30、全怪系增伤 +25%！', bonus: { maxArmor: 190, attack: 128, warmth: 30, speedBonus: 8, fuelSave: 5, allCounter: 0.25 } },
  },
  {
    id: 'mining_rig', brand: '卡特彼勒', category: 'heavy',
    stockName: '卡特彼勒 · 矿山巨无霸重卡', evoName: '末日重装 · 陆地移动堡垒巨兽',
    shortName: '矿山巨无霸', evoShortName: '移动主城', classLabel: '终极工业 · 400吨巨兽',
    unlockType: 'milestone', milestoneAsc: 12, diamondCost: 6400, unlockText: '通关灾变 12 级 或 6400 钻石解锁',
    price: 980000, tier: 5, maxArmor: 390, maxFuel: 320, fuelBurn: 19, baseWarmth: 58, baseAttack: 98, speedBonus: 6, maxTrailers: 5, maxCargo: 280,
    prestige: true,
    stockImageUrl: './assets/images/car_mining_rig_stock.jpg', evoImageUrl: './assets/images/car_mining_rig.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '三层楼高的 400 吨矿山巨无霸！车轮比普通小轿车还高，原生 5 节挂钩，碾压一切雪墙与路障！',
    desc: '多世财阀的终极藏品！在巨型矿斗里直接盖起三层钢铁城堡或装上战列舰主炮，成为真正的陆地移动城市！',
    tag: '终极隐藏巨兽 · 5节挂钩',
    branches: [
      { id: 'rig_dreadnought', name: '陆地无畏战列舰', tag: '双联舰炮 · 众生平等', desc: '矿斗直接焊装驱逐舰双联主炮与三层爆反甲：车甲+240、战力+150、挂钩+1，对【全四系怪物】战力 +25%！', bonus: { maxArmor: 240, maxFuel: 70, warmth: 26, attack: 150, speedBonus: 5, maxTrailers: 1, allCounter: 0.25 } },
      { id: 'rig_city', name: '移动钢铁方舟主城', tag: '自给主城 · 六节长龙', desc: '矿斗建成三层恒温生态城与重工船坞：车甲+200、战力+120、挂钩+2、每日产粮+4/产铁+16/修甲+24/士气+15！', bonus: { maxArmor: 200, maxFuel: 90, warmth: 38, attack: 120, speedBonus: 4, maxTrailers: 2, dailyFood: 4, dailyScrap: 16, dailyHeal: 24, dailyMorale: 15, allCounter: 0.15 } },
    ],
    t3Upgrade: { id: 't3_mining_rig', name: 'T3 · 聚变反应堆陆地主城之心', t3Title: '新纪元主宰·行走的赤道方舟', scrapCost: 150, chipCost: 6, crystalCost: 6, desc: '全游戏最强终极形态：车甲+280、战力+180、省油-8L、极速+10、全怪系增伤 +35%！', bonus: { maxArmor: 280, attack: 180, warmth: 40, speedBonus: 10, fuelSave: 8, allCounter: 0.35 } },
  },
  // ---------- 跨次元像素特色车（四台）：靠「载具碎片」攒满 30 片解锁提车资格，模型是方块像素风 ----------
  {
    id: 'px_neon', brand: '跨次元', category: 'pixel', pixel: true,
    stockName: '跨次元 · 霓虹像素跑车「残影」', evoName: '跨次元 · 超频残影「零帧」',
    shortName: '残影', evoShortName: '零帧', classLabel: '像素跑车 · 极速',
    unlockType: 'shard', unlockText: '攒满 30 片「残影」碎片解锁（物资抽卡的载具碎片箱、废件摊机器人）',
    price: 260000, tier: 4, maxArmor: 160, maxFuel: 130, fuelBurn: 9, baseWarmth: 32, baseAttack: 56, speedBonus: 16, maxTrailers: 1, maxCargo: 72,
    stockImageUrl: './assets/images/car_px_neon.jpg', evoImageUrl: './assets/images/car_px_neon.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '从另一个游戏次元闯进来的像素跑车：全游戏最快，品红和青色的像素边线在雪夜里拖出残影。',
    desc: '低趴的方块跑车，车身每一格像素都在发光。跑得最快，但车身单薄、挂不了几节车厢。',
    tag: '最快 · 车身薄',
    branches: [
      { id: 'px_neon_overclock', name: '超频残影', tag: '极速 · 闪避', desc: '超频像素引擎：极速 +14、战力 +60、车甲 +70，对【掠夺者】战力 +30%！', bonus: { maxArmor: 70, maxFuel: 30, warmth: 10, attack: 60, speedBonus: 14, counterFactions: ['human'] } },
      { id: 'px_neon_glitch', name: '故障艺术', tag: '乱码护盾 · 专克怪谈', desc: '车身随机闪烁乱码像素干扰怪物：车甲 +110、战力 +54，对【寒渊怪谈】战力 +35%！', bonus: { maxArmor: 110, maxFuel: 30, warmth: 12, attack: 54, speedBonus: 8, counterFactions: ['eldritch'] } },
    ],
    t3Upgrade: { id: 't3_px_neon', name: 'T3 · 零帧像素核心', t3Title: '零帧·次元穿梭跑车', scrapCost: 110, chipCost: 5, crystalCost: 3, desc: '车速突破像素刷新率：极速 +12、战力 +100、车甲 +100、全系战力 +18%！', bonus: { maxArmor: 100, attack: 100, warmth: 18, speedBonus: 12, allCounter: 0.18 } },
  },
  {
    id: 'px_mecha', brand: '跨次元', category: 'pixel', pixel: true,
    stockName: '跨次元 · 方块机甲战车「像素巨像」', evoName: '跨次元 · 终极像素巨像',
    shortName: '像素巨像', evoShortName: '终极巨像', classLabel: '像素机甲 · 履带重炮',
    unlockType: 'shard', unlockText: '攒满 30 片「像素巨像」碎片解锁（物资抽卡的载具碎片箱、废件摊机器人）',
    price: 520000, tier: 5, maxArmor: 370, maxFuel: 230, fuelBurn: 18, baseWarmth: 42, baseAttack: 84, speedBonus: -2, maxTrailers: 3, maxCargo: 160,
    stockImageUrl: './assets/images/car_px_mecha.jpg', evoImageUrl: './assets/images/car_px_mecha.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '方块履带底盘加一门像素大炮，前脸的发光眼罩会眨眼。慢，但什么都撞得开。',
    desc: '一台像从八位机里走出来的履带战车：车甲和火力都是像素车里最强的，开车撞怪最省心。',
    tag: '最硬 · 撞怪利器',
    branches: [
      { id: 'px_mecha_siege', name: '攻城像素炮', tag: '重炮 · 专克机械', desc: '炮塔换成三联像素重炮：战力 +130、车甲 +120，对【失控机械】战力 +35%！', bonus: { maxArmor: 120, maxFuel: 40, warmth: 14, attack: 130, speedBonus: 2, counterFactions: ['mech'] } },
      { id: 'px_mecha_bulwark', name: '方块壁垒', tag: '铁壁 · 自修', desc: '全车加挂可再生像素装甲块：车甲 +220、战力 +80、每天修甲 +20！', bonus: { maxArmor: 220, maxFuel: 50, warmth: 18, attack: 80, dailyHeal: 20 } },
    ],
    t3Upgrade: { id: 't3_px_mecha', name: 'T3 · 巨像核心', t3Title: '终极像素巨像', scrapCost: 140, chipCost: 6, crystalCost: 5, desc: '巨像核心觉醒：车甲 +260、战力 +170、全系战力 +28%！', bonus: { maxArmor: 260, attack: 170, warmth: 30, speedBonus: 4, allCounter: 0.28 } },
  },
  {
    id: 'px_bus', brand: '跨次元', category: 'pixel', pixel: true,
    stockName: '跨次元 · 八比特校车「存档点」', evoName: '跨次元 · 永久存档方舟',
    shortName: '存档点', evoShortName: '存档方舟', classLabel: '像素校车 · 车队之家',
    unlockType: 'shard', unlockText: '攒满 30 片「存档点」碎片解锁（物资抽卡的载具碎片箱、废件摊机器人）',
    price: 420000, tier: 4, maxArmor: 300, maxFuel: 250, fuelBurn: 16, baseWarmth: 50, baseAttack: 44, speedBonus: 2, maxTrailers: 4, maxCargo: 220,
    stockImageUrl: './assets/images/car_px_bus.jpg', evoImageUrl: './assets/images/car_px_bus.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '复古方块校车，一格格像素窗暖光通明，车顶浮着一颗旋转的像素水晶——车队的存档点。',
    desc: '最暖和、最能装人的像素车：车里铺得下 4 件床被，每天还能回士气，适合长途。',
    tag: '最暖 · 车队之家',
    branches: [
      { id: 'px_bus_home', name: '存档小屋', tag: '暖窝 · 回士气', desc: '车厢改成一格格像素小隔间：车甲 +130、战力 +50、每天士气 +12、产粮 +2！', bonus: { maxArmor: 130, maxFuel: 60, warmth: 30, attack: 50, dailyMorale: 12, dailyFood: 2 } },
      { id: 'px_bus_checkpoint', name: '移动检查点', tag: '补给站 · 自修', desc: '车顶水晶变成补给信标：车甲 +160、战力 +60、每天修甲 +18、产废铁 +8！', bonus: { maxArmor: 160, maxFuel: 60, warmth: 22, attack: 60, dailyHeal: 18, dailyScrap: 8 } },
    ],
    t3Upgrade: { id: 't3_px_bus', name: 'T3 · 永久存档水晶', t3Title: '存档方舟', scrapCost: 130, chipCost: 5, crystalCost: 5, desc: '水晶完全展开：车甲 +220、战力 +120、每天士气 +10、全系战力 +20%！', bonus: { maxArmor: 220, attack: 120, warmth: 36, dailyMorale: 10, allCounter: 0.2 } },
  },
  {
    id: 'px_hover', brand: '跨次元', category: 'pixel', pixel: true,
    stockName: '跨次元 · 跨次元穿梭车「裂隙」', evoName: '跨次元 · 维度裂隙母舰',
    shortName: '裂隙', evoShortName: '裂隙母舰', classLabel: '像素飞车 · 悬浮无轮',
    unlockType: 'shard', unlockText: '攒满 30 片「裂隙」碎片解锁（物资抽卡的载具碎片箱、废件摊机器人）',
    price: 680000, tier: 5, maxArmor: 230, maxFuel: 160, fuelBurn: 11, baseWarmth: 40, baseAttack: 70, speedBonus: 14, maxTrailers: 1, maxCargo: 96,
    stockImageUrl: './assets/images/car_px_hover.jpg', evoImageUrl: './assets/images/car_px_hover.jpg',
    stockModel3dUrl: null, evoModel3dUrl: null,
    stockQuirk: '没有轮子，离地悬浮，几块像素碎片绕着车身打转——像是从裂开的空间里漏出来的车。',
    desc: '悬浮着开，雪堆冰面都不打滑；又快又能打，是四台像素车里最稀有的一台。',
    tag: '悬浮 · 稀有',
    branches: [
      { id: 'px_hover_rift', name: '维度裂隙', tag: '相位 · 全克', desc: '打开小型空间裂隙吞噬敌人：战力 +110、车甲 +100，对全四系战力 +20%！', bonus: { maxArmor: 100, maxFuel: 40, warmth: 16, attack: 110, speedBonus: 8, allCounter: 0.2 } },
      { id: 'px_hover_shell', name: '碎片护壳', tag: '护盾 · 自修', desc: '绕飞的像素碎片合成护壳：车甲 +190、战力 +70、每天修甲 +16！', bonus: { maxArmor: 190, maxFuel: 40, warmth: 20, attack: 70, speedBonus: 4, dailyHeal: 16 } },
    ],
    t3Upgrade: { id: 't3_px_hover', name: 'T3 · 维度引擎', t3Title: '维度裂隙母舰', scrapCost: 150, chipCost: 7, crystalCost: 6, desc: '维度引擎点火：战力 +170、车甲 +180、极速 +10、全系战力 +30%！', bonus: { maxArmor: 180, attack: 170, warmth: 30, speedBonus: 10, allCounter: 0.3 } },
  },
];

export const STARTER_CARS = VEHICLE_CATALOG;

// ==========================================
// 4 大怪物谱系 & 16 种具名怪物 / 战区悬赏目标
// ==========================================
export const MONSTER_FACTIONS = {
  human:    { id: 'human',    name: '掠夺者武装', color: '#f59e0b', bg: 'rgba(245,158,11,0.16)', icon: 'human',    weaknessText: '机枪塔 / 破冰撞角 / 高爆穿甲弹' },
  mutant:   { id: 'mutant',   name: '极寒变异兽', color: '#22c55e', bg: 'rgba(34,197,94,0.16)',  icon: 'mutant',   weaknessText: '喷火阵列 / 铝热燃烧弹 / 撞角' },
  mech:     { id: 'mech',     name: '失控军工机械', color: '#38bdf8', bg: 'rgba(56,189,248,0.16)', icon: 'mech',     weaknessText: '电磁脉冲炮 / EMP雷 / 磁暴护罩' },
  eldritch: { id: 'eldritch', name: '寒渊血雾怪谈', color: '#e879f9', bg: 'rgba(232,121,249,0.16)',icon: 'eldritch', weaknessText: '紫外强光阵 / 驱雾照明弹 / 医疗舱' },
};

export const MONSTER_CATALOG = [
  // Zone 1 (0 - 180km)
  { id: 'm_biker_gang',    zone: 1, faction: 'human',    name: '铁钩摩托劫匪队',   power: 46,  elite: false, banner: SCENE_ASSETS.evRaider,    trait: '高速包抄，战败会抢走柴油', loot: { scrap: 16, fuel: 12, goldLoot: 2 } },
  { id: 'm_frost_wolves',  zone: 1, faction: 'mutant',   name: '霜皮冰狼猎杀群',   power: 52,  elite: false, banner: SCENE_ASSETS.monMutant,   trait: '雪原扑咬撕裂车身，掉落变异晶核', loot: { bioCrystals: 2, food: 5, scrap: 10 } },
  { id: 'm_snowplow_bot',  zone: 1, faction: 'mech',     name: '暴走市政铲雪机甲', power: 64,  elite: true,  banner: SCENE_ASSETS.monMech,     trait: '重甲耐打，拆解必出军工芯片！', loot: { techChips: 2, scrap: 26, supplyKeys: 1 } },
  { id: 'm_frozen_horde',  zone: 1, faction: 'eldritch', name: '高架冻僵尸潮',     power: 56,  elite: false, banner: SCENE_ASSETS.monEldritch, trait: '低温尖啸冲击士气，掉落晶核与黄金', loot: { bioCrystals: 2, goldLoot: 2, scrap: 14 } },
  // Zone 2 (180 - 380km)
  { id: 'm_bridge_guntruck', zone: 2, faction: 'human',  name: '冰桥重卡机枪炮艇', power: 127,  elite: false, banner: SCENE_ASSETS.evRaider,    trait: '重火力压制，缴获大量油料与黄金', loot: { scrap: 24, fuel: 20, goldLoot: 3 } },
  { id: 'm_ice_bear',      zone: 2, faction: 'mutant',   name: '白骨霜甲雪熊王',   power: 150, elite: true,  banner: SCENE_ASSETS.monMutant,   trait: '三米高极寒巨兽！掉落丰厚变异晶核', loot: { bioCrystals: 4, food: 8, scrap: 20 } },
  { id: 'm_sentry_spider', zone: 2, faction: 'mech',     name: '旧世六足防卫炮蛛', power: 146, elite: false, banner: SCENE_ASSETS.monMech,     trait: '电磁盾护体，怕EMP与电磁炮', loot: { techChips: 3, scrap: 28 } },
  { id: 'm_phantom_convoy',zone: 2, faction: 'eldritch', name: '寒雾幽灵车队',     power: 159, elite: true,  banner: SCENE_ASSETS.monEldritch, trait: '零下寒气侵蚀车厢，首杀爆空投钥匙', loot: { bioCrystals: 3, techChips: 1, goldLoot: 3, supplyKeys: 1 } },
  // Zone 3 (380 - 600km)
  { id: 'm_acid_mercs',    zone: 3, faction: 'human',    name: '炼钢厂黑市佣兵团', power: 162, elite: false, banner: SCENE_ASSETS.evRaider,    trait: '全副武装老兵，掉落黄金与废铁', loot: { scrap: 34, fuel: 22, goldLoot: 4 } },
  { id: 'm_acid_worm',     zone: 3, faction: 'mutant',   name: '酸沼钻地冰蠕虫',   power: 178, elite: true,  banner: SCENE_ASSETS.monMutant,   trait: '喷吐腐蚀酸液，掉落高纯变异晶核', loot: { bioCrystals: 5, scrap: 26, food: 6 } },
  { id: 'm_foundry_mech',  zone: 3, faction: 'mech',     name: '重工熔炉战斗机甲', power: 192, elite: true,  banner: SCENE_ASSETS.monMech,     trait: '旧世顶级重工兵器，爆大量军工芯片！', loot: { techChips: 4, scrap: 40, supplyKeys: 1 } },
  // Zone 4 (600 - 820km)
  { id: 'm_blood_crawler', zone: 4, faction: 'mutant',   name: '血雾利爪爬行者群', power: 318, elite: false, banner: SCENE_ASSETS.monMutant,   trait: '暗红雾中高速猎杀，高爆晶核', loot: { bioCrystals: 6, food: 8, scrap: 30 } },
  { id: 'm_orbital_drone', zone: 4, faction: 'mech',     name: '失控轨道激光蜂群', power: 344, elite: true,  banner: SCENE_ASSETS.monMech,     trait: '天基失控防卫单位，必掉顶级芯片', loot: { techChips: 5, scrap: 42, supplyKeys: 1 } },
  { id: 'm_abyss_parasite',zone: 4, faction: 'eldritch', name: '寒渊冰晶寄生母体', power: 370, elite: true,  banner: SCENE_ASSETS.monEldritch, trait: '气象实验变异核心！掉落绝密黑盒碎片', loot: { bioCrystals: 6, techChips: 3, goldLoot: 5, blackboxKeys: 1 } },
  // Zone 5 (820 - 1000km)
  { id: 'm_warlord_guard', zone: 5, faction: 'human',    name: '北境重装亲卫车团', power: 371, elite: true,  banner: SCENE_ASSETS.monBoss,     trait: '霜狼号麾下王牌武装，海量黄金与油料', loot: { scrap: 55, fuel: 35, goldLoot: 7, supplyKeys: 1 } },
  { id: 'm_frost_titan',   zone: 5, faction: 'mutant',   name: '极夜永冻霜骨巨兽', power: 408, elite: true,  banner: SCENE_ASSETS.monMutant,   trait: '极夜冻土的远古霸主，史诗级晶核掉落', loot: { bioCrystals: 8, techChips: 3, goldLoot: 6, blackboxKeys: 1 } },
];

// ==========================================
// 5 种战术消耗品（战前一键投掷克制强敌，或随时紧急修复！）
// ==========================================
export const TACTICAL_ITEMS = [
  { id: 'it_thermite', name: '铝热燃烧弹',     icon: 'flame',     counter: 'mutant',   powerMult: 1.42, otherMult: 1.18, desc: '战前投掷：对【极寒变异兽】战力 +42%（其他 +18%）并削减敌方伤害。' },
  { id: 'it_emp',      name: 'EMP 电磁脉冲雷', icon: 'bolt',      counter: 'mech',     powerMult: 1.48, otherMult: 1.16, desc: '战前投掷：瞬间瘫痪【失控军工机械】，战力 +48% 且大幅减伤！' },
  { id: 'it_ap_shell', name: '高爆穿甲火箭弹', icon: 'bomb',      counter: 'human',    powerMult: 1.40, otherMult: 1.22, desc: '战前齐射：轰穿【掠夺者武装 / 守关Boss】装甲，战力 +40%！' },
  { id: 'it_flare',    name: '高频强光驱雾弹', icon: 'star',      counter: 'eldritch', powerMult: 1.48, otherMult: 1.16, desc: '战前引爆：净化【寒渊血雾怪谈】，战力 +48% 且免疫士气扣减！' },
  { id: 'it_nanokit',  name: '军用纳米速修贴片', icon: 'armor',   isInstant: true, desc: '随时使用（不受每日修甲限制）：瞬间恢复 +90 车甲与 +15 士气！' },
];

// 驾驶道具卡：自动驾驶卡（剩下的路交给系统开，几乎不撞）、自动拾取卡（这段路物资自动吸过来）。
// 前期靠手动开，后期车升级扛得住了，或者攒了卡，就可以偷懒；也随时可以自己开。
export const DRIVE_CARDS = [
  { id: 'it_autodrive', name: '自动驾驶卡', icon: 'route', desc: '这段路剩下的部分交给自动驾驶：几乎不会撞上障碍，直接到站。' },
  { id: 'it_autoloot', name: '自动拾取卡', icon: 'star', desc: '这段路上的物资经过车旁自动吸进车里，不用对准车道；跳过的路段也照样捡。' },
];

// ==========================================
// 末日公路 5 大特种商店（废土商路系统）
// ==========================================
export const HIGHWAY_SHOPS = [
  {
    id: 'shop_arms', name: '高架废土军火黑市', short: '军火黑市', badge: '克制弹药 / 战术重火',
    banner: SCENE_ASSETS.shopArms,
    desc: '高架桥底的地下军火贩子，专卖针对四大怪物谱系的克制战术弹药与重武器零件。',
    offers: [
      { id: 'arm_thermite', name: '铝热燃烧弹 ×2', costType: 'scrap', cost: 24, giveItem: { id: 'it_thermite', qty: 2 }, desc: '专烧冻土变异兽群（战力 +42%）' },
      { id: 'arm_emp',      name: 'EMP 电磁脉冲雷 ×2', costType: 'scrap', cost: 26, giveItem: { id: 'it_emp', qty: 2 }, desc: '瞬间瘫痪失控军工机甲（战力 +48%）' },
      { id: 'arm_ap',       name: '高爆穿甲火箭弹 ×2', costType: 'goldLoot', cost: 2, giveItem: { id: 'it_ap_shell', qty: 2 }, desc: '专拆掠夺者武装与战区守关 Boss' },
      { id: 'arm_flare',    name: '高频强光驱雾弹 ×2', costType: 'scrap', cost: 24, giveItem: { id: 'it_flare', qty: 2 }, desc: '驱散寒渊血雾怪谈并保护士气' },
      { id: 'arm_chip_box', name: '黑市走私军工芯片 ×2', costType: 'goldLoot', cost: 4, give: { techChips: 2 }, desc: '用来解锁 T3 终极魔改核心与顶级武装' },
    ],
  },
  {
    id: 'shop_supply', name: '冰原流浪补给商队', short: '流浪商队', badge: '以物易物 / 救命油粮',
    banner: SCENE_ASSETS.shopCaravan,
    desc: '穿行于五大雪原的武装大篷车商队，只要你有废铁、药品或黄金，随时能换救命的防冻柴油与热罐头。',
    offers: [
      { id: 'sup_fuel_scrap', name: '防冻 -50# 柴油 +32L', costType: 'scrap', cost: 22, give: { fuel: 32 }, desc: '用多余废铁换一满桶高标号极寒柴油' },
      { id: 'sup_food_scrap', name: '真空冻牛肉与热汤 +8天', costType: 'scrap', cost: 18, give: { food: 8, morale: 8 }, desc: '补足口粮并提振车队士气' },
      { id: 'sup_fuel_med',   name: '急诊药换军用柴油 +45L', costType: 'med', cost: 2, give: { fuel: 45 }, desc: '末日里抗生素比黄金还贵！' },
      { id: 'sup_nano_gold',  name: '军用纳米速修贴片 ×2', costType: 'goldLoot', cost: 2, giveItem: { id: 'it_nanokit', qty: 2 }, desc: '危急时刻瞬间焊回 +90 车甲' },
      { id: 'sup_scrap_gold', name: '特种合金钢板 +48废铁', costType: 'goldLoot', cost: 2, give: { scrap: 48 }, desc: '用黄金直接收购一整车改装废铁' },
      { id: 'sup_autodrive',  name: '自动驾驶卡 ×2', costType: 'scrap', cost: 20, giveItem: { id: 'it_autodrive', qty: 2 }, desc: '行驶中一键交给自动驾驶，几乎不撞障碍直接到站' },
      { id: 'sup_autoloot',   name: '自动拾取卡 ×2', costType: 'scrap', cost: 14, giveItem: { id: 'it_autoloot', qty: 2 }, desc: '一段路的物资自动吸进车里，跳过的路也照样捡' },
    ],
  },
  {
    id: 'shop_bio', name: '晶核基因黑诊所', short: '基因诊所', badge: '消耗变异晶核 · 本世永久强化',
    banner: SCENE_ASSETS.shopBio,
    desc: '藏在废弃防空洞里的疯狂基因医生，收购你狩猎变异兽爆出的【变异晶核】，直接强化全车乘员与生物装甲！',
    offers: [
      { id: 'bio_power',   name: '狂战基因血清（永久战力 +18）', costType: 'bioCrystals', cost: 3, permBuff: { attack: 18 }, desc: '本世永久提升车队基础战力 +18，可重复注射' },
      { id: 'bio_armor',   name: '霜骨生物覆甲（永久护甲上限 +35）', costType: 'bioCrystals', cost: 3, permBuff: { maxArmor: 35, healNow: 35 }, desc: '本世永久提升车甲上限 +35 并立即回复 35 护甲' },
      { id: 'bio_warmth',  name: '极寒耐冻血清（永久保暖 +12）', costType: 'bioCrystals', cost: 2, permBuff: { warmth: 12 }, desc: '大幅增强抗冻耐寒能力，无惧 -70℃ 极夜' },
      { id: 'bio_morale',  name: '神经安定剂（全员士气拉满 + 急救药×3）', costType: 'bioCrystals', cost: 2, give: { morale: 40, med: 3 }, desc: '瞬间驱散血雾恐惧并补充战地药品' },
    ],
  },
  {
    id: 'shop_garage', name: '地堡重装改装工坊', short: '地堡工坊', badge: '满甲焊修 / 挂钩扩容',
    banner: SCENE_ASSETS.prepGarage,
    desc: '旧时代军工地下车库，老牌技师坐镇。花废铁或军工芯片直接满血焊修、甚至扩建额外拖挂挂钩！',
    offers: [
      { id: 'gar_fullheal', name: '地堡满甲全车精修（车甲回满 + 士气+15）', costType: 'scrap', cost: 32, fullRepair: true, desc: '不受每日一次修甲限制，瞬间修至 100% 满甲！' },
      { id: 'gar_hitch',    name: '军工重型挂钩扩容（挂钩上限 +1，限1次）', costType: 'techChips', cost: 3, oncePerRun: true, permBuff: { maxTrailers: 1 }, desc: '直接多挂 1 节功能车厢，冲刺满编陆地长龙！' },
      { id: 'gar_overdrive',name: '极寒增压喷油嘴（永久极速 +5 / 省油 -2L，限1次）', costType: 'techChips', cost: 3, oncePerRun: true, permBuff: { speedBonus: 5, fuelSave: 2 }, desc: '由军工芯片调校的极速节能总成' },
      { id: 'gar_bio2chip', name: '晶核置换军工芯片（3晶核 → 2芯片）', costType: 'bioCrystals', cost: 3, give: { techChips: 2 }, desc: '把多余的变异晶核换成造 T3 终极车所需的军工芯片' },
    ],
  },
  {
    id: 'shop_blackbox', name: '黑匣子神秘典当行', short: '黑匣典当', badge: '换钥匙 / 跨世离岸金条',
    banner: SCENE_ASSETS.crateBlackbox,
    desc: '只认硬通货的神秘跨世联络点，可用战利品直接兑换空投钥匙、绝密黑盒与跨世离岸信托凭证！',
    offers: [
      { id: 'bb_supply_key', name: '军用空投钥匙 ×2', costType: 'goldLoot', cost: 4, giveMeta: { supplyKeys: 2 }, desc: '立即去「撬空投箱」抽取高星车厢蓝图' },
      { id: 'bb_black_key',  name: '绝密黑盒钥匙 ×1', costType: 'techChips', cost: 4, giveMeta: { blackboxKeys: 1 }, desc: '用来抽取红色神话级金手指！' },
      { id: 'bb_trust_bond', name: '跨世离岸黄金凭证（托管信托 +¥45,000）', costType: 'goldLoot', cost: 5, giveTrust: 45000, desc: '把本世多余黄金锁进跨世信托，结算直接汇入下世买豪车！' },
      { id: 'bb_intel_pack', name: '购买旧时代绝密坐标（解锁 0714 防空洞密码）', costType: 'bioCrystals', cost: 4, giveIntel: 'bunker_0714', oncePerRun: true, desc: '永久写入跨世黑匣子情报库，零伤白嫖军火库' },
    ],
  },
];

// ==========================================
// 主车改装件（5件和平合法民用 + 9件末日武装黑科技 = 14件！）
// ==========================================
export const CHASSIS_UPGRADES = [
  // —— 和平年代汽修厂可合法安装（前 7 天花现金且消耗真实改装工时，第 8 天后花废铁） ——
  { id: 'heater',      phase: 'any',     name: '驻车柴暖恒温系统', slot: 'cabin',  rarity: 'blue',   prepCostCash: 11000, prepHours: 12, scrapCost: 18, armorBonus: 0,  attackBonus: 0,  warmthBonus: 36, desc: '【合法民用 · 施工12h】房车标准独立柴油暖风，零下六十度在车里穿短袖吃火锅。' },
  { id: 'snow_tires',  phase: 'any',     name: '越野雪地钉胎与升高悬架', slot: 'wheel', rarity: 'blue', prepCostCash: 14500, prepHours: 16, scrapCost: 20, armorBonus: 22, attackBonus: 10, warmthBonus: 0, speedBonus: 5, fixesLowClearance: true, desc: '【合法越野 · 施工16h】升高底盘并换装全地形防滑雪地胎，彻底解决超跑/猎装深雪托底，每日推进 +5km。' },
  { id: 'bumper',      phase: 'any',     name: '隐藏式加强防撞钢梁', slot: 'front', rarity: 'blue',  prepCostCash: 13000, prepHours: 14, scrapCost: 20, armorBonus: 36, attackBonus: 18, warmthBonus: 0, desc: '【合法加固 · 施工14h】保险杠内藏高强度槽钢，雪路剐蹭和撞开杂物毫不费力。' },
  { id: 'solar',       phase: 'any',     name: '车顶折叠光伏电板', slot: 'rear',   rarity: 'purple', prepCostCash: 28000, prepHours: 18, scrapCost: 30, armorBonus: 10, attackBonus: 6,  warmthBonus: 14, fuelSave: 3, desc: '【合法房车 · 施工18h】车顶太阳能蓄电阵列，大幅减轻柴油发电负担，每日省油 3L。' },
  { id: 'hitch',       phase: 'any',     name: '合规重型拖车方口', slot: 'hitch',  rarity: 'purple', prepCostCash: 32000, prepHours: 20, scrapCost: 34, armorBonus: 18, attackBonus: 8,  warmthBonus: 0, extraTrailerSlot: 2, desc: '【合法牵引 · 施工20h】加固大梁牵引方口，为末日后挂接额外 2 节拖挂车厢打好底盘基础。' },

  // —— 末日武装爆改（仅限第 8 天断电进入末日后，在公路花废铁焊装！装满 2 件即可触发分支进化！） ——
  { id: 'plow',           phase: 'highway', name: '破冰倒刺重型撞角',   slot: 'plow',   rarity: 'purple', prepCostCash: 0, scrapCost: 24, armorBonus: 44, attackBonus: 32, warmthBonus: 0, counterFactions: ['mutant'], desc: '【末日武装】车头焊满倒刺破冰铲，撞碎雪墙且对【极寒变异兽】额外克制！' },
  { id: 'turret',         phase: 'highway', name: '车顶遥控双联重机枪塔', slot: 'roof', rarity: 'gold',   prepCostCash: 0, scrapCost: 36, armorBonus: 16, attackBonus: 54, warmthBonus: 0, counterFactions: ['human'],  desc: '【末日武装】军用遥控重机枪塔，对【掠夺者武装】形成压倒性火力克制！' },
  { id: 'flamethrower',   phase: 'highway', name: '高压铝热喷火阵列',   slot: 'flame',  rarity: 'gold',   prepCostCash: 0, scrapCost: 38, armorBonus: 14, attackBonus: 48, warmthBonus: 16, counterFactions: ['mutant'], desc: '【末日武装】双侧高温铝热火焰喷射器，克制【极寒变异兽】(+25%) 并提供 +16 保暖！' },
  { id: 'rail_cannon',    phase: 'highway', name: '车载微型电磁脉冲炮', slot: 'rail',   rarity: 'gold',   prepCostCash: 0, scrapCost: 44, armorBonus: 18, attackBonus: 62, warmthBonus: 0, counterFactions: ['mech'],   desc: '【末日黑科技】击穿旧世防卫装甲的电磁副炮，对【失控军工机械】强力克制 (+28%)！' },
  { id: 'searchlight',    phase: 'highway', name: '军用紫外破雾强光阵列', slot: 'light',rarity: 'purple', prepCostCash: 0, scrapCost: 30, armorBonus: 15, attackBonus: 34, warmthBonus: 14, counterFactions: ['eldritch'], desc: '【末日黑科技】高能紫外强光穿透血雾，对【寒渊血雾怪谈】强力克制 (+30%)！' },
  { id: 'armor_plate',    phase: 'highway', name: '双层复合防爆装甲',   slot: 'body',   rarity: 'gold',   prepCostCash: 0, scrapCost: 32, armorBonus: 88, attackBonus: 14, warmthBonus: 12, desc: '【末日武装】全车包焊军规防爆钢板与防腐涂层，硬扛狙击弹与第三战区强酸雨。' },
  { id: 'reactive_armor', phase: 'highway', name: '爆裂反应复合重甲',   slot: 'react',  rarity: 'red',    prepCostCash: 0, scrapCost: 56, armorBonus: 130,attackBonus: 28, warmthBonus: 14, desc: '【顶级重甲】外挂军规爆反装甲模块，战损直降 25%，肉盾与冲锋神装！' },
  { id: 'emp_shield',     phase: 'highway', name: '磁暴法拉第护罩',     slot: 'elec',   rarity: 'gold',   prepCostCash: 0, scrapCost: 42, armorBonus: 32, attackBonus: 26, warmthBonus: 10, counterFactions: ['mech'], desc: '【末日黑科技】铜网电磁屏蔽层，免疫第 55 天太阳磁暴停摆并克制失控机甲。' },
  { id: 'coolant',        phase: 'highway', name: '液氮循环冷却系统',   slot: 'cool',   rarity: 'gold',   prepCostCash: 0, scrapCost: 38, armorBonus: 10, attackBonus: 0,  warmthBonus: 0, coolBonus: 30, desc: '【末日武装】车底盘管加装液氮循环泵与隔热夹层：隔热冷却 +30，酷暑百度高温下车内仍能保持凉爽，车甲 +10。' },
  { id: 'nitro',          phase: 'highway', name: '极寒涡轮氮气增压',   slot: 'engine', rarity: 'red',    prepCostCash: 0, scrapCost: 50, armorBonus: 16, attackBonus: 42, warmthBonus: 8, speedBonus: 9, desc: '【末日黑科技】改装航空煤油涡轮增压，极寒冰雪上照样飙出残影，每日推进 +9km。' },
];

export const CREW_CATALOG = [
  {
    id: 'zhou', name: '老周', role: '首席机械师', portrait: './assets/images/crew_zhou.jpg',
    attackBonus: 16, dailyHeal: 8, scrapSave: 0.1, giftPref: 'scrap', giftText: '送 10 废铁',
    bio: '前世在极寒第 15 天替你修好断轴、自己冻死雪坑的老师傅。有他在车上，焊装甲与末日爆改全打折。',
    lines: {
      normal: '“底盘大梁我刚又补了两道焊缝，放心踩油门，散架了算我的。”',
      lowArmor: '“车皮都快撞穿了！下个背风坡停一脚，把焊枪递我，别拿命硬扛！”',
      prestigeCar: '“乖乖……我修了一辈子车，头回在零下五十度给这种顶级豪车焊防滚架和雪地钉胎，这辈子值了！”',
      highBond: '“闺女的事我记一辈子。这条命归咱们车队，前面就算刀山火海，我坐副驾替你盯着油压！”',
    },
  },
  {
    id: 'shenqiu', name: '沈秋', role: '武器设计师', portrait: './assets/images/crew_shenqiu.jpg',
    attackBonus: 28, synergyMult: 0.15, giftPref: 'scrap', giftText: '送 10 废铁',
    bio: '南方一号避难所流落在外的电磁武器工程师，最擅长把拖挂车厢连成高压杀阵。',
    lines: {
      normal: '“把核电舱和轨道炮车紧挨着挂，我能帮你把瞬时功率再拉高三成。”',
      lowArmor: '“护甲余量低于警戒线，建议立刻切回熄灯潜行避开正面火拼。”',
      prestigeCar: '“这台车的车身结构很漂亮，等完成末日爆改接上电磁总线，它就是雪原最快的猎杀机器。”',
      highBond: '“其实极寒灾变根本不是天灾……等我们冲到血雾禁区的实验塔，我把门禁密钥 9901 交给你。”',
    },
  },
  {
    id: 'chenmo', name: '陈默', role: '前特种狙击手', portrait: './assets/images/crew_chenmo.jpg',
    attackBonus: 36, critChance: 0.25, giftPref: 'food', giftText: '分 2 天牛肉',
    bio: '沉默寡言的极寒侦察狙击手，常年趴在车顶射击位，能在暴风雪里八百米一枪打穿劫匪油箱。',
    lines: {
      normal: '“两点钟方向雪坡没人。继续开，别停。”',
      lowArmor: '“下回遭遇战让我先开枪点掉对方机枪手，别拿车身硬接子弹。”',
      prestigeCar: '“车速够快，追击战甩开尸潮很轻松。车顶射界也不错。”',
      highBond: '“末日里肯把热罐头分给同伴的队长不多。后背交给我，绝不让一个暴徒摸上车尾。”',
    },
  },
  {
    id: 'suwan', name: '苏婉', role: '急诊外科医生', portrait: './assets/images/crew_suwan.jpg',
    attackBonus: 10, dailyMorale: 6, warmthBonus: 8, giftPref: 'med', giftText: '给 1 盒药',
    bio: '在冰封市立医院死守到断电最后一刻的女医生，有她在车队，冻伤和士气崩溃率直线下降。',
    lines: {
      normal: '“姜汤煮好了，轮流来喝一碗。零下五十度最怕的不是冷，是大家心里先凉了。”',
      lowArmor: '“别逞强，车坏了还能焊，人冻出坏疽就救不回来了。”',
      prestigeCar: '“真没想到逃难还能坐这么稳的恒温舱，手术器械放架子上都不带晃的。”',
      highBond: '“只要咱们车灯还亮着，一路上能拉一把的人就拉一把吧——谢谢你让我还像个人一样活着。”',
    },
  },
  {
    id: 'afei', name: '阿飞', role: '黑市情报贩', portrait: './assets/images/crew_afei.jpg',
    attackBonus: 14, goldBonus: 1, auctionEdge: true, giftPref: 'fuel', giftText: '分 10L 柴油',
    bio: '靠一台老式短波电台混遍各大废土黑市的情报通，一眼看穿拍卖二楼是不是托儿。',
    lines: {
      normal: '“哥，刚截获一段密电，前面高架桥底的废土军火黑市今晚有极品芯片！”',
      lowArmor: '“咱别跟穷疯了的劫匪硬碰硬，花点油买路或者坑他们一把更划算。”',
      prestigeCar: '“哥你开这车进黑市，二楼那些土财主连举牌的手都得抖三抖！”',
      highBond: '“跟着你跑完这趟赤道，兄弟我把这辈子攒的所有防空洞坐标和黄金暗线全押你身上！”',
    },
  },
];

export const GOLDEN_FINGERS = [
  { id: 'space',          name: '折叠空间',       rarity: 'purple', unlockType: 'free',      diamondCost: 0,    tagline: '囤货收益爆增 · 货舱翻倍扩容', voice: '【空间回响】', desc: '独立冷库空间，前七天扫超市与公路搜刮收益暴涨，每级货舱 +50，满级每日吐出热食备油。' },
  { id: 'blackbox',       name: '行车黑匣子',     rarity: 'purple', unlockType: 'milestone', milestoneText: '累计行驶 220 km 或 180 钻石', milestoneKm: 220, diamondCost: 180, tagline: '胜算透视 · 跨世情报先手', voice: '【黑匣子滴鸣】', desc: '前世死前焊进脑子的记忆芯片，精准透视敌我胜算，每世结算额外多赚空投钥匙与继承金。' },
  { id: 'workbench',      name: '废土魔改台',     rarity: 'gold',   unlockType: 'milestone', milestoneText: '累计行驶 420 km 或 260 钻石', milestoneKm: 420, diamondCost: 260, tagline: '改装省料 · 行进自动焊甲', voice: '【魔改台火花】', desc: '改装与挂车耗材大降，行进间自动焊补车甲，满级羁绊加成额外 +35%。' },
  { id: 'radio',          name: '明日短波电台',   rarity: 'gold',   unlockType: 'milestone', milestoneText: '单局存活至第 26 天 或 300 钻石', milestoneDay: 26, diamondCost: 300, tagline: '截获明天空投 · 挑拨匪帮', voice: '【明日短波】', desc: '能收到 24 小时后无线电波，专截军用空投，顺便发假密电削弱强敌战力。' },
  { id: 'appraiser',      name: '鉴宝估价眼',     rarity: 'gold',   unlockType: 'milestone', milestoneText: '累计转世 5 世 或 340 钻石', milestoneRuns: 5, diamondCost: 340, tagline: '拍卖必赢 · 废墟透视黄金', voice: '【估价眼锁焦】', desc: '一眼看穿黑市二楼拍卖托儿，翻倍爆出末日黄金，下世提超跑速度翻倍。' },
  { id: 'contract',       name: '末日契约书',     rarity: 'gold',   unlockType: 'milestone', milestoneText: '击败 8 支镜像/强盗 或 380 钻石', milestonePvp: 8, diamondCost: 380, tagline: '收编仇敌打黑工 · 每日进贡', voice: '【黑铁契约】', desc: '击败强盗或清算恩怨仇人后强签契约收编为苦力，战后额外榨取废铁与黄金。' },
  { id: 'furnace_god',    name: '极寒锻造炉',     rarity: 'purple', unlockType: 'milestone', milestoneText: '累计击杀 15 怪 或 280 钻石', milestoneKills: 15, diamondCost: 280, tagline: '废铁双倍精炼 · 战后自修', voice: '【锻炉轰鸣】', desc: '随身微型高炉：每日自动精炼 +12 废铁并焊补 +14 车甲，车载工作台打造全线半价！' },
  { id: 'fuel_siphon',    name: '无限油箱虹吸',   rarity: 'gold',   unlockType: 'milestone', milestoneText: '最远推进 650 km 或 420 钻石', milestoneKm: 650, diamondCost: 420, tagline: '油耗 -35% · 战后吸干敌油', voice: '【虹吸启动】', desc: '特种油路循环：行驶油耗直降 35%，每场战术车战胜利自动从敌骸虹吸 +16L 抗冻柴油！' },
  { id: 'vip_blackcard',  name: '冰原商盟黑卡',   rarity: 'gold',   unlockType: 'milestone', milestoneText: '首次通关赤道方舟 或 520 钻石', milestoneWin: 1, diamondCost: 520, tagline: '全商店折上折 · 暴利套现', voice: '【黑卡鉴权】', desc: '前七天超市、4S 店与末日五大废土商店全线额外享 8 折，开局额外多发 ¥35,000 备用金！' },
  { id: 'mech_overmind',  name: '机械飞升智脑',   rarity: 'gold',   unlockType: 'milestone', milestoneText: '通关灾变 2 级 或 640 钻石', milestoneAsc: 2, diamondCost: 640, tagline: '自动炮台补刀 · 专克机甲', voice: '【智脑接管】', desc: '战中每回合自动触发高频副炮补刀，全车战力 +42，对【失控军工机械】增伤 +35%！' },
  { id: 'swarm',          name: '机械蜂群主脑',   rarity: 'red',    unlockType: 'gacha',     milestoneText: '绝密黑盒抽取 或 980 钻石', diamondCost: 980, tagline: '无人蜂群先手洗地 · 零伤搜刮', voice: '【蜂群升空】', desc: '藏在车顶弹舱的军用微型无人机群，开战先手洗地、搜刮大幅免伤。' },
  { id: 'gene',           name: '基因吞噬核心',   rarity: 'red',    unlockType: 'gacha',     milestoneText: '绝密黑盒抽取 或 1080 钻石', diamondCost: 1080, tagline: '越战越强 · 极寒肉身抗冻', voice: '【基因跃迁】', desc: '每赢一场战斗永久提升本世战力，大幅增强极寒抗冻能力。' },
  { id: 'rebate',         name: '百倍物资返还',   rarity: 'red',    unlockType: 'gacha',     milestoneText: '绝密黑盒抽取 或 1180 钻石', diamondCost: 1180, tagline: '消耗暴击返还 · 越用越多', voice: '【百倍返还】', desc: '消耗油粮或赠予专家物资时概率触发高倍返还，开到终点油箱比出门还满。' },
  { id: 'chrono',         name: '时间锚点表',     rarity: 'red',    unlockType: 'gacha',     milestoneText: '绝密黑盒抽取 或 1280 钻石', diamondCost: 1280, tagline: '濒死瞬时回溯 · 命运重掷', voice: '【指针倒转】', desc: '每世自带濒死时间回溯（1 次，满级 2 次；灾变越高拉回的车甲越少），满级结算奖励 ×1.5。' },
  { id: 'frost_sovereign',name: '永冬冰霜主宰',   rarity: 'red',    unlockType: 'gacha',     milestoneText: '绝密黑盒抽取 或 1480 钻石', diamondCost: 1480, tagline: '免疫一切冻伤 · 越冷越狂暴', voice: '【永冬降临】', desc: '神话级极寒权柄：完全免疫零下百度失温冻伤，且外界每降低 10℃ 全车战力额外暴涨 +18！' },
  { id: 'karma_eye',      name: '因果律轮回之眼', rarity: 'red',    unlockType: 'gacha',     milestoneText: '绝密黑盒抽取 或 1680 钻石', diamondCost: 1680, tagline: '过载充能翻倍 · 结算钻石暗账×1.8', voice: '【因果重构】', desc: '至高神话金手指：车战每回合额外 +20% 过载充能、全怪系增伤 +25%，转世结算暗账与钻石 ×1.8！' },
];

export const PREP_MARKETS = [
  {
    id: 'supermarket', name: '仓储大超市', short: '去超市', badge: '往返排队 10-22h · 囤粮', banner: SCENE_ASSETS.supermarket,
    desc: '全城抢购排长龙！开车往返加搬货每次需耗时 10~22 小时，请精打细算规划 7 天行程！',
    items: [
      { id: 'sm_noodle', name: '自热火锅与方便面整箱', cost: 2600, hours: 10, desc: '零下五十度车里吃一口热毛肚，士气瞬间拉满', food: 4, morale: 4 },
      { id: 'sm_meat',   name: '冷库真空酱牛肉与午餐肉托盘', cost: 6500, hours: 14, desc: '高蛋白耐冻，够撑一整周高强度赶路', food: 9 },
      { id: 'sm_warm',   name: '极地鹅绒睡袋与暖宝宝大礼包', cost: 5400, hours: 12, desc: '抗寒应急物资，车内士气与备料双补', food: 4, morale: 12, scrap: 5 },
      { id: 'sm_bulk',   name: '包场扫货 · 搬空仓储超市两排货架', cost: 17500, hours: 22, desc: '直接拉满整车口粮与热饮补给', food: 22, morale: 10 },
    ],
  },
  {
    id: 'pharmacy', name: '市立医院与大药房', short: '去医院', badge: '往返排队 10-18h · 抢药', banner: SCENE_ASSETS.hospital,
    desc: '医院药房人满为患，往返挂号采购耗时 10~18 小时！备足抗生素与战地手术箱，末日能换半桶油。',
    items: [
      { id: 'ph_kit', name: '家用冻伤与消炎急救药盒', cost: 3400, hours: 10, desc: '抗生素、退烧药、冻伤膏与净水片', med: 3 },
      { id: 'ph_pro', name: '院前全套战地手术急救箱', cost: 11500, hours: 18, desc: '重伤冻伤通通能救，流浪商队硬通货', med: 8, morale: 6 },
    ],
  },
  {
    id: 'gas_hardware', name: '加油站与五金城', short: '油站五金', badge: '往返装运 10-20h · 油钢', banner: SCENE_ASSETS.gasStation,
    desc: '油站大排长龙、城郊五金城路途遥远，每次拉货需耗时 10~20 小时！趁早灌满负 35 号柴油与特种钢。',
    items: [
      { id: 'gh_fuel_s',  name: '防冻 -35# 柴油桶（两桶）', cost: 3800, hours: 10, desc: '零下五十度不挂蜡的救命好油', fuel: 18 },
      { id: 'gh_fuel_l',  name: '城郊油站整罐防冻柴油', cost: 15500, hours: 18, desc: '副油箱全灌满，足够冲出第一战区', fuel: 56 },
      { id: 'gh_scrap_s', name: '五金城工字钢、防爆膜与焊条', cost: 4800, hours: 12, desc: '进入末日后焊装重机枪塔与车厢的必备钢料', scrap: 16 },
      { id: 'gh_scrap_l', name: '包车拉走整批工业特种钢材', cost: 15000, hours: 20, desc: '一步囤够末日爆改与造车厢的硬钢材', scrap: 42 },
    ],
  },
  {
    id: 'garage_mod', name: '专业汽修改装厂', short: '汽修改装', badge: '工位排队 12-20h · 实装', banner: SCENE_ASSETS.garageMod,
    desc: '和平年代唯一合法施工车间！加装柴暖、雪地胎、防撞钢梁与光伏板，每项需耗时 12~20 小时施工！',
    isGarageMod: true, items: [],
  },
  {
    id: 'dealership', name: '都市 4S 店与车市', short: '4S提车', badge: '提车办牌 18h · 8折置换', banner: SCENE_ASSETS.dealership,
    desc: '从捷安特自行车、雅迪电驴、三轮车到兰博超跑与矿山巨兽！换购新车实付扣款并消耗 18h 验车办牌！',
    isDealership: true, items: [],
  },
  {
    id: 'bank', name: '金融街与货运站', short: '金融货运', badge: '奔波 10-24h · 套现急单', banner: SCENE_ASSETS.freight,
    desc: '跑急单包车货运（16h）、刷爆信用卡变现（10~24h）、抢今日捡漏（8h），或将余钱存入【跨世离岸信托】！',
    isBank: true, items: [],
  },
];

export const HEIRLOOM_UPGRADES = [
  { id: 'hl_trust',      name: '跨世离岸理财', maxLv: 6, baseCost: 2, desc: '每级使以后每世开局自动多发 ¥45,000 启动现金（满级白送 ¥270,000）' },
  { id: 'hl_discount',   name: '前世商业人脉', maxLv: 5, baseCost: 2, desc: '每级使各大超市与 4S 店永久打折 7%（买兰博超跑与矿山巨兽巨省钱）' },
  { id: 'hl_gold_sense', name: '废土黄金嗅觉', maxLv: 5, baseCost: 2, desc: '每级使公路推进更易爆黄金，且每块黄金折算下世继承金 +15%' },
  { id: 'hl_hitch_mem',  name: '重型牵引记忆', maxLv: 2, baseCost: 4, desc: '每级使全车型初始拖挂车厢挂钩上限永久 +1 节' },
  { id: 'hl_armor_mem',  name: '装甲工艺传承', maxLv: 5, baseCost: 2, desc: '每级使以后每世主车初始装甲上限永久 +20、初始战力 +6' },
  { id: 'hl_key_vault',  name: '军用密匙渠道', maxLv: 3, baseCost: 4, desc: '每级使以后每世结束结算额外多送 1 把军用空投钥匙' },
];

export const TRAILER_CATALOG = [
  { id: 'tr_greenhouse', name: '水培温室挂车', short: '温室车', category: 'life', rarity: 'blue', buildScrap: 26, color: '#22c55e', imageUrl: './assets/images/tr_greenhouse.jpg', stats: { foodPerDay: 2, warmth: 8, attack: 5, armor: 22 }, desc: '恒温紫光无土栽培蔬菜与土豆，每天稳定产出 +2 份新鲜口粮。' },
  { id: 'tr_medical',    name: '净水医疗挂车', short: '医疗舱', category: 'life', rarity: 'purple', buildScrap: 32, color: '#38bdf8', imageUrl: './assets/images/car_rv.jpg', stats: { healPerDay: 10, warmth: 12, attack: 6, armor: 28 }, counterFactions: ['eldritch'], desc: '全自动融雪净水加手术台，每日恢复全员状态，并克制【寒渊血雾怪谈】。' },
  { id: 'tr_foundry',    name: '废铁熔炉挂车', short: '熔炉车', category: 'industry', rarity: 'blue', buildScrap: 28, color: '#f97316', imageUrl: './assets/images/tr_foundry.jpg', stats: { scrapPerDay: 10, warmth: 20, attack: 12, armor: 38 }, desc: '行进间熔炼沿途废钢，每天白产 +10 废铁顺便给整列车供暖。' },
  { id: 'tr_mg_car',     name: '重机枪炮塔车', short: '炮塔车', category: 'fire', rarity: 'purple', buildScrap: 34, color: '#ef4444', imageUrl: './assets/images/car_truck.jpg', stats: { attack: 52, armor: 44, warmth: 4 }, counterFactions: ['human'], desc: '双侧防弹射击孔加顶置重炮塔，对【掠夺者武装】强力克制。' },
  { id: 'tr_reactor',    name: '微型核电挂车', short: '核电舱', category: 'power', rarity: 'gold', buildScrap: 45, color: '#a855f7', imageUrl: './assets/images/tr_reactor.jpg', stats: { fuelSave: 5, warmth: 28, attack: 16, armor: 50 }, desc: '退役潜艇拆下的小型热核堆，大幅省油并给相邻车厢超频供电。' },
  { id: 'tr_railgun',    name: '电磁轨道炮车', short: '轨道炮', category: 'fire', rarity: 'red', buildScrap: 55, color: '#06b6d4', imageUrl: './assets/images/tr_railgun.jpg', stats: { attack: 98, armor: 52, warmth: 0 }, counterFactions: ['mech'], desc: '末日陆地巡洋舰终极主炮，一发电磁穿甲弹轰穿【失控军工机械】与重装关卡！' },
  { id: 'tr_tavern',     name: '废土移动酒馆', short: '酒馆车', category: 'morale', rarity: 'purple', buildScrap: 30, color: '#f59e0b', imageUrl: './assets/images/car_bus.jpg', stats: { moralePerDay: 9, warmth: 18, attack: 14, armor: 26 }, counterFactions: ['eldritch'], desc: '黑胶唱片、炭烤羊肉串与烈酒，让车队士气高涨并抵御寒渊精神污染。' },
  { id: 'tr_barracks',   name: '雇佣兵武装舱', short: '兵营车', category: 'morale', rarity: 'gold', buildScrap: 42, color: '#eab308', imageUrl: './assets/images/ev_raider_convoy.jpg', stats: { attack: 66, armor: 60, warmth: 10 }, counterFactions: ['human', 'mutant'], desc: '驻扎重装车队护卫，夜袭防守与强攻路障战力飙升。' },
];

export const TRAILER_SYNERGIES = [
  { id: 'syn_overclock',   pair: ['tr_reactor', 'tr_railgun'],   name: '高压超频', color: '#38bdf8', attackBonus: 65, desc: '核电舱直供轨道炮：战力 +65，开战首轮瘫痪敌方主炮！' },
  { id: 'syn_biosphere',   pair: ['tr_greenhouse', 'tr_medical'],name: '生机循环', color: '#22c55e', foodBonus: 2, warmthBonus: 16, desc: '温室×医疗闭环：每日额外产粮 +2、车队保暖 +16，免疫极寒冻伤！' },
  { id: 'syn_ammo',        pair: ['tr_foundry', 'tr_mg_car'],    name: '无限弹链', color: '#f97316', attackBonus: 44, scrapBonus: 6, desc: '熔炉现浇穿甲弹直通炮塔：战力 +44，每日额外产废铁 +6！' },
  { id: 'syn_brotherhood', pair: ['tr_tavern', 'tr_barracks'],   name: '死忠铁卫', color: '#f59e0b', attackBonus: 50, moraleLock: true, desc: '酒馆×兵营铁血士气：战力 +50，车队士气锁底 78 永不叛变！' },
];

// 天灾按四季排（第几天触发）。outsideTemp 是城区那天大概的气温，用来显示；真实气温由 seasons.js 的季节曲线算。
// check：没准备好就吃亏 —— heater 柴暖、tires 雪地胎、armor 复合装甲、cool 冷却能力、emp 法拉第护罩
export const DISASTER_TIMELINE = [
  { day: 8,  season: 'winter', name: '骤雪断电',       outsideTemp: -42,  desc: '全城电网彻底崩溃，暴风雪封死高架，货币沦为废纸。' },
  { day: 14, season: 'winter', name: '冻雨冰封',       outsideTemp: -66,  desc: '冻雨砸在车顶结出厚冰，低趴未改悬架与无柴暖的车辆危机重重。' },
  { day: 19, season: 'winter', name: '零下百度灭世寒潮', outsideTemp: -90, check: 'heater', desc: '寒潮跌破零下九十度，普通柴油挂蜡结块，没有柴暖的车成片熄火。' },
  { day: 26, season: 'spring', name: '冰河崩解春汛',   outsideTemp: -75,  check: 'tires', desc: '冻了一冬的河面同时炸裂，洪水漫过公路，没换雪地胎的车陷进泥里。' },
  { day: 30, season: 'spring', name: '强酸融雪',       outsideTemp: -5,   check: 'armor', desc: '化工区的积雪化成酸水顺路流淌，狂啃没有防爆装甲的车身。' },
  { day: 36, season: 'summer', name: '焦土热浪',       outsideTemp: 68,   desc: '太阳磁暴后的反常高温到来，路面沥青开始冒泡，车内空调全线告急。' },
  { day: 39, season: 'summer', name: '赤日灼城',       outsideTemp: 98,   check: 'cool', desc: '城区外温逼近一百度，越往南越热。隔热冷却不够的车被活活烤坏。' },
  { day: 44, season: 'summer', name: '太阳磁暴停摆',   outsideTemp: 75,   check: 'emp', desc: '强地磁暴摧毁未防护电子元件，法拉第护罩与柴油机械封神。' },
  { day: 49, season: 'autumn', name: '灰烬风暴',       outsideTemp: 23,   desc: '热浪烧尽的森林化成灰，铺天盖地压下来，能见度不到十米。' },
  { day: 53, season: 'autumn', name: '血雾异变潮',     outsideTemp: -34,  desc: '冻土升起暗红雾气，变异兽群与冻尸开始成群围猎车灯。' },
  { day: 58, season: 'winter', name: '极夜永冻',       outsideTemp: -67,  desc: '第二个寒冬比第一个更冷，太阳消失在地平线下，唯有赤道方舟仍亮着灯塔。' },
];

export const MILEAGE_PASS = [
  { km: 100,  label: '突破 100 km',  rewardText: '空投钥匙 ×2 + 暗账 ¥20,000', supplyKeys: 2, vaultCash: 20000 },
  { km: 250,  label: '突破 250 km',  rewardText: '空投钥匙 ×2 + 轮回点 ×2',     supplyKeys: 2, pts: 2 },
  { km: 450,  label: '突破 450 km',  rewardText: '绝密黑盒 ×1 + 暗账 ¥45,000', blackboxKeys: 1, vaultCash: 45000 },
  { km: 700,  label: '突破 700 km',  rewardText: '空投钥匙 ×3 + 轮回点 ×3',     supplyKeys: 3, pts: 3 },
  { km: 1000, label: '抵达赤道方舟', rewardText: '绝密黑盒 ×2 + 暗账 ¥120,000', blackboxKeys: 2, vaultCash: 120000 },
];

export const LEADERBOARD_NPCS = [
  { id: 'lb_0', name: '矿山大亨·移动主城', car: '卡特彼勒·陆地无畏战列舰', trailers: 5, km: 1000, power: 460, days: 34, lootGold: 8, lootScrap: 60 },
  { id: 'lb_1', name: '北境孤狼·极地战车', car: '乌尼莫克·四履带主战坦克', trailers: 4, km: 1000, power: 350, days: 38, lootGold: 6, lootScrap: 45 },
  { id: 'lb_2', name: '港岛阿杰·磁暴赛博', car: '特斯拉·磁暴雷霆赛博堡垒', trailers: 3, km: 920,  power: 285, days: 40, lootGold: 5, lootScrap: 38 },
  { id: 'lb_3', name: '秋名山老王·超跑团', car: '兰博·疯狂麦克斯掠食者',   trailers: 2, km: 780,  power: 225, days: 35, lootGold: 4, lootScrap: 32 },
  { id: 'lb_4', name: '阿强的重装大巴',     car: '宇通·双层装甲巡洋舰',     trailers: 3, km: 610,  power: 170, days: 44, lootGold: 3, lootScrap: 28 },
  { id: 'lb_5', name: '林姐的极寒医疗队',   car: '奔驰·战地移动方舱医院',   trailers: 2, km: 410,  power: 118, days: 39, lootGold: 2, lootScrap: 22 },
  { id: 'lb_6', name: '川渝老张·破冰五菱', car: '五菱·破冰突击五菱',       trailers: 1, km: 220,  power: 68,  days: 28, lootGold: 2, lootScrap: 16 },
];

export const ACHIEVEMENTS = [
  { id: 'ach_first_day8',   name: '永夜启程',       desc: '首次挺过灾变前七天驶入第 8 天暴雪公路', rewardPts: 1 },
  { id: 'ach_evolve',       name: '钢铁觉醒',       desc: '首次完成任意车辆的【T2 末日分支重装进化】', rewardKeys: 2 },
  { id: 'ach_t3_core',      name: '终极车魂',       desc: '首次完成任意车辆的【T3 终极魔改核心突破】', rewardBB: 1 },
  { id: 'ach_worker_hero',  name: '两万六奇迹',     desc: '用普通打工人出身存活至第 20 天极寒', rewardKeys: 1 },
  { id: 'ach_supercar',     name: '4S店全款提兰博', desc: '在和平年代 4S 店成功提车「兰博·飓风 V10 民用超跑」', rewardKeys: 2 },
  { id: 'ach_supercar_evo', name: '废土狂飙超跑',   desc: '将原厂兰博超跑成功爆改为末日宽体越野超跑', rewardBB: 1 },
  { id: 'ach_crawler',      name: '极地科考重卡',   desc: '成功提车「乌尼莫克·极地科考重卡」', rewardBB: 1 },
  { id: 'ach_mining_rig',   name: '移动钢铁主城',   desc: '成功提车终极巨兽「卡特彼勒·矿山巨无霸重卡」', rewardBB: 2 },
  { id: 'ach_hunt_5',       name: '荒野清道夫',     desc: '累计击杀 5 只及以上四大谱系怪物/悬赏目标', rewardKeys: 2 },
  { id: 'ach_shop_5',       name: '废土大金主',     desc: '在末日五大废土特种商店累计交易 5 次以上', rewardKeys: 1 },
  { id: 'ach_bestiary_8',   name: '极寒怪物猎人',   desc: '怪物图鉴收录 8 种及以上不同怪物', rewardBB: 1 },
  { id: 'ach_train_2',      name: '陆地列车雏形',   desc: '单局同时挂载 2 节及以上拖挂车厢', rewardKeys: 1 },
  { id: 'ach_train_4',      name: '钢铁长龙',       desc: '单局同时挂载 4 节及以上拖挂车厢', rewardBB: 1 },
  { id: 'ach_synergy',      name: '回路共振',       desc: '首次通过调位激活任意 1 组相邻车厢羁绊', rewardKeys: 1 },
  { id: 'ach_overclock',    name: '电磁天罚',       desc: '激活「核电舱 × 轨道炮」高压超频羁绊', rewardBB: 1 },
  { id: 'ach_slap_ex',      name: '一脚油门溅黑雪', desc: '在第 8 天断电夜冷酷打脸前世白眼狼', rewardPts: 1 },
  { id: 'ach_bunker',       name: '跨世密码截胡',   desc: '凭黑匣子密码 0714 零风险直开旧时代防空洞', rewardKeys: 2 },
  { id: 'ach_pvp_3',        name: '公路霸主',       desc: '累计击败 3 支玩家镜像或榜单强敌车队', rewardKeys: 2 },
  { id: 'ach_auction_trap', name: '二楼坑杀王',     desc: '在废土黑市拍卖会成功设局坑杀抬价土豪', rewardKeys: 1 },
  { id: 'ach_crew_3',       name: '黄金车组',       desc: '单局招募 3 位及以上传奇专家上车', rewardKeys: 2 },
  { id: 'ach_vault_200k',   name: '跨世财阀',       desc: '跨世暗账累计存款突破 ¥200,000', rewardPts: 2 },
  { id: 'ach_gold_10',      name: '满载黄金',       desc: '单局携带 10 块及以上末日黄金', rewardKeys: 1 },
  { id: 'ach_zone3',        name: '穿越酸雨幕',     desc: '驶入第三战区「酸雨重工废墟」(380km)', rewardKeys: 1 },
  { id: 'ach_zone4',        name: '血雾幸存者',     desc: '驶入第四战区「暗红血雾禁区」(600km)', rewardKeys: 2 },
  { id: 'ach_victory',      name: '赤道方舟新纪元', desc: '成功冲破 1000km 抵达南方一号赤道方舟', rewardBB: 2 },
  { id: 'ach_truth',        name: '气象阴谋揭密者', desc: '带回气象实验密钥冲进赤道方舟解锁 S+ 真结局', rewardBB: 2 },
  { id: 'ach_speedrun',     name: '极寒闪电战',     desc: '40 天内速通抵达赤道方舟', rewardPts: 3 },
  // v4.0 100h+ 深度长线与故事链成就
  { id: 'ach_arc_meteor',   name: '高空冷核终结者', desc: '完成【气象武器阴谋】全 4 幕主线并夺取轨道支援', rewardBB: 1, rewardBP: 6 },
  { id: 'ach_arc_zhou',     name: '父爱如铁',       desc: '完成【老周寻亲】全 3 幕救出小禾并解锁隐藏车库', rewardKeys: 2, rewardBP: 4 },
  { id: 'ach_arc_grudge',   name: '血债血偿',       desc: '完成【林薇薇与周豪】跨阶段复仇终局清算', rewardKeys: 2, rewardBP: 4 },
  { id: 'ach_arc_bio',      name: '极寒共生进化',   desc: '完成【极寒变异起源】全 3 幕并收服/净化冰原巨兽', rewardBB: 1, rewardBP: 5 },
  { id: 'ach_rep_60',       name: '废土传奇大人物', desc: '任意废土势力声望达到 60（崇拜级）', rewardKeys: 2, rewardBP: 5 },
  { id: 'ach_asc_3',        name: '冰河行者 · 灾变3', desc: '在【灾变 3 级】或更高难度通关抵达赤道方舟', rewardBB: 2, rewardBP: 10 },
  { id: 'ach_asc_6',        name: '永冻铁卫 · 灾变6', desc: '在【灾变 6 级】或更高难度通关抵达赤道方舟', rewardBB: 3, rewardBP: 16 },
  { id: 'ach_asc_10',       name: '灭世主宰 · 灾变10', desc: '征服最高难度【灾变 10 级 · 永冻灭世】！', rewardBB: 5, rewardBP: 30 },
  { id: 'ach_endless_1500', name: '深渊破冰 · 1500km', desc: '冲破赤道方舟进入【无尽极夜远征】突破 1500km', rewardBB: 2, rewardBP: 12 },
];

export const ENDINGS_CATALOG = [
  { id: 'end_ark_truth',    title: '真结局 · 拆穿气象阴谋的新世之主', tier: 'S+', victory: true },
  { id: 'end_ark_military', title: '铁血元帅 · 旧世军工总司令',       tier: 'S+', victory: true },
  { id: 'end_ark_merchant', title: '冰原巨贾 · 北方铁道商盟大亨',     tier: 'S',  victory: true },
  { id: 'end_ark_train',    title: '钢铁长龙 · 赤道方舟执政官',       tier: 'S',  victory: true },
  { id: 'end_ark_supercar', title: '极速神话 · 暴雪超跑传奇',         tier: 'S',  victory: true },
  { id: 'end_ark_saint',    title: '寒夜灯塔 · 幸存者庇护圣人',       tier: 'S',  victory: true },
  { id: 'end_ark_tyrant',   title: '铁血军阀 · 公路收税霸主',         tier: 'S',  victory: true },
  { id: 'end_ark_solo',     title: '孤胆破冰 · 独行游侠',             tier: 'A',  victory: true },
  { id: 'end_story_true',   title: '终止回溯 · 冷核（真结局）',       tier: 'S++', victory: true },
  { id: 'end_story_open',   title: '开门 · 冷核',                     tier: 'S+', victory: true },
  { id: 'end_story_spring', title: '春天会来 · 冷核',                 tier: 'S+', victory: true },
  { id: 'end_story_seize',  title: '新的议会 · 冷核',                 tier: 'S',  victory: true },
  { id: 'end_story_last',   title: '最后一世 · 冷核',                 tier: 'S',  victory: true },
  { id: 'end_story_inside', title: '门里的人 · 冷核',                 tier: 'A',  victory: true },
  { id: 'end_story_queue',  title: '排队的人 · 冷核',                 tier: 'A',  victory: true },
  { id: 'end_dead_city',    title: '折戟死城 · 冻僵的高架桥',         tier: 'C',  victory: false },
  { id: 'end_dead_bridge',  title: '血染冰桥 · 倒在掠夺者炮口',       tier: 'B',  victory: false },
  { id: 'end_dead_acid',    title: '蚀骨酸雪 · 熔穿的底盘',           tier: 'B',  victory: false },
  { id: 'end_dead_blood',   title: '迷失血雾 · 冻土幽灵车',           tier: 'A',  victory: false },
  { id: 'end_dead_gate',    title: '咫尺天涯 · 倒在方舟灯火前',       tier: 'A',  victory: false },
  { id: 'end_dead_mutiny',  title: '众叛亲离 · 雪夜夺车惨案',         tier: 'C',  victory: false },
];

export const GACHA_POOLS = {
  supply: {
    id: 'supply', name: '军用空投箱', subtitle: '拖挂车厢蓝图 · 升星碎片 · 40抽必金',
    keyType: 'supplyKey', softPityPurple: 10, hardPityGold: 40,
    rates: [
      { rarity: 'red',    label: '神话红品（轨道炮蓝图）', prob: 0.012, pctText: '1.2%' },
      { rarity: 'gold',   label: '传说金品（核电/兵营车）', prob: 0.068, pctText: '6.8%' },
      { rarity: 'purple', label: '史诗紫品（医疗/炮塔/酒馆）', prob: 0.24,  pctText: '24.0%' },
      { rarity: 'blue',   label: '精良蓝品（温室/熔炉车）', prob: 0.68,  pctText: '68.0%' },
    ],
  },
  blackbox: {
    id: 'blackbox', name: '绝密黑盒', subtitle: '神话红品金手指 · 30抽必出金/红',
    keyType: 'blackboxKey', softPityPurple: 10, hardPityGold: 30,
    rates: [
      { rarity: 'red',    label: '神话红品（蜂群/基因/返还/时间表）', prob: 0.08, pctText: '8.0%' },
      { rarity: 'gold',   label: '传说金品（高级车厢蓝图）', prob: 0.18, pctText: '18.0%' },
      { rarity: 'purple', label: '史诗紫品（核心车厢碎片）', prob: 0.74, pctText: '74.0%' },
    ],
  },
};

export const RARITY_META = {
  blue:   { label: '精良', color: '#38bdf8', bg: 'rgba(56,189,248,0.14)' },
  purple: { label: '史诗', color: '#c084fc', bg: 'rgba(192,132,252,0.16)' },
  gold:   { label: '传说', color: '#f59e0b', bg: 'rgba(245,158,11,0.18)' },
  red:    { label: '神话', color: '#f43f5e', bg: 'rgba(244,63,94,0.20)' },
};

// ==========================================
// v4.0 100小时+长线核心：极寒灾变难度阶梯 (Ascension 0 → 10)
// ==========================================
export const ASCENSION_TIERS = [
  { level: 0,  name: '灾变 0 级 · 初雪降临',     enemyMult: 1.00, dmgMult: 1.00, fuelMult: 1.00, tempDelta: 0,   prepHoursPenalty: 0,  priceMult: 1.00, rewardMult: 1.00, bpBonus: 4,  desc: '标准极寒灾变难度，适合熟悉 12 车分支、废土商路与 6 大连贯故事链。' },
  { level: 1,  name: '灾变 1 级 · 寒流加剧',     enemyMult: 1.18, dmgMult: 1.10, fuelMult: 1.05, tempDelta: -5,  prepHoursPenalty: 0,  priceMult: 1.06, rewardMult: 1.25, bpBonus: 6,  desc: '敌方战力 +18%，外界 -5℃，结算奖励 ×1.25。' },
  { level: 2,  name: '灾变 2 级 · 冰原围猎',     enemyMult: 1.38, dmgMult: 1.20, fuelMult: 1.10, tempDelta: -9,  prepHoursPenalty: 8,  priceMult: 1.10, rewardMult: 1.50, bpBonus: 8,  desc: '筹备 -8h，敌方战力 +38%，战损 +20%，结算奖励 ×1.50。' },
  { level: 3,  name: '灾变 3 级 · 物资枯竭',     enemyMult: 1.62, dmgMult: 1.32, fuelMult: 1.15, tempDelta: -13, prepHoursPenalty: 12, priceMult: 1.15, rewardMult: 1.80, bpBonus: 11, desc: '敌战力 ×1.62，油耗 +15%，商路需依托势力折扣与弱点克制！' },
  { level: 4,  name: '灾变 4 级 · 暴雪封城',     enemyMult: 1.90, dmgMult: 1.45, fuelMult: 1.20, tempDelta: -17, prepHoursPenalty: 16, priceMult: 1.20, rewardMult: 2.15, bpBonus: 15, desc: '敌战力 ×1.90，外界 -17℃，强烈需要 T2 分支进化与车厢羁绊。' },
  { level: 5,  name: '灾变 5 级 · 酸雪蚀骨',     enemyMult: 2.10, dmgMult: 1.60, fuelMult: 1.25, tempDelta: -21, prepHoursPenalty: 20, priceMult: 1.25, rewardMult: 2.55, bpBonus: 20, desc: '中阶大门槛！敌战力 ×2.22，油耗 +25%，奖励 ×2.55！' },
  { level: 6,  name: '灾变 6 级 · 血雾压境',     enemyMult: 2.35, dmgMult: 1.75, fuelMult: 1.30, tempDelta: -25, prepHoursPenalty: 24, priceMult: 1.30, rewardMult: 3.00, bpBonus: 26, desc: '敌战力 ×2.35，筹备少整一天 (-24h)，必须冲刺 T3 终极核心！' },
  { level: 7,  name: '灾变 7 级 · 磁暴长夜',     enemyMult: 2.60, dmgMult: 1.92, fuelMult: 1.35, tempDelta: -29, prepHoursPenalty: 28, priceMult: 1.35, rewardMult: 3.50, bpBonus: 32, desc: '敌战力 ×2.60，外界 -29℃，跨世科技树与战术炸弹成为通关命脉。' },
  { level: 8,  name: '灾变 8 级 · 冻土炼狱',     enemyMult: 2.85, dmgMult: 2.28, fuelMult: 1.42, tempDelta: -34, prepHoursPenalty: 32, priceMult: 1.40, rewardMult: 4.10, bpBonus: 40, desc: '敌战力 ×2.85，油耗 +42%，唯有豪车/巨兽 + 满编羁绊方可突破！' },
  { level: 9,  name: '灾变 9 级 · 冰河绝境',     enemyMult: 3.10, dmgMult: 2.38, fuelMult: 1.50, tempDelta: -39, prepHoursPenalty: 36, priceMult: 1.46, rewardMult: 4.80, bpBonus: 50, desc: '敌战力 ×3.10，外界 -39℃，对 12 项科技与全套构筑的终极试炼！' },
  { level: 10, name: '灾变 10 级 · 永冻灭世',    enemyMult: 3.35, dmgMult: 2.45, fuelMult: 1.58, tempDelta: -45, prepHoursPenalty: 40, priceMult: 1.52, rewardMult: 5.80, bpBonus: 70, desc: '最高荣誉炼狱！敌战力 ×3.35、战损 ×2.45、外界 -45℃、奖励 ×5.80！' },
];

// ==========================================
// v4.0 4 大末日势力声望系统（贯穿事件、商店折扣、免战检定与隐藏结局！）
// ==========================================
export const WASTELAND_FACTIONS = [
  {
    id: 'caravan', name: '北方铁道商盟', short: '铁道商盟', color: '#f59e0b', icon: 'cart',
    perk30: '声望≥30：五大废土特种商店全商品永久 8 折！',
    perk60: '声望≥60：解锁【冰原巨贾】S级结局，商路交易额外回赠柴油！',
  },
  {
    id: 'military', name: '旧世军工残部', short: '军工残部', color: '#38bdf8', icon: 'human',
    perk30: '声望≥30：军火黑市与地堡工坊折扣，军用空投/卫星遇袭战力压制 +15%！',
    perk60: '声望≥60：解锁【铁血元帅】S+级结局，全车基础战力永久 +40！',
  },
  {
    id: 'survivor', name: '冰原自由幸存者', short: '自由幸存者', color: '#22c55e', icon: 'crew',
    perk30: '声望≥30：沿途难民暗中报信，每日推进额外 +4km、士气 +4！',
    perk60: '声望≥60：遭遇劫匪时有概率触发义军驰援，大幅降低战损！',
  },
  {
    id: 'syndicate', name: '血雾黑市财团', short: '黑市财团', color: '#c084fc', icon: 'vault',
    perk30: '声望≥30：黑市拍卖永远免押金识破托儿，黑匣典当汇率暴涨 +35%！',
    perk60: '声望≥60：每块末日黄金结算折算现金额外 +30%！',
  },
];

// ==========================================
// v4.0 跨世蓝图科技树（3大分支 × 4节点 = 12项永久深度研发，Lv.1→Lv.5）
// ==========================================
export const TECH_TREE = [
  // 重工底盘系
  { id: 'tc_hull_alloy',   branch: 'chassis', name: '超低温钛钢冶金', maxLv: 5, baseCost: 3, desc: '每级全车护甲上限 +35、初始战力 +12（永久跨世生效）' },
  { id: 'tc_evo_craft',    branch: 'chassis', name: '模块化爆改工艺', maxLv: 5, baseCost: 4, desc: '每级使 T2 分支进化与 T3 终极核心废铁消耗永久 -10%' },
  { id: 'tc_auto_weld',    branch: 'chassis', name: '纳米自愈焊枪',   maxLv: 5, baseCost: 4, desc: '每级公路每日自动免费焊补车甲 +6、保暖 +4' },
  { id: 'tc_cryo_engine',  branch: 'chassis', name: '极夜抗冻引擎',   maxLv: 5, baseCost: 5, desc: '每级每日推进 +3km、油耗 -1L（最低3L）' },
  // 商贸外交系
  { id: 'tc_rep_start',    branch: 'trade',   name: '前世江湖名望',   maxLv: 5, baseCost: 3, desc: '每级开局四大末日势力初始声望全部 +8' },
  { id: 'tc_shop_vip',     branch: 'trade',   name: '废土商路通行证', maxLv: 5, baseCost: 4, desc: '每级废土五大特种商店全货币价格再降 6%（可与商盟折扣叠加！）' },
  { id: 'tc_loot_radar',   branch: 'trade',   name: '稀有晶芯扫描仪', maxLv: 5, baseCost: 4, desc: '每级狩猎怪物有 20% 概率额外多爆 +1 变异晶核或军工芯片' },
  { id: 'tc_trust_yield',  branch: 'trade',   name: '离岸复利信托',   maxLv: 5, baseCost: 5, desc: '每级使每世结算继承金与托管信托额外增值 +14%' },
  // 末日战术系
  { id: 'tc_bomb_pack',    branch: 'tactics', name: '随车战术弹药箱', maxLv: 5, baseCost: 3, desc: '每级开局随机自带 1 枚顶级战术炸弹/纳米速修贴片' },
  { id: 'tc_weak_mastery', branch: 'tactics', name: '弱点解剖数据库', maxLv: 5, baseCost: 4, desc: '每级对四大怪物谱系的弱点克制额外增伤 +8%' },
  { id: 'tc_hunt_license', branch: 'tactics', name: '高级赏金猎人证', maxLv: 3, baseCost: 6, desc: '每级使每日「荒野狩猎」次数上限永久 +1（最高 5 次/天！）' },
  { id: 'tc_boss_slayer',  branch: 'tactics', name: '巨兽猎杀火控核', maxLv: 5, baseCost: 5, desc: '每级对战区守关 Boss 与精英怪额外增伤 +10% 并减伤 6%' },
];

// ==========================================
// v4.0 6 条跨阶段连贯故事链（非孤立事件！前后世界态强因果记忆！）
// ==========================================
export const STORY_ARCS_META = [
  { id: 'arc_meteor',  name: '主线 · 气象武器阴谋',   stages: 4, desc: '前七天气象局密报 → 冰桥截获冷核押运车 → 血雾实验塔劫持卫星 → 方舟内鬼终局审判' },
  { id: 'arc_zhou',    name: '羁绊 · 老周与小禾寻亲', stages: 3, desc: '前七天垫药招老周 → 冰桥妇幼站血战救小禾 → 血雾地下军工车库钥匙回报' },
  { id: 'arc_grudge',  name: '复仇 · 林薇薇与周豪崩坏', stages: 3, desc: '前七天结仇记账 → 第8天断电夜抉择放逐/收编 → 酸雨废墟截杀伏击或戴罪献密' },
  { id: 'arc_bio',     name: '秘辛 · 极寒变异共生起源', stages: 3, desc: '冰封死城拾获活体冰晶 → 酸雨冷库基因科学家抉择 → 极夜冰原驯服/净化霜骨巨兽' },
  { id: 'arc_faction', name: '势力 · 商盟与军工争夺战', stages: 3, desc: '铁道商盟护镖委托 → 旧世军工卫星归属抉择 → 赤道前线联合军阵总决战' },
  { id: 'arc_loop',    name: '轮回 · 前世黑匣遗产密室', stages: 2, desc: '跨世记忆共振定位前世埋藏坐标 → 开启前世自己留下的极寒应急地下金库' },
  { id: 'arc_arkzero', name: '终章 · 零号方舟撤离协议', stages: 3, desc: '死城废弃撤离列车 → 酸雨区解码零号方舟地标 → 极夜解锁零号遗迹团本并获总攻援军' },
  { id: 'arc_smuggler',name: '暗网 · 鸦爷走私帝国契约', stages: 3, desc: '冰桥代运黑市密箱 → 酸雨区与鸦爷缔结暗网密约 → 血雾暗网金库分红与守关Boss削弱' },
];

// ==========================================
// v6.0 深度玩法扩展数据：座驾专属过载绝技 × 动态天气预报 × 车载手搓工作台 × 前7天限时捡漏
// ==========================================
export const VEHICLE_ULTIMATES = {
  ram_rush: {
    id: 'ram_rush',
    cars: ['bicycle', 'tricycle', 'wuling', 'suv', 'tank300'],
    name: '涡轮连环破冰撞',
    tag: '2.1倍破甲 + 眩晕1回合',
    desc: '引擎超频红线全速撞击：造成 2.1 倍无视护盾穿透伤害，并强制眩晕敌方 1 回合！',
  },
  fortress_pulse: {
    id: 'fortress_pulse',
    cars: ['rv', 'ambulance', 'bus'],
    name: '热核紧急修复波',
    tag: '回甲32% + 1.45倍反击',
    desc: '引爆车厢热核应急模块：瞬间焊修 32% 最大车甲、士气 +15，并齐射 1.45 倍压制火力！',
  },
  drift_barrage: {
    id: 'drift_barrage',
    cars: ['supercar', 'porsche'],
    name: '极寒漂移双连杀',
    tag: '2.4倍双暴击 + 本回合100%闪避',
    desc: '冰面极限漂移绕后双连点射：造成 2.4 倍必暴击伤害，且本回合闪避敌方全部反击！',
  },
  emp_storm: {
    id: 'emp_storm',
    cars: ['ebike', 'cybertruck', 'armored_van'],
    name: '法拉第电磁风暴',
    tag: '清盾 + 3回合感电易伤30% + 1.8倍伤',
    desc: '释放高压电磁脉冲环：瞬间清空敌方护盾、施加 3 回合【感电易伤 +30%】并造成 1.8 倍伤害！',
  },
  dreadnought_salvo: {
    id: 'dreadnought_salvo',
    cars: ['truck', 'crawler', 'mining_rig'],
    name: '双联重炮灭绝齐射',
    tag: '2.5倍重炮 + 3回合高温灼烧',
    desc: '全炮管齐射高爆铝热弹：造成 2.5 倍毁灭打击并施加 3 回合【灼烧】持续烧毁敌方耐久！',
  },
};

export const HIGHWAY_WEATHERS = [
  {
    id: 'clear_ice',
    seasons: ['winter', 'spring', 'autumn'],
    name: '晴朗冰原',
    color: '#38bdf8',
    tempDelta: 4,
    speedDelta: 6,
    fuelMult: 0.85,
    shopDisc: 0,
    lootMult: 1,
    desc: '能见度极佳！推进 +6km、油耗 -15%、外界回暖 +4℃，适合极速赶路冲刺。',
  },
  {
    id: 'blizzard_spike',
    seasons: ['winter'],
    name: '暴雪极寒峰',
    color: '#93c5fd',
    tempDelta: -10,
    speedDelta: -3,
    fuelMult: 1.12,
    shopDisc: 0,
    lootMult: 1,
    desc: '骤冷 -10℃、油耗 +12%！建议走【商队避风驿站】或提前装好柴暖防失温。',
  },
  {
    id: 'blood_moon',
    seasons: ['winter', 'spring', 'summer', 'autumn'],
    name: '血月异变潮',
    color: '#f43f5e',
    tempDelta: -4,
    speedDelta: 0,
    fuelMult: 1.0,
    shopDisc: 0,
    lootMult: 2,
    desc: '变异兽与怪谈狂暴活跃！今日狩猎与高危猎区【变异晶核/军工芯片/黄金】双倍掉落！',
  },
  {
    id: 'emp_fog',
    seasons: ['winter', 'summer', 'autumn'],
    name: '磁暴极光雾',
    color: '#c084fc',
    tempDelta: -2,
    speedDelta: 2,
    fuelMult: 0.95,
    shopDisc: 0,
    lootMult: 1.5,
    desc: '极光磁暴笼罩冰原，车战开局自动获得 +30% 过载充能，芯片/废铁爆率 1.5 倍！',
  },
  {
    id: 'caravan_fair',
    seasons: ['winter', 'spring', 'summer', 'autumn'],
    name: '冰原商队大集',
    color: '#f59e0b',
    tempDelta: 2,
    speedDelta: 0,
    fuelMult: 0.95,
    shopDisc: 0.2,
    lootMult: 1,
    desc: '北方大商队沿途扎营！今日【废土五大商店】全商品额外再打 8 折（可与声望叠加）！',
  },
  // —— 四季专属天气 ——
  {
    id: 'thaw_flood',
    seasons: ['spring'],
    name: '春汛融雪',
    color: '#5eead4',
    tempDelta: 3,
    speedDelta: -5,
    fuelMult: 1.08,
    shopDisc: 0,
    lootMult: 1.2,
    desc: '河道涨水漫上公路，推进 -5km、油耗 +8%；冲上岸的残骸里能多翻出 20% 物资。',
  },
  {
    id: 'spring_sun',
    seasons: ['spring', 'autumn'],
    name: '回暖晴天',
    color: '#86efac',
    tempDelta: 6,
    speedDelta: 5,
    fuelMult: 0.9,
    shopDisc: 0,
    lootMult: 1,
    desc: '难得的好太阳，外界 +6℃，推进 +5km、油耗 -10%。',
  },
  {
    id: 'scorch_sun',
    seasons: ['summer'],
    name: '烈日焦阳',
    color: '#fb923c',
    tempDelta: 9,
    speedDelta: 0,
    fuelMult: 1.12,
    shopDisc: 0,
    lootMult: 1,
    desc: '万里无云，外界再 +9℃、空调油耗 +12%。隔热不够的车今天最好夜里潜行赶路。',
  },
  {
    id: 'thunder_rain',
    seasons: ['summer'],
    name: '雷暴骤雨',
    color: '#60a5fa',
    tempDelta: -16,
    speedDelta: -3,
    fuelMult: 1.0,
    shopDisc: 0,
    lootMult: 1,
    desc: '酷暑里难得的一场大雨，外界 -16℃，车里终于能喘口气；雷暴让推进 -3km。',
  },
  {
    id: 'dust_wind',
    seasons: ['summer', 'autumn'],
    name: '热风沙暴',
    color: '#d6a35c',
    tempDelta: 5,
    speedDelta: -7,
    fuelMult: 1.1,
    shopDisc: 0,
    lootMult: 1.3,
    desc: '滚烫的风卷着沙土，推进 -7km、外界 +5℃；风沙刮开的废墟里能多翻出 30% 物资。',
  },
  {
    id: 'ash_fall',
    seasons: ['autumn'],
    name: '灰烬落雪',
    color: '#a8a29e',
    tempDelta: -6,
    speedDelta: -2,
    fuelMult: 1.0,
    shopDisc: 0.1,
    lootMult: 1,
    desc: '烧尽的灰和初雪一起落下，外界 -6℃；流浪商人趁着天色出摊，商店 9 折。',
  },
];

export const CRAFT_RECIPES = [
  {
    id: 'cr_thermite',
    name: '手搓 · 铝热燃烧弹 ×2',
    cost: { scrap: 16 },
    giveItem: { id: 'it_thermite', qty: 2 },
    desc: '克制【极寒变异兽】清盾并附加 3 回合灼烧',
  },
  {
    id: 'cr_emp',
    name: '手搓 · 军用 EMP 脉冲雷 ×2',
    cost: { scrap: 14, techChips: 1 },
    giveItem: { id: 'it_emp', qty: 2 },
    desc: '克制【失控机械】瞬间清盾并挂感电易伤 +30%',
  },
  {
    id: 'cr_ap',
    name: '手搓 · 高爆穿甲弹 ×2',
    cost: { scrap: 14 },
    giveItem: { id: 'it_ap_shell', qty: 2 },
    desc: '克制【掠夺者武装】并打断重装火力',
  },
  {
    id: 'cr_nano',
    name: '合成 · 军用纳米速修贴片 ×1',
    cost: { scrap: 18, bioCrystals: 1 },
    giveItem: { id: 'it_nanokit', qty: 1 },
    desc: '战中/战外随时瞬回 +90 车甲与 +15 士气',
  },
  {
    id: 'cr_fuel',
    name: '裂解提纯 · 抗冻柴油 +24L',
    cost: { scrap: 20 },
    giveRes: { fuel: 24 },
    desc: '利用车载裂解炉将废旧塑料与废油提纯为抗冻柴油',
  },
];

export const PREP_FLASH_DEALS = [
  { day: 1, id: 'fd_day1', title: '【今日限时捡漏】冷库老板跑路半价清仓', cost: 4800, hours: 8, desc: '原价 ¥9,600！直接抢 12 天真空牛肉 + 1 份应急药', give: { food: 12, med: 1 } },
  { day: 2, id: 'fd_day2', title: '【今日限时捡漏】物流站整桶负35号柴油急转', cost: 6800, hours: 8, desc: '原价 ¥12,000！连夜拉走 42L 抗冻柴油 + 12 废铁', give: { fuel: 42, scrap: 12 } },
  { day: 3, id: 'fd_day3', title: '【今日限时捡漏】汽配城倒闭处理柴暖套装', cost: 8500, hours: 10, desc: '超值抄底！直接安装【驻车柴暖】并白送 18 废铁（已装则换 36 废铁）', grantUpgrade: 'heater', give: { scrap: 18 } },
  { day: 4, id: 'fd_day4', title: '【今日限时捡漏】军迷连夜抛售退役战术弹药箱', cost: 6500, hours: 8, desc: '末日保命神箱：铝热燃烧弹×2 + EMP雷×1 + 纳米贴片×1', giveItems: { it_thermite: 2, it_emp: 1, it_nanokit: 1 } },
  { day: 5, id: 'fd_day5', title: '【今日限时捡漏】金店恐慌折扣抛售投资金条', cost: 11000, hours: 8, desc: '入手 5 块末日足金金条（进末日换顶级军火或结算带去下一世！）', give: { goldLoot: 5 } },
  { day: 6, id: 'fd_day6', title: '【今日限时捡漏】废钢回收站整车特种槽钢甩卖', cost: 7200, hours: 8, desc: '进末日焊装甲与 T2 进化刚需！直接拉走 52 废铁', give: { scrap: 52 } },
  { day: 7, id: 'fd_day7', title: '【最后倒计时捡漏】高速服务区逃生大礼包', cost: 6000, hours: 6, desc: '发车前最后补给：柴油 +30L、口粮 +8、药品 +2、士气 +12', give: { fuel: 30, food: 8, med: 2, morale: 12 } },
];

// ==========================================
// v7.0 肉鸽构筑灵魂：12 件传奇车魂模组（3选1 构筑流派）× 4 项单局悬赏赏金
// ==========================================
export const ROGUELITE_RELICS = [
  { id: 'rl_double_tap',   name: '穿甲连射协议',   rarity: 'gold',   tag: '齐射连发流', desc: '主炮齐射有 35% 概率自动追加一发 55% 威力的副炮连射！' },
  { id: 'rl_vamp_ram',     name: '破冰嗜血引擎',   rarity: 'gold',   tag: '冲撞打断流', desc: '【破冰冲撞】打断蓄力重击时返还 4L 柴油、额外回甲 +18、充能 +50%！' },
  { id: 'rl_furnace_burn', name: '移动熔炉核心',   rarity: 'purple', tag: '灼烧融甲流', desc: '战斗中每回合自动对敌附加 1 回合【灼烧】，每次战胜额外产 +12 废铁！' },
  { id: 'rl_storm_cap',    name: '雷暴过载电容',   rarity: 'gold',   tag: '感电大招流', desc: '每场战斗开局过载充能直接 +45%，【感电】易伤加成提升至 +50%！' },
  { id: 'rl_frost_thorns', name: '零下绝对领域',   rarity: 'purple', tag: '反伤铁壁流', desc: '车内恒温永不低于 +12℃，【护盾规避】反弹敌方 45% 攻击伤害！' },
  { id: 'rl_smuggler_net', name: '黑市走私网络',   rarity: 'purple', tag: '商路暴富流', desc: '废土商店与车载工作台消耗再降 25%，每战胜利额外掉落 +2 黄金！' },
  { id: 'rl_blood_devour', name: '血雾吞噬引擎',   rarity: 'red',    tag: '无限成长流', desc: '每击杀 1 名敌人永久叠加本世战力 +6、车甲上限 +10（无上限滚雪球）！' },
  { id: 'rl_turbo_drift',  name: '极速漂移涡轮',   rarity: 'gold',   tag: '闪避极速流', desc: '每日推进 +6km、货舱上限 +60，且每逢第 3 回合 100% 闪避敌方伤害！' },
  { id: 'rl_nano_swarm',   name: '紧急修复纳米群', rarity: 'gold',   tag: '永动续航流', desc: '战斗每回合结束若车甲低于 55%，自动焊修 +10% 最大车甲！' },
  { id: 'rl_ammo_bay',     name: '无限弹药补给舱', rarity: 'purple', tag: '炸弹轰炸流', desc: '每次释放【座驾过载绝技】自动补发 1 枚当前敌方弱点的克制炸弹！' },
  { id: 'rl_crit_core',    name: '重炮暴击火控',   rarity: 'gold',   tag: '核爆暴击流', desc: '全武器基础暴击率 +28%（暴击造成 1.6 倍毁灭伤害）！' },
  { id: 'rl_blackbox_luck',name: '双倍黑匣奇遇',   rarity: 'red',    tag: '满载爆率流', desc: '战区 Boss 与高危猎区胜利额外必爆 +1 晶核、+1 芯片与 +1 空投钥匙！' },
];

export const RUN_BOUNTIES_DEF = [
  { id: 'b_interrupt', title: '精准打断蓄力重击 2 次', target: 2, rewardText: '空投钥匙 +1 · 废铁 +24', reward: { supplyKeys: 1, scrap: 24 } },
  { id: 'b_ult',       title: '释放座驾过载绝技 2 次', target: 2, rewardText: '绝密黑盒 +1 · 柴油 +25L', reward: { blackboxKeys: 1, fuel: 25 } },
  { id: 'b_craft',     title: '车载工作台手搓物资 2 次', target: 2, rewardText: '纳米贴片 ×1 · 黄金 +3', reward: { nano: 1, goldLoot: 3 } },
  { id: 'b_evolve',    title: '完成座驾 T2 分支重装进化', target: 1, rewardText: '晶核 +2 · 军工芯片 +2', reward: { bioCrystals: 2, techChips: 2 } },
];
