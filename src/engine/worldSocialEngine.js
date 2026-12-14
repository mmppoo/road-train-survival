// 《这车我改定了》v11.0 深度互动 NPC 对话引擎 & 活态互怼全球短波聊天引擎
// 核心特性：
// 1. 全球短波频道 NPC 紧贴「最近刚发生的事件 / 当前天气 / 你的座驾 / 通关副本 / 剧情进展」互相 @回复 对话！
// 2. 玩家可在全球频道自由打字发言（支持 @鸦爷/@雷震/@陆沉/@林清/@老王/@林博士/@白教授），触发多位 NPC 实时接话与互相吐槽！
// 3. 12 位深度 NPC（4大势力首领 + 3大世界关键人物 + 5大车组专家）支持持久聊天记录、自由打字深聊、情境感知与真实物资/情报反馈！

import { SCENE_ASSETS, CREW_CATALOG } from '../data/catalog.js?v=136';
import { FACTION_LEADERS } from '../data/worldContent.js?v=136';
import { DUNGEONS_55 } from '../data/dungeons55.js?v=136';

export const EXTRA_WORLD_NPCS = [
  {
    id: 'npc_drlin', factionId: 'survivor', name: '林博士', role: '极寒基因学者 · 731冷库幸存者',
    portrait: SCENE_ASSETS.shopBio,
    personality: '理性狂热、痴迷生物抗寒进化，开口常带科研术语但心系人类存续',
    stageGreetings: {
      prep: '“降温曲线完全违背大气物理规律！趁现在多备几盒抗生素和防冻油，未来生物变异会改变整个世界。”',
      zone1: '“第一战区的冰狼胸口已经开始凝结活体晶核了！如果你拿到纯净母核，千万别随便烧掉！”',
      zone2: '“跨江冰桥的低温已经突破临界值，没有恒温柴暖或抗冻血清的人类活不过三天。”',
      zone3: '“我就在酸雨区 731 地下冷库里！把变异晶核带给我，我能为你提炼出零副作用的极寒共生血清！”',
      zone4: '“血雾是电磁诱导与生物孢子的混合体！拿驱雾弹和紫外强光灯护住精神，千万别听血雾里的低语！”',
      zone5: '“极夜 -72℃ 依然阻挡不了你们的列车！你就是人类适应冰河新纪元的活体奇迹！”',
    },
    topics: [
      { id: 't_bio_secret', label: '深聊：变异晶核究竟为何能对抗 -70℃ 极寒？', reward: { bioCrystals: 1 }, repDelta: 4, text: '林博士推了推结霜的眼镜：“晶核是一种自发吸热转化代谢体，装在基因诊所或 T3 车魂里，能让血肉与钢铁同时抵御极夜！这颗样本送你研究！”（变异晶核 +1）' },
      { id: 't_731', label: '请教【731 酸雨化工母厂】等高危变异副本打法', reward: { item: { id: 'it_thermite', qty: 1 } }, repDelta: 4, text: '林博士递来一枚铝热燃烧弹：“变异兽群怕高温灼烧！进冷链枢纽、731母厂和霜骨巨兽巢前，务必在工作台多搓几枚铝热燃烧弹！”（铝热燃烧弹 ×1）' },
      { id: 't_serum', label: '分享本局实战体征数据换取应急医疗补给', reward: { med: 2, morale: 8 }, repDelta: 4, text: '林博士飞快记录完你的抗寒数据，回赠两盒高纯度冻伤急救包！（药品 +2，士气 +8）' },
    ],
  },
  {
    id: 'npc_laowang', factionId: 'caravan', name: '秋名山老王', role: '荒野十冠车神 · 武装五菱传奇',
    portrait: './assets/images/car_wuling.jpg',
    personality: '豪爽话痨、改装狂魔、最爱吹嘘漂移技术和评价别人的座驾',
    stageGreetings: {
      prep: '“兄弟！前七天千万别只顾着买泡面，趁汽修厂还开着赶紧把柴暖和雪地钉胎焊上，不然第 8 天寸步难行！”',
      zone1: '“哈哈哈死城高架全是我的胎印！开什么车不重要，敢焊撞角、敢踩涡轮加速的才是真汉子！”',
      zone2: '“冰桥上面滑得像涂了油！记住：看到敌方蓄力重击直接踩油门【破冰冲撞】打断它，爽得飞起！”',
      zone3: '“酸雨区竞速赛可太刺激了！没改 T2 分支重装的车进去车漆都得被啃光！”',
      zone4: '“在血雾里飙到 120km/h 才叫艺术！兄弟你现在车速多少了？有没有装涡轮氮气？”',
      zone5: '“牛逼！你都杀到极夜方舟了，荒野第一车神的宝座我老王心服口服让给你！”',
    },
    topics: [
      { id: 't_drift', label: '请教冰面漂移提速与涡轮氮气省油秘诀', reward: { fuel: 12 }, repDelta: 4, text: '老王拍着引擎盖大笑：“匀速巡航最省油，遇到暴雪天走避风驿站，想飙车捞路边油桶就开涡轮！这 12L 负 35 号柴油送你润润油路！”（柴油 +12L）' },
      { id: 't_car_rank', label: '聊聊 15 款车型从单车电驴到矿山巨兽的改车心得', reward: { scrap: 16 }, repDelta: 4, text: '老王竖起大拇指：“单车电驴起步最省钱、五菱最万金油、兰博超跑极速全服第一但必须先装雪地胎防托底！拿 16 份废铁去焊好你的战车！”（废铁 +16）' },
      { id: 't_arena_tip', label: '打听【荒野十冠车王争霸】与深渊竞速内幕', reward: { goldLoot: 1, morale: 10 }, repDelta: 4, text: '老王眨眨眼：“把荒野十冠十幕故事链打穿，最后给的黄金和黑盒够你直接买两台顶级豪车！”（黄金 +1，士气 +10）' },
    ],
  },
  {
    id: 'npc_prof_bai', factionId: 'military', name: '白教授', role: '零号方舟总工程师 · 时间黑匣守密人',
    portrait: SCENE_ASSETS.zoneGate,
    personality: '深沉睿智、知晓黑匣循环与零号方舟全部真相的幕后导师',
    stageGreetings: {
      prep: '“又一次回到灾变前 168 小时了……记住，你在离岸信托里存下的每一分钱，都会通过零号量子锚点延续到下一局。”',
      zone1: '“死城里停着脱轨的 ARK-0 零号撤离专列，去拿到航行黑匣，那是你揭开整个世界真相的第一步。”',
      zone2: '“你脑中的黑匣子不是偶然产物——它连接着极夜深处零号方舟遗迹的时间锚点。”',
      zone3: '“酸雨中继站还保留着零号方舟的加密通信线路，抓紧去完成解码吧。”',
      zone4: '“9901 气象实验塔和零号方舟遗迹是解开极寒永冻的左右两把钥匙，你已经非常接近终点了！”',
      zone5: '“欢迎来到极夜尽头，领航员！零号方舟与无尽深渊 55 座遗迹的终极秘密正在等待你亲手揭晓！”',
    },
    topics: [
      { id: 't_loop_truth', label: '追问：为什么我死了能带着记忆和开局资金回到七天前重来？', reward: { techChips: 1, morale: 10 }, repDelta: 5, text: '白教授缓缓点头：“因为零号方舟的量子锚点把你的意识锁定在灾变前七天——每一次重来积累的科技树、开局资金与车魂，都是为了让你终结这场永冻！”（军工芯片 +1，士气 +10）' },
      { id: 't_ark_dng', label: '打听 55 座极寒副本与【零号方舟遗迹】通关收益', reward: { scrap: 20 }, repDelta: 4, text: '白教授展开全战区副本星图：“六大战区共 55 座遗迹副本，每座分普通/困难/炼狱三阶！打通就能狂刷钻石、绝密黑盒与蓝图积分，觉得打不过 Boss 随时可以携宝安全撤离！”（废铁 +20）' },
      { id: 't_chronicle', label: '梳理 12 条大世界联通故事链与真结局条件', reward: { goldLoot: 1, supplyKeys: 1 }, repDelta: 5, text: '白教授递来一把军用钥匙：“记住，12 条长故事链彼此联通！拿到气象塔铁证冲进 1,000km 赤道方舟可解锁 S+ 真结局，之后还能一键冲入无尽极夜深渊！”（黄金 +1，空投钥匙 +1）' },
    ],
  },
];

