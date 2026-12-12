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
const NEW_A = ['北上', '无眠', '冰河', '旧城', '夜行', '迟到', '戒烟', '凌晨', '雪原', '慢车', '回家', '孤岛', '铁皮', '长夜', '小镇', '南方', '退休', '白桦', '风里', '油箱', '加班', '雾中', '晚归', '东郊', '路口', '桥下', '山海', '沙县', '十字', '末班'];
const NEW_B = ['的老李', '阿宁', '老猫', '司机', '小队长', '大刘', '的鱼', '少年', '二哥', '看门人', '赶路人', '阿婷', '老马', '包子', '小周', '老板娘', '的狗', '大叔', '阿伟', '小雨', '同学', '师傅', '姐姐', '阿杰', '老吴', '七号', '小胖', '花卷', '阿远', '团长'];
const NEW_CAR = ['五菱宏光', '电驴', '皮卡', '老捷达', '哈弗H6', '依维柯', '二手卡罗拉', '三轮'];
const NEW_STYLE = ['terse', 'chatty', 'young', 'calm', 'anxious', 'old'];
let EXTRA = [];
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
const ri = (a, b, rnd) => a + Math.floor(rnd() * (b - a + 1));

function personOf(name) { const p = PEOPLE.find((x) => x[0] === name) || EXTRA.find((x) => x[0] === name) || PEOPLE[0]; return { name: p[0], car: p[1], style: p[2] }; }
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
  '路边打着双闪的车旁边要是有人招手，别停。十次里有六次，上来的不是人。',
  '可剩下那四次是真人。我上周没停，第二天他冻在原地了。',
  '后视镜里看见一辆和你一模一样的车，别减速，别看它。它会自己开进雾里。',
  '有人在镜像车旁边踩了刹车，它并到前面停下，然后那台车就再也没上线。',
];
// ---------------- 规则手册：听来的规矩，有真有假，要自己在路上验证 ----------------
export const RULES = [
  { id: 'r_red', text: '看见红灯，停在停止线后面。', say: ['路上的红绿灯都是好的，看见红灯就停在线后面，别问为什么。', '红灯一定要停。停在线后面，它们不会碰你。'] },
  { id: 'r_ran', text: '闯过红灯的车，后座会多一个人。', say: ['闯过红灯的车，后座会多一个人。我是认真的。'] },
  { id: 'r_three', text: '绿灯亮了先数三秒再走。', say: ['绿灯亮了先数三秒再走，有时候最后一个还没过完。', '绿灯亮了别急着走，踩住刹车数三秒。'] },
  { id: 'r_look', text: '别盯着过马路的东西的脸。', say: ['过马路的那些东西不碰人。别盯着它们的脸看就行。'] },
  { id: 'r_hitch', text: '路边有人招手，别停。', say: ['路边打着双闪的车旁边要是有人招手，别停。十次里有六次，上来的不是人。'] },
  { id: 'r_mirror', text: '看见一模一样的车，别减速。', say: ['后视镜里看见一辆和你一模一样的车，别减速，别看它。它会自己开进雾里。'] },
  { id: 'r_lobby', text: '路边有人招手，先翻大厅看那里有没有人求救。', say: ['路边有人招手先别急着踩刹车，翻一下频道，看那个公里数上有没有人发过求救。有，多半是真人。', '频道里求救的人报了公里数，你开到那里看见的就是他。没人报过的……别停。'] },
  { id: 'r_tunnel', text: '隧道里灯灭了也别停车，挡在路上的不是真的。', say: ['隧道里灯要是一盏一盏灭了，别停，前面站着的东西是假的，直接开过去。', '过隧道别停车。灯灭了也别停。'] },
  // 下面几条是假的（有的是好心人传错了，有的……不知道是谁发的）
  { id: 'f_tunnel', text: '隧道里灯灭了就停车，等灯亮了再走。', fake: true, say: ['隧道里灯灭了千万别往前冲，停下来等灯亮，它们怕光。'] },
  { id: 'f_green', text: '绿灯一亮马上走，越快越安全。', fake: true, say: ['绿灯一亮就走，别犹豫，在路口多停一秒都危险。'] },
  { id: 'f_engine', text: '红灯时熄灯潜行，它们就看不见你。', fake: true, say: ['等红灯的时候把车灯全关了，它们就看不见你，也不会回头。'] },
  { id: 'f_mirror', text: '镜像车跟着你，就停下来让它先走。', fake: true, say: ['后面跟着一辆一样的车？踩刹车让它先过去，它就不跟了。'] },
  { id: 'f_count', text: '过马路的是单数就没事，双数要倒车。', fake: true, say: ['数清楚过马路的有几个。单数没事，双数就倒车，别往前开。'] },
];
export const RULE_STATUS = { heard: '未验证', true: '已证实', false: '是假的', half: '一半是真的' };
function hearRule(run, id, from, now) {
  const L = ensureLobby(run);
  if (!L.rules[id]) L.rules[id] = { status: 'heard', from, at: now };
}
/** 路上亲身经历证实或推翻一条规矩；第一次弄清楚时返回提示文字 */
export function ruleVerify(run, id, status, note, now = Date.now()) {
  if (!run) return '';
  const L = ensureLobby(run);
  const r = L.rules[id] || (L.rules[id] = { status: 'heard', from: '亲身经历', at: now });
  if (r.status === status || (r.status === 'half' && status === 'true')) return '';
  r.status = status; r.note = note; r.at = now;
  run.morale = Math.min(100, (run.morale || 0) + 2);
  const def = RULES.find((x) => x.id === id);
  return def ? `规则手册：「${def.text}」${RULE_STATUS[status]}` : '';
}
export function lobbyRules(run) {
  const L = run?.lobby; if (!L) return [];
  return RULES.filter((d) => L.rules?.[d.id]).map((d) => ({ ...d, ...L.rules[d.id] }));
}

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
  if (!L.pos || typeof L.pos !== 'object') L.pos = {};
  if (!L.rel || typeof L.rel !== 'object') L.rel = {};
  if (!L.dms || typeof L.dms !== 'object') L.dms = {};
  if (!L.dmUnread || typeof L.dmUnread !== 'object') L.dmUnread = {};
  if (!Array.isArray(L.lost)) L.lost = [];
  if (!Array.isArray(L.extra)) L.extra = [];
  if (!L.rules || typeof L.rules !== 'object') L.rules = {};
  if (!L.arcs || typeof L.arcs !== 'object') L.arcs = {};
  if (!L.lastDm) L.lastDm = 0;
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
    pos: raw.pos && typeof raw.pos === 'object' ? { ...raw.pos } : {},
    rel: raw.rel && typeof raw.rel === 'object' ? { ...raw.rel } : {},
    dms: raw.dms && typeof raw.dms === 'object' ? Object.fromEntries(Object.entries(raw.dms).map(([k, v]) => [k, Array.isArray(v) ? v.slice(-40) : []])) : {},
    dmUnread: raw.dmUnread && typeof raw.dmUnread === 'object' ? { ...raw.dmUnread } : {},
    lost: Array.isArray(raw.lost) ? raw.lost.filter((x) => typeof x === 'string').slice(-200) : [],
    extra: Array.isArray(raw.extra) ? raw.extra.filter((x) => Array.isArray(x) && x.length === 3).slice(-200) : [],
    rules: raw.rules && typeof raw.rules === 'object' ? { ...raw.rules } : {},
    arcs: raw.arcs && typeof raw.arcs === 'object' ? JSON.parse(JSON.stringify(raw.arcs)) : {},
    lastDm: Number(raw.lastDm) || 0,
  };
}

