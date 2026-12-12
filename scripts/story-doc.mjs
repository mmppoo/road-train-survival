// 从游戏数据导出主线「冷核」剧本，写到 docs/剧本_冷核.md，保证文档和游戏里一字不差。
// 用法：node scripts/story-doc.mjs
import fs from 'node:fs';
import { GOLDEN_FINGERS, ORIGINS } from '../src/data/catalog.js?v=136';
import { getNextMainStory, skipMissedStory, resolveStoryEnding } from '../src/data/mainStory.js?v=136';
import { createInitialMeta, createNewRun, chooseEventOption } from '../src/engine/gameEngine.js';

const out = [];
const w = (s = '') => out.push(s);

function newRun(carId, runs = 0, crew = []) {
  const meta = createInitialMeta();
  meta.runs = runs;
  if (runs) meta.lastDeath = { km: 512, day: 21, zone: '酸雨重工', car: '三轮车' };
  const finger = GOLDEN_FINGERS.find((f) => (meta.fingerLevels[f.id] || 0) > 0) || GOLDEN_FINGERS[0];
  const run = createNewRun(meta, { originId: ORIGINS[0].id, fingerId: finger.id, carId, ascension: 0 });
  for (const id of crew) run.crew.push({ id, name: id, role: '', bond: 25 });
  return { meta, run };
}

// 选项的结果文字：在存档副本上试跑一次，不动真存档
function preview(run, meta, idx) {
  const copy = structuredClone({ ...run, pendingEvent: null, intel: [...(run.intel || [])] });
  copy.intel = new Set(copy.intel);
  const helpers = {
    resolveCombat: () => ({ won: true, dmg: 0, log: '（战斗胜利）' }),
    recruitCrew: (s, id) => { s.crew.push({ id, name: id, bond: 25 }); return true; },
  };
  try { return run.pendingEvent.choices[idx].effect(copy, helpers); } catch (e) { return `（预览失败：${e.message}）`; }
}

function dumpScene(run, meta) {
  const ev = run.pendingEvent;
  w(`### ${ev.title}`);
  w(`*${ev.speaker}*`);
  w();
  for (const line of ev.text.split('\n')) w(`> ${line}`);
  w();
  ev.choices.forEach((c, i) => {
    w(`${i + 1}. **${c.label}**（${c.tag}）`);
    const r = preview(run, meta, i);
    if (r) w(`   - ${String(r).replace(/\n/g, ' ')}`);
  });
  w();
}

// 沿主线走一遍，每一幕都导出来，按给定的选择往下走
function walk({ carId = 'tricycle', runs = 0, crew = [], want = {}, onlySide = false, before = () => {}, seenEndings = [] }) {
  const { meta, run } = newRun(carId, runs, crew);
  meta.unlockedEndings = [...seenEndings];
  if (!onlySide) dumpScene(run, meta);
  chooseEventOption(run, meta, 0);
  run.phase = 'highway'; run.day = 8; run.fuel = 200; run.scrap = 200; run.med = 10; run.goldLoot = 10; run.armor = 999;
  for (let km = 20; km <= 990; km += 30) {
    run.km = km;
    before(run, km);
    skipMissedStory(run);
    const ev = getNextMainStory(run, meta);
    if (!ev) continue;
    run.pendingEvent = ev;
    const isSide = ev.id.startsWith('side_');
    if (onlySide ? isSide : !isSide) dumpScene(run, meta);
    const words = want[ev.id] || [];
    const ok = ev.choices.map((c, i) => ({ c, i })).filter(({ c }) => !c.check || c.check(run));
    const pick = ok.find(({ c }) => words.some((x) => c.label.includes(x))) || ok.find(({ c }) => !c.combatNeed) || ok[0];
    chooseEventOption(run, meta, pick.i);
  }
  return { meta, run };
}

