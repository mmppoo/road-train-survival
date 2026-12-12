// 四季：灾变之后的天气不再只是冷。每一世从第 8 天（断电那天）开始按天数走季节：
//   寒冬 17 天（最冷到零下一百度）→ 春汛 8 天 → 酷暑 14 天（最热上百度）→ 灰烬秋 8 天 → 下一年的寒冬……
// 前七天（筹备期）还是深秋，气温照旧。
// 一年 47 天：通关快的人赶在酷暑前到方舟；走得慢、或者开进无尽模式的人一定会撞上酷暑，
// 那时只有阶位高的车（进化、T3、高星）和装了冷却的车扛得住——这就是「夏天晚一点出现、要车等级够高」。

export const SEASON_START_DAY = 8;
export const SEASON_YEAR_DAYS = 47;

export const SEASONS = [
  {
    id: 'winter', name: '灾变寒冬', short: '寒冬', len: 17, color: '#7cc4ff',
    desc: '断电后的第一场寒潮，气温一路跌到零下一百度。柴暖、保暖车厢、床被都要备齐。',
    tip: '最冷的几天在寒冬后半段，提前装好柴暖。',
  },
  {
    id: 'spring', name: '冰融春汛', short: '春汛', len: 8, color: '#7ee0a8',
    desc: '冰层化开，路面泥泞，河道涨水。冻了一冬的野菜和鱼能补口粮，变异兽也醒了。',
    tip: '每天多 1 天口粮；路面泥泞，车速略降。',
  },
  {
    id: 'summer', name: '焦土酷暑', short: '酷暑', len: 14, color: '#ff7a3d',
    desc: '太阳磁暴之后的反常高温，外面最热上百度，越往南越热。车的阶位不够、没有冷却的车会被烤坏。',
    tip: '进化、T3、车辆星级和液氮冷却都能降车内温度；夜里潜行赶路能少晒一点。',
  },
  {
    id: 'autumn', name: '灰烬之秋', short: '秋', len: 8, color: '#e0a85a',
    desc: '热浪退去，满天是烧尽的灰。短暂的好天气，抓紧收粮、修车，下一场寒冬更冷。',
    tip: '每天口粮 +1、士气 +4；为下一场寒冬准备保暖。',
  },
];
const SEASON_BY_ID = Object.fromEntries(SEASONS.map((s) => [s.id, s]));
export function seasonDef(id) { return SEASON_BY_ID[id] || SEASONS[0]; }

const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;

/** 某一天处在哪个季节（筹备期返回 prep） */
export function seasonOfDay(day, phase) {
  if (phase === 'prep' || (day || 0) < SEASON_START_DAY) {
    return { id: 'prep', name: '灾变前夜', short: '深秋', color: '#c9a36b', dayIn: Math.max(1, day || 1), len: SEASON_START_DAY - 1, year: 0, nextId: 'winter', daysToNext: Math.max(1, SEASON_START_DAY - (day || 1)), t: 0 };
  }
  const k = day - SEASON_START_DAY;
  const year = Math.floor(k / SEASON_YEAR_DAYS);
  let t = k - year * SEASON_YEAR_DAYS;
  for (let i = 0; i < SEASONS.length; i++) {
    const s = SEASONS[i];
    if (t < s.len) {
      const next = SEASONS[(i + 1) % SEASONS.length];
      return { id: s.id, name: year > 0 && s.id === 'winter' ? '永夜大寒' : s.name, short: s.short, color: s.color, dayIn: t + 1, len: s.len, year, nextId: next.id, daysToNext: s.len - t, t: t / Math.max(1, s.len - 1) };
    }
    t -= s.len;
  }
  return { id: 'winter', name: SEASONS[0].name, short: SEASONS[0].short, color: SEASONS[0].color, dayIn: 1, len: SEASONS[0].len, year, nextId: 'spring', daysToNext: SEASONS[0].len, t: 0 };
}

/** 季节本身的气温曲线（不含战区、天气、灾变等级），单位 ℃ */
export function seasonBaseTemp(day) {
  const s = seasonOfDay(day, 'highway');
  const deeper = Math.min(2, s.year);          // 第二年、第三年更冷更热
  const u = (s.dayIn - 1) / Math.max(1, s.len - 1);
  switch (s.id) {
    case 'winter': {
      const start = s.year === 0 ? -42 : -62;
      const bottom = -92 - deeper * 6;
      // 前 3/4 一路往下跌，最后几天在谷底
      return Math.round(lerp(start, bottom, ease(u / 0.78)));
    }
    case 'spring': return Math.round(lerp(-80 - deeper * 4, 14, ease(u)));
    case 'summer': {
      const peak = 98 + deeper * 8;
      // 先爬升到峰值，中段最热，最后两三天回落
      if (u < 0.42) return Math.round(lerp(28, peak, ease(u / 0.42)));
      if (u < 0.72) return peak;
      return Math.round(lerp(peak, 44, ease((u - 0.72) / 0.28)));
    }
    case 'autumn': return Math.round(lerp(38, -38 - deeper * 6, ease(u)));
    default: return -42;
  }
}

/** 冷季和热季各自的战区差异：冷季越往极夜区越冷，热季越往赤道越热 */
export const ZONE_COLD_OFFSET = [0, -7, -4, -10, -13];
export const ZONE_HOT_OFFSET = [0, 4, 8, 12, 16];
export const TEMP_MIN = -120;
export const TEMP_MAX = 125;

/** 季节对每日结算的额外影响（产粮、士气、废铁） */
export function seasonDaily(seasonId) {
  if (seasonId === 'spring') return { food: 1, morale: 0, scrap: 0, note: '冰融后挖到野菜、捕到鱼，口粮 +1' };
  if (seasonId === 'summer') return { food: 0, morale: 0, scrap: 4, note: '冰层化开，冻在里面的车辆露了出来，废铁 +4' };
  if (seasonId === 'autumn') return { food: 1, morale: 4, scrap: 0, note: '秋收：口粮 +1，士气 +4' };
  return { food: 0, morale: 0, scrap: 0, note: '' };
}

/** 车辆隔热冷却能力的来源说明（界面用） */
export const COOL_SOURCES_TEXT = '车型越大越能扛热；分支进化 +16、T3 核心 +24、每颗车辆星 +2、液氮冷却 +30、玄冰灵核几天内 +20';
