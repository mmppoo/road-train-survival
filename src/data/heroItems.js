// 人物、物资、路边遭遇的数据表：
// 下车打怪的人物（等级 / 武器 / 外衣）、吃食、医疗、床被（铺在车里）、载具升级碎片、四个新抽卡池、
// 路上随机碰到的怪物、宝箱（可能是宝箱怪）、六家路边摊（其中四家是怪物开的店）。
// 规则写在 src/engine/heroEngine.js，这里只放数字和文字。

// ---------- 人物 ----------
export const HERO_BASE = { hp: 100, atk: 12, def: 0, crit: 0.05, critMult: 1.8 };
export const HERO_PER_LEVEL = { hp: 8, atk: 1.6, def: 0.6 };
/** 升到下一级要多少经验（越往后越慢，没有上限） */
export function heroXpNeed(lv) {
  return Math.round(40 + 25 * lv + 2 * lv * lv);
}

// 人物天赋：到等级自动解锁，打架时生效
export const HERO_PERKS = [
  { lv: 5,  id: 'p_window', name: '老练',     desc: '闪避判定时间更宽（+0.08 秒），更容易打出完美闪避。' },
  { lv: 10, id: 'p_skill',  name: '蓄势',     desc: '大招冷却 10 秒 → 7 秒。' },
  { lv: 15, id: 'p_finish', name: '收尾',     desc: '三段连击的最后一下伤害再 +40%。' },
  { lv: 20, id: 'p_ambush', name: '先手',     desc: '每场打架一开始，怪物少 10% 血。' },
  { lv: 30, id: 'p_iron',   name: '铁骨',     desc: '受到的伤害 -15%，倒地时有一次自动爬起。' },
];

// 武器：atk 加攻击，speed 出手间隔倍数（越大越慢），poise 破防倍数（打断怪物蓄力用）
export const HERO_WEAPONS = [
  { id: 'crowbar',  name: '撬棍',     rarity: 'blue',   atk: 4,  speed: 1.0,  crit: 0.05, poise: 1.0, desc: '开箱撬门两用，出手快。' },
  { id: 'icepick',  name: '冰镐',     rarity: 'blue',   atk: 6,  speed: 1.0,  crit: 0.12, poise: 0.9, desc: '尖头专找要害，暴击率高。' },
  { id: 'baton',    name: '电击棍',   rarity: 'purple', atk: 7,  speed: 0.95, crit: 0.06, poise: 1.6, desc: '带电，最容易打断怪物蓄力。' },
  { id: 'spear',    name: '钢管长矛', rarity: 'purple', atk: 9,  speed: 1.05, crit: 0.08, poise: 1.1, desc: '够得远，蓄力中的怪物挨打更疼。', reach: true },
  { id: 'axe',      name: '消防斧',   rarity: 'gold',   atk: 14, speed: 1.25, crit: 0.1,  poise: 1.3, desc: '慢，但每一下都很重。' },
  { id: 'chainsaw', name: '链锯',     rarity: 'gold',   atk: 12, speed: 1.1,  crit: 0.06, poise: 1.4, desc: '第三段连击连锯三下。' },
  { id: 'shotgun',  name: '霰弹枪',   rarity: 'red',    atk: 20, speed: 1.4,  crit: 0.1,  poise: 1.5, desc: '大招是贴脸齐射，伤害翻倍。' },
];

// 外衣：hp 加血、def 减伤、warm 让车里更暖和（每件 +℃），regen 打架时缓慢回血
export const HERO_COATS = [
  { id: 'cotton', name: '旧棉袄',     rarity: 'blue',   hp: 10, def: 0, warm: 1, desc: '褪色的蓝棉袄，聊胜于无。' },
  { id: 'army',   name: '军大衣',     rarity: 'purple', hp: 25, def: 3, warm: 2, desc: '毛领长款，耐撕耐扯。' },
  { id: 'down',   name: '加厚羽绒服', rarity: 'gold',   hp: 30, def: 1, warm: 4, desc: '鼓胀的橙红羽绒，暖和但不耐刮。' },
  { id: 'heated', name: '电热背心',   rarity: 'gold',   hp: 20, def: 2, warm: 6, regen: 1.2, desc: '背上的加热条发着橙光，打架时慢慢回血。' },
  { id: 'polar',  name: '极地防寒服', rarity: 'red',    hp: 40, def: 6, warm: 5, desc: '科考队的防寒服，带反光条和护目镜。' },
];

