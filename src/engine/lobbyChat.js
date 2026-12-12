// 大厅短波频道：路上其他「锚点」车主一直在说话
// - 求助（缺油缺药，有的是真的、有的是钓鱼，没人帮的会越来越慌，最后可能断了信号）
// - 问询（问前面的路、问温度、问摊子、问红灯的规矩；你开过那段就能回答）
// - 组队（车队招人，有门槛；跟队期间撞障碍伤害小、到站分废铁）
// - 交易、闲聊、目击（红绿灯和过马路的东西）
// 只管数据，不碰界面；时间用真实毫秒（now），随机数可注入，方便测试。

export const LOBBY_MAX = 90;

// 频道里的人：昵称 + 车 + 说话习惯（terse 简短 / chatty 话多 / old 老派 / young 年轻网络用语 / calm 冷静 / anxious 焦虑）
const PEOPLE = [
  ['冻梨不冻', '五菱宏光', 'young'], ['老K', '解放半挂', 'terse'], ['川A阿杰', '哈弗H6', 'chatty'], ['南下的猫', '电驴', 'young'],
  ['别催我在开', '大众朗逸', 'anxious'], ['零下一百度的风', '坦克300', 'calm'], ['东北虎妞', '皮卡', 'chatty'], ['修车的小黄', '依维柯', 'old'],
  ['柴油自由', '冷链车', 'terse'], ['早睡早起', '老捷达', 'calm'], ['带娃上路', '房车', 'anxious'], ['阿肆', '三轮', 'terse'],
  ['不吃香菜', '二手卡罗拉', 'young'], ['夜班司机', '出租车', 'calm'], ['雪地胎永不眠', '皮卡', 'chatty'], ['退伍老兵周', '坦克300', 'old'],
  ['半截烟', '解放半挂', 'terse'], ['鹤岗来的', '五菱宏光', 'chatty'], ['豫C王哥', '依维柯', 'old'], ['青岛蛤蜊', '电驴', 'young'],
  ['胖虎开大车', '解放半挂', 'chatty'], ['程序员不加班了', '特斯拉', 'calm'], ['三轮车也是车', '三轮', 'young'], ['西北狼', '越野改装', 'terse'],
  ['苏E小陈', '大众朗逸', 'anxious'], ['阿婆的面包车', '五菱宏光', 'old'], ['喵喵队长', '房车', 'young'], ['熬夜冠军', '二手卡罗拉', 'young'],
  ['一路向南', '哈弗H6', 'calm'], ['桂林米粉', '电驴', 'chatty'], ['别回头', '老捷达', 'terse'], ['数羊的人', '校车', 'anxious'],
  ['拾荒者阿七', '三轮', 'terse'], ['白大褂', '救护车', 'calm'], ['车灯别关', '皮卡', 'anxious'], ['山城棒棒', '电驴', 'chatty'],
  ['老张修理铺', '依维柯', 'old'], ['粤B靓仔', '特斯拉', 'young'], ['等雪停', '老捷达', 'calm'], ['迷路的鹿', '二手卡罗拉', 'anxious'],
  ['守夜人', '越野改装', 'terse'], ['赵老师', '校车', 'old'], ['打工人小美', '电驴', 'young'], ['隔壁老宋', '五菱宏光', 'chatty'],
  ['罐头分你一半', '冷链车', 'calm'], ['柒柒', '大众朗逸', 'young'], ['北纬三十度', '哈弗H6', 'calm'], ['冬眠失败', '房车', 'chatty'],
  ['稻草人', '三轮', 'terse'], ['九零后老司机', '解放半挂', 'chatty'], ['鲸落', '越野改装', 'calm'], ['后视镜里没人', '老捷达', 'anxious'],
];
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
const ri = (a, b, rnd) => a + Math.floor(rnd() * (b - a + 1));

function personOf(name) { const p = PEOPLE.find((x) => x[0] === name) || PEOPLE[0]; return { name: p[0], car: p[1], style: p[2] }; }
function tierOf(name) { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 1 + (h % 3); }   // 每个人车的阶位固定

// 说话习惯：同一句话，不同人说出来不一样
function voice(text, style, rnd) {
  let t = text;
  if (style === 'terse') t = t.replace(/[，,]?(兄弟们|各位|家人们)[，,]?/g, '').replace(/[。]$/, '');
  if (style === 'young') { if (rnd() < 0.35) t = t.replace(/。$/, '') + pick(['', ' 蹲', ' 救命', ' 呜呜', ' 求求了', ' dd'], rnd); }
  if (style === 'old') { if (rnd() < 0.4) t = t.replace(/。?$/, '。') ; t = t.replace(/卧槽|我靠/g, '哎'); }
  if (style === 'anxious' && !t.startsWith('@')) { if (rnd() < 0.4) t = t.replace(/[。]?$/, pick(['……', '。。', '…'], rnd)); }
  if (style === 'chatty' && !/^[@+【]/.test(t)) { if (rnd() < 0.3) t = pick(['说真的，', '讲个事，', '我跟你们说，', ''], rnd) + t; }
  return t;
}

function ctxOf(run, stats) {
  const sea = stats?.season?.id || (run.phase === 'prep' ? 'prep' : 'winter');
  return {
    day: run.day || 1, km: Math.round(run.km || 0), prep: run.phase === 'prep', season: sea,
    outT: Math.round(stats?.outsideTemp ?? -40), inT: Math.round(stats?.insideTemp ?? 10),
    zone: stats?.zone?.short || '冰封死城', tier: run.t3Unlocked ? 3 : run.evolved ? 2 : 1,
  };
}
const kmNear = (c, rnd, lo = -180, hi = 160) => Math.max(c.prep ? 0 : 3, Math.round((c.prep ? 0 : c.km) + ri(lo, hi, rnd)));
const hot = (c) => c.season === 'summer';
const cold = (c) => c.season === 'winter' || c.season === 'prep';

