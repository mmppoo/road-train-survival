// 事件→上方画面场景：底部弹出选择题事件时，上方停车画面里要演出同一件事。
// 返回给 encounterStage 的「scene」描述：一组演员（怪物 / 幸存者 / 路边摊 / 场景道具）摆在车前的路上。
// 坐标：车停在右侧路肩（x≈3.4，z=0），车头朝 -Z；路面 x 在 -4.6～4.6，路肩外 x 超过 ±6。
// 演员：
//   { t:'creature', kind, x, z, s, state }      怪物（creatureModels 的 kind），s 缩放
//   { t:'npc', coat, weapon, x, z, state }        幸存者（借主角模型换装），state：idle / victory / run / skill
//   { t:'prop', kind, x, z, ry }                  路边摊 / 物资箱（roadsideProps 的 kind）
//   { t:'eprop', kind, x, z, ry, s }              场景道具（eventProps 的 kind）

const FACTION_CREATURES = {
  human: ['raider', 'raider', 'raider'],
  mutant: ['bear', 'wolf', 'wolf'],
  mech: ['snowbot', 'spider', 'spider'],
  eldritch: ['wraith', 'zombie', 'zombie'],
};

// 一伙怪物堵在路上（领头的站中间、个头大一些）
function pack(faction, { boss = false, n = 3, z = -11.5 } = {}) {
  const kinds = FACTION_CREATURES[faction] || FACTION_CREATURES.human;
  const out = [];
  const xs = [0, -2.2, 2.0, -3.6];
  for (let i = 0; i < n; i++) {
    out.push({ t: 'creature', kind: kinds[Math.min(i, kinds.length - 1)], x: xs[i] - 0.5, z: z - (i ? 1.2 : 0), s: i === 0 && boss ? 1.45 : 1, state: 'idle' });
  }
  return out;
}
const npc = (x, z, coat = 'cotton', weapon = 'crowbar', state = 'idle') => ({ t: 'npc', coat, weapon, x, z, state });
const ep = (kind, x, z, ry = 0, s = 1) => ({ t: 'eprop', kind, x, z, ry, s });
const prop = (kind, x, z, ry = 0) => ({ t: 'prop', kind, x, z, ry });
const shopAt = (kind, merchant) => [prop(kind, 7.6, -14, Math.PI), ...(merchant ? [{ t: 'creature', kind: merchant, x: 5.9, z: -13.8, s: 1, state: 'greet', ry: -Math.PI / 2 }] : [])];

