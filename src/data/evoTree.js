// 车辆九级进化树：1 级原厂 → 2 级两条路（每台车手写的两条分支）→ 3 级 4 条 → … → 9 级 256 条。
// 每升一级都是二选一，两个选项是两种完全不同的玩法方向（机制类型不同、车上加的部件不同、车漆不同）。
// 同一级里，不同的上一级节点下面给的二选一也不重复；所以一台车 9 级共有 256 条互不相同的路线。
// 路线存成 run.evoPath（3 级起每一级选了左 0 还是右 1）；2 级沿用 run.evolvedBranch。
// 本文件只放数据和纯函数，不依赖引擎（引擎、人物、画面都从这里读）。

// ---------------------------------------------------------------- 方向库
// mt：机制类型（同一个二选一里的两个方向，机制类型必须不同）
// part：车上加的部件（对应 roadScene3d 的改装件精模）；paint：这一级之后车漆往哪个颜色走
// unit：每选一次给的效果（按等级和车型档位放大，见 evoBonus）
// titles：同一方向第 1、2、3、4 次被选上时的称号
export const EVO_DIRECTIONS = [
  { id: 'heavy', name: '重炮', mt: 'fire', part: 'turret', paint: 0x4d5a3a, weapon: 'turret',
    titles: ['架炮', '重炮', '攻城重炮', '天罚巨炮'], adj: '重炮',
    desc: '车顶架重炮：车上能开火，开火伤害逐级加重', unit: { attack: 16, fireMult: 0.06 } },
  { id: 'rapid', name: '速射', mt: 'fire', part: 'turret', paint: 0x3b4650, weapon: 'turret',
    titles: ['连射', '速射', '弹幕', '暴雨弹链'], adj: '速射',
    desc: '双联速射机枪：车上能开火，开火更容易暴击', unit: { attack: 12, critChance: 0.07 } },
  { id: 'flame', name: '烈焰', mt: 'fire', part: 'flamethrower', paint: 0x6e3a22, weapon: 'flamethrower',
    titles: ['喷火', '烈焰', '焚城', '炼狱火海'], adj: '烈焰',
    desc: '铝热喷火阵列：开火附带灼烧，克制变异兽，车里更暖', unit: { attack: 10, warmth: 5, burnOnFire: 1, counter: { mutant: 0.1 } } },
  { id: 'tesla', name: '磁暴', mt: 'fire', part: 'rail_cannon', paint: 0x2f4a66, weapon: 'rail_cannon',
    titles: ['电弧', '磁暴', '雷霆', '天雷审判'], adj: '磁暴',
    desc: '电磁线圈炮：开火附带感电，克制失控机械', unit: { attack: 10, shockOnFire: 1, counter: { mech: 0.1 } } },
  { id: 'rocket', name: '火箭巢', mt: 'fire', part: 'rail_cannon', paint: 0x5a4a2e, weapon: 'turret',
    titles: ['火箭巢', '齐射巢', '蜂群火箭', '末日火雨'], adj: '火箭',
    desc: '车顶火箭巢：车上能开火，每回合座驾绝技充能更快', unit: { attack: 12, odBonus: 5 } },
  { id: 'ram', name: '撞角', mt: 'ram', part: 'plow', paint: 0x5c5f63,
    titles: ['撞角', '破冰撞角', '攻城锤', '碾城巨锤'], adj: '破冰',
    desc: '加厚破冰撞角：冲撞伤害逐级加重，车甲更厚', unit: { ramMult: 0.14, maxArmor: 18 } },
  { id: 'spike', name: '钉刺', mt: 'ram', part: 'bumper', paint: 0x4a2f2a,
    titles: ['钉刺', '狼牙', '绞肉轮', '血肉磨盘'], adj: '狼牙',
    desc: '狼牙钉刺护杠：冲撞更省油、克制掠夺者', unit: { ramMult: 0.07, ramFuel: 1, attack: 8, counter: { human: 0.1 } } },
  { id: 'bulwark', name: '壁垒', mt: 'def', part: 'armor_plate', paint: 0x5b6670,
    titles: ['挂甲', '壁垒', '铁城', '不沉铁城'], adj: '铁甲',
    desc: '层层焊钢板：车甲上限大涨', unit: { maxArmor: 34 } },
  { id: 'reactive', name: '反应甲', mt: 'def', part: 'reactive_armor', paint: 0x6a6449,
    titles: ['反应甲', '爆反', '复合装甲', '不坏金身'], adj: '爆反',
    desc: '反应装甲块：护盾规避减伤更多、回甲更多', unit: { maxArmor: 18, braceMult: 0.1 } },
  { id: 'shield', name: '磁盾', mt: 'def', part: 'emp_shield', paint: 0x3a5560,
    titles: ['磁盾', '力场', '穹顶', '绝对穹顶'], adj: '力场',
    desc: '电磁力场发生器：每天自动修甲', unit: { maxArmor: 10, dailyHeal: 8 } },
  { id: 'forge', name: '熔炉', mt: 'prod', part: 'heater', paint: 0x6b4a2c,
    titles: ['熔炉', '炼钢炉', '移动钢厂', '赤焰工城'], adj: '熔炉',
    desc: '车上的小熔炉：每天自己炼出废铁', unit: { dailyScrap: 3.2 } },
  { id: 'greenhouse', name: '温室', mt: 'prod', part: 'solar', paint: 0x3f5e3a,
    titles: ['温室', '菜园', '生态舱', '移动绿洲'], adj: '温室',
    desc: '车顶补光温室：每天产口粮、提士气', unit: { dailyFood: 1.0, dailyMorale: 2.5 } },
  { id: 'salvage', name: '拆解', mt: 'loot', part: 'bumper', paint: 0x55503f,
    titles: ['拆解钳', '拆解工坊', '回收厂', '废土熔解者'], adj: '拆解',
    desc: '液压拆解钳：打赢车战多拆出废铁和芯片', unit: { lootMult: 0.16, attack: 4 } },
  { id: 'vault', name: '金库', mt: 'loot', part: 'armor_plate', paint: 0x6e5a2a,
    titles: ['保险柜', '金库', '黄金堡垒', '流金圣库'], adj: '流金',
    desc: '焊死的金库舱：赶路时更常捡到黄金', unit: { goldChance: 0.1, maxArmor: 12 } },
  { id: 'hearth', name: '暖炉', mt: 'live', part: 'heater', paint: 0x6a3d2e,
    titles: ['暖炉', '锅炉', '恒温舱', '不冻之家'], adj: '暖炉',
    desc: '烧煤锅炉：车里暖和，同伴心情好', unit: { warmth: 12, dailyMorale: 2 } },
  { id: 'clinic', name: '医疗', mt: 'live', part: 'searchlight', paint: 0x8a8f94,
    titles: ['急救箱', '医疗舱', '方舱医院', '不死圣所'], adj: '医疗',
    desc: '车载医疗舱：每天修甲，人物血量上限更高', unit: { dailyHeal: 8, heroHp: 10 } },
  { id: 'cool', name: '冷凝', mt: 'live', part: 'solar', paint: 0x4a6a78,
    titles: ['冷凝器', '隔热舱', '冰芯', '绝对零度'], adj: '冷凝',
    desc: '冷凝隔热层：酷暑不怕热、更省油', unit: { cool: 14, fuelSave: 0.8 } },
  { id: 'nitro', name: '氮气', mt: 'move', part: 'nitro', paint: 0x7a2f2f,
    titles: ['氮气', '涡喷', '音障', '流星'], adj: '疾风',
    desc: '氮气加速：车速更快，拉烟撤退更省油', unit: { speedBonus: 5, fleeFuel: 1, attack: 4 } },
  { id: 'range', name: '远航', mt: 'move', part: 'nitro', paint: 0x5a5f3a,
    titles: ['副油箱', '远航', '长征', '永不熄火'], adj: '远航',
    desc: '加挂副油箱：油箱更大、更省油', unit: { maxFuel: 14, fuelSave: 0.8 } },
  { id: 'hauler', name: '牵引', mt: 'move', part: 'bumper', paint: 0x6a5a3e,
    titles: ['牵引钩', '重牵引', '陆上列车', '钢铁长龙'], adj: '长龙',
    desc: '重型牵引架：能多挂车厢，油箱更大', unit: { maxTrailers: 0.4, maxFuel: 10 } },
  { id: 'scout', name: '侦察', mt: 'loot', part: 'searchlight', paint: 0x3a4a3e,
    titles: ['瞭望', '侦察', '鹰眼', '全知之眼'], adj: '鹰眼',
    desc: '升降瞭望灯：停车下车时路边更常有物资箱', unit: { roamChest: 0.08, attack: 8 } },
  { id: 'exorcist', name: '驱雾', mt: 'counter', part: 'searchlight', paint: 0x5a5a7a,
    titles: ['驱雾灯', '灯塔', '圣光', '破晓灯塔'], adj: '破雾',
    desc: '强光驱雾灯：克制寒雾怪谈，同伴不怕黑', unit: { counter: { eldritch: 0.16 }, dailyMorale: 2.5, attack: 5 } },
  { id: 'hunter', name: '猎手', mt: 'hero', part: 'plow', paint: 0x4e4436,
    titles: ['猎手', '猎杀者', '屠兽者', '荒原猎神'], adj: '猎手',
    desc: '车上备好猎具：人物下车打怪攻击更高，克制变异兽', unit: { heroAtk: 1.8, attack: 4, counter: { mutant: 0.06 } } },
  { id: 'militia', name: '民兵', mt: 'hero', part: 'armor_plate', paint: 0x55583e,
    titles: ['民兵', '护卫', '铁卫', '不倒铁卫'], adj: '铁卫',
    desc: '车上的护具柜：人物下车打怪血更厚、攻击更高', unit: { heroHp: 14, heroAtk: 1, dailyMorale: 1 } },
];
const DIR = Object.fromEntries(EVO_DIRECTIONS.map((d) => [d.id, d]));
export const evoDirection = (id) => DIR[id] || null;

