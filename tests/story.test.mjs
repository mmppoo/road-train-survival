// 主线「冷核」测试：每一章按顺序出现在自己的战区、六个结局都能走到、抉择标记都有后果、读档后同一幕还在。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HIGHWAY_ZONES, ENDINGS_CATALOG, GOLDEN_FINGERS, ORIGINS } from '../src/data/catalog.js?v=130';
import { getNextMainStory, skipMissedStory, migrateStory, resolveStoryEnding } from '../src/data/mainStory.js?v=130';
import {
  createInitialMeta, createNewRun, chooseEventOption, serializeRun, deserializeRun, restorePendingEvent,
} from '../src/engine/gameEngine.js';

function newRun(carId = 'tricycle', runs = 0) {
  const meta = createInitialMeta();
  meta.runs = runs;
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0) || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: ORIGINS[0].id, fingerId: finger.id, carId, ascension: 0 });
  return { meta, run };
}

// 按「选项文字里含哪个词」来选；没写的场景选第一个能选的
function choose(run, meta, want) {
  const ev = run.pendingEvent;
  const ok = ev.choices.map((c, i) => ({ c, i })).filter(({ c }) => !c.check || c.check(run));
  const words = want[ev.id] || [];
  const hit = ok.find(({ c }) => words.some((w) => c.label.includes(w) || (c.tag || '').includes(w)));
  const pick = hit || ok.find(({ c }) => !c.combatNeed) || ok[0];
  chooseEventOption(run, meta, pick.i);
  return pick.c.label;
}

// 只走剧情：跳过前七天，沿途每 30km 看一眼该不该出剧情
function playStory({ carId = 'tricycle', runs = 0, want = {}, before = () => {}, metaPatch = null } = {}) {
  const { meta, run } = newRun(carId, runs);
  if (metaPatch) Object.assign(meta, metaPatch);
  const seen = [];
  assert.equal(run.pendingEvent?.id, 'main_prologue', '开局应先弹序章');
  seen.push({ id: 'main_prologue', km: 0, pick: choose(run, meta, want) });
  run.phase = 'highway';
  run.day = 8;
  run.fuel = 200; run.scrap = 200; run.med = 10; run.goldLoot = 10; run.armor = 999;
  for (let km = 20; km <= 990; km += 30) {
    run.km = km;
    before(run, km);
    skipMissedStory(run);
    const ev = getNextMainStory(run, meta);
    if (!ev) continue;
    run.pendingEvent = ev;
    seen.push({ id: ev.id, km, pick: choose(run, meta, want) });
  }
  return { meta, run, seen };
}

test('九章按顺序出现，各自落在写好的战区里', () => {
  const zoneOf = { main_ch1: 1, main_ch2: 1, main_ch3: 2, main_ch4: 2, main_ch5: 3, main_ch6: 3, main_ch7: 4, main_ch8: 5, main_ch9: 5 };
  for (const carId of ['ebike', 'tricycle', 'wuling', 'bus']) {
    const { seen } = playStory({ carId });
    const main = seen.filter((s) => s.id.startsWith('main_ch'));
    assert.deepEqual(main.map((s) => s.id), Object.keys(zoneOf), `${carId} 章节顺序不对：${main.map((s) => s.id)}`);
    for (const s of main) {
      const z = HIGHWAY_ZONES[zoneOf[s.id] - 1];
      assert.ok(s.km >= z.kmStart && s.km < z.bossKm, `${carId} ${s.id} 出现在 ${s.km}km，不在${z.short}`);
    }
  }
});

test('六个结局都能走到，而且都登记在结局图鉴里', () => {
  const routes = {
    open: { want: { main_ch5: ['念到所有频段'], main_ch9: ['公共广播'] } },
    spring: { want: { main_ch7: ['关停冷核'], main_ch9: ['掉头'] } },
    inside: { want: { main_ch5: ['船票'], main_ch8: ['放在桌上'], main_ch9: ['报你的名字'] } },
    seize: { want: { main_ch7: ['军工残部'], main_ch9: ['撞开侧门'] }, before: (run, km) => { if (km >= 600) run.rep.military = 40; } },
    last: { runs: 2, want: { main_ch9: ['砸了'] } },
    queue: { want: { main_ch9: ['排队'] } },
  };
  for (const [ending, r] of Object.entries(routes)) {
    const { meta, run } = playStory(r);
    assert.equal(run.worldFlags.m_ending, ending, `走不到结局 ${ending}，实际 ${run.worldFlags.m_ending}`);
    const desc = resolveStoryEnding(run, meta);
    assert.equal(desc.id, `end_story_${ending}`);
    assert.ok(ENDINGS_CATALOG.some((e) => e.id === desc.id), `${desc.id} 没登记进结局图鉴`);
    assert.ok(desc.desc.length > 60 && desc.epilogue.length >= 1, `${ending} 结局文字太短或没有尾声`);
  }
});

test('不同抉择会让后面的章节变样（选项不是摆设）', () => {
  const a = playStory({ want: { main_ch2: ['拷进黑匣子'] } });
  const b = playStory({ want: { main_ch2: ['卖给黑市'] } });
  const ch3 = (r) => r.seen.find((s) => s.id === 'main_ch3').pick;
  assert.notEqual(ch3(a), ch3(b), '第二章选得不同，第三章的解法应不同');
  const c = playStory({ want: { main_ch5: ['船票'] } });
  const d = playStory({ want: { main_ch5: ['念到所有频段'] } });
  assert.ok(c.run.worldFlags.m_deal && !d.run.worldFlags.m_deal);
  assert.ok(c.seen.find((s) => s.id === 'main_ch8').pick !== d.seen.find((s) => s.id === 'main_ch8').pick, '第五章选得不同，第八章应不同');
});

