// 《这车我改定了 · 极寒前七天》v2.0 逻辑严密引擎（纯 JS 无 DOM 依赖）
// 严密逻辑与防漏洞机制：
// 1) 和平前7天只售民用原厂车 + 只准合法民用改装；第8天进入末日后解锁武装改装、拖挂车厢与「全车末日重装爆改进化」
// 2) 前7天恐慌物价递增（D1-3 1.0x / D4-5 1.15x / D6-7 1.30x）
// 3) 金融街三项变现每局限 1 次 + 开局资金防SL托管机制（放弃重开不吞老本、也绝不允许套现白嫖）
// 4) 原厂超跑深雪底盘托底特性、事件4步防重队列、单局完整序列化存档/读档

import { comfortBonus, carStarMult, ensureHeroMeta } from './heroEngine.js?v=136';
import { lobbyRoadside, normalizeLobby, convoyActive, lobbyReact, ruleVerify } from './lobbyChat.js?v=136';
import { seasonOfDay, seasonBaseTemp, seasonDaily, seasonDef, ZONE_COLD_OFFSET, ZONE_HOT_OFFSET, TEMP_MIN, TEMP_MAX } from './seasons.js?v=136';
import {
  SCENE_ASSETS,
  HIGHWAY_ZONES,
  DRIVING_STANCES,
  PREP_NEWS_TICKER,
  CASH_OUT_OPTIONS,
  ORIGINS,
  VEHICLE_CATALOG,
  MONSTER_FACTIONS,
  MONSTER_CATALOG,
  TACTICAL_ITEMS,
  DRIVE_CARDS,
  HIGHWAY_SHOPS,
  PREP_MARKETS,
  HEIRLOOM_UPGRADES,
  CREW_CATALOG,
  GOLDEN_FINGERS,
  CHASSIS_UPGRADES,
  TRAILER_CATALOG,
  TRAILER_SYNERGIES,
  DISASTER_TIMELINE,
  MILEAGE_PASS,
  LEADERBOARD_NPCS,
  ACHIEVEMENTS,
  GACHA_POOLS,
  ASCENSION_TIERS,
  ZONE_POWER_MULT,
  WASTELAND_FACTIONS,
  TECH_TREE,
  STORY_ARCS_META,
  VEHICLE_ULTIMATES,
  HIGHWAY_WEATHERS,
  CRAFT_RECIPES,
  PREP_FLASH_DEALS,
  ROGUELITE_RELICS,
  RUN_BOUNTIES_DEF,
} from '../data/catalog.js?v=136';
import {
  PLAYER_MIRRORS,
  WRECK_NOTES,
  PREP_EVENTS,
  HIGHWAY_EVENTS,
  buildDay8ClimaxEvent,
  buildPrestigeCarEvent,
  buildZoneBossEvent,
  buildMirrorEncounterEvent,
  buildWreckEvent,
  buildMonsterEncounterEvent,
} from '../data/events.js?v=136';
import { getNextStoryArcEvent } from '../data/storyArcs.js?v=136';
import {
  WORLD_CHRONICLE,
  GLOBAL_CHAT_STAGES,
  GLOBAL_CHAT_INTERACTIVE,
  FACTION_LEADERS,
  DUNGEON_DIFFICULTIES,
  DUNGEON_CATALOG,
} from '../data/worldContent.js?v=136';
import { DUNGEONS_55 } from '../data/dungeons55.js?v=136';
import { evoChildren, evoDirsOf, evoBonus, evoNodeName, evoCost, evoLook, EVO_MAX_LEVEL } from '../data/evoTree.js?v=136';
import { getNextSagaChapter } from '../data/stories100.js?v=136';
import { WEEKLY_MUTATORS, weeklyMutator, weekIndex, recordRunForBoards, grantMilestoneTitles } from './leaderboard.js?v=136';
import { getNextMainStory, skipMissedStory, migrateStory, allowOldArc, oldArcFresh, noteOldArc, resolveStoryEnding, storyDeathNote, deathRecord } from '../data/mainStory.js?v=136';
import {
  ALL_WORLD_NPCS,
  recordWorldEvent,
  pushReactiveBanterThread,
  sendGlobalFreeText,
  sendNpcFreeText,
} from './worldSocialEngine.js?v=136';

export const TARGET_SANCTUARY_KM = 1000;
export const EVOLVE_SCRAP_COST = 45;
export const EVOLVE_MIN_MILITARY_MODS = 2;

export function createInitialMeta() {
  return {
    runs: 0,
    bestKm: 0,
    bestDay: 0,
    bestSpeedrunDays: 0,
    totalKm: 0,
    pvpWins: 0,
    vaultCash: 0,
    diamonds: 120,
    reincarnationPts: 2,
    heirlooms: {
      hl_trust: 0,
      hl_discount: 0,
      hl_gold_sense: 0,
      hl_hitch_mem: 0,
      hl_armor_mem: 0,
      hl_key_vault: 0,
    },
    unlockedOrigins: ['worker'],
    unlockedCars: ['bicycle', 'ebike', 'tricycle', 'wuling'],
    ownedCars: ['bicycle', 'ebike', 'tricycle', 'wuling'],
    evolvedCars: [],
    t3Cars: [],
    evoBest: {},
    unlockedBranches: [],
    discoveredMonsters: [],
    monsterKillCounts: {},
    completedArcs: [],
    totalMonsterKills: 0,
    totalShopTrades: 0,
    blueprintPts: 4,
    techLevels: {},
    maxAscensionUnlocked: 0,
    bestAscensionCleared: -1,
    supplyKeys: 3,
    blackboxKeys: 1,
    pity: {
      supplyPurple: 0,
      supplyGold: 0,
      blackboxPurple: 0,
      blackboxGold: 0,
    },
    fingerLevels: {
      space: 1,
      blackbox: 0,
      workbench: 0,
      radio: 0,
      appraiser: 0,
      contract: 0,
      furnace_god: 0,
      fuel_siphon: 0,
      vip_blackcard: 0,
      mech_overmind: 0,
      swarm: 0,
      gene: 0,
      rebate: 0,
      chrono: 0,
      frost_sovereign: 0,
      karma_eye: 0,
    },
    fingerShards: {},
    trailerBlueprints: {
      tr_greenhouse: 1,
      tr_foundry: 1,
    },
    trailerShards: {},
    intel: [],
    unlockedAchievements: [],
    unlockedEndings: [],
    claimedPassKm: [],
    defeatedLeaderboardIds: [],
    dungeonClears: {},
    totalDungeonClears: 0,
    firstTopupClaimed: false,
    // 人物、背包、寝具、载具碎片、物资券（由 heroEngine.ensureHeroMeta 补齐字段）
    hero: { lv: 1, xp: 0, weapon: 'crowbar', coat: 'cotton', weapons: { crowbar: 1 }, coats: { cotton: 1 }, fights: 0, wins: 0 },
    stash: { c_bandage: 2, c_biscuit: 2 },
    bedding: {},
    beddingLaid: [],
    carShards: {},
    carStars: {},
    tickets: 3,
    supplyPity: {},
  };
}

export function normalizeMeta(saved) {
  const base = createInitialMeta();
  if (!saved || typeof saved !== 'object') return base;
  const out = {
    ...base,
    ...saved,
    diamonds: Number.isFinite(saved.diamonds) ? Math.max(0, saved.diamonds) : base.diamonds,
    heirlooms: { ...base.heirlooms, ...(saved.heirlooms || {}) },
    unlockedOrigins: Array.isArray(saved.unlockedOrigins) ? Array.from(new Set(['worker', ...saved.unlockedOrigins])) : [...base.unlockedOrigins],
    unlockedCars: Array.isArray(saved.unlockedCars) ? Array.from(new Set(['bicycle', 'ebike', 'tricycle', 'wuling', ...saved.unlockedCars])) : [...base.unlockedCars],
    ownedCars: Array.isArray(saved.ownedCars) ? Array.from(new Set(['bicycle', 'ebike', 'tricycle', 'wuling', ...saved.ownedCars])) : [...base.ownedCars],
    evolvedCars: Array.isArray(saved.evolvedCars) ? Array.from(new Set(saved.evolvedCars)) : [],
    t3Cars: Array.isArray(saved.t3Cars) ? Array.from(new Set(saved.t3Cars)) : [],
    evoBest: saved.evoBest && typeof saved.evoBest === 'object' ? { ...saved.evoBest } : {},
    unlockedBranches: Array.isArray(saved.unlockedBranches) ? Array.from(new Set(saved.unlockedBranches)) : [],
    discoveredMonsters: Array.isArray(saved.discoveredMonsters) ? Array.from(new Set(saved.discoveredMonsters)) : [],
    monsterKillCounts: { ...(saved.monsterKillCounts || {}) },
    completedArcs: Array.isArray(saved.completedArcs) ? Array.from(new Set(saved.completedArcs)) : [],
    totalMonsterKills: Number(saved.totalMonsterKills) || 0,
    totalShopTrades: Number(saved.totalShopTrades) || 0,
    blueprintPts: Number.isFinite(saved.blueprintPts) ? saved.blueprintPts : base.blueprintPts,
    techLevels: { ...(saved.techLevels || {}) },
    maxAscensionUnlocked: Math.max(0, Number(saved.maxAscensionUnlocked) || 0),
    bestAscensionCleared: Number.isFinite(saved.bestAscensionCleared) ? saved.bestAscensionCleared : -1,
    pity: { ...base.pity, ...(saved.pity || {}) },
    ascGrit: saved.ascGrit && typeof saved.ascGrit === 'object'
      ? { asc: Math.max(0, Number(saved.ascGrit.asc) || 0), fails: Math.max(0, Math.min(GRIT_MAX, Number(saved.ascGrit.fails) || 0)) }
      : null,
    fingerLevels: { ...base.fingerLevels, ...(saved.fingerLevels || {}) },
    fingerShards: { ...(saved.fingerShards || {}) },
    trailerBlueprints: { ...base.trailerBlueprints, ...(saved.trailerBlueprints || {}) },
    trailerShards: { ...(saved.trailerShards || {}) },
    intel: Array.isArray(saved.intel) ? Array.from(new Set(saved.intel)) : [],
    unlockedAchievements: Array.isArray(saved.unlockedAchievements) ? Array.from(new Set(saved.unlockedAchievements)) : [],
    unlockedEndings: Array.isArray(saved.unlockedEndings) ? Array.from(new Set(saved.unlockedEndings)) : [],
    claimedPassKm: Array.isArray(saved.claimedPassKm) ? Array.from(new Set(saved.claimedPassKm)) : [],
    defeatedLeaderboardIds: Array.isArray(saved.defeatedLeaderboardIds) ? Array.from(new Set(saved.defeatedLeaderboardIds)) : [],
    dungeonClears: { ...(saved.dungeonClears || {}) },
    totalDungeonClears: Number(saved.totalDungeonClears) || 0,
  };
  ensureHeroMeta(out);
  return out;
}

// 序列化/反序列化进行中的单局，防止浏览器刷新丢档
export function serializeRun(run) {
  if (!run || run.phase === 'ended') return null;
  return {
    ...run,
    intel: Array.from(run.intel || []),
    pendingEvent: null, // 事件里带函数，不能直接存；改存「事件来源」，读档后用 restorePendingEvent 重建
    pendingEventRef: describePendingEvent(run.pendingEvent),
    lastEventOutcome: null,
  };
}

// 剧情事件入口：先主线「冷核」和随车支线，再旧故事链（新主线的局里旧链只放行一条，被主线取代的不再出）
function nextArcEvent(run, meta) {
  migrateStory(run);
  const main = getNextMainStory(run, meta);
  if (main) return main;
  // 不放行的旧链在副本里标成「已完成」，旧调度器就会跳过它们去看下一条
  const masked = { ...(run.arcProgress || {}) };
  for (const k of Object.keys(masked)) if (k.startsWith('arc_') && k !== 'arc_main' && k !== 'arc_side' && (!allowOldArc(run, k) || !oldArcFresh(run, k))) masked[k] = 99;
  const view = { ...run, arcProgress: masked };
  return getNextStoryArcEvent(view, meta) || getNextSagaChapter(view, meta);
}

// 给现场拼出来的事件挂上「来源」，存档时据此重建（不可枚举，避免混进别的序列化）
function refEvent(ev, ref) {
  if (ev && typeof ev === 'object') Object.defineProperty(ev, '_ref', { value: ref, enumerable: false, configurable: true });
  return ev;
}

function describePendingEvent(ev) {
  if (!ev || typeof ev !== 'object') return null;
  if (ev._ref) return { ...ev._ref, id: ev.id };
  if (PREP_EVENTS.some((e) => e.id === ev.id)) return { kind: 'prep', id: ev.id };
  if (HIGHWAY_EVENTS.some((e) => e.id === ev.id)) return { kind: 'hw', id: ev.id };
  if (ev.isStoryArc || String(ev.id || '').startsWith('saga_')) return { kind: 'arc', id: ev.id };
  return null;
}

// 读档后恢复刷新前没选完的事件（第 8 天抉择、守关 Boss 等不能靠刷新跳过）
export function restorePendingEvent(run, meta) {
  if (!run) return false;
  const ref = run.pendingEventRef;
  run.pendingEventRef = null;
  if (!ref || run.pendingEvent || run.activeCombat) return false;
  let ev = null;
  try {
    if (ref.kind === 'day8') ev = buildDay8ClimaxEvent(run);
    else if (ref.kind === 'prestige') ev = buildPrestigeCarEvent(ref.car);
    else if (ref.kind === 'zoneBoss') { const z = HIGHWAY_ZONES.find((x) => x.id === ref.zone); if (z && !run.defeatedBosses.includes(z.id)) ev = buildZoneBossEvent(z); }
    else if (ref.kind === 'endless') ev = buildEndlessRingBoss(ref.ring);
    else if (ref.kind === 'wreck') { const w = WRECK_NOTES.find((x) => x.km === ref.km); if (w) ev = buildWreckEvent(w); }
    else if (ref.kind === 'mirror') { const m = PLAYER_MIRRORS.find((x) => x.id === ref.id || `mirror_${x.id}` === ref.id); if (m) ev = buildMirrorEncounterEvent(m); } // 存档里记的是事件编号 mirror_xxx
    else if (ref.kind === 'prep') ev = PREP_EVENTS.find((e) => e.id === ref.id) || null;
    else if (ref.kind === 'hw') ev = HIGHWAY_EVENTS.find((e) => e.id === ref.id) || null;
    else if (ref.kind === 'arc') {
      const next = nextArcEvent(run, meta);
      if (next && next.id === ref.id) ev = next;
    }
  } catch (e) {
    ev = null;
  }
  if (ev && ref.id && ev.id !== ref.id) ev = null;
  if (ev) run.pendingEvent = refEvent(ev, ev._ref || ref);
  return !!ev;
}

export function deserializeRun(raw) {
  if (!raw || typeof raw !== 'object' || raw.phase === 'ended') return null;
  return {
    ...raw,
    intel: new Set(Array.isArray(raw.intel) ? raw.intel : []),
    usedCashOuts: Array.isArray(raw.usedCashOuts) ? raw.usedCashOuts : [],
    recentEventIds: Array.isArray(raw.recentEventIds) ? raw.recentEventIds : [],
    boughtShopOffers: Array.isArray(raw.boughtShopOffers) ? raw.boughtShopOffers : [],
    items: { it_thermite: 0, it_emp: 0, it_ap_shell: 0, it_flare: 0, it_nanokit: 0, ...(raw.items || {}) },
    shopBuffs: { attack: 0, maxArmor: 0, warmth: 0, maxTrailers: 0, speedBonus: 0, fuelSave: 0, ...(raw.shopBuffs || {}) },
    bioCrystals: Number(raw.bioCrystals) || 0,
    techChips: Number(raw.techChips) || 0,
    evolvedBranch: raw.evolvedBranch || null,
    t3Unlocked: !!raw.t3Unlocked || (Array.isArray(raw.evoPath) && raw.evoPath.length > 0),
    // 九级进化树路线；旧存档里已经 T3 的，换算成 3 级（选第一个方向）
    evoPath: Array.isArray(raw.evoPath) ? raw.evoPath.filter((x) => x === 0 || x === 1).slice(0, 7) : (raw.t3Unlocked ? [0] : []),
    ascension: Math.max(0, Number(raw.ascension) || 0),
    weekly: raw.weekly && typeof raw.weekly === 'object' ? { week: Number(raw.weekly.week) || 0, mutator: String(raw.weekly.mutator || '') } : null,
    grit: Math.max(0, Math.min(GRIT_MAX, Number(raw.grit) || 0)),
    heroHp: Number.isFinite(raw.heroHp) ? raw.heroHp : null,
    warmBuff: raw.warmBuff && typeof raw.warmBuff === 'object' ? { warm: Number(raw.warmBuff.warm) || 0, untilDay: Number(raw.warmBuff.untilDay) || 0 } : null,
    coolBuff: raw.coolBuff && typeof raw.coolBuff === 'object' ? { cool: Number(raw.coolBuff.cool) || 0, untilDay: Number(raw.coolBuff.untilDay) || 0 } : null,
    heroTutorialDone: !!raw.heroTutorialDone,
    legEnc: raw.legEnc && typeof raw.legEnc === 'object' && Array.isArray(raw.legEnc.list)
      ? { key: String(raw.legEnc.key || ''), list: raw.legEnc.list.filter((x) => x && typeof x === 'object').slice(0, 2), done: Math.max(0, Number(raw.legEnc.done) || 0) }
      : null,
    roamStop: raw.roamStop && typeof raw.roamStop === 'object' && typeof raw.roamStop.key === 'string'
      ? { key: raw.roamStop.key, chest: !!raw.roamStop.chest, chestDone: !!raw.roamStop.chestDone, prowler: typeof raw.roamStop.prowler === 'string' ? raw.roamStop.prowler : null, prowlerDone: !!raw.roamStop.prowlerDone, side: raw.roamStop.side === 1 ? 1 : -1 }
      : null,
    beddingView: Array.isArray(raw.beddingView) ? raw.beddingView.filter((x) => typeof x === 'string') : [],
    endlessMode: !!raw.endlessMode,
    endlessRing: Number(raw.endlessRing) || 0,
    worldFlags: { ...(raw.worldFlags || {}) },
    arcProgress: { arc_meteor: 0, arc_zhou: 0, arc_grudge: 0, arc_bio: 0, arc_faction: 0, arc_loop: 0, arc_arkzero: 0, arc_smuggler: 0, arc_convoy: 0, arc_ai: 0, arc_refugee: 0, arc_arena: 0, ...(raw.arcProgress || {}) },
    rep: { caravan: 0, military: 0, survivor: 0, syndicate: 0, ...(raw.rep || {}) },
    activeDungeon: raw.activeDungeon && typeof raw.activeDungeon === 'object' ? { ...raw.activeDungeon } : null,
    globalChat: Array.isArray(raw.globalChat) ? raw.globalChat : [],
    lobby: normalizeLobby(raw.lobby),
    otherworldMark: Math.max(0, Number(raw.otherworldMark) || 0),
    redLights: { ran: 0, waited: 0, ...(raw.redLights || {}) },
    chatStageKey: raw.chatStageKey || '',
    chatUsedActions: Array.isArray(raw.chatUsedActions) ? raw.chatUsedActions : [],
    chatClaimedIds: Array.isArray(raw.chatClaimedIds) ? raw.chatClaimedIds : [],
    npcTopicsUsed: Array.isArray(raw.npcTopicsUsed) ? raw.npcTopicsUsed : [],
    recentWorldEvents: Array.isArray(raw.recentWorldEvents) ? raw.recentWorldEvents : [],
    npcChatLogs: raw.npcChatLogs && typeof raw.npcChatLogs === 'object' ? { ...raw.npcChatLogs } : {},
    npcFreeBonusUsed: Array.isArray(raw.npcFreeBonusUsed) ? raw.npcFreeBonusUsed : [],
    armedItemId: null,
    activeCombat: raw.activeCombat && typeof raw.activeCombat === 'object'
      ? {
          ...raw.activeCombat,
          overdrive: Number(raw.activeCombat.overdrive) || 0,
          statuses: { burn: 0, shock: 0, exposed: 0, ...(raw.activeCombat.statuses || {}) },
          logs: Array.isArray(raw.activeCombat.logs) ? raw.activeCombat.logs : [],
        }
      : null,
    routeChoices: Array.isArray(raw.routeChoices) ? raw.routeChoices : [],
    weatherId: raw.weatherId || 'clear_ice',
    nextWeatherId: raw.nextWeatherId || 'blizzard_spike',
    boughtFlashDeals: Array.isArray(raw.boughtFlashDeals) ? raw.boughtFlashDeals : [],
    prepHustleCount: Number(raw.prepHustleCount) || 0,
    relics: Array.isArray(raw.relics) ? raw.relics : [],
    pendingRelicChoices: Array.isArray(raw.pendingRelicChoices) ? raw.pendingRelicChoices : [],
    devourKills: Number(raw.devourKills) || 0,
    bounties: Array.isArray(raw.bounties) && raw.bounties.length > 0
      ? raw.bounties
      : RUN_BOUNTIES_DEF.map((b) => ({ id: b.id, progress: 0, claimed: false })),
    lastDamageSource: raw.lastDamageSource || null,
    pendingEvent: null,
    pendingEventRef: raw.pendingEventRef && typeof raw.pendingEventRef === 'object' ? { ...raw.pendingEventRef } : null,
    lastEventOutcome: null,
  };
}

/** 这一局实际用的难度：灾变等级 + 每周挑战的异变（每周挑战局才有）。 */
export function runAscConfig(run) {
  const base = getAscensionConfig(run?.ascension || 0);
  const m = run?.weekly ? WEEKLY_MUTATORS.find((x) => x.id === run.weekly.mutator) : null;
  if (!m) return base;
  return {
    ...base,
    enemyMult: base.enemyMult * (m.enemyMult || 1),
    dmgMult: base.dmgMult * (m.dmgMult || 1),
    fuelMult: base.fuelMult * (m.fuelMult || 1),
    priceMult: base.priceMult * (m.priceMult || 1),
    rewardMult: base.rewardMult * (m.rewardMult || 1),
    tempDelta: base.tempDelta + (m.tempDelta || 0),
    prepHoursPenalty: base.prepHoursPenalty + (m.prepHoursPenalty || 0),
  };
}

// 灾变等级没有上限：0~10 级查表，11 级起按公式一级比一级难，奖励也跟着涨
export function getAscensionConfig(level = 0) {
  const lv = Math.max(0, Math.floor(Number(level) || 0));
  if (lv < ASCENSION_TIERS.length) return ASCENSION_TIERS[lv];
  const top = ASCENSION_TIERS[ASCENSION_TIERS.length - 1];
  const k = lv - top.level;
  const r2 = (x) => Math.round(x * 100) / 100;
  // 每往上一层敌人强 5%、战损多 4%（复利）；精通是线性加成，所以越往上越要靠长期积累
  const enemyMult = r2(top.enemyMult * 1.05 ** k);
  const dmgMult = r2(top.dmgMult * 1.04 ** k);
  const tempDelta = Math.max(-70, top.tempDelta - 2 * k);
  const rewardMult = r2(top.rewardMult + 0.5 * k);
  return {
    level: lv,
    name: `灾变 ${lv} 级 · 永冻第 ${k} 层`,
    enemyMult,
    dmgMult,
    fuelMult: Math.min(2.2, r2(top.fuelMult + 0.03 * k)),
    tempDelta,
    prepHoursPenalty: Math.min(60, top.prepHoursPenalty + 2 * k),
    priceMult: Math.min(2.2, r2(top.priceMult + 0.04 * k)),
    rewardMult,
    bpBonus: top.bpBonus + 8 * k,
    desc: `没有上限的永冻层：敌战力 ×${enemyMult}、战损 ×${dmgMult}、外界 ${tempDelta}℃、奖励 ×${rewardMult}。`,
  };
}

export function getTechLevel(meta, techId) {
  return Number(meta?.techLevels?.[techId] || 0);
}

// 科技一级比一级贵（平方增长），练满要几十上百局，不再十几局就到头
export function techCost(node, cur) {
  return node.baseCost * (cur + 1) * (cur + 1) + cur * 3;
}

// ---------- 车魂精通（科技全满后的无上限成长） ----------
// 科技全满以后，每一局开了多少公里就攒多少精通经验（灾变越高攒得越快），满了自动升级；
// 多出来的蓝图积分也按 1 点 = 2 经验折进去。每级战力、车甲上限 +3%，没有上限。
export const MASTERY_PER_LEVEL = 0.03;
// 逆境加成：在自己能开的最高一级灾变连续失败，每败一次下一局战力、车甲上限 +4%，最多 6 层；过关清零。
// 卡关时不至于几十局原地踏步，但也不会白送（失败本身仍有代价）。每周挑战不算。
export const GRIT_PER_STACK = 0.04;
export const GRIT_MAX = 6;
export function gritStacksFor(meta, ascension, weekly = false) {
  const g = meta?.ascGrit;
  if (weekly || !g) return 0;
  const lv = Math.max(0, Math.floor(Number(ascension) || 0));
  if (lv !== (meta.maxAscensionUnlocked || 0) || g.asc !== lv) return 0;
  return Math.max(0, Math.min(GRIT_MAX, g.fails || 0));
}
function noteGrit(meta, run, victory) {
  if (run.weekly) return;
  const lv = run.ascension || 0;
  if (lv !== (meta.maxAscensionUnlocked || 0)) return; // 只算最前沿那一级（结算前判断）
  if (victory) { meta.ascGrit = { asc: lv + 1, fails: 0 }; return; }
  if ((run.km || 0) < 100) return; // 开不到 100 公里就没了的不算（防止故意速死刷加成）
  const prev = meta.ascGrit && meta.ascGrit.asc === lv ? (meta.ascGrit.fails || 0) : 0;
  meta.ascGrit = { asc: lv, fails: Math.min(GRIT_MAX, prev + 1) };
}
export function isTechTreeMaxed(meta) {
  return TECH_TREE.every((t) => getTechLevel(meta, t.id) >= t.maxLv);
}
export function masteryXpNeed(lv) {
  // 越往上一级越慢（平方增长）：前几十级很快，上百级要很久，保证能一直玩但不会失控
  return Math.round(120 + 15 * lv + 1.2 * lv * lv);
}
export function gainMasteryXp(meta, run, km = run?.km || 0) {
  if (!isTechTreeMaxed(meta)) return 0;
  const asc = runAscConfig(run);
  let xp = Math.round((km / 8) * Math.sqrt(asc.rewardMult || 1));
  if ((meta.blueprintPts || 0) > 0) { xp += meta.blueprintPts * 2; meta.blueprintPts = 0; }
  meta.masteryXp = (meta.masteryXp || 0) + xp;
  let ups = 0;
  while (meta.masteryXp >= masteryXpNeed(meta.masteryLv || 0)) {
    meta.masteryXp -= masteryXpNeed(meta.masteryLv || 0);
    meta.masteryLv = (meta.masteryLv || 0) + 1;
    ups++;
  }
  return ups;
}

export function upgradeTechNode(meta, techId) {
  const node = TECH_TREE.find((t) => t.id === techId);
  if (!node) return { ok: false, msg: '未找到该科技节点' };
  const cur = getTechLevel(meta, techId);
  if (cur >= node.maxLv) return { ok: false, msg: '该科技已研发至满级' };
  const cost = techCost(node, cur);
  if ((meta.blueprintPts || 0) < cost) {
    return { ok: false, msg: `蓝图积分不足（需 ${cost}，当前 ${meta.blueprintPts || 0}）` };
  }
  meta.blueprintPts -= cost;
  meta.techLevels[techId] = cur + 1;
  return { ok: true, msg: `蓝图科技【${node.name}】突破至 Lv.${cur + 1}！` };
}

export function getDailyHuntLimit(meta) {
  return 2 + getTechLevel(meta, 'tc_hunt_license');
}

export function getMonsterMasteryBonus(meta, monsterId) {
  const kills = Number(meta?.monsterKillCounts?.[monsterId] || 0);
  if (kills >= 15) return { level: 2, bonus: 0.20, kills, label: '猎杀大师 +20%' };
  if (kills >= 5) return { level: 1, bonus: 0.10, kills, label: '猎杀精通 +10%' };
  return { level: 0, bonus: 0, kills, label: kills > 0 ? `已杀 ${kills} 次` : '' };
}

export function getZoneForKm(km) {
  for (let i = HIGHWAY_ZONES.length - 1; i >= 0; i--) {
    if (km >= HIGHWAY_ZONES[i].kmStart) return HIGHWAY_ZONES[i];
  }
  return HIGHWAY_ZONES[0];
}

export function getPrepNews(hoursLeft) {
  for (const n of PREP_NEWS_TICKER) {
    if (hoursLeft >= n.minHours) return n;
  }
  return PREP_NEWS_TICKER[PREP_NEWS_TICKER.length - 1];
}

// ---------- 九级进化树 ----------
// 1 级原厂；2 级手写的两条分支（run.evolvedBranch）；3 级起每级二选一（run.evoPath 记左 0 右 1），最高 9 级。
// run.t3Unlocked 保留为「已到 3 级」的派生值，给旧代码（隔热、存档）用。
export function evoState(run) {
  const car = getStarterCar(run.carId);
  const path = run.evolved && Array.isArray(run.evoPath) ? run.evoPath : [];
  const branchIdx = Math.max(0, (car.branches || []).findIndex((b) => b.id === run.evolvedBranch));
  const dirs = run.evolved ? evoDirsOf(car, branchIdx, path) : [];
  const level = run.evolved ? 2 + dirs.length : 1;
  return { car, branchIdx, path, dirs, level, bonus: evoBonus(car, dirs), look: evoLook(dirs) };
}

export function getVehicleDisplay(run) {
  const car = getStarterCar(run.carId);
  const evo = !!run.evolved;
  const t3 = !!run.t3Unlocked;
  const branch = evo ? (car.branches?.find((b) => b.id === run.evolvedBranch) || car.branches?.[0] || null) : null;
  const ev = t3 ? evoState(run) : null;
  const nodeName = ev && ev.dirs.length ? evoNodeName(car, ev.branchIdx, ev.path) : '';
  const name = t3 && nodeName
    ? `${branch ? branch.name : car.evoShortName} · ${nodeName}`
    : evo
      ? (branch ? `${car.brand} · ${branch.name}` : car.evoName)
      : car.stockName;
  const shortName = t3
    ? nodeName || `${car.evoShortName}·T3`
    : evo
      ? (branch ? branch.name : car.evoShortName)
      : car.shortName;
  return {
    brand: car.brand,
    name,
    shortName,
    tierLabel: t3 ? `${ev.level} 级` : evo ? '2 级' : '1 级 · 原厂',
    tierNum: t3 ? ev.level : evo ? 2 : 1,
    evoLevel: t3 ? ev.level : evo ? 2 : 1,
    branch,
    t3Upgrade: car.t3Upgrade || null,
    // 有形态专属插图就用（T3 > 进化分支 > 通用进化图）
    imageUrl: t3 && car.t3Upgrade?.imageUrl ? car.t3Upgrade.imageUrl : evo ? (branch?.imageUrl || car.evoImageUrl) : car.stockImageUrl,
    model3dUrl: evo ? car.evoModel3dUrl : car.stockModel3dUrl,
    evolved: evo,
    t3Unlocked: t3,
    stockQuirk: car.stockQuirk,
    lowGroundClearance: !!car.lowGroundClearance,
  };
}

export function getShopDiscount(run, meta) {
  const origin = ORIGINS.find((o) => o.id === run?.originId);
  const hlLv = meta?.heirlooms?.hl_discount || 0;
  const vipDisc = run?.fingerId === 'vip_blackcard' ? 0.2 : 0;
  return Math.min(0.62, (origin?.carDiscount || 0) * 0.5 + hlLv * 0.07 + vipDisc);
}

export function getCarPrice(carId, originId, meta, hoursLeft = 168) {
  const car = getStarterCar(carId);
  const origin = ORIGINS.find((o) => o.id === originId);
  const hlLv = meta?.heirlooms?.hl_discount || 0;
  const disc = Math.min(0.55, (origin?.carDiscount || 0) + hlLv * 0.07);
  // 第 6～7 天恐慌期车价也微涨 10%，但开局选车保持原价
  const surge = hoursLeft < 49 ? 1.1 : 1.0;
  return Math.max(500, Math.round(car.price * (1 - disc) * surge));
}

export function heirloomCost(hl, cur) {
  return hl.baseCost * (cur + 1) * (cur + 1) + cur * 2;
}

export function upgradeHeirloom(meta, hlId) {
  const hl = HEIRLOOM_UPGRADES.find((h) => h.id === hlId);
  if (!hl) return { ok: false, msg: '未找到该遗产天赋' };
  const cur = meta.heirlooms[hlId] || 0;
  if (cur >= hl.maxLv) return { ok: false, msg: '已升至满级' };
  const cost = heirloomCost(hl, cur);
  if ((meta.reincarnationPts || 0) < cost) {
    return { ok: false, msg: `成长点不足（需 ${cost} 点，当前 ${meta.reincarnationPts || 0} 点）` };
  }
  meta.reincarnationPts -= cost;
  meta.heirlooms[hlId] = cur + 1;
  return { ok: true, msg: `永久天赋【${hl.name}】升至 Lv.${cur + 1}` };
}