// ---------- 消耗品（吃食、医疗） ----------
// 效果字段：food 口粮天数、morale 士气、heal 人物回血（打架时也能吃）、med 车上药品、warmDays/warm 几天内车里更暖、
// cleanse 清掉打架时的冻伤减速、adrenaline 打架时倒地自动爬起一次、cool/coolDays 几天内隔热冷却 +（酷暑用）
export const CONSUMABLES = [
  // 吃食
  { id: 'c_biscuit',  cat: 'food', name: '压缩饼干',   rarity: 'blue',   food: 2, desc: '口粮 +2 天。' },
  { id: 'c_noodle',   cat: 'food', name: '泡面',       rarity: 'blue',   food: 1, morale: 6, desc: '口粮 +1 天，士气 +6。' },
  { id: 'c_pear',     cat: 'food', name: '冻梨',       rarity: 'blue',   morale: 6, heal: 10, desc: '士气 +6，人物回血 10。' },
  { id: 'c_jerky',    cat: 'food', name: '牛肉干',     rarity: 'blue',   food: 1, heal: 20, desc: '口粮 +1 天，人物回血 20（打架时能嚼）。' },
  { id: 'c_spam',     cat: 'food', name: '午餐肉罐头', rarity: 'purple', food: 3, morale: 4, desc: '口粮 +3 天，士气 +4。' },
  { id: 'c_sausage',  cat: 'food', name: '风干腊肠',   rarity: 'purple', food: 3, heal: 15, desc: '口粮 +3 天，人物回血 15。' },
  { id: 'c_choco',    cat: 'food', name: '黑巧克力',   rarity: 'purple', heal: 30, morale: 5, desc: '人物回血 30，士气 +5。' },
  { id: 'c_cocoa',    cat: 'food', name: '热可可',     rarity: 'purple', morale: 10, warm: 2, warmDays: 1, desc: '士气 +10，今天车里 +2℃。' },
  { id: 'c_ginger',   cat: 'food', name: '热姜汤',     rarity: 'purple', heal: 30, warm: 3, warmDays: 1, cleanse: true, desc: '人物回血 30，驱寒（解冻伤），今天车里 +3℃。' },
  { id: 'c_hotpot',   cat: 'food', name: '自热火锅',   rarity: 'gold',   food: 2, morale: 14, warm: 4, warmDays: 2, desc: '口粮 +2 天，士气 +14，两天内车里 +4℃。' },
  { id: 'c_feast',    cat: 'food', name: '炖羊肉锅',   rarity: 'red',    food: 4, morale: 20, heal: 50, warm: 5, warmDays: 3, desc: '全车人吃一顿热乎的：口粮 +4、士气 +20、三天内车里 +5℃。' },
  // 医疗
  { id: 'c_bandage',  cat: 'med', name: '止血绷带',   rarity: 'blue',   heal: 25, desc: '人物回血 25。' },
  { id: 'c_frostgel', cat: 'med', name: '冻伤膏',     rarity: 'blue',   heal: 15, cleanse: true, morale: 3, desc: '解冻伤减速，回血 15。' },
  { id: 'c_painkill', cat: 'med', name: '止痛药',     rarity: 'purple', heal: 35, morale: 4, desc: '人物回血 35，士气 +4。' },
  { id: 'c_splint',   cat: 'med', name: '骨折夹板',   rarity: 'purple', heal: 45, desc: '人物回血 45。' },
  { id: 'c_medkit',   cat: 'med', name: '军用急救包', rarity: 'gold',   heal: 70, med: 1, desc: '人物回血 70，车上药品 +1。' },
  { id: 'c_antibio',  cat: 'med', name: '抗生素',     rarity: 'gold',   med: 2, morale: 4, desc: '车上药品 +2（给车队治病）。' },
  { id: 'c_adrenal',  cat: 'med', name: '肾上腺素针', rarity: 'red',    heal: 40, adrenaline: true, desc: '回血 40；这场打架倒地时自动爬起来一次。' },
  // 玄物：路边玄门商人才有的东西，扛寒暑的硬通货（cool/coolDays：几天内隔热冷却 +）
  { id: 'c_icecore',   cat: 'arcane', name: '玄冰灵核', rarity: 'red',    cool: 22, coolDays: 3, desc: '极北冰渊里凝出的灵核，放进车里三天，隔热冷却 +22，酷暑里车内凉下来二十多度。' },
  { id: 'c_frostlotus',cat: 'arcane', name: '冰魄雪莲', rarity: 'gold',   heal: 50, cool: 12, coolDays: 2, cleanse: true, desc: '人物回血 50；两天内隔热冷却 +12。' },
  { id: 'c_suncore',   cat: 'arcane', name: '炎阳火种', rarity: 'red',    warm: 9, warmDays: 3, morale: 8, desc: '封在琉璃里的一点太阳真火：三天内车里 +9℃，士气 +8。' },
  { id: 'c_jadedew',   cat: 'arcane', name: '回春玉露', rarity: 'red',    heal: 80, morale: 18, med: 1, desc: '人物回血 80，士气 +18，车上药品 +1。' },
];

