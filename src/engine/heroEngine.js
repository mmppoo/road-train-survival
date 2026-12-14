// 人物、下车打怪、路边遭遇、物资与抽卡的规则。
// 数据在 src/data/heroItems.js；这里只依赖 gameEngine 的车况和难度配置（单向依赖，不回引）。
import { seasonOfDay } from './seasons.js?v=136';
import {
  HERO_BASE, HERO_PER_LEVEL, heroXpNeed, HERO_WEAPONS, HERO_COATS, CONSUMABLES, BEDDING,
  CAR_STAR_MAX, carShardsNeed, PIXEL_CAR_UNLOCK_SHARDS, SUPPLY_POOLS, ROAD_MONSTERS, MIMIC_CHANCE,
  ROADSIDE_SHOPS, ENCOUNTER_RATES, HERO_PERKS,
} from '../data/heroItems.js?v=136';
import { VEHICLE_CATALOG, HIGHWAY_ZONES } from '../data/catalog.js?v=136';
import { computeVehicleStats, runAscConfig, evoState } from './gameEngine.js?v=136';

const PIXEL_IDS = ['px_neon', 'px_mecha', 'px_bus', 'px_hover'];
const RARITY_ORDER = ['blue', 'purple', 'gold', 'red'];
const RARITY_NAME = { blue: '精良', purple: '史诗', gold: '传说', red: '神话' };

export function itemDef(id) {
  return CONSUMABLES.find((c) => c.id === id) || BEDDING.find((b) => b.id === id)
    || HERO_WEAPONS.find((w) => w.id === id) || HERO_COATS.find((c) => c.id === id) || null;
}
function zoneIndex(km = 0) {
  const i = HIGHWAY_ZONES.findIndex((z) => km < z.kmEnd);
  return i < 0 ? HIGHWAY_ZONES.length - 1 : i;
}
function carName(id) {
  const c = VEHICLE_CATALOG.find((x) => x.id === id);
  return c ? c.shortName : id;
}

// ================= 人物 =================
export function ensureHeroMeta(meta) {
  if (!meta.hero || typeof meta.hero !== 'object') meta.hero = {};
  const h = meta.hero;
  h.lv = Math.max(1, Math.floor(Number(h.lv) || 1));
  h.xp = Math.max(0, Number(h.xp) || 0);
  h.weapons = { crowbar: 1, ...(h.weapons || {}) };
  h.coats = { cotton: 1, ...(h.coats || {}) };
  if (!h.weapons[h.weapon]) h.weapon = 'crowbar';
  if (!h.coats[h.coat]) h.coat = 'cotton';
  h.fights = Math.max(0, Number(h.fights) || 0);
  h.wins = Math.max(0, Number(h.wins) || 0);
  if (!meta.stash || typeof meta.stash !== 'object') meta.stash = {};
  if (!meta.bedding || typeof meta.bedding !== 'object') meta.bedding = {};
  if (!Array.isArray(meta.beddingLaid)) meta.beddingLaid = [];
  meta.beddingLaid = meta.beddingLaid.filter((id) => (meta.bedding[id] || 0) > 0);
  if (!meta.carShards || typeof meta.carShards !== 'object') meta.carShards = {};
  if (!meta.carStars || typeof meta.carStars !== 'object') meta.carStars = {};
  meta.tickets = Math.max(0, Number(meta.tickets) || 0);
  if (!meta.supplyPity || typeof meta.supplyPity !== 'object') meta.supplyPity = {};
  return h;
}

export function heroStats(meta, run = null) {
  const h = ensureHeroMeta(meta);
  const w = HERO_WEAPONS.find((x) => x.id === h.weapon) || HERO_WEAPONS[0];
  const c = HERO_COATS.find((x) => x.id === h.coat) || HERO_COATS[0];
  const wStar = h.weapons[w.id] || 1;
  const cStar = h.coats[c.id] || 1;
  const lv = h.lv;
  // 进化树「医疗」「民兵」「猎手」：人物下车打怪的血量、攻击
  const evo = run && run.t3Unlocked ? evoState(run).bonus : null;
  const maxHp = Math.round(HERO_BASE.hp + HERO_PER_LEVEL.hp * (lv - 1) + c.hp * (1 + 0.1 * (cStar - 1)) + (evo?.heroHp || 0));
  const atk = Math.round((HERO_BASE.atk + HERO_PER_LEVEL.atk * (lv - 1) + w.atk * (1 + 0.12 * (wStar - 1)) + (evo?.heroAtk || 0)) * 10) / 10;
  const def = Math.round((HERO_PER_LEVEL.def * (lv - 1) + c.def * (1 + 0.1 * (cStar - 1))) * 10) / 10;
  return {
    lv, maxHp, atk, def,
    crit: HERO_BASE.crit + w.crit,
    critMult: HERO_BASE.critMult,
    speed: w.speed,
    poise: w.poise,
    reach: !!w.reach,
    regen: c.regen || 0,
    weapon: w, coat: c, wStar, cStar,
    perks: HERO_PERKS.filter((p) => lv >= p.lv).map((p) => p.id),
    hp: run && Number.isFinite(run.heroHp) ? Math.min(maxHp, run.heroHp) : maxHp,
  };
}

export function gainHeroXp(meta, xp) {
  const h = ensureHeroMeta(meta);
  h.xp += Math.max(0, Math.round(xp));
  let ups = 0;
  while (h.xp >= heroXpNeed(h.lv)) {
    h.xp -= heroXpNeed(h.lv);
    h.lv += 1;
    ups++;
  }
  return ups;
}

export function equipHeroGear(meta, kind, id) {
  const h = ensureHeroMeta(meta);
  if (kind === 'weapon') {
    if (!h.weapons[id]) return { ok: false, msg: '还没有这件武器' };
    h.weapon = id;
  } else {
    if (!h.coats[id]) return { ok: false, msg: '还没有这件外衣' };
    h.coat = id;
  }
  return { ok: true, msg: `已换上【${itemDef(id)?.name || id}】` };
}