// 27 个公路事件逐个配场景
const HW = {
  hw_auction_fair: () => [...shopAt('shop_fog', 'fog_pawn'), npc(1.0, -12, 'army', 'baton'), npc(-0.8, -13, 'down', 'crowbar'), ep('wreck', -3.2, -16, 0.5)],
  hw_stealth_slap: () => [ep('barricade', -0.6, -15), ...pack('human', { z: -12.5 })],
  hw_dominant_awe: () => [ep('wreck', -2.8, -13, 0.3), ep('wreck', 0.2, -18, -0.2), npc(-1.0, -11.5, 'cotton', 'crowbar', 'victory')],
  hw_bank_vault: () => [ep('wreck_tipped', -1.5, -14), ep('crates', 1.0, -11.5)],
  hw_weather_tower: () => [ep('tower', -6.5, -20), { t: 'creature', kind: 'wraith', x: -0.6, z: -13, s: 1.2, state: 'idle' }],
  hw_recruit_shenqiu: () => [npc(-0.6, -11, 'heated', 'baton', 'victory'), ep('campfire', 1.4, -12.5)],
  hw_recruit_chenmo: () => [ep('wreck_tipped', -1.8, -15), npc(-1.6, -13.2, 'polar', 'shotgun', 'idle')],
  hw_recruit_suwan: () => [...shopAt('shop_rat', null), npc(0.2, -11.5, 'polar', 'icepick', 'victory')],
  hw_recruit_afei: () => [npc(0.6, -10.5, 'down', 'crowbar', 'run'), { t: 'creature', kind: 'raider', x: -1.2, z: -15, s: 1, state: 'walk' }, { t: 'creature', kind: 'raider', x: 1.6, z: -16.5, s: 1, state: 'walk' }],
  hw_service_area: () => [ep('fuelpump', -6.8, -17, 0.2), ep('wreck', -1.0, -13, 0.6), ep('crates', 1.6, -11.5)],
  hw_airdrop_crash: () => [ep('airdrop', -0.4, -12), ep('wreck_tipped', -3.6, -17), ep('campfire', 1.8, -14)],
  hw_bunker: () => [ep('bunker', -1.0, -18), ep('crates', 2.0, -13)],
  hw_acid_steelworks: () => [ep('tower', -6.8, -21), { t: 'creature', kind: 'zombie', x: -0.6, z: -12.5, s: 1, state: 'walk' }, { t: 'creature', kind: 'zombie', x: 1.4, z: -14, s: 1, state: 'walk' }],
  hw_ice_lake_shortcut: () => [ep('ice', -1, -14), ep('wreck_tipped', -2.6, -17)],
  hw_abandoned_racetrack: () => [...shopAt('shop_scrap', 'scrap_bot'), ep('wreck', -1.2, -13, 1.2), ep('wreck', 1.2, -17, -0.4)],
  hw_satellite_crash: () => [ep('pod', -0.8, -15), { t: 'creature', kind: 'spider', x: 1.8, z: -12.5, s: 1, state: 'idle' }],
  hw_arms_smuggler: () => [...shopAt('shop_army', null), { t: 'creature', kind: 'raider', x: 5.6, z: -13.6, s: 1, state: 'idle', ry: -Math.PI / 2 }],
  hw_hot_spring: () => [ep('steam', -1.2, -15), ep('campfire', 2.0, -12.5)],
  hw_frozen_clinic: () => shopAt('shop_rat', 'rat_doctor'),
  hw_nomad_gamble: () => [...shopAt('shop_cook', null), ep('wreck', -1.6, -14, 0), ep('wreck', 1.0, -14.5, 0), npc(-0.2, -11.5, 'army', 'crowbar', 'victory')],
  hw_ghost_radio: () => [ep('wreck', -0.6, -15, 0.8), { t: 'creature', kind: 'wraith', x: -2.4, z: -13, s: 1, state: 'idle' }, { t: 'creature', kind: 'wraith', x: 1.6, z: -16, s: 0.9, state: 'idle' }],
  hw_supply_train_wreck: () => [ep('train', -2.6, -17), ep('crates', 1.4, -12)],
  hw_mech_factory: () => [...pack('mech', { z: -13 })],
  hw_mutant_nest: () => [...pack('mutant', { z: -13 })],
  hw_fuel_refinery: () => [ep('fuelpump', -1.0, -15), ep('tower', -7, -22)],
  hw_blizzard_shelter: () => [ep('campfire', -0.4, -13), npc(-1.6, -12, 'cotton', 'crowbar', 'victory'), npc(0.9, -12.6, 'army', 'spear', 'idle'), npc(-0.2, -14.6, 'down', 'baton', 'idle')],
};

// 主线九章、序章、支线
const MAIN = {
  main_prologue: () => [ep('campfire', -0.4, -12.5), npc(0.8, -11.8, 'cotton', 'crowbar', 'idle')],
  main_ch1: () => [ep('train', -3.4, -18), npc(-0.4, -12, 'cotton', 'crowbar', 'idle'), npc(0.4, -12.4, 'down', 'crowbar', 'idle'), npc(-1.4, -12.8, 'army', 'baton', 'idle')],
  main_ch2: () => [ep('tower', -6.4, -19), ep('campfire', 0.4, -12.5)],
  main_ch3: () => [ep('wreck_tipped', -1.6, -15), { t: 'creature', kind: 'raider', x: 1.2, z: -12.5, s: 1, state: 'idle' }, npc(-0.6, -12.2, 'polar', 'icepick', 'idle')],
  main_ch4: () => [ep('wreck', -0.8, -13, 0.1), npc(0.9, -12, 'army', 'crowbar', 'skill'), ep('campfire', -2.8, -11.5)],
  main_ch5: () => [ep('campfire', -0.4, -13), npc(-1.6, -12.4, 'cotton', 'crowbar'), npc(0.8, -12.2, 'army', 'baton'), npc(-0.6, -14.4, 'down', 'spear'), npc(1.4, -14, 'heated', 'icepick')],
  main_ch6: () => [ep('tower', -6.6, -20), npc(-0.2, -11.8, 'heated', 'baton', 'idle'), ep('crates', 1.8, -13)],
  main_ch7: () => [ep('tower', -1.0, -22, 0, 1.3), { t: 'creature', kind: 'wraith', x: 1.4, z: -14, s: 1.1, state: 'idle' }],
  main_ch8: (ev) => ((ev.title || '').includes('灰大衣')
    ? [npc(-0.2, -11.6, 'army', 'baton', 'idle'), ep('wreck', -2.4, -15, 0.2)]
    : [ep('barricade', -0.6, -16), ...pack('human', { boss: true, z: -13.2 })]),
  main_ch9: () => [ep('bunker', -0.8, -19), npc(-1.2, -12.5, 'polar', 'shotgun'), npc(1.0, -12.8, 'army', 'spear')],
};

