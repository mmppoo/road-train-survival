// 排行榜：五张榜 + 每周挑战 + 周结算称号。
//
// 现在没有服务器，除「你」以外的每一行都是按开服天数生成的「锚点」（故事里被黑匣子送回七天前的其他人）。
// 生成方式：每张榜按人口规模和分数分布函数算出「第 r 名的分数」，你的名次用分数反推，所以不用真的生成几千个人。
// 以后接服务器：把 getBoard 里的 localBoard 换成服务器返回的 {rows, me, total} 即可，其余界面和结算不用动。
// 服务器约定参照「这仙我修定了」：上传存档时由服务器从账号数据里取 rankFromMeta 的字段入库，按指标排名。
//
// 离线榜单可以靠改系统时间、改存档刷名次，所以名次奖励只给称号和少量空投钥匙，不给钻石。

export const LAUNCH_DAY = Date.UTC(2026, 11, 1); // 开服日（模拟锚点的成长从这天算起）
const DAY_MS = 86400000;

// ---------- 小工具 ----------
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function dayIndex(now) { return Math.max(0, Math.floor((now - LAUNCH_DAY) / DAY_MS)); }
// 周一零点（北京时间）换周
export function weekIndex(now) { return Math.floor((now - LAUNCH_DAY + 8 * 3600000) / (7 * DAY_MS)); }
export function weekStart(week) { return LAUNCH_DAY - 8 * 3600000 + week * 7 * DAY_MS; }

// ---------- 每周异变（每周挑战的规则，叠加在灾变等级上） ----------
export const WEEKLY_MUTATORS = [
  { id: 'fuel_crisis', name: '燃油危机', desc: '油耗 ×1.4，奖励 ×1.2', fuelMult: 1.4, rewardMult: 1.2 },
  { id: 'deep_freeze', name: '极寒加剧', desc: '外界温度再降 12℃，奖励 ×1.2', tempDelta: -12, rewardMult: 1.2 },
  { id: 'iron_age', name: '重甲时代', desc: '敌人战力 ×1.25，但受到的伤害 ×0.8', enemyMult: 1.25, dmgMult: 0.8 },
  { id: 'panic_buy', name: '恐慌抢购', desc: '前七天物价 ×1.3、筹备时间少 12 小时，奖励 ×1.25', priceMult: 1.3, prepHoursPenalty: 12, rewardMult: 1.25 },
  { id: 'blitz', name: '闪电战', desc: '筹备时间少 36 小时，敌人战力 ×0.9', prepHoursPenalty: 36, enemyMult: 0.9 },
  { id: 'glass_cannon', name: '玻璃大炮', desc: '敌人战力 ×0.85，但受到的伤害 ×1.5', enemyMult: 0.85, dmgMult: 1.5 },
  { id: 'long_night', name: '长夜无尽', desc: '敌人战力 ×1.15、外界再降 6℃，奖励 ×1.4', enemyMult: 1.15, tempDelta: -6, rewardMult: 1.4 },
  { id: 'scavenger', name: '拾荒者周', desc: '物价 ×0.8，但油耗 ×1.2', priceMult: 0.8, fuelMult: 1.2 },
];
export function weeklyMutator(week) {
  return WEEKLY_MUTATORS[hash(`week${week}`) % WEEKLY_MUTATORS.length];
}

// ---------- 个人纪录（每局结算时记一次） ----------
/** 服务器以后从这里取字段入库。 */
export function rankFromMeta(meta, now = Date.now()) {
  const r = meta?.records || {};
  const wk = weekIndex(now);
  return {
    bestAsc: Number.isFinite(meta?.bestAscensionCleared) ? meta.bestAscensionCleared : -1,
    bestAscDays: r.bestAscDays || 0,
    bestEndlessKm: r.bestEndlessKm || 0,
    fastestWinDays: meta?.bestSpeedrunDays || 0,
    careerKm: Math.max(r.careerKm || 0, meta?.bestKm || 0), // 排行榜上线前的老号没有累计记录，至少按历史最远算
    weeklyKm: r.weeklyWeek === wk ? (r.weeklyKm || 0) : 0,
    mastery: meta?.masteryLv || 0,
  };
}