// ---------------- 每个人都在路上：位置随天数往前走，求助中的人卡在原地 ----------------
let LOST = new Set();
function posOf(run, who, c, rnd) {
  const L = ensureLobby(run);
  let p = L.pos[who];
  if (!p) { p = L.pos[who] = { km: kmNear(c, rnd), day: c.day }; return p.km; }
  if (c.day > p.day) {
    const stuck = LOST.has(who) || L.posts.some((x) => x.who === who && x.kind === 'help' && x.state === 'open');
    if (!stuck && !c.prep) p.km = Math.round(p.km + (c.day - p.day) * ri(12, 38, rnd));
    p.day = c.day;
  }
  return p.km;
}
// 交情：帮过、答过、同过车队、做过买卖都会记着
export function relOf(run, who) { return run?.lobby?.rel?.[who] || { s: 0 }; }
function bump(run, who, field, ds) {
  const L = ensureLobby(run);
  const r = L.rel[who] || (L.rel[who] = { s: 0 });
  r.s = Math.min(20, (r.s || 0) + ds);
  if (field) r[field] = (r[field] || 0) + 1;
}
export function relLabel(s = 0) { return s >= 10 ? '过命交情' : s >= 5 ? '熟人' : s >= 2 ? '认识' : s >= 1 ? '说过话' : '陌生'; }