// 配图兜底
function byBanner(ev) {
  const b = String(ev.banner || '');
  if (b.includes('ev_raider')) return [ep('barricade', -0.6, -15), ...pack('human', { z: -12.5 })];
  if (b.includes('ev_gold')) return [ep('wreck_tipped', -1.2, -14), ep('crates', 1.2, -12)];
  if (b.includes('mon_mutant')) return pack('mutant');
  if (b.includes('mon_rogue_mech')) return pack('mech');
  if (b.includes('mon_eldritch')) return pack('eldritch');
  if (b.includes('mon_boss')) return pack('mutant', { boss: true });
  if (b.includes('shop_arms')) return shopAt('shop_army', null);
  if (b.includes('shop_bio')) return shopAt('shop_rat', 'rat_doctor');
  if (b.includes('shop_caravan')) return shopAt('shop_cook', null);
  if (b.includes('crate_')) return [ep('crates', -0.4, -12.5)];
  if (b.includes('gas_station')) return [ep('fuelpump', -1.0, -15)];
  if (b.includes('snow_stuck')) return [ep('wreck', -1, -13, 0.6)];
  if (b.includes('signal_tower')) return [ep('tower', -6.4, -19)];
  if (b.includes('crew_')) return [npc(-0.2, -11.8, 'army', 'crowbar', 'victory'), ep('campfire', 1.6, -13)];
  return null;
}
// 文字兜底
function byText(ev) {
  const t = `${ev.title || ''}${ev.speaker || ''}`;
  if (/劫|匪|拦路|车队|佣兵|帮/.test(t)) return [ep('barricade', -0.6, -15), ...pack('human', { z: -12.5 })];
  if (/狼|熊|兽|变异|虫/.test(t)) return pack('mutant');
  if (/机甲|机械|无人机|炮蛛|铲雪/.test(t)) return pack('mech');
  if (/雾|鬼|怨|尸|怪谈|求救/.test(t)) return pack('eldritch');
  if (/商|拍卖|交易|黑市|集市|当铺/.test(t)) return shopAt('shop_cook', null);
  if (/空投|物资|箱|仓库/.test(t)) return [ep('crates', -0.4, -12.5)];
  if (/加油|油站|炼油/.test(t)) return [ep('fuelpump', -1.0, -15)];
  if (/塔|气象站|电台|信号/.test(t)) return [ep('tower', -6.4, -19), ep('campfire', 0.6, -12.5)];
  if (/列车|专列|火车/.test(t)) return [ep('train', -3.2, -18)];
  if (/冰湖|冰面|冰河/.test(t)) return [ep('ice', -1, -14)];
  if (/温泉/.test(t)) return [ep('steam', -1.2, -15)];
  return null;
}

/** 这件事在上方画面里演什么。返回 { kind:'scene', key, actors } */
export function eventSceneFor(ev, run) {
  if (!ev) return null;
  const id = String(ev.id || '');
  let actors = null;
  if (id.startsWith('endless_boss_')) {
    // 无尽极夜的环带霸主
    actors = [ep('barricade', -0.6, -14.5), ...pack(ev.faction || 'mutant', { boss: true, z: -11 })];
  } else if (id.startsWith('wreck_')) {
    // 别的锚点死在这里留下的车和遗物
    actors = [ep('wreck_tipped', -1.2, -12.8), ep('crates', 1.5, -11.5)];
  } else if (id.startsWith('mirror_')) {
    // 别的锚点的车队拦在前面：他们的车 + 下车的人
    actors = [ep('wreck', -1.0, -13.5, 0.1), npc(0.7, -11.4, 'army', 'shotgun', 'idle'), npc(-2.4, -11.8, 'down', 'axe', 'idle')];
  } else if (id === 'day8_climax') {
    actors = [ep('barricade', -0.6, -15), npc(-1.4, -11.8, 'cotton', 'crowbar', 'victory'), npc(0.6, -12.2, 'army', 'baton', 'idle'), npc(-0.4, -13.6, 'down', 'crowbar', 'run')];
  } else if (id.startsWith('boss_') || ev.kind === 'zoneBoss') {
    const fac = ev.faction || ev.choices?.find((c) => c.faction)?.faction || 'human';
    actors = [ep('barricade', -0.6, -14.5), ...pack(fac, { boss: true, z: -11 })];
  } else if (HW[id]) actors = HW[id](ev, run);
  else if (MAIN[id]) actors = MAIN[id](ev, run);
  else if (id.startsWith('side_')) actors = [ep('campfire', -0.4, -12.5), npc(-1.4, -12, 'cotton', 'crowbar'), npc(0.9, -12.4, 'down', 'baton')];
  if (!actors && ev.faction && FACTION_CREATURES[ev.faction]) actors = pack(ev.faction);
  if (!actors) actors = byBanner(ev) || byText(ev);
  if (!actors) actors = [ep('campfire', -0.4, -13), npc(0.8, -12.2, 'cotton', 'crowbar')];
  return { kind: 'scene', key: id || ev.title || 'scene', actors };
}