/** finishRun 里调用：km 是这次结算新算进去的里程（进无尽后再结算只算 1000 公里以外的部分）。 */
export function recordRunForBoards(meta, run, { victory, km, now = Date.now() }) {
  if (!meta.records) meta.records = {};
  const r = meta.records;
  r.careerKm = (r.careerKm || 0) + Math.max(0, km || 0);
  r.lives = (r.lives || 0) + (km === run.km ? 1 : 0);
  if (victory && (run.ascension || 0) >= (meta.bestAscensionCleared ?? -1)) {
    if ((run.ascension || 0) > (r.bestAscLevel ?? -1) || !r.bestAscDays || run.day < r.bestAscDays) {
      r.bestAscLevel = run.ascension || 0;
      r.bestAscDays = run.day;
    }
  }
  if (run.endlessMode) r.bestEndlessKm = Math.max(r.bestEndlessKm || 0, Math.max(0, run.km - 1000));
  if (run.weekly && run.weekly.week === weekIndex(now)) {
    const score = run.km + (victory ? Math.max(0, 60 - run.day) * 10 : 0);
    if (r.weeklyWeek !== run.weekly.week) { r.weeklyWeek = run.weekly.week; r.weeklyKm = 0; }
    r.weeklyKm = Math.max(r.weeklyKm || 0, score);
  }
}

// ---------- 五张榜 ----------
// q 是「比你强的人占总人数的比例」，0 是第一名。分数按名次的幂律分布：头部拉得开、越往后越密，
// 第 r 名约为榜首的 r^(-p)。score(q, d, now) 必须随 q 单调变差。
const powerLaw = (top, q, total, p) => top * (1 + q * total) ** -p;
export const BOARDS = [
  {
    id: 'asc', name: '灾变天梯', unit: '级', desc: '通关过的最高灾变等级（同级比通关天数）', higherBetter: true,
    total: (d) => 3200 + 70 * d,
    score: (q, d) => Math.floor(powerLaw(8 + Math.min(40, 0.16 * d), q, 3200 + 70 * d, 0.3) + 0.35) - 1,
    mine: (rk) => rk.bestAsc,
    fmt: (v) => (v < 0 ? '未通关' : `灾变 ${v} 级`),
  },
  {
    id: 'endless', name: '无尽极夜', unit: '公里', desc: '通关后在无尽极夜里开过的最远里程', higherBetter: true,
    total: (d) => 1400 + 45 * d,
    score: (q, d) => Math.round(powerLaw(1800 + 150 * Math.min(d, 400), q, 1400 + 45 * d, 0.45)),
    mine: (rk) => rk.bestEndlessKm,
    fmt: (v) => `${v.toLocaleString()} 公里`,
  },
  {
    id: 'speed', name: '极速通关', unit: '天', desc: '最快几天开到赤道方舟（天数越少越靠前）', higherBetter: false,
    total: (d) => 1800 + 50 * d,
    score: (q, d) => Math.round(Math.max(13, 16 - Math.min(3, d / 60)) + 22 * (1 - (1 + q * (1800 + 50 * d)) ** -0.3)),
    mine: (rk) => rk.fastestWinDays || 0,
    fmt: (v) => (v ? `${v} 天` : '未通关'),
  },
  {
    id: 'career', name: '生涯里程', unit: '公里', desc: '所有重来加起来一共开了多少公里', higherBetter: true,
    total: (d) => 5200 + 110 * d,
    score: (q, d) => Math.round(powerLaw(12000 + 3200 * Math.min(d, 600), q, 5200 + 110 * d, 0.42)),
    mine: (rk) => rk.careerKm,
    fmt: (v) => `${v.toLocaleString()} 公里`,
  },
  {
    id: 'weekly', name: '本周挑战', unit: '分', desc: '本周异变规则下单局最好成绩（里程，通关再按剩余天数加分），每周一换', higherBetter: true,
    total: (d, now) => Math.round((900 + 20 * d) * (0.35 + 0.65 * weekProgress(now))),
    score: (q, d, now) => Math.round(powerLaw((1150 + Math.min(260, d * 2)) * (0.55 + 0.45 * weekProgress(now)), q, (900 + 20 * d) * (0.35 + 0.65 * weekProgress(now)), 0.22)),
    mine: (rk) => rk.weeklyKm,
    fmt: (v) => `${v.toLocaleString()} 分`,
  },
];
function weekProgress(now) {
  const wk = weekIndex(now);
  return Math.min(1, Math.max(0.05, (now - weekStart(wk)) / (7 * DAY_MS)));
}