// ---------------- 文案池 ----------------
// 每条：kind、权重 w、可用条件 when(c)、make(c, rnd, who, km) → { text, extra? }
const HELP_NEEDS = [
  { res: 'fuel', label: '柴油', unit: 'L', qty: [8, 18] },
  { res: 'food', label: '口粮', unit: '份', qty: [1, 2] },
  { res: 'med', label: '药品', unit: '盒', qty: [1, 1] },
  { res: 'scrap', label: '废铁', unit: '块', qty: [10, 18] },
];
const HELP_LINES = {
  fuel: [
    (k, q, c) => `${k}km 趴窝了，油表见底。谁在附近匀我 ${q}L 柴油，到站双倍还。`,
    (k, q, c) => `求 ${q}L 油，人在 ${k}km 服务区，车里还有个老人。`,
    (k, q, c) => `${k}km，油管冻裂漏光了，补好了但没油。有没有顺路的。`,
    (k, q, c) => hot(c) ? `${k}km 这边柏油都化了，空调开着油耗翻倍，差 ${q}L 到不了下个站。` : `${k}km 熄火了，再不着车暖风就没了。差 ${q}L。`,
  ],
  food: [
    (k, q, c) => `两天没吃东西了，${k}km，谁有多的口粮，${q} 份就行，拿废铁换。`,
    (k, q, c) => `车上三个人，最后一包压缩饼干昨天分完了。${k}km 附近有人吗。`,
    (k, q, c) => `${k}km 被抢了，吃的全没了。不要白给，我拿零件换。`,
  ],
  med: [
    (k, q, c) => cold(c) ? `我朋友脚趾冻黑了，有没有人有冻伤药，${k}km，急。` : `${k}km，同伴中暑昏过去了，谁有药，求求了。`,
    (k, q, c) => `被冰狼咬了，伤口一直在渗血。${k}km，有消炎药的吱一声。`,
    (k, q, c) => `小孩烧到四十度，${k}km。有退烧药的私我，什么都可以换。`,
  ],
  scrap: [
    (k, q, c) => `${k}km 半轴断了，差 ${q} 块废铁焊一下，有人路过吗。`,
    (k, q, c) => `车门被撞掉了，风直接往里灌。${k}km，求点废铁补一下。`,
  ],
};
const ASK_LINES = [
  { when: (c) => !c.prep, make: (c, rnd, k) => ({ text: `前面 ${k}km 那段现在什么情况？有冰面吗`, ask: { km: k, topic: 'road' } }) },
  { when: (c) => !c.prep, make: (c, rnd, k) => ({ text: `有没有人在 ${k}km 附近，现在外面多少度`, ask: { km: k, topic: 'temp' } }) },
  { when: (c) => !c.prep, make: (c, rnd, k) => ({ text: `${k}km 那个路口的灯还亮着吗？我不敢过去`, ask: { km: k, topic: 'light' } }) },
  { when: (c) => !c.prep, make: (c, rnd) => ({ text: '问一下，红灯那个规矩是真的还是吓人的？停下来以后要不要熄火', ask: { topic: 'rule' } }) },
  { when: (c) => !c.prep, make: (c, rnd) => ({ text: '冰渊雪妖那家摊子收不收晶核？我手里两颗，不知道该卖谁', ask: { topic: 'shop' } }) },
  { when: (c) => hot(c), make: (c, rnd) => ({ text: '酷暑怎么扛啊，T1 的车是不是只能晚上开', ask: { topic: 'heat' } }) },
  { when: (c) => cold(c) && !c.prep, make: (c, rnd) => ({ text: '柴暖和电暖到底装哪个？我车太小了只能装一个', ask: { topic: 'cold' } }) },
  { when: (c) => c.prep, make: (c, rnd) => ({ text: '现在还来得及囤东西吗？超市还开着的在哪', ask: { topic: 'prep' } }) },
  { when: (c) => c.prep, make: (c, rnd) => ({ text: '第 8 天真的会断电吗？我家里人都不信', ask: { topic: 'prep' } }) },
  { when: (c) => !c.prep, make: (c, rnd) => ({ text: '有人知道方舟到底还剩多少个座位吗，排行榜那个数准不准', ask: { topic: 'ark' } }) },
];
const TEAM_LINES = [
  (c, k, need, dest) => `【组队】${k}km 出发去 ${dest}km，差 ${need} 个，要求 T${c.reqTier} 以上，车灯要好，路上互相照应。`,
  (c, k, need, dest) => `车队招人，现在 ${k}km，目标 ${dest}km 方向。T${c.reqTier}+，不要新手，别掉队。`,
  (c, k, need, dest) => `${k}km 这边集合了三台车，再收 ${need} 台，一起过下一段。打怪平分，油自理。`,
  (c, k, need, dest) => `有没有一起走的，我一个人不敢过 ${dest}km 那段。T${c.reqTier} 以上就行，我车上有药。`,
];
const TRADE_LINES = [
  { give: ['food', 2], want: ['fuel', 12], text: '出 2 份口粮换 12L 柴油，当面交易。' },
  { give: ['scrap', 20], want: ['food', 1], text: '20 块废铁换 1 份吃的，不讲价。' },
  { give: ['med', 1], want: ['scrap', 16], text: '有一盒药，换 16 块废铁。' },
  { give: ['fuel', 10], want: ['med', 1], text: '10L 柴油换一盒药，急用。' },
  { give: ['scrap', 30], want: ['fuel', 14], text: '收柴油，30 块废铁换 14L。' },
];
const CHAT_LINES = [
  { when: cold, text: '外面 {outT}℃，玻璃水全冻成冰坨了，刮了十分钟。' },
  { when: cold, text: '睡觉的时候车里只剩 2℃，盖了三床被子还是冷醒。' },
  { when: cold, text: '今天看见一整排车停在应急道上，车里的人都还坐着，没敢下去看。' },
  { when: cold, text: '{zone}那边的风是横着吹的，雪打在车门上跟石子一样。' },
  { when: hot, text: '车里 {inT}℃，方向盘烫手，戴着手套开的。' },
  { when: hot, text: '中午柏油全化了，轮胎粘地上，走一步拔一下。' },
  { when: hot, text: '说什么都别白天开，昨天亲眼看见一台车自己烧起来了。' },
  { when: hot, text: '外面 {outT} 度。不是开玩笑，鸡蛋放引擎盖上真的熟了。' },
  { when: (c) => c.season === 'spring', text: '雪化了以后路下面全是空的，前面那台车整个陷进去了。' },
  { when: (c) => c.season === 'autumn', text: '灰下了一整天，雨刮器开最大也看不清。' },
  { when: (c) => !c.prep, text: '排行榜上那个第一名到底是不是真人，一天开四百公里？' },
  { when: (c) => !c.prep, text: '鼠王那个丹房的丹药真管用，吃完一晚上没觉得冷。' },
  { when: (c) => !c.prep, text: '刚路过一家冒蓝光的摊子，摊主是个雪人，吓得我没敢停。' },
  { when: (c) => !c.prep, text: '有人跟我一样吗，晚上总听见车顶有脚步声。' },
  { when: (c) => !c.prep, text: '今天是第 {day} 天了。我妈问我什么时候到，我说快了。' },
  { when: (c) => !c.prep, text: '还有人记得以前堵车是什么感觉吗，现在一路上就我一台车。' },
  { when: (c) => !c.prep, text: '车队散了，就剩我自己。还在开，别担心。' },
  { when: (c) => !c.prep, text: '这频道里的人越来越少了。' },
  { when: (c) => c.prep, text: '超市的泡面已经被抢空了，矿泉水一箱卖到两百。' },
  { when: (c) => c.prep, text: '加油站排了两公里的队，有人在吵架。' },
  { when: (c) => c.prep, text: '气象台说是寒潮，可寒潮哪有一天掉三十度的。' },
  { when: (c) => c.prep, text: '我们小区已经有人在拆暖气片装车上了。' },
  { when: () => true, text: '有人在吗' },
  { when: () => true, text: '晚安，明早接着开。' },
];
// 目击和规矩：红绿灯、过马路的东西
const SIGHT_LINES = [
  '路上的红绿灯都是好的，看见红灯就停在线后面，别问为什么。',
  '停下以后别按喇叭，别开远光，等它们过完。',
  '过马路的那些东西不碰人。别盯着它们的脸看就行。',
  '绿灯亮了先数三秒再走，有时候最后一个还没过完。',
  '闯过红灯的车，后座会多一个人。我是认真的。',
  '{km}km 那个路口，我等了四十分钟红灯，它们一直在过，一直在过。',
  '刚过路口，最后一个回头看了我一眼。它的脸是平的。',
  '荒郊野外怎么会有红绿灯？可它就在那亮着。',
  '有人数过吗，过马路的一般是几个？我数了七个，可我车里的记录仪只拍到六个。',
  '它们走过去的时候，雪地上没有脚印。',
  '红灯的时候收音机会自己响，全是杂音，里面好像有人在念名字。',
];
const LOST_LINES = ['它在敲车窗。节奏和我心跳一样。', '外面有灯，好像有人在招手', '收音机里有人在叫我的名字', '我把车灯关了，它们好像看不见我', '电量还剩百分之……'];

