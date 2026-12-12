// 选择题事件和上方画面同步：每个事件都能配出场景，用到的模型都存在。
import test from 'node:test';
import assert from 'node:assert/strict';
import { eventSceneFor } from '../src/ui/eventScenes.js?v=136';
import { HIGHWAY_EVENTS } from '../src/data/events.js?v=136';
import { CREATURE_KINDS } from '../src/ui/creatureModels.js?v=136';
import { PROP_KINDS } from '../src/ui/roadsideProps.js?v=136';
import { EVENT_PROP_KINDS } from '../src/ui/eventProps.js?v=136';
import { HERO_COATS, HERO_WEAPONS } from '../src/ui/heroModel.js?v=136';

function check(desc, label) {
  assert.ok(desc && desc.kind === 'scene' && desc.actors.length > 0, `${label} 没有场景`);
  for (const a of desc.actors) {
    if (a.t === 'creature') assert.ok(CREATURE_KINDS.includes(a.kind), `${label} 用了不存在的怪物 ${a.kind}`);
    else if (a.t === 'prop') assert.ok(PROP_KINDS.includes(a.kind), `${label} 用了不存在的摊位 ${a.kind}`);
    else if (a.t === 'eprop') assert.ok(EVENT_PROP_KINDS.includes(a.kind), `${label} 用了不存在的道具 ${a.kind}`);
    else if (a.t === 'npc') {
      assert.ok(HERO_COATS.includes(a.coat), `${label} 用了不存在的外衣 ${a.coat}`);
      assert.ok(HERO_WEAPONS.includes(a.weapon), `${label} 用了不存在的武器 ${a.weapon}`);
    } else assert.fail(`${label} 有未知演员 ${a.t}`);
    assert.ok(Number.isFinite(a.x) && Number.isFinite(a.z) && a.z < -8, `${label} 演员站位不对`);
  }
}

test('27 个公路事件都有专门的场景', () => {
  for (const ev of HIGHWAY_EVENTS) check(eventSceneFor(ev, { km: 100 }), ev.id);
});

test('主线九章、序章、支线、四个派系的守关 Boss 都有场景', () => {
  for (const id of ['main_prologue', 'main_ch1', 'main_ch2', 'main_ch3', 'main_ch4', 'main_ch5', 'main_ch6', 'main_ch7', 'main_ch8', 'main_ch9', 'side_zhou_1']) {
    check(eventSceneFor({ id, title: '' }, { km: 100 }), id);
  }
  check(eventSceneFor({ id: 'main_ch8', title: '灰大衣' }, {}), '第八章灰大衣');
  for (const faction of ['human', 'mutant', 'mech', 'eldritch']) {
    const d = eventSceneFor({ id: `boss_${faction}`, faction }, {});
    check(d, `守关 ${faction}`);
    assert.ok(d.actors.some((a) => a.t === 'creature' && a.s > 1), '守关 Boss 领头的应该更大');
  }
});

test('没专门配过的事件按配图和文字兜底，不会空着', () => {
  check(eventSceneFor({ id: 'arc_x', banner: './assets/images/mon_rogue_mech.jpg' }, {}), '机械配图');
  check(eventSceneFor({ id: 'arc_y', title: '雪夜里的劫匪车队' }, {}), '劫匪文字');
  check(eventSceneFor({ id: 'arc_z', title: '什么都不像' }, {}), '完全没线索');
  assert.equal(eventSceneFor(null), null);
});

test('真实的守关、无尽霸主、残骸、其他锚点车队事件：派系对、不掉到篝火兜底', async () => {
  const g = await import('../src/engine/gameEngine.js?v=136');
  const { HIGHWAY_ZONES } = await import('../src/data/catalog.js?v=136');
  const { WRECK_NOTES, PLAYER_MIRRORS } = await import('../src/data/events.js?v=136');
  const meta = g.createInitialMeta();
  const run = g.createNewRun(meta, { originId: 'worker', fingerId: 'space', carId: 'wuling' });
  run.phase = 'highway';
  const refs = [...HIGHWAY_ZONES.map((z) => ({ kind: 'zoneBoss', zone: z.id })), { kind: 'endless', ring: 2 },
    ...WRECK_NOTES.map((w) => ({ kind: 'wreck', km: w.km })), ...PLAYER_MIRRORS.map((m) => ({ kind: 'mirror', id: `mirror_${m.id}` }))];
  const FAC = { human: 'raider', mutant: 'bear', mech: 'snowbot', eldritch: 'wraith' };
  for (const ref of refs) {
    run.pendingEvent = null;
    run.pendingEventRef = ref;
    assert.ok(g.restorePendingEvent(run, meta), `${JSON.stringify(ref)} 刷新后没恢复出来`);
    const ev = run.pendingEvent;
    const d = eventSceneFor(ev, run);
    check(d, ev.id);
    assert.ok(!d.actors.some((a) => a.kind === 'campfire') || ev.id.startsWith('mirror_'), `${ev.id} 掉到了篝火兜底`);
    if (ev.faction && FAC[ev.faction] && !ev.id.startsWith('mirror_')) { // 锚点车队是人，不是怪
      const lead = d.actors.find((a) => a.t === 'creature' && a.s > 1);
      assert.equal(lead?.kind, FAC[ev.faction], `${ev.id} 领头的不是 ${ev.faction} 派系`);
    }
  }
});