w('# 主线剧本《冷核》');
w();
w('> 本文由 `node scripts/story-doc.mjs` 从游戏数据自动导出，和游戏里的文字一字不差。改剧情请改 `src/data/mainStory.js`，再重新导出。');
w();
w('## 设定');
w();
w('- **玩家是「锚点」**：前世死在极寒公路上，被手里的行车黑匣子送回灾变前七天。路边的荒野路碑残骸、拦路的别人车队、全球短波频道里的人，都是别的锚点（半网游的那一半）。');
w('- **方舟只有三千二百个座位**：锚点之间既是同路人，也是抢座位的对手。');
w('- **寒潮不是天灾**：方舟议会主导的「冷核工程」人工降温失控，议会早就知道，提前定好了方舟名单。黑匣子是冷核工程的「锚点记录仪」，一次次把人送回去重试关停。');
w('- **主要人物**：温叙（议会撤离委员会，灰大衣，说话温和）；沈秋（冷核押运防卫组工程师，知道关停密钥）；老周（前世替你修车冻死在冰桥）；周立、阿琴、豆豆（第一章被推下专列的一家）；阿青（短波里另一个锚点，开冷链车拉胰岛素）。');
w();
w('## 排期（每一幕绑在自己的战区里，过了战区没触发就跳过）');
w();
w('| 幕 | 位置 | 关键抉择 | 影响到 |');
w('|---|---|---|---|');
w('| 序章 | 前七天第一刻 | 立誓：救人 / 自保 / 追查 | 结局里回看誓言做到没有 |');
w('| 第一章 最后一班车 | 第一战区前段 | 收留一家三口 / 拍下名单 / 捡物资 | 支线「一家三口」、第五章、第九章、尾声 |');
w('| 第二章 还在发信号的气象站 | 第一战区后段 | 拷日志 / 卖给鸦爷 / 砸天线 | 第三章解法、第八章援军 |');
w('| 第三章 押运车里的人 | 第二战区前段 | 识别码 / 和鸦爷合作 / 硬打 | 第八章援军 |');
w('| 第四章 第十五天 | 第二战区后段 | 前世断轴处：谁下去修车（或救不救老周） | 老周去留、尾声 |');
w('| 第五章 三千二百个名字 | 第三战区前段 | 船票交易 / 广播名单 / 将计就计 | 第八章走哪条路、第九章可选结局 |');
w('| 第六章 9901 | 第三战区后段 | 沈秋坦白（或她的遗言） | 第七章能否关停 |');
w('| 第七章 塔 | 第四战区前段 | 关停 / 取证 / 交给军方 / 绕开 | 第九章可选结局 |');
w('| 第八章 峡谷（或 灰大衣） | 第五战区前段 | 硬打 / 智取 / 活捉温叙 / 交出黑匣子 | 第九章可选结局 |');
w('| 第九章 门 | 第五战区后段 | 选结局 | 七个结局（真结局要好几世才能解锁） |');
w('| 支线三幕 | 第三、四、五战区 | 按车上的人：老周 / 苏婉 / 一家三口 / 阿青 | 尾声 |');
w();
w('## 主线（一条完整走法：收留一家人、拷日志、广播名单、拿密钥取证、开门）');
w();
const main = walk({ want: { main_ch1: ['上车'], main_ch2: ['拷进'], main_ch5: ['念到所有频段'], main_ch7: ['拷走'], main_ch9: ['公共广播'] } });
w('## 其他分支里会变的几幕');
w();
w('### 两轮车版本（第一章、第四章）');
w();
walk({ carId: 'ebike', want: {}, onlySide: false });
w('### 没去找老周、也没遇上沈秋时（第四章、第六章）');
w();
walk({ want: { main_ch2: ['卖给黑市'], main_ch5: ['船票'], main_ch8: ['放在桌上'] } });
w('### 第二世以后（序章、第七章、第九章多出「最后一世」）');
w();
walk({ runs: 2, crew: ['zhou', 'shenqiu'], want: { main_ch5: ['假装答应'], main_ch9: ['砸了'] } });
w('## 支线');
w();
w('### 老周');
w();
walk({ crew: ['zhou'], onlySide: true, want: { side_zhou_1: ['绕过去'], side_zhou_2: ['药品'] } });
w('### 苏婉');
w();
walk({ crew: ['suwan'], onlySide: true, want: { main_ch1: ['拍下'], main_ch4: ['不停'], side_suwan_1: ['停一夜'], side_suwan_2: ['接到你车上'] } });
w('### 一家三口');
w();
walk({ onlySide: true, want: { main_ch1: ['上车'], main_ch4: ['不停'], side_family_1: ['让他干'], side_family_2: ['药品'] } });
w('### 阿青（车上没人可牵挂时）');
w();
walk({ onlySide: true, want: { main_ch1: ['拍下'], main_ch4: ['不停'], side_aqing_1: ['一起走'], side_aqing_2: ['掉头'] } });
w('## 结局');
w();
const routes = [
  ['终止回溯（真结局）', { runs: 5, seenEndings: ['end_story_open', 'end_story_spring'], crew: ['zhou'], want: { main_ch1: ['上车'], main_ch7: ['先拷日志'], main_ch9: ['终止回溯'] } }],
  ['开门', { want: { main_ch1: ['上车'], main_ch5: ['念到所有频段'], main_ch9: ['公共广播'] } }],
  ['春天会来', { crew: ['zhou'], want: { main_ch7: ['关停'], main_ch9: ['掉头'] } }],
  ['门里的人', { want: { main_ch1: ['上车'], main_ch5: ['船票'], main_ch8: ['放在桌上'], main_ch9: ['报你的名字'] } }],
  ['新的议会', { want: { main_ch7: ['军工残部'], main_ch9: ['撞开侧门'] }, before: (r, km) => { if (km >= 600) r.rep.military = 40; } }],
  ['最后一世', { runs: 2, want: { main_ch9: ['砸了'] } }],
  ['排队的人', { want: { main_ch9: ['排队'] } }],
];
for (const [name, r] of routes) {
  const saved = out.length;
  const { meta, run } = walk(r);
  out.length = saved;
  const e = resolveStoryEnding(run, meta);
  w(`### ${e.title}（${e.grade}）`);
  w();
  for (const line of e.desc.split('\n')) w(`> ${line}`);
  w();
  for (const line of e.epilogue) w(`- ${line}`);
  w();
}
w('死亡结局沿用各战区原有的结局，末尾按这一局的抉择补一句（比如收留过一家人：「黑匣子亮起来之前，你最后听见的是豆豆在后座叫你的声音……」），并记下死在哪，下一世的序章会想起来。');
void main;

fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/剧本_冷核.md', out.join('\n') + '\n');
console.log(`已导出 docs/剧本_冷核.md，${out.length} 行`);