// 每一级选上的方向，效果按等级放大（越往后一级给得越多）
export const EVO_LEVEL_SCALE = { 3: 0.55, 4: 0.65, 5: 0.75, 6: 0.85, 7: 1.0, 8: 1.15, 9: 1.3 };
export const EVO_MAX_LEVEL = 9;

// ---------------------------------------------------------------- 二选一怎么配
// 能配成一对的两个方向：机制类型不同、车上部件不同（这样每一次选择在玩法和外观上都看得出区别）
const PAIRS = [];
for (let i = 0; i < EVO_DIRECTIONS.length; i++) {
  for (let j = i + 1; j < EVO_DIRECTIONS.length; j++) {
    const a = EVO_DIRECTIONS[i], b = EVO_DIRECTIONS[j];
    if (a.mt !== b.mt && a.part !== b.part) PAIRS.push([a.id, b.id]);
  }
}
export const EVO_PAIR_COUNT = PAIRS.length;

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// 每台车、每一级各洗一次牌：这一级第 p 个上一级节点拿第 p 对（同一级里不会重复）
const shuffleCache = new Map();
function pairsFor(carId, level) {
  const key = `${carId}|${level}`;
  if (shuffleCache.has(key)) return shuffleCache.get(key);
  const r = rng(hashStr(key));
  const list = PAIRS.slice();
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  shuffleCache.set(key, list);
  return list;
}