function weightOf(kind, c) {
  if (c.prep) return { help: 1, ask: 3, team: 0, trade: 2, chat: 6, sight: 0 }[kind];
  return { help: 3, ask: 3, team: 2, trade: 2, chat: 5, sight: 2 }[kind];
}

// ---------------- 状态 ----------------
export function ensureLobby(run) {
  if (!run.lobby || typeof run.lobby !== 'object') run.lobby = {};
  const L = run.lobby;
  if (!Array.isArray(L.posts)) L.posts = [];
  if (!Array.isArray(L.queue)) L.queue = [];
  if (!Array.isArray(L.done)) L.done = [];
  if (!L.seq) L.seq = 1;
  if (!L.lastAt) L.lastAt = 0;
  if (!L.me) L.me = `锚点#${String(1000 + Math.floor(Math.random() * 9000))}`;
  if (L.convoy && typeof L.convoy !== 'object') L.convoy = null;
  return L;
}
export function normalizeLobby(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    posts: Array.isArray(raw.posts) ? raw.posts.filter((p) => p && typeof p.text === 'string').slice(0, LOBBY_MAX) : [],
    queue: Array.isArray(raw.queue) ? raw.queue.filter((q) => q && q.post).slice(0, 40) : [],
    done: Array.isArray(raw.done) ? raw.done.slice(-60) : [],
    seq: Number(raw.seq) || 1,
    lastAt: Number(raw.lastAt) || 0,
    me: typeof raw.me === 'string' ? raw.me : '',
    convoy: raw.convoy && typeof raw.convoy === 'object' ? { ...raw.convoy } : null,
    unread: Number(raw.unread) || 0,
  };
}