export function claimMileagePass(meta, km) {
  const tier = MILEAGE_PASS.find((m) => m.km === km);
  if (!tier) return { ok: false, msg: '无效档位' };
  if (meta.bestKm < km) return { ok: false, msg: `最远里程尚未达到 ${km}km` };
  if (meta.claimedPassKm.includes(km)) return { ok: false, msg: '该档位已领取' };
  meta.claimedPassKm.push(km);
  if (tier.supplyKeys) meta.supplyKeys += tier.supplyKeys;
  if (tier.blackboxKeys) meta.blackboxKeys += tier.blackboxKeys;
  if (tier.vaultCash) meta.vaultCash += tier.vaultCash;
  if (tier.pts) meta.reincarnationPts += tier.pts;
  return { ok: true, msg: `已领取里程战令【${tier.label}】：${tier.rewardText}` };
}

export function isOriginUnlocked(meta, originId) {
  const o = ORIGINS.find((x) => x.id === originId);
  if (!o) return false;
  if (o.unlockType === 'free') return true;
  return Array.isArray(meta?.unlockedOrigins) && meta.unlockedOrigins.includes(originId);
}

export function isCarUnlocked(meta, carId) {
  const c = VEHICLE_CATALOG.find((x) => x.id === carId);
  if (!c) return false;
  if (c.unlockType === 'free') return true;
  return Array.isArray(meta?.unlockedCars) && meta.unlockedCars.includes(carId);
}

export function isFingerUnlocked(meta, fingerId) {
  return (meta?.fingerLevels?.[fingerId] || 0) > 0;
}

export function unlockOriginWithDiamonds(meta, originId) {
  const o = ORIGINS.find((x) => x.id === originId);
  if (!o) return { ok: false, msg: '未找到该出身' };
  if (isOriginUnlocked(meta, originId)) return { ok: false, msg: '该出身已解锁' };
  const cost = o.diamondCost || 100;
  if ((meta.diamonds || 0) < cost) return { ok: false, msg: `钻石不足（需 ${cost} 钻，当前 ${meta.diamonds || 0} 钻）` };
  meta.diamonds -= cost;
  if (!Array.isArray(meta.unlockedOrigins)) meta.unlockedOrigins = ['worker'];
  meta.unlockedOrigins.push(originId);
  return { ok: true, msg: `消耗 ${cost} 钻石永久解锁出身【${o.name}】！` };
}

export function unlockCarWithDiamonds(meta, carId) {
  const c = VEHICLE_CATALOG.find((x) => x.id === carId);
  if (!c) return { ok: false, msg: '未找到该车型' };
  if (isCarUnlocked(meta, carId)) return { ok: false, msg: '该车型购车资格已解锁' };
  if (c.unlockType === 'shard') return { ok: false, msg: `【${c.shortName}】只能靠攒满 30 片碎片解锁` };
  const cost = c.diamondCost || 120;
  if ((meta.diamonds || 0) < cost) return { ok: false, msg: `钻石不足（需 ${cost} 钻，当前 ${meta.diamonds || 0} 钻）` };
  meta.diamonds -= cost;
  if (!Array.isArray(meta.unlockedCars)) meta.unlockedCars = ['bicycle', 'ebike', 'tricycle', 'wuling'];
  meta.unlockedCars.push(carId);
  return { ok: true, msg: `消耗 ${cost} 钻石永久解锁【${c.stockName}】提车资格！` };
}

export function unlockOrUpgradeFingerWithDiamonds(meta, fingerId) {
  const f = GOLDEN_FINGERS.find((x) => x.id === fingerId);
  if (!f) return { ok: false, msg: '未找到该金手指' };
  const curLv = meta.fingerLevels?.[fingerId] || 0;
  if (curLv >= 5) return { ok: false, msg: '该金手指已达满阶 Lv.5' };
  const cost = curLv === 0 ? (f.diamondCost || 240) : Math.round((f.diamondCost || 240) * (0.65 + curLv * 0.45));
  if ((meta.diamonds || 0) < cost) return { ok: false, msg: `钻石不足（需 ${cost} 钻，当前 ${meta.diamonds || 0} 钻）` };
  meta.diamonds -= cost;
  meta.fingerLevels[fingerId] = curLv + 1;
  return {
    ok: true,
    msg: curLv === 0
      ? `消耗 ${cost} 钻石激活金手指【${f.name} Lv.1】！`
      : `消耗 ${cost} 钻石将【${f.name}】升阶至 Lv.${curLv + 1}！`,
  };
}

export function checkMilestoneUnlocks(meta) {
  const unlocked = [];
  if (!Array.isArray(meta.unlockedOrigins)) meta.unlockedOrigins = ['worker'];
  if (!Array.isArray(meta.unlockedCars)) meta.unlockedCars = ['bicycle', 'ebike', 'tricycle', 'wuling'];

  const meets = (item) => {
    if (item.milestoneKm && (meta.bestKm >= item.milestoneKm || meta.totalKm >= item.milestoneKm * 1.6)) return true;
    if (item.milestoneDay && meta.bestDay >= item.milestoneDay) return true;
    if (item.milestoneRuns && meta.runs >= item.milestoneRuns) return true;
    if (item.milestonePvp && meta.pvpWins >= item.milestonePvp) return true;
    if (item.milestoneKills && (meta.totalMonsterKills || 0) >= item.milestoneKills) return true;
    if (item.milestoneWin && (meta.bestAscensionCleared ?? -1) >= 0) return true;
    if (item.milestoneAsc && (meta.bestAscensionCleared ?? -1) >= item.milestoneAsc) return true;
    return false;
  };

  for (const o of ORIGINS) {
    if (o.unlockType !== 'milestone' || meta.unlockedOrigins.includes(o.id)) continue;
    if (meets(o)) { meta.unlockedOrigins.push(o.id); unlocked.push(`出身·${o.name}`); }
  }
  for (const c of VEHICLE_CATALOG) {
    if (c.unlockType !== 'milestone' || meta.unlockedCars.includes(c.id)) continue;
    if (meets(c)) { meta.unlockedCars.push(c.id); unlocked.push(`载具·${c.shortName}`); }
  }
  for (const f of GOLDEN_FINGERS) {
    if (f.unlockType !== 'milestone' || (meta.fingerLevels[f.id] || 0) > 0) continue;
    if (meets(f)) { meta.fingerLevels[f.id] = 1; unlocked.push(`金手指·${f.name}`); }
  }
  return unlocked;
}

export function checkAchievements(run, meta) {
  const newly = [];
  const grant = (id) => {
    if (meta.unlockedAchievements.includes(id)) return;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    meta.unlockedAchievements.push(id);
    if (ach.rewardKeys) meta.supplyKeys += ach.rewardKeys;
    if (ach.rewardBB) meta.blackboxKeys += ach.rewardBB;
    if (ach.rewardPts) meta.reincarnationPts += ach.rewardPts;
    if (ach.rewardBP) meta.blueprintPts = (meta.blueprintPts || 0) + ach.rewardBP;
    meta.diamonds = (meta.diamonds || 0) + 25;
    newly.push(ach.name);
  };

  if (run) {
    if (run.day >= 8) grant('ach_first_day8');
    if (run.evolved) grant('ach_evolve');
    if (run.t3Unlocked) grant('ach_t3_core');
    if (run.originId === 'worker' && run.day >= 20) grant('ach_worker_hero');
    if (run.carId === 'supercar') {
      grant('ach_supercar');
      if (run.evolved) grant('ach_supercar_evo');
    }
    if (run.carId === 'crawler') grant('ach_crawler');
    if (run.carId === 'mining_rig') grant('ach_mining_rig');
    if (run.trailers.length >= 2) grant('ach_train_2');
    if (run.trailers.length >= 4) grant('ach_train_4');
    const syns = getActiveSynergies(run.trailers);
    if (syns.length >= 1) grant('ach_synergy');
    if (syns.some((s) => s.id === 'syn_overclock')) grant('ach_overclock');
    if (run.slappedDay8) grant('ach_slap_ex');
    if (run.bunkerOpenedWithCode) grant('ach_bunker');
    if (run.auctionTrapDone) grant('ach_auction_trap');
    if (run.crew.length >= 3) grant('ach_crew_3');
    if ((run.goldLoot || 0) >= 10) grant('ach_gold_10');
    if (run.km >= 380) grant('ach_zone3');
    if (run.km >= 600) grant('ach_zone4');
    if (run.km >= 1500) grant('ach_endless_1500');
    if (run.worldFlags?.meteor_arc_done) {
      grant('ach_arc_meteor');
      if (!meta.completedArcs.includes('arc_meteor')) meta.completedArcs.push('arc_meteor');
    }
    if (run.worldFlags?.zhou_arc_done) {
      grant('ach_arc_zhou');
      if (!meta.completedArcs.includes('arc_zhou')) meta.completedArcs.push('arc_zhou');
    }
    if (run.worldFlags?.grudge_arc_done) {
      grant('ach_arc_grudge');
      if (!meta.completedArcs.includes('arc_grudge')) meta.completedArcs.push('arc_grudge');
    }
    if (run.worldFlags?.bio_arc_done) {
      grant('ach_arc_bio');
      if (!meta.completedArcs.includes('arc_bio')) meta.completedArcs.push('arc_bio');
    }
    if ((run.arcProgress?.arc_faction || 0) >= 3 && !meta.completedArcs.includes('arc_faction')) {
      meta.completedArcs.push('arc_faction');
    }
    if ((run.arcProgress?.arc_loop || 0) >= 2 && !meta.completedArcs.includes('arc_loop')) {
      meta.completedArcs.push('arc_loop');
    }
    if (Object.values(run.rep || {}).some((v) => v >= 60)) grant('ach_rep_60');
    if (run.ending?.victory) {
      grant('ach_victory');
      if (run.hasWeatherTruth) grant('ach_truth');
      if (run.day <= 40) grant('ach_speedrun');
      if ((run.ascension || 0) >= 3) grant('ach_asc_3');
      if ((run.ascension || 0) >= 6) grant('ach_asc_6');
      if ((run.ascension || 0) >= 10) grant('ach_asc_10');
    }
  }
  if (meta.pvpWins >= 3) grant('ach_pvp_3');
  if ((meta.totalMonsterKills || 0) >= 5) grant('ach_hunt_5');
  if ((meta.totalShopTrades || 0) >= 5) grant('ach_shop_5');
  if ((meta.discoveredMonsters?.length || 0) >= 8) grant('ach_bestiary_8');
  if ((meta.vaultCash || 0) >= 200000) grant('ach_vault_200k');

  return newly;
}

export function getStartingTotalCash(meta, originId) {
  const origin = ORIGINS.find((o) => o.id === originId) || ORIGINS[0];
  const trustBonus = (meta?.heirlooms?.hl_trust || 0) * 45000;
  const vault = meta?.vaultCash || 0;
  return {
    baseCash: origin.cash,
    trustBonus,
    vaultCash: vault,
    total: origin.cash + trustBonus + vault,
  };
}

export function createNewRun(meta, { originId, fingerId, carId, ascension = 0, weekly = false, now = Date.now() }) {
  const origin = ORIGINS.find((o) => o.id === originId) || ORIGINS[0];
  const car = getStarterCar(carId);
  const fLevel = Math.max(1, meta.fingerLevels[fingerId] || 1);
  const ascLv = Math.max(0, Math.min(meta.maxAscensionUnlocked || 0, Math.floor(Number(ascension) || 0)));
  const weeklyInfo = weekly ? { week: weekIndex(now), mutator: weeklyMutator(weekIndex(now)).id } : null;
  const ascCfg = runAscConfig({ ascension: ascLv, weekly: weeklyInfo });

  const cashInfo = getStartingTotalCash(meta, origin.id);
  const vipCashBonus = fingerId === 'vip_blackcard' ? 35000 : 0;
  const totalAvailable = cashInfo.total + vipCashBonus;
  const carCost = getCarPrice(car.id, origin.id, meta, 168);

  let actualCar = car;
  let actualCost = carCost;
  if (totalAvailable < carCost) {
    actualCar = VEHICLE_CATALOG[0];
    actualCost = getCarPrice(actualCar.id, origin.id, meta, 168);
  }

  const usedFromVault = meta.vaultCash || 0;
  meta.vaultCash = 0;

  const cashLeft = Math.max(0, totalAvailable - actualCost);
  if (!meta.ownedCars.includes(actualCar.id)) meta.ownedCars.push(actualCar.id);

  const installed = Array.isArray(origin.initUpgrades) ? [...origin.initUpgrades] : [];
  const initFood = (origin.initFood || 5) + (fingerId === 'space' && fLevel >= 2 ? 6 : 0);
  const extraHours = (fingerId === 'chrono' && fLevel >= 3 ? 24 : 0) - ascCfg.prepHoursPenalty;
  const startHours = Math.max(96, 168 + extraHours);
  // 时间锚点表：满级 2 次、其余 1 次免费回溯（原来满级 3 次，一局四条命让高灾变失去意义）
  const freeRevives = fingerId === 'chrono' ? (fLevel >= 5 ? 2 : 1) : 0;

  const initArmor = actualCar.maxArmor
    + (meta.heirlooms?.hl_armor_mem || 0) * 20
    + getTechLevel(meta, 'tc_hull_alloy') * 35
    + (installed.includes('bumper') ? 36 : 0);

  const initRep = getTechLevel(meta, 'tc_rep_start') * 8;
  const startItems = { it_thermite: 0, it_emp: 0, it_ap_shell: 0, it_flare: 0, it_nanokit: 0, ...(origin.initItems || {}) };
  // 驾驶道具卡：第一次通关前一张都不送（前期必须自己开）；通关过以后每一局各送一张
  const veteran = (meta.bestAscensionCleared ?? -1) >= 0;
  startItems.it_autodrive = (startItems.it_autodrive || 0) + (veteran ? 1 : 0);
  startItems.it_autoloot = (startItems.it_autoloot || 0) + (veteran ? 1 : 0);
  const bombLv = getTechLevel(meta, 'tc_bomb_pack');
  const bombCycle = ['it_thermite', 'it_emp', 'it_ap_shell', 'it_flare', 'it_nanokit'];
  for (let i = 0; i < bombLv; i++) {
    const bid = bombCycle[i % bombCycle.length];
    startItems[bid] = (startItems[bid] || 0) + 1;
  }

  const run = {
    runId: Date.now(),
    runNumber: meta.runs + 1,
    ascension: ascLv,
    grit: gritStacksFor(meta, ascLv, !!weeklyInfo),
    beddingView: Array.isArray(meta.beddingLaid) ? meta.beddingLaid.slice(0, 4) : [],
    weekly: weeklyInfo,
    endlessMode: false,
    endlessRing: 0,
    originId: origin.id,
    originName: origin.name,
    fingerId,
    fingerLevel: fLevel,
    carId: actualCar.id,
    evolved: false,
    evolvedBranch: null,
    t3Unlocked: false,
    evoPath: [],
    stance: 'cruise',
    phase: 'prep',
    hoursLeft: startHours,
    day: 1,
    km: 0,
    cash: cashLeft,
    vaultWithdrawn: usedFromVault,
    pendingVaultDeposit: 0,
    usedCashOuts: [],
    goldLoot: 0,
    bioCrystals: 0,
    techChips: 0,
    items: startItems,
    armedItemId: null,
    activeCombat: null,
    routeChoices: [],
    lastDamageSource: null,
    weatherId: 'clear_ice',
    nextWeatherId: 'blizzard_spike',
    boughtFlashDeals: [],
    prepHustleCount: 0,
    relics: [],
    pendingRelicChoices: [],
    devourKills: 0,
    bounties: RUN_BOUNTIES_DEF.map((b) => ({ id: b.id, progress: 0, claimed: false })),
    shopBuffs: { attack: 0, maxArmor: 0, warmth: 0, maxTrailers: 0, speedBonus: 0, fuelSave: 0 },
    boughtShopOffers: [],
    worldFlags: {},
    arcProgress: { arc_main: 0, arc_side: 0, arc_meteor: 0, arc_zhou: 0, arc_grudge: 0, arc_bio: 0, arc_faction: 0, arc_loop: 0, arc_arkzero: 0, arc_smuggler: 0, arc_convoy: 0, arc_ai: 0, arc_refugee: 0, arc_arena: 0 },
    rep: { caravan: initRep, military: initRep, survivor: initRep, syndicate: initRep },
    activeDungeon: null,
    globalChat: [],
    lobby: null,
    otherworldMark: 0,
    redLights: { ran: 0, waited: 0 },
    chatStageKey: '',
    chatUsedActions: [],
    chatClaimedIds: [],
    npcTopicsUsed: [],
    recentWorldEvents: [],
    npcChatLogs: {},
    npcFreeBonusUsed: [],
    huntsToday: 0,
    huntDay: -1,
    monsterKills: 0,
    armor: initArmor,
    fuel: origin.initFuel || 18,
    food: initFood,
    scrap: origin.initScrap || 16,
    med: origin.initMed || 2,
    morale: 86,
    humanity: 0,
    tyrantScore: 0,
    geneBonus: 0,
    chronoRevivesLeft: freeRevives,
    installedUpgrades: installed,
    trailers: [],
    crew: [],
    grudges: [],
    intel: new Set(meta.intel || []),
    usedPrepEvents: [],
    usedOnceEvents: [],
    usedWrecks: [],
    usedMirrors: [],
    recentEventIds: [],
    scavengedDay: -1,
    repairedDay: -1,
    pvpDay: -1,
    defeatedBosses: [],
    triggeredDisasters: [],
    prestigeEventShown: false,
    slappedDay8: false,
    bunkerOpenedWithCode: false,
    auctionTrapDone: false,
    hasWeatherTruth: false,
    pendingEvent: null,
    lastEventOutcome: null,
    lastResultText: `你猛地惊醒在床头，距离零下六十度极寒灾变仅剩 ${startHours} 小时。\n${usedFromVault > 0 ? `【开局资金到账 +¥${usedFromVault.toLocaleString()}】` : ''}你刚以 ¥${actualCost.toLocaleString()} 提走原厂【${actualCar.stockName}】，手头余款 ¥${cashLeft.toLocaleString()}。趁超市还没涨价、汽修厂还能合法装柴暖与雪地胎，立刻行动！`,
    logs: [
      `[前七天 · 余${startHours}h] 第 ${meta.runs + 1} 局：4S店提车「${actualCar.stockName}」，激活「${getFingerName(fingerId)} Lv.${fLevel}」。`,
    ],
    supplyKeys: 0,
    blackboxKeys: 0,
    pvpWins: 0,
    adExtraPrepUsed: false,
    reviveUsed: false,
    combatFlash: 0,
    ending: null,
  };

  checkAchievements(run, meta);
  refreshGlobalChat(run, meta);

  if (actualCar.prestige) {
    run.prestigeEventShown = true;
    run.pendingEvent = refEvent(buildPrestigeCarEvent(actualCar.stockName), { kind: 'prestige', car: actualCar.stockName });
  } else {
    const prologue = getNextMainStory(run, meta);
    if (prologue) run.pendingEvent = prologue;
  }
  return run;
}

// 安全放弃本局（如果在前7天和平期放弃，退回你带进来的开局资金，但清空本局套现信托，绝无刷钱漏洞！）
export function abandonRunSafely(run, meta) {
  if (!run || run.phase === 'ended') return;
  if (run.phase === 'prep' && run.vaultWithdrawn > 0) {
    meta.vaultCash = (meta.vaultCash || 0) + run.vaultWithdrawn;
  }
}

export function getFingerName(id) {
  return GOLDEN_FINGERS.find((f) => f.id === id)?.name || '未知金手指';
}

export function getStarterCar(carId) {
  return VEHICLE_CATALOG.find((c) => c.id === carId) || VEHICLE_CATALOG[0];
}

export function getCrewDef(id) {
  return CREW_CATALOG.find((c) => c.id === id);
}

export function recruitCrew(run, crewId) {
  if (run.crew.some((c) => c.id === crewId)) return false;
  const def = getCrewDef(crewId);
  if (!def) return false;
  run.crew.push({ id: crewId, name: def.name, role: def.role, bond: 25, talkedDay: -1, giftedDay: -1 });
  return true;
}

export function talkToCrew(run, meta, crewId) {
  const member = run.crew.find((c) => c.id === crewId);
  const def = getCrewDef(crewId);
  if (!member || !def) return { ok: false, msg: '车上没有该专家' };
  const stats = computeVehicleStats(run, meta);
  const car = getStarterCar(run.carId);

  let line = def.lines.normal;
  if (run.armor < stats.maxArmor * 0.4) line = def.lines.lowArmor;
  else if (car.prestige) line = def.lines.prestigeCar;
  else if (member.bond >= 70) line = def.lines.highBond;

  let bonusMsg = '';
  if (member.talkedDay !== run.day) {
    member.talkedDay = run.day;
    member.bond = Math.min(100, member.bond + 6);
    run.morale = Math.min(100, run.morale + 3);
    bonusMsg = `（好感 +6 → ${member.bond}，士气 +3）`;
  }
  const full = `${def.name}（${def.role}）：${line}${bonusMsg}`;
  run.lastResultText = full;
  pushLog(run, full);
  return { ok: true, text: full };
}

export function giftCrew(run, meta, crewId) {
  const member = run.crew.find((c) => c.id === crewId);
  const def = getCrewDef(crewId);
  if (!member || !def) return { ok: false, msg: '车上没有该专家' };
  if (member.giftedDay === run.day) return { ok: false, msg: '今天已经送过补给，明天再来' };

  const pref = def.giftPref;
  if (pref === 'scrap') { if (run.scrap < 10) return { ok: false, msg: '废铁不足 10' }; run.scrap -= 10; }
  else if (pref === 'food') { if (run.food < 2) return { ok: false, msg: '口粮不足 2 天' }; run.food -= 2; }
  else if (pref === 'med') { if (run.med < 1) return { ok: false, msg: '药品不足 1' }; run.med -= 1; }
  else if (pref === 'fuel') { if (run.fuel < 10) return { ok: false, msg: '柴油不足 10L' }; run.fuel -= 10; }

  member.giftedDay = run.day;
  const bondGain = run.fingerId === 'rebate' && run.fingerLevel >= 3 ? 36 : 22;
  member.bond = Math.min(100, member.bond + bondGain);
  run.morale = Math.min(100, run.morale + 10);

  let rebateNote = '';
  if (run.fingerId === 'rebate') {
    run.goldLoot += 1;
    rebateNote = ' 【百倍返还：额外回赠 1 块黄金！】';
  }
  if (crewId === 'shenqiu' && member.bond >= 75 && !run.intel.has('tower_9901')) {
    run.intel.add('tower_9901');
    rebateNote += ' 沈秋交出血雾实验塔密钥【9901】！';
  }

  const msg = `向【${def.name}】赠予专属补给：好感 +${bondGain}（当前 ${member.bond}），士气 +10。${rebateNote}`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function setDrivingStance(run, stanceId) {
  if (!DRIVING_STANCES.some((s) => s.id === stanceId)) return false;
  run.stance = stanceId;
  return true;
}

export function hasRelic(run, relicId) {
  return Array.isArray(run?.relics) && run.relics.includes(relicId);
}

export function offerRelicDraft(run) {
  if (!run || run.phase !== 'highway') return false;
  const pool = ROGUELITE_RELICS.filter((r) => !(run.relics || []).includes(r.id));
  if (pool.length === 0) return false;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  run.pendingRelicChoices = shuffled.slice(0, Math.min(3, shuffled.length)).map((r) => r.id);
  return true;
}

export function chooseRelic(run, meta, relicId) {
  if (!Array.isArray(run?.pendingRelicChoices) || !run.pendingRelicChoices.includes(relicId)) {
    return { ok: false, msg: '无效的车魂模组选项' };
  }
  const rel = ROGUELITE_RELICS.find((r) => r.id === relicId);
  if (!rel) return { ok: false, msg: '未找到该模组' };
  if (!Array.isArray(run.relics)) run.relics = [];
  if (!run.relics.includes(relicId)) run.relics.push(relicId);
  run.pendingRelicChoices = [];
  const msg = `装配传奇车魂模组【${rel.name}】（${rel.tag}）：${rel.desc}`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg, relic: rel };
}

function progressBounty(run, bountyId, delta = 1) {
  if (!Array.isArray(run?.bounties)) return;
  const b = run.bounties.find((x) => x.id === bountyId);
  const def = RUN_BOUNTIES_DEF.find((d) => d.id === bountyId);
  if (!b || !def || b.claimed) return;
  b.progress = Math.min(def.target, (b.progress || 0) + delta);
}

export function claimRunBounty(run, meta, bountyId) {
  if (!run || !Array.isArray(run.bounties)) return { ok: false, msg: '无可用悬赏' };
  const b = run.bounties.find((x) => x.id === bountyId);
  const def = RUN_BOUNTIES_DEF.find((d) => d.id === bountyId);
  if (!b || !def) return { ok: false, msg: '未找到该悬赏' };
  if (b.claimed) return { ok: false, msg: '该悬赏奖励已领取' };
  if ((b.progress || 0) < def.target) return { ok: false, msg: `进度不足 (${b.progress || 0}/${def.target})` };

  b.claimed = true;
  const rw = def.reward || {};
  if (rw.supplyKeys) meta.supplyKeys += rw.supplyKeys;
  if (rw.blackboxKeys) meta.blackboxKeys += rw.blackboxKeys;
  if (rw.scrap) run.scrap += rw.scrap;
  if (rw.fuel) run.fuel += rw.fuel;
  if (rw.goldLoot) run.goldLoot += rw.goldLoot;
  if (rw.bioCrystals) run.bioCrystals = (run.bioCrystals || 0) + rw.bioCrystals;
  if (rw.techChips) run.techChips = (run.techChips || 0) + rw.techChips;
  if (rw.nano) run.items.it_nanokit = (run.items.it_nanokit || 0) + rw.nano;

  const msg = `悬赏达成领奖【${def.title}】：获得 ${def.rewardText}！`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function getWeatherDef(id) {
  return HIGHWAY_WEATHERS.find((w) => w.id === id) || HIGHWAY_WEATHERS[0];
}

export function getVehicleUltimate(carId) {
  for (const u of Object.values(VEHICLE_ULTIMATES)) {
    if (u.cars.includes(carId)) return u;
  }
  return VEHICLE_ULTIMATES.ram_rush;
}

/** 当前季节（筹备期返回 prep） */
const CAR_STAR_MAX_FOR_COOL = 5;
/** 车内超过这个温度就开始中暑、热伤 */
export const HEAT_SAFE_TEMP = 40;

const seasonDefText = (id) => seasonDef(id).desc;
export function getSeason(run) {
  return seasonOfDay(run?.day || 1, run?.phase);
}

export function getOutsideTemp(run) {
  if (run.phase === 'prep') return 16 - Math.floor(Math.max(0, 168 - run.hoursLeft) / 28);
  // 季节曲线（寒冬最冷零下一百度、酷暑最热上百度）+ 战区差异 + 灾变等级 + 无尽深渊 + 当天天气
  const zoneIdx = Math.max(0, Math.min(4, (getZoneForKm(run.km).index || 1) - 1));
  const base = seasonBaseTemp(run.day || 8);
  const hot = base > 0;
  const zoneOff = hot ? ZONE_HOT_OFFSET[zoneIdx] * Math.min(1, base / 60) : ZONE_COLD_OFFSET[zoneIdx];
  const asc = runAscConfig(run);
  const ascOff = hot ? Math.abs(asc.tempDelta || 0) * 0.5 : (asc.tempDelta || 0);
  const ring = run.endlessMode ? (run.endlessRing || 0) : 0;
  const endlessOff = hot ? ring * 3 : ring * -5;
  const wDef = getWeatherDef(run.weatherId);
  const temp = base + zoneOff + ascOff + endlessOff + (wDef.tempDelta || 0);
  return Math.round(Math.max(TEMP_MIN, Math.min(TEMP_MAX, temp)));
}

export function getActiveSynergies(trailers) {
  const active = [];
  if (!Array.isArray(trailers) || trailers.length < 2) return active;
  for (const syn of TRAILER_SYNERGIES) {
    const [a, b] = syn.pair;
    for (let i = 0; i < trailers.length - 1; i++) {
      const x = trailers[i];
      const y = trailers[i + 1];
      if ((x === a && y === b) || (x === b && y === a)) {
        active.push({ ...syn, pairIndex: i });
        break;
      }
    }
  }
  return active;
}

export function getEvolutionStatus(run, meta = null) {
  const milInstalled = (run.installedUpgrades || []).filter((id) => {
    const up = CHASSIS_UPGRADES.find((u) => u.id === id);
    return up && up.phase === 'highway';
  }).length;
  const techDisc = 1 - getTechLevel(meta, 'tc_evo_craft') * 0.1;
  const zhouDisc = run.crew.some((c) => c.id === 'zhou') ? 0.8 : 1;
  const scrapNeed = Math.max(15, Math.round(EVOLVE_SCRAP_COST * zhouDisc * techDisc));
  return {
    evolved: !!run.evolved,
    evolvedBranch: run.evolvedBranch || null,
    t3Unlocked: !!run.t3Unlocked,
    milInstalled,
    milNeed: EVOLVE_MIN_MILITARY_MODS,
    scrapNeed,
    canEvolve: run.phase === 'highway' && !run.evolved && milInstalled >= EVOLVE_MIN_MILITARY_MODS && run.scrap >= scrapNeed,
  };
}

// 下一级进化：3 级起每级二选一。花废铁（5 级起加芯片、6 级起加晶核），还要开到一定里程
export function getEvoNextStatus(run, meta = null) {
  const ev = evoState(run);
  const car = ev.car;
  const level = ev.level;
  if (!run.evolved) return { level, maxed: false, needBranch: true, canAdvance: false, children: [] };
  if (level >= EVO_MAX_LEVEL) return { level, maxed: true, canAdvance: false, children: [] };
  const kids = evoChildren(car, ev.branchIdx, ev.path) || [];
  const cost = evoCost(car, level + 1);
  const techDisc = 1 - getTechLevel(meta, 'tc_evo_craft') * 0.1;
  const zhouDisc = run.crew.some((c) => c.id === 'zhou') ? 0.85 : 1;
  const scrapNeed = Math.max(20, Math.round(cost.scrap * zhouDisc * techDisc));
  const kmOk = (run.km || 0) >= cost.km;
  const lack = [];
  if (!kmOk) lack.push(`开到 ${cost.km} 公里`);
  if (run.scrap < scrapNeed) lack.push(`废铁 ${run.scrap}/${scrapNeed}`);
  if ((run.techChips || 0) < cost.chips) lack.push(`芯片 ${run.techChips || 0}/${cost.chips}`);
  if ((run.bioCrystals || 0) < cost.crystals) lack.push(`晶核 ${run.bioCrystals || 0}/${cost.crystals}`);
  return {
    level, maxed: false, nextLevel: level + 1,
    children: kids.map((dir, idx) => ({ dir, idx, name: evoNodeName(car, ev.branchIdx, [...ev.path, idx]) })),
    scrapNeed, chipNeed: cost.chips, crystalNeed: cost.crystals, kmNeed: cost.km, kmOk,
    lack,
    canAdvance: run.phase === 'highway' && lack.length === 0,
  };
}

// 旧接口（T3 卡片、模拟机器人在用）：「T3」现在就是「下一级」
export function getT3Status(run, meta = null) {
  const car = getStarterCar(run.carId);
  if (!car.branches?.length) return { available: false, unlocked: false, canUnlock: false };
  const st = getEvoNextStatus(run, meta);
  return {
    available: true,
    unlocked: st.level >= 3,
    maxed: !!st.maxed,
    t3: car.t3Upgrade,
    level: st.level,
    scrapNeed: st.scrapNeed || 0,
    chipNeed: st.chipNeed || 0,
    crystalNeed: st.crystalNeed || 0,
    canUnlock: !!st.canAdvance,
  };
}

export function advanceEvolution(run, meta, choice = 0) {
  if (run.phase !== 'highway') return { ok: false, msg: '需进入末日公路后才能继续进化' };
  if (!run.evolved) return { ok: false, msg: '请先完成 2 级分支重装' };
  const st = getEvoNextStatus(run, meta);
  if (st.maxed) return { ok: false, msg: '座驾已经进化到 9 级' };
  if (!st.canAdvance) return { ok: false, msg: `还差：${st.lack.join('、')}` };
  const idx = choice ? 1 : 0;
  const pick = st.children[idx];
  run.scrap -= st.scrapNeed;
  run.techChips = (run.techChips || 0) - st.chipNeed;
  run.bioCrystals = (run.bioCrystals || 0) - st.crystalNeed;
  run.evoPath = [...(run.evoPath || []), idx];
  run.t3Unlocked = true;
  if (!meta.t3Cars.includes(run.carId)) meta.t3Cars.push(run.carId);
  meta.evoBest = meta.evoBest || {};
  meta.evoBest[run.carId] = Math.max(meta.evoBest[run.carId] || 0, st.nextLevel);
  const newStats = computeVehicleStats(run, meta);
  run.armor = Math.min(newStats.maxArmor, run.armor + 20 + 8 * st.nextLevel);
  run.morale = Math.min(100, run.morale + 8);
  const achNew = checkAchievements(run, meta);
  const msg = `进化到 ${st.nextLevel} 级：【${pick.name}】！${achNew.length ? `（解锁成就：${achNew.join('、')}）` : ''}`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg, level: st.nextLevel, name: pick.name, dir: pick.dir };
}

// 兼容旧调用：升一级，默认走左边
export function upgradeVehicleT3(run, meta, choice = 0) {
  return advanceEvolution(run, meta, choice);
}