// 2 级分支的「本色」：从手写分支的加成里看它偏哪种玩法，3 级第一个选项就是把本色做深
function homeDirection(branch) {
  const b = branch?.bonus || {};
  if (b.dailyScrap) return 'forge';
  if (b.dailyFood) return 'greenhouse';
  if (b.dailyHeal) return 'clinic';
  if (b.goldBonus) return 'vault';
  if ((b.fuelSave || 0) >= 2) return 'range';
  if ((b.maxTrailers || 0) >= 2) return 'hauler';
  const cf = b.counterFactions || [];
  if (cf.includes('mech')) return 'tesla';
  if (cf.includes('eldritch') && (b.speedBonus || 0) >= 7) return 'scout';
  if (cf.includes('eldritch')) return 'exorcist';
  if ((b.speedBonus || 0) >= 9) return 'nitro';
  if (cf.includes('mutant')) return 'ram';
  if ((b.maxArmor || 0) >= 150) return 'bulwark';
  return 'heavy';
}

/** 某个节点下面的两个选项（方向 id）。branchIdx：2 级选的第几条分支；path：3 级起已经选过的 0/1 */
export function evoChildren(car, branchIdx, path) {
  const level = 3 + path.length;                 // 孩子所在的等级
  if (level > EVO_MAX_LEVEL) return null;
  if (level === 3) {
    // 3 级：一边把 2 级分支的本色做深，另一边转向一条机制、部件都不同的路
    const home = homeDirection(car.branches?.[branchIdx]);
    const partners = PAIRS.filter((p) => p.includes(home)).map((p) => (p[0] === home ? p[1] : p[0]));
    const r = rng(hashStr(`${car.id}|3|${branchIdx}`));
    const other = partners[Math.floor(r() * partners.length)];
    return [home, other];
  }
  // 4 级起：这一级的第 p 个上一级节点（按 2 级分支 + 之前每一步的左右排成二进制）
  let p = branchIdx;
  for (const c of path) p = p * 2 + c;
  const list = pairsFor(car.id, level);
  return list[p % list.length].slice();
}