/** 发一件武器/外衣：没有就解锁，有了就升星（最多 5 星，满星折成物资券） */
export function grantGear(meta, kind, id) {
  const h = ensureHeroMeta(meta);
  const bag = kind === 'weapon' ? h.weapons : h.coats;
  const def = itemDef(id);
  if (!bag[id]) { bag[id] = 1; return { isNew: true, text: `获得新${kind === 'weapon' ? '武器' : '外衣'}【${def.name}】` }; }
  if (bag[id] < 5) { bag[id] += 1; return { isNew: false, text: `【${def.name}】升到 ${bag[id]} 星` }; }
  meta.tickets += 1;
  return { isNew: false, text: `【${def.name}】已满星，折成物资券 +1` };
}

/** 每开一段路，人物恢复一部分体力 */
export function regenHeroHp(run, meta, frac = 0.25) {
  const st = heroStats(meta, run);
  run.heroHp = Math.min(st.maxHp, Math.round(st.hp + st.maxHp * frac));
  return run.heroHp;
}

// ================= 床被、星级、保暖（供车况计算调用） =================
export function beddingSlots(run) {
  const car = VEHICLE_CATALOG.find((c) => c.id === run?.carId);
  const cat = car?.category || '';
  const id = car?.id || '';
  if (['bicycle', 'ebike'].includes(id)) return 1;
  if (id === 'tricycle') return 2;
  if (cat === 'heavy' || ['rv', 'truck', 'crawler', 'armored_van', 'px_bus', 'px_mecha'].includes(id)) return 4;
  return 3;
}
/** 车里铺着的床被、身上的外衣、吃过的热食加起来的保暖（最多 +14℃），以及每天士气、油耗增加 */
export function comfortBonus(run, meta) {
  if (!meta || !run) return { warm: 0, moraleDaily: 0, fuelBurnPct: 0, laid: [] };
  ensureHeroMeta(meta);
  const laid = meta.beddingLaid.slice(0, beddingSlots(run)).map((id) => BEDDING.find((b) => b.id === id)).filter(Boolean);
  let warm = laid.reduce((a, b) => a + (b.warm || 0), 0);
  const moraleDaily = laid.reduce((a, b) => a + (b.moraleDaily || 0), 0);
  const fuelBurnPct = laid.reduce((a, b) => a + (b.fuelBurn || 0), 0);
  const coat = HERO_COATS.find((c) => c.id === meta.hero.coat);
  warm += coat?.warm || 0;
  if (run.warmBuff && (run.warmBuff.untilDay || 0) >= (run.day || 0)) warm += run.warmBuff.warm || 0;
  return { warm: Math.min(14, warm), moraleDaily, fuelBurnPct, laid: laid.map((b) => b.id) };
}
export function carStarMult(run, meta) {
  const star = Math.min(CAR_STAR_MAX, Number(meta?.carStars?.[run?.carId]) || 0);
  return 1 + 0.06 * star;
}

export function layBedding(meta, run, id) {
  ensureHeroMeta(meta);
  if (!(meta.bedding[id] > 0)) return { ok: false, msg: '还没有这件寝具' };
  if (meta.beddingLaid.includes(id)) {
    meta.beddingLaid = meta.beddingLaid.filter((x) => x !== id);
    if (run) run.beddingView = meta.beddingLaid.slice(0, beddingSlots(run));
    return { ok: true, msg: `收起了【${itemDef(id).name}】` };
  }
  const slots = beddingSlots(run);
  if (meta.beddingLaid.length >= slots) return { ok: false, msg: `这台车里只铺得下 ${slots} 件，先收起一件` };
  meta.beddingLaid.push(id);
  if (run) run.beddingView = meta.beddingLaid.slice(0, slots);
  return { ok: true, msg: `把【${itemDef(id).name}】铺进车里` };
}

// ================= 载具碎片 =================
export function grantCarShards(meta, carId, n) {
  ensureHeroMeta(meta);
  const notes = [];
  meta.carShards[carId] = (meta.carShards[carId] || 0) + n;
  const isPixel = PIXEL_IDS.includes(carId);
  if (isPixel && !(meta.unlockedCars || []).includes(carId)) {
    if (meta.carShards[carId] >= PIXEL_CAR_UNLOCK_SHARDS) {
      meta.carShards[carId] -= PIXEL_CAR_UNLOCK_SHARDS;
      if (!Array.isArray(meta.unlockedCars)) meta.unlockedCars = [];
      meta.unlockedCars.push(carId);
      notes.push(`像素特色车【${carName(carId)}】碎片集齐，解锁提车资格！`);
    }
    return notes;
  }
  let star = meta.carStars[carId] || 0;
  while (star < CAR_STAR_MAX && meta.carShards[carId] >= carShardsNeed(star)) {
    meta.carShards[carId] -= carShardsNeed(star);
    star += 1;
    notes.push(`【${carName(carId)}】升到 ${star} 星（战力、车甲上限 +${star * 6}%）`);
  }
  meta.carStars[carId] = star;
  return notes;
}
function randomCarId(rnd, pixel = false) {
  const pool = pixel ? PIXEL_IDS.filter((id) => VEHICLE_CATALOG.some((c) => c.id === id)) : VEHICLE_CATALOG.filter((c) => !PIXEL_IDS.includes(c.id)).map((c) => c.id);
  return pool[Math.floor(rnd() * pool.length)] || 'wuling';
}