// T1 原厂民用车 → T2 专属分支重装觉醒（12车 × 2条路线 = 24种构筑！）
export function evolveVehicle(run, meta, branchId = null) {
  if (run.phase !== 'highway') return { ok: false, msg: '和平年代禁止私自重装爆改，需进入第 8 天末日后进行' };
  if (run.evolved) return { ok: false, msg: '座驾已经走上 2 级分支，3 级起在「进化路线」里逐级二选一' };
  const st = getEvolutionStatus(run, meta);
  if (st.milInstalled < st.milNeed) {
    return { ok: false, msg: `还需安装 ${st.milNeed - st.milInstalled} 件【末日武装改装件】` };
  }
  if (run.scrap < st.scrapNeed) {
    return { ok: false, msg: `分支重装爆改需要 ${st.scrapNeed} 废铁（当前 ${run.scrap}）` };
  }

  const car = getStarterCar(run.carId);
  const branch = (branchId && car.branches?.find((b) => b.id === branchId)) || car.branches?.[0];
  if (!branch) return { ok: false, msg: '未找到该车型进化分支' };

  run.scrap -= st.scrapNeed;
  run.evolved = true;
  run.evolvedBranch = branch.id;
  progressBounty(run, 'b_evolve', 1);
  if (!meta.evolvedCars.includes(run.carId)) meta.evolvedCars.push(run.carId);
  if (!meta.unlockedBranches.includes(branch.id)) meta.unlockedBranches.push(branch.id);
  const newStats = computeVehicleStats(run, meta);
  run.armor = Math.min(newStats.maxArmor, run.armor + (branch.bonus.maxArmor || 75));
  run.morale = Math.min(100, run.morale + 18);

  const achNew = checkAchievements(run, meta);
  const msg = `钢铁觉醒！原厂【${car.stockName}】走上分支路线【${branch.name}】（${branch.tag}）！彻底解除原厂雪地限制，3 级起每升一级都是二选一！${achNew.length ? `（解锁成就：${achNew.join('、')}）` : ''}`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg, branch };
}

export function computeVehicleStats(run, meta) {
  const car = getStarterCar(run.carId);
  const origin = ORIGINS.find((o) => o.id === run.originId) || ORIGINS[0];
  const stance = DRIVING_STANCES.find((s) => s.id === run.stance) || DRIVING_STANCES[1];
  const disp = getVehicleDisplay(run);
  const branchBonus = disp.branch?.bonus || {};
  // 3 级起的进化加成（原来一步到位的 T3 加成已经拆进这里，逐级给）
  const evoSt = evoState(run);
  const t3Bonus = evoSt.level >= 3 ? evoSt.bonus : {};
  const sb = run.shopBuffs || {};

  let maxArmor = car.maxArmor
    + (meta?.heirlooms?.hl_armor_mem || 0) * 20
    + getTechLevel(meta, 'tc_hull_alloy') * 35
    + (run.evolved ? (branchBonus.maxArmor || 80) : 0)
    + (t3Bonus.maxArmor || 0)
    + (sb.maxArmor || 0)
    + (hasRelic(run, 'rl_blood_devour') ? (run.devourKills || 0) * 10 : 0);
  let maxFuel = car.maxFuel
    + (run.evolved ? (branchBonus.maxFuel || 35) : 0)
    + (t3Bonus.maxFuel || 0);
  let fuelBurn = car.fuelBurn
    - getTechLevel(meta, 'tc_cryo_engine')
    - (run.evolved ? (branchBonus.fuelSave || 0) : 0)
    - (t3Bonus.fuelSave || 0)
    - (sb.fuelSave || 0);
  let warmthPower = car.baseWarmth
    + getTechLevel(meta, 'tc_auto_weld') * 4
    + (run.evolved ? (branchBonus.warmth || 14) : 0)
    + (t3Bonus.warmth || 0)
    + (sb.warmth || 0);
  // 隔热冷却（酷暑用）：车型越大越扛热，阶位（进化、T3）和车辆星级是大头
  let coolPower = 4 + (car.tier || 0) * 5
    + (run.evolved ? 16 : 0)
    + (run.t3Unlocked ? 24 : 0)
    + (t3Bonus.cool || 0)
    + Math.min(CAR_STAR_MAX_FOR_COOL, Number(meta?.carStars?.[run.carId]) || 0) * 2;
  let attack = car.baseAttack
    + (origin.initCombat || 0)
    + (meta?.heirlooms?.hl_armor_mem || 0) * 6
    + getTechLevel(meta, 'tc_hull_alloy') * 12
    + ((run.rep?.military || 0) >= 60 ? 40 : 0)
    + (run.geneBonus || 0)
    + (run.evolved ? (branchBonus.attack || 45) : 0)
    + (t3Bonus.attack || 0)
    + (sb.attack || 0)
    + (hasRelic(run, 'rl_blood_devour') ? (run.devourKills || 0) * 6 : 0);
  let speedBonus = (car.speedBonus || 0)
    + (origin.speedBonus || 0)
    + getTechLevel(meta, 'tc_cryo_engine') * 3
    + ((run.rep?.survivor || 0) >= 30 ? 4 : 0)
    + stance.speedDelta
    + (run.evolved ? (branchBonus.speedBonus || 4) : 0)
    + (t3Bonus.speedBonus || 0)
    + (sb.speedBonus || 0)
    + (hasRelic(run, 'rl_turbo_drift') ? 6 : 0);
  let maxTrailers = car.maxTrailers
    + (origin.extraTrailerSlot || 0)
    + (meta?.heirlooms?.hl_hitch_mem || 0)
    + (run.evolved ? (branchBonus.maxTrailers || 1) : 0)
    + (t3Bonus.maxTrailers || 0)
    + (sb.maxTrailers || 0);

  let dailyFood = (run.evolved ? (branchBonus.dailyFood || 0) : 0) + (t3Bonus.dailyFood || 0);
  let dailyScrap = (run.evolved ? (branchBonus.dailyScrap || 0) : 0) + (t3Bonus.dailyScrap || 0);
  let dailyHeal = getTechLevel(meta, 'tc_auto_weld') * 6 + (run.evolved ? (branchBonus.dailyHeal || 0) : 0) + (t3Bonus.dailyHeal || 0);
  let dailyMorale = ((run.rep?.survivor || 0) >= 30 ? 4 : 0) + (run.evolved ? (branchBonus.dailyMorale || 0) : 0) + (t3Bonus.dailyMorale || 0);

  const factionCounterMap = { human: 0, mutant: 0, mech: 0, eldritch: 0 };
  const addCounter = (fList, val) => {
    if (!Array.isArray(fList)) return;
    for (const f of fList) {
      if (factionCounterMap[f] !== undefined) factionCounterMap[f] += val;
    }
  };
  let allCounter = (run.evolved ? (branchBonus.allCounter || 0) : 0) + (t3Bonus.allCounter || 0);
  if (run.evolved) addCounter(branchBonus.counterFactions, 0.25);
  for (const [f, v] of Object.entries(t3Bonus.counter || {})) if (factionCounterMap[f] !== undefined) factionCounterMap[f] += v;

  for (const upId of run.installedUpgrades) {
    const up = CHASSIS_UPGRADES.find((u) => u.id === upId);
    if (!up) continue;
    maxArmor += up.armorBonus || 0;
    attack += up.attackBonus || 0;
    warmthPower += up.warmthBonus || 0;
    coolPower += up.coolBonus || 0;
    fuelBurn -= up.fuelSave || 0;
    speedBonus += up.speedBonus || 0;
    maxTrailers += up.extraTrailerSlot || 0;
    addCounter(up.counterFactions, 0.2);
  }

  for (const trId of run.trailers) {
    const tr = TRAILER_CATALOG.find((t) => t.id === trId);
    if (!tr) continue;
    const star = Math.max(1, (meta?.trailerBlueprints?.[trId]) || 1);
    const mult = 1 + (star - 1) * 0.18;
    maxArmor += Math.round((tr.stats.armor || 0) * mult);
    attack += Math.round((tr.stats.attack || 0) * mult);
    warmthPower += Math.round((tr.stats.warmth || 0) * mult);
    coolPower += Math.round((tr.stats.cool || 0) * mult);
    fuelBurn -= tr.stats.fuelSave || 0;
    dailyFood += tr.stats.foodPerDay || 0;
    dailyScrap += tr.stats.scrapPerDay || 0;
    dailyHeal += tr.stats.healPerDay || 0;
    dailyMorale += tr.stats.moralePerDay || 0;
    addCounter(tr.counterFactions, 0.15);
  }

  let crewSynMult = 0;
  for (const c of run.crew) {
    const def = getCrewDef(c.id);
    if (!def) continue;
    const bondFactor = 1 + (c.bond || 25) / 200;
    attack += Math.round((def.attackBonus || 0) * bondFactor);
    dailyHeal += def.dailyHeal || 0;
    dailyMorale += def.dailyMorale || 0;
    warmthPower += def.warmthBonus || 0;
    crewSynMult += def.synergyMult || 0;
    if (run.fingerId === 'contract' && run.fingerLevel >= 2) attack += 10;
  }

  const activeSynergies = getActiveSynergies(run.trailers);
  const synMult = 1 + (origin.synergyBonus || 0) + crewSynMult + (run.fingerId === 'workbench' && run.fingerLevel >= 5 ? 0.35 : 0);
  let moraleLock = run.fingerId === 'radio' && run.fingerLevel >= 5;
  for (const syn of activeSynergies) {
    attack += Math.round((syn.attackBonus || 0) * synMult);
    dailyFood += syn.foodBonus || 0;
    dailyScrap += syn.scrapBonus || 0;
    warmthPower += syn.warmthBonus || 0;
    if (syn.moraleLock) moraleLock = true;
  }

  if (run.fingerId === 'blackbox') attack += [0, 14, 24, 36, 50, 62][run.fingerLevel] || 14;
  if (run.fingerId === 'swarm') attack += [0, 34, 50, 68, 90, 108][run.fingerLevel] || 34;
  if (run.fingerId === 'workbench' && run.fingerLevel >= 2) attack = Math.round(attack * (run.fingerLevel >= 4 ? 1.3 : 1.15));
  if (run.fingerId === 'gene') warmthPower += 12 + run.fingerLevel * 4;
  if (run.fingerId === 'furnace_god') { dailyScrap += 12; dailyHeal += 14; warmthPower += 22; }
  if (run.fingerId === 'mech_overmind') { attack += 42 + run.fingerLevel * 10; factionCounterMap.mech += 0.35; }
  if (run.fingerId === 'karma_eye') { allCounter += 0.25; }

  const tCount = run.trailers.length;
  // v5.0 物理逻辑 1：拖挂车厢真实牵引负重（每挂 1 节额外 +2L 油耗，靠核电舱/太阳能/引擎科技对冲）
  fuelBurn += tCount * 2;

  // v5.0 物理逻辑 2：载具货舱载重上限与超载惩罚
  const maxCargo = (car.maxCargo || 60)
    + tCount * 35
    + (run.fingerId === 'space' ? run.fingerLevel * 50 : 0)
    + (['wuling_cargo', 'bus_ark', 'rig_city'].includes(run.evolvedBranch) ? 70 : 0)
    + (hasRelic(run, 'rl_turbo_drift') ? 60 : 0);
  const cargoUsed = Math.round(
    (run.food || 0) * 1.5
    + (run.scrap || 0) * 0.5
    + (run.med || 0) * 1.5
    + Math.max(0, (run.fuel || 0) - maxFuel) * 0.4
  );
  const isOverloaded = cargoUsed > maxCargo;
  if (isOverloaded) {
    fuelBurn = Math.round(fuelBurn * 1.25);
    speedBonus -= 4;
  }

  const wDef = run.phase === 'highway' ? getWeatherDef(run.weatherId) : null;
  if (wDef) speedBonus += (wDef.speedDelta || 0);
  const ascFuel = runAscConfig(run).fuelMult || 1;
  const siphonMult = run.fingerId === 'fuel_siphon' ? 0.65 : 1;
  fuelBurn = Math.max(2, Math.round(fuelBurn * (1 - (origin.fuelSavePct || 0)) * stance.fuelMult * ascFuel * (wDef?.fuelMult || 1) * siphonMult * (1 + comfortBonus(run, meta).fuelBurnPct)));

  // v5.0 物理逻辑 3：真实极寒热力学（原厂无柴暖五菱在 -42℃ 会真实失温结冰！）
  // v13 四季：酷暑外面上百度，车内温度看隔热冷却能力
  const outsideTemp = getOutsideTemp(run);
  const season = getSeason(run);
  if (run.fingerId === 'frost_sovereign' && outsideTemp < 0) {
    attack += Math.round(Math.min(80, Math.abs(outsideTemp)) * 1.8);
  }
  if (run.fingerId === 'frost_sovereign') coolPower += 20;   // 冰霜之主自带寒气，酷暑也比别人好过
  if (run.coolBuff && (run.coolBuff.untilDay || 0) >= (run.day || 0)) coolPower += run.coolBuff.cool || 0;
  const nightRun = run.stance === 'stealth';                  // 熄灯潜行 = 夜里赶路，避开日头
  // 车里铺的床被、身上的外衣、吃过的热食（最多 +14℃）
  const comfort = comfortBonus(run, meta);
  const hotSide = run.phase !== 'prep' && outsideTemp >= 20;
  let insideTemp;
  if (run.phase === 'prep') insideTemp = 22;
  else if (hotSide) {
    // 空调要烧油：没油就只剩车身隔热
    insideTemp = Math.max(22, Math.round(outsideTemp - coolPower - (run.fuel > 0 ? 16 : 0) - (nightRun ? 10 : 0)));
  } else {
    insideTemp = Math.min(26, Math.round(outsideTemp + warmthPower + comfort.warm + (run.fuel > 0 ? 18 : 0)));
    if (run.fingerId === 'gene' && run.fingerLevel >= 5) insideTemp = Math.max(6, insideTemp);
    if (run.fingerId === 'frost_sovereign') insideTemp = Math.max(16, insideTemp);
    if (hasRelic(run, 'rl_frost_thorns')) insideTemp = Math.max(12, insideTemp);
  }
  // 酷暑：空调和冷却拉高油耗；阶位不够的车在 80℃ 以上路面沥青发软，开不快
  if (hotSide && outsideTemp > 30) fuelBurn = Math.round(fuelBurn * (1 + Math.min(0.4, (outsideTemp - 30) / 220)));

  let stageName = disp.shortName;
  if (tCount >= 4) stageName = '陆地移动方舟';
  else if (tCount >= 3) stageName = '废土钢铁长龙';
  else if (tCount >= 2) stageName = '末日公路列车';
  else if (tCount >= 1) stageName = `${disp.shortName}·牵引编队`;

  const hasLowClearanceRisk = !!car.lowGroundClearance && !run.evolved && !run.installedUpgrades.includes('snow_tires');

  // v9.0 真实巡航车速 (km/h)：由基础车型、进化阶位、雪地胎/氮气、行车姿态、天气与油量共同决定！
  const baseKmhMap = {
    bicycle: 24, ebike: 44, tricycle: 38, wuling: 64,
    pickup: 76, suv: 82, rv: 70, bus: 68,
    zeekr: 108, cybertruck: 94, supercar: 126,
    truck: 74, crawler: 72, mining_rig: 66,
    px_neon: 132, px_mecha: 62, px_bus: 70, px_hover: 118,
  };
  const stanceMult = run.stance === 'stealth' ? 0.65 : run.stance === 'dominant' ? 1.28 : 1.0;
  const weatherMult = wDef?.id === 'blizzard_spike' ? 0.84 : wDef?.id === 'clear_ice' ? 1.08 : 1.0;
  // 季节路况：春汛泥泞；酷暑 80℃ 以上，没进化的车轮胎和沥青都发软
  const seasonMult = season.id === 'spring' ? 0.92
    : (hotSide && outsideTemp >= 80 && !run.evolved) ? 0.85 : 1.0;
  const rawKmh = (baseKmhMap[car.id] || 68)
    + (run.evolved ? 18 : 0)
    + (run.t3Unlocked ? 16 : 0)
    + Math.max(-14, speedBonus * 2.1);
  const cruiseSpeedKmh = (run.fuel || 0) <= 0
    ? 14
    : Math.max(18, Math.min(188, Math.round(rawKmh * stanceMult * weatherMult * seasonMult * (isOverloaded ? 0.86 : 1))));

  // 车魂精通：科技全满后用蓝图点继续升，每级战力、车甲上限各 +3%，没有上限
  // 再乘这台车的星级（载具碎片升星，每星 +6%）
  const masteryMult = (1 + MASTERY_PER_LEVEL * (meta?.masteryLv || 0)) * (1 + GRIT_PER_STACK * (run.grit || 0)) * carStarMult(run, meta);
  return {
    maxArmor: Math.round(maxArmor * masteryMult),
    maxFuel,
    fuelBurn,
    outsideTemp,
    insideTemp,
    warmthPower,
    coolPower,
    season,
    heatRisk: hotSide && insideTemp > HEAT_SAFE_TEMP,
    cruiseSpeedKmh,
    combatPower: Math.max(12, Math.round(attack * masteryMult)),
    speedBonus,
    maxTrailers,
    maxCargo,
    cargoUsed,
    isOverloaded,
    activeSynergies,
    dailyFood,
    dailyScrap,
    dailyHeal,
    dailyMorale: dailyMorale + comfort.moraleDaily,
    moraleLock,
    stageName,
    hasLowClearanceRisk,
    factionCounterMap,
    allCounter,
    branchBonus,
    evo: evoSt.level >= 3 ? evoSt.bonus : null,     // 进化树给的机制（开火、冲撞、战利品、人物等），车战和结算里读
    evoLevel: evoSt.level,
    zone: getZoneForKm(run.km),
  };
}

// ---------- 实际开车：路上的障碍 ----------
// 撞上扣多少车甲（按车甲上限的比例，灾变越高撞得越疼）；冰面不扣甲，只打滑
export const ROAD_HAZARDS = {
  wreck: { name: '弃车', dmg: 6 },
  barrier: { name: '路障', dmg: 5 },
  drift: { name: '雪堆', dmg: 2 },
  ice: { name: '冰面', dmg: 0 },
};
export function applyRoadHazard(run, meta, kind) {
  const h = ROAD_HAZARDS[kind];
  if (!run || !h || !h.dmg) return 0;
  // 固定伤害（按战区、灾变加重），不按车甲上限的百分比：前期小车撞一下很疼，车升级以后就扛得住
  const zi = Math.max(0, HIGHWAY_ZONES.findIndex((x) => (run.km || 0) < x.kmEnd));
  const dmg = Math.max(1, Math.round(h.dmg * (1 + 0.5 * zi) * (runAscConfig(run).dmgMult || 1) * (convoyActive(run) ? 0.75 : 1)));
  run.armor = Math.max(1, (run.armor || 0) - dmg); // 开车途中不会直接撞死，到站再算
  run.lastDamageSource = 'road';
  return dmg;
}
/**
 * 路口红绿灯。ran=true 闯了红灯；否则是停在线后面等过马路的东西走完。
 * 闯红灯：车甲、士气掉一截，「后座多一个人」吃掉一份口粮，被标记两天（每天士气 -5，夜里不得安宁）。
 * 守规矩：大多数时候只是虚惊一场，偶尔斑马线上会留下东西。
 */
export function applyRedLight(run, meta, { ran = false, count = 0 } = {}, rnd = Math.random) {
  if (!run) return { text: '' };
  if (!run.redLights) run.redLights = { ran: 0, waited: 0 };
  if (ran) {
    const zi = Math.max(0, HIGHWAY_ZONES.findIndex((x) => (run.km || 0) < x.kmEnd));
    const dmg = 10 + zi * 6;
    run.armor = Math.max(1, (run.armor || 0) - dmg);
    run.morale = Math.max(0, (run.morale || 0) - 12);
    const ate = (run.food || 0) > 0 ? 1 : 0;
    run.food = Math.max(0, (run.food || 0) - ate);
    run.otherworldMark = 2;
    run.redLights.ran += 1;
    run.lastDamageSource = 'road';
    lobbyReact(run, 'red_run');
    const rn = ruleVerify(run, 'r_ran', 'true', '你闯过一次。后座多了一个人，吃掉了一份口粮。');
    pushLog(run, `[路口] 闯了红灯。车甲 -${dmg}，士气 -12${ate ? '，后座少了一份口粮' : ''}。`);
    return { text: `闯红灯 · 车甲 -${dmg} 士气 -12${ate ? ' · 后座少了一份口粮' : ''}`, dmg, marked: true, rule: rn };
  }
  run.redLights.waited += 1;
  lobbyReact(run, 'red_wait', { count });
  const rA = ruleVerify(run, 'r_red', 'true', '你停在线后面等完了，它们没有碰你。');
  const rB = run.stance === 'stealth' ? ruleVerify(run, 'f_engine', 'false', '你熄了灯，它们照样一个个回头看你。') : '';
  const rn = rB || rA;
  const r = rnd();
  if (r < 0.22) { run.bioCrystals = (run.bioCrystals || 0) + 1; return { text: '绿灯了。斑马线上留下一枚还温热的晶核', gift: 'bioCrystals', rule: rn }; }
  if (r < 0.42) { const s = 6 + Math.floor(rnd() * 8); run.scrap = (run.scrap || 0) + s; return { text: `绿灯了。斑马线上多了一堆废铁 +${s}`, gift: 'scrap', rule: rn }; }
  run.morale = Math.min(100, (run.morale || 0) + 2);
  return { text: '绿灯了。它们过去了', rule: rn };
}

/**
 * 公路怪事的结算。
 * hitch_stop：停车载了招手的人——四成是真人（冻僵的老人，下车时塞给你晶核），六成「不是人」（被标记、掉士气、少一份口粮）。
 * hitch_pass：开过去了——三成那是个真人，第二天频道里有人说他冻死在原地（士气 -4）。
 * mirror_block / mirror_hit：在镜像车旁边踩了刹车，它并到前面停下，你撞上去它就不见了。
 * mirror_pass：保持车速，它开进了雾里。
 */
export function applyRoadHorror(run, meta, kind, rnd = Math.random, opts = {}) {
  if (!run) return { text: '' };
  if (!run.redLights) run.redLights = { ran: 0, waited: 0 };
  const zi = Math.max(0, HIGHWAY_ZONES.findIndex((x) => (run.km || 0) < x.kmEnd));
  // 大厅里求救的那个人：停车 = 当面帮了他；钓鱼帖 = 站在那里的不是他
  let lobbyIt = false;
  if (kind === 'hitch_stop' && opts.postId) {
    const r = lobbyRoadside(run, opts.postId, 'stop', Date.now(), rnd);
    if (r.real) {
      run.redLights.hitch = (run.redLights.hitch || 0) + 1;
      const r1 = ruleVerify(run, 'r_lobby', 'true', `大厅里有人报过这个公里数，停下来，真的是 ${opts.who}。`);
      const r2 = ruleVerify(run, 'r_hitch', 'half', '停下来的那一次，是大厅里求救的真人。');
      const rn = r1 || r2;
      pushLog(run, `[路边] 停车。是大厅里求救的 ${opts.who}，车抛锚在 ${Math.round(run.km || 0)}km 附近。${r.gave ? '把他要的东西搬给了他。' : '你自己也不宽裕，让他上车暖和了一会儿。'}`);
      return { text: r.text, real: true, rule: rn };
    }
    if (r.it) lobbyIt = true;
  }
  if (kind === 'hitch_pass' && opts.postId) {
    lobbyRoadside(run, opts.postId, 'pass', Date.now(), rnd);
    run.morale = Math.max(0, (run.morale || 0) - 4);
    return { text: '' };
  }
  if (kind === 'tunnel_through') {
    run.redLights.tunnel = (run.redLights.tunnel || 0) + 1;
    lobbyReact(run, 'tunnel_through');
    const r1 = ruleVerify(run, 'r_tunnel', 'true', '灯全灭了，你没停，从它身上开了过去，它散了。');
    const r2 = ruleVerify(run, 'f_tunnel', 'false', '灯灭了你没停，什么事也没有。');
    const rn = r1 || r2;   // 两条都记上，只提示一条
    pushLog(run, '[隧道] 前面的灯一盏一盏灭了，车道正中站着一个很高的东西。你没松油门，开了过去。它像一团黑烟一样散开了。');
    return { text: '开了过去，它散了', rule: rn };
  }
  if (kind === 'tunnel_stop') {
    const dmg = 10 + zi * 5;
    run.armor = Math.max(1, (run.armor || 0) - dmg);
    run.morale = Math.max(0, (run.morale || 0) - 12);
    run.otherworldMark = Math.max(run.otherworldMark || 0, 2);
    run.lastDamageSource = 'road';
    lobbyReact(run, 'tunnel_stop');
    const r1 = ruleVerify(run, 'f_tunnel', 'false', '灯灭了你停下来等，它走到了挡风玻璃前面。');
    const r2 = ruleVerify(run, 'r_tunnel', 'true', '你停车了，它就过来了。');
    const rn = r1 || r2;
    pushLog(run, `[隧道] 灯灭了你停了车。它慢慢走过来，弯下腰隔着挡风玻璃看你。灯再亮的时候，玻璃上全是手印。车甲 -${dmg}，士气 -12。`);
    return { text: `它走到了挡风玻璃前面 · 车甲 -${dmg} 士气 -12`, bad: true, rule: rn };
  }
  if (kind === 'hitch_stop') {
    run.redLights.hitch = (run.redLights.hitch || 0) + 1;
    // 大厅里没人报过这里：多半不是人
    if (!lobbyIt && rnd() < 0.25) {
      run.morale = Math.min(100, (run.morale || 0) + 8);
      run.bioCrystals = (run.bioCrystals || 0) + 1;
      if (run.rep) run.rep.survivor = Math.min(100, (run.rep.survivor || 0) + 5);
      lobbyReact(run, 'hitch_real');
      const rn = ruleVerify(run, 'r_hitch', 'half', '你停过一次，上来的是个真人。');
      pushLog(run, '[路边] 停车载了招手的人。是个真人，冻僵的老人，到服务区下车时塞给你一颗晶核。');
      return { text: '是个真人 · 晶核 +1 士气 +8', real: true, rule: rn };
    }
    const dmg = 8 + zi * 4;
    run.armor = Math.max(1, (run.armor || 0) - dmg);
    run.morale = Math.max(0, (run.morale || 0) - 10);
    run.food = Math.max(0, (run.food || 0) - 1);
    run.otherworldMark = Math.max(run.otherworldMark || 0, 2);
    lobbyReact(run, 'hitch_it');
    const prev = run.lobby?.rules?.r_hitch?.status;
    const r1 = lobbyIt ? ruleVerify(run, 'r_lobby', 'half', '大厅里明明有人在这求救，站在那里的却不是他。') : '';
    const r2 = ruleVerify(run, 'r_hitch', prev === 'half' ? 'half' : 'true', prev === 'half' ? '真人和「它」你都遇到过。' : '你停过一次，上来的不是人。');
    const rn = r1 || r2;
    pushLog(run, '[路边] 停车载了招手的人。上车的不是人，它在后座坐了一路，下车时没开门。');
    return { text: `上车的不是人 · 车甲 -${dmg} 士气 -10`, it: true, bad: true, rule: rn };
  }
  if (kind === 'hitch_pass') {
    if (rnd() < 0.3) { run.morale = Math.max(0, (run.morale || 0) - 4); lobbyReact(run, 'hitch_froze'); }
    return { text: '' };
  }
  if (kind === 'mirror_block') return { text: '它并到你前面了', bad: true };
  if (kind === 'mirror_hit') {
    const dmg = 12 + zi * 5;
    run.armor = Math.max(1, (run.armor || 0) - dmg);
    run.morale = Math.max(0, (run.morale || 0) - 8);
    run.lastDamageSource = 'road';
    lobbyReact(run, 'mirror_hit');
    const rn = ruleVerify(run, 'f_mirror', 'false', '你在它旁边踩了刹车，它并到前面停下，你撞了上去。') || ruleVerify(run, 'r_mirror', 'true', '你减速了，它就来逼停你。');
    pushLog(run, `[路上] 那辆和你一模一样的车停在你前面。撞上去的时候，它不见了。车甲 -${dmg}。`);
    return { text: `撞上去，它不见了 · 车甲 -${dmg}`, bad: true, rule: rn };
  }
  if (kind === 'mirror_pass') { lobbyReact(run, 'mirror_pass'); return { text: '它开进了雾里', rule: ruleVerify(run, 'r_mirror', 'true', '你没减速，它自己开进了雾里。') }; }
  // 绿灯后的落在后面的那一个
  if (kind === 'straggler_hit') {
    const dmg = 10 + zi * 5;
    run.armor = Math.max(1, (run.armor || 0) - dmg);
    run.morale = Math.max(0, (run.morale || 0) - 10);
    run.otherworldMark = Math.max(run.otherworldMark || 0, 1);
    run.lastDamageSource = 'road';
    lobbyReact(run, 'straggler');
    const r1 = ruleVerify(run, 'r_three', 'true', '绿灯一亮你就走了，撞上了最后一个还没过完的。');
    const r2 = ruleVerify(run, 'f_green', 'false', '绿灯一亮就走，你撞上了最后一个。');
    const rn = r1 || r2;
    pushLog(run, `[路口] 绿灯刚亮就走，撞上了最后一个还没过完的。车甲 -${dmg}，士气 -10。`);
    return { text: `撞上了最后一个 · 车甲 -${dmg} 士气 -10`, bad: true, rule: rn };
  }
  if (kind === 'straggler_waited') return { text: '最后一个慢慢走了过去', rule: ruleVerify(run, 'r_three', 'true', '绿灯亮了你多等了几秒，最后一个从你车前走过去了。') };
  return { text: '' };
}

/** 一段路开完：零失误有奖励。返回给到站结算卡看的一句话。 */
export function settleDrivingLeg(run, meta, { hits = 0, dodged = 0, near = 0 } = {}, rnd = Math.random) {
  if (!run) return '';
  if (hits === 0 && dodged >= 3) {
    const scrap = 2 + dodged + near;
    run.scrap = (run.scrap || 0) + scrap;
    run.morale = Math.min(100, (run.morale || 0) + 3);
    // 开得好偶尔从弃车里翻出一张自动驾驶卡（手动开得越好，后面越能偷懒）
    const card = rnd() < 0.25;
    if (card) run.items.it_autodrive = (run.items.it_autodrive || 0) + 1;
    return `零失误：躲过 ${dodged} 处障碍${near ? `（${near} 次擦身而过）` : ''}，顺手拆回废铁 +${scrap}，士气 +3${card ? '，还从弃车手套箱里翻出一张【自动驾驶卡】' : ''}。`;
  }
  const cv = convoyActive(run) ? (run.scrap = (run.scrap || 0) + 3, ' 车队同行，分到废铁 +3。') : '';
  if (hits > 0) return `这段路撞上 ${hits} 处障碍，躲过 ${dodged} 处。${cv}`;
  return dodged ? `躲过 ${dodged} 处障碍。` : '';
}
/** 跳过开车（直接冲抵）= 自动驾驶：按概率撞上一部分障碍，路边物资也捡不到。frac 是还没开的比例。 */
export function autoDriveLeg(run, meta, frac = 1, rnd = Math.random, hitChance = 0.16) {
  const n = Math.round(5 * Math.max(0, Math.min(1, frac)));
  const kinds = ['wreck', 'barrier', 'drift', 'ice'];
  let hits = 0;
  let dmg = 0;
  for (let i = 0; i < n; i++) {
    if (rnd() < hitChance) {
      hits++;
      dmg += applyRoadHazard(run, meta, kinds[Math.floor(rnd() * kinds.length)]);
    }
  }
  return { n, hits, dmg, text: n ? `自动驾驶：路上 ${n} 处障碍，撞上 ${hits} 处${dmg ? `，车甲 -${dmg}` : ''}。自己开能躲开，还能捡路边物资。` : '' };
}

// 驾驶道具卡：自动驾驶卡（剩下的路交给系统开，几乎不撞）、自动拾取卡（这段路物资自动吸过来）。
// 前期靠手动开，后期车升级扛得住了，或者攒了卡，就可以偷懒；也随时可以自己开。
export { DRIVE_CARDS };
export function useAutoDriveCard(run, meta, frac = 1, rnd = Math.random) {
  if ((run.items?.it_autodrive || 0) <= 0) return { ok: false, msg: '没有自动驾驶卡（流浪商队有卖，手动开出零失误也可能捡到）' };
  run.items.it_autodrive -= 1;
  const r = autoDriveLeg(run, meta, frac, rnd, 0.03);
  return { ok: true, ...r, text: r.n ? `自动驾驶卡接管：剩下 ${r.n} 处障碍${r.hits ? `擦到 ${r.hits} 处，车甲 -${r.dmg}` : '全部绕开'}。` : '' };
}
export function useAutoLootCard(run) {
  if ((run.items?.it_autoloot || 0) <= 0) return { ok: false, msg: '没有自动拾取卡（流浪商队有卖）' };
  run.items.it_autoloot -= 1;
  return { ok: true, msg: '自动拾取卡生效：这段路的物资会自己吸过来。' };
}
/** 跳过的路段（直接冲抵 / 自动驾驶）开着自动拾取卡时，按跳过的比例补发路边物资。 */
export function autoLootLeg(run, meta, frac = 1, already = 0, rnd = Math.random) {
  const n = Math.max(0, Math.min(2 - already, Math.round(2 * Math.max(0, Math.min(1, frac)))));
  const got = [];
  for (let i = 0; i < n; i++) {
    const k = Math.floor(rnd() * 3);
    if (k === 0) { const q = 12; run.fuel = (run.fuel || 0) + q; got.push(`柴油 +${q}L`); }
    else if (k === 1) { const q = 10; run.scrap = (run.scrap || 0) + q; got.push(`废铁 +${q}`); }
    else { const q = 2; run.food = (run.food || 0) + q; got.push(`口粮 +${q}天`); }
  }
  return got.length ? `自动拾取：${got.join('、')}。` : '';
}

