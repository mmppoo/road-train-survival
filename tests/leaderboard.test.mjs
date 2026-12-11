// 排行榜、每周挑战、长线成长的测试（时间全部注入，不依赖今天是几号）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARDS, getBoard, myRanks, settleWeekly, weekIndex, weekStart, weeklyMutator, LAUNCH_DAY, recordRunForBoards } from '../src/engine/leaderboard.js?v=130';
import {
  createInitialMeta, normalizeMeta, getAscensionConfig, runAscConfig, createNewRun, chooseEventOption,
  gainMasteryXp, isTechTreeMaxed, techCost, getScaledEnemyPower,
} from '../src/engine/gameEngine.js?v=130';
import { TECH_TREE, ORIGINS, GOLDEN_FINGERS } from '../src/data/catalog.js?v=130';

const DAY = 86400000;
const T = LAUNCH_DAY + 40 * DAY + 3 * 3600000; // 开服第 40 天

test('同一时刻生成的榜单一模一样；每张榜前 30 名分数从好到差', () => {
  const meta = createInitialMeta();
  for (const b of BOARDS) {
    const a = getBoard(b.id, meta, T);
    const c = getBoard(b.id, meta, T);
    assert.deepEqual(a.rows, c.rows, `${b.name} 两次生成不一致`);
    assert.equal(a.rows.length, 30);
    for (let i = 1; i < a.rows.length; i++) {
      const prev = a.rows[i - 1].score;
      const cur = a.rows[i].score;
      assert.ok(b.higherBetter ? prev >= cur : prev <= cur, `${b.name} 第 ${i} 名和第 ${i + 1} 名分数顺序反了`);
    }
  }
});

test('成绩越好名次越靠前；没成绩的不上榜', () => {
  const meta = createInitialMeta();
  assert.equal(getBoard('career', meta, T).me, null, '一公里没开过不该上榜');
  meta.records = { careerKm: 3000 };
  const low = getBoard('career', meta, T).me.rank;
  meta.records.careerKm = 300000;
  const high = getBoard('career', meta, T).me.rank;
  assert.ok(high < low, `开得多名次应更靠前：${high} vs ${low}`);
  meta.bestAscensionCleared = 3;
  const a3 = getBoard('asc', meta, T).me.rank;
  meta.bestAscensionCleared = 12;
  const a12 = getBoard('asc', meta, T).me.rank;
  assert.ok(a12 < a3);
  meta.bestSpeedrunDays = 40;
  const slow = getBoard('speed', meta, T).me.rank;
  meta.bestSpeedrunDays = 18;
  const fast = getBoard('speed', meta, T).me.rank;
  assert.ok(fast < slow, '通关天数越少越靠前');
});

test('挤进前 30 时你会出现在榜上，名次不重复', () => {
  const meta = createInitialMeta();
  meta.records = { careerKm: 99999999 };
  const g = getBoard('career', meta, T);
  assert.equal(g.me.rank, 1);
  assert.ok(g.rows[0].isMe);
  assert.deepEqual(g.rows.map((r) => r.rank), Array.from({ length: 30 }, (_, i) => i + 1));
});

test('锚点会随开服天数变强（榜单是活的）', () => {
  const meta = createInitialMeta();
  const early = getBoard('endless', meta, LAUNCH_DAY + 5 * DAY).rows[0].score;
  const late = getBoard('endless', meta, LAUNCH_DAY + 120 * DAY).rows[0].score;
  assert.ok(late > early);
  assert.ok(myRanks(meta, T).length === BOARDS.length);
});

test('每周异变：同一周规则相同，确实改变这一局的难度', () => {
  const wk = weekIndex(T);
  assert.equal(weeklyMutator(wk).id, weeklyMutator(wk).id);
  const meta = createInitialMeta();
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0) || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: ORIGINS[0].id, fingerId: finger.id, carId: 'tricycle', weekly: true, now: T });
  assert.equal(run.weekly.week, wk);
  const m = weeklyMutator(wk);
  const base = getAscensionConfig(0);
  const cfg = runAscConfig(run);
  const changed = ['enemyMult', 'dmgMult', 'fuelMult', 'priceMult', 'rewardMult', 'tempDelta', 'prepHoursPenalty'].some((k) => cfg[k] !== base[k]);
  assert.ok(changed, `异变「${m.name}」没有改变任何难度参数`);
});

test('周结算：上一周打过挑战的发一次称号和钥匙，不重复发', () => {
  const meta = createInitialMeta();
  const wk = weekIndex(T);
  const run = { km: 2600, day: 30, weekly: { week: wk, mutator: weeklyMutator(wk).id }, ascension: 0 };
  recordRunForBoards(meta, run, { victory: true, km: 1000, now: T });
  assert.ok(meta.records.weeklyKm > 0);
  const nextWeek = weekStart(wk + 1) + 3600000;
  const keys0 = meta.supplyKeys || 0;
  const res = settleWeekly(meta, nextWeek);
  assert.ok(res && res.title, '应发称号');
  assert.ok((meta.titles || []).includes(res.title));
  assert.equal(meta.supplyKeys, keys0 + res.keys);
  assert.equal(settleWeekly(meta, nextWeek + DAY), null, '同一周不能发两次');
  const back = normalizeMeta(JSON.parse(JSON.stringify(meta)));
  assert.deepEqual(back.records, meta.records, '纪录读档后要还在');
  assert.deepEqual(back.titles, meta.titles);
});

test('灾变没有上限，越往上越难；科技一级比一级贵', () => {
  for (let lv = 1; lv < 40; lv++) assert.ok(getAscensionConfig(lv).enemyMult >= getAscensionConfig(lv - 1).enemyMult, `灾变 ${lv} 级不比 ${lv - 1} 级难`);
  assert.ok(getAscensionConfig(25).name.includes('25'));
  const node = TECH_TREE[0];
  for (let lv = 1; lv < node.maxLv; lv++) assert.ok(techCost(node, lv) > techCost(node, lv - 1));
});

test('车魂精通：科技没满不攒经验；满了按里程攒，自动升级', () => {
  const meta = createInitialMeta();
  assert.equal(gainMasteryXp(meta, { km: 900, ascension: 5 }), 0);
  for (const t of TECH_TREE) meta.techLevels[t.id] = t.maxLv;
  assert.ok(isTechTreeMaxed(meta));
  let ups = 0;
  for (let i = 0; i < 10; i++) ups += gainMasteryXp(meta, { km: 900, ascension: 5 });
  assert.ok(ups > 0 && meta.masteryLv === ups);
});

test('越往后的战区敌人越强', () => {
  const run = { ascension: 0, km: 50 };
  const p1 = getScaledEnemyPower(run, 100);
  run.km = 700;
  const p4 = getScaledEnemyPower(run, 100);
  run.km = 900;
  const p5 = getScaledEnemyPower(run, 100);
  assert.ok(p1 < p4 && p4 < p5);
});