// ================= 消耗品 =================
export function addStash(meta, id, n = 1) {
  ensureHeroMeta(meta);
  meta.stash[id] = (meta.stash[id] || 0) + n;
}
/** 吃/用一件消耗品。fight 不为空时在打架中用（回人物血、清冻伤、上肾上腺素） */
export function useConsumable(run, meta, id, fight = null) {
  ensureHeroMeta(meta);
  const d = CONSUMABLES.find((c) => c.id === id);
  if (!d) return { ok: false, msg: '没有这种东西' };
  if (!(meta.stash[id] > 0)) return { ok: false, msg: `背包里没有【${d.name}】` };
  if (fight && !d.heal && !d.adrenaline && !d.cleanse) return { ok: false, msg: `打架时吃不了【${d.name}】` };
  meta.stash[id] -= 1;
  if (meta.stash[id] <= 0) delete meta.stash[id];
  const notes = [];
  if (d.food && run) { run.food = (run.food || 0) + d.food; notes.push(`口粮 +${d.food}`); }
  if (d.morale && run) { run.morale = Math.min(100, (run.morale || 0) + d.morale); notes.push(`士气 +${d.morale}`); }
  if (d.med && run) { run.med = (run.med || 0) + d.med; notes.push(`药品 +${d.med}`); }
  if (d.warm && run) { run.warmBuff = { warm: Math.max(d.warm, run.warmBuff?.untilDay >= run.day ? run.warmBuff.warm : 0), untilDay: (run.day || 0) + (d.warmDays || 1) - 1 }; notes.push(`车里 +${d.warm}℃`); }
  if (d.cool && run) { run.coolBuff = { cool: Math.max(d.cool, run.coolBuff?.untilDay >= run.day ? run.coolBuff.cool : 0), untilDay: (run.day || 0) + (d.coolDays || 1) - 1 }; notes.push(`隔热冷却 +${d.cool}（${d.coolDays || 1} 天）`); }
  if (d.heal) {
    if (fight) {
      fight.hero.hp = Math.min(fight.hero.maxHp, fight.hero.hp + d.heal);
      fight.events.push({ type: 'heal', amount: d.heal });
    } else if (run) {
      const st = heroStats(meta, run);
      run.heroHp = Math.min(st.maxHp, st.hp + d.heal);
    }
    notes.push(`人物回血 ${d.heal}`);
  }
  if (d.cleanse && fight) fight.hero.chill = 0;
  if (d.adrenaline && fight) { fight.hero.adrenaline = true; notes.push('倒地能再爬起一次'); }
  return { ok: true, msg: `用了【${d.name}】：${notes.join('，')}` };
}

// ================= 下车打怪 =================
export function monsterDef(id) {
  return ROAD_MONSTERS.find((m) => m.id === id);
}
export function scaledMonster(run, id) {
  const def = monsterDef(id) || ROAD_MONSTERS[0];
  const zi = zoneIndex(run?.km || 0);
  const asc = Math.sqrt(runAscConfig(run || {}).enemyMult || 1);
  const endless = run?.endlessMode ? 1 + (run.endlessRing || 0) * 0.15 : 1;
  const k = asc * endless;
  return {
    ...def,
    hp: Math.round(def.hp * 4 * (1 + 0.75 * zi) * k), // 打一架约 15～30 秒
    atk: Math.round(def.atk * 1.3 * (1 + 0.8 * zi) * k),
    poise: Math.round(def.poise * 4 * (1 + 0.75 * zi)),
    xp: Math.round(def.xp * (1 + 0.35 * zi)),
    zi,
  };
}

const HERO_ACT = { attack: 0.36, dodge: 0.42, skill: 0.8, hit: 0.3, item: 0.5 };
const SKILL_CD = 10;
const STRIKE_T = 0.3;

/** 开一场下车打怪。opts.sneak=true 表示先手偷袭（怪物少 20% 血） */
export function createFootFight(run, meta, monsterId, opts = {}) {
  const st = heroStats(meta, run);
  const m = scaledMonster(run, monsterId);
  const perks = new Set(st.perks);
  const hp = Math.round(m.hp * (opts.sneak ? 0.8 : 1) * (perks.has('p_ambush') ? 0.9 : 1));
  return {
    monsterId: m.id, model: m.model, name: m.name, fromChest: !!opts.fromChest,
    time: 0,
    hero: { hp: Math.max(1, st.hp), maxHp: st.maxHp, atk: st.atk, def: st.def, crit: st.crit, critMult: st.critMult, speed: st.speed, poiseMult: st.poise, reach: st.reach, regen: st.regen,
      state: 'exit', t: 0, combo: 0, comboWindow: 0, iframe: 0, dodgeAt: -9, dodgeDir: 0, skillCd: 0, critBuff: 0, adrenaline: perks.has('p_iron'), chill: 0, pendingHit: 0, weapon: st.weapon.id, coat: st.coat.id,
      dodgeBonus: perks.has('p_window') ? 0.08 : 0, skillCdMax: perks.has('p_skill') ? 7 : SKILL_CD, finishMult: perks.has('p_finish') ? 1.4 : 1, armorK: perks.has('p_iron') ? 0.85 : 1 },
    monster: { hp, maxHp: m.hp, atk: m.atk, windup: m.windup, recover: m.recover, poiseMax: m.poise, poise: m.poise, pattern: m.pattern, xp: m.xp, faction: m.faction,
      state: 'walk', t: 0, idleFor: 1.4, strikes: 0, projectile: -1 },
    events: [],
    result: null,
    stats: { perfect: 0, hits: 0, taken: 0, interrupts: 0 },
  };
}