export function getZonePowerMult(km = 0) {
  const z = HIGHWAY_ZONES.findIndex((x) => km < x.kmEnd);
  return ZONE_POWER_MULT[z < 0 ? ZONE_POWER_MULT.length - 1 : z] || 1;
}

export function getScaledEnemyPower(run, rawPower) {
  const asc = runAscConfig(run);
  const endlessMult = run?.endlessMode ? (1 + (run.endlessRing || 0) * 0.24) : 1;
  return Math.max(10, Math.round(rawPower * asc.enemyMult * endlessMult * getZonePowerMult(run?.km || 0)));
}

export function getFactionCounterInfo(run, meta, faction, opts = {}) {
  const stats = computeVehicleStats(run, meta);
  let mult = 1 + (stats.allCounter || 0);
  const reasons = [];
  if (stats.allCounter > 0) reasons.push(`车魂全系 +${Math.round(stats.allCounter * 100)}%`);
  if (faction && stats.factionCounterMap?.[faction] > 0) {
    const bonus = Math.min(0.60, stats.factionCounterMap[faction] + getTechLevel(meta, 'tc_weak_mastery') * 0.08);
    mult += bonus;
    reasons.push(`克制装备 +${Math.round(bonus * 100)}%`);
  }
  if ((run.rep?.military || 0) >= 30 && (faction === 'mech' || faction === 'human' || opts.isBoss)) {
    mult += 0.15;
    reasons.push('军工残部压制 +15%');
  }
  const bossTech = getTechLevel(meta, 'tc_boss_slayer');
  if (bossTech > 0 && opts.isBoss) {
    mult += bossTech * 0.10;
    reasons.push(`巨兽火控 +${bossTech * 10}%`);
  }
  if (opts.monsterId) {
    const mastery = getMonsterMasteryBonus(meta, opts.monsterId);
    if (mastery.bonus > 0) {
      mult += mastery.bonus;
      reasons.push(mastery.label);
    }
  }
  const armed = run.armedItemId ? TACTICAL_ITEMS.find((it) => it.id === run.armedItemId) : null;
  if (armed && (run.items?.[armed.id] || 0) > 0 && !armed.isInstant) {
    const itMult = (faction && armed.counter === faction) ? (armed.powerMult - 1) : (armed.otherMult - 1);
    mult += itMult;
    reasons.push(`${armed.name} +${Math.round(itMult * 100)}%`);
  }
  return {
    mult,
    bonusPct: Math.round((mult - 1) * 100),
    effectivePower: Math.round(stats.combatPower * mult),
    reasons,
    armedItem: armed,
  };
}

export function scaleSupply(run, baseAmount) {
  let mult = 1;
  const origin = ORIGINS.find((o) => o.id === run.originId);
  if (origin?.supplyBonus) mult += origin.supplyBonus;
  if (run.fingerId === 'space') {
    mult += [0, 0.25, 0.4, 0.55, 0.7, 0.85][run.fingerLevel] || 0.25;
  }
  return Math.max(1, Math.round(baseAmount * mult));
}

export function resolveCombat(run, meta, rawEnemyPower, enemyName, opts = {}) {
  const stats = computeVehicleStats(run, meta);
  const faction = opts.faction || null;
  const counterInfo = getFactionCounterInfo(run, meta, faction, opts);

  let enemyPower = getScaledEnemyPower(run, rawEnemyPower);
  if (run.fingerId === 'radio' && run.fingerLevel >= 3) enemyPower = Math.round(enemyPower * 0.85);
  if (run.fingerId === 'swarm' && run.fingerLevel >= 3 && !opts.isBoss) enemyPower = Math.round(enemyPower * 0.78);

  let myPower = counterInfo.effectivePower;
  if (run.fingerId === 'gene' && run.fingerLevel >= 4 && (opts.isBoss || run.km >= 600)) myPower = Math.round(myPower * 1.25);

  // 消耗已装填的战术炸弹/道具
  let usedBomb = null;
  if (counterInfo.armedItem && (run.items?.[counterInfo.armedItem.id] || 0) > 0) {
    usedBomb = counterInfo.armedItem;
    run.items[usedBomb.id] -= 1;
    run.armedItemId = null;
  }

  const ascCfg = runAscConfig(run);
  const ratio = myPower / Math.max(1, enemyPower);
  const minChance = ratio < 0.5 ? 0.02 : 0.06;
  const winChance = Math.max(minChance, Math.min(0.97, 0.5 + (ratio - 1) * 0.92));
  const won = Math.random() < winChance;
  let dmg = won
    ? Math.max(0, Math.round((enemyPower / Math.max(1, myPower)) * 13 * (ascCfg.dmgMult || 1)) - (run.fingerId === 'swarm' ? 6 : 0))
    : Math.max(16, Math.round(((enemyPower - myPower * 0.5) * 0.55 + 16) * (ascCfg.dmgMult || 1)));
  if (run.installedUpgrades.includes('reactive_armor')) dmg = Math.round(dmg * 0.75);
  if ((run.rep?.survivor || 0) >= 60) dmg = Math.round(dmg * 0.80);
  const bossTech = getTechLevel(meta, 'tc_boss_slayer');
  if (opts.isBoss && bossTech > 0) dmg = Math.round(dmg * Math.max(0.65, 1 - bossTech * 0.06));
  if (usedBomb && usedBomb.counter === faction) dmg = Math.round(dmg * 0.65);
  if (!won && run.fingerId === 'chrono' && run.fingerLevel >= 4 && Math.random() < 0.5) dmg = 0;

  run.combatFlash = 1;
  const beats = [];
  if (usedBomb) {
    beats.push(`【先手投弹 · ${usedBomb.name}】刺眼爆闪撕裂风雪！针对弱点瞬间重创「${enemyName}」（我方实战战力飙升至 ${myPower}）！`);
  } else if (counterInfo.bonusPct > 0) {
    beats.push(`【弱点压制】${counterInfo.reasons.join(' + ')} 生效！实战战力拉升至 ${myPower}（敌方 ${enemyPower}）！`);
  } else if (run.fingerId === 'swarm') {
    beats.push('【第一回合·先手】车顶蜂群弹舱弹开，微型无人机俯冲点爆敌方探照灯与火控雷达。');
  } else if (run.crew.some((c) => c.id === 'chenmo')) {
    beats.push('【第一回合·狙击】陈默在车顶寒风中扣动扳机，一发穿甲狙击弹提前打哑敌方核心单位。');
  } else {
    beats.push(`【第一回合·接敌】雷达锁定「${enemyName}」（战力 ${enemyPower}），你挂低速挡拉响战斗警报。`);
  }

  if (run.installedUpgrades.includes('flamethrower') && faction === 'mutant') beats.push('【第二回合·烈焰焚雪】高压铝热喷火阵列狂喷二十米火浪，变异兽群在焦臭雪雾中哀嚎溃散！');
  else if (run.installedUpgrades.includes('rail_cannon') && faction === 'mech') beats.push('【第二回合·电磁穿甲】车载电磁脉冲炮拖出幽蓝电弧，直接熔穿失控机甲主控核！');
  else if (run.installedUpgrades.includes('searchlight') && faction === 'eldritch') beats.push('【第二回合·破雾强光】高能紫外强光穿透暗红血雾，寒渊怪谈在强光中寸寸瓦解！');
  else if (run.installedUpgrades.includes('turret')) beats.push('【第二回合·对轰】车顶双联重机枪喷出火舌，金属弹壳在雪地里滚出刺耳长鸣！');
  else if (run.installedUpgrades.includes('plow')) beats.push('【第二回合·冲撞】你踩死油门，破冰重型撞角带着千钧之势硬生生劈进敌方阵型！');
  else beats.push(`【第二回合·交火】双方在零下冰面上高速贴身换火（我方实战 ${myPower} vs 敌方 ${enemyPower}）。`);

  if (won) {
    run.armor = Math.max(1, run.armor - dmg);
    const synHit = stats.activeSynergies[0];
    if (synHit) beats.push(`【第三回合·终结】车厢羁绊「${synHit.name}」满载爆发，敌方防线瞬间土崩瓦解！`);
    else beats.push(`【第三回合·凯旋】彻底击溃「${enemyName}」${dmg > 0 ? `（车身擦伤 -${dmg}）` : '（完美零伤碾压！）'}。`);

    if (run.fingerId === 'gene') {
      const gAdd = [0, 6, 9, 12, 14, 18][run.fingerLevel] || 6;
      run.geneBonus += gAdd;
      if (run.fingerLevel >= 2) run.armor = Math.min(stats.maxArmor, run.armor + 15);
      if (run.fingerLevel >= 3) run.goldLoot += 1;
      beats.push(`【基因吞噬】吸收战利因子，本局战力永久 +${gAdd}！`);
    }
    if (run.fingerId === 'contract') {
      run.scrap += 12;
      run.goldLoot += 1;
      beats.push('【末日契约】收编残兵打黑工，额外榨出废铁 +12、黄金 +1！');
    }
    if (run.fingerId === 'workbench' && run.fingerLevel >= 3) run.scrap += 14;
  } else {
    beats.push(`【第三回合·受挫】敌方火力密集，护甲被撕开缺口${dmg > 0 ? `（-${dmg}）` : '（时间锚点表惊险规避损甲！）'}，被迫倒车脱离！`);
  }

  return { won, dmg, winChance, log: beats.join('\n') };
}

export function getWinChancePreview(run, meta, enemyPower, faction = null, opts = {}) {
  const scaled = getScaledEnemyPower(run, enemyPower);
  const c = getFactionCounterInfo(run, meta, faction, opts);
  const ratio = c.effectivePower / Math.max(1, scaled);
  const minChance = ratio < 0.5 ? 2 : 6;
  return Math.round(Math.max(minChance, Math.min(97, (0.5 + (ratio - 1) * 0.92) * 100)));
}

// 多回合战术车战的真实胜率：在存档副本上让自动托管实际打若干场，统计赢的比例（百分比整数）。
// 狩猎走的是多回合车战，不能用上面「一次掷骰」的公式估算，否则会出现显示 2% 却轻松打赢的情况。
export function estimateTacticalOutcome(run, meta, cfg, trials = 24, opts = {}) {
  const base = serializeRun(run);
  if (!base) return { chance: 0, armorLoss: 0 };
  const baseJson = JSON.stringify(base);
  const metaJson = JSON.stringify(meta);
  let wins = 0;
  let loss = 0;
  for (let i = 0; i < trials; i++) {
    const r = deserializeRun(JSON.parse(baseJson));
    const m = JSON.parse(metaJson);
    r.activeCombat = null;
    r.activeDungeon = null;
    r.pendingEvent = null;
    r.pendingEventRef = null;
    if (opts.fuelCost) r.fuel = Math.max(0, r.fuel - opts.fuelCost);
    const before = r.armor;
    startTacticalCombat(r, m, cfg);
    const c = r.activeCombat;
    autoResolveCombat(r, m);
    if (c && c.enemyHp <= 0 && r.armor > 0 && !r.activeCombat) wins += 1;
    loss += Math.max(0, before - r.armor);
  }
  // armorLoss：按自动托管打法的平均掉甲，让玩家看到「赢是能赢，但要付多少车甲」
  return { chance: Math.round((wins / trials) * 100), armorLoss: Math.round(loss / trials) };
}

export function estimateTacticalWinChance(run, meta, cfg, trials = 24) {
  return estimateTacticalOutcome(run, meta, cfg, trials).chance;
}

// ==========================================
// v3.0 战术道具、区域狩猎、废土五大特种商店
// ==========================================
export function armTacticalItem(run, itemId) {
  if (run.armedItemId === itemId) {
    run.armedItemId = null;
    return { ok: true, armed: null, msg: '已卸下战术道具' };
  }
  const it = TACTICAL_ITEMS.find((i) => i.id === itemId);
  if (!it || it.isInstant) return { ok: false, msg: '该物品非战斗投掷道具' };
  if ((run.items?.[itemId] || 0) <= 0) return { ok: false, msg: `背包中没有【${it.name}】，可去废土军火黑市购买` };
  run.armedItemId = itemId;
  return { ok: true, armed: itemId, msg: `已装填【${it.name}】，下一场战斗自动首轮投放！` };
}