function push(run, post, now) {
  const L = ensureLobby(run);
  const core = (t) => String(t).replace(/^(说真的|讲个事|我跟你们说)，/, '').replace(/[。.…？?！!\s]+$/g, '').replace(/ (蹲|救命|呜呜|求求了|dd)$/, '');
  if (!post.me && post.kind !== 'sys' && L.posts.slice(0, 25).some((x) => core(x.text) === core(post.text))) return L.posts[0] || post;
  const p = { id: `lb${L.seq++}`, at: now, day: run.day || 1, km: post.km ?? Math.round(run.km || 0), ...post };
  if (!p.me && p.kind !== 'sys' && L.pos[p.who]) p.km = L.pos[p.who].km;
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
  const pool = EXTRA.length ? PEOPLE.concat(EXTRA) : PEOPLE;
  for (let g = 0; g < 60 && out.length < n; g++) { const p = pick(pool, rnd)[0]; if (p !== exclude && !out.includes(p) && !LOST.has(p)) out.push(p); }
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
  const who = others('', rnd, 1)[0];
  let km = posOf(run, who, c, rnd);

  if (kind === 'help') {
    // 近两成的求救就在你前面不远：开下一两段路就会经过他
    if (!c.prep && rnd() < 0.18) { km = c.km + ri(6, 30, rnd); ensureLobby(run).pos[who] = { km, day: c.day }; }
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
    if (rnd() < 0.6) {
      const def = pick(RULES, rnd);
      const p = push(run, { who, kind: 'sight', text: lineFrom(who, pick(def.say, rnd), rnd), km, ruleId: def.id }, now);
      hearRule(run, def.id, who, now);
      // 有人附和，有人唱反调——附和的不一定对，唱反调的也不一定错
      if (rnd() < 0.6) {
        const a = others(who, rnd, 1)[0];
        const agree = def.fake ? rnd() < 0.45 : rnd() < 0.75;
        later(run, ri(10, 35, rnd) * 1000, { who: a, kind: 'reply', replyTo: p.id, text: lineFrom(a, `@${who} ${agree ? pick(['对，我试过。', '记下了。', '是真的，我朋友就是这么活下来的。'], rnd) : pick(['别乱说，这条是假的，会害死人的。', '我照做过，差点没命。', '你这条是从哪听来的？'], rnd)}`, rnd), km: kmNear(c, rnd) }, now);
      }
      return p;
    }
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
  LOST = new Set(L.lost); EXTRA = L.extra;
  const c = ctxOf(run, stats);
  let n = 0;
  // 0. 频道里的人少了，就有新人进来
  const alive = PEOPLE.length + L.extra.length - L.lost.length;
  if (alive < 44 && !c.prep && rnd() < 0.08) {
    let name = '';
    for (let g = 0; g < 20 && (!name || PEOPLE.some((x) => x[0] === name) || L.extra.some((x) => x[0] === name)); g++) name = pick(NEW_A, rnd) + pick(NEW_B, rnd);
    if (name && !PEOPLE.some((x) => x[0] === name) && !L.extra.some((x) => x[0] === name)) {
      L.extra.push([name, pick(NEW_CAR, rnd), pick(NEW_STYLE, rnd)]);
      push(run, { who: name, kind: 'chat', text: lineFrom(name, pick([`新人，刚从 ${Math.max(0, c.km - ri(30, 120, rnd))}km 那边过来，前面的车队散了。`, '刚找到这个频道，原来还有这么多人活着。', '新来的，有没有人带一下，规矩都不懂。', '第一次说话。我一个人开了三天了。'], rnd), rnd), km: posOf(run, name, c, rnd) }, now);
      n++;
    }
  }
  // 1. 到点的回复
  L.queue.sort((a, b) => a.due - b.due);
  while (L.queue.length && L.queue[0].due <= now) {
    const q = L.queue.shift();
    if (now - q.due > 30 * 60 * 1000) continue;   // 关掉游戏很久了，旧回复作废
    if (q.post.kind === 'help_follow') { n += helpFollow(run, c, q.post, rnd, now); continue; }
    if (q.post.kind === 'thanks') { n += thanks(run, meta, c, q.post, rnd, now); continue; }
    if (q.post.kind === 'convoy_talk') { n += convoyTalk(run, c, q.post, rnd, now); continue; }
    if (q.post.kind === 'dm') { dmPush(run, q.post.who, q.post.msg, now); n++; continue; }
    push(run, q.post, now); n++;
  }
  // 1.4 熟人的长线故事
  n += arcTick(run, c, rnd, now);
  // 1.5 私信：熟人隔一阵会来找你；偶尔有陌生人
  if (!c.prep && now - (L.lastDm || 0) > ri(70, 160, rnd) * 1000) { L.lastDm = now; if (L.posts.length > 8) n += dmTick(run, c, rnd, now); }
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
  // 你正开往他那里：先别让帖子自己结束（被别人救走 / 被揭穿），等你开到再说
  if (p.pinUntil && now < p.pinUntil) { later(run, 30000, f, now); return 0; }
  if (ARC_PEOPLE.has(p.who)) { p.state = 'closed'; return 0; }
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
  // 第二次跟帖：多数被别人救了，一成断了信号
  if (rnd() < 0.9) {
    const helpers = L.posts.filter((x) => x.replyTo === p.id && x.who !== p.who && !x.me).map((x) => x.who);
    const a = helpers.length ? pick(helpers, rnd) : others(p.who, rnd, 1)[0];
    p.state = 'closed';
    const saved = [`@${a} 到了到了，谢谢你，真的谢谢。`, `被 @${a} 拖到服务区了，暖气片拆下来了，人没事。`, `@${a} 你的油救了我们一车人，这辈子记得你。`, `有台车停下来了。是 @${a}。没事了，大家别担心。`, `@${a} 东西收到了，我先睡一会儿，太累了。`];
    push(run, { who: p.who, kind: 'reply', replyTo: p.id, text: lineFrom(p.who, pick(saved, rnd), rnd), km: p.km }, now);
    return 1;
  }
  p.state = 'lost';
  if (!L.lost.includes(p.who)) L.lost.push(p.who);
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
      ensureLobby(run).rel[p.who] = { ...(relOf(run, p.who)), scammed: 1, s: -5 };
      later(run, ri(30, 70, rnd) * 1000, { who: others(p.who, rnd, 1)[0], kind: 'reply', replyTo: p.id, text: `@${L.me} 兄弟你被钓了，那个号拿了东西就下线，好几个人都上当了。`, km: c.km }, now);
      return { ok: true, msg: `已经把 ${qty}${unit}${label}留给了 ${p.who}` };
    }
    p.state = 'closed';
    bump(run, p.who, 'helped', 3);
    later(run, ri(5, 12, rnd) * 1000, { who: p.who, kind: 'reply', replyTo: p.id, text: lineFrom(p.who, `@${L.me} 收到了！！谢谢，真的谢谢，等我缓过来一定还你。`, rnd), km: p.km }, now);
    const gift = rnd() < 0.35 ? { bioCrystals: 1, scrap: ri(8, 14, rnd) } : rnd() < 0.5 ? { med: 1, scrap: ri(10, 18, rnd) } : { scrap: ri(16, 30, rnd), fuel: ri(4, 8, rnd) };
    later(run, ri(60, 150, rnd) * 1000, { kind: 'thanks', replyTo: p.id, gift }, now);
    return { ok: true, msg: `已经把 ${qty}${unit}${label}留给了 ${p.who}` };
  }

  if (action === 'answer' && p.kind === 'ask') {
    L.done.push(postId);
    p.state = 'closed';
    bump(run, p.who, 'answered', 1);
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
    bump(run, p.who, 'convoy', 3);
    const mates = others(p.who, rnd, ri(1, 2, rnd));
    for (const m of mates) bump(run, m, 'convoy', 2);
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
    bump(run, p.who, 'trade', 1);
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
  } else if (kind === 'hitch_real') {
    say(a, `${km}km 有人停车载了路边招手的那个？我看见了，是个老人家，人没事。`);
    say(b, `@${a} 运气好。我上次停，上来的不是人。`, ri(10, 25, rnd) * 1000);
  } else if (kind === 'hitch_it') {
    say(a, `${km}km 那辆打双闪的车旁边，刚才是不是有人停了？`);
    say(b, `@${a} 停了。后来那台车开走的时候，后座多了个影子。`, ri(10, 25, rnd) * 1000);
    say(d, `@${L.me} 规矩是别停。这两天晚上别睡车里。`, ri(30, 50, rnd) * 1000);
  } else if (kind === 'hitch_froze') {
    say(a, `${km}km 路边打双闪那辆车旁边，今天早上有人冻在那了，手还举着。是个真人。`, ri(60, 120, rnd) * 1000);
    say(b, `@${a} ……昨天好几台车开过去，没人停。`, ri(130, 170, rnd) * 1000);
  } else if (kind === 'mirror_hit') {
    say(a, `${km}km 刚才是不是有两台一模一样的车？后来只剩一台了。`);
    say(b, `@${L.me} 别在它旁边踩刹车。`, ri(15, 30, rnd) * 1000);
  } else if (kind === 'mirror_pass') {
    say(a, `${km}km 起雾那段，我后视镜里看见两台一样的车，一台开进雾里没出来。`);
  } else if (kind === 'straggler') {
    say(a, `${km}km 有台车绿灯一亮就冲出去了，撞上了最后一个。`);
    say(b, `@${a} 说了多少遍，数三秒。`, ri(10, 25, rnd) * 1000);
  } else if (kind === 'tunnel_through') {
    say(a, `${km}km 那条隧道，刚才灯又灭了一次。有台车没停，直接冲过去了。`);
    say(b, `@${a} 对，就得这样。谁在里面停过车的，出来挡风玻璃上全是手印。`, ri(12, 28, rnd) * 1000);
  } else if (kind === 'tunnel_stop') {
    say(a, `${km}km 隧道里是不是有台车停了？灯灭了好久才亮。`);
    say(b, `@${a} 谁说灯灭了要停车等的？那条是假的，害死人。`, ri(10, 22, rnd) * 1000);
    say(d, `@${L.me} 出来了吗？出来了就别回头看那条隧道。`, ri(30, 50, rnd) * 1000);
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
// ================= 大厅和公路接上 =================
// 在大厅里求助、人还困在路边的锚点：你这一段路正好开过他报的公里数，就会在路边真的看见他。
// （钓鱼帖例外：帖子是真的，站在那里的不是发帖的人。）
export function lobbyRoadsideFor(run, legKm, now = Date.now()) {
  const L = run?.lobby; if (!L || run.phase !== 'highway') return null;
  const km = run.km || 0;
  const p = L.posts.find((x) => x.kind === 'help' && x.state === 'open' && !L.done.includes(x.id) && x.km > km + 2 && x.km <= km + legKm && !(L.lost || []).includes(x.who));
  if (!p) return null;
  p.pinUntil = now + 8 * 60 * 1000;   // 这段路开完之前帖子不会自己结束
  const e = PEOPLE.find((x) => x[0] === p.who) || EXTRA.find((x) => x[0] === p.who);
  return { postId: p.id, who: p.who, km: p.km, car: e ? e[1] : '', scam: !!p.scam, need: p.need };
}
/** 开到求助的人跟前：outcome = 'stop' 停车 / 'pass' 开过去了。返回 { real, it, text, gave } */
export function lobbyRoadside(run, postId, outcome, now = Date.now(), rnd = Math.random) {
  const L = ensureLobby(run);
  const p = L.posts.find((x) => x.id === postId);
  if (!p || p.state !== 'open') return { ok: false, text: '' };
  const c = ctxOf(run, null);
  if (outcome === 'stop') {
    L.done.push(p.id); p.state = 'closed';
    if (p.scam) {
      const a = others(p.who, rnd, 1)[0];
      later(run, ri(25, 50, rnd) * 1000, { who: a, kind: 'reply', replyTo: p.id, text: lineFrom(a, `@${L.me} 你在 ${p.km}km 停车了？那个号发完这条就再没上过线，我们好几个人私信都没回。你看见的是谁？`, rnd), km: kmNear(c, rnd) }, now);
      return { ok: true, it: true, text: '' };
    }
    bump(run, p.who, 'helped', 5);
    const { res, qty, label, unit } = p.need || {};
    const gave = res && (run[res] || 0) >= qty;
    if (gave) run[res] -= qty;
    push(run, { who: L.me, me: true, kind: 'me', replyTo: p.id, text: `@${p.who} 我到了，就在你车边上。${gave ? `${qty}${unit}${label}给你搬下来了。` : `我也没多少${label}，先上我车暖和一下。`}`, km: c.km }, now);
    later(run, ri(4, 9, rnd) * 1000, { who: p.who, kind: 'reply', replyTo: p.id, toMe: true, text: lineFrom(p.who, pick([`@${L.me} 看见你了！我还以为又是那种开过去不停的……谢谢，真的谢谢。`, `@${L.me} 是你！频道里说路边招手的都别停，你还是停了。这个情我记一辈子。`], rnd), rnd), km: p.km }, now);
    const gift = gave ? (rnd() < 0.5 ? { bioCrystals: 1, scrap: ri(12, 20, rnd) } : { med: 1, scrap: ri(14, 24, rnd) }) : { scrap: ri(6, 12, rnd) };
    later(run, ri(50, 110, rnd) * 1000, { kind: 'thanks', replyTo: p.id, gift }, now);
    run.morale = Math.min(100, (run.morale || 0) + 6);
    if (run.rep) run.rep.survivor = Math.min(100, (run.rep.survivor || 0) + 4);
    return { ok: true, real: true, gave, text: gave ? `是大厅里的 ${p.who} · 交出 ${qty}${unit}${label}，交情 +5` : `是大厅里的 ${p.who} · 交情 +5` };
  }
  // 开过去了
  if (p.scam) {
    const a = others(p.who, rnd, 1)[0];
    later(run, ri(30, 70, rnd) * 1000, { who: a, kind: 'reply', replyTo: p.id, text: lineFrom(a, `${p.km}km 路边那个招手的，谁都别停。发这条求救的号，主人三天前就没信号了。`, rnd), km: kmNear(c, rnd) }, now);
  } else {
    const r = L.rel[p.who] || (L.rel[p.who] = { s: 0 });
    r.s = (r.s || 0) - 1;
    later(run, ri(18, 45, rnd) * 1000, { who: p.who, kind: 'reply', replyTo: p.id, text: lineFrom(p.who, pick([`刚才有辆车从我边上开过去了，没停。……算了，换我我也不敢停。`, `${p.km}km，刚才过去一辆车，我招手了，它没停。`], rnd), rnd), km: p.km }, now);
  }
  return { ok: true, text: '' };
}

export function lobbyCarTag(who) {
  const p = PEOPLE.find((x) => x[0] === who) || EXTRA.find((x) => x[0] === who);
  return p ? `${p[1]} · T${tierOf(who)}` : '';
}


// ================= 私信 =================
function dmPush(run, who, msg, now) {
  const L = ensureLobby(run);
  const keys = Object.keys(L.dms);
  if (!L.dms[who] && keys.length >= 30) {
    const old = keys.sort((a, b) => ((L.lost.includes(b) ? 0 : 1) - (L.lost.includes(a) ? 0 : 1)) || ((L.dms[a].at || L.dms[a][L.dms[a].length - 1]?.at || 0) - (L.dms[b][L.dms[b].length - 1]?.at || 0)))[0];
    delete L.dms[old]; delete L.dmUnread[old];
  }
  const list = L.dms[who] || (L.dms[who] = []);
  list.push({ at: now, ...msg });
  if (list.length > 40) list.splice(0, list.length - 40);
  if (!msg.me) L.dmUnread[who] = (L.dmUnread[who] || 0) + 1;
}
export function dmUnreadTotal(run) { return Object.values(run?.lobby?.dmUnread || {}).reduce((a, b) => a + b, 0); }
export function dmThreads(run) {
  const L = run?.lobby; if (!L) return [];
  return Object.entries(L.dms || {}).filter(([, v]) => v.length).map(([who, v]) => ({ who, last: v[v.length - 1], unread: L.dmUnread?.[who] || 0, lost: (L.lost || []).includes(who), rel: relOf(run, who) }))
    .sort((a, b) => b.last.at - a.last.at);
}
export function dmRead(run, who) { if (run?.lobby?.dmUnread) delete run.lobby.dmUnread[who]; }

const DM_STATUS = [
  (c, km, me) => `到 ${km}km 了。你那边怎么样，还顺利吗`,
  (c, km, me) => `今天开了一整天，眼睛疼。你别熬太晚。`,
  (c, km, me) => cold(c) ? `我车里刚才只剩零下 3 度，暖风修好了。你车暖风行吗` : hot(c) ? `热得受不了，我在桥洞底下躲到太阳落山。你也找个地方躲躲` : `路上积水很深，慢点开。`,
  (c, km, me) => `@${me} 你还在吗？大厅里认识的人越来越少了，看到你还在线就放心了。`,
  (c, km, me) => `我女儿问我方舟上是不是有暖气。我说有。`,
];
const DM_INTEL = [
  (c, km) => `${km + ri(20, 60, Math.random)}km 那个路口有红绿灯，我刚过，红灯特别长。别急，等它们走完。`,
  (c, km) => `前面服务区的柜台底下有人藏了东西，我拿了一半，剩下的给你留着。`,
  (c, km) => `跟你说个事，前面那段路肩有人招手。别停，千万别停。`,
  (c, km) => `守关的那个家伙怕火，有燃烧弹就带上。`,
  (c, km) => `路边有家冒蓝光的摊子，雪人开的，东西是真的，价钱也公道。`,
  (c, km) => `夜里后视镜里要是看到一辆和你一模一样的车，别看它，也别减速。`,
];
const DM_HELP = [
  { res: 'med', qty: 1, label: '药品', unit: '盒', text: '不好意思又来麻烦你……孩子发烧了，你还有药吗，一盒就行' },
  { res: 'fuel', qty: 8, label: '柴油', unit: 'L', text: '我又快没油了，能不能再匀我 8L，到站一定还你' },
  { res: 'food', qty: 1, label: '口粮', unit: '份', text: '这两天没找到吃的，你方便的话给我一份口粮' },
];
const DM_GHOST = ['你还在吗？我在你后面。', '我看见你的车灯了。', '你为什么不停下来等我', '外面好冷，让我上车吧', '我一直在找你。'];

function dmTick(run, c, rnd, now) {
  const L = ensureLobby(run);
  const friends = Object.entries(L.rel).filter(([w, r]) => (r.s || 0) >= 2 && !LOST.has(w)).map(([w]) => w);
  const ghosts = Object.entries(L.rel).filter(([w, r]) => (r.s || 0) >= 2 && LOST.has(w) && !r.ghosted).map(([w]) => w);
  // 失联的熟人：过一阵会发来一条不该发来的消息
  if (ghosts.length && rnd() < 0.25) {
    const w = pick(ghosts, rnd);
    L.rel[w].ghosted = 1;
    dmPush(run, w, { text: pick(DM_GHOST, rnd), ghost: true }, now);
    return 1;
  }
  let who, kindPool;
  if (friends.length && rnd() < 0.75) { who = pick(friends, rnd); kindPool = ['status', 'status', 'intel', 'intel', 'gift', 'help', 'invite', 'vanish']; }
  else { who = others('', rnd, 1)[0]; kindPool = ['stranger']; }
  const r = relOf(run, who);
  const km = posOf(run, who, c, rnd);
  let kind = pick(kindPool, rnd);
  if (kind === 'gift' && (r.s < 4 || r.giftDay === c.day)) kind = 'status';
  if (kind === 'invite' && (L.convoy || r.s < 4 || Math.abs(km - c.km) > 90)) kind = 'intel';
  if (kind === 'vanish' && (rnd() > 0.35 || ARC_PEOPLE.has(who))) kind = 'status';
  const say = (t, extra = {}) => dmPush(run, who, { text: lineFrom(who, t, rnd), ...extra }, now);
  if (kind === 'status') say(pick(DM_STATUS, rnd)(c, km, L.me));
  else if (kind === 'intel') say(pick(DM_INTEL, rnd)(c, km));
  else if (kind === 'gift') {
    r.giftDay = c.day;
    const g = rnd() < 0.5 ? { scrap: ri(10, 20, rnd) } : rnd() < 0.5 ? { fuel: ri(6, 12, rnd) } : { med: 1 };
    if (g.scrap) run.scrap = (run.scrap || 0) + g.scrap;
    if (g.fuel) run.fuel = (run.fuel || 0) + g.fuel;
    if (g.med) run.med = (run.med || 0) + g.med;
    const gt = g.scrap ? `废铁 ${g.scrap}` : g.fuel ? `柴油 ${g.fuel}L` : '药 1 盒';
    say(`路上捡的，用不完，${gt}放你下一个服务区了。别跟我客气。`, { gain: gt });
  } else if (kind === 'help') {
    const h = pick(DM_HELP, rnd);
    say(h.text, { act: 'help', need: { res: h.res, qty: h.qty, label: h.label, unit: h.unit }, state: 'open' });
  } else if (kind === 'invite') {
    say(`我们几个明天一起过 ${km + ri(60, 140, rnd)}km 那段，带你一个，不用看阶位。来吗`, { act: 'join', state: 'open', dest: km + ri(80, 160, rnd) });
  } else if (kind === 'vanish') {
    // 熟人出事：先是几句不对劲的话，然后失联
    say(pick(['刚才路边有个人在招手，我停了一下。', '后视镜里有一辆和我一样的车，一直跟着。', '我好像开错路了，这条路我昨天走过。'], rnd));
    later(run, ri(20, 50, rnd) * 1000, { kind: 'dm', who, msg: { text: lineFrom(who, pick(['它上车了。', '它在后座。它在学我说话。', '如果我明天没上线，帮我跟我女儿说'], rnd), rnd) } }, now);
    L.lost.push(who); LOST.add(who);
    later(run, ri(60, 100, rnd) * 1000, { who: '短波中继', kind: 'sys', text: `【信号丢失】${who} 最后的位置：${km}km。` }, now);
  } else {
    // 陌生人搭话
    const behind = km < c.km;
    say(pick([
      behind ? `你是 ${c.km}km 那台车吗？我在你后面 ${c.km - km} 公里，好久没见到活人了` : `我在你前面 ${km - c.km} 公里。前面的路有什么想问的，可以问我`,
      '看你在大厅里说话挺靠谱的，加个好友，路上互相照应',
      behind ? `前面 ${ri(km + 5, Math.max(km + 6, c.km), rnd)}km 你过了吧，怎么样` : `你后面 ${Math.max(0, c.km - ri(10, 40, rnd))}km 那段还好走吗，我有朋友在那`,
      '你好，我是新来的，这频道里的人说的都是真的吗'], rnd));
    bump(run, who, null, 1);
  }
  return 1;
}

// 你回私信：对方按交情、处境接话
export function lobbyDm(run, meta, stats, who, raw, now = Date.now(), rnd = Math.random) {
  const msg = String(raw || '').trim();
  if (!msg) return { ok: false, msg: '先写点什么' };
  if (msg.length > 120) return { ok: false, msg: '一条最多 120 字' };
  const L = ensureLobby(run); LOST = new Set(L.lost);
  const c = ctxOf(run, stats);
  dmPush(run, who, { me: true, text: msg }, now);
  dmRead(run, who);
  const r = relOf(run, who);
  if (LOST.has(who)) {
    // 失联的人：多半不回；回了也不对劲
    if (!r.ghostReplied && rnd() < 0.5) {
      r.ghostReplied = 1; L.rel[who] = r;
      later(run, ri(15, 40, rnd) * 1000, { kind: 'dm', who, msg: { text: pick(['开门。', '我就在你车外面。', '你听，我在敲你的车窗。'], rnd), ghost: true } }, now);
    }
    return { ok: true, msg: '消息已发出，对方没有在线' };
  }
  const km = posOf(run, who, c, rnd);
  let t;
  if (/谢|多谢|感谢/.test(msg)) t = pick(['客气啥，路上互相照应。', '应该的，换我也一样。', '别谢了，活着到方舟再请我吃饭。'], rnd);
  else if (/在哪|到哪|多少km|几公里/.test(msg)) t = `我在 ${km}km。${km > c.km ? `比你靠前 ${km - c.km} 公里。` : km < c.km ? `落后你 ${c.km - km} 公里，你先走。` : '跟你差不多。'}`;
  else if (/红灯|过马路|那些东西|招手|镜像|一样的车/.test(msg)) t = pick(['别说了，我现在想起来还发抖。', '我数过，过马路的每次都比上次多一个。', '规矩照守，别好奇。'], rnd);
  else if (/组队|一起|车队|带我/.test(msg)) t = r.s >= 4 ? `行，我等你。到 ${km}km 跟我说一声。` : '我现在一个人更方便，过几天再说。';
  else if (/冷|热|油|吃的|药|没了|缺/.test(msg)) t = r.s >= 3 ? '我这还有点，你先撑着，明天路过给你放服务区。' : '我也紧张，你去大厅喊一声试试。';
  else if (/你好|在吗|有人吗|hi|hello/i.test(msg)) t = pick(['在。', '在的，刚停车。', '在，怎么了'], rnd);
  else t = pick(['嗯。', '我也是这么想的。', '你说得对。路上小心。', '哈哈，你这人有意思。', '今天就聊到这吧，我得省电了。'], rnd);
  later(run, ri(5, 16, rnd) * 1000, { kind: 'dm', who, msg: { text: lineFrom(who, t, rnd) } }, now);
  if (r.s < 3) bump(run, who, null, 0.5);
  return { ok: true, msg: '已发送' };
}

// 私信里的请求：再帮一次 / 跟车队
export function lobbyDmAct(run, meta, stats, who, idx, now = Date.now(), rnd = Math.random, opt = 0) {
  const L = ensureLobby(run);
  const c = ctxOf(run, stats);
  const m = L.dms[who]?.[idx];
  if (!m || m.state !== 'open') return { ok: false, msg: '这件事已经过去了' };
  if (m.act === 'arc') return arcChoose(run, who, m, opt, c, now);
  if (m.act === 'help') {
    const { res, qty, label, unit } = m.need;
    if ((run[res] || 0) < qty) return { ok: false, msg: `你的${label}不够（要 ${qty}${unit}）` };
    run[res] -= qty; m.state = 'done';
    bump(run, who, 'helped', 2);
    dmPush(run, who, { me: true, text: `给你留了 ${qty}${unit}${label}。` }, now);
    later(run, ri(8, 20, rnd) * 1000, { kind: 'dm', who, msg: { text: lineFrom(who, pick(['收到了。我欠你两次了。', '谢谢你，真的。等到了方舟我一定找到你。', '你是这条路上最好的人。'], rnd), rnd) } }, now);
    return { ok: true, msg: `送给 ${who} ${qty}${unit}${label}，交情更深了` };
  }
  if (m.act === 'join') {
    if (L.convoy) return { ok: false, msg: `你已经在 ${L.convoy.leader} 的车队里了` };
    m.state = 'done';
    const mates = others(who, rnd, ri(1, 2, rnd));
    L.convoy = { leader: who, mates, untilKm: Math.max(c.km + 40, m.dest || c.km + 100), fromKm: c.km };
    dmPush(run, who, { me: true, text: '来。' }, now);
    later(run, ri(5, 12, rnd) * 1000, { kind: 'dm', who, msg: { text: lineFrom(who, `好，跟在 ${mates[0]} 后面，到 ${L.convoy.untilKm}km 散。`, rnd) } }, now);
    later(run, ri(40, 90, rnd) * 1000, { kind: 'convoy_talk' }, now);
    bump(run, who, 'convoy', 2);
    return { ok: true, msg: `加入了 ${who} 的车队，到 ${L.convoy.untilKm}km` };
  }
  return { ok: false, msg: '做不了这个' };
}

// 个人资料：车、位置、交情、你们之间的事
export function lobbyProfile(run, stats, who) {
  const L = ensureLobby(run);
  const c = ctxOf(run, stats);
  const p = PEOPLE.find((x) => x[0] === who) || (L.extra || []).find((x) => x[0] === who);
  const r = relOf(run, who);
  const km = L.pos[who]?.km ?? null;
  const posts = L.posts.filter((x) => x.who === who).length;
  const notes = [r.helped && `你帮过 TA ${r.helped} 次`, r.answered && `回答过 TA 的问题`, r.convoy && `同过车队`, r.trade && `做过买卖`, r.scammed && `骗过你`].filter(Boolean);
  return {
    who, car: p ? p[1] : '', tier: p ? tierOf(who) : 0, km, gap: km == null ? null : km - c.km,
    rel: r.s || 0, relName: r.scammed ? '骗子' : relLabel(r.s), lost: L.lost.includes(who), notes, posts,
  };
}

// 旧频道委托：用真人口吻放进大厅（奖励和剧情密码照旧，由主程序结算）
const QUEST_VOICE = {
  gci_prep_tip: ['冷库调度老孙', '城郊冷库老板跑了，剩半车冻牛肉和两桶防冻柴油。3500 现金一口价，自己开车来拉。'],
  gci_prep_bunker: ['退役工程兵老赵', '谁能帮我买两箱降压药，药钱 4000。我把城南 0714 防空洞的门禁密码给你，我在那儿守过三年。'],
  gci_hw_sos: ['带着女儿的林姐', '冰坡上没油了，车里就我和女儿。谁能送 10L 柴油过来，我爸留下的两块金条和一枚军用芯片都给你。'],
  gci_hw_swap: ['铁道商盟巡逻车', '商盟修桥缺废铁。18 块换 28L 抗冻柴油，外加一把空投钥匙。车停在桥头，自己过来交。'],
  gci_hw_crystal: ['鸦爷', '收黄金。2 块换 3 颗纯净晶核加两枚铝热弹，打七号化工厂用得上。老规矩，钱货两清。'],
  gci_hw_tower: ['气象局出来的人', '我手上有 9901 气象塔的门禁密钥，还有一把黑盒钥匙。只要两颗军工芯片。方舟议会的事，你看了就知道。'],
};
export function lobbySyncQuests(run, defs, now = Date.now()) {
  const L = ensureLobby(run);
  const claimed = run.chatClaimedIds || [];
  let n = 0;
  for (const q of defs || []) {
    if (claimed.includes(q.id) || q.phase !== run.phase || (q.minKm && (run.km || 0) < q.minKm)) continue;
    if (L.posts.some((x) => x.questId === q.id) || L.done.includes('q_' + q.id)) continue;
    const [who, text] = QUEST_VOICE[q.id] || [q.sender, q.text];
    push(run, { who, kind: 'quest', text, questId: q.id, btnLabel: q.btnLabel, state: 'open', km: Math.round(run.km || 0) }, now);
    n++;
  }
  return n;
}
export function lobbyQuestDone(run, postId, resultText, now = Date.now()) {
  const L = ensureLobby(run);
  const p = L.posts.find((x) => x.id === postId);
  if (!p) return;
  p.state = 'closed';
  L.done.push('q_' + p.questId);
  push(run, { who: L.me, me: true, kind: 'me', replyTo: p.id, text: `@${p.who} 成交。`, km: Math.round(run.km || 0) }, now);
  const gain = (String(resultText).match(/[^！。]*[+＋×][^！]*/g) || []).join('，').replace(/^[，、\s]+/, '').slice(0, 60);
  later(run, 6000, { who: p.who, kind: 'reply', replyTo: p.id, toMe: true, text: `@${L.me} ${['东西给你了，点点数。', '收到了，说话算话。', '交给你了。路上小心。'][Math.floor(Math.random() * 3)]}`, gain }, now);
  bump(run, p.who, 'trade', 2);
}

// ================= 熟人的长线故事：按天推进，选项有后果 =================
// 每段：when(state) 可选；text 可以是函数；opts 里 cost 要扣、gain 给东西、flag 记下选择、reply 是对方的回话
const ARCS = {
  arc_mom: {
    who: '带娃上路', startDay: 10,
    stages: [
      { gap: 2, text: '你好，冒昧私信你。我一个人带着女儿在路上，她六岁。大厅里有人说你靠得住，以后路上能互相报个平安吗？',
        opts: [{ label: '可以，每天报一次', rel: 2, flag: 'friend', reply: '谢谢你。她叫小雨，她说你的车灯很好看。' }, { label: '我顾不上别人', reply: '好的，打扰了。' }] },
      { gap: 2, text: '小雨烧了一夜，三十九度八。车上的退烧药昨天就吃完了。你那里还有药吗？',
        opts: [{ label: '给 1 盒药', cost: { med: 1 }, rel: 3, flag: 'gaveMed', reply: '收到了……她刚刚睡着了。谢谢你，真的谢谢你。' }, { label: '我也没有了', reply: '没关系。我再去服务区找找。' }] },
      { gap: 3, text: (f) => (f.gaveMed ? '烧退了。小雨给你画了一张画，我拍下来了：一辆车，车灯画得特别大，旁边写着你的名字。' : '烧还没退。我在服务区找到半瓶不知道过没过期的药，喂她吃了。'),
        gain: (f) => (f.gaveMed ? { morale: 6 } : null) },
      { gap: 2, text: '问你一件事。如果我出了事，你能帮我把小雨带到方舟吗？她的座位登记在我名下，我不在了就作废了。',
        opts: [{ label: '我答应你', rel: 3, flag: 'promise', reply: '……谢谢。我把她的登记号发给你了。你别弄丢。' }, { label: '我做不到', reply: '我明白。是我不该问。' }] },
      { gap: 2, lostChance: (f) => (f.gaveMed ? 0.3 : 0.6),
        text: (f) => (f.lost ? '（用妈妈的手机打的字）妈妈下车去找油，一直没回来。外面有人在敲窗户，我没开。' : '我们到前线了！小雨说一定要见你。等你到了方舟，我们请你吃热汤面。'),
        gain: (f) => (f.lost ? null : { bioCrystals: 2, morale: 10 }),
        opts: (f) => (f.lost ? (f.promise
          ? [{ label: '别开门，我过去接你', cost: { fuel: 12 }, flag: 'rescued', gain: { morale: 12, repSurvivor: 10 }, reply: '（小雨）你的车灯。我看到了。和画上的一样。' }, { label: '……', reply: '（这个账号再也没有上线）', lose: true }]
          : [{ label: '别开门，等天亮', reply: '（她没有再回复）', lose: true }]) : null) },
    ],
  },
  arc_vet: {
    who: '退伍老兵周', startDay: 12,
    stages: [
      { gap: 2, text: '小同志，看你在频道里说话挺稳。我当了二十年兵，路上遇到硬茬子，可以问我。',
        opts: [{ label: '请教打法', rel: 2, gain: { morale: 3 }, reply: '记住三条：看清它抬手，提前躲；它出大招前会停一下；打不过就回车上，车比你经打。' }, { label: '谢谢，暂时不用', reply: '行。有事喊我。' }] },
      { gap: 2, text: '守关的那个家伙我侦察过了，怕火，左边防守弱。你到了提前说一声，我给你压阵。',
        opts: [{ label: '到时候一起打', rel: 2, flag: 'ally', reply: '好。一言为定。' }, { label: '我自己能行', reply: '有志气。别逞强。' }] },
      { gap: 3, text: '我老伙计没了。昨晚过路口，他没等绿灯数完就走了。我在原地等了他三个小时。',
        opts: [{ label: '节哀，路上还有我', rel: 2, reply: '嗯。小同志，你要好好的。' }, { label: '（不回）', reply: '' }] },
      { gap: 2, text: '我决定一个人先去打那个守关的。我这把年纪，方舟的座位让给年轻人吧。这些东西你留着。',
        gain: (f) => ({ item: ['it_emp', 2], scrap: f.ally ? 30 : 18 }) },
      { gap: 1, lostChance: (f) => (f.ally ? 0.35 : 0.55),
        text: (f) => (f.lost ? '（最后一条）它比我侦察的时候大。告诉年轻人，别学我。' : '打下来了。老骨头还行。你那份功劳给你留着呢。'),
        gain: (f) => (f.lost ? null : { techChips: 1, morale: 8 }) },
    ],
  },
  arc_doc: {
    who: '白大褂', startDay: 15,
    stages: [
      { gap: 2, text: '我是医生，开救护车的。大厅里有人说你见过过马路的那些东西。能跟我说说你看到了什么吗？',
        opts: [{ label: '它们没有脸', rel: 2, reply: '……和我看到的一样。' }, { label: '我不想提', reply: '理解。' }] },
      { gap: 2, text: '我做了一件不该做的事。我解剖了一个倒在路边的。里面是空的，只有雪。还有一张驾驶证。' },
      { gap: 2, text: '驾驶证上的人我查到了。灾变第一天，他在城东一个路口闯了红灯。',
        opts: [{ label: '所以它们原来都是人？', rel: 1, flag: 'lore', reply: '我不知道。但我开始怀疑，过马路的那些，都是闯过红灯的人。' }, { label: '别查了', reply: '已经停不下来了。' }] },
      { gap: 3, text: '我需要一颗晶核做对照实验。你能给我一颗吗？我把研究笔记发给你。',
        opts: [{ label: '给 1 颗晶核', cost: { bioCrystals: 1 }, rel: 3, flag: 'notes', gain: { med: 3 }, rule: ['f_count', 'false', '白大褂的笔记：过马路的是单数还是双数，和危险没有任何关系。'], reply: '笔记发你了。还有三盒药，路上用。' }, { label: '我也不够用', reply: '好吧。' }] },
      { gap: 3, lostChance: () => 0.5,
        text: (f) => (f.lost ? '我今天在路口等红灯。数到第七个的时候，它停下来，看着我。它胸口别着我的工牌。' : '我想明白了一些事。别闯红灯，永远别。还有，别在它们面前说出自己的名字。'),
        gain: (f) => (f.lost ? null : { morale: 6 }) },
    ],
  },
};
export const ARC_PEOPLE = new Set(Object.values(ARCS).map((a) => a.who));
const fnv = (v, f) => (typeof v === 'function' ? v(f) : v);

function applyGain(run, g) {
  if (!g) return '';
  const notes = [];
  if (g.morale) { run.morale = Math.min(100, (run.morale || 0) + g.morale); notes.push(`士气 +${g.morale}`); }
  if (g.med) { run.med = (run.med || 0) + g.med; notes.push(`药 ${g.med} 盒`); }
  if (g.scrap) { run.scrap = (run.scrap || 0) + g.scrap; notes.push(`废铁 ${g.scrap}`); }
  if (g.fuel) { run.fuel = (run.fuel || 0) + g.fuel; notes.push(`柴油 ${g.fuel}L`); }
  if (g.bioCrystals) { run.bioCrystals = (run.bioCrystals || 0) + g.bioCrystals; notes.push(`晶核 ${g.bioCrystals}`); }
  if (g.techChips) { run.techChips = (run.techChips || 0) + g.techChips; notes.push(`军工芯片 ${g.techChips}`); }
  if (g.repSurvivor && run.rep) { run.rep.survivor = Math.min(100, (run.rep.survivor || 0) + g.repSurvivor); notes.push(`幸存者声望 +${g.repSurvivor}`); }
  if (g.item) { run.items = run.items || {}; run.items[g.item[0]] = (run.items[g.item[0]] || 0) + g.item[1]; notes.push(`${g.item[0] === 'it_emp' ? 'EMP 脉冲雷' : '道具'} ×${g.item[1]}`); }
  return notes.join('、');
}

function arcTick(run, c, rnd, now) {
  const L = ensureLobby(run);
  if (c.prep || now - (L.lastArc || 0) < 45000) return 0;
  for (const [id, def] of Object.entries(ARCS)) {
    const st = L.arcs[id] || (c.day >= def.startDay ? (L.arcs[id] = { stage: 0, due: c.day, flags: {}, sent: false }) : null);
    if (!st || st.done || st.sent || c.day < st.due) continue;
    const sd = def.stages[st.stage];
    if (!sd) { st.done = true; continue; }
    if (sd.lostChance && st.flags.lost === undefined) st.flags.lost = rnd() < fnv(sd.lostChance, st.flags);
    const opts = fnv(sd.opts, st.flags);
    const gainTxt = applyGain(run, fnv(sd.gain, st.flags));
    dmPush(run, def.who, { text: fnv(sd.text, st.flags), gain: gainTxt || undefined, arc: id, stage: st.stage, opts: opts ? opts.map((o) => o.label) : undefined, state: opts ? 'open' : undefined, act: opts ? 'arc' : undefined }, now);
    L.lastArc = now;
    if (opts) { st.sent = true; st.openDay = c.day; }
    else finishStage(run, id, st, sd, c, now);
    return 1;
  }
  // 选项放着不回：两天后按「没回」处理
  for (const [id, def] of Object.entries(ARCS)) {
    const st = L.arcs[id];
    if (!st || st.done || !st.sent || c.day < (st.openDay || 0) + 2) continue;
    const msgs = L.dms[def.who] || [];
    const m = msgs.find((x) => x.arc === id && x.stage === st.stage && x.state === 'open');
    if (m) { m.state = 'done'; m.chose = -1; }
    const sd = def.stages[st.stage];
    const opts = fnv(sd.opts, st.flags) || [];
    const last = opts[opts.length - 1];
    if (last?.lose) loseArcPerson(run, def.who, now);
    finishStage(run, id, st, sd, c, now);
  }
  return 0;
}
function finishStage(run, id, st, sd, c, now) {
  st.sent = false;
  st.stage += 1;
  st.due = c.day + (sd.gap || 1);
  if (st.flags.lost) { loseArcPerson(run, ARCS[id].who, now); st.done = true; }
  if (st.stage >= ARCS[id].stages.length) st.done = true;
}
function loseArcPerson(run, who, now) {
  const L = ensureLobby(run);
  if (!L.lost.includes(who)) { L.lost.push(who); LOST.add(who); }
  push(run, { who: '短波中继', kind: 'sys', text: `【信号丢失】${who} 最后的位置：${L.pos[who]?.km ?? '未知'}km。` }, now + 1);
}
/** 在私信里选了长线故事的一个选项 */
function arcChoose(run, who, m, optIdx, c, now) {
  const L = ensureLobby(run);
  const id = m.arc, def = ARCS[id], st = L.arcs[id];
  if (!def || !st || st.stage !== m.stage) return { ok: false, msg: '这件事已经过去了' };
  const sd = def.stages[st.stage];
  const opts = fnv(sd.opts, st.flags) || [];
  const o = opts[optIdx];
  if (!o) return { ok: false, msg: '做不了这个' };
  for (const [k, v] of Object.entries(o.cost || {})) {
    if ((run[k] || 0) < v) return { ok: false, msg: `你的${{ med: '药品', fuel: '柴油', bioCrystals: '晶核', scrap: '废铁', food: '口粮' }[k] || k}不够（要 ${v}）` };
  }
  for (const [k, v] of Object.entries(o.cost || {})) run[k] -= v;
  if (o.flag) st.flags[o.flag] = true;
  if (o.rel) bump(run, who, null, o.rel);
  const g = applyGain(run, o.gain);
  let ruleTxt = '';
  if (o.rule) ruleTxt = ruleVerify(run, o.rule[0], o.rule[1], o.rule[2], now);
  m.state = 'done'; m.chose = optIdx;
  dmPush(run, who, { me: true, text: o.label }, now);
  if (o.reply) later(run, 6000, { kind: 'dm', who, msg: { text: o.reply, gain: g || undefined } }, now);
  if (o.lose) { st.flags.lost = true; later(run, 20000, { kind: 'dm', who, msg: { text: '（对方已离线）', ghost: true } }, now); }
  finishStage(run, id, st, sd, c, now);
  return { ok: true, msg: [g && `收到：${g}`, ruleTxt].filter(Boolean).join('；') || '已回复' };
}
