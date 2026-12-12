// 大厅频道：一直有人说话、求助能帮、问题能答、组队有门槛、钓鱼帖会被揭穿、读档不丢；红绿灯规矩
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialMeta, createNewRun, computeVehicleStats, serializeRun, deserializeRun, applyRedLight, applyRoadHazard } from '../src/engine/gameEngine.js?v=133';
import { lobbyTick, lobbyAct, lobbySay, ensureLobby } from '../src/engine/lobbyChat.js?v=133';
import { ORIGINS, GOLDEN_FINGERS } from '../src/data/catalog.js?v=133';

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
  for (let i = 0; i < 2000 && !p; i++) { t += 5000; lobbyTick(run, meta, st(), t, rnd); p = run.lobby.posts.find((x) => x.kind === 'help' && !x.scam && x.state === 'open' && Math.abs(x.km - run.km) <= 100); }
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
  assert.ok(run.armor < 100 && run.morale === 70 && run.food === 4 && run.otherworldMark === 2, r.text);   // -12，第一次证实规矩 +2
  assert.equal(run.lobby.rules.r_ran.status, 'true');
  assert.ok(run.lobby.posts.some((p) => /闯红灯/.test(p.text)), '频道里要有人看见');
  const m = run.morale, sc = run.scrap, bc = run.bioCrystals || 0;
  applyRedLight(run, meta, { ran: false, count: 5 }, seeded(2));
  assert.ok(run.morale >= m && run.scrap >= sc && (run.bioCrystals || 0) >= bc);
  assert.equal(run.redLights.ran, 1); assert.equal(run.redLights.waited, 1);
});

test('私信：帮过的人会来找你，能回话、能再帮一次；人的位置随天数往前走', async () => {
  const { lobbyDm, lobbyDmAct, dmThreads, lobbyProfile } = await import('../src/engine/lobbyChat.js?v=133');
  const { run, meta, st } = fresh(); const rnd = seeded(13);
  const L = ensureLobby(run);
  let t = 6_000_000;
  lobbyTick(run, meta, st(), t, rnd);
  L.rel['老K'] = { s: 6, helped: 2 };
  for (let s = 0; s < 1800; s += 5) lobbyTick(run, meta, st(), t + s * 1000, rnd);
  t += 1800 * 1000;
  const threads = dmThreads(run);
  assert.ok(threads.length >= 2, `半小时只收到 ${threads.length} 个人的私信`);
  assert.ok(threads.some((x) => x.who === '老K') || threads.length >= 3);
  const friend = threads.find((x) => !x.lost && !x.last.ghost)?.who || '西北狼';
  run.lobby.lost = run.lobby.lost.filter((x) => x !== friend);
  assert.ok(lobbyDm(run, meta, st(), friend, '你在哪', t, rnd).ok);
  for (let s = 0; s < 30; s += 5) lobbyTick(run, meta, st(), t + s * 1000, rnd);
  const k = run.lobby.dms[friend];
  assert.ok(k.some((m) => !m.me && /km/.test(m.text)), '问位置要报公里数');
  // 私信里的求助
  k.push({ at: t, text: '能再匀点药吗', act: 'help', need: { res: 'med', qty: 1, label: '药品', unit: '盒' }, state: 'open' });
  const med = run.med;
  run.lobby.rel[friend] = { s: 4 };
  assert.ok(lobbyDmAct(run, meta, st(), friend, k.length - 1, t, rnd).ok);
  assert.equal(run.med, med - 1);
  const pf = lobbyProfile(run, st(), friend);
  assert.ok(pf.relName === '熟人' || pf.relName === '过命交情', pf.relName);
  // 位置往前走
  const km0 = run.lobby.pos['老K']?.km ?? 0;
  run.day += 2;
  lobbyTick(run, meta, st(), t + 5_000_000, rnd);
  const L2 = run.lobby; LOST = null;
  const back = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
  assert.ok(Object.keys(back.lobby.dms).length >= 2, '读档后私信还在');
});
var LOST;

test('公路怪事：大厅里没人报过的招手的人，多半不是人；开过去可能冻死个真人；镜像车旁踩刹车会撞上', async () => {
  const { applyRoadHorror } = await import('../src/engine/gameEngine.js?v=133');
  let real = 0, it = 0;
  for (let i = 0; i < 200; i++) {
    const { run, meta } = fresh(); run.armor = 100; run.morale = 70;
    const r = applyRoadHorror(run, meta, 'hitch_stop');
    if (r.real) { real++; assert.ok(run.morale > 70 && (run.bioCrystals || 0) >= 1); }
    if (r.it) { it++; assert.ok(run.armor < 100 && run.otherworldMark === 2); }
  }
  assert.ok(real > 25 && real < 80 && it > 120, `真人 ${real} 次、不是人 ${it} 次`);
  const { run, meta } = fresh(); run.armor = 100;
  const h = applyRoadHorror(run, meta, 'mirror_hit');
  assert.ok(run.armor < 100 && h.bad);
  assert.ok(run.lobby.posts.some((p) => /一模一样/.test(p.text)), '频道里要有人看见');
  assert.equal(applyRoadHorror(run, meta, 'mirror_pass').text, '它开进了雾里');
});