function heroDamage(f, mult, rnd) {
  const h = f.hero;
  let crit = rnd() < h.crit;
  if (h.critBuff > 0) { crit = true; h.critBuff -= 1; }
  const dmg = Math.max(1, Math.round(h.atk * mult * (crit ? h.critMult : 1) * (0.92 + rnd() * 0.16)));
  return { dmg, crit };
}
function dealToMonster(f, mult, poiseMult, rnd, heavy = false) {
  const m = f.monster;
  if (m.state === 'die' || f.result) return;
  let k = mult;
  if (m.state === 'recover') k *= 1.5;              // 打破绽
  if (m.state === 'windup' && f.hero.reach) k *= 1.3; // 长矛：蓄力中够得着
  const { dmg, crit } = heroDamage(f, k, rnd);
  m.hp = Math.max(0, m.hp - dmg);
  f.stats.hits += 1;
  f.events.push({ type: 'monsterHit', dmg, crit });
  // 破防：蓄力中被打满破防值就被打断
  m.poise -= dmg * poiseMult * f.hero.poiseMult;
  if (m.hp <= 0) {
    m.state = 'die'; m.t = 0;
    f.events.push({ type: 'kill' });
    return;
  }
  if (m.poise <= 0) {
    m.poise = m.poiseMax;
    if (m.state === 'windup') {
      m.state = 'recover'; m.t = 0;
      f.stats.interrupts += 1;
      f.events.push({ type: 'interrupt' });
      return;
    }
  }
  // 只有重击（第三段、大招）能打出受击硬直，且 2.5 秒内只能硬直一次，防止连击把怪物锁死
  if (heavy && m.state === 'idle' && (m.flinchCd || 0) <= 0) { m.state = 'hit'; m.t = 0; m.flinchCd = 2.5; }
}
function strikeHero(f) {
  const h = f.hero;
  const m = f.monster;
  const window = (m.pattern === 'sweep' ? 0.3 : 0.45) + (h.dodgeBonus || 0);
  const dodged = h.iframe > 0 && (f.time - h.dodgeAt) <= window + 0.05;
  if (dodged) {
    const perfect = (f.time - h.dodgeAt) <= 0.3 + (h.dodgeBonus || 0);
    f.events.push({ type: perfect ? 'perfect' : 'dodged' });
    if (perfect) { h.critBuff = 2; f.stats.perfect += 1; }
    return;
  }
  const raw = m.atk * (m.pattern === 'sweep' ? 1.15 : 1);
  const dmg = Math.max(1, Math.round(raw * (1 - h.def / (h.def + 40)) * (h.armorK || 1)));
  h.hp -= dmg;
  f.stats.taken += dmg;
  f.events.push({ type: 'heroHit', dmg });
  if (m.faction === 'eldritch' || m.pattern === 'spit') h.chill = Math.min(3, h.chill + 1.2); // 冻伤/腐蚀：动作变慢
  if (h.hp <= 0) {
    if (h.adrenaline) {
      h.adrenaline = false;
      h.hp = Math.round(h.maxHp * 0.4);
      f.events.push({ type: 'revive' });
      return;
    }
    h.hp = 0; h.state = 'down'; h.t = 0;
    f.result = 'lose';
    return;
  }
  h.state = 'hit'; h.t = 0; h.combo = 0; h.comboWindow = 0;
}

/** 玩家操作：attack / dodgeL / dodgeR / skill。忙的时候按无效（返回 false） */
export function footFightInput(f, action) {
  const h = f.hero;
  if (f.result || h.state === 'down' || h.state === 'exit') return false;
  const slow = 1 + h.chill * 0.12;
  const busy = ['hit', 'skill', 'dodgeL', 'dodgeR', 'item'].includes(h.state) || (h.state.startsWith('attack') && h.t < HERO_ACT.attack * h.speed * slow * 0.7);
  if (action === 'dodgeL' || action === 'dodgeR') {
    if (['dodgeL', 'dodgeR', 'skill'].includes(h.state)) return false;
    h.state = action; h.t = 0; h.iframe = 0.45 + (h.dodgeBonus || 0); h.dodgeAt = f.time; h.combo = 0; h.comboWindow = 0;
    return true;
  }
  if (busy) return false;
  if (action === 'attack') {
    h.combo = h.comboWindow > 0 ? (h.combo % 3) + 1 : 1;
    h.state = `attack${h.combo}`; h.t = 0; h.pendingHit = 1;
    return true;
  }
  if (action === 'skill') {
    if (h.skillCd > 0) return false;
    h.state = 'skill'; h.t = 0; h.pendingHit = 1; h.skillCd = h.skillCdMax || SKILL_CD;
    return true;
  }
  return false;
}

/** 推进 dt 秒。rnd 可注入，测试用。 */
export function stepFootFight(f, dt, rnd = Math.random) {
  if (!f || f.result === 'win' || f.result === 'lose' || f.result === 'fled') {
    if (f) { f.hero.t += dt; f.monster.t += dt; }
    return f;
  }
  f.time += dt;
  const h = f.hero;
  const m = f.monster;
  const slow = 1 + h.chill * 0.12;
  h.t += dt; m.t += dt;
  m.flinchCd = Math.max(0, (m.flinchCd || 0) - dt);
  h.iframe = Math.max(0, h.iframe - dt);
  h.skillCd = Math.max(0, h.skillCd - dt);
  h.comboWindow = Math.max(0, h.comboWindow - dt);
  h.chill = Math.max(0, h.chill - dt * 0.25);
  if (h.regen) h.hp = Math.min(h.maxHp, h.hp + h.regen * dt);

  // 人物动作
  if (h.state === 'exit' && h.t >= 0.5) { h.state = 'idle'; h.t = 0; }
  else if (h.state.startsWith('attack')) {
    const dur = HERO_ACT.attack * h.speed * slow;
    if (h.pendingHit && h.t >= dur * 0.45) {
      h.pendingHit = 0;
      const third = h.combo === 3;
      const chainsaw = third && h.weapon === 'chainsaw';
      if (chainsaw) { for (let i = 0; i < 3; i++) dealToMonster(f, 0.75, 1.2, rnd, i === 2); }
      else dealToMonster(f, third ? 1.8 * (h.finishMult || 1) : 1, third ? 1.6 : 1, rnd, third);
    }
    if (h.t >= dur) { h.state = 'idle'; h.t = 0; h.comboWindow = 0.55; }
  } else if (h.state === 'skill') {
    if (h.pendingHit && h.t >= HERO_ACT.skill * 0.6) {
      h.pendingHit = 0;
      dealToMonster(f, h.weapon === 'shotgun' ? 8 : 4, 3, rnd, true);
    }
    if (h.t >= HERO_ACT.skill) { h.state = 'idle'; h.t = 0; }
  } else if ((h.state === 'dodgeL' || h.state === 'dodgeR') && h.t >= HERO_ACT.dodge * slow) { h.state = 'idle'; h.t = 0; }
  else if (h.state === 'hit' && h.t >= HERO_ACT.hit) { h.state = 'idle'; h.t = 0; }
  else if (h.state === 'item' && h.t >= HERO_ACT.item) { h.state = 'idle'; h.t = 0; }

  // 怪物
  if (m.state === 'die') {
    if (m.t >= 1.2 && !f.result) { f.result = 'win'; h.state = 'victory'; h.t = 0; }
    return f;
  }
  if (m.state === 'walk' && m.t >= 1.4) { m.state = 'idle'; m.t = 0; m.idleFor = 0.5 + rnd() * 0.6; }
  else if (m.state === 'idle' && m.t >= m.idleFor) { m.state = 'windup'; m.t = 0; m.strikes = 0; }
  else if (m.state === 'hit' && m.t >= 0.35) { m.state = 'idle'; m.t = 0; m.idleFor = 0.4 + rnd() * 0.4; }
  else if (m.state === 'windup') {
    const wind = m.strikes > 0 ? 0.4 : m.windup;
    if (m.t >= wind) {
      m.state = 'strike'; m.t = 0;
      if (m.pattern === 'spit') m.projectile = 0.45; // 酸液飞过来要 0.45 秒
      else strikeHero(f);
    }
  } else if (m.state === 'strike') {
    if (m.projectile >= 0) {
      m.projectile -= dt;
      if (m.projectile < 0) strikeHero(f);
    }
    if (m.t >= STRIKE_T + (m.pattern === 'spit' ? 0.45 : 0)) {
      m.strikes += 1;
      if (m.pattern === 'double' && m.strikes < 2 && !f.result) { m.state = 'windup'; m.t = 0; }
      else { m.state = 'recover'; m.t = 0; }
    }
  } else if (m.state === 'recover' && m.t >= m.recover) {
    m.state = 'idle'; m.t = 0; m.idleFor = 0.6 + rnd() * 0.9;
  }
  return f;
}