/** 路线上 3 级起每一级选上的方向 */
export function evoDirsOf(car, branchIdx, path) {
  const out = [];
  for (let i = 0; i < path.length; i++) {
    const kids = evoChildren(car, branchIdx, path.slice(0, i));
    if (!kids) break;
    out.push(kids[path[i] ? 1 : 0]);
  }
  return out;
}

// 底盘加固：3 级就给满原来 T3 的终极加成（花费也和原 T3 一样），之后每级再多一点（9 级是原 T3 的 1.6 倍）。
// 方向的专长叠在这上面，所以走哪条路都不会比原来的 T3 弱。
export const EVO_BASE_SHARE = { 3: 1.0, 4: 1.1, 5: 1.2, 6: 1.3, 7: 1.4, 8: 1.5, 9: 1.6 };

/** 路线的总效果（数值已按等级、车型档位放大） */
export function evoBonus(car, dirs) {
  const tierMul = 1 + 0.2 * (car?.tier || 0);
  const sum = { counter: {} };
  const share = EVO_BASE_SHARE[2 + dirs.length] || 0;
  if (share > 0) {
    const base = car?.t3Upgrade?.bonus || { maxArmor: 80, attack: 60 };
    for (const [key, v] of Object.entries(base)) {
      if (typeof v !== 'number') continue;
      sum[key] = (sum[key] || 0) + v * share;
    }
  }
  const weapons = [];
  dirs.forEach((id, i) => {
    const d = DIR[id];
    if (!d) return;
    const k = (EVO_LEVEL_SCALE[3 + i] || 1);
    if (d.weapon && !weapons.includes(d.weapon)) weapons.push(d.weapon);
    for (const [key, v] of Object.entries(d.unit)) {
      if (key === 'counter') { for (const [f, x] of Object.entries(v)) sum.counter[f] = (sum.counter[f] || 0) + x * k; continue; }
      // 百分比、概率类不跟车型档位走；数值类跟着放大
      const flat = ['attack', 'maxArmor', 'warmth', 'cool', 'maxFuel', 'dailyHeal'].includes(key);
      sum[key] = (sum[key] || 0) + v * k * (flat ? tierMul : 1);
    }
  });
  const r = (x) => Math.round(x || 0);
  return {
    attack: r(sum.attack), maxArmor: r(sum.maxArmor), warmth: r(sum.warmth), cool: r(sum.cool), maxFuel: r(sum.maxFuel),
    fuelSave: Math.round((sum.fuelSave || 0) + 0.15), speedBonus: r(sum.speedBonus), maxTrailers: Math.floor((sum.maxTrailers || 0) + 0.02),
    dailyScrap: r(sum.dailyScrap), dailyFood: Math.round((sum.dailyFood || 0) + 0.15), dailyHeal: r(sum.dailyHeal), dailyMorale: r(sum.dailyMorale),
    fireMult: sum.fireMult || 0, critChance: sum.critChance || 0, ramMult: sum.ramMult || 0, ramFuel: Math.floor(sum.ramFuel || 0),
    braceMult: Math.min(0.5, sum.braceMult || 0), odBonus: r(sum.odBonus), lootMult: sum.lootMult || 0, goldChance: Math.min(0.6, sum.goldChance || 0),
    roamChest: Math.min(0.4, sum.roamChest || 0), fleeFuel: Math.floor(sum.fleeFuel || 0),
    heroHp: r(sum.heroHp), heroAtk: Math.round((sum.heroAtk || 0) * 10) / 10,
    burnOnFire: (sum.burnOnFire || 0) > 0, shockOnFire: (sum.shockOnFire || 0) > 0,
    allCounter: sum.allCounter || 0, counter: sum.counter, weapons,
  };
}