// 锚点名字：故事里出现过的几位放在固定名次，其余按名次生成
const STORY_ANCHORS = [
  { at: 3, name: '渝州老赵（五周目）', car: '重载矿卡' },
  { at: 7, name: '深圳陈工（三周目）', car: '改装五菱' },
  { at: 12, name: '阿青（二周目）', car: '冷链车' },
];
const CITIES = ['渝州', '深圳', '哈城', '津门', '金陵', '锦官', '洪都', '榕城', '江城', '泉州', '湘潭', '兰州', '滨海', '昆明', '鹭岛', '长安', '岭南', '冰城', '临安', '姑苏'];
const NAMES = ['老赵', '陈工', '阿强', '林姐', '老王', '小周', '阿飞', '大刘', '老秦', '阿梅', '小北', '老孟', '阿杰', '老韩', '小雪', '老冯', '阿南', '大熊', '老唐', '小鹿'];
const CARS = ['重载矿卡', '改装五菱', '房车', '装甲大巴', '冷链车', '三轮', '电动车', '极地重卡', '运钞车', '救护车', '皮卡', '超跑'];
function anchorAt(boardId, rank) {
  const s = STORY_ANCHORS.find((a) => a.at === rank);
  if (s) return s;
  const r = rng(hash(`${boardId}#${rank}`));
  // 名次越靠前，回溯过的次数越多（老锚点）
  const loops = Math.max(1, Math.min(9, Math.round(1 + r() * 4 + 4 * (1 - Math.min(1, rank / 200)))));
  const cn = '一二三四五六七八九'[loops - 1];
  return { name: `${CITIES[Math.floor(r() * CITIES.length)]}${NAMES[Math.floor(r() * NAMES.length)]}${loops > 1 ? `（${cn}周目）` : ''}`, car: CARS[Math.floor(r() * CARS.length)] };
}

function better(board, a, b) {
  return board.higherBetter ? a > b : (a > 0 && (b <= 0 || a < b));
}

// 你的分数在锚点里排第几：二分找出「比你强的人的比例」
function rankOfScore(board, score, d, now, total) {
  if (board.higherBetter ? score <= 0 && board.id !== 'asc' : score <= 0) return null;
  if (board.id === 'asc' && score < 0) return null;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const s = board.score(mid, d, now);
    if (board.higherBetter ? s > score : s < score) lo = mid; else hi = mid;
  }
  return Math.max(1, Math.min(total + 1, Math.floor(lo * total) + 1));
}

function localBoard(board, meta, now) {
  const d = dayIndex(now);
  const total = Math.max(50, board.total(d, now));
  const rk = rankFromMeta(meta, now);
  const myScore = board.mine(rk);
  const myRank = rankOfScore(board, myScore, d, now, total);
  const rowAt = (rank) => {
    const q = (rank - 1) / total;
    return { rank, ...anchorAt(board.id, rank), score: board.score(q, d, now), isMe: false };
  };
  const rows = [];
  const topN = 30;
  for (let r = 1; r <= topN; r++) rows.push(rowAt(r));
  const me = myRank ? { rank: myRank, name: '你', car: '', score: myScore, isMe: true } : null;
  // 你挤进前 30 时插进去，后面的人往后顺延一位
  let shown = rows;
  if (me && me.rank <= topN) {
    shown = [...rows.slice(0, me.rank - 1), me, ...rows.slice(me.rank - 1, topN - 1).map((x) => ({ ...x, rank: x.rank + 1 }))];
  }
  const near = [];
  if (me && me.rank > topN) {
    for (let r = Math.max(topN + 1, me.rank - 2); r < me.rank; r++) near.push(rowAt(r));
    near.push(me);
    for (let r = me.rank; r < me.rank + 2; r++) near.push({ ...rowAt(r + 1), rank: r + 1 });
  }
  return { board, total: total + (me ? 1 : 0), rows: shown, near, me, source: 'local' };
}