test('规则手册：听来的有真有假；路上亲身经历会证实或推翻', async () => {
  const { lobbyRules, RULES } = await import('../src/engine/lobbyChat.js?v=133');
  const { applyRoadHorror } = await import('../src/engine/gameEngine.js?v=133');
  const { run, meta, st } = fresh(); const rnd = seeded(4);
  for (let s = 0; s < 3600; s += 5) lobbyTick(run, meta, st(), 8_000_000 + s * 1000, rnd);
  const heard = lobbyRules(run);
  assert.ok(heard.length >= 5, `一小时只听到 ${heard.length} 条`);
  assert.ok(heard.some((r) => r.fake), '假的规矩也会混进来');
  run.stance = 'stealth';
  applyRedLight(run, meta, { ran: false, count: 4 }, seeded(2));
  assert.equal(run.lobby.rules.r_red.status, 'true');
  assert.equal(run.lobby.rules.f_engine.status, 'false', '熄灯等红灯它们照样回头：这条是假的');
  const r = applyRoadHorror(run, meta, 'straggler_hit');
  assert.ok(r.bad && run.lobby.rules.r_three.status === 'true' && run.lobby.rules.f_green.status === 'false');
  assert.equal(RULES.filter((x) => x.fake).length, 5);
});

test('长线故事：带孩子的妈妈按天推进，选项扣东西、记交情；放着不回两天也会往下走', async () => {
  const { lobbyDmAct } = await import('../src/engine/lobbyChat.js?v=133');
  const { run, meta, st } = fresh(10, 120); const rnd = seeded(6);
  let t = 9_000_000;
  const tick = (sec) => { for (let s = 0; s < sec; s += 5) { lobbyTick(run, meta, st(), t, rnd); t += 5000; } };
  tick(120);
  const dm = () => run.lobby.dms['带娃上路'] || [];
  assert.ok(dm().some((m) => m.arc === 'arc_mom' && m.state === 'open'), '第 10 天妈妈该来私信了');
  let i = dm().findIndex((m) => m.arc === 'arc_mom' && m.state === 'open');
  assert.ok(lobbyDmAct(run, meta, st(), '带娃上路', i, t, rnd, 0).ok);
  run.day = 12; tick(120);
  i = dm().findIndex((m) => m.arc === 'arc_mom' && m.state === 'open' && m.stage === 1);
  assert.ok(i >= 0, '第 12 天该问药了');
  const med = run.med;
  assert.ok(lobbyDmAct(run, meta, st(), '带娃上路', i, t, rnd, 0).ok);
  assert.equal(run.med, med - 1);
  assert.ok(run.lobby.arcs.arc_mom.flags.gaveMed);
  // 后面几段：不回也会推进，直到结局
  for (let d = 14; d <= 24; d++) { run.day = d; tick(100); }
  assert.ok(run.lobby.arcs.arc_mom.done, '故事应该走完');
  const back = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
  assert.ok(back.lobby.arcs.arc_mom.done);
});

test('大厅和公路接上：求救的人就在这段路上；停车当面帮了他，开过去他会在频道里说', async () => {
  const { lobbyRoadsideFor } = await import('../src/engine/lobbyChat.js?v=133');
  const { applyRoadHorror } = await import('../src/engine/gameEngine.js?v=133');
  const { run, meta, st } = fresh(); const rnd = seeded(11);
  const L = ensureLobby(run);
  // 前方 30km 有人求救
  L.posts.unshift({ id: 'h_test', who: L.me === '老周' ? '阿杰' : '老周', kind: 'help', km: run.km + 30, need: { res: 'fuel', label: '柴油', unit: 'L', qty: 5 }, state: 'open', at: 1, text: '车抛锚了' });
  assert.equal(lobbyRoadsideFor(run, 20), null, '这段路开不到他那里');
  const info = lobbyRoadsideFor(run, 45);
  assert.ok(info && info.postId === 'h_test' && !info.scam);
  const fuel0 = run.fuel, m0 = run.morale;
  const r = applyRoadHorror(run, meta, 'hitch_stop', rnd, { postId: info.postId, who: info.who });
  assert.ok(r.real && r.text.includes(info.who));
  assert.equal(run.fuel, fuel0 - 5, '他要的油当面搬给了他');
  assert.ok(run.morale > m0 && L.posts.find((p) => p.id === 'h_test').state === 'closed');
  assert.equal(run.lobby.rules.r_lobby.status, 'true');
  // 钓鱼帖：车对得上，人不是
  L.posts.unshift({ id: 'h_scam', who: '老周', kind: 'help', km: run.km + 10, need: { res: 'food', label: '口粮', unit: '份', qty: 1 }, state: 'open', scam: true, at: 2, text: '救命' });
  run.armor = 100;
  const r2 = applyRoadHorror(run, meta, 'hitch_stop', rnd, { postId: 'h_scam', who: '老周' });
  assert.ok(r2.it && run.armor < 100);
  assert.equal(run.lobby.rules.r_lobby.status, 'half', '大厅里报过的也不一定是人：这条只对一半');
});

test('隧道：灯灭了别停车；停了它会走到挡风玻璃前面', async () => {
  const { applyRoadHorror } = await import('../src/engine/gameEngine.js?v=133');
  const { run, meta } = fresh(); run.armor = 100; run.morale = 70;
  const ok = applyRoadHorror(run, meta, 'tunnel_through');
  assert.ok(!ok.bad && run.armor === 100);
  assert.equal(run.lobby.rules.r_tunnel.status, 'true');
  const bad = applyRoadHorror(run, meta, 'tunnel_stop');
  assert.ok(bad.bad && run.armor < 100 && run.morale < 70 && run.otherworldMark === 2);
  assert.equal(run.lobby.rules.f_tunnel.status, 'false');
  assert.ok(run.lobby.posts.some((p) => /隧道/.test(p.text)), '频道里有人说起那条隧道');
});