export function useNanoRepairKit(run, meta) {
  if (run.phase !== 'highway') return { ok: false, msg: '仅限公路受损时使用' };
  if ((run.items?.it_nanokit || 0) <= 0) return { ok: false, msg: '没有军用纳米速修贴片（流浪商队可买）' };
  const stats = computeVehicleStats(run, meta);
  run.items.it_nanokit -= 1;
  const gain = Math.min(stats.maxArmor - run.armor, 90);
  run.armor += gain;
  run.morale = Math.min(100, run.morale + 15);
  const msg = `启动【军用纳米速修贴片】：车甲瞬间恢复 +${gain}（${run.armor}/${stats.maxArmor}），士气 +15！`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function getZoneMonsters(km) {
  const z = getZoneForKm(km);
  return MONSTER_CATALOG.filter((m) => m.zone === z.index);
}

// ==========================================
// v5.0 深度多回合战术车战系统（敌方意图预告 × 主炮/撞击打断/护盾减伤/战术投弹/撤退！）
// ==========================================
function rollEnemyIntent(enemyAtk, faction, turn, isBoss, currentShield = 0) {
  const mod = (turn + (isBoss ? 1 : 0)) % 3;
  if (mod === 0) {
    const heavyDmg = Math.round(enemyAtk * 1.6);
    return { type: 'heavy', dmg: heavyDmg, label: `蓄力重击 · 预计 ${heavyDmg} 伤（撞击可打断 / 护盾减伤65%）` };
  }
  if (faction === 'mech' && mod === 2 && currentShield <= 0) {
    const shieldVal = Math.round(enemyAtk * 0.9);
    return { type: 'shield', dmg: Math.round(enemyAtk * 0.72), shield: shieldVal, label: `能量护盾 +${shieldVal} & 压制射击 ${Math.round(enemyAtk * 0.72)} 伤` };
  }
  if (faction === 'eldritch' && mod === 2) {
    return { type: 'frost', dmg: Math.round(enemyAtk * 0.85), moraleHit: 10, label: `寒渊冻气 · ${Math.round(enemyAtk * 0.85)} 伤 + 士气 -10` };
  }
  return { type: 'attack', dmg: enemyAtk, label: `常规火力打击 · 预计 ${enemyAtk} 伤` };
}

export function startTacticalCombat(run, meta, cfg) {
  const scaledPow = getScaledEnemyPower(run, cfg.power);
  const ascCfg = runAscConfig(run);
  const enemyMaxHp = Math.max(45, Math.round(scaledPow * (cfg.isBoss ? 2.85 : 1.95)));
  const enemyAtk = Math.max(10, Math.round(scaledPow * (cfg.isBoss ? 0.35 : 0.27) * (ascCfg.dmgMult || 1)));
  const initShield = cfg.faction === 'mech' ? Math.round(enemyMaxHp * 0.16) : 0;
  const initOverdrive = Math.min(100, (run.weatherId === 'emp_fog' ? 30 : 0) + (hasRelic(run, 'rl_storm_cap') ? 45 : 0));

  run.activeCombat = {
    title: cfg.title || cfg.enemyName,
    enemyName: cfg.enemyName,
    faction: cfg.faction || 'human',
    isBoss: !!cfg.isBoss,
    monsterId: cfg.monsterId || null,
    banner: cfg.banner || SCENE_ASSETS.evRaider,
    enemyPower: scaledPow,
    enemyMaxHp,
    enemyHp: enemyMaxHp,
    enemyShield: initShield,
    enemyAtk,
    turn: 1,
    overdrive: initOverdrive,
    statuses: { burn: 0, shock: 0, exposed: 0 },
    phase2Triggered: false,
    intent: rollEnemyIntent(enemyAtk, cfg.faction || 'human', 1, !!cfg.isBoss, initShield),
    rewards: cfg.rewards || {},
    bossZoneId: cfg.bossZoneId || null,
    endlessRing: cfg.endlessRing || 0,
    logs: [
      `【接敌】遭遇【${cfg.enemyName}】（战力 ${scaledPow}｜耐久 ${enemyMaxHp}${initShield > 0 ? `｜护盾 ${initShield}` : ''}）！${initOverdrive > 0 ? '【极光磁暴天气：开局过载充能 +30%！】' : '观察下回合意图，善用打断破绽与 100% 座驾绝技！'}`,
    ],
  };
  return { ok: true, combat: run.activeCombat };
}

function finalizeTacticalVictory(run, meta, c) {
  run.activeCombat = null;
  const gains = [];
  const rw = c.rewards || {};
  const wDef = getWeatherDef(run.weatherId);
  const weatherLootMult = wDef.lootMult || 1;
  if (c.monsterId) {
    run.monsterKills = (run.monsterKills || 0) + 1;
    meta.totalMonsterKills = (meta.totalMonsterKills || 0) + 1;
    if (!meta.discoveredMonsters.includes(c.monsterId)) meta.discoveredMonsters.push(c.monsterId);
    meta.monsterKillCounts[c.monsterId] = (meta.monsterKillCounts[c.monsterId] || 0) + 1;
    const radarLv = getTechLevel(meta, 'tc_loot_radar');
    if (radarLv > 0 && Math.random() < radarLv * 0.22) {
      if (Math.random() < 0.5) { run.bioCrystals = (run.bioCrystals || 0) + 1; gains.push('扫描仪晶核+1'); }
      else { run.techChips = (run.techChips || 0) + 1; gains.push('扫描仪芯片+1'); }
    }
  }
  const bonusBio = (run.evolvedBranch === 'amb_reaper' && c.faction === 'mutant') ? 2 : 0;
  if (rw.bioCrystals || bonusBio) {
    const g = Math.round(((rw.bioCrystals || 0) + bonusBio) * (run.weatherId === 'blood_moon' ? 2 : 1));
    run.bioCrystals = (run.bioCrystals || 0) + g;
    gains.push(`变异晶核+${g}`);
  }
  const evoLoot = 1 + (computeVehicleStats(run, meta).evo?.lootMult || 0);   // 进化树「拆解」：多拆出芯片和废铁
  if (rw.techChips) {
    const g = Math.round(rw.techChips * (weatherLootMult > 1 ? weatherLootMult : 1) * evoLoot);
    run.techChips = (run.techChips || 0) + g;
    gains.push(`军工芯片+${g}`);
  }
  if (rw.goldLoot) {
    const g = Math.round(rw.goldLoot * (run.weatherId === 'blood_moon' ? 1.5 : 1)) + (run.crew.some((m) => m.id === 'afei') ? 1 : 0);
    run.goldLoot += g;
    gains.push(`黄金+${g}`);
  }
  if (rw.scrap) {
    const g = Math.round(rw.scrap * (run.weatherId === 'emp_fog' ? 1.5 : 1) * evoLoot);
    run.scrap += g;
    gains.push(`废铁+${g}`);
  }
  if (rw.fuel) { run.fuel += rw.fuel; gains.push(`柴油+${rw.fuel}L`); }
  if (rw.food) { run.food += rw.food; gains.push(`口粮+${rw.food}`); }
  if (rw.supplyKeys) { meta.supplyKeys += rw.supplyKeys; gains.push(`空投钥匙+${rw.supplyKeys}`); }
  if (rw.blackboxKeys) { meta.blackboxKeys += rw.blackboxKeys; gains.push(`绝密黑盒+${rw.blackboxKeys}`); }
  if (rw.bp) { meta.blueprintPts = (meta.blueprintPts || 0) + rw.bp; gains.push(`蓝图点+${rw.bp}`); }
  if (rw.km) { run.km += rw.km; gains.push(`推进+${rw.km}km`); }
  if (c.bossZoneId && !run.defeatedBosses.includes(c.bossZoneId)) {
    run.defeatedBosses.push(c.bossZoneId);
    offerRelicDraft(run);
  }
  if (c.endlessRing && c.endlessRing > (run.endlessRing || 0)) {
    run.endlessRing = c.endlessRing;
    offerRelicDraft(run);
  }
  if (hasRelic(run, 'rl_furnace_burn')) { run.scrap += 12; gains.push('熔炉废铁+12'); }
  if (hasRelic(run, 'rl_smuggler_net')) { run.goldLoot += 2; gains.push('走私黄金+2'); }
  if (hasRelic(run, 'rl_blood_devour')) {
    run.devourKills = (run.devourKills || 0) + 1;
    gains.push(`吞噬成长(累计+${run.devourKills * 6}攻)`);
  }
  if (hasRelic(run, 'rl_blackbox_luck') && c.isBoss) {
    run.bioCrystals = (run.bioCrystals || 0) + 1;
    run.techChips = (run.techChips || 0) + 1;
    meta.supplyKeys += 1;
    gains.push('黑匣奇遇(晶核/芯片/钥匙+1)');
  }

  if (run.fingerId === 'gene') {
    const gAdd = [0, 6, 9, 12, 14, 18][run.fingerLevel] || 6;
    run.geneBonus += gAdd;
    gains.push(`基因战力+${gAdd}`);
  }
  if (run.fingerId === 'contract') { run.scrap += 12; run.goldLoot += 1; gains.push('契约废铁+12/金+1'); }
  if (run.fingerId === 'fuel_siphon') { run.fuel += 16; gains.push('虹吸柴油+16L'); }

  const weatherTag = weatherLootMult > 1 ? `【${wDef.name}爆率加成】` : '';
  const msg = `战术大捷！历经 ${c.turn} 回合彻底击毁【${c.enemyName}】！${weatherTag}收获：${gains.join('、') || '平安过关'}！`;
  run.lastResultText = msg;
  pushLog(run, msg);

  // 若本场战斗在【极寒副本】内，战胜后自动推进到下一房间或完成副本领取丰厚通关奖励！
  if (run.activeDungeon && run.activeDungeon.waitingCombat) {
    run.activeDungeon.waitingCombat = false;
    run.activeDungeon.logs.unshift(`击破房间强敌【${c.enemyName}】！${gains.join('、')}`);
    const dng = findDungeonById(run.activeDungeon.dungeonId);
    if (dng && run.activeDungeon.roomIdx + 1 >= dng.rooms.length) {
      completeDungeonRun(run, meta);
    } else if (dng) {
      run.activeDungeon.roomIdx += 1;
    }
  } else if (c.isBoss) {
    const disp = getVehicleDisplay(run);
    const st = computeVehicleStats(run, meta);
    const hl = `驾驶【${disp.name}】在 ${run.km}km 正面击毁强敌【${c.enemyName}】！`;
    recordWorldEvent(run, hl, 'boss_kill');
    pushReactiveBanterThread(run, meta, hl, 'boss_kill', disp.name, st);
    lobbyReact(run, 'boss', { name: hl });
  }

  checkMilestoneUnlocks(meta);
  checkAchievements(run, meta);
  syncMetaFromRun(run, meta);
  return { ok: true, ended: true, won: true, msg };
}

// 车载武器：只有装上了机枪塔 / 喷火阵列 / 电磁炮，或者进化成自带炮塔的车型（三轮重炮铁驴、三轮 T3 移动堡垒），车上才能开火。
// 没有武器时，车战里能用的是车身本身：侧撞逼车、破冰冲撞、护盾规避、战术道具、拉烟撤退。
export const CAR_WEAPON_IDS = ['turret', 'flamethrower', 'rail_cannon'];
const BUILTIN_WEAPON_FORMS = { trike_gunboat: ['turret'], tricycle_t3: ['turret'] };
export function carWeapons(run) {
  const list = (run?.installedUpgrades || []).filter((u) => CAR_WEAPON_IDS.includes(u));
  const form = run?.t3Unlocked ? `${run.carId}_t3` : (run?.evolved ? run.evolvedBranch : null);
  for (const w of BUILTIN_WEAPON_FORMS[form] || []) if (!list.includes(w)) list.push(w);
  // 进化树上走过的火力方向（重炮、速射、烈焰、磁暴、火箭巢）自带车载武器
  if (run?.t3Unlocked) for (const w of evoState(run).bonus.weapons) if (!list.includes(w)) list.push(w);
  return list;
}
export const hasCarWeapon = (run) => carWeapons(run).length > 0;

export function executeCombatTurn(run, meta, actionType, itemId = null) {
  const c = run.activeCombat;
  if (!c) return { ok: false, msg: '当前不在战术战斗中' };
  if (!c.statuses) c.statuses = { burn: 0, shock: 0, exposed: 0 };
  if (typeof c.overdrive !== 'number') c.overdrive = 0;

  const stats = computeVehicleStats(run, meta);
  const cInfo = getFactionCounterInfo(run, meta, c.faction, { isBoss: c.isBoss, monsterId: c.monsterId });
  const baseStrike = Math.max(12, Math.round(cInfo.effectivePower * (0.58 + Math.random() * 0.16)));
  const shockMult = hasRelic(run, 'rl_storm_cap') ? 0.50 : 0.30;
  const vulnMult = 1 + (c.statuses.shock > 0 ? shockMult : 0) + (c.statuses.exposed > 0 ? 0.35 : 0);

  let dmgToEnemy = 0;
  let ignoreShield = false;
  let stunnedEnemy = false;
  let dmgReduceMult = 1;
  let playerNote = '';
  let odGain = 0;
  let feedbackTag = '';
  const ev = stats.evo || {};                       // 进化树给的车战机制
  const fleeCost = Math.max(2, 6 - (ev.fleeFuel || 0));
  const ramCost = Math.max(1, 4 - (ev.ramFuel || 0));

  if (actionType === 'flee') {
    if (run.fuel < fleeCost) return { ok: false, msg: `拉烟脱战至少需要 ${fleeCost}L 柴油` };
    run.fuel -= fleeCost;
    const isAgile = ['supercar', 'porsche'].includes(run.carId) || run.stance === 'stealth';
    const glancing = isAgile ? 0 : Math.round(c.intent.dmg * 0.35);
    run.armor = Math.max(0, run.armor - glancing);
    if (glancing > 0) run.lastDamageSource = 'combat';
    if (c.isBoss) run.km = Math.max(0, run.km - 20);
    run.activeCombat = null;
    if (run.activeDungeon && run.activeDungeon.waitingCombat) {
      run.activeDungeon = null;
    }
    const msg = `拉烟急退脱离【${c.enemyName}】！（耗油 ${fleeCost}L${glancing > 0 ? `，被流弹擦伤 -${glancing}甲` : '，极速/隐蔽完美零伤脱战！'}）`;
    run.lastResultText = msg;
    pushLog(run, msg);
    checkDefeat(run, meta);
    return { ok: true, ended: true, won: false, fled: true, msg };
  }

  if (actionType === 'ult') {
    if (c.overdrive < 100) return { ok: false, msg: `过载充能尚未满 100%（当前 ${c.overdrive}%）` };
    c.overdrive = 0;
    progressBounty(run, 'b_ult', 1);
    const ult = getVehicleUltimate(run.carId);
    if (hasRelic(run, 'rl_ammo_bay')) {
      const counterId = c.faction === 'mutant' ? 'it_thermite' : c.faction === 'mech' ? 'it_emp' : c.faction === 'eldritch' ? 'it_flare' : 'it_ap_shell';
      run.items[counterId] = (run.items[counterId] || 0) + 1;
    }
    feedbackTag = '绝技爆发!';
    if (ult.id === 'ram_rush') {
      dmgToEnemy = Math.round(baseStrike * 2.1 * vulnMult);
      ignoreShield = true;
      stunnedEnemy = true;
      playerNote = `释放座驾绝技【${ult.name}】！无视护盾穿透 ${dmgToEnemy} 巨额伤害，并强制眩晕敌方！`;
    } else if (ult.id === 'fortress_pulse') {
      const heal = Math.min(stats.maxArmor - run.armor, Math.round(stats.maxArmor * 0.32));
      run.armor += heal;
      run.morale = Math.min(100, run.morale + 15);
      dmgToEnemy = Math.round(baseStrike * 1.45 * vulnMult);
      dmgReduceMult = 0.5;
      playerNote = `释放座驾绝技【${ult.name}】！瞬间焊修 +${heal}甲、士气+15，压制齐射 ${dmgToEnemy} 伤！`;
    } else if (ult.id === 'drift_barrage') {
      dmgToEnemy = Math.round(baseStrike * 2.4 * vulnMult);
      dmgReduceMult = 0;
      playerNote = `释放座驾绝技【${ult.name}】！极速漂移双暴击 ${dmgToEnemy} 伤，本回合 100% 闪避反击！`;
    } else if (ult.id === 'emp_storm') {
      c.enemyShield = 0;
      c.statuses.shock = Math.max(c.statuses.shock, 3);
      dmgToEnemy = Math.round(baseStrike * 1.8 * vulnMult);
      playerNote = `释放座驾绝技【${ult.name}】！瞬间清盾并附加 3 回合【感电易伤+30%】，轰出 ${dmgToEnemy} 伤！`;
    } else {
      c.statuses.burn = Math.max(c.statuses.burn, 3);
      dmgToEnemy = Math.round(baseStrike * 2.5 * vulnMult);
      playerNote = `释放座驾绝技【${ult.name}】！双联重炮灭绝齐射 ${dmgToEnemy} 伤，并附加 3 回合【灼烧】！`;
    }
  } else if (actionType === 'item') {
    const it = TACTICAL_ITEMS.find((i) => i.id === itemId);
    if (!it || (run.items?.[itemId] || 0) <= 0) return { ok: false, msg: '没有该战术道具' };
    if (it.isInstant) {
      return useNanoRepairKit(run, meta);
    }
    run.items[itemId] -= 1;
    odGain = 20;
    const isCounter = it.counter === c.faction;
    dmgToEnemy = Math.round(baseStrike * (isCounter ? 1.55 : 1.05) * vulnMult);
    c.enemyShield = 0;
    if (itemId === 'it_thermite') c.statuses.burn = Math.max(c.statuses.burn, 3);
    if (itemId === 'it_emp') c.statuses.shock = Math.max(c.statuses.shock, 3);
    if (!c.isBoss || c.intent.type === 'heavy') {
      stunnedEnemy = true;
      playerNote = `投掷【${it.name}】${isCounter ? '触发弱点暴击！' : '！'}清盾并造成 ${dmgToEnemy} 伤害，${c.isBoss ? '精准炸断 Boss 蓄力重击！' : '敌方本回合瘫痪！'}`;
    } else {
      dmgReduceMult = 0.6;
      playerNote = `投掷【${it.name}】${isCounter ? '弱点破防！' : '！'}清盾并造成 ${dmgToEnemy} 伤害，压制 Boss 火力 -40%！`;
    }
  } else if (actionType === 'ram') {
    if (run.fuel < ramCost) return { ok: false, msg: `破冰全速冲撞需要 ${ramCost}L 柴油` };
    run.fuel -= ramCost;
    dmgToEnemy = Math.round(baseStrike * 1.55 * vulnMult * (1 + (ev.ramMult || 0)));
    c.enemyShield = Math.max(0, c.enemyShield - Math.round(dmgToEnemy * 0.8));
    const hasPlow = run.installedUpgrades.includes('plow') || run.installedUpgrades.includes('bumper') || run.crew.some((m) => m.id === 'zhou');
    const recoil = hasPlow ? 0 : 7;
    if (recoil > 0) run.armor = Math.max(1, run.armor - recoil);
    if (c.intent.type === 'heavy') {
      stunnedEnemy = true;
      c.statuses.exposed = Math.max(c.statuses.exposed, 2);
      progressBounty(run, 'b_interrupt', 1);
      feedbackTag = '精准打断 · 破绽!';
      if (hasRelic(run, 'rl_vamp_ram')) {
        run.fuel += 4;
        run.armor = Math.min(stats.maxArmor, run.armor + 18);
        odGain = 50;
        playerNote = `【嗜血冲撞打断！】返还4L油、回甲+18、充能+50%，造成 ${dmgToEnemy} 伤害并挂【破绽+35%】！`;
      } else {
        odGain = 40;
        playerNote = `全速破冰冲撞（-4L油）造成 ${dmgToEnemy} 伤害，【精准打断重击】并打出 2 回合【破绽+35%易伤】！(充能+40%)`;
      }
    } else {
      odGain = 28;
      feedbackTag = `冲撞 -${dmgToEnemy}`;
      playerNote = `全速冲撞造成 ${dmgToEnemy} 爆发伤害！${recoil > 0 ? `(反震 -${recoil}甲)` : '(零反震!)'}`;
    }
  } else if (actionType === 'brace') {
    dmgReduceMult = 0.35 * (1 - (ev.braceMult || 0));
    const hasZhou = run.crew.some((m) => m.id === 'zhou');
    odGain = hasZhou ? 40 : 25;
    const healAmt = Math.min(stats.maxArmor - run.armor, 10 + (hasZhou ? 6 : 0));
    run.armor += healAmt;
    run.morale = Math.min(100, run.morale + 4);
    dmgToEnemy = Math.round(baseStrike * 0.38 * vulnMult);
    feedbackTag = `护盾减伤65% +${healAmt}甲`;
    playerNote = `护盾规避（减伤65%），紧急焊修 +${healAmt}甲，${hasCarWeapon(run) ? '副炮反击' : '贴身顶回去'} ${dmgToEnemy} 伤！（充能+${odGain}%）`;
  } else {
    // 'fire' 主炮齐射；车上没装武器时是「侧撞」：打方向用车身挤过去（伤害算法一样，但没有武器带的灼烧、感电和进化树火力加成）
    const armed = actionType !== 'swipe' && hasCarWeapon(run);
    if (!armed) actionType = 'swipe';
    odGain = 25;
    const critChance = (run.crew.some((m) => m.id === 'chenmo') ? 0.34 : 0) + (hasRelic(run, 'rl_crit_core') ? 0.28 : 0) + (ev.critChance || 0);
    const isCrit = critChance > 0 && Math.random() < critChance;
    const crit = isCrit ? 1.6 : 1;
    let extraDouble = 0;
    if (hasRelic(run, 'rl_double_tap') && Math.random() < 0.35) {
      extraDouble = Math.round(baseStrike * 0.55 * vulnMult);
    }
    dmgToEnemy = Math.round(baseStrike * crit * vulnMult * (1 + (armed ? ev.fireMult || 0 : 0))) + extraDouble;
    feedbackTag = isCrit ? `暴击 -${dmgToEnemy}!` : extraDouble > 0 ? `连射 -${dmgToEnemy}!` : `命中 -${dmgToEnemy}`;
    if (!armed) {
      feedbackTag = `${isCrit ? '暴击' : ''}侧撞 -${dmgToEnemy}`;
      playerNote = `打方向贴上去侧撞${isCrit ? '（撞中要害!）' : ''}，挤出 ${dmgToEnemy} 伤。车上没装武器，开不了火，也打不出灼烧、感电。`;
    }
    const statusTags = [];
    if (armed && (run.installedUpgrades.includes('flamethrower') || ev.burnOnFire)) { c.statuses.burn = Math.max(c.statuses.burn, 2); statusTags.push('灼烧'); }
    if ((armed && (run.installedUpgrades.includes('rail_cannon') || ev.shockOnFire)) || run.crew.some((m) => m.id === 'shenqiu')) { c.statuses.shock = Math.max(c.statuses.shock, 2); statusTags.push('感电'); }
    if (armed) playerNote = `主炮齐射${isCrit ? '（致命暴击!）' : ''}${extraDouble > 0 ? '（副炮连射!）' : ''}，命中 ${dmgToEnemy} 伤${vulnMult > 1 ? `（易伤×${vulnMult.toFixed(2)}）` : ''}${statusTags.length ? `［附加${statusTags.join('/')}］` : ''}！`;
  }

  if (run.fingerId === 'karma_eye') odGain += 20;
  if (odGain > 0 && ev.odBonus) odGain += ev.odBonus;
  if (run.fingerId === 'mech_overmind') {
    const turretBonus = Math.max(10, Math.round(baseStrike * 0.25));
    dmgToEnemy += turretBonus;
    playerNote += `（智脑副炮补刀 +${turretBonus}）`;
  }
  c.overdrive = Math.min(100, c.overdrive + odGain);
  c.lastHitFeedback = { text: feedbackTag || `-${dmgToEnemy}`, kind: stunnedEnemy ? 'interrupt' : actionType, seq: (c.lastHitFeedback?.seq || 0) + 1 };
  if (hasRelic(run, 'rl_furnace_burn')) {
    c.statuses.burn = Math.max(c.statuses.burn, 1);
  }

  // 结算对敌护盾与生命伤害
  let rem = dmgToEnemy;
  if (c.enemyShield > 0 && !ignoreShield) {
    const abs = Math.min(c.enemyShield, rem);
    c.enemyShield -= abs;
    rem -= abs;
  }
  c.enemyHp = Math.max(0, c.enemyHp - rem);
  run.combatFlash = 1;
  c.logs.unshift(`[第${c.turn}回合·我方] ${playerNote}`);
  if (c.logs.length > 8) c.logs.length = 8;

  if (c.enemyHp <= 0) {
    return finalizeTacticalVictory(run, meta, c);
  }

  // v6.0 灼烧持续伤害结算
  if (c.statuses.burn > 0) {
    const burnDmg = Math.max(8, Math.round(c.enemyMaxHp * 0.08));
    c.enemyHp = Math.max(0, c.enemyHp - burnDmg);
    c.statuses.burn -= 1;
    c.logs.unshift(`[灼烧效果] 敌方底盘高温燃烧，受到 ${burnDmg} 点真实伤害！`);
    if (c.enemyHp <= 0) return finalizeTacticalVictory(run, meta, c);
  }
  if (c.statuses.shock > 0) c.statuses.shock -= 1;
  if (c.statuses.exposed > 0) c.statuses.exposed -= 1;

  // v6.0 强敌 / 守关 Boss 半血二阶段狂暴！
  let forceHeavyNext = false;
  if (c.isBoss && !c.phase2Triggered && c.enemyHp <= c.enemyMaxHp * 0.5) {
    c.phase2Triggered = true;
    const p2Shield = Math.round(c.enemyMaxHp * 0.14);
    c.enemyShield += p2Shield;
    c.enemyAtk = Math.round(c.enemyAtk * 1.12);
    forceHeavyNext = true;
    c.logs.unshift(`【Boss 二阶段狂暴！】${c.enemyName} 展开应急护盾 +${p2Shield} 并开始蓄力毁灭重击！`);
  }

  // 敌方回合结算
  const turboDodge = hasRelic(run, 'rl_turbo_drift') && c.turn % 3 === 0;
  if (stunnedEnemy) {
    c.logs.unshift(`[第${c.turn}回合·敌方] 敌方处于眩晕/打断状态，本回合零输出！`);
  } else if (dmgReduceMult === 0 || turboDodge) {
    c.logs.unshift(`[第${c.turn}回合·敌方] 敌方火力全部落空，极速漂移完美零伤闪避！`);
  } else {
    let inDmg = c.intent.dmg;
    if (run.installedUpgrades.includes('reactive_armor')) inDmg = Math.round(inDmg * 0.75);
    if ((run.rep?.survivor || 0) >= 60) inDmg = Math.round(inDmg * 0.8);
    const bossTech = getTechLevel(meta, 'tc_boss_slayer');
    if (c.isBoss && bossTech > 0) inDmg = Math.round(inDmg * Math.max(0.65, 1 - bossTech * 0.06));
    inDmg = Math.max(2, Math.round(inDmg * dmgReduceMult));

    run.armor = Math.max(0, run.armor - inDmg);
    run.lastDamageSource = 'combat';
    let extraNote = '';
    if (actionType === 'brace' && hasRelic(run, 'rl_frost_thorns')) {
      const refl = Math.max(6, Math.round(c.intent.dmg * 0.45));
      c.enemyHp = Math.max(0, c.enemyHp - refl);
      extraNote += `，反伤护盾回敬 ${refl} 伤`;
      if (c.enemyHp <= 0) return finalizeTacticalVictory(run, meta, c);
    }
    if (c.intent.type === 'shield' && c.intent.shield) {
      c.enemyShield += c.intent.shield;
      extraNote += `，并升起 ${c.intent.shield} 护盾`;
    }
    if (c.intent.type === 'frost' && c.intent.moraleHit) {
      const mHit = stats.moraleLock ? 0 : Math.round(c.intent.moraleHit * dmgReduceMult);
      run.morale = Math.max(0, run.morale - mHit);
      if (mHit > 0) extraNote += `，寒渊冻气侵蚀士气 -${mHit}`;
    }
    c.logs.unshift(`[第${c.turn}回合·敌方] 承受 ${inDmg} 点车甲损伤${extraNote}！`);
  }

  // 纳米群模组 + 乘员苏婉战中自动急救被动
  if (run.armor > 0 && run.armor < stats.maxArmor * 0.55 && hasRelic(run, 'rl_nano_swarm')) {
    const nHeal = Math.min(stats.maxArmor - run.armor, Math.max(10, Math.round(stats.maxArmor * 0.1)));
    if (nHeal > 0) {
      run.armor += nHeal;
      c.logs.unshift(`[模组·纳米修复群] 自动焊修回复 +${nHeal} 车甲！`);
    }
  }

  // 乘员苏婉战中自动急救被动
  if (run.armor > 0 && run.armor < stats.maxArmor * 0.6 && run.crew.some((m) => m.id === 'suwan')) {
    const suHeal = Math.min(stats.maxArmor - run.armor, 8);
    if (suHeal > 0) {
      run.armor += suHeal;
      c.logs.unshift(`[乘员协战·苏婉] 紧急包扎焊修，回复 +${suHeal} 车甲！`);
    }
  }

  if (checkDefeat(run, meta)) {
    run.activeCombat = null;
    return { ok: true, ended: true, won: false, msg: '座驾在激战中被彻底击穿！' };
  }

  c.turn += 1;
  if (forceHeavyNext) {
    const heavyDmg = Math.round(c.enemyAtk * 1.65);
    c.intent = { type: 'heavy', dmg: heavyDmg, label: `【二阶段毁灭蓄力】预计 ${heavyDmg} 伤（撞击可打断 / 护盾减伤65%）` };
  } else {
    c.intent = rollEnemyIntent(c.enemyAtk, c.faction, c.turn, c.isBoss, c.enemyShield);
  }
  return { ok: true, ended: false, combat: c };
}

export function autoResolveCombat(run, meta) {
  let guard = 0;
  let last = { ok: false, msg: '无进行中战斗' };
  while (run.activeCombat && run.phase === 'highway' && guard < 30) {
    guard++;
    const c = run.activeCombat;
    const stats = computeVehicleStats(run, meta);
    if (run.armor < stats.maxArmor * 0.32 && (run.items?.it_nanokit || 0) > 0) {
      last = executeCombatTurn(run, meta, 'item', 'it_nanokit');
    } else if ((c.overdrive || 0) >= 100) {
      last = executeCombatTurn(run, meta, 'ult');
    } else if (c.intent.type === 'heavy' && run.fuel >= 10) {
      last = executeCombatTurn(run, meta, 'ram');
    } else if (c.intent.type === 'heavy') {
      last = executeCombatTurn(run, meta, 'brace');
    } else {
      last = executeCombatTurn(run, meta, 'fire');
    }
  }
  return last;
}

export function startMonsterHunt(run, meta, monsterId) {
  if (run.phase !== 'highway' || run.pendingEvent || run.activeCombat) return { ok: false, msg: '请在公路空闲状态发起狩猎' };
  const limit = getDailyHuntLimit(meta);
  if (run.huntDay !== run.day) { run.huntDay = run.day; run.huntsToday = 0; }
  if (run.huntsToday >= limit) return { ok: false, msg: `本路段悬赏猎物已清剿完毕（今日限 ${limit} 次狩猎），踩油门推进后再猎！` };
  if (run.fuel < 5) return { ok: false, msg: '出击围猎需要至少 5L 柴油' };
  const mon = MONSTER_CATALOG.find((m) => m.id === monsterId);
  if (!mon) return { ok: false, msg: '未找到该目标' };

  run.fuel -= 5;
  run.huntsToday += 1;
  return startTacticalCombat(run, meta, {
    title: `【悬赏围猎】${mon.name}${mon.elite ? '（精英）' : ''}`,
    enemyName: mon.name,
    faction: mon.faction,
    isBoss: !!mon.elite,
    monsterId: mon.id,
    banner: mon.banner,
    power: mon.power,
    rewards: mon.loot,
  });
}

export function getHighwayOfferCost(run, meta, shopId, offer) {
  let mult = 1;
  if ((run.rep?.caravan || 0) >= 30) mult -= 0.20;
  if ((run.rep?.military || 0) >= 30 && (shopId === 'shop_arms' || shopId === 'shop_garage')) mult -= 0.15;
  mult -= getTechLevel(meta, 'tc_shop_vip') * 0.06;
  const wDef = getWeatherDef(run.weatherId);
  if (wDef.shopDisc) mult -= wDef.shopDisc;
  if (hasRelic(run, 'rl_smuggler_net')) mult -= 0.25;
  if (run.fingerId === 'vip_blackcard') mult -= 0.2;
  mult = Math.max(0.32, mult);
  return Math.max(1, Math.round(offer.cost * mult));
}

// v6.0 车载战术工作台：战地手搓克制弹药、纳米贴片与废料炼油！
export function craftTacticalRecipe(run, meta, recipeId) {
  if (run.phase !== 'highway' || run.pendingEvent || run.activeCombat) {
    return { ok: false, msg: '请在公路空闲状态使用车载工作台' };
  }
  const rec = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!rec) return { ok: false, msg: '无效配方' };
  const labels = { scrap: '废铁', techChips: '军工芯片', bioCrystals: '变异晶核' };
  let discMult = hasRelic(run, 'rl_smuggler_net') ? 0.75 : 1;
  if (run.fingerId === 'furnace_god') discMult *= 0.5;
  const finalCosts = {};
  for (const [k, need] of Object.entries(rec.cost || {})) {
    const cVal = Math.max(1, Math.round(need * discMult));
    finalCosts[k] = cVal;
    if ((run[k] || 0) < cVal) return { ok: false, msg: `${labels[k] || k}不足（需 ${cVal}，当前 ${run[k] || 0}）` };
  }
  for (const [k, cVal] of Object.entries(finalCosts)) {
    run[k] -= cVal;
  }
  const stats = computeVehicleStats(run, meta);
  if (rec.giveItem) {
    run.items[rec.giveItem.id] = (run.items[rec.giveItem.id] || 0) + rec.giveItem.qty;
  }
  if (rec.giveRes?.fuel) {
    run.fuel = Math.min(stats.maxFuel + 140, run.fuel + rec.giveRes.fuel);
  }
  progressBounty(run, 'b_craft', 1);
  const msg = `车载工作台打造完成：【${rec.name}】！`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function buyHighwayShopOffer(run, meta, shopId, offerId) {
  if (run.phase !== 'highway' || run.pendingEvent) return { ok: false, msg: '进入第 8 天末日公路空闲状态方可交易' };
  const shop = HIGHWAY_SHOPS.find((s) => s.id === shopId);
  const offer = shop?.offers?.find((o) => o.id === offerId);
  if (!offer) return { ok: false, msg: '未找到该商路商品' };
  if (offer.oncePerRun && run.boughtShopOffers.includes(offer.id)) {
    return { ok: false, msg: '该限量改装/情报本局已购买过' };
  }

  const finalCost = getHighwayOfferCost(run, meta, shopId, offer);
  const labels = { scrap: '废铁', goldLoot: '黄金', med: '药品', bioCrystals: '变异晶核', techChips: '军工芯片' };
  const curAmt = Number(run[offer.costType] || 0);
  if (curAmt < finalCost) {
    return { ok: false, msg: `${labels[offer.costType] || offer.costType}不足（需 ${finalCost}，当前 ${curAmt}）` };
  }

  run[offer.costType] = curAmt - finalCost;
  if (offer.oncePerRun) run.boughtShopOffers.push(offer.id);

  const stats = computeVehicleStats(run, meta);
  if (offer.giveItem) {
    run.items[offer.giveItem.id] = (run.items[offer.giveItem.id] || 0) + offer.giveItem.qty;
  }
  if (offer.give) {
    if (offer.give.fuel) run.fuel = Math.min(stats.maxFuel + 140, run.fuel + offer.give.fuel);
    if (offer.give.food) run.food += offer.give.food;
    if (offer.give.scrap) run.scrap += offer.give.scrap;
    if (offer.give.med) run.med += offer.give.med;
    if (offer.give.morale) run.morale = Math.min(100, run.morale + offer.give.morale);
    if (offer.give.techChips) run.techChips = (run.techChips || 0) + offer.give.techChips;
    if (offer.give.bioCrystals) run.bioCrystals = (run.bioCrystals || 0) + offer.give.bioCrystals;
  }
  if (offer.permBuff) {
    for (const [k, v] of Object.entries(offer.permBuff)) {
      if (k === 'healNow') run.armor += v;
      else run.shopBuffs[k] = (run.shopBuffs[k] || 0) + v;
    }
    const post = computeVehicleStats(run, meta);
    run.armor = Math.min(post.maxArmor, run.armor);
  }
  if (offer.fullRepair) {
    run.armor = stats.maxArmor;
    run.morale = Math.min(100, run.morale + 15);
  }
  if (offer.giveMeta) {
    if (offer.giveMeta.supplyKeys) meta.supplyKeys += offer.giveMeta.supplyKeys;
    if (offer.giveMeta.blackboxKeys) meta.blackboxKeys += offer.giveMeta.blackboxKeys;
  }
  if (offer.giveTrust) {
    const synMult = (run.rep?.syndicate || 0) >= 30 ? 1.35 : 1;
    run.pendingVaultDeposit = (run.pendingVaultDeposit || 0) + Math.round(offer.giveTrust * synMult);
  }
  if (offer.giveIntel) {
    run.intel.add(offer.giveIntel);
    if (!meta.intel.includes(offer.giveIntel)) meta.intel.push(offer.giveIntel);
  }
  // 商盟崇拜级回赠柴油 + 每次交易微涨商盟声望
  let perkNote = '';
  if (run.rep) run.rep.caravan = Math.min(100, (run.rep.caravan || 0) + 2);
  if ((run.rep?.caravan || 0) >= 60) {
    run.fuel = Math.min(stats.maxFuel + 140, run.fuel + 5);
    perkNote = '（商盟崇拜回赠 +5L 柴油）';
  }

  meta.totalShopTrades = (meta.totalShopTrades || 0) + 1;
  const achNew = checkAchievements(run, meta);
  const msg = `在【${shop.name}】成交「${offer.name}」（消耗 ${finalCost} ${labels[offer.costType]}）！${perkNote}${achNew.length ? `（解锁成就：${achNew.join('、')}）` : ''}`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function challengeLeaderboardNpc(run, meta, npcId) {
  if (run.phase !== 'highway' || run.pendingEvent) return { ok: false, msg: '请在公路空闲状态发起挑战' };
  if (run.pvpDay === run.day) return { ok: false, msg: '今天已经发起过一次榜单约战，推进一天后再战！' };
  const npc = LEADERBOARD_NPCS.find((n) => n.id === npcId);
  if (!npc) return { ok: false, msg: '未找到该车队' };
  if (run.fuel < 8) return { ok: false, msg: '发起约战至少需要 8L 柴油' };

  run.pvpDay = run.day;
  run.fuel -= 8;
  const win = resolveCombat(run, meta, npc.power, `榜单强敌「${npc.name}」`);
  if (win.won) {
    const firstWin = !meta.defeatedLeaderboardIds.includes(npc.id);
    if (firstWin) meta.defeatedLeaderboardIds.push(npc.id);
    run.pvpWins += 1;
    meta.pvpWins += 1;
    run.goldLoot += npc.lootGold;
    run.scrap += npc.lootScrap;
    if (firstWin) meta.supplyKeys += 1;
    const msg = `${win.log}\n挑战成功！缴获黄金 +${npc.lootGold}、废铁 +${npc.lootScrap}${firstWin ? '，首胜额外奖励【军用空投钥匙 +1】！' : '。'}`;
    run.lastResultText = msg;
    pushLog(run, msg);
    checkMilestoneUnlocks(meta);
    checkAchievements(run, meta);
    syncMetaFromRun(run, meta);
    return { ok: true, won: true, msg };
  }
  run.armor = Math.max(0, run.armor - win.dmg);
  const msg = `${win.log}\n挑战失利，车甲受损 -${win.dmg}。`;
  run.lastResultText = msg;
  pushLog(run, msg);
  checkDefeat(run, meta);
  return { ok: true, won: false, msg };
}

export function settleGrudge(run, meta, grudgeIdx) {
  if (run.phase !== 'highway' || run.pendingEvent) return { ok: false, msg: '进入第 8 天末日后方可雷达锁定清算旧账' };
  const g = run.grudges[grudgeIdx];
  if (!g || g.cleared) return { ok: false, msg: '该笔旧账已清算' };
  const win = resolveCombat(run, meta, g.power || 40, `旧仇「${g.name}」的车队`);
  if (win.won) {
    g.cleared = true;
    run.goldLoot += 2;
    run.scrap += 20;
    run.morale = Math.min(100, run.morale + 15);
    if (run.fingerId === 'contract' && run.fingerLevel >= 3) meta.supplyKeys += 1;
    const msg = `${win.log}\n风水轮流转！旧账一笔勾销，缴获黄金 +2、废铁 +20，士气 +15！`;
    run.lastResultText = msg;
    pushLog(run, msg);
    return { ok: true, msg };
  }
  run.armor = Math.max(0, run.armor - win.dmg);
  const msg = `${win.log}\n对方今非昔比，暂退一步车甲 -${win.dmg}，改强车再来清算！`;
  run.lastResultText = msg;
  pushLog(run, msg);
  checkDefeat(run, meta);
  return { ok: true, msg };
}

// ==========================================
// 第一幕：前 7 天各大超市（带恐慌物价递增）、4S 店买正常原厂车、限次变现、防刷信托
// ==========================================
export function buyPrepMarketItem(run, meta, marketId, itemId) {
  if (run.phase !== 'prep') return { ok: false, msg: '第 8 天全城断电后现金作废，商场已关门' };
  if (run.pendingEvent) return { ok: false, msg: '先处理眼前的突发事件，再去购物' };
  const market = PREP_MARKETS.find((m) => m.id === marketId);
  const item = market?.items?.find((i) => i.id === itemId);
  if (!item) return { ok: false, msg: '未找到商品' };

  const disc = getShopDiscount(run, meta);
  const news = getPrepNews(run.hoursLeft);
  const asc = runAscConfig(run);
  const cost = Math.max(500, Math.round(item.cost * (1 - disc) * news.priceMult * asc.priceMult));
  if (run.cash < cost) return { ok: false, msg: `现金不足 ¥${cost.toLocaleString()}（当前物价 ${news.priceMult}x），可去金融街变现` };

  run.cash -= cost;
  const stats = computeVehicleStats(run, meta);
  const gains = [];
  if (item.food) { const g = scaleSupply(run, item.food); run.food += g; gains.push(`口粮 +${g}天`); }
  if (item.fuel) { const g = scaleSupply(run, item.fuel); run.fuel = Math.min(stats.maxFuel + 140, run.fuel + g); gains.push(`柴油 +${g}L`); }
  if (item.scrap) { const g = scaleSupply(run, item.scrap); run.scrap += g; gains.push(`废铁 +${g}`); }
  if (item.med) { run.med += item.med; gains.push(`药品 +${item.med}`); }
  if (item.morale) { run.morale = Math.min(100, run.morale + item.morale); gains.push(`士气 +${item.morale}`); }

  run.hoursLeft = Math.max(0, run.hoursLeft - (item.hours || 4));
  run.day = Math.min(7, 1 + Math.floor(Math.max(0, 168 - run.hoursLeft) / 24));
  const msg = `在【${market.name}】购入「${item.name}」（-¥${cost.toLocaleString()}）：${gains.join('、')}。`;
  run.lastResultText = msg;
  pushLog(run, `[前七天·余${run.hoursLeft}h] ${msg}`);

  if (run.hoursLeft <= 0) return transitionToDay8(run, meta);
  maybeTriggerPrepEvent(run, meta);
  return { ok: true, transitioned: false, msg };
}

// v6.0 前七天每日限时捡漏 + 急单货运赚外快 + 第8天生存体检条
export function getTodayFlashDeal(run) {
  if (!run || run.phase !== 'prep') return null;
  const dayIdx = Math.max(1, Math.min(7, run.day || 1));
  const deal = PREP_FLASH_DEALS.find((d) => d.day === dayIdx) || PREP_FLASH_DEALS[0];
  const bought = Array.isArray(run.boughtFlashDeals) && run.boughtFlashDeals.includes(deal.id);
  return { ...deal, bought };
}

export function buyPrepFlashDeal(run, meta) {
  if (run.phase !== 'prep' || run.pendingEvent) return { ok: false, msg: '请先处理当前弹窗事件' };
  const deal = getTodayFlashDeal(run);
  if (!deal) return { ok: false, msg: '今日无限时捡漏' };
  if (deal.bought) return { ok: false, msg: '今日限时捡漏已抢购完毕，明天刷新新货！' };
  const disc = getShopDiscount(run, meta);
  const cost = Math.max(500, Math.round(deal.cost * (1 - disc)));
  if (run.cash < cost) return { ok: false, msg: `现金不足 ¥${cost.toLocaleString()}` };

  run.cash -= cost;
  if (!Array.isArray(run.boughtFlashDeals)) run.boughtFlashDeals = [];
  run.boughtFlashDeals.push(deal.id);
  const stats = computeVehicleStats(run, meta);
  const notes = [];
  if (deal.grantUpgrade) {
    if (!run.installedUpgrades.includes(deal.grantUpgrade)) {
      run.installedUpgrades.push(deal.grantUpgrade);
      notes.push('直接装好【驻车柴暖】');
    } else {
      run.scrap += 36;
      notes.push('已装柴暖折换废铁+36');
    }
  }
  if (deal.give) {
    if (deal.give.food) { run.food += deal.give.food; notes.push(`口粮+${deal.give.food}`); }
    if (deal.give.fuel) { run.fuel = Math.min(stats.maxFuel + 140, run.fuel + deal.give.fuel); notes.push(`柴油+${deal.give.fuel}L`); }
    if (deal.give.scrap) { run.scrap += deal.give.scrap; notes.push(`废铁+${deal.give.scrap}`); }
    if (deal.give.med) { run.med += deal.give.med; notes.push(`药品+${deal.give.med}`); }
    if (deal.give.morale) { run.morale = Math.min(100, run.morale + deal.give.morale); notes.push(`士气+${deal.give.morale}`); }
    if (deal.give.goldLoot) { run.goldLoot += deal.give.goldLoot; notes.push(`黄金+${deal.give.goldLoot}`); }
  }
  if (deal.giveItems) {
    for (const [itId, qty] of Object.entries(deal.giveItems)) {
      run.items[itId] = (run.items[itId] || 0) + qty;
    }
    notes.push('战术弹药箱入库');
  }

  run.hoursLeft = Math.max(0, run.hoursLeft - (deal.hours || 3));
  run.day = Math.min(7, 1 + Math.floor(Math.max(0, 168 - run.hoursLeft) / 24));
  const msg = `抢到${deal.title}（-¥${cost.toLocaleString()}）：${notes.join('、')}！`;
  run.lastResultText = msg;
  pushLog(run, `[前七天·余${run.hoursLeft}h] ${msg}`);
  if (run.hoursLeft <= 0) return transitionToDay8(run, meta);
  return { ok: true, msg };
}

export function doPrepHustle(run, meta) {
  if (run.phase !== 'prep' || run.pendingEvent) return { ok: false, msg: '当前无法接单跑货运' };
  const maxHustles = 3;
  const used = run.prepHustleCount || 0;
  if (used >= maxHustles) return { ok: false, msg: '前七天紧急货运急单已跑满 3 次，快去抢物资吧！' };
  if (run.hoursLeft < 16) return { ok: false, msg: '剩余不足 16 小时，来不及跑整趟急单了！' };

  const stats = computeVehicleStats(run, meta);
  const earn = Math.round(11500 + stats.maxCargo * 85 + (run.day || 1) * 1400);
  run.prepHustleCount = used + 1;
  run.cash += earn;
  run.hoursLeft = Math.max(0, run.hoursLeft - 16);
  run.day = Math.min(7, 1 + Math.floor(Math.max(0, 168 - run.hoursLeft) / 24));
  const msg = `趁全城抢购潮跑了一趟 16 小时紧急包车货运（运力 ${stats.maxCargo}），净赚现金 +¥${earn.toLocaleString()}！（剩余急单 ${maxHustles - run.prepHustleCount} 次）`;
  run.lastResultText = msg;
  pushLog(run, `[前七天·余${run.hoursLeft}h] ${msg}`);
  if (run.hoursLeft <= 0) return transitionToDay8(run, meta);
  maybeTriggerPrepEvent(run, meta);
  return { ok: true, msg };
}

export function getPrepReadiness(run, meta) {
  const stats = computeVehicleStats(run, meta);
  const car = getStarterCar(run.carId);
  const hasWarmth = run.installedUpgrades.includes('heater') || car.baseWarmth >= 38;
  const hasFood = run.food >= 10;
  const hasFuel = run.fuel >= 45;
  const noOverload = !stats.isOverloaded;
  const score = [hasWarmth, hasFood, hasFuel, noOverload].filter(Boolean).length;
  return { hasWarmth, hasFood, hasFuel, noOverload, score, total: 4 };
}

export function buyOrUpgradeVehicle(run, meta, targetCarId) {
  if (run.phase !== 'prep' || run.pendingEvent) return { ok: false, msg: '只能在灾变前七天去 4S 店换车' };
  if (run.carId === targetCarId) return { ok: false, msg: '你已经开着这台车了' };
  if (!isCarUnlocked(meta, targetCarId)) {
    const tCar = getStarterCar(targetCarId);
    return { ok: false, msg: `【${tCar.shortName}】尚未解锁提车资格（${tCar.unlockText || '需达成里程碑或钻石解锁'}）` };
  }
  const target = getStarterCar(targetCarId);
  const oldCar = getStarterCar(run.carId);

  const buyPrice = getCarPrice(target.id, run.originId, meta, run.hoursLeft);
  const tradeIn = Math.round(getCarPrice(oldCar.id, run.originId, meta, 168) * 0.8);
  const netCost = Math.max(0, buyPrice - tradeIn);

  if (run.cash < netCost) {
    return { ok: false, msg: `旧车折价 ¥${tradeIn.toLocaleString()} 后仍需实付 ¥${netCost.toLocaleString()}（当前现金 ¥${run.cash.toLocaleString()}，差 ¥${(netCost - run.cash).toLocaleString()}）` };
  }

  run.cash -= netCost;
  run.carId = target.id;
  run.evolved = false;
  run.evolvedBranch = null;
  run.t3Unlocked = false;
  run.evoPath = [];
  run.hoursLeft = Math.max(0, run.hoursLeft - 18);
  run.day = Math.min(7, 1 + Math.floor(Math.max(0, 168 - run.hoursLeft) / 24));
  const newStats = computeVehicleStats(run, meta);
  run.armor = newStats.maxArmor;
  if (!meta.ownedCars.includes(target.id)) meta.ownedCars.push(target.id);
  checkAchievements(run, meta);

  const msg = `4S 店实付扣款 -¥${netCost.toLocaleString()}（旧车抵扣 ¥${tradeIn.toLocaleString()}，验车办牌耗时 18h），成功提走原厂【${target.stockName}】！余款 ¥${run.cash.toLocaleString()}。`;
  run.lastResultText = msg;
  pushLog(run, msg);
  recordWorldEvent(run, `在 4S 店提走原厂【${target.stockName}】`, 'car_bought');
  pushReactiveBanterThread(run, meta, target.stockName, 'car_bought', target.stockName, newStats);

  if (run.hoursLeft <= 0) return transitionToDay8(run, meta);
  if (target.prestige && !run.prestigeEventShown) {
    run.prestigeEventShown = true;
    run.pendingEvent = refEvent(buildPrestigeCarEvent(target.stockName), { kind: 'prestige', car: target.stockName });
  }
  return { ok: true, transitioned: false, msg };
}

// 严密限次变现（每局每项限 1 次，彻底封堵无限刷钱）
export function executeCashOut(run, meta, cashOutId) {
  if (run.phase !== 'prep' || run.pendingEvent) return { ok: false, msg: '只能在灾变前银行正常时变现' };
  const opt = CASH_OUT_OPTIONS.find((c) => c.id === cashOutId);
  if (!opt) return { ok: false, msg: '无效变现渠道' };
  if (run.usedCashOuts.includes(cashOutId)) return { ok: false, msg: '该渠道额度本局已全部套空！' };

  const gain = opt.gain + (opt.demoBonus && run.originId === 'demolition' ? opt.demoBonus : 0);
  run.usedCashOuts.push(cashOutId);
  run.cash += gain;
  run.hoursLeft = Math.max(0, run.hoursLeft - opt.hours);
  run.day = Math.min(7, 1 + Math.floor(Math.max(0, 168 - run.hoursLeft) / 24));
  const msg = `完成【${opt.name}】，到账现金 +¥${gain.toLocaleString()}！（该渠道本局额度已用尽）`;
  run.lastResultText = msg;
  pushLog(run, `[前七天·余${run.hoursLeft}h] ${msg}`);

  if (run.hoursLeft <= 0) return transitionToDay8(run, meta);
  maybeTriggerPrepEvent(run, meta);
  return { ok: true, transitioned: false, msg };
}

// 防 SL 刷钱设计：存入本局离岸信托，必须真正熬进末日并完成结算才汇入 meta.vaultCash！
export function depositCashToVault(run, meta, amount) {
  if (run.phase !== 'prep') return { ok: false, msg: '只能在灾变前银行正常时操作离岸信托' };
  const amt = Math.min(run.cash, Math.max(0, Math.floor(amount)));
  if (amt <= 0) return { ok: false, msg: '手头没有可存入的现金' };
  run.cash -= amt;
  run.pendingVaultDeposit = (run.pendingVaultDeposit || 0) + amt;
  const msg = `已将 ¥${amt.toLocaleString()} 写入本局【开局资金】（累计托管 ¥${run.pendingVaultDeposit.toLocaleString()}），进入第 8 天末日并完成本局结算后将 100% 汇入下一局开局资金！`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function doPrepAction(run, meta, actionType) {
  if (run.phase !== 'prep' || run.pendingEvent) return { ok: false, msg: '当前无法执行筹备行动' };
  if (actionType === 'buy_food') return buyPrepMarketItem(run, meta, 'supermarket', 'sm_bulk');
  if (actionType === 'buy_fuel') return buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_fuel_l');
  if (actionType === 'buy_scrap') return buyPrepMarketItem(run, meta, 'gas_hardware', 'gh_scrap_l');
  if (actionType === 'buy_med') return buyPrepMarketItem(run, meta, 'pharmacy', 'ph_pro');
  if (actionType === 'cash_out') return executeCashOut(run, meta, 'co_credit');
  if (actionType === 'skip_to_day8') {
    run.hoursLeft = 0;
    return transitionToDay8(run, meta);
  }
  return { ok: false, msg: '未知筹备行动' };
}

function maybeTriggerPrepEvent(run, meta) {
  if (!run.pendingEvent) {
    migrateStory(run);
    const prologue = getNextMainStory(run, meta);
    if (prologue) { run.pendingEvent = prologue; return; }
  }
  const available = PREP_EVENTS.filter((e) => !run.usedPrepEvents.includes(e.id));
  const triggerRate = run.originId === 'demolition' ? 0.65 : 0.42;
  if (available.length > 0 && Math.random() < triggerRate) {
    const ev = available[0];
    run.usedPrepEvents.push(ev.id);
    run.pendingEvent = ev;
  }
}

export function transitionToDay8(run, meta) {
  run.phase = 'highway';
  run.hoursLeft = 0;
  run.day = 8;
  run.weatherId = 'blizzard_spike';
  run.nextWeatherId = 'clear_ice';
  offerRelicDraft(run);
  // 未花完的余钱按 30% 自动转入本局托管信托（结算时一并汇入下一局）
  if (run.cash > 0) {
    run.pendingVaultDeposit = (run.pendingVaultDeposit || 0) + Math.round(run.cash * 0.3);
  }
  run.cash = 0;
  run.triggeredDisasters.push(8);
  run.pendingEvent = refEvent(buildDay8ClimaxEvent(run), { kind: 'day8' });
  run.lastResultText = '全城电网彻底瘫痪，气温断崖跌破 -42℃！货币沦为废纸，现已解锁末日武装焊装、拖挂车厢、多回合战术车战与三岔路探索！';
  pushLog(run, '[第 8 天] 全城断电！零下四十度极寒降临，正式驶入第一战区「冰封死城高架」！');
  run.routeChoices = generateRouteChoices(run, meta);
  refreshGlobalChat(run, meta);
  checkAchievements(run, meta);
  syncMetaFromRun(run, meta);
  return { ok: true, transitioned: true, msg: run.lastResultText };
}

export function addExtraPrepHours(run) {
  if (run.phase !== 'prep' || run.adExtraPrepUsed) return false;
  run.adExtraPrepUsed = true;
  run.hoursLeft += 24;
  run.lastResultText = '额外争取出 24 小时筹备窗口！趁暴雪未落，继续扫超市或去 4S 店看车。';
  pushLog(run, '[激励补给] 额外争取到 24 小时筹备时间。');
  return true;
}

// ==========================================
// 严格区分和平合法改装 vs 末日武装改装
// ==========================================
export function installChassisUpgrade(run, meta, upgradeId) {
  if (run.pendingEvent || run.activeCombat) {
    return { ok: false, msg: '请先处理当前事件或战斗后再进行改装！' };
  }
  const up = CHASSIS_UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return { ok: false, msg: '未找到该部件' };
  if (run.installedUpgrades.includes(upgradeId)) return { ok: false, msg: '已安装该部件' };

  if (run.phase === 'prep' && up.phase === 'highway') {
    return { ok: false, msg: '和平年代严禁私装军用重武器与防爆重甲！进入第 8 天末日后可用废铁焊装！' };
  }

  const origin = ORIGINS.find((o) => o.id === run.originId);
  const wbDiscount = run.fingerId === 'workbench' ? ([0, 0.25, 0.3, 0.35, 0.35, 0.4][run.fingerLevel] || 0.25) : 0;
  const zhouDisc = run.crew.some((c) => c.id === 'zhou') ? 0.1 : 0;

  if (run.phase === 'prep') {
    const vipDisc = run.fingerId === 'vip_blackcard' ? 0.2 : 0;
    const cashCost = Math.max(500, Math.round(up.prepCostCash * (1 - (origin?.carDiscount || 0)) * (1 - wbDiscount - zhouDisc - vipDisc)));
    const buildHours = up.prepHours || 12;
    if (run.cash < cashCost) return { ok: false, msg: `现金不足 ¥${cashCost.toLocaleString()}` };
    run.cash -= cashCost;
    run.hoursLeft = Math.max(0, run.hoursLeft - buildHours);
    run.day = Math.min(7, 1 + Math.floor(Math.max(0, 168 - run.hoursLeft) / 24));
    run.installedUpgrades.push(upgradeId);
    run.armor += up.armorBonus || 0;
    const msg = `汽修厂施工完成：【${up.name}】（扣款 -¥${cashCost.toLocaleString()} · 施工耗时 ${buildHours}h · 剩余 ${run.hoursLeft}h）！`;
    run.lastResultText = msg;
    pushLog(run, `[前七天·余${run.hoursLeft}h] ${msg}`);
    recordWorldEvent(run, `在汽修厂加装【${up.name}】`, 'mod_installed');
    pushReactiveBanterThread(run, meta, up.name, 'mod_installed', getVehicleDisplay(run).shortName, computeVehicleStats(run, meta));
    let transitioned = false;
    if (run.hoursLeft <= 0) { transitionToDay8(run, meta); transitioned = true; }
    return { ok: true, transitioned, hoursSpent: buildHours, msg };
  } else {
    const scrapCost = Math.max(6, Math.round(up.scrapCost * (1 - wbDiscount - zhouDisc)));
    if (run.scrap < scrapCost) return { ok: false, msg: `废铁不足 ${scrapCost}` };
    run.scrap -= scrapCost;
    run.installedUpgrades.push(upgradeId);
    run.armor += up.armorBonus || 0;
    const evoSt = getEvolutionStatus(run);
    const evoHint = (!run.evolved && evoSt.milInstalled >= evoSt.milNeed)
      ? ' 已满足【全车末日重装进化】武装条件！'
      : '';
    const msg = `末日公路现场焊装【${up.name}】（耗废铁 ${scrapCost}）。${evoHint}`;
    run.lastResultText = msg;
    pushLog(run, msg);
    return { ok: true, msg };
  }
}

export function attachTrailer(run, meta, trailerId) {
  if (run.phase !== 'highway') {
    return { ok: false, msg: '和平年代交警禁止拖挂武装/工业功能车厢上路！进入第 8 天末日后即可焊装挂接！' };
  }
  const tr = TRAILER_CATALOG.find((t) => t.id === trailerId);
  if (!tr) return { ok: false, msg: '未找到车厢蓝图' };
  if (!(meta.trailerBlueprints[trailerId] > 0)) return { ok: false, msg: '尚未解锁该车厢蓝图，去撬空投箱抽取' };
  if (run.trailers.includes(trailerId)) return { ok: false, msg: '该功能车厢已在编组中' };

  const stats = computeVehicleStats(run, meta);
  if (run.trailers.length >= stats.maxTrailers) {
    return { ok: false, msg: `牵引挂钩已满（上限 ${stats.maxTrailers} 节），请安装「合规重型拖车方口」或完成「全车末日爆改」扩容` };
  }
  const wbDiscount = run.fingerId === 'workbench' ? 0.25 : 0;
  const scrapCost = Math.max(10, Math.round(tr.buildScrap * (1 - wbDiscount)));
  if (run.scrap < scrapCost) return { ok: false, msg: `制造车厢需要 ${scrapCost} 废铁（当前 ${run.scrap}）` };

  run.scrap -= scrapCost;
  run.trailers.push(trailerId);
  const newStats = computeVehicleStats(run, meta);
  run.armor = Math.min(newStats.maxArmor, run.armor + (tr.stats.armor || 22));
  const achNew = checkAchievements(run, meta);
  const synCount = newStats.activeSynergies.length;
  const msg = `挂接锁定：【${tr.name}】（当前 ${run.trailers.length} 节编队，形态：${newStats.stageName}${synCount > 0 ? `，已激活 ${synCount} 组相邻羁绊！` : ''}）${achNew.length ? `｜成就：${achNew.join('、')}` : ''}`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function moveTrailerOrder(run, meta, index, delta) {
  const target = index + delta;
  if (index < 0 || index >= run.trailers.length || target < 0 || target >= run.trailers.length) return { ok: false };
  const copy = [...run.trailers];
  const tmp = copy[index];
  copy[index] = copy[target];
  copy[target] = tmp;
  run.trailers = copy;
  checkAchievements(run, meta);
  const stats = computeVehicleStats(run, meta);
  return { ok: true, synergies: stats.activeSynergies };
}

// ==========================================
// v5.0 分支公路路线图生成器（每推进一天提供 3 条差异化战术路线节点！）
// ==========================================
export function generateRouteChoices(run, meta) {
  if (!run || run.phase !== 'highway') return [];
  const z = getZoneForKm(run.km);
  const mons = getZoneMonsters(run.km);
  const eliteMon = mons.find((m) => m.elite) || mons[0];
  const nextBoss = HIGHWAY_ZONES.find((hz) => run.km + 38 >= hz.bossKm && !run.defeatedBosses.includes(hz.id));

  const nodes = [];
  if (nextBoss) {
    nodes.push({
      id: 'boss_gate',
      kind: 'boss',
      banner: nextBoss.index === 5 ? SCENE_ASSETS.monBoss : nextBoss.banner,
      title: `强闯封锁线 · ${nextBoss.bossName}`,
      tag: '战区守关Boss',
      kmDelta: 22,
      fuelMult: 1.0,
      desc: `直面 ${nextBoss.short} 守关强敌（基础战力 ${nextBoss.bossPower}），击破即可进入下一战区！`,
    });
  } else {
    nodes.push({
      id: 'express',
      kind: 'express',
      banner: z.banner,
      title: '暴雪高速主干道',
      tag: '极速推进 +32km',
      kmDelta: 10,
      fuelMult: 1.0,
      desc: '路面较宽可高速南下，高概率触发 6 大连贯故事链与公路奇遇。',
    });
  }

  if (run.day % 4 === 0) {
    nodes.push({
      id: 'signal_tower',
      kind: 'signal',
      banner: SCENE_ASSETS.signalTower,
      title: '旧世气象信号塔 · 截取空投',
      tag: '随机秘宝 · 芯片/钥匙',
      kmDelta: -2,
      fuelMult: 1.0,
      desc: '接入残存卫星基站破解空投信标：稳定获得废铁/芯片，高概率截获【军用空投钥匙】或【战术炸弹】！',
    });
  } else {
    nodes.push({
      id: 'salvage',
      kind: 'salvage',
      banner: SCENE_ASSETS.salvageDepot,
      title: '废弃油库与服务区废墟',
      tag: '稳健补给 · 油/铁/粮',
      kmDelta: -5,
      fuelMult: 0.9,
      desc: '略微放慢推进速度，稳定搜获防冻柴油、特种废铁或冷库口粮，适合补资源。',
    });
  }

  if (run.day % 3 !== 1 && eliteMon) {
    nodes.push({
      id: 'hazard',
      kind: 'hazard',
      banner: eliteMon.banner,
      title: `高危猎区 · ${eliteMon.name}`,
      tag: '精英回合战 · 1.5倍掉率',
      kmDelta: 2,
      fuelMult: 1.1,
      monsterId: eliteMon.id,
      desc: `主动切入高危巢穴迎战精英怪，获胜必得 1.5 倍晶核/芯片/黄金！`,
    });
  } else {
    nodes.push({
      id: 'oasis',
      kind: 'oasis',
      banner: SCENE_ASSETS.oasisCamp,
      title: '商队避风驿站',
      tag: '避风暖车 · 回甲回士气',
      kmDelta: -7,
      fuelMult: 0.85,
      desc: '借背风集装箱休整暖车，本回合免受失温，回复 +16 车甲与 +12 士气！',
    });
  }
  return nodes;
}

export function chooseRouteNode(run, meta, nodeIndex = 0) {
  if (run.phase !== 'highway' || run.pendingEvent || run.activeCombat) {
    return { ok: false, msg: '请先处理当前事件或战术战斗' };
  }
  if (!Array.isArray(run.routeChoices) || run.routeChoices.length === 0) {
    run.routeChoices = generateRouteChoices(run, meta);
  }
  const node = run.routeChoices[nodeIndex] || run.routeChoices[0];
  return driveForward(run, meta, node);
}

// ==========================================
// 第二幕：五大 1000km 战区公路推进（支持路线节点、货舱超载、真实失温与死亡原因统计）
// ==========================================
export function driveForward(run, meta, routeNode = null) {
  if (run.phase !== 'highway' || run.pendingEvent || run.activeCombat) return { ok: false, msg: '请先处理当前车窗事件或战斗' };

  const prevZone = getZoneForKm(run.km);
  const stats = computeVehicleStats(run, meta);
  const burn = Math.max(2, Math.round(stats.fuelBurn * (routeNode?.fuelMult || 1)));

  let outOfFuelPenalty = false;
  if (run.fuel >= burn) run.fuel -= burn;
  else { run.fuel = 0; outOfFuelPenalty = true; }

  let fingerNote = '';
  if (run.fingerId === 'rebate' && Math.random() < ([0, 0.38, 0.48, 0.58, 0.68, 0.85][run.fingerLevel] || 0.38)) {
    run.fuel += Math.round(burn * 1.5);
    run.food += 2;
    if (run.fingerLevel >= 4) run.morale = Math.min(100, run.morale + 10);
    fingerNote = ' 【百倍返还暴击：油箱与口粮反增不减！】';
  }
  if (run.fingerId === 'swarm' && run.fingerLevel >= 5) { run.scrap += 8; run.fuel += 5; }
  if (run.fingerId === 'contract' && run.fingerLevel >= 5) { run.scrap += 15; run.fuel += 8; }
  if (run.fingerId === 'radio' && run.fingerLevel >= 2) { run.fuel += 5; run.food += 1; }
  if (run.fingerId === 'blackbox' && run.fingerLevel >= 5 && run.day % 6 === 0) {
    meta.supplyKeys += 1;
    fingerNote += ' 【全知黑匣：截获隐藏空投钥匙 +1】';
  }

  const foodNeed = 1 + (run.crew.length >= 3 ? 1 : 0);
  if (run.food >= foodNeed) run.food -= foodNeed;
  else {
    run.food = 0;
    const doctorMod = run.originId === 'doctor' ? 0.7 : 1;
    if (!(run.fingerId === 'contract' && run.fingerLevel >= 4)) {
      run.morale = Math.max(0, run.morale - Math.round(16 * doctorMod));
    }
    run.armor = Math.max(0, run.armor - 12);
    run.lastDamageSource = 'starve';
  }

  // 原厂低趴超跑深雪托底逻辑
  let quirkNote = '';
  if (stats.hasLowClearanceRisk) {
    run.armor = Math.max(0, run.armor - 8);
    quirkNote = ' 【原厂低趴警告】超跑底盘在深雪中托底刮伤 -8甲。';
  }
  if (stats.isOverloaded) {
    quirkNote += ` 【货舱超载 ${stats.cargoUsed}/${stats.maxCargo}】油耗 +25%、车速下降！`;
  }

  run.day += 1;
  const kmGain = outOfFuelPenalty
    ? 8
    : Math.max(10, 18 + stats.speedBonus + (routeNode?.kmDelta || 0) + Math.floor(Math.random() * 10) + Math.min(10, run.trailers.length * 2));
  run.km += kmGain;
  meta.totalKm += kmGain;

  let routeNote = '';
  if (routeNode?.kind === 'salvage') {
    const fG = scaleSupply(run, 14);
    const sG = scaleSupply(run, 16);
    run.fuel = Math.min(stats.maxFuel + 120, run.fuel + fG);
    run.scrap += sG;
    run.food += 2;
    routeNote = ` 【废墟服务区】稳定搜获柴油 +${fG}L、废铁 +${sG}、口粮 +2！`;
  } else if (routeNode?.kind === 'oasis') {
    run.armor = Math.min(stats.maxArmor, run.armor + 18);
    run.morale = Math.min(100, run.morale + 14);
    routeNote = ' 【商队避风驿站】背风暖车修整，车甲 +18、士气 +14，本回合免疫失温！';
  } else if (routeNode?.kind === 'signal') {
    const roll = Math.random();
    if (roll < 0.35) {
      meta.supplyKeys += 1;
      run.scrap += 14;
      routeNote = ' 【气象信号塔】成功破解空投坐标！截获【军用空投钥匙 +1】与废铁 +14！';
    } else if (roll < 0.7) {
      run.techChips = (run.techChips || 0) + 1;
      run.items.it_emp = (run.items.it_emp || 0) + 1;
      routeNote = ' 【气象信号塔】拆解通讯主控台：获得【军工芯片 +1】与【EMP 脉冲雷 ×1】！';
    } else {
      run.goldLoot += 2;
      run.items.it_nanokit = (run.items.it_nanokit || 0) + 1;
      routeNote = ' 【气象信号塔】翻出防辐射应急箱：获得【黄金 +2】与【纳米速修贴片 ×1】！';
    }
  }

  // v6.0 推进天气预报：明日天气变为今日生效天气，并预告后天天气！
  run.weatherId = run.nextWeatherId || 'clear_ice';
  // 天气跟着季节走：明天是什么季节，就从那个季节的天气里抽
  const tomorrow = seasonOfDay((run.day || 0) + 1, 'highway').id;
  const nextPool = HIGHWAY_WEATHERS.filter((w) => w.id !== run.weatherId && (!w.seasons || w.seasons.includes(tomorrow)));
  run.nextWeatherId = (nextPool[Math.floor(Math.random() * nextPool.length)] || HIGHWAY_WEATHERS[0]).id;

  const newZone = getZoneForKm(run.km);
  let zoneNote = '';
  if (newZone.id !== prevZone.id) {
    zoneNote = ` 【驶入新战区：${newZone.name}！】`;
    if (run.fingerId === 'appraiser' && run.fingerLevel >= 5) run.goldLoot += 3;
  }

  const goldSenseLv = meta?.heirlooms?.hl_gold_sense || 0;
  if (goldSenseLv > 0 && Math.random() < 0.24 * goldSenseLv) run.goldLoot += 1;
  if (run.crew.some((c) => c.id === 'afei') && Math.random() < 0.25) run.goldLoot += 1;
  if ((stats.branchBonus?.goldBonus || 0) > 0 && Math.random() < 0.38) run.goldLoot += stats.branchBonus.goldBonus;
  if (run.carId === 'armored_van' && Math.random() < 0.22) run.goldLoot += 1;
  if ((stats.evo?.goldChance || 0) > 0 && Math.random() < stats.evo.goldChance) run.goldLoot += 1;   // 进化树「金库」

  if (stats.dailyFood > 0) run.food += stats.dailyFood;
  if (stats.dailyScrap > 0) run.scrap += stats.dailyScrap;
  if (stats.dailyHeal > 0) run.armor = Math.min(stats.maxArmor, run.armor + stats.dailyHeal);
  if (stats.dailyMorale > 0) run.morale = Math.min(100, run.morale + stats.dailyMorale);
  if (run.fingerId === 'workbench') run.armor = Math.min(stats.maxArmor, run.armor + (run.fingerLevel >= 2 ? 10 : 6));
  if (run.fingerId === 'space' && run.fingerLevel >= 5) { run.food += 2; run.fuel += 6; }
  if (stats.moraleLock) run.morale = Math.max(78, run.morale);
  // 换季提醒：今天进入新季节
  const todaySeason = seasonOfDay(run.day || 0, run.phase);
  const ySeason = seasonOfDay((run.day || 0) - 1, run.phase);
  const seasonTurnNote = todaySeason.id !== ySeason.id && todaySeason.id !== 'prep'
    ? ` 【换季：进入${todaySeason.name}，共 ${todaySeason.len} 天】${seasonDefText(todaySeason.id)}` : '';
  if (seasonTurnNote) lobbyReact(run, 'season', { text: { winter: '又冷下来了。都把柴暖检查一遍。', spring: '雪开始化了，路下面是空的，别开太快。', summer: '热起来了，从今天起白天别上路。', autumn: '灰下来了。我车顶一层，像下了雪。' }[todaySeason.id] });
  // 闯过红灯被标记：两天里夜夜不得安宁
  let markNote = '';
  if ((run.otherworldMark || 0) > 0) {
    run.otherworldMark -= 1;
    run.morale = Math.max(0, run.morale - 5);
    markNote = run.otherworldMark > 0 ? ' 【被标记】夜里有人敲了一整晚车窗，士气 -5。' : ' 【被标记】最后一夜，后座的人下车走了。士气 -5。';
  }
  // 季节的日常收成：春汛挖野菜、酷暑化冰露出废车、秋收
  const sd = seasonDaily(seasonOfDay(run.day || 0, run.phase).id);
  let seasonNote = '';
  if (sd.food || sd.morale || sd.scrap) {
    run.food += sd.food; run.scrap += sd.scrap;
    if (sd.morale) run.morale = Math.min(100, run.morale + sd.morale);
    seasonNote = ` 【${seasonOfDay(run.day || 0, run.phase).short}】${sd.note}。`;
  }

  let coldNote = '';
  const postStats = computeVehicleStats(run, meta);
  const dmgReduce = run.fingerId === 'blackbox' && run.fingerLevel >= 4 ? 0.75 : 1;
  if (postStats.insideTemp < 0 && routeNode?.kind !== 'oasis') {
    const frostDmg = Math.round(Math.min(36, Math.abs(postStats.insideTemp) * 1.15 + (outOfFuelPenalty ? 12 : 0)) * dmgReduce);
    run.armor = Math.max(0, run.armor - Math.round(frostDmg * 0.55));
    run.morale = Math.max(0, run.morale - Math.round(frostDmg * 0.45));
    run.lastDamageSource = 'frost';
    coldNote = ` 车内严重失温(${postStats.insideTemp}℃)，冻伤 -${frostDmg}，请尽快装柴暖/保暖车厢！`;
  } else if (postStats.insideTemp > HEAT_SAFE_TEMP && routeNode?.kind !== 'oasis') {
    // 酷暑：车内超过 40℃ 就中暑、电子件和胶件被烤坏
    const heatDmg = Math.round(Math.min(40, (postStats.insideTemp - HEAT_SAFE_TEMP) * 1.0 + (outOfFuelPenalty ? 12 : 0)) * dmgReduce);
    run.armor = Math.max(0, run.armor - Math.round(heatDmg * 0.55));
    run.morale = Math.max(0, run.morale - Math.round(heatDmg * 0.45));
    run.lastDamageSource = 'heat';
    coldNote = ` 车内酷热(${postStats.insideTemp}℃)，中暑和烤坏 -${heatDmg}。车的阶位越高越扛热，装【液氮循环冷却】或吃【玄冰灵核】能救急，夜里潜行赶路也能少晒。`;
  }

  let disasterNote = '';
  for (const d of DISASTER_TIMELINE) {
    if (run.day >= d.day && !run.triggeredDisasters.includes(d.day)) {
      run.triggeredDisasters.push(d.day);
      disasterNote = ` 【天灾警报：${d.name} (${d.outsideTemp > 0 ? '+' : ''}${d.outsideTemp}℃)】`;
      const hit = (n) => { run.armor = Math.max(0, run.armor - Math.round(n * dmgReduce)); };
      if (d.check === 'heater' && !run.installedUpgrades.includes('heater') && run.carId !== 'crawler') { hit(22); run.lastDamageSource = 'frost'; }
      if (d.check === 'tires' && !run.installedUpgrades.includes('snow_tires') && !run.evolved) hit(16);
      if (d.check === 'armor' && !run.installedUpgrades.includes('armor_plate') && run.carId !== 'crawler' && !(run.fingerId === 'workbench' && run.fingerLevel >= 4)) hit(24);
      if (d.check === 'cool' && postStats.coolPower < 40) { hit(26); run.morale = Math.max(0, run.morale - 12); run.lastDamageSource = 'heat'; }
      if (d.check === 'emp' && !run.installedUpgrades.includes('emp_shield')) run.fuel = Math.max(0, run.fuel - 14);
    }
  }

  // 还有守关 Boss 没打时不算抵达终点：事件给的里程可能把车推过 980km，此时交给下面的物理锁拦在 Boss 面前
  const bossesCleared = HIGHWAY_ZONES.every((z) => run.defeatedBosses.includes(z.id));
  if (!run.endlessMode && run.km >= TARGET_SANCTUARY_KM && bossesCleared) {
    finishRun(run, meta, true);
    return { ok: true, ended: true };
  }

  if (checkDefeat(run, meta)) return { ok: true, ended: true };

  const newlyUnlocked = checkMilestoneUnlocks(meta);
  const newlyAch = checkAchievements(run, meta);
  const unlockNote = newlyUnlocked.length ? ` 解锁新金手指：【${newlyUnlocked.join('、')}】！` : '';
  const achNote = newlyAch.length ? ` 达成成就：【${newlyAch.join('、')}】！` : '';

  const targetText = run.endlessMode ? `无尽极夜 · 环带 ${run.endlessRing + 1}` : `${TARGET_SANCTUARY_KM}km · ${newZone.short}`;
  run.lastResultText = `第 ${run.day} 天 · 推进 +${kmGain}km（${run.km}/${targetText}）。${outOfFuelPenalty ? '燃油耗尽低速滑行！' : `耗油 ${burn}L。`}${routeNote}${zoneNote}${seasonTurnNote}${seasonNote}${markNote}${quirkNote}${coldNote}${disasterNote}${fingerNote}${unlockNote}${achNote}`;
  pushLog(run, run.lastResultText);

  // 物理锁：战区守关 Boss 与无尽环带霸主绝不允许被“避风驿站/废墟”绕过！
  const blockingBoss = HIGHWAY_ZONES.find((z) => run.km >= z.bossKm && !run.defeatedBosses.includes(z.id));
  const nextEndlessRing = run.endlessMode ? (run.endlessRing || 0) + 1 : 0;
  const blockingEndless = run.endlessMode && run.km >= 1000 + nextEndlessRing * 250;

  if (blockingEndless) {
    run.km = 1000 + nextEndlessRing * 250;
    run.pendingEvent = refEvent(buildEndlessRingBoss(nextEndlessRing), { kind: 'endless', ring: nextEndlessRing });
  } else if (blockingBoss) {
    run.km = Math.min(run.km, blockingBoss.bossKm);
    run.pendingEvent = refEvent(buildZoneBossEvent(blockingBoss), { kind: 'zoneBoss', zone: blockingBoss.id });
  } else if (routeNode?.kind === 'hazard' && routeNode.monsterId) {
    const mon = MONSTER_CATALOG.find((m) => m.id === routeNode.monsterId);
    if (mon) {
      const boostedLoot = {};
      for (const [k, v] of Object.entries(mon.loot || {})) {
        boostedLoot[k] = Math.max(1, Math.round(v * 1.5));
      }
      startTacticalCombat(run, meta, {
        title: `【高危猎区 · 1.5倍掉率】${mon.name}`,
        enemyName: mon.name,
        faction: mon.faction,
        isBoss: true,
        monsterId: mon.id,
        banner: mon.banner,
        power: mon.power,
        rewards: boostedLoot,
      });
    }
  } else if (routeNode?.kind !== 'oasis') {
    pickNextHighwayEvent(run, meta);
  }

  run.routeChoices = generateRouteChoices(run, meta);
  refreshGlobalChat(run, meta);
  syncMetaFromRun(run, meta);
  return { ok: true, ended: false };
}

function buildEndlessRingBoss(ring) {
  const facIds = ['mutant', 'mech', 'eldritch', 'human'];
  const facId = facIds[(ring - 1) % facIds.length];
  const fac = MONSTER_FACTIONS[facId];
  const basePower = 403 + ring * 90; // 随第五战区守关（472）同步上调 6%，保持无尽首环约为守关的 1.3 倍
  return {
    id: `endless_boss_${ring}`,
    isBoss: true,
    faction: facId,
    enemyPower: basePower,
    title: `【无尽极夜 · 第 ${ring} 环带霸主】极渊主宰体`,
    speaker: `深渊环带 ${ring} · ${1000 + ring * 250}km ｜ ${fac.name}`,
    banner: facId === 'mech' ? SCENE_ASSETS.monMech : facId === 'mutant' ? SCENE_ASSETS.monMutant : facId === 'eldritch' ? SCENE_ASSETS.monEldritch : SCENE_ASSETS.monBoss,
    text: `赤道之外的极夜深渊没有终点！第 ${ring} 环带霸主率领灭世潮汐拦截在冻土裂谷中央（弱点：${fac.weaknessText}）。击败它可获得海量蓝图积分与绝密黑盒！`,
    choices: [
      {
        label: `全火突破第 ${ring} 环带霸主！（基础战力 ${basePower}）`,
        tag: '深渊死战 · 爆黑盒与蓝图点',
        combatNeed: basePower,
        faction: facId,
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, basePower, `极夜第 ${ring} 环带霸主`, { faction: facId, isBoss: true });
          if (win.won) {
            s.endlessRing = ring;
            s.goldLoot += 6 + ring * 2;
            s.bioCrystals = (s.bioCrystals || 0) + 4;
            s.techChips = (s.techChips || 0) + 4;
            s.blackboxKeys += 1;
            s.fuel += 35;
            s.km += 30;
            if (helpers.grantBP) helpers.grantBP(4 + ring * 2);
            return `${win.log}\n第 ${ring} 环带霸主灰飞烟灭！获得【蓝图积分 +${4 + ring * 2}】、【绝密黑盒 +1】、黄金 +${6 + ring * 2}、芯片 +4、晶核 +4、柴油 +35L！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n深渊霸主火力毁天灭地，车甲 -${win.dmg}，被迫暂退！`;
        },
      },
      {
        label: '拉烟急退 30km 整备后再冲',
        tag: '战略后撤',
        effect: (s) => {
          s.km = Math.max(1000, s.km - 30);
          s.fuel = Math.max(0, s.fuel - 8);
          return '你撤回冰坡重新检查装甲与战术炸弹。回撤 30km，柴油 -8L。';
        },
      },
    ],
  };
}

function pickNextHighwayEvent(run, meta) {
  migrateStory(run);
  skipMissedStory(run);
  // 无尽极夜每 250km 触发深渊环带 Boss
  if (run.endlessMode) {
    const nextRing = (run.endlessRing || 0) + 1;
    if (run.km >= 1000 + nextRing * 250) {
      run.pendingEvent = refEvent(buildEndlessRingBoss(nextRing), { kind: 'endless', ring: nextRing });
      return;
    }
  }

  for (const z of HIGHWAY_ZONES) {
    if (run.km >= z.bossKm && !run.defeatedBosses.includes(z.id)) {
      run.pendingEvent = refEvent(buildZoneBossEvent(z), { kind: 'zoneBoss', zone: z.id });
      return;
    }
  }

  // 主线和支线到点了先演（只在它自己的战区里有效，错过就没了）；路碑残骸不会过期，顺延到下一站
  const storyFirst = getNextMainStory(run, meta);
  if (storyFirst) {
    run.pendingEvent = storyFirst;
    return;
  }

  const wreck = WRECK_NOTES.find((w) => run.km >= w.km && !run.usedWrecks.includes(w.km));
  if (wreck) {
    run.usedWrecks.push(wreck.km);
    run.pendingEvent = refEvent(buildWreckEvent(wreck), { kind: 'wreck', km: wreck.km });
    return;
  }

  // v11.0 12 条跨章连贯故事链优先调度（110 幕联通长剧情，大幅压低孤立随机事件！）
  const arcEv = nextArcEvent(run, meta);
  if (arcEv) {
    if (arcEv.arcId && arcEv.arcId !== 'arc_main' && arcEv.arcId !== 'arc_side') noteOldArc(run, arcEv.arcId);
    run.pendingEvent = arcEv;
    return;
  }

  const stanceEv = HIGHWAY_EVENTS.find((e) => e.onlyStance === run.stance && !run.recentEventIds.includes(e.id));
  if (stanceEv && Math.random() < 0.24) {
    recordRecentEvent(run, stanceEv.id);
    run.pendingEvent = stanceEv;
    return;
  }

  const mirrorChance = run.stance === 'dominant' ? 0.52 : run.stance === 'stealth' ? 0.18 : 0.34;
  const mirror = PLAYER_MIRRORS.find(
    (m) => run.km >= m.kmRange[0] && run.km <= m.kmRange[1] && !run.usedMirrors.includes(m.id)
  );
  if (mirror && Math.random() < mirrorChance) {
    run.usedMirrors.push(mirror.id);
    run.pendingEvent = refEvent(buildMirrorEncounterEvent(mirror), { kind: 'mirror', id: mirror.id });
    return;
  }

  // 新主线的局里，血雾气象塔由第七章演，旧的随机塔事件不再出
  const onceReady = HIGHWAY_EVENTS.filter((e) => e.once && !run.usedOnceEvents.includes(e.id) && (!e.minKm || run.km >= e.minKm)
    && !(e.id === 'hw_weather_tower' && run.arcProgress?.arc_main !== undefined));
  if (onceReady.length > 0 && Math.random() < 0.52) {
    const pick = onceReady[0];
    run.usedOnceEvents.push(pick.id);
    recordRecentEvent(run, pick.id);
    run.pendingEvent = pick;
    return;
  }

  // v5.0 公路自然遭遇当前战区四大谱系怪物（26%概率直接进入多回合战术车战！）
  const zoneMonsters = getZoneMonsters(run.km);
  if (zoneMonsters.length > 0 && Math.random() < 0.26) {
    const freshMons = zoneMonsters.filter((m) => !run.recentEventIds.includes(`mon_${m.id}`));
    const monPool = freshMons.length > 0 ? freshMons : zoneMonsters;
    const pickedMon = monPool[Math.floor(Math.random() * monPool.length)];
    recordRecentEvent(run, `mon_${pickedMon.id}`);
    startTacticalCombat(run, meta, {
      title: `【荒野遭遇战】${pickedMon.name}${pickedMon.elite ? '（精英）' : ''}`,
      enemyName: pickedMon.name,
      faction: pickedMon.faction,
      isBoss: !!pickedMon.elite,
      monsterId: pickedMon.id,
      banner: pickedMon.banner,
      power: pickedMon.power,
      rewards: pickedMon.loot,
    });
    return;
  }

  // 防连续重复筛选
  let pool = HIGHWAY_EVENTS.filter((e) => !e.once && !e.onlyStance && (!e.minKm || run.km >= e.minKm));
  const freshPool = pool.filter((e) => !run.recentEventIds.includes(e.id));
  if (freshPool.length > 0) pool = freshPool;

  let chosen = pool[Math.floor(Math.random() * pool.length)];
  if (run.fingerId === 'radio' && Math.random() < 0.35) {
    const special = pool.filter((e) => e.id === 'hw_airdrop_crash' || e.id === 'hw_auction_fair');
    if (special.length > 0) chosen = special[Math.floor(Math.random() * special.length)];
  }
  recordRecentEvent(run, chosen.id);
  run.pendingEvent = chosen;
}

function recordRecentEvent(run, id) {
  if (!Array.isArray(run.recentEventIds)) run.recentEventIds = [];
  run.recentEventIds.push(id);
  if (run.recentEventIds.length > 4) run.recentEventIds.shift();
}

export function scavengeStop(run, meta) {
  if (run.phase !== 'highway' || run.pendingEvent) return { ok: false, msg: '请先处理当前事件' };
  if (run.scavengedDay === run.day) return { ok: false, msg: '这片路边废墟今天已经搜空，踩油门推进到下一路段再搜！' };
  if (run.fuel < 4) return { ok: false, msg: '柴油不足 4L，无法拐下主路搜刮废墟' };
  const stats = computeVehicleStats(run, meta);
  run.scavengedDay = run.day;
  run.fuel = Math.max(0, run.fuel - 4);
  const roll = Math.random();
  let msg = '';
  if (roll < 0.34) {
    const scrapGain = scaleSupply(run, 18);
    const fuelGain = scaleSupply(run, 14);
    run.scrap += scrapGain;
    run.fuel = Math.min(stats.maxFuel + 120, run.fuel + fuelGain);
    msg = `翻遍路边废弃货运站，拆出成捆钢板与防冻柴油：废铁 +${scrapGain}，柴油 +${fuelGain}L。`;
  } else if (roll < 0.58) {
    const foodGain = scaleSupply(run, 5);
    run.food += foodGain;
    run.scrap += 10;
    msg = `撬开积雪掩埋的快递冷链仓，翻出几箱自热米饭和电瓶：口粮 +${foodGain}，废铁 +10。`;
  } else if (roll < 0.78) {
    const goldGain = 2 + (meta?.heirlooms?.hl_gold_sense || 0) + (run.fingerId === 'appraiser' ? 1 : 0);
    run.goldLoot += goldGain;
    msg = `在倒塌金店废墟下刨出 ${goldGain} 块黄金金条（黑匣子结算折算成下一局买豪车资金！）。`;
  } else if (roll < 0.90) {
    run.supplyKeys += 1;
    meta.supplyKeys += 1;
    msg = '在雪沟里发现一只未开封的军用空投箱信号锁：获得【军用空投钥匙 +1】！';
  } else {
    const dmg = run.fingerId === 'swarm' && run.fingerLevel >= 4 ? 0 : (run.fingerId === 'swarm' ? 5 : 16);
    run.armor = Math.max(0, run.armor - dmg);
    run.scrap += 14;
    msg = `搜刮时触发暴徒绊雷，抢出 14 废铁疾驰撤离${dmg > 0 ? `（车甲 -${dmg}）` : '（蜂群护航零伤！）'}。`;
  }
  run.lastResultText = msg;
  pushLog(run, msg);
  checkAchievements(run, meta);
  checkDefeat(run, meta);
  syncMetaFromRun(run, meta);
  return { ok: true, msg };
}

export function campRepair(run, meta) {
  if (run.phase !== 'highway' || run.pendingEvent) return { ok: false, msg: '请先处理当前事件' };
  if (run.repairedDay === run.day) return { ok: false, msg: '今天已经停车焊修整备过，继续向南推进后再修！' };
  const stats = computeVehicleStats(run, meta);
  if (run.scrap < 10 && run.med < 1) return { ok: false, msg: '至少需要 10 废铁修甲，或 1 份药品安抚休整' };
  const parts = [];
  if (run.scrap >= 10 && run.armor < stats.maxArmor) {
    run.scrap -= 10;
    const gain = Math.min(stats.maxArmor - run.armor, 44);
    run.armor += gain;
    parts.push(`消耗 10 废铁焊补车甲 +${gain}`);
  }
  if (run.med >= 1 && run.morale < 96) {
    run.med -= 1;
    run.morale = Math.min(100, run.morale + 24);
    parts.push('分发急救药与热汤，士气 +24');
  }
  if (parts.length === 0) {
    if (run.armor < stats.maxArmor && run.scrap < 10) return { ok: false, msg: `废铁只剩 ${run.scrap}，焊补车甲至少要 10 废铁；士气已满，药品先留着。去搜刮或打怪攒废铁吧。` };
    return { ok: false, msg: '车甲和士气都很健康，直接踩油门推进！' };
  }
  run.repairedDay = run.day;
  const msg = `停车整备完毕：${parts.join('；')}。`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function chooseEventOption(run, meta, choiceIndex) {
  const ev = run.pendingEvent;
  if (!ev) return { ok: false, msg: '没有待处理事件' };
  const choice = ev.choices[choiceIndex];
  if (!choice) return { ok: false, msg: '无效选项' };

  if (choice.costCash && run.cash < choice.costCash) return { ok: false, msg: `现金不足 ¥${choice.costCash.toLocaleString()}` };
  if (choice.check && !choice.check(run)) return { ok: false, msg: choice.failText || '条件不足' };

  const prevSupplyKeys = run.supplyKeys;
  const prevBlackboxKeys = run.blackboxKeys;
  const snap = {
    cash: run.cash || 0,
    fuel: run.fuel || 0,
    food: run.food || 0,
    scrap: run.scrap || 0,
    med: run.med || 0,
    armor: run.armor || 0,
    morale: run.morale || 0,
    km: run.km || 0,
    hoursLeft: run.hoursLeft || 0,
    goldLoot: run.goldLoot || 0,
    bioCrystals: run.bioCrystals || 0,
    techChips: run.techChips || 0,
    crewIds: (run.crew || []).map((c) => c.id),
    grudgeCount: (run.grudges || []).length,
    intelCount: run.intel ? run.intel.size : 0,
    hasWeatherTruth: !!run.hasWeatherTruth,
    itemCounts: { ...(run.items || {}) },
    rep: { ...(run.rep || {}) },
    shopAtk: run.shopBuffs?.attack || 0,
    shopArm: run.shopBuffs?.maxArmor || 0,
    shopWarm: run.shopBuffs?.warmth || 0,
    bp: meta?.blueprintPts || 0,
  };

  const helpers = {
    resolveCombat: (s, power, name, opts) => {
      const res = resolveCombat(s, meta, power, name, { ...opts, monsterId: ev.monsterId });
      if (!res.won && res.dmg > 0) s.lastDamageSource = 'combat';
      return res;
    },
    startTacticalCombat: (s, cfg) => startTacticalCombat(s, meta, cfg),
    scaleSupply: (s, amt) => scaleSupply(s, amt),
    recruitCrew: (s, id) => recruitCrew(s, id),
    grantBP: (amt) => { meta.blueprintPts = (meta.blueprintPts || 0) + amt; },
    recordMonsterKill: (monsterId) => {
      run.monsterKills = (run.monsterKills || 0) + 1;
      meta.totalMonsterKills = (meta.totalMonsterKills || 0) + 1;
      if (monsterId) {
        if (!meta.discoveredMonsters.includes(monsterId)) meta.discoveredMonsters.push(monsterId);
        meta.monsterKillCounts[monsterId] = (meta.monsterKillCounts[monsterId] || 0) + 1;
      }
      const radarLv = getTechLevel(meta, 'tc_loot_radar');
      if (radarLv > 0 && Math.random() < radarLv * 0.2) {
        if (Math.random() < 0.5) run.bioCrystals = (run.bioCrystals || 0) + 1;
        else run.techChips = (run.techChips || 0) + 1;
      }
    },
  };

  const text = choice.effect(run, helpers);
  run.pendingEvent = null;
  run.armedItemId = null;
  const postStats = computeVehicleStats(run, meta);
  if (run.armor > postStats.maxArmor) run.armor = postStats.maxArmor;
  if (run.morale > 100) run.morale = 100;
  run.lastResultText = text;
  pushLog(run, text);

  const deltaSupply = run.supplyKeys - prevSupplyKeys;
  const deltaBB = run.blackboxKeys - prevBlackboxKeys;
  if (deltaSupply > 0) meta.supplyKeys += deltaSupply;
  if (deltaBB > 0) meta.blackboxKeys += deltaBB;

  for (const code of run.intel) {
    if (!meta.intel.includes(code)) meta.intel.push(code);
  }

  // 计算本次决定的精准得失清单（让玩家清楚看到获得了什么 / 失去了什么！）
  const deltas = [];
  const pushNumDelta = (label, diff, fmt) => {
    if (!diff) return;
    deltas.push({
      label,
      amountText: fmt ? fmt(diff) : (diff > 0 ? `+${diff}` : `${diff}`),
      kind: diff > 0 ? 'gain' : 'loss',
    });
  };
  pushNumDelta('现金', (run.cash || 0) - snap.cash, (d) => `${d > 0 ? '+' : '-'}¥${Math.abs(d).toLocaleString()}`);
  pushNumDelta('柴油', (run.fuel || 0) - snap.fuel, (d) => `${d > 0 ? '+' : ''}${d}L`);
  pushNumDelta('口粮', (run.food || 0) - snap.food, (d) => `${d > 0 ? '+' : ''}${d}天`);
  pushNumDelta('废铁', (run.scrap || 0) - snap.scrap);
  pushNumDelta('药品', (run.med || 0) - snap.med);
  pushNumDelta('车甲', (run.armor || 0) - snap.armor);
  // 士气封顶 100：文案写的是名义加成，这里标出实际到账并注明已满，避免玩家以为结算错了
  pushNumDelta((run.morale || 0) >= 100 ? '士气（已满）' : '士气', (run.morale || 0) - snap.morale);
  pushNumDelta('里程', (run.km || 0) - snap.km, (d) => `${d > 0 ? '+' : ''}${d}km`);
  pushNumDelta('筹备时间', (run.hoursLeft || 0) - snap.hoursLeft, (d) => `${d > 0 ? '+' : ''}${d}h`);
  pushNumDelta('黄金', (run.goldLoot || 0) - snap.goldLoot);
  pushNumDelta('变异晶核', (run.bioCrystals || 0) - snap.bioCrystals);
  pushNumDelta('军工芯片', (run.techChips || 0) - snap.techChips);
  pushNumDelta('空投钥匙', deltaSupply);
  pushNumDelta('绝密黑盒', deltaBB);
  pushNumDelta('蓝图积分', (meta?.blueprintPts || 0) - snap.bp);
  pushNumDelta('永久战力', (run.shopBuffs?.attack || 0) - snap.shopAtk);
  pushNumDelta('护甲上限', (run.shopBuffs?.maxArmor || 0) - snap.shopArm);
  pushNumDelta('永久保暖', (run.shopBuffs?.warmth || 0) - snap.shopWarm, (d) => `${d > 0 ? '+' : ''}${d}℃`);

  const newCrew = (run.crew || []).filter((c) => !snap.crewIds.includes(c.id));
  for (const nc of newCrew) deltas.push({ label: '专家入队', amountText: nc.name, kind: 'gain' });
  for (const it of TACTICAL_ITEMS) {
    const diff = (run.items?.[it.id] || 0) - (snap.itemCounts[it.id] || 0);
    if (diff !== 0) deltas.push({ label: it.name, amountText: diff > 0 ? `+${diff}` : `${diff}`, kind: diff > 0 ? 'gain' : 'loss' });
  }
  const repNames = { caravan: '商盟声望', military: '军工声望', survivor: '幸存者声望', syndicate: '黑市声望' };
  for (const [fk, fn] of Object.entries(repNames)) {
    const diff = (run.rep?.[fk] || 0) - (snap.rep[fk] || 0);
    if (diff !== 0) deltas.push({ label: fn, amountText: diff > 0 ? `+${diff}` : `${diff}`, kind: diff > 0 ? 'gain' : 'loss' });
  }
  if ((run.intel ? run.intel.size : 0) > snap.intelCount) {
    deltas.push({ label: '黑匣情报', amountText: `+${run.intel.size - snap.intelCount}`, kind: 'info' });
  }
  if (!snap.hasWeatherTruth && run.hasWeatherTruth) {
    deltas.push({ label: '气象武器铁证', amountText: '已掌握', kind: 'info' });
  }
  if ((run.grudges || []).length > snap.grudgeCount) {
    deltas.push({ label: '恩怨簿', amountText: `+${run.grudges.length - snap.grudgeCount}`, kind: 'info' });
  }

  checkMilestoneUnlocks(meta);
  checkAchievements(run, meta);
  checkDefeat(run, meta);
  syncMetaFromRun(run, meta);

  // 主线「冷核」和支线每一幕自己写了频道里别的锚点怎么议论，这里只给旧故事链补通用喊话
  if (ev.isStoryArc && run.phase !== 'ended' && ev.arcId !== 'arc_main' && ev.arcId !== 'arc_side') {
    const hl = `推进了长线大世界剧情【${ev.title}】！`;
    recordWorldEvent(run, hl, 'story_arc');
    pushReactiveBanterThread(run, meta, hl, 'story_arc', getVehicleDisplay(run).shortName, computeVehicleStats(run, meta));
  }

  const outcome = (!run.activeCombat && run.phase !== 'ended')
    ? {
        title: ev.title,
        choiceLabel: choice.label,
        banner: ev.banner || SCENE_ASSETS.prepGarage,
        text,
        deltas,
      }
    : null;
  run.lastEventOutcome = outcome;

  return { ok: true, text, deltas, outcome };
}

export function clearEventOutcome(run) {
  if (run) run.lastEventOutcome = null;
}

// 终极防卡死兜底：若任意事件因资源归零导致全部选项不可用，允许安全脱离！
export function dismissPendingEvent(run) {
  const ev = run?.pendingEvent;
  if (!ev) return { ok: false, msg: '当前无待处理事件' };
  const hasAnyValid = (ev.choices || []).some((c) => {
    if (c.costCash && run.cash < c.costCash) return false;
    if (c.check && !c.check(run)) return false;
    return true;
  });
  if (hasAnyValid) return { ok: false, msg: '当前仍有可选决策，请做出选择' };
  run.pendingEvent = null;
  run.armedItemId = null;
  const text = `资源或条件不足，你权衡利弊后选择暂时脱离【${ev.title}】，保存实力继续前行。`;
  run.lastResultText = text;
  run.lastEventOutcome = {
    title: ev.title,
    choiceLabel: '资源不足 · 暂且撤离',
    banner: ev.banner || SCENE_ASSETS.prepGarage,
    text,
    deltas: [{ label: '安全脱离', amountText: '无损失', kind: 'info' }],
  };
  pushLog(run, text);
  return { ok: true, text };
}

// 濒死回溯 / 备用电池复活能拉回多少车甲：灾变每高一级少 3%，最低 30%。
// 低难度照样救命；高灾变不能靠多条命硬闯，还得靠车和养成。
export function revivePct(run, base) {
  return Math.max(0.3, base - 0.03 * (run?.ascension || 0));
}

export function checkDefeat(run, meta) {
  if (run.phase === 'ended') return true;
  if (run.armor <= 0 || run.morale <= 0) {
    if (run.chronoRevivesLeft > 0) {
      const stats = computeVehicleStats(run, meta);
      run.chronoRevivesLeft -= 1;
      const pct = revivePct(run, 0.75);
      run.armor = Math.round(stats.maxArmor * pct);
      run.morale = Math.max(70, run.morale);
      run.fuel = Math.max(25, run.fuel);
      if (run.fingerId === 'chrono' && run.fingerLevel >= 2) run.geneBonus += 30;
      const msg = `【时间锚点表倒转！】濒死瞬间指针逆行三分钟，车甲恢复至 ${Math.round(pct * 100)}%（剩余免费回溯 ${run.chronoRevivesLeft} 次）${(run.ascension || 0) > 0 ? '。灾变越深，时间越不稳，能拉回的越少' : ''}！`;
      run.lastResultText = msg;
      pushLog(run, msg);
      return false;
    }
    finishRun(run, meta, false);
    return true;
  }
  return false;
}

export function reviveRun(run, meta) {
  if (run.phase !== 'ended' || run.ending?.victory || run.reviveUsed) return false;
  const stats = computeVehicleStats(run, meta);
  run.reviveUsed = true;
  run.phase = 'highway';
  run.ending = null;
  run.armor = Math.max(50, Math.round(stats.maxArmor * revivePct(run, 0.65)));
  run.morale = Math.max(65, run.morale);
  run.fuel = Math.max(28, run.fuel);
  run.food = Math.max(5, run.food);
  run.lastResultText = '紧急备用核电池点火成功！车甲与暖气瞬间拉回安全线，重返末日公路！';
  pushLog(run, '[绝境重启] 备用电源点火，重返末日公路。');
  return true;
}

// v4.0 通关 1000km 赤道方舟后，可一键开启「无尽极夜远征 (1000km → ∞)」！
export function enterEndlessMode(run, meta) {
  if (run.phase !== 'ended' || !run.ending?.victory || run.endlessMode) {
    return { ok: false, msg: '仅限首次通关 1000km 赤道方舟时开启无尽极夜远征' };
  }
  const stats = computeVehicleStats(run, meta);
  run.endlessMode = true;
  run.endlessRing = 0;
  run.phase = 'highway';
  run.ending = null;
  run.armor = stats.maxArmor;
  run.fuel = Math.min(stats.maxFuel + 120, run.fuel + 45);
  run.food += 10;
  run.morale = 100;
  run.lastResultText = '你婉拒了安稳的方舟席位，轰鸣冲破赤道巨门驶入【无尽极夜深渊】！每推进 250km 将遭遇更恐怖的深渊环带霸主，争夺全服最高里程纪录与海量蓝图积分！';
  pushLog(run, '[无尽远征] 冲破 1000km 赤道方舟，正式开启无尽极夜远征！');
  return { ok: true, msg: run.lastResultText };
}

function resolveEndingDescriptor(run, victory, meta, legacyOnly = false) {
  if (victory && !run.endlessMode && !legacyOnly) {
    const story = resolveStoryEnding(run, meta);
    if (story) return story;
  }
  if (victory || run.endlessMode) {
    const endlessNote = run.endlessMode ? `（无尽极夜远征最终挺进至 ${run.km}km · 深渊第 ${run.endlessRing} 环带！）` : '';
    if (run.hasWeatherTruth) return { id: 'end_ark_truth', title: '真结局 · 拆穿气象阴谋的新世之主', grade: 'S+', desc: `第 ${run.day} 天，你携血雾观测塔的气象武器铁证与停机密钥轰鸣驶入南方赤道方舟！高空冷核幕后黑手被当众拉下神坛，你成为重启人类春天的真正缔造者！${endlessNote}` };
    if ((run.rep?.military || 0) >= 60) return { id: 'end_ark_military', title: '铁血元帅 · 旧世军工总司令', grade: 'S+', desc: `第 ${run.day} 天，旧世军工残部全军列阵鸣炮相迎！你凭借无可匹敌的战功接管了赤道方舟防卫总署，成为极寒纪元最高军事统帅！${endlessNote}` };
    if ((run.rep?.caravan || 0) >= 60) return { id: 'end_ark_merchant', title: '冰原巨贾 · 北方铁道商盟大亨', grade: 'S', desc: `第 ${run.day} 天，北方铁道商盟为你铺开十里商路红毯！从前七天超市扫货到执掌全冰原贸易命脉，你书写了末日最辉煌的商业神话！${endlessNote}` };
    if (run.trailers.length >= 3) return { id: 'end_ark_train', title: '钢铁长龙 · 赤道方舟执政官', grade: 'S', desc: `第 ${run.day} 天，你的 ${run.trailers.length} 节陆地公路列车碾碎最后一道冰墙驶入赤道巨门！方舟议会全体起立致敬，推举你为新纪元陆地总督。${endlessNote}` };
    if (run.carId === 'supercar') return { id: 'end_ark_supercar', title: '极速神话 · 暴雪超跑传奇', grade: 'S', desc: `第 ${run.day} 天，你驾驶爆改宽体兰博超跑撕裂千公里风雪冲进赤道方舟！荒野电台从此流传着“零下七十度超跑漂移”的不朽传说。${endlessNote}` };
    if ((run.humanity || 0) >= 4 || (run.rep?.survivor || 0) >= 60) return { id: 'end_ark_saint', title: '寒夜灯塔 · 幸存者庇护圣人', grade: 'S', desc: `第 ${run.day} 天，无数沿途被你救下的难民与专家随你车队一同穿过赤道大门，你的车灯成了整个极寒纪元的希望象征。${endlessNote}` };
    if ((run.tyrantScore || 0) >= 2 || run.pvpWins >= 3) return { id: 'end_ark_tyrant', title: '铁血军阀 · 公路收税霸主', grade: 'S', desc: `第 ${run.day} 天，沿途所有掠夺者车队早已被你碾成废铁。你用绝对火力接管了赤道方舟外围防线，令整片冰原臣服。${endlessNote}` };
    return { id: 'end_ark_solo', title: '孤胆破冰 · 幸存者传奇', grade: 'A', desc: `第 ${run.day} 天，你靠着顽强意志与精准囤货熬过千公里风雪，成为第一批抵达赤道一号热能方舟的活传奇。${endlessNote}` };
  }
  if (run.morale <= 0) {
    return { id: 'end_dead_mutiny', title: '众叛亲离 · 雪夜夺车惨案', grade: 'C', desc: `断粮与酷寒击穿了心理底线，车队在 ${run.km}km 处的风雪夜彻底崩溃。失去意识前，你死死按下黑匣子回传键……` };
  }
  const z = getZoneForKm(run.km);
  const map = {
    z1_city:  { id: 'end_dead_city',   title: '折戟死城 · 冻僵的高架桥', grade: 'C' },
    z2_bridge:{ id: 'end_dead_bridge', title: '血染冰桥 · 倒在掠夺者炮口', grade: 'B' },
    z3_acid:  { id: 'end_dead_acid',   title: '蚀骨酸雪 · 熔穿的底盘', grade: 'B' },
    z4_blood: { id: 'end_dead_blood',  title: '迷失血雾 · 冻土幽灵车', grade: 'A' },
    z5_gate:  { id: 'end_dead_gate',   title: '咫尺天涯 · 倒在方舟灯火前', grade: 'A' },
  };
  const pick = map[z.id] || map.z1_city;
  return { ...pick, desc: `第 ${run.day} 天，你的座驾在 ${z.name}（${run.km}km 处）彻底报废。零下极寒涌入车厢，但行车黑匣子已把本局全部托管信托与黄金凭证传回七天前！` };
}

function finishRun(run, meta, victory) {
  run.phase = 'ended';
  run.pendingEvent = null;
  const alreadySettledOnce = !!run.settledBaseVictory;
  if (!alreadySettledOnce) meta.runs += 1;
  meta.bestKm = Math.max(meta.bestKm, run.km);
  meta.bestDay = Math.max(meta.bestDay, run.day);
  if (victory && (meta.bestSpeedrunDays === 0 || run.day < meta.bestSpeedrunDays)) {
    meta.bestSpeedrunDays = run.day;
  }

  const asc = runAscConfig(run);
  let unlockedNextAsc = false;
  if (!alreadySettledOnce) noteGrit(meta, run, victory);
  if (victory) {
    run.settledBaseVictory = true;
    if ((run.ascension || 0) > (meta.bestAscensionCleared ?? -1)) {
      meta.bestAscensionCleared = run.ascension || 0;
    }
    if ((run.ascension || 0) >= (meta.maxAscensionUnlocked || 0)) {
      meta.maxAscensionUnlocked = (meta.maxAscensionUnlocked || 0) + 1;
      unlockedNextAsc = true;
    }
  }

  const descObj = resolveEndingDescriptor(run, victory, meta);
  if (!victory) {
    const note = storyDeathNote(run);
    if (note) descObj.desc = `${descObj.desc}\n${note}`;
    meta.lastDeath = deathRecord(run);
  }
  if (!meta.unlockedEndings.includes(descObj.id)) meta.unlockedEndings.push(descObj.id);
  // 主线结局之外，这一局符合的旧结局作为「称号」一并解锁，图鉴里照样能集齐
  if (String(descObj.id).startsWith('end_story_')) {
    const legacy = resolveEndingDescriptor(run, victory, meta, true);
    descObj.legacyTitle = legacy.title;
    if (!meta.unlockedEndings.includes(legacy.id)) meta.unlockedEndings.push(legacy.id);
  }

  const origin = ORIGINS.find((o) => o.id === run.originId);
  const appraiserMult = run.fingerId === 'appraiser' && run.fingerLevel >= 3 ? 0.35 : 0;
  const techYield = getTechLevel(meta, 'tc_trust_yield') * 0.14;
  const mult = 1 + (origin?.inheritanceBonus || 0) + (meta.heirlooms?.hl_gold_sense || 0) * 0.15 + appraiserMult + techYield;
  const chronoMult = run.fingerId === 'chrono' && run.fingerLevel >= 5 ? 1.5 : 1;
  const karmaMult = run.fingerId === 'karma_eye' ? 1.8 : 1;
  const goldVal = (run.rep?.syndicate || 0) >= 60 ? Math.round(2800 * 1.3) : 2800;

  const extraKm = alreadySettledOnce ? Math.max(0, run.km - TARGET_SANCTUARY_KM) : run.km;
  const rawCash = (alreadySettledOnce ? 0 : 12000) + extraKm * 65 + (run.goldLoot || 0) * goldVal + (victory && !alreadySettledOnce ? 60000 : 0);
  const rewardInheritanceCash = Math.round(rawCash * mult * chronoMult * karmaMult * asc.rewardMult);
  const trustSettled = Math.round((run.pendingVaultDeposit || 0) * (1 + techYield));
  run.pendingVaultDeposit = 0;

  const rewardDiamonds = Math.round(((alreadySettledOnce ? 0 : 18) + Math.floor(extraKm / 35) + (victory && !alreadySettledOnce ? 65 : 0)) * karmaMult * Math.sqrt(asc.rewardMult));
  const rewardReincarnationPts = Math.round(((alreadySettledOnce ? 0 : 1) + Math.floor(extraKm / 140) + (victory && !alreadySettledOnce ? 4 : 0)) * chronoMult * Math.sqrt(asc.rewardMult));
  const rewardBlueprintPts = Math.round((Math.floor(extraKm / 200) + (victory && !alreadySettledOnce ? asc.bpBonus : 0) + Math.floor((run.monsterKills || 0) / 3)) * Math.sqrt(asc.rewardMult));
  const rewardSupplyKeys = (alreadySettledOnce ? 0 : 1) + Math.floor(extraKm / 180) + (victory && !alreadySettledOnce ? 3 : 0) + (meta.heirlooms?.hl_key_vault || 0) + (run.fingerId === 'blackbox' && run.fingerLevel >= 2 ? 1 : 0);
  const rewardBlackboxKeys = (victory && !alreadySettledOnce) || extraKm >= 420 ? 1 : 0;

  meta.vaultCash = (meta.vaultCash || 0) + trustSettled + rewardInheritanceCash;
  meta.diamonds = (meta.diamonds || 0) + rewardDiamonds;
  meta.reincarnationPts = (meta.reincarnationPts || 0) + rewardReincarnationPts;
  meta.blueprintPts = (meta.blueprintPts || 0) + rewardBlueprintPts;
  const masteryUps = gainMasteryXp(meta, run, extraKm);
  recordRunForBoards(meta, run, { victory, km: extraKm });
  const newTitles = grantMilestoneTitles(meta);
  meta.supplyKeys += rewardSupplyKeys;
  meta.blackboxKeys += rewardBlackboxKeys;
  // 物资券：抽四个物资箱用
  const rewardTickets = alreadySettledOnce ? Math.floor(extraKm / 300) : 1 + Math.floor(extraKm / 250) + (victory ? 2 : 0);
  ensureHeroMeta(meta);
  meta.tickets += rewardTickets;

  run.ending = {
    ...descObj,
    victory: victory || run.endlessMode,
    canEnterEndless: victory && !run.endlessMode,
    unlockedNextAsc,
    newMaxAsc: meta.maxAscensionUnlocked,
    trustSettled,
    rewardInheritanceCash,
    rewardDiamonds,
    rewardReincarnationPts,
    rewardBlueprintPts,
    rewardSupplyKeys,
    rewardBlackboxKeys,
    rewardTickets,
    masteryUps,
    masteryLv: meta.masteryLv || 0,
    newTitles,
    doubled: false,
  };

  checkMilestoneUnlocks(meta);
  checkAchievements(run, meta);
  syncMetaFromRun(run, meta);
}

export function doubleEndingRewards(run, meta) {
  if (run.phase !== 'ended' || !run.ending || run.ending.doubled) return false;
  run.ending.doubled = true;
  meta.vaultCash = (meta.vaultCash || 0) + run.ending.rewardInheritanceCash;
  meta.diamonds = (meta.diamonds || 0) + (run.ending.rewardDiamonds || 0);
  meta.reincarnationPts = (meta.reincarnationPts || 0) + run.ending.rewardReincarnationPts;
  meta.supplyKeys += run.ending.rewardSupplyKeys;
  meta.blackboxKeys += run.ending.rewardBlackboxKeys;
  return true;
}

function syncMetaFromRun(run, meta) {
  meta.bestKm = Math.max(meta.bestKm, run.km);
  meta.bestDay = Math.max(meta.bestDay, run.day);
  for (const code of run.intel) {
    if (!meta.intel.includes(code)) meta.intel.push(code);
  }
}

function pushLog(run, line) {
  run.logs.unshift(line);
  if (run.logs.length > 50) run.logs.length = 50;
}

export function rollGacha(meta, poolId, count = 1) {
  const pool = GACHA_POOLS[poolId];
  if (!pool) return { ok: false, msg: '无效卡池' };
  const keyField = pool.keyType === 'blackboxKey' ? 'blackboxKeys' : 'supplyKeys';
  if ((meta[keyField] || 0) < count) return { ok: false, msg: `钥匙不足（需要 ${count} 把，当前 ${meta[keyField] || 0} 把）` };
  meta[keyField] -= count;
  const results = [];
  for (let i = 0; i < count; i++) results.push(rollSingle(meta, pool));
  return { ok: true, results };
}

function rollSingle(meta, pool) {
  const isBB = pool.id === 'blackbox';
  const pKey = isBB ? 'blackboxPurple' : 'supplyPurple';
  const gKey = isBB ? 'blackboxGold' : 'supplyGold';

  meta.pity[pKey] = (meta.pity[pKey] || 0) + 1;
  meta.pity[gKey] = (meta.pity[gKey] || 0) + 1;

  let rarity = 'blue';
  if (meta.pity[gKey] >= pool.hardPityGold) rarity = isBB ? 'red' : (Math.random() < 0.25 ? 'red' : 'gold');
  else if (meta.pity[pKey] >= pool.softPityPurple) rarity = rollRarityFromTable(pool.rates, true);
  else rarity = rollRarityFromTable(pool.rates, false);

  if (rarity === 'gold' || rarity === 'red') { meta.pity[gKey] = 0; meta.pity[pKey] = 0; }
  else if (rarity === 'purple') { meta.pity[pKey] = 0; }

  return grantGachaDrop(meta, pool.id, rarity);
}

function rollRarityFromTable(rates, minPurple) {
  const r = Math.random();
  let acc = 0;
  for (const item of rates) {
    acc += item.prob;
    if (r <= acc) return minPurple && item.rarity === 'blue' ? 'purple' : item.rarity;
  }
  return minPurple ? 'purple' : rates[rates.length - 1].rarity;
}

function grantGachaDrop(meta, poolId, rarity) {
  if (poolId === 'blackbox' && rarity === 'red') {
    const redFingers = GOLDEN_FINGERS.filter((f) => f.rarity === 'red');
    const pick = redFingers[Math.floor(Math.random() * redFingers.length)];
    const curLv = meta.fingerLevels[pick.id] || 0;
    if (curLv === 0) {
      meta.fingerLevels[pick.id] = 1;
      return { rarity: 'red', type: 'finger', id: pick.id, name: `神话金手指 · ${pick.name}`, isNew: true, detail: pick.tagline };
    }
    if (curLv < 5) {
      meta.fingerLevels[pick.id] = curLv + 1;
      return { rarity: 'red', type: 'finger', id: pick.id, name: `金手指升阶 · ${pick.name}`, isNew: false, detail: `升阶至 Lv.${curLv + 1}！` };
    }
    meta.supplyKeys += 3;
    return { rarity: 'red', type: 'keys', name: '满阶折算 · 空投钥匙 ×3', isNew: false, detail: '已满阶，返还 3 把空投钥匙' };
  }

  const candidates = TRAILER_CATALOG.filter((t) => t.rarity === rarity);
  const fallbackPool = candidates.length > 0 ? candidates : TRAILER_CATALOG;
  const pick = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
  const curStar = meta.trailerBlueprints[pick.id] || 0;
  if (curStar === 0) {
    meta.trailerBlueprints[pick.id] = 1;
    return { rarity: pick.rarity, type: 'trailer', id: pick.id, imageUrl: pick.imageUrl, name: `${pick.name} 蓝图`, isNew: true, detail: `解锁 1星 车厢蓝图：${pick.desc}` };
  }
  meta.trailerShards[pick.id] = (meta.trailerShards[pick.id] || 0) + 1;
  const need = curStar * 2;
  if (meta.trailerShards[pick.id] >= need && curStar < 5) {
    meta.trailerShards[pick.id] -= need;
    meta.trailerBlueprints[pick.id] = curStar + 1;
    return { rarity: pick.rarity, type: 'trailer', id: pick.id, imageUrl: pick.imageUrl, name: `${pick.name} 升星`, isNew: false, detail: `升至 ${curStar + 1}星！全属性 +18%！` };
  }
  return { rarity: pick.rarity, type: 'trailer', id: pick.id, imageUrl: pick.imageUrl, name: `${pick.name} 碎片`, isNew: false, detail: `碎片进度 ${meta.trailerShards[pick.id]}/${need}（满自动升 ${curStar + 1}星）` };
}


// ==========================================
// v10.0 大世界编年史 × 全阶段全球短波聊天 × 深度 NPC 对话 × 极寒五大副本引擎
// ==========================================
export function getWorldStageKey(run) {
  if (!run) return 'prep_early';
  if (run.phase === 'prep') return (run.day || 1) >= 4 ? 'prep_panic' : 'prep_early';
  const km = run.km || 0;
  if (km >= 820) return 'zone5';
  if (km >= 600) return 'zone4';
  if (km >= 380) return 'zone3';
  if (km >= 180) return 'zone2';
  return 'zone1';
}

export function getWorldChronicleState(run, meta) {
  const curDay = run?.day || 1;
  const bestDay = Math.max(curDay, meta?.bestDay || 0);
  const chapters = WORLD_CHRONICLE.map((ch) => ({
    ...ch,
    unlocked: bestDay >= ch.minDay || (ch.phase === 'highway' && run?.phase === 'highway' && curDay >= ch.minDay),
    isCurrent: false,
  }));
  let currentIdx = 0;
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (curDay >= chapters[i].minDay) { currentIdx = i; break; }
  }
  if (chapters[currentIdx]) chapters[currentIdx].isCurrent = true;
  return {
    chapters,
    currentChapter: chapters[currentIdx] || chapters[0],
    unlockedCount: chapters.filter((c) => c.unlocked).length,
    totalCount: chapters.length,
  };
}

export function refreshGlobalChat(run, meta) {
  if (!run) return [];
  if (!Array.isArray(run.globalChat)) run.globalChat = [];
  if (!Array.isArray(run.chatClaimedIds)) run.chatClaimedIds = [];

  const stageKey = getWorldStageKey(run);
  const disp = getVehicleDisplay(run);
  const timeTag = run.phase === 'prep' ? `第${run.day}天·余${run.hoursLeft}h` : `第${run.day}天·${run.km}km`;

  if (run.chatStageKey !== stageKey) {
    run.chatStageKey = stageKey;
    const pool = GLOBAL_CHAT_STAGES[stageKey] || GLOBAL_CHAT_STAGES.zone1;
    for (const m of pool) {
      run.globalChat.unshift({
        id: `gc_${stageKey}_${m.sender}_${run.globalChat.length}`,
        sender: m.sender,
        tag: m.tag,
        text: m.text,
        timeTag,
        isPlayer: false,
      });
    }
    // 注入一条实时点名玩家当前座驾/战绩的动态频道消息！
    const reactiveText = run.phase === 'prep'
      ? `刚在城西看见个狠人全款提了台【${disp.shortName}】，还在满城扫牛肉和防冻柴油，真要变天了？`
      : `【实时目击】有人在 ${run.km}km 附近看见一台【${disp.name}】${run.trailers.length > 0 ? `拖着 ${run.trailers.length} 节重装车厢` : ''}碾碎暴雪狂飙过去！战力爆表！`;
    run.globalChat.unshift({
      id: `gc_react_${stageKey}_${Date.now()}`,
      sender: '短波路况观察员',
      tag: '实时动态',
      text: reactiveText,
      timeTag,
      isPlayer: false,
      highlight: true,
    });
  }

  // 检查当前阶段是否有可互动的全球求助/交易帖
  for (const ip of GLOBAL_CHAT_INTERACTIVE) {
    if (run.chatClaimedIds.includes(ip.id)) continue;
    const phaseOk = ip.phase === run.phase;
    const kmOk = !ip.minKm || (run.km || 0) >= ip.minKm;
    const exists = run.globalChat.some((x) => x.interactiveId === ip.id);
    if (phaseOk && kmOk && !exists) {
      run.globalChat.unshift({
        id: `gci_msg_${ip.id}`,
        sender: ip.sender,
        tag: ip.tag,
        text: ip.text,
        timeTag,
        interactiveId: ip.id,
        btnLabel: ip.btnLabel,
      });
    }
  }

  if (run.globalChat.length > 40) run.globalChat = run.globalChat.slice(0, 40);
  return run.globalChat;
}

export function interactGlobalChatPost(run, meta, interactiveId) {
  if (!run) return { ok: false, msg: '无进行中对局' };
  const ip = GLOBAL_CHAT_INTERACTIVE.find((x) => x.id === interactiveId);
  if (!ip) return { ok: false, msg: '该频道消息已过期' };
  if (!Array.isArray(run.chatClaimedIds)) run.chatClaimedIds = [];
  if (run.chatClaimedIds.includes(interactiveId)) return { ok: false, msg: '你已经响应过该频道委托' };

  const curVal = Number(run[ip.costType] || 0);
  const costLabels = { cash: '现金', fuel: '柴油', scrap: '废铁', goldLoot: '黄金', techChips: '军工芯片' };
  if (curVal < ip.cost) {
    return { ok: false, msg: `${costLabels[ip.costType] || ip.costType}不足（需 ${ip.cost}，当前 ${curVal}）` };
  }

  run[ip.costType] -= ip.cost;
  run.chatClaimedIds.push(interactiveId);
  const rw = ip.reward || {};
  if (rw.food) run.food += rw.food;
  if (rw.fuel) run.fuel += rw.fuel;
  if (rw.scrap) run.scrap += rw.scrap;
  if (rw.goldLoot) run.goldLoot += rw.goldLoot;
  if (rw.bioCrystals) run.bioCrystals = (run.bioCrystals || 0) + rw.bioCrystals;
  if (rw.techChips) run.techChips = (run.techChips || 0) + rw.techChips;
  if (rw.morale) run.morale = Math.min(100, run.morale + rw.morale);
  if (rw.supplyKeys) meta.supplyKeys += rw.supplyKeys;
  if (rw.blackboxKeys) meta.blackboxKeys += rw.blackboxKeys;
  if (rw.item) run.items[rw.item.id] = (run.items[rw.item.id] || 0) + rw.item.qty;
  if (rw.intel) {
    run.intel.add(rw.intel);
    if (!meta.intel.includes(rw.intel)) meta.intel.push(rw.intel);
  }
  if (rw.repSurvivor) run.rep.survivor = Math.min(100, (run.rep.survivor || 0) + rw.repSurvivor);
  if (rw.repCaravan) run.rep.caravan = Math.min(100, (run.rep.caravan || 0) + rw.repCaravan);
  if (rw.repSyndicate) run.rep.syndicate = Math.min(100, (run.rep.syndicate || 0) + rw.repSyndicate);
  if (rw.repMilitary) run.rep.military = Math.min(100, (run.rep.military || 0) + rw.repMilitary);

  const timeTag = run.phase === 'prep' ? `第${run.day}天` : `第${run.day}天·${run.km}km`;
  run.globalChat.unshift({
    id: `gci_reply_${Date.now()}`,
    sender: '你（车载电台）',
    tag: '已响应',
    text: `已接单响应【${ip.sender}】：${ip.resultText}`,
    timeTag,
    isPlayer: true,
  });
  run.lastResultText = ip.resultText;
  pushLog(run, `[全球频道] ${ip.resultText}`);
  return { ok: true, msg: ip.resultText };
}

export function sendGlobalChatAction(run, meta, actionType) {
  if (!run) return { ok: false, msg: '无进行中对局' };
  if (!Array.isArray(run.chatUsedActions)) run.chatUsedActions = [];
  const dailyKey = `${actionType}_d${run.day}`;
  if (run.chatUsedActions.includes(dailyKey)) {
    return { ok: false, msg: '今日已发送过同类广播，明天再来或推进路段刷新！' };
  }

  const disp = getVehicleDisplay(run);
  const stats = computeVehicleStats(run, meta);
  const timeTag = run.phase === 'prep' ? `第${run.day}天` : `第${run.day}天·${run.km}km`;
  let myText = '';
  let replySender = '';
  let replyText = '';
  let toastMsg = '';

  if (actionType === 'flex_car') {
    myText = `晒一下我的座驾：【${disp.name}】（战力 ${stats.combatPower}，车厢 ${run.trailers.length} 节）！有没有同路车队？`;
    const isStarter = ['bicycle', 'ebike', 'tricycle'].includes(run.carId);
    replySender = isStarter ? '老王的武装五菱' : '北境孤狼';
    replyText = isStarter
      ? `卧槽？！大哥你真骑【${disp.shortName}】在极寒里硬刚啊？佩服佩服，祝你早日进 4S 店或爆改觉醒！`
      : `好家伙！【${disp.name}】战力都干到 ${stats.combatPower} 了！全频大佬求带冲赤道方舟！`;
    run.morale = Math.min(100, run.morale + 6);
    toastMsg = '全球频道晒车引发热议！车队士气 +6！';
  } else if (actionType === 'sos_broadcast') {
    myText = `【路况共享】目前在 ${run.phase === 'prep' ? '市区抢购前线' : `${stats.zone.short} ${run.km}km`}，前方温度 ${stats.outsideTemp}℃，大家注意装柴暖避开低趴托底！`;
    replySender = '自由幸存者·林清';
    replyText = '感谢兄弟分享实时路况！沿途幸存者都记下你的车牌号了，顺路给你留了点热干粮！';
    run.rep.survivor = Math.min(100, (run.rep.survivor || 0) + 5);
    run.morale = Math.min(100, run.morale + 5);
    run.food += 1;
    toastMsg = '共享路况获全服点赞！幸存者声望 +5、口粮 +1、士气 +5！';
  } else if (actionType === 'buy_rumor') {
    if ((run.goldLoot || 0) < 1) return { ok: false, msg: '向暗网购买绝密情报需要 1 块末日黄金' };
    run.goldLoot -= 1;
    myText = '【暗网悬赏】出 1 块足金，求购前方防空洞/拍卖会/气象塔的真实密码或军工物资坐标！';
    replySender = '黑市鸦爷';
    const codes = ['bunker_0714', 'auction_scam', 'tower_9901'];
    const missing = codes.find((c) => !run.intel.has(c));
    if (missing) {
      run.intel.add(missing);
      if (!meta.intel.includes(missing)) meta.intel.push(missing);
      const codeNames = { bunker_0714: '0714军工防空洞密码', auction_scam: '酸雨黑市二楼拍卖托儿暗号', tower_9901: '9901血雾实验塔门禁密钥' };
      replyText = `爽快！已私发绝密档案【${codeNames[missing]}】，永久写入你的黑匣子！`;
      toastMsg = `购得绝密黑匣情报【${codeNames[missing]}】！`;
    } else {
      run.techChips = (run.techChips || 0) + 1;
      run.scrap += 16;
      replyText = '三大绝密你全有了！那这 1 块黄金折算成 1 枚走私军工芯片 + 16 废铁给你送过去！';
      toastMsg = '情报已全齐，鸦爷改赠军工芯片 +1、废铁 +16！';
    }
  } else {
    return { ok: false, msg: '未知广播类型' };
  }

  run.chatUsedActions.push(dailyKey);
  run.globalChat.unshift({ id: `gc_me_${Date.now()}`, sender: '你（车载电台）', tag: '已发送', text: myText, timeTag, isPlayer: true });
  run.globalChat.unshift({ id: `gc_re_${Date.now() + 1}`, sender: replySender, tag: '即时回复', text: replyText, timeTag, isPlayer: false, highlight: true });
  run.lastResultText = toastMsg;
  pushLog(run, `[全球频道] ${toastMsg}`);
  return { ok: true, msg: toastMsg };
}

// 深度 NPC 对话系统（7 大世界首领/学者/车神 + 5 位车组专家 = 12 位深度 NPC，支持自由输入聊天！）
export function sendGlobalChatMessage(run, meta, text) {
  return sendGlobalFreeText(run, meta, text, getVehicleDisplay(run), computeVehicleStats(run, meta));
}

export function sendNpcChatMessage(run, meta, npcId, text) {
  return sendNpcFreeText(run, meta, npcId, text, getVehicleDisplay(run), computeVehicleStats(run, meta));
}

export function getNpcConversation(run, meta, npcId) {
  const stageKey = getWorldStageKey(run);
  const stageShort = stageKey.startsWith('prep') ? 'prep' : stageKey;
  const used = Array.isArray(run?.npcTopicsUsed) ? run.npcTopicsUsed : [];
  const chatLog = Array.isArray(run?.npcChatLogs?.[npcId]) ? run.npcChatLogs[npcId] : [];

  const leader = ALL_WORLD_NPCS.find((l) => l.id === npcId);
  if (leader) {
    const repVal = run?.rep?.[leader.factionId] || 0;
    const latestEv = run?.recentWorldEvents?.[0]?.text || '';
    const baseGreet = leader.stageGreetings[stageShort] || leader.stageGreetings.zone1;
    const greeting = latestEv ? `${baseGreet}（听说你刚「${latestEv.slice(0, 26)}」，干得漂亮！）` : baseGreet;
    return {
      id: leader.id,
      name: leader.name,
      role: leader.role,
      portrait: leader.portrait,
      badge: `声望 ${repVal}`,
      greeting,
      chatLog,
      topics: leader.topics.map((tp) => {
        const key = `${leader.id}_${tp.id}`;
        const done = used.includes(key);
        let reqFail = '';
        if (tp.reqRep) {
          for (const [fk, need] of Object.entries(tp.reqRep)) {
            if ((run?.rep?.[fk] || 0) < need) reqFail = `需声望 ≥ ${need}`;
          }
        }
        return { ...tp, key, done, reqFail };
      }),
    };
  }

  // 车组专家动态多阶段对话
  const crewDef = CREW_CATALOG.find((c) => c.id === npcId);
  const member = run?.crew?.find((c) => c.id === npcId);
  if (crewDef && member) {
    const wf = run.worldFlags || {};
    let dynamicGreeting = crewDef.lines.normal;
    if (npcId === 'zhou' && wf.xiaohe_saved) dynamicGreeting = '“小禾在后舱睡得可香了！只要咱们车灯不灭，我老周豁出命也给你焊出最硬的钢铁方舟！”';
    else if (npcId === 'shenqiu' && wf.meteor_truth_taken) dynamicGreeting = '“气象塔罪证已经锁进车载加密盘！下一步就是冲进赤道方舟当众撕开议会的伪善面具！”';
    else if (npcId === 'suwan' && wf.bio_symbiote) dynamicGreeting = '“极寒共生血清和全员体征融合得非常稳定，零下七十度也冻不垮我们！”';
    else if (member.bond >= 70) dynamicGreeting = crewDef.lines.highBond;

    const topics = [
      { id: 'crew_stage', label: `聊一聊【${stageShort === 'prep' ? '灾前筹备' : computeVehicleStats(run, meta).zone.short}】的局势与对策`, reward: { morale: 6 }, bondDelta: 8, text: `${crewDef.name}望向窗外风雪：“这一段路最考验车队耐力，保持柴暖不断、打断 Boss 蓄力重击，咱们一定能杀穿！”（好感 +8，士气 +6）` },
      { id: 'crew_craft', label: '请教专属检修/战地技巧（领一份实用补给）', reward: npcId === 'zhou' ? { scrap: 12 } : npcId === 'suwan' ? { med: 1 } : npcId === 'afei' ? { goldLoot: 1 } : { fuel: 10 }, bondDelta: 6, text: `${crewDef.name}利落地帮你整理出一批应急战备物资递到你手里！（好感 +6，获得专属补给！）` },
      { id: 'crew_heart', label: '深夜烤火深聊心事（大幅提升羁绊好感）', reward: { morale: 10 }, bondDelta: 15, text: `炉火噼啪作响，${crewDef.name}敞开心扉讲述了末日前最难忘的往事，车厢里暖意融融。（好感 +15，士气 +10）` },
    ];

    return {
      id: crewDef.id,
      name: crewDef.name,
      role: crewDef.role,
      portrait: crewDef.portrait,
      badge: `好感 ${member.bond}/100`,
      greeting: dynamicGreeting,
      chatLog,
      topics: topics.map((tp) => ({ ...tp, key: `${crewDef.id}_${tp.id}`, done: used.includes(`${crewDef.id}_${tp.id}`), reqFail: '' })),
    };
  }
  return null;
}

export function chooseNpcTopic(run, meta, npcId, topicId) {
  const conv = getNpcConversation(run, meta, npcId);
  if (!conv) return { ok: false, msg: '无法联系该 NPC' };
  const tp = conv.topics.find((t) => t.id === topicId);
  if (!tp) return { ok: false, msg: '无效对话话题' };
  if (tp.done) return { ok: false, msg: '本局已聊过该话题' };
  if (tp.reqFail) return { ok: false, msg: tp.reqFail };

  if (!Array.isArray(run.npcTopicsUsed)) run.npcTopicsUsed = [];
  run.npcTopicsUsed.push(tp.key);

  const rw = tp.reward || {};
  if (rw.scrap) run.scrap += rw.scrap;
  if (rw.fuel) run.fuel += rw.fuel;
  if (rw.food) run.food += rw.food;
  if (rw.med) run.med += rw.med;
  if (rw.morale) run.morale = Math.min(100, run.morale + rw.morale);
  if (rw.goldLoot) run.goldLoot += rw.goldLoot;
  if (rw.techChips) run.techChips = (run.techChips || 0) + rw.techChips;
  if (rw.supplyKeys) meta.supplyKeys += rw.supplyKeys;
  if (rw.blackboxKeys) meta.blackboxKeys += rw.blackboxKeys;
  if (rw.item) run.items[rw.item.id] = (run.items[rw.item.id] || 0) + rw.item.qty;
  if (rw.intel) {
    run.intel.add(rw.intel);
    if (!meta.intel.includes(rw.intel)) meta.intel.push(rw.intel);
  }
  const leader = ALL_WORLD_NPCS.find((l) => l.id === npcId);
  if (leader && tp.repDelta) {
    run.rep[leader.factionId] = Math.min(100, (run.rep[leader.factionId] || 0) + tp.repDelta);
  }
  const member = run.crew.find((c) => c.id === npcId);
  if (member && tp.bondDelta) {
    member.bond = Math.min(100, member.bond + tp.bondDelta);
  }
  if (!run.npcChatLogs) run.npcChatLogs = {};
  if (!Array.isArray(run.npcChatLogs[npcId])) run.npcChatLogs[npcId] = [];
  const timeTag = run.phase === 'prep' ? `第${run.day}天` : `第${run.day}天·${run.km}km`;
  run.npcChatLogs[npcId].push({ sender: '你', text: tp.label, isPlayer: true, timeTag });
  run.npcChatLogs[npcId].push({ sender: conv.name, text: tp.text, isPlayer: false, timeTag });

  run.lastResultText = tp.text;
  pushLog(run, `[深度对话·${conv.name}] ${tp.text}`);
  return { ok: true, text: tp.text };
}

const LEGACY_DNG_MAP = {
  dng_coldchain: 'dng_01',
  dng_bunker0714: 'dng_11',
  dng_acidplant: 'dng_21',
  dng_weathertower: 'dng_31',
  dng_arkzero: 'dng_41',
};

export function findDungeonById(dungeonId) {
  const mapped = LEGACY_DNG_MAP[dungeonId] || dungeonId;
  return DUNGEONS_55.find((d) => d.id === mapped) || DUNGEON_CATALOG.find((d) => d.id === dungeonId) || null;
}

// ==========================================
// 极寒五大深度多层副本引擎（多房间探索 + 情报捷径 + 搜打撤撤离 + 3阶难度！）
// ==========================================
function applyDungeonRewardObj(run, meta, rw, mult = 1, bag = null) {
  const notes = [];
  const addBag = (k, v) => { if (bag) bag[k] = (bag[k] || 0) + v; };
  if (rw.scrap) { const v = Math.round(rw.scrap * mult); run.scrap += v; addBag('废铁', v); notes.push(`废铁+${v}`); }
  if (rw.fuel) { const v = Math.round(rw.fuel * mult); run.fuel += v; addBag('柴油L', v); notes.push(`柴油+${v}L`); }
  if (rw.food) { const v = Math.round(rw.food * mult); run.food += v; addBag('口粮', v); notes.push(`口粮+${v}`); }
  if (rw.med) { const v = Math.max(1, Math.round(rw.med * mult)); run.med = (run.med || 0) + v; addBag('药品', v); notes.push(`药品+${v}`); }
  if (rw.goldLoot) { const v = Math.max(1, Math.round(rw.goldLoot * mult)); run.goldLoot += v; addBag('黄金', v); notes.push(`黄金+${v}`); }
  if (rw.trustCash) { const v = Math.round(rw.trustCash * mult); meta.trustFund = (meta.trustFund || 0) + v; addBag('信托¥', v); notes.push(`开局资金+¥${v.toLocaleString()}`); }
  if (rw.bioCrystals) { const v = Math.max(1, Math.round(rw.bioCrystals * mult)); run.bioCrystals = (run.bioCrystals || 0) + v; addBag('晶核', v); notes.push(`晶核+${v}`); }
  if (rw.techChips) { const v = Math.max(1, Math.round(rw.techChips * mult)); run.techChips = (run.techChips || 0) + v; addBag('芯片', v); notes.push(`芯片+${v}`); }
  if (rw.morale) { run.morale = Math.min(100, run.morale + rw.morale); notes.push(`士气+${rw.morale}`); }
  if (rw.supplyKeys) { const v = Math.max(1, Math.round(rw.supplyKeys * mult)); meta.supplyKeys += v; addBag('空投钥匙', v); notes.push(`空投钥匙+${v}`); }
  if (rw.blackboxKeys) { const v = Math.max(1, Math.round(rw.blackboxKeys * mult)); meta.blackboxKeys += v; addBag('绝密黑盒', v); notes.push(`绝密黑盒+${v}`); }
  if (rw.bp) { const v = Math.max(1, Math.round(rw.bp * mult)); meta.blueprintPts = (meta.blueprintPts || 0) + v; addBag('蓝图积分', v); notes.push(`蓝图积分+${v}`); }
  if (rw.diamonds) { const v = Math.max(5, Math.round(rw.diamonds * mult)); meta.diamonds = (meta.diamonds || 0) + v; addBag('钻石', v); notes.push(`钻石+${v}`); }
  if (rw.item) { run.items[rw.item.id] = (run.items[rw.item.id] || 0) + rw.item.qty; notes.push(`战术弹药×${rw.item.qty}`); }
  if (rw.permAttack) { run.shopBuffs.attack = (run.shopBuffs.attack || 0) + rw.permAttack; notes.push(`永久战力+${rw.permAttack}`); }
  if (rw.permArmor) { run.shopBuffs.maxArmor = (run.shopBuffs.maxArmor || 0) + rw.permArmor; notes.push(`护甲上限+${rw.permArmor}`); }
  if (rw.permHeat) { run.shopBuffs.heat = (run.shopBuffs.heat || 0) + rw.permHeat; notes.push(`永久保暖+${rw.permHeat}`); }
  if (rw.fullHeal) { const st = computeVehicleStats(run, meta); run.armor = st.maxArmor; notes.push('满甲恢复'); }
  if (rw.weatherTruth) { run.hasWeatherTruth = true; run.worldFlags.meteor_truth_taken = true; notes.push('气象武器铁证'); }
  return notes;
}

function completeDungeonRun(run, meta) {
  const ad = run.activeDungeon;
  if (!ad) return;
  const dng = findDungeonById(ad.dungeonId);
  const diff = DUNGEON_DIFFICULTIES.find((x) => x.tier === ad.tier) || DUNGEON_DIFFICULTIES[0];
  if (!dng) { run.activeDungeon = null; return; }

  const clearNotes = applyDungeonRewardObj(run, meta, dng.clearReward, diff.rewardMult, ad.lootBag);
  if (!meta.dungeonClears) meta.dungeonClears = {};
  const prevTier = meta.dungeonClears[dng.id] || 0;
  if (ad.tier > prevTier) {
    meta.dungeonClears[dng.id] = ad.tier;
    if (ad.rawId && ad.rawId !== dng.id) meta.dungeonClears[ad.rawId] = ad.tier;
  }
  meta.totalDungeonClears = (meta.totalDungeonClears || 0) + 1;

  if (ad.tier >= 2 && (!run.pendingRelicChoices || run.pendingRelicChoices.length === 0)) {
    offerRelicDraft(run);
  }

  const deltas = clearNotes.map((n) => ({ label: '通关奖励', amountText: n, kind: 'gain' }));
  const msg = `【副本全破！】成功征服【${dng.name} · ${diff.name}】！关底终极宝箱收获：${clearNotes.join('、')}！${ad.tier < 3 && ad.tier > prevTier ? `已解锁更高难度【${DUNGEON_DIFFICULTIES[ad.tier].name}】！` : ''}`;
  run.activeDungeon = null;
  run.lastResultText = msg;
  run.lastEventOutcome = {
    title: `副本通关 · ${dng.name} (${diff.badge})`,
    choiceLabel: `彻底清剿全部 ${dng.rooms.length} 层并击杀关底 Boss`,
    banner: dng.banner,
    text: msg,
    deltas,
  };
  pushLog(run, msg);
  recordWorldEvent(run, `打通副本【${dng.name} · ${diff.badge}】`, 'dungeon_clear');
  pushReactiveBanterThread(run, meta, `${dng.name} · ${diff.badge}`, 'dungeon_clear', getVehicleDisplay(run).shortName, computeVehicleStats(run, meta));
  checkMilestoneUnlocks(meta);
  checkAchievements(run, meta);
  syncMetaFromRun(run, meta);
}

export function enterDungeon(run, meta, dungeonId, tier = 1) {
  if (!run || run.phase !== 'highway' || run.pendingEvent || run.activeCombat || run.activeDungeon) {
    return { ok: false, msg: '请在公路空闲状态进入极寒副本' };
  }
  const dng = findDungeonById(dungeonId);
  if (!dng) return { ok: false, msg: '未找到该副本' };
  if ((run.km || 0) < dng.zoneReq) return { ok: false, msg: `需行驶至 ${dng.zoneReq}km 对应战区方可解锁该副本` };
  const maxUnlockedTier = Math.min(3, (meta?.dungeonClears?.[dng.id] || 0) + 1);
  if (tier > maxUnlockedTier) return { ok: false, msg: `请先通关「${DUNGEON_DIFFICULTIES[tier - 2]?.name || '普通探索'}」解锁该难度` };
  if (run.fuel < dng.fuelEntry) return { ok: false, msg: `进入副本需要 ${dng.fuelEntry}L 柴油（当前 ${run.fuel}L）` };

  run.fuel -= dng.fuelEntry;
  const diff = DUNGEON_DIFFICULTIES.find((x) => x.tier === tier) || DUNGEON_DIFFICULTIES[0];
  run.activeDungeon = {
    dungeonId: dng.id,
    rawId: dungeonId,
    tier,
    roomIdx: 0,
    lootBag: {},
    waitingCombat: false,
    logs: [`进入【${dng.name} · ${diff.name}】（耗油 ${dng.fuelEntry}L），共 ${dng.rooms.length} 层！`],
  };
  const msg = `车队切入副本【${dng.name} · ${diff.name}】，准备逐层突围！`;
  run.lastResultText = msg;
  pushLog(run, msg);
  return { ok: true, msg };
}

export function resolveDungeonRoom(run, meta, choiceIdx) {
  const ad = run?.activeDungeon;
  if (!ad || ad.waitingCombat) return { ok: false, msg: '当前无待抉择副本房间' };
  const dng = findDungeonById(ad.dungeonId);
  const diff = DUNGEON_DIFFICULTIES.find((x) => x.tier === ad.tier) || DUNGEON_DIFFICULTIES[0];
  const room = dng?.rooms?.[ad.roomIdx];
  const ch = room?.choices?.[choiceIdx];
  if (!ch) return { ok: false, msg: '无效房间操作' };

  if (ch.reqIntel && !run.intel.has(ch.reqIntel)) return { ok: false, msg: '缺少对应黑匣情报/密码，无法走此捷径' };
  if (ch.reqFlag && !run.worldFlags?.[ch.reqFlag]) return { ok: false, msg: '尚未触发对应前序故事链线索' };
  if (ch.reqUpgrade && !run.installedUpgrades.includes(ch.reqUpgrade)) {
    const up = CHASSIS_UPGRADES.find((u) => u.id === ch.reqUpgrade);
    return { ok: false, msg: `需先加装【${up?.name || ch.reqUpgrade}】方可走此改装捷径` };
  }
  if (ch.costFood && run.food < ch.costFood) return { ok: false, msg: `口粮不足 ${ch.costFood} 天` };
  if (ch.costFuel && run.fuel < ch.costFuel) return { ok: false, msg: `柴油不足 ${ch.costFuel}L` };

  if (ch.costFood) run.food -= ch.costFood;
  if (ch.costFuel) run.fuel -= ch.costFuel;

  if (ch.kind === 'combat') {
    const scaledPow = Math.round(ch.power * diff.powerMult);
    const scaledRewards = {};
    for (const [k, v] of Object.entries(ch.reward || {})) {
      scaledRewards[k] = typeof v === 'number' ? Math.max(1, Math.round(v * diff.rewardMult)) : v;
    }
    ad.waitingCombat = true;
    return startTacticalCombat(run, meta, {
      title: `【${dng.short} · ${diff.badge}】${ch.enemyName}`,
      enemyName: ch.enemyName,
      faction: ch.faction || dng.faction,
      isBoss: !!ch.isBoss,
      banner: room.banner || dng.banner,
      power: scaledPow,
      rewards: scaledRewards,
    });
  }

  const dmg = ch.armorDmg ? Math.round(ch.armorDmg * (run.installedUpgrades.includes('armor_plate') ? 0.5 : 1)) : 0;
  if (dmg > 0) run.armor = Math.max(1, run.armor - dmg);
  const notes = applyDungeonRewardObj(run, meta, ch.reward || {}, diff.rewardMult, ad.lootBag);
  const logLine = `突破【${room.title}】：${notes.join('、') || '安全通过'}${dmg > 0 ? `（车甲 -${dmg}）` : '（零伤！）'}`;
  ad.logs.unshift(logLine);
  run.lastResultText = logLine;
  pushLog(run, `[副本] ${logLine}`);

  if (ad.roomIdx + 1 >= dng.rooms.length) {
    completeDungeonRun(run, meta);
  } else {
    ad.roomIdx += 1;
  }
  return { ok: true, msg: logLine };
}

export function extractDungeon(run, meta) {
  const ad = run?.activeDungeon;
  if (!ad || ad.waitingCombat) return { ok: false, msg: '当前无法撤离副本' };
  const dng = findDungeonById(ad.dungeonId);
  const bagEntries = Object.entries(ad.lootBag || {}).map(([k, v]) => `${k}+${v}`);
  run.activeDungeon = null;
  const msg = `见好就收！你果断驾驶列车撤离【${dng?.name || '副本'}】，带走已搜获战利品：${bagEntries.join('、') || '平安返航'}！`;
  run.lastResultText = msg;
  run.lastEventOutcome = {
    title: `安全撤离 · ${dng?.short || '副本'}`,
    choiceLabel: '见好就收 · 携宝撤回主公路',
    banner: dng?.banner || SCENE_ASSETS.zoneCity,
    text: msg,
    deltas: bagEntries.length > 0
      ? bagEntries.map((s) => ({ label: '带出战利品', amountText: s, kind: 'gain' }))
      : [{ label: '平安撤回', amountText: '无额外损伤', kind: 'info' }],
  };
  pushLog(run, msg);
  syncMetaFromRun(run, meta);
  return { ok: true, msg };
}