// 效果说给玩家听（只列有的）
export function describeEffect(e) {
  const out = [];
  if (e.weapons?.length) out.push('车上能开火');
  if (e.attack) out.push(`战力 +${e.attack}`);
  if (e.maxArmor) out.push(`车甲 +${e.maxArmor}`);
  if (e.fireMult) out.push(`开火伤害 +${Math.round(e.fireMult * 100)}%`);
  if (e.critChance) out.push(`开火暴击 +${Math.round(e.critChance * 100)}%`);
  if (e.burnOnFire) out.push('开火附带灼烧');
  if (e.shockOnFire) out.push('开火附带感电');
  if (e.odBonus) out.push(`绝技充能 +${e.odBonus}%/回合`);
  if (e.ramMult) out.push(`冲撞伤害 +${Math.round(e.ramMult * 100)}%`);
  if (e.ramFuel) out.push(`冲撞省油 ${e.ramFuel}L`);
  if (e.braceMult) out.push(`护盾减伤 +${Math.round(e.braceMult * 100)}%`);
  if (e.dailyHeal) out.push(`每天修甲 +${e.dailyHeal}`);
  if (e.dailyScrap) out.push(`每天产废铁 +${e.dailyScrap}`);
  if (e.dailyFood) out.push(`每天产口粮 +${e.dailyFood}`);
  if (e.dailyMorale) out.push(`每天士气 +${e.dailyMorale}`);
  if (e.lootMult) out.push(`车战战利品 +${Math.round(e.lootMult * 100)}%`);
  if (e.goldChance) out.push(`赶路捡黄金 +${Math.round(e.goldChance * 100)}%`);
  if (e.roamChest) out.push(`停车路边箱子 +${Math.round(e.roamChest * 100)}%`);
  if (e.warmth) out.push(`保暖 +${e.warmth}`);
  if (e.cool) out.push(`隔热 +${e.cool}`);
  if (e.speedBonus) out.push(`车速 +${e.speedBonus}`);
  if (e.fleeFuel) out.push(`撤退省油 ${e.fleeFuel}L`);
  if (e.maxFuel) out.push(`油箱 +${e.maxFuel}L`);
  if (e.fuelSave) out.push(`油耗 -${e.fuelSave}`);
  if (e.maxTrailers) out.push(`车厢 +${e.maxTrailers}`);
  if (e.heroAtk) out.push(`人物攻击 +${e.heroAtk}`);
  if (e.heroHp) out.push(`人物血量 +${e.heroHp}`);
  const FN = { human: '掠夺者', mutant: '变异兽', mech: '机械', eldritch: '怪谈' };
  if ((e.allCounter || 0) > 0.001) out.push(`全系增伤 +${Math.round(e.allCounter * 100)}%`);
  for (const [f, v] of Object.entries(e.counter || {})) if (v > 0.001) out.push(`克制${FN[f] || f} +${Math.round(v * 100)}%`);
  return out;
}