function push(run, post, now) {
  const L = ensureLobby(run);
  const core = (t) => String(t).replace(/^(说真的|讲个事|我跟你们说)，/, '').replace(/[。.…？?！!\s]+$/g, '').replace(/ (蹲|救命|呜呜|求求了|dd)$/, '');
  if (!post.me && post.kind !== 'sys' && L.posts.slice(0, 25).some((x) => core(x.text) === core(post.text))) return L.posts[0] || post;
  const p = { id: `lb${L.seq++}`, at: now, day: run.day || 1, km: post.km ?? Math.round(run.km || 0), ...post };
  L.posts.unshift(p);
  if (L.posts.length > LOBBY_MAX) L.posts.length = LOBBY_MAX;
  if (!p.me) L.unread = (L.unread || 0) + 1;
  return p;
}
function later(run, delayMs, post, now) {
  const L = ensureLobby(run);
  L.queue.push({ due: now + delayMs, post });
}
function others(exclude, rnd, n = 1) {
  const out = [];
  for (let g = 0; g < 40 && out.length < n; g++) { const p = pick(PEOPLE, rnd)[0]; if (p !== exclude && !out.includes(p)) out.push(p); }
  return out;
}
const lineFrom = (who, text, rnd) => voice(text, personOf(who).style, rnd);
const fill = (t, c, km) => t.replace('{outT}', c.outT).replace('{inT}', c.inT).replace('{zone}', c.zone).replace('{day}', c.day).replace('{km}', km);

// ---------------- 生成一条新话题 ----------------
function makePost(run, c, rnd, now) {
  const kinds = ['help', 'ask', 'team', 'trade', 'chat', 'sight'];
  const total = kinds.reduce((a, k) => a + weightOf(k, c), 0);
  let r = rnd() * total, kind = 'chat';
  for (const k of kinds) { r -= weightOf(k, c); if (r <= 0) { kind = k; break; } }
  const who = pick(PEOPLE, rnd)[0];
  const km = kind === 'help' || kind === 'team' ? kmNear(c, rnd, -90, 70) : kmNear(c, rnd);

  if (kind === 'help') {
    const need = pick(HELP_NEEDS, rnd);
    const qty = ri(need.qty[0], need.qty[1], rnd);
    const text = lineFrom(who, pick(HELP_LINES[need.res], rnd)(km, qty, c), rnd);
    const scam = rnd() < 0.16;
    const p = push(run, { who, kind: 'help', text, km, need: { res: need.res, label: need.label, unit: need.unit, qty }, scam, state: 'open' }, now);
    // 别人的反应
    const [a, b] = others(who, rnd, 2);
    const reacts = scam
      ? [`这号上周也在别的段求过油，注意点。`, `@${who} 你车牌多少，我在附近没看见你。`]
      : [`@${who} 我在后面 ${ri(40, 120, rnd)}km，过不去，帮顶。`, `+1，我也快没${need.label}了。`, `@${who} 坚持住，服务区里面有暖气片可以拆。`, `顶一下，前面有人吗。`];
    const r1 = Math.floor(rnd() * reacts.length), r2 = (r1 + 1 + Math.floor(rnd() * (reacts.length - 1))) % reacts.length;   // 两个人不说同一句
    later(run, ri(6, 18, rnd) * 1000, { who: a, kind: 'reply', text: lineFrom(a, reacts[r1], rnd), replyTo: p.id, km: kmNear(c, rnd) }, now);
    if (rnd() < 0.5) later(run, ri(20, 45, rnd) * 1000, { who: b, kind: 'reply', text: lineFrom(b, reacts[r2], rnd), replyTo: p.id, km: kmNear(c, rnd) }, now);
    // 没人管：过一阵子再喊，最后可能断联或者被别人救了
    later(run, ri(70, 140, rnd) * 1000, { who, kind: 'help_follow', replyTo: p.id, km }, now);
    return p;
  }
  if (kind === 'ask') {
    const pool = ASK_LINES.filter((x) => x.when(c));
    const k2 = Math.max(3, Math.round(c.km - ri(10, 90, rnd)));   // 多半问的是你已经开过的地方
    const def = pick(pool, rnd).make(c, rnd, k2);
    const p = push(run, { who, kind: 'ask', text: lineFrom(who, def.text, rnd), km, ask: def.ask, state: 'open' }, now);
    // 一般会有人先答一句（不一定靠谱）
    if (rnd() < 0.6) {
      const a = others(who, rnd, 1)[0];
      const ans = answerFor(def.ask, c, rnd, false);
      later(run, ri(15, 50, rnd) * 1000, { who: a, kind: 'reply', text: lineFrom(a, `@${who} ${ans}`, rnd), replyTo: p.id, km: kmNear(c, rnd) }, now);
    }
    return p;
  }
  if (kind === 'team') {
    const reqTier = ri(1, Math.min(3, c.tier + 1), rnd);
    const need = ri(1, 2, rnd);
    const dest = Math.round(km + ri(80, 220, rnd));
    const text = lineFrom(who, pick(TEAM_LINES, rnd)({ reqTier }, km, need, dest), rnd);
    return push(run, { who, kind: 'team', text, km, team: { reqTier, dest, need }, state: 'open' }, now);
  }
  if (kind === 'trade') {
    const t = pick(TRADE_LINES, rnd);
    return push(run, { who, kind: 'trade', text: lineFrom(who, t.text, rnd), km, trade: { give: t.give, want: t.want }, state: 'open' }, now);
  }
  if (kind === 'sight') {
    const p = push(run, { who, kind: 'sight', text: lineFrom(who, fill(pick(SIGHT_LINES, rnd), c, km), rnd), km }, now);
    if (rnd() < 0.55) {
      const a = others(who, rnd, 1)[0];
      later(run, ri(10, 35, rnd) * 1000, { who: a, kind: 'reply', replyTo: p.id, text: lineFrom(a, `@${who} ${pick(['别说了，我晚上还要开车。', '真的，我也见过。', '编的吧', '你截图了吗', '我不信，除非你发视频。', '所以停下来以后到底要不要熄火'], rnd)}`, rnd), km: kmNear(c, rnd) }, now);
    }
    return p;
  }
  const pool = CHAT_LINES.filter((x) => x.when(c));
  const line = pick(pool, rnd);
  const p = push(run, { who, kind: 'chat', text: lineFrom(who, fill(line.text, c, km), rnd), km }, now);
  if (rnd() < 0.4) {
    const a = others(who, rnd, 1)[0];
    later(run, ri(8, 30, rnd) * 1000, { who: a, kind: 'reply', replyTo: p.id, text: lineFrom(a, `@${who} ${pick(['一样。', '哈哈哈哈', '真的假的', '注意安全', '我也是，撑住', '你在哪一段', '别吓人'], rnd)}`, rnd), km: kmNear(c, rnd) }, now);
  }
  return p;
}