/** 打架中用消耗品 */
export function footFightUseItem(run, meta, f, id) {
  if (f.result || ['down', 'skill', 'exit'].includes(f.hero.state)) return { ok: false, msg: '现在腾不出手' };
  const r = useConsumable(run, meta, id, f);
  if (r.ok) { f.hero.state = 'item'; f.hero.t = 0; }
  return r;
}

/** 托管 / 机器人的出手逻辑：skill 越高越会闪 */
export function autoFootInput(f, skill = 0.6, rnd = Math.random) {
  const h = f.hero;
  const m = f.monster;
  if (f.result) return;
  const wind = m.strikes > 0 ? 0.4 : m.windup;
  const danger = (m.state === 'windup' && wind - m.t < 0.22) || (m.state === 'strike' && m.projectile > 0 && m.projectile < 0.22);
  if (danger) {
    if (f._decided !== `${m.state}${m.strikes}${Math.floor(f.time)}`) {
      f._decided = `${m.state}${m.strikes}${Math.floor(f.time)}`;
      if (rnd() < skill) footFightInput(f, rnd() < 0.5 ? 'dodgeL' : 'dodgeR');
    }
    return;
  }
  if (m.state === 'recover' && h.skillCd <= 0) { footFightInput(f, 'skill'); return; }
  if (m.state !== 'windup' || m.t < 0.2 || skill < 0.5) footFightInput(f, 'attack');
}

/** 一口气算完一场（托管、测试、机器人用）。返回打完的 fight */
export function autoResolveFootFight(run, meta, monsterId, { skill = 0.55, rnd = Math.random, sneak = false, fromChest = false } = {}) {
  const f = createFootFight(run, meta, monsterId, { sneak, fromChest });
  const dt = 0.05;
  for (let i = 0; i < 3600 && !f.result; i++) {
    autoFootInput(f, skill, rnd);
    stepFootFight(f, dt, rnd);
    f.events.length = 0;
  }
  if (!f.result) f.result = 'lose';
  return f;
}

/** 打完结算：赢了拿战利品和经验；输了被拖回车上，怪物顺手啃车 */
export function settleFootFight(run, meta, f, rnd = Math.random) {
  const h = ensureHeroMeta(meta);
  h.fights += 1;
  const m = scaledMonster(run, f.monsterId);
  const lines = [];
  if (f.result === 'win') {
    h.wins += 1;
    const zoneK = 1 + 0.5 * m.zi;
    const loot = {};
    for (const [k, v] of Object.entries(m.loot || {})) loot[k] = Math.max(1, Math.round(v * (k === 'tickets' ? 1 : zoneK)));
    for (const [k, v] of Object.entries(loot)) {
      if (k === 'tickets') meta.tickets += v;
      else run[k] = (run[k] || 0) + v;
    }
    const names = { food: '口粮', bioCrystals: '晶核', scrap: '废铁', fuel: '柴油', goldLoot: '黄金', techChips: '芯片', tickets: '物资券' };
    lines.push(`打倒【${m.name}】：${Object.entries(loot).map(([k, v]) => `${names[k] || k} +${v}`).join('、')}`);
    if (rnd() < 0.2) { meta.tickets += 1; lines.push('翻出一张物资券'); }
    if (rnd() < 0.35) {
      const pool = CONSUMABLES.filter((c) => c.rarity === 'blue' || (c.rarity === 'purple' && rnd() < 0.4));
      const it = pool[Math.floor(rnd() * pool.length)];
      addStash(meta, it.id, 1);
      lines.push(`捡到【${it.name}】`);
    }
    const bonusXp = f.stats.perfect * 3 + f.stats.interrupts * 4;
    const ups = gainHeroXp(meta, m.xp + bonusXp);
    lines.push(`人物经验 +${m.xp + bonusXp}${ups ? `，升到 ${h.lv} 级！` : ''}`);
    run.heroHp = Math.max(1, Math.round(f.hero.hp));
  } else {
    const st = computeVehicleStats(run, meta);
    const carDmg = Math.min(Math.round(st.maxArmor * 0.25), Math.round(m.atk * 2));
    run.armor = Math.max(1, (run.armor || 0) - carDmg);
    run.morale = Math.max(0, (run.morale || 0) - 8);
    run.heroHp = Math.round(heroStats(meta, run).maxHp * 0.3);
    lines.push(f.result === 'fled'
      ? `逃回车上，【${m.name}】追着啃了几口：车甲 -${carDmg}，士气 -8`
      : `被【${m.name}】打倒，同伴把你拖回车上：车甲 -${carDmg}，士气 -8`);
    gainHeroXp(meta, Math.round(m.xp * 0.25));
  }
  return { ok: true, text: lines.join('；') };
}

