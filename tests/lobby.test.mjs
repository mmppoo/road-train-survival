// 大厅频道：一直有人说话、求助能帮、问题能答、组队有门槛、钓鱼帖会被揭穿、读档不丢；红绿灯规矩
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialMeta, createNewRun, computeVehicleStats, serializeRun, deserializeRun, applyRedLight, applyRoadHazard } from '../src/engine/gameEngine.js?v=132';
import { lobbyTick, lobbyAct, lobbySay, ensureLobby } from '../src/engine/lobbyChat.js?v=132';
import { ORIGINS, GOLDEN_FINGERS } from '../src/data/catalog.js?v=132';

function seeded(seed = 7) { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
function fresh(day = 13, km = 175) {
  const meta = createInitialMeta();
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0) || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: ORIGINS[0].id, fingerId: finger.id, carId: 'wuling' });
  run.phase = 'highway'; run.km = km; run.day = day; run.fuel = 60; run.food = 6; run.med = 3; run.scrap = 80;
  return { meta, run, st: () => computeVehicleStats(run, meta) };
}
// 模拟一段真实时间：每 5 秒跑一次
function runFor(run, meta, st, seconds, t0, rnd) { for (let s = 0; s <= seconds; s += 5) lobbyTick(run, meta, st(), t0 + s * 1000, rnd); return t0 + seconds * 1000; }