// 回答问题：你开过那段，就用你车上记下的真实数据
function answerFor(ask, c, rnd, fromPlayer) {
  if (!ask) return '不知道。';
  if (ask.topic === 'road') {
    if (fromPlayer && c.km < ask.km) return `我还没到 ${ask.km}km，帮不了你。`;
    return fromPlayer
      ? `刚过那段。外面 ${c.outT}℃，路肩有弃车，${cold(c) ? '桥上结了冰，慢点开' : '路面还行'}，注意右边车道。`
      : pick(['有一段冰面，过桥减速。', '我昨天过的，还行，就是弃车多。', '别走左边，全是雪堆。'], rnd);
  }
  if (ask.topic === 'temp') return fromPlayer ? `我这边外面 ${c.outT}℃，车里 ${c.inT}℃。` : pick([`${cold(c) ? '零下' : ''}${Math.abs(c.outT) + ri(-6, 6, rnd)} 左右。`, hot(c) ? '温度计都烤裂了，反正热得离谱。' : '温度计冻坏了，反正很离谱。'], rnd);
  if (ask.topic === 'light') return pick(['亮着，红的。在线后面停好，等它们过完。', '亮着。我在那等了二十分钟。', '别闯。'], rnd);
  if (ask.topic === 'rule') return '是真的。停在线后面，不用熄火，别按喇叭，别盯着看，绿灯数三秒再走。';
  if (ask.topic === 'shop') return '雪妖收冰核，晶核拿去鼠王那儿换丹药更值。';
  if (ask.topic === 'heat') return fromPlayer ? `我是靠${c.tier >= 2 ? '进化后的散热' : '晚上开 + 熄灯潜行'}扛过来的。能装液氮冷却就装，摊子上的玄冰灵核也管用。` : '晚上开，白天找桥洞躲着。';
  if (ask.topic === 'cold') return '柴暖。电暖一熄火就没了。';
  if (ask.topic === 'prep') return '能买多少买多少，油和吃的优先，第 4 天开始全面涨价。';
  if (ask.topic === 'ark') return '不准。座位每天都在少。';
  return '不知道。';
}

// ---------------- 每隔一会儿调用：到点的回复发出去，偶尔开新话题 ----------------
export function lobbyTick(run, meta, stats, now = Date.now(), rnd = Math.random) {
  if (!run) return 0;
  const L = ensureLobby(run);
  const c = ctxOf(run, stats);
  let n = 0;
  // 1. 到点的回复
  L.queue.sort((a, b) => a.due - b.due);
  while (L.queue.length && L.queue[0].due <= now) {
    const q = L.queue.shift();
    if (now - q.due > 30 * 60 * 1000) continue;   // 关掉游戏很久了，旧回复作废
    if (q.post.kind === 'help_follow') { n += helpFollow(run, c, q.post, rnd, now); continue; }
    if (q.post.kind === 'thanks') { n += thanks(run, meta, c, q.post, rnd, now); continue; }
    if (q.post.kind === 'convoy_talk') { n += convoyTalk(run, c, q.post, rnd, now); continue; }
    push(run, q.post, now); n++;
  }
  // 2. 车队：到地方就散
  if (L.convoy && (run.km || 0) >= L.convoy.untilKm) n += convoyArrive(run, c, rnd, now);
  // 3. 新话题：大约每 10~25 秒一条；离线回来最多补 3 条
  const gap = now - (L.lastAt || 0);
  if (!L.lastAt) { for (let i = 0; i < 6; i++) { makePost(run, c, rnd, now - (6 - i) * ri(20, 90, rnd) * 1000); n++; } L.lastAt = now; }
  else if (gap > ri(10, 25, rnd) * 1000) {
    const k = Math.min(3, Math.max(1, Math.floor(gap / 60000)));
    for (let i = 0; i < k; i++) { makePost(run, c, rnd, now - (k - 1 - i) * 15000); n++; }
    L.lastAt = now;
  }
  return n;
}