/** 不下车，开车直接撞过去：车越强越轻松；两轮车撞不死，还伤得更重 */
export function ramRoadMonster(run, meta, monsterId) {
  const m = scaledMonster(run, monsterId);
  const st = computeVehicleStats(run, meta);
  const car = VEHICLE_CATALOG.find((c) => c.id === run.carId);
  const two = ['bicycle', 'ebike'].includes(car?.id);
  const body = m.hp / 4; // 体格（下车打时血量是它的 4 倍，那是按人的力气算的）
  const ratio = Math.max(0.12, Math.min(3, (body * 1.1) / Math.max(1, st.combatPower)));
  const dmg = Math.max(1, Math.round(m.atk * 2.2 * ratio * (two ? 2 : 1)));
  run.armor = Math.max(1, (run.armor || 0) - dmg);
  const kill = !two && st.combatPower >= body * 1.1;
  const lines = [`开车撞向【${m.name}】：车甲 -${dmg}`];
  if (kill) {
    const zoneK = 1 + 0.5 * m.zi;
    const names = { food: '口粮', bioCrystals: '晶核', scrap: '废铁', fuel: '柴油', goldLoot: '黄金', techChips: '芯片' };
    const got = [];
    for (const [k, v] of Object.entries(m.loot || {})) {
      if (k === 'tickets') continue;
      const q = Math.max(1, Math.round(v * zoneK * 0.5));
      run[k] = (run[k] || 0) + q;
      got.push(`${names[k] || k} +${q}`);
    }
    lines.push(`撞死了，捡回一半战利品：${got.join('、')}`);
  } else {
    lines.push(two ? '两轮车撞不动它，只能硬冲过去' : '车不够硬，它被撞飞后逃进了雪里');
  }
  return { ok: true, kill, dmg, text: lines.join('；') };
}

/** 绕开：多烧油、多花时间 */
export function avoidRoadMonster(run) {
  const fuel = Math.min(run.fuel || 0, 4);
  run.fuel = (run.fuel || 0) - fuel;
  return { ok: true, text: `绕小路避开，多烧了 ${fuel}L 柴油` };
}

// ================= 宝箱 =================
/** 打开路边的箱子：可能是宝箱怪。probe=true 表示先用武器远远撬开（是宝箱怪就先手偷袭，但普通箱子里易碎的东西可能被撬坏） */
export function openRoadChest(run, meta, { probe = false, rnd = Math.random } = {}) {
  ensureHeroMeta(meta);
  if (rnd() < MIMIC_CHANCE) {
    return { mimic: true, sneak: probe, text: probe ? '撬棍刚碰到箱盖，箱子自己张开了嘴——是宝箱怪！好在你离得远，先手一击。' : '箱盖一掀开，里面是一圈牙——宝箱怪！' };
  }
  const zi = zoneIndex(run.km || 0);
  const k = 1 + 0.5 * zi;
  const got = [];
  const sc = Math.round((6 + rnd() * 10) * k); run.scrap = (run.scrap || 0) + sc; got.push(`废铁 +${sc}`);
  if (rnd() < 0.5) { const fu = Math.round((4 + rnd() * 8) * k); run.fuel = (run.fuel || 0) + fu; got.push(`柴油 +${fu}`); }
  if (rnd() < 0.3) { meta.tickets += 1; got.push('物资券 +1'); }
  if (rnd() < (probe ? 0.3 : 0.45)) {
    const pool = CONSUMABLES.filter((c) => c.rarity !== 'red');
    const it = pool[Math.floor(rnd() * pool.length)];
    addStash(meta, it.id, 1); got.push(`【${it.name}】`);
  }
  if (rnd() < 0.15) {
    const cid = rnd() < 0.15 ? randomCarId(rnd, true) : run.carId;
    const notes = grantCarShards(meta, cid, 2);
    got.push(`${carName(cid)}碎片 ×2`, ...notes);
  }
  return { mimic: false, text: `箱子里有：${got.join('、')}` };
}