// ---------- 床被（铺在车里，长期生效，按车的大小有铺位上限） ----------
// warm 车里 +℃；moraleDaily 每天士气 +；fuelBurn 油耗增加比例（用电/用油的取暖）
export const BEDDING = [
  { id: 'b_cot',      name: '折叠行军床', rarity: 'blue',   warm: 1, moraleDaily: 2, desc: '车里 +1℃，每天士气 +2。' },
  { id: 'b_blanket',  name: '毛毯靠垫',   rarity: 'blue',   warm: 1, moraleDaily: 2, desc: '车里 +1℃，每天士气 +2。' },
  { id: 'b_quilt',    name: '加厚棉被',   rarity: 'purple', warm: 3, desc: '车里 +3℃。' },
  { id: 'b_mattress', name: '双人床垫',   rarity: 'purple', warm: 2, moraleDaily: 3, desc: '车里 +2℃，每天士气 +3。' },
  { id: 'b_wool',     name: '羊毛被褥',   rarity: 'gold',   warm: 3, moraleDaily: 2, desc: '车里 +3℃，每天士气 +2。' },
  { id: 'b_sleepbag', name: '鸭绒睡袋',   rarity: 'gold',   warm: 4, desc: '车里 +4℃。' },
  { id: 'b_elecmat',  name: '电热毯',     rarity: 'gold',   warm: 5, fuelBurn: 0.02, desc: '车里 +5℃，油耗 +2%。' },
  { id: 'b_stove',    name: '煤油暖炉',   rarity: 'red',    warm: 8, moraleDaily: 2, fuelBurn: 0.04, desc: '车里 +8℃，每天士气 +2，油耗 +4%。' },
];
/** 车里能铺几件：两轮 1 件、三轮 2 件、小车 3 件、大车 4 件 */
export function beddingSlotsFor(car) {
  if (!car) return 1;
  const cat = car.category || '';
  if (['bicycle', 'ebike'].includes(car.id)) return 1;
  if (car.id === 'tricycle') return 2;
  if (['bus', 'rv', 'truck', 'mining_rig', 'crawler', 'armored_van', 'px_bus', 'px_mecha'].includes(car.id) || cat === 'heavy') return 4;
  return 3;
}

// ---------- 载具升级碎片 ----------
// 每台车各自的碎片：攒够了自动给这台车升一星（每星战力、车甲上限 +6%，最多 5 星）；
// 像素特色车要先攒够碎片才能解锁提车资格
export const CAR_STAR_MAX = 5;
export const CAR_STAR_BONUS = 0.06;
export function carShardsNeed(star) {
  return 10 + star * 10; // 0→1 星 10 片，4→5 星 50 片
}
export const PIXEL_CAR_UNLOCK_SHARDS = 30;