/** 取一张榜。now 可注入，方便测试；以后接服务器时在这里换数据来源。 */
export function getBoard(boardId, meta, now = Date.now()) {
  const board = BOARDS.find((b) => b.id === boardId) || BOARDS[0];
  return localBoard(board, meta, now);
}

/** 所有榜上你的名次一览（开局页、结局弹窗用）。 */
export function myRanks(meta, now = Date.now()) {
  return BOARDS.map((b) => {
    const g = getBoard(b.id, meta, now);
    return { id: b.id, name: b.name, rank: g.me?.rank || null, total: g.total, score: g.me ? b.fmt(g.me.score) : null };
  });
}

// ---------- 周结算 ----------
export const WEEKLY_TIERS = [
  { top: 0.01, title: '冰原车王', keys: 5 },
  { top: 0.05, title: '极夜头车', keys: 3 },
  { top: 0.2, title: '前沿锚点', keys: 2 },
  { top: 0.5, title: '破冰者', keys: 1 },
  { top: 1, title: '同路人', keys: 0 },
];
/** 进游戏时调用：上一周打过挑战的，按当时名次发称号和空投钥匙（只发一次）。 */
export function settleWeekly(meta, now = Date.now()) {
  const r = meta.records || {};
  const wk = weekIndex(now);
  if (r.weeklyWeek === undefined || r.weeklyWeek >= wk || r.weeklySettled === r.weeklyWeek) return null;
  const endOfThatWeek = weekStart(r.weeklyWeek + 1) - 1;
  const g = getBoard('weekly', { ...meta, records: { ...r } }, endOfThatWeek);
  r.weeklySettled = r.weeklyWeek;
  if (!g.me) return null;
  const pct = g.me.rank / g.total;
  const tier = WEEKLY_TIERS.find((t) => pct <= t.top) || WEEKLY_TIERS[WEEKLY_TIERS.length - 1];
  meta.titles = Array.from(new Set([...(meta.titles || []), tier.title]));
  meta.activeTitle = meta.activeTitle || tier.title;
  meta.supplyKeys = (meta.supplyKeys || 0) + tier.keys;
  const res = { week: r.weeklyWeek, rank: g.me.rank, total: g.total, title: tier.title, keys: tier.keys };
  meta.lastWeeklySettle = res;
  return res;
}

// 长线称号：按灾变天梯和无尽里程解锁（不看名次，靠自己打出来，联网后也不会被刷）
export const MILESTONE_TITLES = [
  { id: 'asc5', title: '寒流行者', test: (m) => (m.bestAscensionCleared ?? -1) >= 5 },
  { id: 'asc10', title: '永冻征服者', test: (m) => (m.bestAscensionCleared ?? -1) >= 10 },
  { id: 'asc15', title: '永冻深层客', test: (m) => (m.bestAscensionCleared ?? -1) >= 15 },
  { id: 'asc20', title: '冰河纪元之主', test: (m) => (m.bestAscensionCleared ?? -1) >= 20 },
  { id: 'end1k', title: '极夜千里', test: (m) => (m.records?.bestEndlessKm || 0) >= 1000 },
  { id: 'end3k', title: '极夜行者', test: (m) => (m.records?.bestEndlessKm || 0) >= 3000 },
  { id: 'km50k', title: '五万公里', test: (m) => (m.records?.careerKm || 0) >= 50000 },
  { id: 'km200k', title: '二十万公里', test: (m) => (m.records?.careerKm || 0) >= 200000 },
];
export function grantMilestoneTitles(meta) {
  const got = [];
  for (const t of MILESTONE_TITLES) {
    if (t.test(meta) && !(meta.titles || []).includes(t.title)) {
      meta.titles = [...(meta.titles || []), t.title];
      got.push(t.title);
    }
  }
  if (got.length && !meta.activeTitle) meta.activeTitle = got[0];
  return got;
}