// ================= 路边摊 =================
function offerFromKey(key) {
  if (key.startsWith('coat:')) {
    const id = key.slice(5);
    return id === 'random' ? { kind: 'coatRandom', label: '随机防寒衣', rarity: 'gold', desc: '随机一件外衣（有了就升星）' } : { kind: 'coat', id, label: itemDef(id).name, rarity: itemDef(id).rarity, desc: itemDef(id).desc };
  }
  if (key.startsWith('w:')) {
    const id = key.slice(2);
    return id === 'random' ? { kind: 'weaponRandom', label: '随机武器', rarity: 'gold', desc: '随机一件武器（有了就升星）' } : { kind: 'weapon', id, label: itemDef(id).name, rarity: itemDef(id).rarity, desc: itemDef(id).desc };
  }
  if (key === 'shard:any') return { kind: 'shardAny', label: '随机载具碎片 ×3', rarity: 'purple', desc: '随机一台车的升星碎片' };
  if (key === 'shard:pixel') return { kind: 'shardPixel', label: '像素特色车碎片 ×3', rarity: 'gold', desc: '随机一台像素车的碎片，30 片解锁提车' };
  if (key === 'shard:current') return { kind: 'shardCur', label: '本车碎片 ×4', rarity: 'purple', desc: '正在开的这台车的升星碎片' };
  if (key === 'ticket') return { kind: 'ticket', n: 1, label: '物资券 ×1', rarity: 'purple', desc: '用来抽四个物资箱' };
  if (key === 'ticket3') return { kind: 'ticket', n: 3, label: '物资券 ×3', rarity: 'gold', desc: '用来抽四个物资箱' };
  if (key === 'it_autodrive') return { kind: 'runItem', id: 'it_autodrive', label: '自动驾驶卡', rarity: 'purple', desc: '一段路交给自动驾驶' };
  const d = itemDef(key);
  if (d && BEDDING.includes(d)) return { kind: 'bedding', id: key, label: d.name, rarity: d.rarity, desc: d.desc };
  return { kind: 'consumable', id: key, label: d?.name || key, rarity: d?.rarity || 'blue', desc: d?.desc || '' };
}
export function roadsideShopDef(id) {
  return ROADSIDE_SHOPS.find((s) => s.id === id);
}
function seasonNeed(run) {
  const sid = seasonOfDay(run?.day || 1, run?.phase).id;
  if (sid === 'summer') return ['c_icecore', 'c_frostlotus'];
  if (sid === 'winter') return ['c_suncore'];
  return null;
}
export function makeShopVisit(run, meta, shopId, rnd = Math.random) {
  const shop = roadsideShopDef(shopId) || ROADSIDE_SHOPS[0];
  const zi = zoneIndex(run.km || 0);
  const priceK = (1 + 0.25 * zi) * (runAscConfig(run).priceMult || 1);
  const pool = [...shop.stock];
  const offers = [];
  while (offers.length < 4 && pool.length) {
    const [key, currency, base] = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    const o = offerFromKey(key);
    offers.push({ ...o, key, currency, price: Math.max(1, Math.round(base * (currency === 'scrap' || currency === 'food' ? priceK : Math.sqrt(priceK)))), sold: false });
  }
  // 应季的货摆在最前：酷暑必有降温的玄物、寒冬必有取暖的玄物（这家摊子卖的话）
  const want = seasonNeed(run);
  if (want && !offers.some((x) => want.includes(x.key))) {
    const hit = shop.stock.find(([key]) => want.includes(key));
    if (hit && offers.length) {
      const [key, currency, base] = hit;
      offers[offers.length - 1] = { ...offerFromKey(key), key, currency, price: Math.max(1, Math.round(base * (currency === 'scrap' || currency === 'food' ? priceK : Math.sqrt(priceK)))), sold: false };
    }
  }
  return { shopId: shop.id, name: shop.name, desc: shop.desc, prop: shop.prop, merchant: shop.merchant, offers };
}
const CUR_NAME = { scrap: '废铁', goldLoot: '黄金', bioCrystals: '晶核', techChips: '芯片', food: '口粮' };
export function currencyName(c) { return CUR_NAME[c] || c; }
export function buyShopOffer(run, meta, visit, idx, rnd = Math.random) {
  ensureHeroMeta(meta);
  const o = visit?.offers?.[idx];
  if (!o || o.sold) return { ok: false, msg: '这件已经卖完了' };
  if ((run[o.currency] || 0) < o.price) return { ok: false, msg: `${currencyName(o.currency)}不够（要 ${o.price}，有 ${run[o.currency] || 0}）` };
  run[o.currency] -= o.price;
  o.sold = true;
  let text = '';
  if (o.kind === 'consumable') { addStash(meta, o.id, 1); text = `买下【${o.label}】，放进背包`; }
  else if (o.kind === 'bedding') { meta.bedding[o.id] = (meta.bedding[o.id] || 0) + 1; text = `买下【${o.label}】，可以在「人物」里铺进车`; }
  else if (o.kind === 'coat' || o.kind === 'weapon') text = grantGear(meta, o.kind, o.id).text;
  else if (o.kind === 'coatRandom') { const c = HERO_COATS[Math.floor(rnd() * HERO_COATS.length)]; text = grantGear(meta, 'coat', c.id).text; }
  else if (o.kind === 'weaponRandom') { const w = HERO_WEAPONS[Math.floor(rnd() * HERO_WEAPONS.length)]; text = grantGear(meta, 'weapon', w.id).text; }
  else if (o.kind === 'shardAny') { const cid = randomCarId(rnd); text = [`${carName(cid)}碎片 ×3`, ...grantCarShards(meta, cid, 3)].join('；'); }
  else if (o.kind === 'shardPixel') { const cid = randomCarId(rnd, true); text = [`${carName(cid)}碎片 ×3`, ...grantCarShards(meta, cid, 3)].join('；'); }
  else if (o.kind === 'shardCur') text = [`${carName(run.carId)}碎片 ×4`, ...grantCarShards(meta, run.carId, 4)].join('；');
  else if (o.kind === 'ticket') { meta.tickets += o.n; text = `物资券 +${o.n}`; }
  else if (o.kind === 'runItem') { run.items[o.id] = (run.items[o.id] || 0) + 1; text = `${o.label} +1`; }
  return { ok: true, msg: text };
}

// ================= 每段路的遭遇 =================
/** 发车时预先排好这段路会碰到什么（最多两件），at 是在这段路走到几成时出现 */
export function rollLegEncounters(run, meta, rnd = Math.random) {
  ensureHeroMeta(meta);
  const out = [];
  const zone = zoneIndex(run.km || 0) + 1;
  const pickMonster = () => {
    const pool = ROAD_MONSTERS.filter((m) => m.zones.includes(zone));
    return (pool[Math.floor(rnd() * pool.length)] || ROAD_MONSTERS[0]).id;
  };
  // 新手第一段路必碰一只怪，教会下车打怪
  if (meta.hero.fights === 0 && !run.heroTutorialDone) {
    run.heroTutorialDone = true;
    out.push({ kind: 'monster', id: pickMonster(), at: 0.35 });
    return out;
  }
  if (rnd() < ENCOUNTER_RATES.monster) out.push({ kind: 'monster', id: pickMonster(), at: 0.25 + rnd() * 0.25 });
  if (rnd() < ENCOUNTER_RATES.chest) out.push({ kind: 'chest', at: 0.3 + rnd() * 0.45 });
  if (rnd() < ENCOUNTER_RATES.shop) out.push({ kind: 'shop', id: ROADSIDE_SHOPS[Math.floor(rnd() * ROADSIDE_SHOPS.length)].id, at: 0.4 + rnd() * 0.4 });
  out.sort((a, b) => a.at - b.at);
  // 两件之间至少隔 0.2，最多两件
  const kept = [];
  for (const e of out) if (!kept.length || e.at - kept[kept.length - 1].at >= 0.2) kept.push(e);
  return kept.slice(0, 2);
}