// ---------------------------------------------------------------- 名字
// 节点名：最新选上的方向的称号（同一方向选得越多称号越高），前面加上路线里最突出的另一种方向做定语。
// 同一级里重名时，再往前带一个方向，直到不重名。
function titleOf(dirs, i) {
  const d = DIR[dirs[i]];
  const times = dirs.slice(0, i + 1).filter((x) => x === dirs[i]).length;
  return d.titles[Math.min(d.titles.length - 1, times - 1)];
}
function rawName(dirs, depth) {
  if (!dirs.length) return '';
  const last = titleOf(dirs, dirs.length - 1);
  const adjs = [];
  for (let i = dirs.length - 2; i >= 0 && adjs.length < depth; i--) {
    const a = DIR[dirs[i]].adj;
    if (dirs[i] !== dirs[dirs.length - 1] && !adjs.includes(a)) adjs.push(a);
  }
  return adjs.reverse().join('') + last;
}
const nameCache = new Map();
export function evoNodeName(car, branchIdx, path) {
  const dirs = evoDirsOf(car, branchIdx, path);
  if (!dirs.length) return '';
  const key = `${car.id}|${dirs.length}`;
  let table = nameCache.get(key);
  if (!table) {
    // 这一级所有节点一起起名，保证同一级不重名
    table = new Map();
    const level = dirs.length;
    const all = [];
    for (let b = 0; b < (car.branches?.length || 2); b++) {
      for (let m = 0; m < 2 ** level; m++) {
        const p = Array.from({ length: level }, (_, i) => (m >> (level - 1 - i)) & 1);
        all.push({ code: `${b}:${p.join('')}`, dirs: evoDirsOf(car, b, p) });
      }
    }
    for (const n of all) n.depth = 1;
    for (let round = 0; round < 6; round++) {
      const seen = new Map();
      for (const n of all) { const nm = rawName(n.dirs, n.depth); seen.set(nm, (seen.get(nm) || 0) + 1); }
      let clash = false;
      for (const n of all) if (seen.get(rawName(n.dirs, n.depth)) > 1) { n.depth += 1; clash = true; }
      if (!clash) break;
    }
    const used = new Map();
    for (const n of all) {
      let nm = rawName(n.dirs, n.depth);
      const k = (used.get(nm) || 0) + 1; used.set(nm, k);
      if (k > 1) nm += ['', '', '·二型', '·三型', '·四型', '·五型'][Math.min(5, k)] || `·${k}型`;
      table.set(n.code, nm);
    }
    nameCache.set(key, table);
  }
  const nm = table.get(`${branchIdx}:${path.join('')}`) || rawName(dirs, 2);
  // 3 级只有一个方向，名字只有两个字，带上车名才像一台车
  return nm.length <= 2 ? `${nm}${car.shortName || ''}` : nm;
}

// ---------------------------------------------------------------- 花费
// 3 级起每升一级：3 级的花费就是原来 T3 的花费（同样的时间点拿到）；往后每级废铁、军工芯片、变异晶核都往上涨，
// 还要开到一定里程——9 级要到一局的后段才够得着。
export const EVO_KM_GATE = { 3: 0, 4: 160, 5: 280, 6: 400, 7: 540, 8: 680, 9: 820 };
export function evoCost(car, level) {
  const t3 = car?.t3Upgrade || { scrapCost: 60, chipCost: 2, crystalCost: 2 };
  const n = level - 3;
  return {
    scrap: Math.round((t3.scrapCost || 60) * (1 + 0.25 * n)),
    chips: (t3.chipCost || 0) + n,
    crystals: (t3.crystalCost || 0) + Math.max(0, n - 1),
    km: EVO_KM_GATE[level] ?? 0,
  };
}

// 路线上所有方向的部件（去重，按选上的先后）和最终车漆
export function evoLook(dirs) {
  const parts = [];
  for (const id of dirs) { const p = DIR[id]?.part; if (p && !parts.includes(p)) parts.push(p); }
  const paint = dirs.length ? DIR[dirs[dirs.length - 1]].paint : null;
  return { parts, paint };
}

/** 在现有路线上再选某个方向，实际多出来什么（界面二选一用；不含两边都一样的底盘加固） */
export function evoChoiceDelta(car, dirs, dirId) {
  const fake = { ...car, t3Upgrade: { bonus: {} } };
  const a = evoBonus(fake, dirs), b = evoBonus(fake, dirs.concat(dirId));
  const out = { counter: {}, weapons: b.weapons.filter((w) => !a.weapons.includes(w)) };
  for (const k of Object.keys(b)) {
    if (k === 'counter' || k === 'weapons') continue;
    if (typeof b[k] === 'boolean') out[k] = b[k] && !a[k];
    else out[k] = Math.round((b[k] - (a[k] || 0)) * 1000) / 1000;
  }
  for (const [f, v] of Object.entries(b.counter)) { const d = v - (a.counter[f] || 0); if (d > 0.001) out.counter[f] = d; }
  // 车上本来就能开火了，再选一门炮不算「车上能开火」
  if (a.weapons.length && out.weapons.length) out.weapons = [];
  return out;
}
/** 升到下一级时底盘加固多给的（两个选项都一样） */
export function evoBaseDelta(car, levelNow) {
  const base = car?.t3Upgrade?.bonus || { maxArmor: 80, attack: 60 };
  const d = (EVO_BASE_SHARE[levelNow + 1] || 0) - (EVO_BASE_SHARE[levelNow] || 0);
  return { maxArmor: Math.round((base.maxArmor || 0) * d), attack: Math.round((base.attack || 0) * d) };
}