test('每局有一条随车支线，三幕走完', () => {
  const { run, seen } = playStory({ want: { main_ch1: ['上车'] } });
  const side = seen.filter((s) => s.id.startsWith('side_'));
  assert.equal(side.length, 3, `支线应有三幕，实际 ${side.map((s) => s.id)}`);
  assert.ok(side.every((s) => s.id.startsWith(`side_${run.worldFlags.m_side}_`)), '三幕应是同一条支线');
});

test('抉择标记都有后果：设了的标记，后文都会读到', () => {
  const src = fs.readFileSync(new URL('../src/data/mainStory.js', import.meta.url), 'utf8');
  const set = new Set([...src.matchAll(/flags\(s\)\.(m_\w+)\s*=(?!=)/g)].map((m) => m[1]));
  const reads = new Set([...src.matchAll(/(?:\bf|flags\(run\)|worldFlags)\??\.(m_\w+)\b(?!\s*=(?!=))/g)].map((m) => m[1]));
  const unread = [...set].filter((k) => !reads.has(k));
  assert.deepEqual(unread, [], `这些抉择没有任何后果：${unread.join('、')}`);
});

test('刷新页面后，每一章都原样还在', () => {
  const { meta, run } = newRun('tricycle');
  chooseEventOption(run, meta, 0);
  run.phase = 'highway';
  run.day = 8;
  run.fuel = 200; run.scrap = 200; run.med = 10; run.goldLoot = 10;
  for (let km = 20; km <= 990; km += 30) {
    run.km = km;
    skipMissedStory(run);
    const ev = getNextMainStory(run, meta);
    if (!ev) continue;
    run.pendingEvent = ev;
    const back = deserializeRun(JSON.parse(JSON.stringify(serializeRun(run))));
    restorePendingEvent(back, meta);
    assert.equal(back.pendingEvent?.id, ev.id, `${ev.id} 刷新后丢了`);
    assert.equal(back.pendingEvent.text, ev.text, `${ev.id} 刷新后文字变了`);
    chooseEventOption(run, meta, ev.choices.findIndex((c) => !c.combatNeed && (!c.check || c.check(run))));
  }
});

test('主线上线前的老存档能接上：先补演回忆版序章，再按旧气象线进度接着演，不重复出已经演过的戏', () => {
  const { meta, run } = newRun('ebike');
  chooseEventOption(run, meta, 0);
  delete run.arcProgress.arc_main;
  delete run.arcProgress.arc_side;
  run.phase = 'highway';
  run.day = 13;
  run.km = 175;
  run.arcProgress.arc_meteor = 1;
  run.worldFlags.meteor_trace = true;
  migrateStory(run);
  assert.equal(run.worldFlags.m_core_data, true);
  skipMissedStory(run);
  const flash = getNextMainStory(run, meta);
  assert.equal(flash?.id, 'main_prologue', '老存档先补演回忆版序章');
  assert.ok(flash.title.includes('回忆'));
  run.pendingEvent = flash;
  chooseEventOption(run, meta, 0);
  assert.equal(run.arcProgress.arc_main, 3, '旧气象站那一幕演过了，序章之后应接在第三章前');
  assert.equal(getNextMainStory(run, meta), null, '175km 不该再补演第一、二章');
  run.km = 215;
  assert.equal(getNextMainStory(run, meta)?.id, 'main_ch3');
});

test('剧情文字里没有英文、没有真实品牌名、没有敏感编号', () => {
  const src = fs.readFileSync(new URL('../src/data/mainStory.js', import.meta.url), 'utf8');
  const strings = [...src.matchAll(/'([^'\n]*[一-龥][^'\n]*)'/g)].map((m) => m[1]);
  const bad = strings.filter((t) => /[A-Za-z]{3,}/.test(t.replace(/\$\{[^}]*\}/g, '')) || /731|兰博|保时捷|特斯拉|奔驰|雅迪|捷安特|五菱|宇通|卡特彼勒/.test(t));
  assert.deepEqual(bad, []);
});

test('前七天被别的事件占了位置、直接跳到第 8 天的局，上公路后补演回忆版序章', () => {
  const { meta, run } = newRun('ebike');
  run.pendingEvent = null; // 序章没选就跳到了第 8 天
  run.phase = 'highway';
  run.day = 8;
  run.km = 30;
  skipMissedStory(run);
  const ev = getNextMainStory(run, meta);
  assert.equal(ev?.id, 'main_prologue');
  assert.ok(ev.title.includes('回忆'));
});

test('真结局「终止回溯」要好几世才能解锁：先打出过开门和春天会来，且第 5 世以后', () => {
  const want = { main_ch7: ['先拷日志，再关停'], main_ch9: ['终止回溯'] };
  // 第一世：没有这个选项
  const first = playStory({ want });
  assert.notEqual(first.run.worldFlags.m_ending, 'true');
  // 第 6 世、见过两个结局：能走到
  const { meta, run, seen } = (() => {
    const r = playStory({ runs: 5, want, before: () => {} });
    return r;
  })();
  assert.notEqual(run.worldFlags.m_ending, 'true', '没见过开门和春天会来时不该解锁');
  const vet = (() => {
    const m0 = { runs: 5, unlockedEndings: ['end_story_open', 'end_story_spring'] };
    return playStory({ runs: 5, want, metaPatch: m0 });
  })();
  assert.equal(vet.run.worldFlags.m_ending, 'true');
  const e = resolveStoryEnding(vet.run, vet.meta);
  assert.equal(e.id, 'end_story_true');
  assert.ok(ENDINGS_CATALOG.some((x) => x.id === 'end_story_true'));
  void meta; void seen;
});