// ================= 停车时下车走动 =================
// 每个停车点（按里程算，原地过夜也不重刷）只排一次：路边可能半埋着一只物资箱，可能有一只怪在附近游荡。
// 结果记进存档，刷新页面、反复上下车都不会重新刷。开箱走 openRoadChest、打怪走 createFootFight，掉落和路上碰到的完全一样。
export const ROAM_RATES = { chest: 0.5, prowler: 0.4 };
export function rollStopRoam(run, meta, rnd = Math.random) {
  ensureHeroMeta(meta);
  const key = `${run.km}|${run.endlessRing || 0}`;
  if (run.roamStop && run.roamStop.key === key) return run.roamStop;
  const zone = zoneIndex(run.km || 0) + 1;
  const pool = ROAD_MONSTERS.filter((m) => m.zones.includes(zone));
  run.roamStop = {
    key,
    chest: rnd() < ROAM_RATES.chest + (run.t3Unlocked ? evoState(run).bonus.roamChest || 0 : 0), chestDone: false,   // 进化树「侦察」：路边更常有箱子
    prowler: rnd() < ROAM_RATES.prowler ? (pool[Math.floor(rnd() * pool.length)] || ROAD_MONSTERS[0]).id : null, prowlerDone: false,
    side: rnd() < 0.5 ? -1 : 1,
  };
  return run.roamStop;
}

// ================= 四个物资箱抽卡 =================
function rollRarity(pool, pity, rnd) {
  if (pity.g >= pool.hardGold) return rnd() < 0.25 ? 'red' : 'gold';
  const r = rnd();
  let acc = 0;
  for (const rar of ['red', 'gold', 'purple', 'blue']) {
    acc += pool.rates[rar];
    if (r <= acc) return (pity.p >= pool.softPurple && rar === 'blue') ? 'purple' : rar;
  }
  return pity.p >= pool.softPurple ? 'purple' : 'blue';
}
function pickByRarity(list, rarity, rnd) {
  let idx = RARITY_ORDER.indexOf(rarity);
  while (idx >= 0) {
    const c = list.filter((x) => x.rarity === RARITY_ORDER[idx]);
    if (c.length) return c[Math.floor(rnd() * c.length)];
    idx -= 1;
  }
  return list[0];
}
function grantPoolDrop(meta, pool, rarity, run, rnd) {
  if (pool.id === 'pantry') {
    const it = pickByRarity(CONSUMABLES, rarity, rnd);
    const n = it.rarity === 'blue' ? 2 : 1;
    addStash(meta, it.id, n);
    return { rarity: it.rarity, name: `${it.name}${n > 1 ? ` ×${n}` : ''}`, detail: it.desc };
  }
  if (pool.id === 'gear') {
    const kind = rnd() < 0.5 ? 'weapon' : 'coat';
    const it = pickByRarity(kind === 'weapon' ? HERO_WEAPONS : HERO_COATS, rarity, rnd);
    const g = grantGear(meta, kind, it.id);
    return { rarity: it.rarity, name: it.name, detail: g.text, isNew: g.isNew };
  }
  if (pool.id === 'comfort') {
    const it = pickByRarity(BEDDING, rarity, rnd);
    const isNew = !(meta.bedding[it.id] > 0);
    meta.bedding[it.id] = (meta.bedding[it.id] || 0) + 1;
    if (isNew && run && meta.beddingLaid.length < beddingSlots(run)) meta.beddingLaid.push(it.id);
    return { rarity: it.rarity, name: it.name, detail: isNew ? `${it.desc}（新寝具）` : `${it.desc}（备用一件）`, isNew };
  }
  // 载具碎片
  // 神话、传说必出像素车碎片；史诗 40% 出像素车碎片
  const pixel = rarity === 'red' || rarity === 'gold' || (rarity === 'purple' && rnd() < 0.4);
  const n = { red: 8, gold: 5, purple: pixel ? 2 : 4, blue: 2 }[rarity];
  const cid = randomCarId(rnd, pixel);
  const notes = grantCarShards(meta, cid, n);
  return { rarity, name: `${carName(cid)}碎片 ×${n}`, detail: notes.join('；') || (pixel ? `像素特色车，${PIXEL_CAR_UNLOCK_SHARDS} 片解锁（已有 ${meta.carShards[cid] || 0}）` : `已有 ${meta.carShards[cid] || 0} 片`) };
}
export function rollSupplyPool(meta, poolId, count = 1, { run = null, rnd = Math.random } = {}) {
  ensureHeroMeta(meta);
  const pool = SUPPLY_POOLS[poolId];
  if (!pool) return { ok: false, msg: '没有这个物资箱' };
  if (meta.tickets < count) return { ok: false, msg: `物资券不够（要 ${count} 张，有 ${meta.tickets} 张）` };
  meta.tickets -= count;
  const pity = meta.supplyPity[poolId] || (meta.supplyPity[poolId] = { p: 0, g: 0 });
  const results = [];
  for (let i = 0; i < count; i++) {
    pity.p += 1; pity.g += 1;
    const rarity = rollRarity(pool, pity, rnd);
    if (rarity === 'gold' || rarity === 'red') { pity.g = 0; pity.p = 0; } else if (rarity === 'purple') pity.p = 0;
    results.push(grantPoolDrop(meta, pool, rarity, run, rnd));
  }
  return { ok: true, results };
}
export { RARITY_NAME };