function helpFollow(run, c, f, rnd, now) {
  const L = ensureLobby(run);
  const p = L.posts.find((x) => x.id === f.replyTo);
  if (!p || p.state !== 'open') return 0;
  const step = (p.follow || 0) + 1;
  p.follow = step;
  if (p.scam) {
    const a = others(p.who, rnd, 1)[0];
    p.state = 'closed';
    push(run, { who: a, kind: 'reply', replyTo: p.id, text: lineFrom(a, `提醒一下，@${p.who} 这个号是钓鱼的，${p.km}km 根本没车，别给了。`, rnd), km: kmNear(c, rnd) }, now);
    return 1;
  }
  if (step === 1) {
    push(run, { who: p.who, kind: 'reply', replyTo: p.id, text: lineFrom(p.who, pick(['还是没人吗……', `还在 ${p.km}km，天快黑了`, '暖风已经关了，省电', '谁路过按两下喇叭，我就知道有人'], rnd), rnd), km: p.km }, now);
    later(run, ri(60, 120, rnd) * 1000, { who: p.who, kind: 'help_follow', replyTo: p.id, km: p.km }, now);
    return 1;
  }
  // 第二次跟帖：一半被别人救了，一半断了信号
  if (rnd() < 0.5) {
    const helpers = L.posts.filter((x) => x.replyTo === p.id && x.who !== p.who && !x.me).map((x) => x.who);
    const a = helpers.length ? pick(helpers, rnd) : others(p.who, rnd, 1)[0];
    p.state = 'closed';
    const saved = [`@${a} 到了到了，谢谢你，真的谢谢。`, `被 @${a} 拖到服务区了，暖气片拆下来了，人没事。`, `@${a} 你的油救了我们一车人，这辈子记得你。`, `有台车停下来了。是 @${a}。没事了，大家别担心。`, `@${a} 东西收到了，我先睡一会儿，太累了。`];
    push(run, { who: p.who, kind: 'reply', replyTo: p.id, text: lineFrom(p.who, pick(saved, rnd), rnd), km: p.km }, now);
    return 1;
  }
  p.state = 'lost';
  push(run, { who: p.who, kind: 'reply', replyTo: p.id, text: lineFrom(p.who, pick(LOST_LINES, rnd), rnd), km: p.km }, now);
  push(run, { who: '短波中继', kind: 'sys', text: `【信号丢失】${p.who} 最后的位置：${p.km}km。`, km: p.km }, now + 1);
  return 2;
}

function thanks(run, meta, c, t, rnd, now) {
  const L = ensureLobby(run);
  const p = L.posts.find((x) => x.id === t.replyTo);
  if (!p) return 0;
  const gift = t.gift || {};
  if (gift.scrap) run.scrap = (run.scrap || 0) + gift.scrap;
  if (gift.med) run.med = (run.med || 0) + gift.med;
  if (gift.bioCrystals) run.bioCrystals = (run.bioCrystals || 0) + gift.bioCrystals;
  if (gift.fuel) run.fuel = (run.fuel || 0) + gift.fuel;
  run.morale = Math.min(100, (run.morale || 0) + 4);
  if (run.rep) run.rep.survivor = Math.min(100, (run.rep.survivor || 0) + 3);
  const giftTxt = [gift.scrap && `废铁 ${gift.scrap}`, gift.med && `药 ${gift.med} 盒`, gift.bioCrystals && `晶核 ${gift.bioCrystals} 颗`, gift.fuel && `柴油 ${gift.fuel}L`].filter(Boolean).join('、');
  push(run, { who: p.who, kind: 'reply', replyTo: p.id, toMe: true, text: lineFrom(p.who, `@${L.me} 活下来了。之前说好的，${giftTxt}放在 ${Math.round((run.km || 0) + ri(5, 20, rnd))}km 服务区的柜台底下，你路过拿。`, rnd), km: p.km, gain: giftTxt }, now);
  return 1;
}