// ---------- 抽卡池（用「物资券」抽） ----------
export const SUPPLY_POOLS = {
  pantry:  { id: 'pantry',  name: '生活补给箱', subtitle: '吃食 · 医疗 · 十抽必出史诗',   kinds: ['consumable'], rates: { red: 0.02, gold: 0.1, purple: 0.33, blue: 0.55 }, softPurple: 10, hardGold: 40 },
  gear:    { id: 'gear',    name: '人物装备箱', subtitle: '武器 · 防寒衣 · 五十抽必出传说', kinds: ['weapon', 'coat'], rates: { red: 0.015, gold: 0.07, purple: 0.25, blue: 0.665 }, softPurple: 10, hardGold: 50 },
  comfort: { id: 'comfort', name: '暖窝寝具箱', subtitle: '床 · 被子 · 被褥 · 睡袋 · 暖炉', kinds: ['bedding'], rates: { red: 0.02, gold: 0.09, purple: 0.3, blue: 0.59 }, softPurple: 10, hardGold: 45 },
  garage:  { id: 'garage',  name: '载具碎片箱', subtitle: '各车升星碎片 · 像素特色车碎片', kinds: ['shard'], rates: { red: 0.03, gold: 0.12, purple: 0.35, blue: 0.5 }, softPurple: 10, hardGold: 40 },
};

// ---------- 路上随机碰到的怪物（下车打 / 开车撞 / 绕开） ----------
// hp 血量、atk 每次出招伤害、windup 蓄力秒数、recover 出招后的破绽秒数、poise 破防值（打满打断蓄力）、
// pattern：'single' 一下、'double' 连扑两下、'sweep' 横扫（闪避窗口更短）、'spit' 远程吐酸（要提前闪）
export const ROAD_MONSTERS = [
  { id: 'rm_wolf',    model: 'wolf',    name: '霜皮冰狼',     zones: [1, 2],    faction: 'mutant',   hp: 120, atk: 13, windup: 0.85, recover: 0.8, poise: 40, pattern: 'double', xp: 18, loot: { food: 2, bioCrystals: 1 } },
  { id: 'rm_raider',  model: 'raider',  name: '铁钩劫匪',     zones: [1, 2, 3], faction: 'human',    hp: 140, atk: 14, windup: 1.0,  recover: 0.9, poise: 50, pattern: 'single', xp: 20, loot: { scrap: 10, fuel: 6 } },
  { id: 'rm_zombie',  model: 'zombie',  name: '高架冻僵尸',   zones: [1, 3],    faction: 'eldritch', hp: 110, atk: 16, windup: 1.2,  recover: 1.1, poise: 35, pattern: 'single', xp: 16, loot: { goldLoot: 1, scrap: 6 } },
  { id: 'rm_snowbot', model: 'snowbot', name: '暴走铲雪机甲', zones: [1, 5],    faction: 'mech',     hp: 190, atk: 18, windup: 1.1,  recover: 1.0, poise: 70, pattern: 'sweep',  xp: 26, loot: { techChips: 1, scrap: 14 } },
  { id: 'rm_bear',    model: 'bear',    name: '霜甲雪熊',     zones: [2, 4, 5], faction: 'mutant',   hp: 260, atk: 24, windup: 1.15, recover: 1.0, poise: 90, pattern: 'sweep',  xp: 34, loot: { food: 4, bioCrystals: 2 } },
  { id: 'rm_spider',  model: 'spider',  name: '六足炮蛛',     zones: [2, 3],    faction: 'mech',     hp: 200, atk: 19, windup: 0.95, recover: 0.85, poise: 60, pattern: 'spit',  xp: 28, loot: { techChips: 1, scrap: 16 } },
  { id: 'rm_worm',    model: 'worm',    name: '钻地冰蠕虫',   zones: [3, 4],    faction: 'mutant',   hp: 240, atk: 22, windup: 1.0,  recover: 1.2, poise: 80, pattern: 'spit',   xp: 32, loot: { bioCrystals: 3, food: 2 } },
  { id: 'rm_wraith',  model: 'wraith',  name: '寒雾怨灵',     zones: [4, 5],    faction: 'eldritch', hp: 210, atk: 26, windup: 0.8,  recover: 0.7, poise: 50, pattern: 'double', xp: 36, loot: { goldLoot: 2, bioCrystals: 2 } },
  { id: 'rm_mimic',   model: 'mimic',   name: '宝箱怪',       zones: [],        faction: 'eldritch', hp: 170, atk: 20, windup: 0.75, recover: 1.0, poise: 55, pattern: 'double', xp: 30, loot: { goldLoot: 3, tickets: 2 } },
];
export const MIMIC_CHANCE = 0.22;

