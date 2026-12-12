// 四季：季节划分、气温范围、酷暑靠车的阶位和冷却扛热、玄物降温、读档不丢
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialMeta, createNewRun, computeVehicleStats, serializeRun, deserializeRun, getOutsideTemp,
} from '../src/engine/gameEngine.js?v=133';
import { seasonOfDay, seasonBaseTemp, SEASONS, SEASON_YEAR_DAYS } from '../src/engine/seasons.js?v=133';
import { makeShopVisit, useConsumable } from '../src/engine/heroEngine.js?v=133';
import { ORIGINS, GOLDEN_FINGERS, HIGHWAY_WEATHERS } from '../src/data/catalog.js?v=133';

function fresh(carId = 'wuling', km = 60, day = 8) {
  const meta = createInitialMeta();
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0 && f.id !== 'frost_sovereign') || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: ORIGINS[0].id, fingerId: finger.id, carId });
  run.phase = 'highway'; run.km = km; run.day = day; run.weatherId = 'blood_moon'; run.fuel = 60;
  return { meta, run };
}

test('季节顺序：第 8 天进寒冬，之后春汛、酷暑、灰烬秋，一年 47 天循环', () => {
  assert.equal(seasonOfDay(3, 'prep').id, 'prep');
  assert.equal(seasonOfDay(8, 'highway').id, 'winter');
  const order = [];
  for (let d = 8; d < 8 + SEASON_YEAR_DAYS; d++) { const id = seasonOfDay(d, 'highway').id; if (order[order.length - 1] !== id) order.push(id); }
  assert.deepEqual(order, ['winter', 'spring', 'summer', 'autumn']);
  assert.equal(SEASONS.reduce((a, s) => a + s.len, 0), SEASON_YEAR_DAYS);
  assert.equal(seasonOfDay(8 + SEASON_YEAR_DAYS, 'highway').id, 'winter');
  assert.equal(seasonOfDay(8 + SEASON_YEAR_DAYS, 'highway').name, '永夜大寒');
});

test('寒冬最冷接近零下一百度，酷暑最热上百度（南方战区）', () => {
  let minT = 0, maxT = 0;
  for (let d = 8; d < 8 + SEASON_YEAR_DAYS; d++) { minT = Math.min(minT, seasonBaseTemp(d)); maxT = Math.max(maxT, seasonBaseTemp(d)); }
  assert.ok(minT <= -90, `寒冬谷底 ${minT}`);
  assert.ok(maxT >= 95, `酷暑峰值 ${maxT}`);
  const { run } = fresh('wuling', 900, 40);
  assert.ok(getOutsideTemp(run) >= 100, `酷暑方舟前线 ${getOutsideTemp(run)}`);
  const w = fresh('wuling', 900, 22);
  w.run.weatherId = 'blood_moon';
  assert.ok(getOutsideTemp(w.run) <= -100, `深冬方舟前线 ${getOutsideTemp(w.run)}`);
});

test('酷暑：原厂车车内过热，进化和液氮冷却能扛住', () => {
  const a = fresh('wuling', 650, 40);
  const s0 = computeVehicleStats(a.run, a.meta);
  assert.equal(s0.season.id, 'summer');
  assert.ok(s0.insideTemp > 40 && s0.heatRisk, `原厂车车内 ${s0.insideTemp}`);
  a.run.evolved = true; a.run.t3Unlocked = true; a.run.installedUpgrades.push('coolant');
  const s1 = computeVehicleStats(a.run, a.meta);
  assert.ok(s1.coolPower > s0.coolPower + 60);
  assert.ok(s1.insideTemp <= 40 && !s1.heatRisk, `改装后车内 ${s1.insideTemp}`);
});

test('玄冰灵核：几天内隔热冷却 +22，读档后还在', () => {
  const { meta, run } = fresh('wuling', 650, 40);
  meta.stash.c_icecore = 1;
  const before = computeVehicleStats(run, meta).coolPower;
  const r = useConsumable(run, meta, 'c_icecore');
  assert.ok(r.ok, r.msg);
  assert.equal(computeVehicleStats(run, meta).coolPower, before + 22);
  const back = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
  assert.deepEqual(back.coolBuff, run.coolBuff);
});

test('天气跟着季节：每一季都有自己能出现的天气', () => {
  for (const s of SEASONS) {
    const pool = HIGHWAY_WEATHERS.filter((w) => !w.seasons || w.seasons.includes(s.id));
    assert.ok(pool.length >= 3, `${s.name} 只有 ${pool.length} 种天气`);
  }
  assert.ok(!HIGHWAY_WEATHERS.find((w) => w.id === 'blizzard_spike').seasons.includes('summer'), '酷暑不该下暴雪');
});

test('酷暑的玄门摊位必有降温的货（这家卖的话）', () => {
  const { meta, run } = fresh('wuling', 650, 40);
  for (let i = 0; i < 20; i++) {
    const v = makeShopVisit(run, meta, 'rs_yeti');
    assert.ok(v.offers.some((o) => o.key === 'c_icecore' || o.key === 'c_frostlotus'));
  }
});