test('打开频道就有人在说话，之后每分钟都有新消息', () => {
  const { run, meta, st } = fresh(); const rnd = seeded(3);
  const t0 = 1_000_000;
  lobbyTick(run, meta, st(), t0, rnd);
  assert.ok(run.lobby.posts.length >= 6);
  const before = run.lobby.posts.length;
  runFor(run, meta, st, 180, t0, rnd);
  assert.ok(run.lobby.posts.length >= before + 6, `三分钟只多了 ${run.lobby.posts.length - before} 条`);
  const kinds = new Set(run.lobby.posts.map((p) => p.kind));
  assert.ok(kinds.size >= 3, [...kinds].join(','));
  for (const p of run.lobby.posts) assert.ok(!/undefined|NaN|\{/.test(p.text), p.text);
});

test('一小时里求助、问询、组队都会出现', () => {
  const { run, meta, st } = fresh(); const rnd = seeded(11);
  runFor(run, meta, st, 3600, 5_000_000, rnd);
  const all = new Set();
  // 帖子会被刷走，所以边跑边记
  const { run: r2, meta: m2, st: s2 } = fresh(); const rnd2 = seeded(11);
  for (let s = 0; s <= 3600; s += 5) { lobbyTick(r2, m2, s2(), 5_000_000 + s * 1000, rnd2); for (const p of r2.lobby.posts) all.add(p.kind); }
  for (const k of ['help', 'ask', 'team', 'chat']) assert.ok(all.has(k), `没出现 ${k}`);
});

test('帮人：扣自己的物资；对方是真的，过一阵会还礼', () => {
  const { run, meta, st } = fresh(); const rnd = seeded(5);
  let t = 2_000_000; let p = null;
  for (let i = 0; i < 2000 && !p; i++) { t += 5000; lobbyTick(run, meta, st(), t, rnd); p = run.lobby.posts.find((x) => x.kind === 'help' && !x.scam && x.state === 'open'); }
  assert.ok(p, '一直没等到真的求助');
  const res = p.need.res, have = run[res];
  const r = lobbyAct(run, meta, st(), p.id, 'help', t, rnd);
  assert.ok(r.ok, r.msg);
  assert.equal(run[res], have - p.need.qty);
  const scrap0 = run.scrap;
  runFor(run, meta, st, 200, t, rnd);
  assert.ok(run.lobby.posts.some((x) => x.replyTo === p.id && x.gain), '没收到还礼');
  assert.ok(run.scrap > scrap0 - (res === 'scrap' ? 0 : 0));
  assert.equal(lobbyAct(run, meta, st(), p.id, 'help', t, rnd).ok, false, '同一条不能帮两次');
});

test('钓鱼帖：过一阵会有人揭穿；没人帮的求助可能断了信号', () => {
  const { run, meta, st } = fresh(); const rnd = seeded(21);
  let sawScamCall = false, sawLost = false;
  for (let s = 0; s <= 7200 && !(sawScamCall && sawLost); s += 5) {
    lobbyTick(run, meta, st(), 9_000_000 + s * 1000, rnd);
    sawScamCall ||= run.lobby.posts.some((x) => /钓鱼/.test(x.text));
    sawLost ||= run.lobby.posts.some((x) => x.kind === 'sys' && /信号丢失/.test(x.text));
  }
  assert.ok(sawScamCall && sawLost);
});

test('组队：阶位不够会被拒；够了就进车队，撞障碍伤害打折，到地方散队分废铁', () => {
  const { run, meta, st } = fresh(); const rnd = seeded(8);
  let t = 3_000_000;
  const L = ensureLobby(run);
  L.posts.unshift({ id: 'tm1', at: t, who: '老K', kind: 'team', text: '组队', km: 180, team: { reqTier: 3, dest: 300, need: 1 }, state: 'open' });
  const r1 = lobbyAct(run, meta, st(), 'tm1', 'join', t, rnd);
  assert.ok(r1.ok && /T3/.test(r1.msg), r1.msg);
  assert.ok(!run.lobby.convoy);
  L.posts.unshift({ id: 'tm2', at: t, who: '西北狼', kind: 'team', text: '组队', km: 180, team: { reqTier: 1, dest: 260, need: 1 }, state: 'open' });
  assert.ok(lobbyAct(run, meta, st(), 'tm2', 'join', t, rnd).ok);
  assert.equal(run.lobby.convoy.leader, '西北狼');
  run.armor = 200; const a0 = run.armor; applyRoadHazard(run, meta, 'wreck'); const withCv = a0 - run.armor;
  const back = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
  assert.equal(back.lobby.convoy.leader, '西北狼', '读档后车队还在');
  run.km = 270; const s0 = run.scrap;
  lobbyTick(run, meta, st(), t + 10_000, rnd);
  assert.ok(!run.lobby.convoy && run.scrap > s0, '到地方要散队分废铁');
  run.armor = 200; applyRoadHazard(run, meta, 'wreck');
  assert.ok(200 - run.armor > withCv, '车队里撞障碍应该更轻');
});

test('回答问题、自己发言都有人接话', () => {
  const { run, meta, st } = fresh(); const rnd = seeded(9);
  const L = ensureLobby(run);
  const t = 4_000_000;
  L.posts.unshift({ id: 'q1', at: t, who: '迷路的鹿', kind: 'ask', text: '前面 120km 那段怎么样', km: 100, ask: { km: 120, topic: 'road' }, state: 'open' });
  const r = lobbyAct(run, meta, st(), 'q1', 'answer', t, rnd);
  assert.ok(r.ok);
  assert.ok(run.lobby.posts[0].me && /℃/.test(run.lobby.posts[0].text), '开过那段要报真实温度');
  assert.ok(lobbySay(run, meta, st(), '有人知道红灯的规矩吗', t, rnd).ok);
  runFor(run, meta, st, 40, t, rnd);
  assert.ok(run.lobby.posts.filter((x) => x.toMe).length >= 2);
});

test('红绿灯：闯红灯掉车甲士气、被标记两天；守规矩不吃亏', () => {
  const { run, meta } = fresh();
  run.armor = 100; run.morale = 80; run.food = 5;
  const r = applyRedLight(run, meta, { ran: true }, seeded(1));
  assert.ok(run.armor < 100 && run.morale === 68 && run.food === 4 && run.otherworldMark === 2, r.text);
  assert.ok(run.lobby.posts.some((p) => /闯红灯/.test(p.text)), '频道里要有人看见');
  const m = run.morale, sc = run.scrap, bc = run.bioCrystals || 0;
  applyRedLight(run, meta, { ran: false, count: 5 }, seeded(2));
  assert.ok(run.morale >= m && run.scrap >= sc && (run.bioCrystals || 0) >= bc);
  assert.equal(run.redLights.ran, 1); assert.equal(run.redLights.waited, 1);
});