// ---------------- 你在频道里做的事 ----------------
const RES_LABEL = { fuel: '柴油', food: '口粮', med: '药品', scrap: '废铁' };
export function lobbyAct(run, meta, stats, postId, action, now = Date.now(), rnd = Math.random) {
  const L = ensureLobby(run);
  const c = ctxOf(run, stats);
  const p = L.posts.find((x) => x.id === postId);
  if (!p) return { ok: false, msg: '这条消息已经刷走了' };
  if (p.state && p.state !== 'open') return { ok: false, msg: p.state === 'lost' ? '对方已经没有信号了' : '这件事已经结束了' };
  if (L.done.includes(postId)) return { ok: false, msg: '你已经回应过了' };

  if (action === 'help' && p.kind === 'help') {
    const { res, qty, label, unit } = p.need;
    if (Math.abs((p.km || 0) - c.km) > 100) return { ok: false, msg: `对方在 ${p.km}km，你在 ${c.km}km，离得太远送不过去` };
    if ((run[res] || 0) < qty) return { ok: false, msg: `你的${label}不够（要 ${qty}${unit}）` };
    run[res] -= qty;
    L.done.push(postId);
    push(run, { who: L.me, me: true, kind: 'me', replyTo: p.id, text: `@${p.who} 给你转了 ${qty}${unit}${label}，留在 ${p.km}km 的路牌下面了。`, km: c.km }, now);
    if (p.scam) {
      p.state = 'closed';
      later(run, ri(30, 70, rnd) * 1000, { who: others(p.who, rnd, 1)[0], kind: 'reply', replyTo: p.id, text: `@${L.me} 兄弟你被钓了，那个号拿了东西就下线，好几个人都上当了。`, km: c.km }, now);
      return { ok: true, msg: `已经把 ${qty}${unit}${label}留给了 ${p.who}` };
    }
    p.state = 'closed';
    later(run, ri(5, 12, rnd) * 1000, { who: p.who, kind: 'reply', replyTo: p.id, text: lineFrom(p.who, `@${L.me} 收到了！！谢谢，真的谢谢，等我缓过来一定还你。`, rnd), km: p.km }, now);
    const gift = rnd() < 0.35 ? { bioCrystals: 1, scrap: ri(8, 14, rnd) } : rnd() < 0.5 ? { med: 1, scrap: ri(10, 18, rnd) } : { scrap: ri(16, 30, rnd), fuel: ri(4, 8, rnd) };
    later(run, ri(60, 150, rnd) * 1000, { kind: 'thanks', replyTo: p.id, gift }, now);
    return { ok: true, msg: `已经把 ${qty}${unit}${label}留给了 ${p.who}` };
  }

  if (action === 'answer' && p.kind === 'ask') {
    L.done.push(postId);
    p.state = 'closed';
    const ans = answerFor(p.ask, c, rnd, true);
    push(run, { who: L.me, me: true, kind: 'me', replyTo: p.id, text: `@${p.who} ${ans}`, km: c.km }, now);
    later(run, ri(6, 20, rnd) * 1000, { who: p.who, kind: 'reply', replyTo: p.id, toMe: true, text: lineFrom(p.who, pick([`@${L.me} 谢了，有用。`, `@${L.me} 收到，我慢点开。`, `@${L.me} 好，那我等天亮再走。`], rnd), rnd), km: p.km }, now);
    run.morale = Math.min(100, (run.morale || 0) + 2);
    if (run.rep) run.rep.survivor = Math.min(100, (run.rep.survivor || 0) + 2);
    return { ok: true, msg: '回答了，对方会记得你（幸存者声望 +2，士气 +2）' };
  }

  if (action === 'join' && p.kind === 'team') {
    if (L.convoy) return { ok: false, msg: `你已经在 ${L.convoy.leader} 的车队里了` };
    if (c.prep) return { ok: false, msg: '还没上路，车队第 8 天才出发' };
    L.done.push(postId);
    push(run, { who: L.me, me: true, kind: 'me', replyTo: p.id, text: `@${p.who} 我 T${c.tier}，现在 ${c.km}km，能带我一个吗`, km: c.km }, now);
    const far = Math.abs(c.km - p.km) > 90;
    if (c.tier < p.team.reqTier || far) {
      later(run, ri(8, 20, rnd) * 1000, { who: p.who, kind: 'reply', replyTo: p.id, toMe: true, text: lineFrom(p.who, far ? `@${L.me} 离太远了，等不了你，下次吧。` : `@${L.me} T${c.tier} 跟不上的，不是看不起你，路上真会死人。`, rnd), km: p.km }, now);
      return { ok: true, msg: far ? '对方嫌你离得太远' : `对方要 T${p.team.reqTier} 以上的车` };
    }
    p.state = 'closed';
    const mates = others(p.who, rnd, ri(1, 2, rnd));
    L.convoy = { leader: p.who, mates, untilKm: Math.max(c.km + 40, p.team.dest), fromKm: c.km, postId: p.id };
    later(run, ri(5, 12, rnd) * 1000, { who: p.who, kind: 'reply', replyTo: p.id, toMe: true, text: lineFrom(p.who, `@${L.me} 行，跟在 ${mates[0]} 后面，每过 20 公里在频道报一次位置。到 ${L.convoy.untilKm}km 散。`, rnd), km: p.km }, now);
    later(run, ri(40, 90, rnd) * 1000, { kind: 'convoy_talk' }, now);
    return { ok: true, msg: `加入了 ${p.who} 的车队，到 ${L.convoy.untilKm}km（路上撞障碍伤害减轻，到站分废铁）` };
  }

  if (action === 'trade' && p.kind === 'trade') {
    const [gRes, gQty] = p.trade.give, [wRes, wQty] = p.trade.want;
    if ((run[wRes] || 0) < wQty) return { ok: false, msg: `你的${RES_LABEL[wRes]}不够（要 ${wQty}）` };
    run[wRes] -= wQty;
    run[gRes] = (run[gRes] || 0) + gQty;
    L.done.push(postId);
    p.state = 'closed';
    push(run, { who: L.me, me: true, kind: 'me', replyTo: p.id, text: `@${p.who} 换了。`, km: c.km }, now);
    later(run, ri(5, 15, rnd) * 1000, { who: p.who, kind: 'reply', replyTo: p.id, toMe: true, text: lineFrom(p.who, `@${L.me} 爽快，东西放你车门把手上了。`, rnd), km: p.km }, now);
    return { ok: true, msg: `用 ${wQty} ${RES_LABEL[wRes]}换来 ${gQty} ${RES_LABEL[gRes]}` };
  }
  return { ok: false, msg: '做不了这个' };
}

// 车队：路上有人报位置、有人掉队
function convoyTalk(run, c, q, rnd, now) {
  const L = ensureLobby(run);
  const cv = L.convoy;
  if (!cv) return 0;
  const who = pick([cv.leader, ...cv.mates], rnd);
  const lines = [
    `${c.km}km，跟上了。`, `前面有弃车，靠右。`, `报位置：${c.km + ri(-3, 3, rnd)}km。`, `油还够，再开一段。`,
    `@${L.me} 你的车灯是不是坏了一个，后面看你只有一盏。`, `前面路口有灯，都慢点。`,
  ];
  if (cv.mates.length > 0 && !cv.lost && rnd() < 0.18) {
    const m = cv.mates[cv.mates.length - 1];
    cv.lost = m;
    push(run, { who: cv.leader, kind: 'convoy', text: `@${m} 你怎么停了？`, km: c.km }, now);
    later(run, 9000, { who: cv.leader, kind: 'convoy', text: `${m} 不回话了。后视镜里看他的车灯还亮着，可人不在驾驶座上。别回头，继续开。`, km: c.km }, now);
  } else {
    push(run, { who, kind: 'convoy', text: lineFrom(who, pick(lines, rnd), rnd), km: c.km }, now);
  }
  later(run, ri(50, 110, rnd) * 1000, { kind: 'convoy_talk' }, now);
  return 1;
}
function convoyArrive(run, c, rnd, now) {
  const L = ensureLobby(run);
  const cv = L.convoy;
  L.convoy = null;
  L.queue = L.queue.filter((q) => q.post.kind !== 'convoy_talk');
  const share = ri(12, 24, rnd);
  run.scrap = (run.scrap || 0) + share;
  run.morale = Math.min(100, (run.morale || 0) + 5);
  push(run, { who: cv.leader, kind: 'convoy', toMe: true, text: lineFrom(cv.leader, `到 ${cv.untilKm}km 了，就送到这。路上打的东西分好了，@${L.me} 你那份 ${share} 块废铁。${cv.lost ? `${cv.lost} 那份……也给你吧。` : ''}保重。`, rnd), km: c.km, gain: `废铁 ${share}` }, now);
  return 1;
}