// ---------- 路边摊（六家玄门摊位，其中四家是妖物开的） ----------
// stock：可能上架的货（每次路过随机摆 4 样）；price：[货币, 基础价]；货币 scrap 废铁、goldLoot 黄金、bioCrystals 晶核、techChips 芯片、food 口粮
export const ROADSIDE_SHOPS = [
  { id: 'rs_yeti',  prop: 'shop_yeti',  merchant: 'yeti_merchant', name: '冰渊雪妖坊',   desc: '从极北冰渊走出来的雪妖，背着一整座冰窖出摊。只收废铁和腊肉，玄冰灵核只卖有缘人。',
    stock: [['c_icecore', 'goldLoot', 6], ['c_suncore', 'goldLoot', 5], ['c_biscuit', 'scrap', 8], ['c_spam', 'scrap', 14], ['c_sausage', 'scrap', 15], ['c_noodle', 'scrap', 7], ['b_quilt', 'scrap', 40], ['b_wool', 'goldLoot', 4], ['b_blanket', 'scrap', 22], ['c_pear', 'scrap', 6]] },
  { id: 'rs_rat',   prop: 'shop_rat',   merchant: 'rat_doctor',    name: '鼠王丹房',     desc: '戴单片眼镜的鼠王守着一座炼丹炉，丹是真的，价也是真的黑。',
    stock: [['c_frostlotus', 'bioCrystals', 3], ['c_jadedew', 'goldLoot', 6], ['c_bandage', 'scrap', 9], ['c_frostgel', 'scrap', 10], ['c_painkill', 'bioCrystals', 1], ['c_splint', 'bioCrystals', 1], ['c_medkit', 'goldLoot', 3], ['c_antibio', 'goldLoot', 3], ['c_adrenal', 'bioCrystals', 4]] },
  { id: 'rs_scrap', prop: 'shop_scrap', merchant: 'scrap_bot',     name: '天工机巧阁',   desc: '显像管脑袋的机关傀儡，周身悬着一圈齿轮法阵。收芯片，卖各车的升级碎片。',
    stock: [['shard:any', 'techChips', 1], ['shard:any', 'scrap', 30], ['shard:pixel', 'techChips', 3], ['shard:current', 'scrap', 24], ['ticket', 'techChips', 2]] },
  { id: 'rs_fog',   prop: 'shop_fog',   merchant: 'fog_pawn',      name: '雾隐当铺',     desc: '掌柜的脸藏在雾里，身后是一道不知通向哪里的光门。只收黄金和晶核，什么稀罕东西都有。',
    stock: [['c_icecore', 'bioCrystals', 5], ['c_jadedew', 'bioCrystals', 4], ['ticket', 'goldLoot', 2], ['ticket3', 'goldLoot', 5], ['w:random', 'goldLoot', 6], ['coat:random', 'goldLoot', 6], ['c_feast', 'bioCrystals', 4], ['b_stove', 'goldLoot', 8], ['it_autodrive', 'goldLoot', 2]] },
  { id: 'rs_cook',  prop: 'shop_cook',  merchant: null,            name: '灶神炊车',     desc: '一口青铜古鼎煨着热汤，老头一句话不说，鼎下的火据说从来没灭过。',
    stock: [['c_suncore', 'goldLoot', 5], ['c_hotpot', 'scrap', 22], ['c_cocoa', 'scrap', 10], ['c_ginger', 'scrap', 12], ['c_noodle', 'scrap', 6], ['c_feast', 'goldLoot', 4], ['c_jerky', 'scrap', 9], ['c_choco', 'scrap', 12]] },
  { id: 'rs_army',  prop: 'shop_army',  merchant: null,            name: '玄甲军需营',   desc: '退役军需官守着一座刻满符纹的帐篷，倒卖库存：大衣、睡袋、行军床。',
    stock: [['coat:army', 'scrap', 45], ['coat:down', 'goldLoot', 5], ['coat:heated', 'goldLoot', 6], ['b_cot', 'scrap', 18], ['b_sleepbag', 'goldLoot', 4], ['b_mattress', 'scrap', 32], ['w:baton', 'scrap', 40], ['w:spear', 'scrap', 42]] },
];

// 路上遭遇的概率（每一段路最多两次）
export const ENCOUNTER_RATES = { monster: 0.3, chest: 0.22, shop: 0.15 };