export const ALL_WORLD_NPCS = [...FACTION_LEADERS, ...EXTRA_WORLD_NPCS];

export function recordWorldEvent(run, text, kind = 'news') {
  if (!run || !text) return;
  if (!Array.isArray(run.recentWorldEvents)) run.recentWorldEvents = [];
  run.recentWorldEvents.unshift({
    id: `we_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    day: run.day || 1,
    km: run.km || 0,
    kind,
    text,
  });
  if (run.recentWorldEvents.length > 16) run.recentWorldEvents.length = 16;
}

// 根据最近发生的事件，自动生成 2~3 位 NPC 互相 @回复 的活态世界频道热议串！
export function pushReactiveBanterThread(run, meta, headline, kind = 'news', dispName = '', stats = null) {
  if (!run) return;
  if (!Array.isArray(run.globalChat)) run.globalChat = [];
  const timeTag = run.phase === 'prep' ? `第${run.day}天·余${run.hoursLeft}h` : `第${run.day}天·${run.km}km`;
  const carTxt = dispName || '改装战车';
  const pow = stats?.combatPower || 30;
  const uid = Date.now();

  let thread = [];
  if (kind === 'dungeon_clear') {
    thread = [
      { sender: '旧世军工·雷震', tag: '战报播报', text: `刚截获遗迹传感器信号：有人单枪匹马把【${headline}】彻底打穿了！连关底 Boss 都被轰成渣！` },
      { sender: '黑市鸦爷', tag: '暗网爆料', text: `@雷震 嘿嘿，我早盯着这位了！开着【${carTxt}】（战力${pow}）满载钻石和黑盒出来的，现在全暗网都在抢他的战利品！` },
      { sender: '秋名山老王', tag: '车神热议', text: `@鸦爷 卧槽太离谱了！兄弟打完这本赶紧挑战困难/炼狱难度啊，奖励直接翻三倍！` },
    ];
  } else if (kind === 'car_bought') {
    thread = [
      { sender: '二手车老陈', tag: '4S现场', text: `刚刚有个狠人在车行直接提走了【${headline}】！连眼皮都没眨一下！` },
      { sender: '秋名山老王', tag: '车友群', text: `@二手车老陈 行家啊！趁前七天赶紧把柴暖和雪地胎装上，等第 8 天断电这车就是行走的印钞机！` },
      { sender: '极品路人甲', tag: '吃瓜', text: `@秋名山老王 笑死，真信零下六十度末日啊？我倒要看看第 8 天你们怎么收场！` },
    ];
  } else if (kind === 'mod_installed') {
    thread = [
      { sender: '汽修老周', tag: '车间动态', text: `刚给一台【${carTxt}】焊完了【${headline}】，这手艺零下六十度绝对稳如老狗！` },
      { sender: '北方商盟·陆沉', tag: '商路观察', text: `@汽修老周 现在肯花时间精改底盘的都是明白人，等进了冰原这台车绝对能冲进前十战力榜！` },
    ];
  } else if (kind === 'story_arc') {
    thread = [
      { sender: '短波情报员', tag: '突发头条', text: `【全服快讯】${headline}` },
      { sender: '白教授', tag: '绝密频段', text: `@短波情报员 因果齿轮又转动了一格……这位开【${carTxt}】的车主正在改写整个极寒纪元的时间线！` },
      { sender: '自由幸存者·林清', tag: '前线回应', text: `@白教授 无论真相多残酷，只要他的车灯还亮着，我们沿途所有幸存者都站在他这边！` },
    ];
  } else if (kind === 'boss_kill') {
    thread = [
      { sender: '荒野侦察兵', tag: '前线目击', text: `大新闻！！${headline} 全程炮火震碎了半边冰崖！` },
      { sender: '秋名山老王', tag: '车神惊叹', text: `@荒野侦察兵 我刚还在想那尊守关 Boss 谁能啃下来，结果人家开【${carTxt}】直接碾过去了？！` },
      { sender: '黑市鸦爷', tag: '盘口变动', text: `@秋名山老王 赶紧改赔率！这台【${carTxt}】冲进 1,000km 赤道方舟的赔率已经跌穿地板了！` },
    ];
  } else {
    thread = [
      { sender: '短波路况台', tag: '实时动态', text: `【最新动态】${headline}` },
      { sender: '北方商盟·陆沉', tag: '频道互动', text: `@短波路况台 各位车主注意看最新局势！手头缺油缺弹的记得去废土商店或副本里补齐！` },
    ];
  }

  // 按顺序压入顶部（最新在最前，保持阅读对话先后逻辑）
  for (let i = 0; i < thread.length; i++) {
    run.globalChat.unshift({
      id: `gc_banter_${uid}_${i}`,
      sender: thread[i].sender,
      tag: thread[i].tag,
      text: thread[i].text,
      timeTag,
      isPlayer: false,
      highlight: i === 0,
    });
  }
  if (run.globalChat.length > 60) run.globalChat.length = 60;
}

// ==========================================
// 玩家在「全球短波频道」自由打字发言 → 多位 NPC 实时接话 + 互相 @讨论！
// ==========================================
export function sendGlobalFreeText(run, meta, rawText, disp, stats) {
  const msg = String(rawText || '').trim();
  if (!msg) return { ok: false, msg: '请输入你想在世界频道发送的内容' };
  if (msg.length > 120) return { ok: false, msg: '单条电台广播最多 120 字' };

  if (!Array.isArray(run.globalChat)) run.globalChat = [];
  if (!Array.isArray(run.chatUsedActions)) run.chatUsedActions = [];

  const timeTag = run.phase === 'prep' ? `第${run.day}天·余${run.hoursLeft}h` : `第${run.day}天·${run.km}km`;
  const uid = Date.now();
  const latestEv = run.recentWorldEvents?.[0]?.text || '';
  const carName = disp?.name || '改装战车';

  // 1. 先发玩家自己的消息
  run.globalChat.unshift({
    id: `gc_pmsg_${uid}`,
    sender: `你 · ${disp?.shortName || '车主'}`,
    tag: '我的发言',
    text: msg,
    timeTag,
    isPlayer: true,
  });

  // 2. 智能语义 + @指定NPC + 结合最近事件，生成 2~3 位 NPC 对你和彼此的实时回复！
  const lower = msg.toLowerCase();
  const replies = [];
  let bonusToast = '';
  const dailyBonusKey = `freechat_bonus_d${run.day}`;
  const canGrantDaily = !run.chatUsedActions.includes(dailyBonusKey);

  if (msg.includes('@鸦爷') || /鸦爷|黑市|黄金|暗网|拍卖|托儿/.test(msg)) {
    replies.push({
      sender: '黑市鸦爷', tag: '@回复你',
      text: `@你 嘿嘿，找我鸦爷算你问对人了！开着【${carName}】想暴富就去刷黑市拍卖、打金库副本或者把黄金留到结算翻倍带去下一局！`,
    });
    replies.push({
      sender: '北方商盟·陆沉', tag: '@鸦爷',
      text: `@鸦爷 少忽悠人家去赌盘口！兄弟稳扎稳打攒够 30 商盟声望，全废土五大商店永久 8 折不香吗？`,
    });
  } else if (msg.includes('@雷震') || /雷震|军工|机甲|emp|0714|boss|打不过|战力/.test(lower)) {
    replies.push({
      sender: '旧世军工·雷震', tag: '@回复你',
      text: `@你 你当前战力 ${stats.combatPower}！打不过强敌就盯紧【蓄力重击】用破冰冲撞打断挂 +35% 破绽，再去工作台手搓克制炸弹！`,
    });
    replies.push({
      sender: '武器师·沈秋', tag: '@雷震',
      text: `@雷震 补充一点：把核电舱和轨道炮、熔炉和炮塔相邻摆好触发羁绊，战力直接暴涨一大截！`,
    });
  } else if (msg.includes('@陆沉') || /陆沉|油|柴油|口粮|吃|饿|缺钱|买车|交易|换/.test(msg)) {
    replies.push({
      sender: '北方商盟·陆沉', tag: '@回复你',
      text: `@你 听到你喊补给了！${run.phase === 'prep' ? '前七天赶紧去金融货运跑急单或超市囤货，别等第 4 天全面涨价！' : `你目前柴油 ${run.fuel}L、口粮 ${run.food}天，去【废土商路】流浪商队或打【冷链/油库副本】最解渴！`}`,
    });
    replies.push({
      sender: '秋名山老王', tag: '@陆沉',
      text: `@陆沉 哈哈对，开车的时候瞪大眼睛点路面上飘过的油桶和废铁箱，白捡的油开着最香！`,
    });
  } else if (msg.includes('@林清') || /救命|求助|帮|冷|失温|柴暖|冻/.test(msg)) {
    replies.push({
      sender: '自由幸存者·林清', tag: '@回复你',
      text: `@你 撑住兄弟！${stats.insideTemp < 0 ? `监测到你车内已经 ${stats.insideTemp}℃ 失温了！立刻去汽修厂或进化改装装【驻车柴暖】！` : `你车内现在 ${stats.insideTemp}℃ 很稳，遇到避风驿站记得休整保士气！`}`,
    });
    replies.push({
      sender: '林博士', tag: '@林清',
      text: `@林清 如果到了第三战区，把变异晶核拿到基因诊所打一针【极寒耐冻血清】，-70℃ 极夜照样穿短袖！`,
    });
    if (canGrantDaily) {
      run.chatUsedActions.push(dailyBonusKey);
      run.morale = Math.min(100, run.morale + 5);
      run.rep.survivor = Math.min(100, (run.rep.survivor || 0) + 3);
      bonusToast = '频道暖心互助！士气 +5、自由幸存者声望 +3！';
    }
  } else if (msg.includes('@老王') || /车|超跑|五菱|电驴|单车|三轮|速度|飙车|漂移|涡轮/.test(msg)) {
    replies.push({
      sender: '秋名山老王', tag: '@回复你',
      text: `@你 聊车我就来劲了！你这台【${carName}】巡航能飙到 ${stats.cruiseSpeedKmh}km/h，开涡轮直接破 ${Math.round(stats.cruiseSpeedKmh * 1.58)}km/h！等装满两件末日武装赶紧突破 T2 分支进化！`,
    });
    replies.push({
      sender: '汽修老周', tag: '@秋名山老王',
      text: `@秋名山老王 别光顾着飙车把底盘刮烂了，低趴车不装雪地钉胎在暴雪里分分钟托底！`,
    });
  } else if (msg.includes('@白教授') || /副本|9901|方舟|零号|真相|循环|剧情|故事/.test(msg)) {
    replies.push({
      sender: '白教授', tag: '@回复你',
      text: `@你 极寒背后藏着「北极冷核」与「零号方舟」两大真相！六大战区共有 55 座深度副本和 12 条联通长剧情等你逐一揭开（你已通关 ${meta.totalDungeonClears || 0} 次副本）！`,
    });
    replies.push({
      sender: '林博士', tag: '@白教授',
      text: `@白教授 没错，而且前面故事链拿到的密码与线索，在后面的高阶副本里全都能触发免战捷径！`,
    });
  } else {
    // 紧贴最近刚发生的世界动态 + 你的当前进度，绝不空洞！
    const ctxRef = latestEv
      ? `刚听频道说你这边「${latestEv.slice(0, 32)}」，`
      : `看你开着【${carName}】已经挺到第 ${run.day} 天（${run.km}km）了，`;
    replies.push({
      sender: '秋名山老王', tag: '@回复你',
      text: `@你 收到收到！${ctxRef}你说的「${msg.slice(0, 18)}」全频道都听见了！这冰天雪地能聊上两句真提神！`,
    });
    replies.push({
      sender: '自由幸存者·林清', tag: '@秋名山老王',
      text: `@秋名山老王 哈哈老王别插科打诨啦！@${disp?.shortName || '车主'} 兄弟前面 ${stats.outsideTemp}℃ 风雪大，注意油量和护甲，随时在频道里喊我们！`,
    });
    if (canGrantDaily) {
      run.chatUsedActions.push(dailyBonusKey);
      run.morale = Math.min(100, run.morale + 4);
      bonusToast = '在世界短波频道活跃互动！全队士气 +4！';
    }
  }

  for (let i = 0; i < replies.length; i++) {
    run.globalChat.unshift({
      id: `gc_pre_${uid}_${i}`,
      sender: replies[i].sender,
      tag: replies[i].tag,
      text: replies[i].text,
      timeTag,
      isPlayer: false,
      highlight: i === 0,
    });
  }
  if (run.globalChat.length > 60) run.globalChat.length = 60;
  return { ok: true, msg: bonusToast || '短波消息已广播，多位幸存者已实时回复！' };
}

// ==========================================
// 12 位深度 NPC 自由输入聊天引擎（持久对话历史 + 状态/剧情/副本/车况深度记忆 + 真实交互回报！）
// ==========================================
export function sendNpcFreeText(run, meta, npcId, rawText, disp, stats) {
  const msg = String(rawText || '').trim();
  if (!msg) return { ok: false, msg: '请输入想对 TA 说的话' };
  if (msg.length > 120) return { ok: false, msg: '单次对话最多 120 字' };

  const worldNpc = ALL_WORLD_NPCS.find((x) => x.id === npcId);
  const crewDef = CREW_CATALOG.find((x) => x.id === npcId);
  const crewMember = run.crew?.find((c) => c.id === npcId);
  const npc = worldNpc || (crewMember ? crewDef : null);
  if (!npc) return { ok: false, msg: '无法联系该 NPC' };

  if (!run.npcChatLogs) run.npcChatLogs = {};
  if (!Array.isArray(run.npcChatLogs[npcId])) run.npcChatLogs[npcId] = [];
  if (!Array.isArray(run.npcFreeBonusUsed)) run.npcFreeBonusUsed = [];

  const timeTag = run.phase === 'prep' ? `第${run.day}天` : `第${run.day}天·${run.km}km`;
  run.npcChatLogs[npcId].push({ sender: '你', text: msg, isPlayer: true, timeTag });

  const lower = msg.toLowerCase();
  const wf = run.worldFlags || {};
  const latestEv = run.recentWorldEvents?.[0]?.text || '';
  const nextDng = DUNGEONS_55.find((d) => (run.km || 0) >= d.zoneReq && !(meta.dungeonClears?.[d.id] > 0)) || DUNGEONS_55[0];
  let reply = '';
  let bonusMsg = '';

  // 深度意图 + 角色人设 + 真实实时状态耦合回复！
  if (/没油|柴油|缺油|油不够|加油/.test(msg)) {
    const emergencyKey = `npc_em_fuel_${npcId}`;
    if (run.fuel <= 18 && !run.npcFreeBonusUsed.includes(emergencyKey)) {
      run.npcFreeBonusUsed.push(emergencyKey);
      run.fuel += 8;
      bonusMsg = `${npc.name}紧急支援了 +8L 抗冻柴油！`;
      reply = `看你油表只剩 ${run.fuel - 8}L 了，真要命！别废话，我从备用桶里倒给你 8L 负 35 号防冻柴油，赶紧去油库或打【${nextDng.name}】补油！`;
    } else {
      reply = `你现在还有 ${run.fuel}L 柴油，开【${disp.shortName}】每段大概耗 ${stats.fuelBurn}L。省油秘诀：切【熄灯潜行】、装【车顶光伏板】或挂【微型核电舱】，路边飘过的油桶也记得随手点！`;
    }
  } else if (/副本|怎么打|攻略|boss|强敌|打不过|掉落/.test(lower)) {
    reply = `按你现在 ${run.km}km、战力 ${stats.combatPower} 的进度，我最推荐先攻打【${nextDng.name}】（推战 ${nextDng.recommendedPower}，掉落：${nextDng.dropSummary}）！记住打 Boss 时看到【蓄力重击】一定用破冰冲撞打断，撑不住也能随时「携宝安全撤离」！`;
  } else if (/密码|0714|9901|拍卖|线索|秘密|真相/.test(msg)) {
    const have = [];
    if (run.intel.has('bunker_0714')) have.push('0714防空洞密码');
    if (run.intel.has('auction_scam')) have.push('拍卖托儿暗号');
    if (run.intel.has('tower_9901')) have.push('9901实验塔密钥');
    reply = `你黑匣子里目前掌握了【${have.length ? have.join('、') : '暂未破译绝密密码'}】。告诉你个窍门：多推进 12 条联通故事链、在全球频道花 1 黄金找鸦爷套情报，拿齐密码后进对应副本可以直接走零伤 VIP 捷径！`;
  } else if (/车|改装|柴暖|超跑|电驴|单车|进化|t2|t3|车厢/.test(lower)) {
    reply = `你现在这台【${disp.name}】（${disp.tierLabel}，战力 ${stats.combatPower}，巡航 ${stats.cruiseSpeedKmh}km/h）很有潜力！${!run.installedUpgrades.includes('heater') && run.phase === 'highway' ? '当务之急是立刻焊上【驻车柴暖】，不然车内失温迟早出事！' : !run.evolved ? '进了第 8 天焊满 2 件末日武装就能选两条【T2 专属分支进化】！' : !run.t3Unlocked ? '抓紧去狩猎或打副本攒军工芯片与变异晶核，突破【T3 终极车魂】直接质变！' : 'T3 终极车魂已经觉醒，去把四节车厢羁绊凑齐碾碎极夜吧！'}`;
  } else if (/冷|温度|失温|暴雪|天气|冻/.test(msg)) {
    reply = `外面现在 ${stats.outsideTemp}℃，你车内 ${stats.insideTemp}℃。${stats.insideTemp < 0 ? '警告！已经零下失温了，赶紧装柴暖或挂熔炉/温室+医疗羁绊！' : '车内保暖很稳！但第 20 天 -62℃ 寒潮和第 68 天 -72℃ 极夜还会更狠，提前堆高保暖绝对不亏。'}`;
  } else if (/林薇薇|周豪|大伯|前任|恩怨|报仇/.test(msg)) {
    reply = wf.grudge_arc_done
      ? '那对白眼狼早就被你清算干净了！全冰原现在谁提起你的车牌不竖大拇指？'
      : '前七天那些欺负过你的势利眼全记在黑匣子【恩怨簿】里了！熬过第 8 天不仅有专属复仇故事链，还能在榜单页雷达锁定上门打脸抢金条！';
  } else if (/小禾|家人|过去|故事|最近|发生了什么/.test(msg)) {
    if (npcId === 'zhou') {
      reply = wf.xiaohe_saved
        ? '小禾在后座喝着热牛奶画你的战车呢！这辈子最庆幸的就是前七天在汽修厂遇见你，这条命归咱们车队！'
        : '一想到闺女小禾还在跨江冰桥那头的妇幼避难站，我这心里就跟刀割似的……车长，咱们早点杀过 270km 去救她！';
    } else if (latestEv) {
      reply = `我刚还在短波里听说你最近「${latestEv}」！说实话，在这零下几十度的废土里，像你这样一步步把大世界剧情串联起来的狠角色，我还是头回见！`;
    } else {
      reply = `这世界从北极冷核异变开始就已经疯了。你多留意【编年史】里的 12 条联通故事链，你的每一个决定都会在后面几百公里产生真实回响！`;
    }
  } else if (/谢谢|辛苦|加油|信任|厉害|牛|赞|爱/.test(msg)) {
    const bondKey = `npc_bond_d${run.day}_${npcId}`;
    if (!run.npcFreeBonusUsed.includes(bondKey)) {
      run.npcFreeBonusUsed.push(bondKey);
      if (crewMember) {
        crewMember.bond = Math.min(100, crewMember.bond + 5);
        bonusMsg = `与【${npc.name}】暖心深聊！好感 +5（当前 ${crewMember.bond}）！`;
      } else if (worldNpc?.factionId) {
        run.rep[worldNpc.factionId] = Math.min(100, (run.rep[worldNpc.factionId] || 0) + 4);
        bonusMsg = `与【${npc.name}】拉近关系！势力声望 +4！`;
      }
      run.morale = Math.min(100, run.morale + 4);
    }
    reply = `听你这么说，在这零下几十度的极寒里心里一下子就暖和了！放心往前踩油门，只要电台还有信号，我【${npc.name}】永远替你盯着后背！`;
  } else {
    // 角色深度人设专属自然回应（结合实时状态，完全不模板化）
    const personaLines = {
      npc_luchen: `关于你提的「${msg.slice(0, 16)}」，站在商盟大掌柜的角度看：目前第 ${run.day} 天最值钱的永远是防冻柴油和军工硬通货。你现在手头有 ${run.goldLoot} 块黄金，合理周转下一局必提豪车！`,
      npc_leizhen: `收到你说的「${msg.slice(0, 16)}」。战场不信眼泪只信火力——你目前战力 ${stats.combatPower}，去打通几座军工防空洞和兵工厂副本，我把最好的穿甲弹全留给你！`,
      npc_linqing: `谢谢你愿意找我聊「${msg.slice(0, 16)}」。外面 ${stats.outsideTemp}℃ 的暴雪让很多人都绝望了，但看到你的【${disp.shortName}】还一路南下，大家又有了活下去的盼头。`,
      npc_yaye: `嘿嘿，你问的「${msg.slice(0, 16)}」可触及暗网机密了！等你在酸雨和血雾站稳脚跟，拿着黄金和黑盒来找我，我带你见识见识什么叫冰原真正的地下财富！`,
      npc_drlin: `有意思……「${msg.slice(0, 16)}」恰好印证了我对极寒生物演化的猜想。顺便提醒你，目前已通关 ${meta.totalDungeonClears || 0} 次副本，变异晶核千万多攒点！`,
      npc_laowang: `哈哈「${msg.slice(0, 16)}」说得太对了！兄弟等你把这台【${disp.shortName}】改到 T3 终极车魂，咱们在极夜冰川直道上真刀真枪飙一场！`,
      npc_prof_bai: `「${msg.slice(0, 16)}」……这正是时间黑匣反复把你送回灾变前七天的意义。顺着零号方舟与气象塔两条主线查下去，所有拼图都会严丝合缝地扣在一起。`,
    };
    reply = personaLines[npcId] || `我记下你说的「${msg.slice(0, 18)}」了！开着【${disp.shortName}】一路走到 ${run.km}km 不容易，咱们车组齐心，一定能杀进 1,000km 赤道方舟！`;
  }

  run.npcChatLogs[npcId].push({ sender: npc.name, text: reply, isPlayer: false, timeTag });
  if (run.npcChatLogs[npcId].length > 24) run.npcChatLogs[npcId] = run.npcChatLogs[npcId].slice(-24);
  run.lastResultText = `${npc.name}：${reply}`;
  return { ok: true, reply, bonusMsg };
}