// 车队对开车的影响：撞障碍伤害打七五折，一段路开完分点废铁
export function convoyActive(run) { return !!(run?.lobby?.convoy); }

// 你自己在频道里打字：按意思找人接话
export function lobbySay(run, meta, stats, raw, now = Date.now(), rnd = Math.random) {
  const msg = String(raw || '').trim();
  if (!msg) return { ok: false, msg: '先写点什么' };
  if (msg.length > 120) return { ok: false, msg: '一条最多 120 字' };
  const L = ensureLobby(run);
  const c = ctxOf(run, stats);
  push(run, { who: L.me, me: true, kind: 'me', text: msg, km: c.km }, now);
  const [a, b] = others('', rnd, 2);
  let r1 = '', r2 = '';
  if (/救|帮|没油|缺|饿|冷死|热死|药/.test(msg)) {
    r1 = `@${L.me} 你在哪一段？${c.km}km 吗，我在后面，过去要一阵。`; r2 = `@${L.me} 先把暖风关小，省油。附近服务区搜一搜，柜台底下常有东西。`;
  } else if (/组队|车队|一起走|带我|求带/.test(msg)) {
    r1 = `@${L.me} 你什么车，几阶？`; r2 = c.tier >= 2 ? `@${L.me} T${c.tier} 可以，我这边 ${c.km + ri(5, 30, rnd)}km 等你。` : `@${L.me} T1 不太好找队，先自己撑到能进化吧。`;
  } else if (/红灯|红绿灯|过马路|怪物|那些东西/.test(msg)) {
    r1 = `@${L.me} 停在线后面，别按喇叭，别盯着它们看。`; r2 = `@${L.me} 你也见到了？几个？`;
  } else if (/卖|收|换|交易/.test(msg)) {
    r1 = `@${L.me} 什么价？`; r2 = `@${L.me} 我有废铁，换不换吃的。`;
  } else if (/热|酷暑|中暑/.test(msg)) {
    r1 = `@${L.me} 晚上开，白天找桥洞。`; r2 = `@${L.me} 液氮冷却贵是贵，装了就是两个世界。`;
  } else if (/冷|冻|零下/.test(msg)) {
    r1 = `@${L.me} 外面 ${c.outT}℃ 是吧，我这也是。`; r2 = `@${L.me} 柴暖别省，人冻坏了车再好也没用。`;
  } else if (/有人吗|在吗|hello|你好|大家好/i.test(msg)) {
    r1 = `@${L.me} 在。`; r2 = `@${L.me} 还活着就好。`;
  } else {
    r1 = `@${L.me} ${pick(['嗯', '收到', '确实', '哈哈', '你也注意安全'], rnd)}`; r2 = rnd() < 0.5 ? `@${L.me} ${pick(['你在哪一段', '你开的什么车', '今天第几天了'], rnd)}` : '';
  }
  later(run, ri(4, 10, rnd) * 1000, { who: a, kind: 'reply', toMe: true, text: lineFrom(a, r1, rnd), km: kmNear(c, rnd) }, now);
  if (r2) later(run, ri(12, 28, rnd) * 1000, { who: b, kind: 'reply', toMe: true, text: lineFrom(b, r2, rnd), km: kmNear(c, rnd) }, now);
  if (run.chatUsedActions && !run.chatUsedActions.includes(`lobby_d${run.day}`)) {
    run.chatUsedActions.push(`lobby_d${run.day}`);
    run.morale = Math.min(100, (run.morale || 0) + 3);
    return { ok: true, msg: '发出去了（今天第一次在频道说话，士气 +3）' };
  }
  return { ok: true, msg: '发出去了' };
}

// 你做的事被频道里的人看见了（闯红灯、守红灯、打 Boss、通关副本……）
export function lobbyReact(run, kind, data = {}, now = Date.now(), rnd = Math.random) {
  if (!run) return;
  const L = ensureLobby(run);
  const km = Math.round(run.km || 0);
  const [a, b, d] = others('', rnd, 3);
  const say = (who, t, dt = 0) => (dt ? later(run, dt, { who, kind: 'reply', text: lineFrom(who, t, rnd), km }, now) : push(run, { who, kind: 'sight', text: lineFrom(who, t, rnd), km }, now));
  if (kind === 'red_run') {
    say(a, `${km}km 那个路口，刚才是不是有台车闯红灯了？？`);
    say(b, `@${a} 看见了。完了，那台车被标记了。`, ri(6, 14, rnd) * 1000);
    say(d, `@${L.me} 是你吗？这两天晚上别睡车里，后座别放东西。`, ri(20, 40, rnd) * 1000);
  } else if (kind === 'red_wait') {
    say(a, `${km}km 有人在等红灯，我从后面看见了，过马路的有${data.count || '好几'}个。`);
    if (rnd() < 0.5) say(b, `@${a} 等完了就好。别回头看。`, ri(8, 20, rnd) * 1000);
  } else if (kind === 'boss') {
    say(a, `${data.name || '守关的'}被人打穿了？${km}km 那段能过了。`);
    say(b, `@${a} 谁打的，排行榜上没看见名字`, ri(8, 18, rnd) * 1000);
  } else if (kind === 'season') {
    say(a, data.text || '换季了。');
  }
}

// 频道顶上一行滚动用
export function lobbyLatest(run) { return run?.lobby?.posts?.[0] || null; }
// 列表：最新在前，附上「几分钟前」
export function lobbyAgo(at, now = Date.now()) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 30) return '刚刚';
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}分钟前`;
  if (s < 86400) return `${Math.round(s / 3600)}小时前`;
  return `${Math.round(s / 86400)}天前`;
}
export function lobbyCarTag(who) {
  const p = PEOPLE.find((x) => x[0] === who);
  return p ? `${p[1]} · T${tierOf(who)}` : '';
}
