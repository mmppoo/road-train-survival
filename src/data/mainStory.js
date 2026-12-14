// 《这车我改定了》主线「冷核」+ 每局一条随车支线 + 按抉择定结局
//
// 设定（半网游半单机）：
//   每个玩家都是一个「锚点」——上一次死在极寒公路上，被手里那只行车黑匣子送回灾变前七天。
//   路边的「荒野路碑」残骸、拦路的别人车队、全球短波频道里的人，都是别的锚点。
//   赤道一号方舟只有三千二百个座位，所以锚点之间既是同路人，也是抢座位的对手。
//   主线抉择会推到全球频道里让别的锚点议论；以后接真服务器时，这些模拟发言可以换成真玩家。
//
// 排期：每一幕绑定一个战区和该战区里的位置（不是排队等里程），过了这个战区还没触发就跳过，
//       保证每一幕都发生在它写的地方。所有构建函数只读存档状态、不掷随机数，刷新读档后能原样重建。
//
// 存档字段：
//   run.arcProgress.arc_main  0 没开始；1 序章完；2~10 第一到第九章完
//   run.arcProgress.arc_side  0 没开始；1~3 支线第几幕完
//   run.worldFlags.m_*        主线抉择标记（见 docs/剧本_冷核.md）

import { SCENE_ASSETS, HIGHWAY_ZONES, ENDINGS_CATALOG } from './catalog.js?v=136';
import { SAGA_CHAPTER_SEEDS } from './stories100.js?v=136';

// ---------- 小工具 ----------
const TWO = new Set(['bicycle', 'ebike']);
const BIG = new Set(['rv', 'ambulance', 'bus', 'armored_van', 'crawler', 'mining_rig']);
export function carKind(run) {
  if (TWO.has(run.carId)) return 'two';
  if (run.carId === 'tricycle') return 'trike';
  if (BIG.has(run.carId)) return 'big';
  return 'small';
}
const byCar = (run, v) => v[carKind(run)] ?? v.other ?? '';
const hasCrew = (run, id) => !!run.crew?.some((c) => c.id === id);
const flags = (run) => run.worldFlags || (run.worldFlags = {});
const stage = (run) => run.arcProgress?.arc_main || 0;
const sideStage = (run) => run.arcProgress?.arc_side || 0;
const lifeNo = (meta) => (meta?.runs || 0) + 1;
const join = (...parts) => parts.filter(Boolean).join('\n');

function addRep(s, fac, d) {
  if (!s.rep) s.rep = { caravan: 0, military: 0, survivor: 0, syndicate: 0 };
  s.rep[fac] = Math.max(-100, Math.min(100, (s.rep[fac] || 0) + d));
}
function bond(s, id, d) {
  const m = s.crew?.find((c) => c.id === id);
  if (m) m.bond = Math.max(0, Math.min(100, (m.bond || 25) + d));
}
function setStage(s, n) {
  if (!s.arcProgress) s.arcProgress = {};
  s.arcProgress.arc_main = Math.max(s.arcProgress.arc_main || 0, n);
}
function setSide(s, n) {
  if (!s.arcProgress) s.arcProgress = {};
  s.arcProgress.arc_side = Math.max(s.arcProgress.arc_side || 0, n);
}
function news(s, text) {
  if (!Array.isArray(s.recentWorldEvents)) s.recentWorldEvents = [];
  s.recentWorldEvents.unshift({ id: `we_story_${s.km}_${s.recentWorldEvents.length}`, day: s.day || 1, km: s.km || 0, kind: 'story_arc', text });
  if (s.recentWorldEvents.length > 16) s.recentWorldEvents.length = 16;
}

// 别的锚点在全球短波频道里的议论（以后联网时换成真玩家发言）
function channel(s, lines) {
  if (!Array.isArray(s.globalChat)) s.globalChat = [];
  const timeTag = s.phase === 'prep' ? `第${s.day}天·余${s.hoursLeft}h` : `第${s.day}天·${s.km}km`;
  const base = `gc_story_${s.arcProgress?.arc_main || 0}_${s.arcProgress?.arc_side || 0}_${s.km}`;
  for (let i = lines.length - 1; i >= 0; i--) {
    const [sender, tag, text] = lines[i];
    s.globalChat.unshift({ id: `${base}_${i}`, sender, tag, text, timeTag, isPlayer: false, highlight: i === 0 });
  }
  if (s.globalChat.length > 60) s.globalChat.length = 60;
}

// 战区里的位置 → 里程；过了这个战区的终点就算错过
function zoneSpot(zoneIndex, frac) {
  const z = HIGHWAY_ZONES[zoneIndex - 1];
  return { minKm: Math.round(z.kmStart + (z.bossKm - z.kmStart) * frac), endKm: z.kmEnd };
}

// ==========================================
// 序章：凌晨四点的出租屋（前七天第一刻）
// ==========================================
function buildPrologue(run, meta) {
  const n = lifeNo(meta);
  // 上了公路才补演的（老存档，或前七天被别的事件占了位置）：写成一场回忆
  const flashback = run.phase === 'highway';
  const last = meta?.lastDeath;
  const firstLife = n === 1;
  const memory = firstLife
    ? join(
      '你记得的最后一幕不是这间出租屋。',
      '是跨江冰桥，零下五十八度，第十五天。车压上冰下的钢筋，后轴断了。城西汽修厂的老周趴在雪坑里替你修车，修好的时候，他已经不会动了。',
      '你开着那辆车又跑了六天，最后在血雾边上熄了火。手里攥着的，是从冰桥上一辆翻倒的押运车里捡来的黑匣子。它在你断气前亮了一下。',
    )
    : join(
      `这是你第 ${n} 次在这里睁开眼。`,
      last
        ? `上一次，你死在${last.zone}，第 ${last.day} 天，${last.km} 公里。最后看见的是${last.car}的仪表盘一格一格暗下去。`
        : '上一次是怎么死的，记忆像被冻住了，只剩一片白。',
      '再往前的那些次，你已经数不清了。只有冰桥上那个雪坑，每一次都记得。',
    );
  return {
    id: 'main_prologue',
    isStoryArc: true,
    arcId: 'arc_main',
    title: flashback ? '序章　黑匣子（回忆）' : firstLife ? '序章　黑匣子亮了' : `序章　第 ${n} 次`,
    speaker: flashback ? `公路上 · 第 ${run.day} 天夜里` : '灾变前七天 · 凌晨四点 · 出租屋',
    banner: SCENE_ASSETS.crateBlackbox,
    text: join(
      flashback
        ? '车里的暖风呼呼地吹。你靠在座椅上打了个盹，又梦见了七天前那个凌晨——你是被冻醒的，可窗外是十一月的晴夜，暖气片还烫手。'
        : '你是被冻醒的——可窗外是十一月的晴夜，暖气片还烫手。手机上写着：距气象台首次寒潮预警，还有七天。',
      memory,
      flashback ? '你睁开眼。黑匣子就揣在你外套内袋里，红灯一闪，一闪。' : '黑匣子就躺在床头柜上，红灯一闪，一闪。',
      firstLife
        ? '后来你才知道，像你这样带着黑匣子醒过来的人不止一个。短波里管你们叫「锚点」。赤道方舟只有三千二百个座位。'
        : '短波频道已经有人在喊了：锚点们，又回来了。三千二百个座位，这一次各凭本事。',
      flashback ? '这一路，你到底是为了什么？' : '七天。这一次，你打算怎么过？',
    ),
    choices: [
      {
        label: '这一次，一个人都不丢下',
        tag: '立誓 · 救人',
        effect: (s) => {
          flags(s).m_vow = 'people';
          setStage(s, flags(s).m_resume || 1);
          s.humanity = (s.humanity || 0) + 1;
          s.morale = Math.min(100, (s.morale || 50) + 6);
          channel(s, [['锚点·渝州老赵（五周目）', '新人报到', '又一个说要救人的。行，我也说过。到冰桥再看你还说不说。']]);
          return '你把黑匣子塞进外套内袋，贴着胸口。上一次你在北郊货运站看着一家三口被推下专列，什么都没做。这件事你记了一路。';
        },
      },
      {
        label: '这一次，只管自己活下去',
        tag: '立誓 · 自保',
        effect: (s) => {
          flags(s).m_vow = 'self';
          setStage(s, flags(s).m_resume || 1);
          s.fuel = (s.fuel || 0) + 6;
          channel(s, [['锚点·深圳陈工（三周目）', '新人报到', '聪明。座位就那么多，心软的都死在桥上了。']]);
          return '你穿好衣服出门，天还没亮，先去了加油站。上一次你把最后半箱油让给了别人，然后在第二十一天熄了火。';
        },
      },
      {
        label: '这一次，要弄明白这场寒潮是怎么来的',
        tag: '立誓 · 追查',
        effect: (s) => {
          flags(s).m_vow = 'truth';
          setStage(s, flags(s).m_resume || 1);
          s.techChips = (s.techChips || 0) + 1;
          channel(s, [['白教授', '加密频段', '查寒潮的锚点？那你迟早会去北郊的气象站。替我看看它还在不在发信号。']]);
          return '你用螺丝刀撬开黑匣子的后盖。电路板上印着一行很小的字：冷核工程·锚点记录仪·07。你不知道冷核是什么，但你记住了。';
        },
      },
    ],
  };
}

// ==========================================
// 第一章　最后一班车（第一战区前段）
// ==========================================
function buildCh1(run) {
  const two = carKind(run) === 'two';
  const seat = byCar(run, {
    two: '你的车只有一个后座，连一个孩子都坐不稳。',
    trike: '三轮的货斗里挤一挤，还能塞下三个人。',
    small: '你的后排还空着。',
    big: '你的车厢里，空位比这一家人多得多。',
  });
  const takeLabel = two ? '把羽绒服和半箱口粮留给他们，指给他们去南边救助站的路' : '摇下车窗：「上车。」';
  return {
    id: 'main_ch1',
    isStoryArc: true,
    arcId: 'arc_main',
    title: '第一章　最后一班车',
    speaker: '第一战区 · 北郊货运站',
    banner: SCENE_ASSETS.zoneCity,
    text: join(
      '出城第二天，北郊货运站。站台上的探照灯是整座死城唯一的亮光。',
      '一列挂着「零号」铭牌的专列正在预热，车窗结着厚霜，看得见里面的人只穿着单衣。站台下挤着上千人。持枪的人守在车门口，一个一个对名单，名单上没有的，往后推。',
      '一个男人抱着孩子想从车厢连接处爬上去，被一枪托砸了下来，摔在你车前的雪里。他妻子跟着跳下来。三个人就那么坐在雪地里，看着专列鸣笛，开走。',
      '上一次你也在这个站台。那天你什么都没做。',
      seat,
    ),
    choices: [
      {
        label: takeLabel,
        tag: two ? '尽力 · 你的口粮少了' : '收留 · 车上多三张嘴',
        effect: (s) => {
          setStage(s, 2);
          s.food = Math.max(0, (s.food || 0) - 2);
          s.humanity = (s.humanity || 0) + (two ? 1 : 2);
          s.armor = (s.armor || 0) + 20;
          s.scrap = (s.scrap || 0) + 8;
          s.morale = Math.min(100, (s.morale || 50) + 8);
          addRep(s, 'survivor', two ? 6 : 10);
          flags(s).m_family = two ? 'gave' : 'aboard';
          channel(s, [
            ['自由幸存者·林清', '前线目击', '北郊货运站有辆车停下来，把被推下专列的一家人接走了。这年头，还有人停车。'],
            ['锚点·深圳陈工（三周目）', '冷眼', '@林清 三张嘴，三份口粮。到第三战区他就知道了。'],
          ]);
          return two
            ? '男人叫周立，妻子叫阿琴，孩子叫豆豆，五岁。你把羽绒服裹在豆豆身上，画了一张去南边救助站的路线图。周立攥着那张纸，问你叫什么名字。你没说。临走前他帮你把车把和挡泥板重新紧了一遍。'
            : '男人叫周立，是个电工；妻子叫阿琴；孩子叫豆豆，五岁。豆豆上车第一件事，是把冻僵的手贴在出风口上，然后看着你，没有哭。周立没闲着，当晚就帮你把车上松了的线路和挡板重新固定了一遍。';
        },
      },
      {
        label: '用长焦拍下押车士兵的番号，和那份名单的封皮',
        tag: '取证 · 议会的第一笔账',
        effect: (s) => {
          setStage(s, 2);
          flags(s).m_list_photo = true;
          s.techChips = (s.techChips || 0) + 1;
          s.scrap = (s.scrap || 0) + 14;
          s.armor = (s.armor || 0) + 12;
          addRep(s, 'military', 4);
          channel(s, [['短波情报员', '突发', '有人在北郊货运站拍到了零号专列的名单封皮。签发人一栏，写的是方舟议会撤离委员会——温叙。']]);
          return '名单封皮上印着：方舟议会·第一批撤离序列。签发人：温叙。这个名字你上一次在广播里听过很多次，声音很温和。你把照片存进了黑匣子，又趁乱从站台边拆了几块防护钢板。';
        },
      },
      {
        label: '沿着专列的铁轨走，捡它一路扔下的东西',
        tag: '物资 · 不回头',
        effect: (s) => {
          setStage(s, 2);
          flags(s).m_family = 'left';
          s.fuel = (s.fuel || 0) + 18;
          s.scrap = (s.scrap || 0) + 20;
          s.armor = (s.armor || 0) + 10;
          return '专列为了提速，沿途抛掉了成箱的备用柴油和配件。你一路捡，一路没有回头看那一家人。';
        },
      },
    ],
  };
}

// ==========================================
// 第二章　气象站的脉冲（第一战区后段）
// ==========================================
function buildCh2(run) {
  const f = flags(run);
  return {
    id: 'main_ch2',
    isStoryArc: true,
    arcId: 'arc_main',
    title: '第二章　还在发信号的气象站',
    speaker: '第一战区 · 郊区气象雷达站',
    banner: SCENE_ASSETS.signalTower,
    text: join(
      '全城断电第三天，郊外那座半塌的气象雷达站居然还在发信号。机房外堆着成箱没拆封的军用配件。',
      '主控台底下接着一组军用蓄电池，屏幕上一行字反复滚动：北极冷核工程·人工诱导降温·第二阶段·运行中。',
      '你一走进机房，内袋里的黑匣子就开始发烫。它的红灯和雷达的脉冲同频闪烁，一下，一下。',
      f.m_vow === 'truth' ? '你立誓要弄明白的东西，就在眼前。' : '',
      hasCrew(run, 'shenqiu') ? '沈秋盯着那行字看了很久：「第二阶段。那就是说，第一阶段早就做完了。」' : '',
      '这场寒潮不是天灾。',
    ),
    choices: [
      {
        label: '把冷核频段和运行日志全部拷进黑匣子',
        tag: '追查 · 带着证据上路',
        effect: (s) => {
          setStage(s, 3);
          flags(s).m_core_data = true;
          flags(s).meteor_trace = true;
          s.techChips = (s.techChips || 0) + 2;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 14;
          s.armor = (s.armor || 0) + 20;
          s.scrap = (s.scrap || 0) + 10;
          addRep(s, 'military', 8);
          news(s, '有锚点从北郊气象站拷走了「冷核工程」的运行日志。');
          channel(s, [
            ['白教授', '加密频段', '冷核……第二阶段。我在研究所听过这个代号。拿到日志的那位，别在公开频道说话。'],
            ['锚点·渝州老赵（五周目）', '旧事', '我第三次的时候也拷过。到冰桥那辆押运车边上，它会救你一命。'],
          ]);
          return '拷贝进度走到一半，屏幕弹出一个坐标：第二战区，跨江冰桥七号桥墩，一辆失联的押运车。拷完的那一刻，黑匣子的红灯停在了常亮。';
        },
      },
      {
        label: '用短波把这份数据卖给黑市的鸦爷',
        tag: '变现 · 鸦爷欠你一个人情',
        effect: (s) => {
          setStage(s, 3);
          flags(s).m_sold_data = true;
          s.goldLoot = (s.goldLoot || 0) + 2;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 14;
          s.armor = (s.armor || 0) + 20;
          s.scrap = (s.scrap || 0) + 10;
          addRep(s, 'syndicate', 12);
          channel(s, [['黑市鸦爷', '暗网', '好东西我收了。冰桥上有辆押运车，到时候我的人在那儿等这位朋友，一起发财。']]);
          return '鸦爷的声音沙哑又客气：「小兄弟，东西我收了，金子放你车底了。冰桥上有辆押运车，到时候我的人会在那儿等你。」你没问他怎么知道你的车在哪。';
        },
      },
      {
        label: '拆下发射天线砸进雪里',
        tag: '断尾 · 别让人顺着信号找到你',
        effect: (s) => {
          setStage(s, 3);
          flags(s).m_hid_trace = true;
          s.scrap = (s.scrap || 0) + 10;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 14;
          s.armor = (s.armor || 0) + 20;
          s.scrap = (s.scrap || 0) + 10;
          s.morale = Math.min(100, (s.morale || 50) + 6);
          return '天线砸进雪里，黑匣子的红灯跟着暗了下去。上一次你被人一路追到血雾边上，也许追你的，就是这个信号。';
        },
      },
    ],
  };
}

// ==========================================
// 第三章　押运车（第二战区前段）
// ==========================================
const LOGBOOK = '驾驶员的日志本上，同一行字写了很多遍：「锚点七号，第三十一次回溯。关停失败。」最后一页抄着两个数字：99。';
function buildCh3(run) {
  const f = flags(run);
  const choices = [];
  if (f.m_core_data) {
    choices.push({
      label: '发送冷核频段识别码，让机甲休眠',
      tag: '证据生效 · 不用开火',
      effect: (s) => {
        setStage(s, 4);
        flags(s).m_van = 'code';
        flags(s).m_key_half = true;
        flags(s).coldcore_freq = true;
        s.intel?.add?.('tower_9901');
        s.techChips = (s.techChips || 0) + 3;
        s.fuel = (s.fuel || 0) + 20;
        s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 30;
        addRep(s, 'military', 10);
        return join('两台机甲的红灯转绿，炮口慢慢垂下去。你拆走了它们的火控模块装在自己车上。', LOGBOOK, '你把他怀里那只黑匣子也带走了。两只匣子挨在一起，红灯同时熄灭，又同时亮起。');
      },
    });
  }
  if (f.m_sold_data) {
    choices.push({
      label: '和鸦爷的人一起干：他们引开机甲，你撬门',
      tag: '合作 · 战利品对半',
      effect: (s) => {
        setStage(s, 4);
        flags(s).m_van = 'crow';
        flags(s).m_key_half = true;
        s.armor = Math.max(1, (s.armor || 0) - 15);
        s.goldLoot = (s.goldLoot || 0) + 3;
        s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 26;
        addRep(s, 'syndicate', 10);
        return join('鸦爷的人用两辆改装车把机甲引上了冰面，一辆陷了进去。你趁机撬开车门。分赃的时候，领头的光头只要了金子。', LOGBOOK, '他怀里那只黑匣子，光头没要。你带走了它。');
      },
    });
  }
  choices.push({
    label: '正面打掉两台防卫机甲（敌战力 132）',
    tag: '机械系硬仗',
    combatNeed: 132,
    faction: 'mech',
    effect: (s, helpers) => {
      const win = helpers.resolveCombat(s, 132, '冷核押运防卫机甲', { faction: 'mech' });
      setStage(s, 4);
      flags(s).m_van = 'fight';
      flags(s).m_key_half = true;
      if (win.won) {
        s.techChips = (s.techChips || 0) + 3;
        s.scrap = (s.scrap || 0) + 26;
        s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 30;
        return join(win.log, '机甲倒在桥面上。你撬开了押运车的门。', LOGBOOK);
      }
      s.armor = Math.max(0, s.armor - win.dmg);
      return join(win.log, '你没打赢，只在撤退前扑进驾驶室，抢出了那本日志和那只黑匣子。', LOGBOOK);
    },
  });
  return {
    id: 'main_ch3',
    isStoryArc: true,
    arcId: 'arc_main',
    faction: 'mech',
    enemyPower: 132,
    title: '第三章　押运车里的人',
    speaker: '第二战区 · 跨江冰桥 · 七号桥墩',
    banner: SCENE_ASSETS.monMech,
    text: join(
      '冰桥中段，一辆纯白的押运车侧翻在桥墩边，半个车身陷在雪里。两台军用防卫机甲还守在车门两侧，炮口随着你的车灯缓缓转动。',
      f.m_sold_data ? '桥墩背风处停着三辆没有牌照的改装车。鸦爷的人比你先到，蹲在雪里抽烟等你。' : '',
      f.m_hid_trace ? '这里离气象站发出的那个坐标很近。你砸了天线，可它显然不止发给了你一个人。' : '',
      '押运车的驾驶座上坐着一个冻僵的人，怀里抱着一只黑匣子——和你身上那只一模一样。',
    ),
    choices,
  };
}

// ==========================================
// 第四章　第十五天（第二战区后段，上一次断轴的地方）
// ==========================================
function buildCh4(run) {
  const zhou = hasCrew(run, 'zhou');
  const two = carKind(run) === 'two';
  const crash = two ? '链条冻断，你整个人摔进雪沟' : '压上冰下的钢筋，后轴咔的一声断了';
  const text = zhou
    ? join(
      `桥南这一段路，你闭着眼都认得。上一次的第十五天，你就是在这里${crash}。`,
      `今天是第 ${run.day} 天。车底传来一声熟悉的闷响。`,
      '老周已经在穿大衣了。「听着像轴承。十分钟的活儿。」他的手搭上车门。',
      '上一次他也是这么说的。',
    )
    : join(
      `桥南这一段路，你闭着眼都认得。上一次的第十五天，你就是在这里${crash}。`,
      '这一次你的车好好的。可上一次那个雪坑里蹲着一个人，守着一辆抛锚的面包车，手指已经发黑。',
      '你认得那件油污的工装——城西汽修厂。这一次你没去找老周，他还是一个人走上了这条路，停在了同一个地方。',
    );
  const choices = zhou
    ? [
      {
        label: '拦住他，你自己下去修',
        tag: '换你挨冻 · 药品 -1',
        effect: (s) => {
          setStage(s, 5);
          flags(s).m_bridge = 'self';
          s.med = Math.max(0, (s.med || 0) - 1);
          bond(s, 'zhou', 15);
          channel(s, [['锚点·渝州老赵（五周目）', '旧事', '冰桥南段那个雪坑，每一周目都有人死在里面。今天好像没有。']]);
          return '你在零下五十八度的雪坑里趴了二十分钟。手套冻在扳手上，撕下来的时候带掉一层皮。老周一直举着手电，一句话都没说。回到车上，他把自己的保温杯塞进你手里。';
        },
      },
      {
        label: '让老周修，你在旁边挡风递工具（耗 20 废铁备件）',
        tag: '两个人一起 · 需要备件',
        check: (s) => (s.scrap || 0) >= 20,
        failText: '废铁不足 20，没有备件',
        effect: (s) => {
          setStage(s, 5);
          flags(s).m_bridge = 'together';
          s.scrap -= 20;
          s.armor = (s.armor || 0) + 20;
          bond(s, 'zhou', 10);
          return '有备件就快多了。十二分钟，老周拍了拍车底：「好了。」他站起来的时候，盯着那个雪坑看了一会儿，说：「怪了，这地方我像是来过。」';
        },
      },
      {
        label: '不停车，带着伤轴慢慢挪过桥',
        tag: '谁都不下车 · 车甲受损',
        effect: (s) => {
          setStage(s, 5);
          flags(s).m_bridge = 'limp';
          s.armor = Math.max(1, (s.armor || 0) - 25);
          s.fuel = Math.max(0, (s.fuel || 0) - 10);
          return '车子歪着身子在冰面上挪了四个小时，轴承的尖叫声一路没停。没有人下车。过了桥，老周才长出一口气。';
        },
      },
    ]
    : [
      {
        label: two ? '停车，帮他把面包车修好，两辆车一起走' : '停车，把他拉上来',
        tag: '改写他的结局 · 老周入队',
        effect: (s, helpers) => {
          setStage(s, 5);
          flags(s).m_bridge = 'saved';
          s.med = Math.max(0, (s.med || 0) - 1);
          s.humanity = (s.humanity || 0) + 1;
          helpers.recruitCrew(s, 'zhou');
          return '他冻得说不出话。暖风吹了半个钟头，他才认出你：「你……你是那天在厂门口的那个小伙子？」你没解释。这一次，他活下来了。';
        },
      },
      {
        label: '把药和柴油留在他脚边，继续赶路',
        tag: '尽一份力',
        effect: (s) => {
          setStage(s, 5);
          flags(s).m_bridge = 'left_supplies';
          s.med = Math.max(0, (s.med || 0) - 1);
          s.fuel = Math.max(0, (s.fuel || 0) - 8);
          s.humanity = (s.humanity || 0) + 1;
          return '后视镜里，他一直朝你挥手，直到被风雪吞没。你不知道这一次他能不能活下来。';
        },
      },
      {
        label: '不停',
        tag: '不回头',
        effect: (s) => {
          setStage(s, 5);
          flags(s).m_bridge = 'passed';
          s.morale = Math.max(0, (s.morale || 50) - 8);
          return '你踩下油门。后视镜里那个人影一点一点变小。上一次他替你冻死在这里；这一次，他是替谁？';
        },
      },
    ];
  return {
    id: 'main_ch4',
    isStoryArc: true,
    arcId: 'arc_main',
    title: '第四章　第十五天',
    speaker: '第二战区 · 冰桥南段 · 上一次的那个雪坑',
    banner: SCENE_ASSETS.snowStuck,
    text,
    choices,
  };
}

// ==========================================
// 第五章　名单（第三战区前段）
// ==========================================
function buildCh5(run) {
  const f = flags(run);
  const what = f.m_core_data ? '冷核的运行日志，还有锚点七号的黑匣子' : '你在冰桥上带走的那只黑匣子';
  return {
    id: 'main_ch5',
    isStoryArc: true,
    arcId: 'arc_main',
    title: '第五章　三千二百个名字',
    speaker: '第三战区 · 酸雨中继站',
    banner: SCENE_ASSETS.zoneAcid,
    text: join(
      '酸雪把中继站的铁皮屋顶蚀出一个个窟窿。站里的短波机还能用，你调到方舟的公共频段，听见一个温和的男声。',
      '「我是方舟议会撤离委员会的温叙。方舟一号容量三千二百人，名单在灾变前已经确定。请沿途幸存者不要聚集到赤道门前，你们不会被接纳。」',
      f.m_list_photo ? '温叙。北郊货运站那份名单的封皮上，签发人一栏就是这两个字。照片还在你的黑匣子里。' : '',
      '停了两秒，频道里多出一条只发给你的加密信息：',
      `「我知道你手里有什么——${what}。交给我，名单上加一个名字。你的。」`,
      f.m_family === 'aboard' ? '豆豆在后座睡着了。周立看着你，没敢问。' : '',
      hasCrew(run, 'afei') ? '阿飞小声说：「哥，三千二百个座位，频道里少说有一万个锚点在抢。」' : '',
    ),
    choices: [
      {
        label: '答应他：一张船票',
        tag: '交易 · 名单上有你',
        effect: (s) => {
          setStage(s, 6);
          flags(s).m_deal = true;
          s.goldLoot = (s.goldLoot || 0) + 3;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 20;
          s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 20;
          s.fuel = (s.fuel || 0) + 20;
          addRep(s, 'caravan', 8);
          channel(s, [['锚点·深圳陈工（三周目）', '眼红', '听说有人跟议会谈成了船票。别问我怎么知道的，三周目了，这种事闻得出来。']]);
          return join('温叙回得很快：「明智。到了门口，报你的名字。」议会的补给车当晚就在中继站外留下了两桶油和一小盒金子。', flags(s).m_family === 'aboard' ? '你关掉电台。后视镜里，周立低下了头。' : '你关掉电台。车里很安静。');
        },
      },
      {
        label: '把整份名单念到所有频段上',
        tag: '掀桌 · 议会从此盯上你',
        effect: (s) => {
          setStage(s, 6);
          flags(s).m_list_leaked = true;
          s.humanity = (s.humanity || 0) + 1;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 20;
          s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 20;
          s.morale = Math.min(100, (s.morale || 50) + 10);
          addRep(s, 'survivor', 20);
          news(s, '有人把方舟议会的三千二百人撤离名单念遍了所有短波频段。');
          channel(s, [
            ['自由幸存者·林清', '前线回应', '名单我听完了，没有我，没有我认识的任何一个人。我们往南走，一起走。'],
            ['锚点·渝州老赵（五周目）', '五周目头一回', '五周目了，头一回有人把名单念出来。门口见。'],
            ['北方商盟·陆沉', '商路观察', '商盟的车队改道了，往赤道门去。议会要是想关门，得先问问这么多人。'],
          ]);
          return '你把三千二百个名字一个一个念了出去，用了一个半小时。念完的时候，频道里全是人声——有人在哭，有人在骂，有人在报自己的位置，说要一起往南走。温叙再也没有说话。';
        },
      },
      {
        label: '假装答应，问清交接的地点',
        tag: '将计就计 · 记下他的路线',
        effect: (s) => {
          setStage(s, 6);
          flags(s).m_fake_deal = true;
          s.techChips = (s.techChips || 0) + 1;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 20;
          s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 20;
          return '温叙给了你一个坐标：赤道门北，第三号检查站。「我会亲自来。」你把坐标刻在黑匣子背面。';
        },
      },
    ],
  };
}

// ==========================================
// 第六章　9901（第三战区后段）
// ==========================================
function buildCh6(run) {
  const f = flags(run);
  const shen = hasCrew(run, 'shenqiu');
  if (shen) {
    return {
      id: 'main_ch6',
      isStoryArc: true,
      arcId: 'arc_main',
      title: '第六章　9901',
      speaker: '第三战区 · 废弃化工厂宿舍 · 深夜',
      banner: SCENE_ASSETS.workbench,
      text: join(
        '化工厂宿舍是这几天最暖和的地方。大家都睡了，沈秋还坐在你对面，手里转着一支没点的烟。',
        '「有件事该告诉你。」她说，「冷核工程我干了三年。押运车上那两台机甲，防卫程序是我写的。」',
        '「第二阶段启动那天，我们组接到通知：方舟名额已满，技术人员不在名单上。」',
        `她把一张纸推过来，上面是四位数字。「塔的关停密钥。${f.m_key_half ? '前两位你在押运车的日志里见过了，' : ''}后两位一直在我脑子里。这东西我本来打算带进棺材。」`,
      ),
      choices: [
        {
          label: '「谢谢你肯说。」收下密钥',
          tag: '信任 · 拿到关停密钥',
          effect: (s) => {
            setStage(s, 7);
            flags(s).m_key = 'shenqiu_trust';
            s.intel?.add?.('tower_9901');
            s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 38;
            bond(s, 'shenqiu', 20);
            return '沈秋点着了那支烟，没抽，看它一点点烧完。「到了塔里，」她说，「别让我后悔。」第二天一早，她把车上的电磁总线重新接了一遍。';
          },
        },
        {
          label: '「你早就知道，为什么现在才说？」',
          tag: '追问 · 拿到密钥和她的笔记',
          effect: (s) => {
            setStage(s, 7);
            flags(s).m_key = 'shenqiu_doubt';
            s.intel?.add?.('tower_9901');
            s.techChips = (s.techChips || 0) + 3;
            s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 32;
            bond(s, 'shenqiu', -10);
            return '沈秋沉默了很久：「因为我怕你也把它卖了。」她还是把密钥和整本设计笔记都给了你。那天后半夜，她一个人守的夜。';
          },
        },
      ],
    };
  }
  return {
    id: 'main_ch6',
    isStoryArc: true,
    arcId: 'arc_main',
    title: '第六章　9901',
    speaker: '第三战区 · 废弃化工厂宿舍 · 二楼',
    banner: SCENE_ASSETS.workbench,
    text: join(
      '化工厂宿舍的二楼，一个穿白大褂的女人靠墙坐着，已经冻硬了。胸牌上写着：沈秋，冷核工程·押运防卫组。',
      '她对面的墙上，用记号笔写着一行字：',
      '「给拿着黑匣子的人：塔的关停密钥是 9901。别让他们再来一次。」',
      f.m_key_half ? '前两位，和押运车日志里抄的对上了。' : '',
      '这一次，你没有在路上遇见她。',
    ),
    choices: [
      {
        label: '抄下密钥，带走她的设计笔记',
        tag: '拿到关停密钥',
        effect: (s) => {
          setStage(s, 7);
          flags(s).m_key = 'wall';
          flags(s).m_shenqiu_dead = true;
          if (Array.isArray(s.usedOnceEvents) && !s.usedOnceEvents.includes('hw_recruit_shenqiu')) s.usedOnceEvents.push('hw_recruit_shenqiu');
          s.intel?.add?.('tower_9901');
          s.techChips = (s.techChips || 0) + 2;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 34;
          return '笔记最后一页画着诱导塔的剖面图，维修通道的位置用红笔圈了出来，旁边写着：「从这里进去，不用开枪。」';
        },
      },
      {
        label: '先把她埋了，再抄密钥',
        tag: '花半天 · 柴油 -6L',
        effect: (s) => {
          setStage(s, 7);
          flags(s).m_key = 'buried';
          flags(s).m_shenqiu_dead = true;
          if (Array.isArray(s.usedOnceEvents) && !s.usedOnceEvents.includes('hw_recruit_shenqiu')) s.usedOnceEvents.push('hw_recruit_shenqiu');
          s.intel?.add?.('tower_9901');
          s.fuel = Math.max(0, (s.fuel || 0) - 6);
          s.morale = Math.min(100, (s.morale || 50) + 10);
          s.humanity = (s.humanity || 0) + 1;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 30;
          return '冻土挖不动，你们用了半天，在锅炉房背风的地方垒了一个雪坟，插上她的胸牌。走的时候，车上没人说话。';
        },
      },
    ],
  };
}

// ==========================================
// 第七章　塔（第四战区前段）
// ==========================================
function buildCh7(run, meta) {
  const f = flags(run);
  const key = !!f.m_key || !!run.intel?.has?.('tower_9901');
  const n = lifeNo(meta);
  const wall = n > 1
    ? `最下面几行，是你自己的笔迹。一共 ${n - 1} 行，最后一行的日期，是你上一次死去的那一天。`
    : '笔迹很陌生，落款是：锚点七号。再往下，还有很多别人的字，新的盖着旧的。';
  const choices = [];
  const seen = (id) => (meta?.unlockedEndings || []).includes(id);
  if (key && seen('end_story_open') && seen('end_story_spring')) {
    choices.push({
      label: '先拷日志，再关停——你已经试过两次，知道删除程序从哪一行开始',
      tag: '前几世的经验 · 两样都要',
      effect: (s) => {
        setStage(s, 8);
        flags(s).m_shutdown = true;
        flags(s).m_evidence = true;
        flags(s).m_loopknow = true;
        flags(s).meteor_truth_taken = true;
        s.hasWeatherTruth = true;
        s.shopBuffs.warmth = (s.shopBuffs.warmth || 0) + 14;
        s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 40;
        s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 65;
        s.blackboxKeys = (s.blackboxKeys || 0) + 1;
        channel(s, [['锚点·渝州老赵（五周目）', '五周目', '有人在塔里既拷了日志又关了机。我试了五辈子没做到。你是谁？']]);
        return '你在删除程序启动前的四秒里拔掉了日志盘，再输入 9901。天线停了，日志还在你手里。墙上那句「关停失败。回溯。」底下，你用记号笔加了一行：关停成功。';
      },
    });
  }
  if (key) {
    choices.push({
      label: '输入 9901，关停冷核',
      tag: '关停 · 寒潮从此不再加深，但日志会被清空',
      effect: (s) => {
        setStage(s, 8);
        flags(s).m_shutdown = true;
        s.shopBuffs.warmth = (s.shopBuffs.warmth || 0) + 14;
        s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 40;
        s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 60;
        s.blackboxKeys = (s.blackboxKeys || 0) + 1;
        addRep(s, 'survivor', 20);
        addRep(s, 'military', 10);
        news(s, '血雾禁区的冷核诱导塔停机了。');
        channel(s, [
          ['白教授', '加密频段', '塔停了。我测到的高空温度三十年来第一次在往上走。不管是谁干的——谢谢。'],
          ['锚点·渝州老赵（五周目）', '五周目', '五周目，我第一次看见血雾往下沉。'],
          ['锚点·深圳陈工（三周目）', '冷静点', '停了又怎样，门还是只有三千二百个座位。'],
        ]);
        return '你输入 9901。塔顶的天线一圈一圈慢下来，最后停住。主控屏上的日志开始滚动删除——这是关停程序的一部分，没有办法拦。窗外的血雾往下沉了一截，露出灰白的天。你身上的两只黑匣子同时暗了下去，很久都没有再亮。';
      },
    });
    choices.push({
      label: '拷走全部日志和那面墙的照片，不关停',
      tag: '取证 · 把真相带到门口',
      effect: (s) => {
        setStage(s, 8);
        flags(s).m_evidence = true;
        flags(s).meteor_truth_taken = true;
        s.hasWeatherTruth = true;
        s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 65;
        s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 30;
        s.blackboxKeys = (s.blackboxKeys || 0) + 1;
        addRep(s, 'military', 15);
        addRep(s, 'survivor', 10);
        return '你从维修通道进去，没惊动门口那群东西。日志一共四万多页：第一、第二阶段的全部指令，签批人一栏，每一页都是同一个名字。你拍下了那面写满「关停失败，回溯」的墙。塔还在转。';
      },
    });
  } else {
    choices.push({
      label: '炸开主控门，抢出日志（敌战力 255）',
      tag: '血雾死战',
      combatNeed: 255,
      faction: 'eldritch',
      effect: (s, helpers) => {
        const win = helpers.resolveCombat(s, 255, '诱导塔寒渊守卫群', { faction: 'eldritch', isBoss: true });
        setStage(s, 8);
        if (win.won) {
          flags(s).m_evidence = true;
          flags(s).meteor_truth_taken = true;
          s.hasWeatherTruth = true;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 65;
          s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 30;
          s.blackboxKeys = (s.blackboxKeys || 0) + 1;
          s.bioCrystals = (s.bioCrystals || 0) + 4;
          return join(win.log, '你冲进主控室，拷走了全部日志，拍下了那面墙。没有密钥，关不掉它。塔还在转。');
        }
        flags(s).m_tower_failed = true;
        s.armor = Math.max(0, s.armor - win.dmg);
        return join(win.log, '守卫太多了。你只来得及看清墙上那行字，就被逼退了出来。');
      },
    });
  }
  if ((run.rep?.military || 0) >= 30) {
    choices.push({
      label: '接通军工残部，把塔交给他们',
      tag: '交给军方 · 他们会护送你到门口',
      effect: (s) => {
        setStage(s, 8);
        flags(s).m_tower_military = true;
        flags(s).orbital_support = true;
        s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 80;
        addRep(s, 'military', 25);
        channel(s, [['旧世军工·雷震', '战报', '血雾诱导塔已由我部接管。护送车队即日南下。']]);
        return '半天后，三架直升机降在塔下。领头的上校叫雷震，握了握你的手：「塔归我们了，你的车我们护送到门口。」他把塔顶的轨道火力接口绑上了你的雷达。他没提要不要关掉它。';
      },
    });
  }
  choices.push({
    label: '不进去了，绕开塔继续往南',
    tag: '放弃',
    effect: (s) => {
      setStage(s, 8);
      flags(s).m_tower_skip = true;
      s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 25;
      s.scrap = (s.scrap || 0) + 30;
      return '你远远看了它一眼，在塔外围的废车堆里拆了些还能用的军械，然后绕开了。塔还在转，血雾还在往外淌。这一次，你决定先活着到门口。';
    },
  });
  return {
    id: 'main_ch7',
    isStoryArc: true,
    arcId: 'arc_main',
    faction: 'eldritch',
    enemyPower: 255,
    title: '第七章　塔',
    speaker: '第四战区 · 血雾深处 · 冷核诱导塔',
    banner: SCENE_ASSETS.zoneBlood,
    text: join(
      '血雾在塔周围散开一圈，像是被什么东西推开的。诱导塔比你想的矮，通体是没有接缝的白色，塔顶一圈天线还在转。',
      '塔门口伏着一群被冻在雾里的东西，雾一动，它们也跟着动。',
      !key ? '' : !f.m_key ? '路碑上那个逃亡研究员留下的密钥，你一直记着：9901。' : f.m_key === 'wall' || f.m_key === 'buried' ? '沈秋的笔记上圈出了维修通道的位置。' : '沈秋画给你的维修通道，就在塔基背面。',
      '你绕到侧面的观察窗往里看。主控室的墙上写满了字，是同一句话，一遍一遍：「关停失败。回溯。」',
      wall,
      '你身上的两只黑匣子同时发出蜂鸣。',
    ),
    choices,
  };
}

// ==========================================
// 第八章　第三号检查站（第五战区前段）
// ==========================================
function ch8Power(run) {
  const f = flags(run);
  let p = 350;
  const allies = [];
  if (f.m_tower_military || (run.rep?.military || 0) >= 60) { p -= 90; allies.push('雷震的直升机从峡谷北口压了下来。'); }
  if (f.m_list_leaked) { p -= 60; allies.push('听过你广播的幸存者车队从南边围了上来，几百盏车灯。'); }
  if (f.m_van === 'crow' || (run.rep?.syndicate || 0) >= 50) { p -= 50; allies.push('鸦爷的光头带着三辆改装车堵住了黑车的退路。'); }
  if (f.m_hid_trace) { p -= 40; allies.push('你砸了天线，他们一路没追准，只来了一半人。'); }
  if (f.m_fake_deal) { p -= 30; }
  return { power: Math.max(180, p), allies };
}
function buildCh8(run) {
  const f = flags(run);
  if (f.m_deal) {
    return {
      id: 'main_ch8',
      isStoryArc: true,
      arcId: 'arc_main',
      title: '第八章　灰大衣',
      speaker: '第五战区 · 赤道门北 · 第三号检查站',
      banner: SCENE_ASSETS.zoneGate,
      text: join(
        '第三号检查站的岗亭里开着暖气。温叙比你想的年轻，穿一件干净的灰色大衣，桌上摆着一杯还在冒热气的茶。',
        '「东西呢？」他说，「你的名字我已经加上了。车上的人——」他看了一眼你的后视镜，「名单上没有。」',
        f.m_family === 'aboard' && f.m_side_done !== 'family_stayed' ? '豆豆趴在车窗上朝岗亭里看，哈出的气把玻璃糊了一小片。' : '',
      ),
      choices: [
        {
          label: '把黑匣子放在桌上',
          tag: '交出去 · 你进门，他们留下',
          effect: (s) => {
            setStage(s, 9);
            flags(s).m_handed = true;
            s.goldLoot = (s.goldLoot || 0) + 4;
            return '温叙拿起黑匣子，在手里掂了掂，放进大衣口袋。「一路辛苦。」他把一张印着编号的卡片推到你面前。茶还热着，你没喝。';
          },
        },
        {
          label: '「车上的人不进，我也不进。」',
          tag: '反悔 · 敌战力 350',
          combatNeed: 350,
          faction: 'human',
          effect: (s, helpers) => {
            const win = helpers.resolveCombat(s, 350, '议会黑手套卫队', { faction: 'human', isBoss: true });
            setStage(s, 9);
            flags(s).m_deal = false;
            flags(s).m_wen = win.won ? 'beaten' : 'escaped';
            if (win.won) { s.goldLoot = (s.goldLoot || 0) + 6; s.techChips = (s.techChips || 0) + 3; }
            else s.armor = Math.max(0, s.armor - win.dmg);
            return join(win.log, win.won ? '岗亭的玻璃碎了一地。温叙的茶杯还立在桌上。他人不见了。' : '你撞断栏杆冲了出去，车身上全是弹孔。温叙没有追。');
          },
        },
      ],
    };
  }
  const { power, allies } = ch8Power(run);
  const choices = [];
  if (f.m_fake_deal) {
    choices.push({
      label: '你比约定早到了六个小时。等他来',
      tag: '将计就计 · 不用硬拼',
      effect: (s) => {
        setStage(s, 9);
        flags(s).m_wen = 'captured';
        s.goldLoot = (s.goldLoot || 0) + 5;
        s.techChips = (s.techChips || 0) + 3;
        channel(s, [['短波情报员', '突发', '方舟议会撤离委员会的温叙失联了。最后的位置，赤道门北第三号检查站。']]);
        return '他只带了两个人。你从岗亭背后走出来的时候，他正在看表。他没有反抗，只说了一句：「你知道你手里那只匣子，回溯过多少次吗？」';
      },
    });
  }
  choices.push({
    label: `正面冲过去（敌战力 ${power}）`,
    tag: '终局之前的硬仗',
    combatNeed: power,
    faction: 'human',
    effect: (s, helpers) => {
      const win = helpers.resolveCombat(s, power, '议会黑手套截杀队', { faction: 'human', isBoss: true });
      setStage(s, 9);
      flags(s).m_wen = win.won ? 'beaten' : 'escaped';
      if (win.won) {
        s.goldLoot = (s.goldLoot || 0) + 8;
        s.techChips = (s.techChips || 0) + 4;
        s.blackboxKeys = (s.blackboxKeys || 0) + 1;
        s.supplyKeys = (s.supplyKeys || 0) + 2;
        s.morale = 100;
        return join(win.log, '十二辆黑车有九辆留在了峡谷里。电台里温叙的声音最后响了一次：「你会后悔的。」然后是忙音。');
      }
      s.armor = Math.max(0, s.armor - win.dmg);
      return join(win.log, '你护着黑匣子硬冲出了包围，车身上全是弹孔。');
    },
  });
  choices.push({
    label: '把一只空匣子扔出窗外，趁他们去捡时冲出去（耗 18L 柴油）',
    tag: '智取突围',
    check: (s) => (s.fuel || 0) >= 18,
    failText: '柴油不足 18L',
    effect: (s) => {
      setStage(s, 9);
      flags(s).m_wen = 'escaped';
      s.fuel -= 18;
      s.km += 25;
      return '锚点七号那只黑匣子在雪地上滚了几圈。黑车的灯光全转了过去。等他们发现那只是个空壳，你已经开出了峡谷。';
    },
  });
  return {
    id: 'main_ch8',
    isStoryArc: true,
    isBoss: true,
    arcId: 'arc_main',
    faction: 'human',
    enemyPower: power,
    title: '第八章　峡谷',
    speaker: '第五战区 · 赤道门北 · 第三号检查站',
    banner: SCENE_ASSETS.monBoss,
    text: join(
      '峡谷两头同时亮起车灯。没有徽章的黑色装甲车，十二辆，把路堵死了。',
      '电台里是温叙的声音，依旧温和：「交出黑匣子。我不想在门口留下尸体。」',
      ...allies,
      f.m_fake_deal ? '你看了一眼黑匣子背面刻的坐标。他会来的，他说过要亲自来。' : '',
    ),
    choices,
  };
}

// ==========================================
// 第九章　门（第五战区后段，决定结局）
// ==========================================
function buildCh9(run, meta) {
  const f = flags(run);
  const n = lifeNo(meta);
  const crowd = f.m_list_leaked
    ? '门外的雪地上已经聚了上万人，都是听了你那一个半小时的广播，一路走来的。'
    : '门外的雪地上稀稀拉拉坐着几百个人，大多已经不会动了。';
  const choices = [];
  const evidence = f.m_evidence || run.hasWeatherTruth;
  if (evidence || f.m_list_leaked || f.m_wen === 'captured') {
    choices.push({
      label: '把你带来的一切接上方舟的公共广播',
      tag: '结局 · 开门',
      effect: (s) => { setStage(s, 10); flags(s).m_ending = 'open'; return '你爬上门边的扩音塔，接上了线。'; },
    });
  }
  if (f.m_shutdown) {
    choices.push({
      label: '不进门了。掉头，带门外的人往回走',
      tag: '结局 · 春天会来',
      effect: (s) => { setStage(s, 10); flags(s).m_ending = 'spring'; return '你把车头调了过来。'; },
    });
  }
  if (f.m_handed) {
    choices.push({
      label: '报你的名字，进门',
      tag: '结局 · 门里的人',
      effect: (s) => { setStage(s, 10); flags(s).m_ending = 'inside'; return '扩音器念到了你的名字。'; },
    });
  }
  if (f.m_tower_military || (run.rep?.military || 0) >= 60 || (run.tyrantScore || 0) >= 2) {
    choices.push({
      label: '用你的车撞开侧门',
      tag: '结局 · 新的议会',
      effect: (s) => { setStage(s, 10); flags(s).m_ending = 'seize'; return '你挂上低速挡，对准了侧门。'; },
    });
  }
  if (f.m_loopknow && n >= 5) {
    choices.push({
      label: '把两只黑匣子接上闸门的主控，终止回溯',
      tag: '真结局 · 第三十一次之后',
      effect: (s) => { setStage(s, 10); flags(s).m_ending = 'true'; return '你把两只黑匣子并排插进主控台。屏幕上跳出一行字：锚点回溯协议，是否终止？'; },
    });
  }
  if (n > 1) {
    choices.push({
      label: '把黑匣子放在门前的雪地上，砸了',
      tag: '结局 · 最后一局',
      effect: (s) => { setStage(s, 10); flags(s).m_ending = 'last'; return '你蹲下来，举起了扳手。'; },
    });
  }
  choices.push({
    label: '跟着人群排队，等门开',
    tag: '结局 · 排队的人',
    effect: (s) => { setStage(s, 10); flags(s).m_ending = 'queue'; return '你熄了火，走进队伍里。'; },
  });
  return {
    id: 'main_ch9',
    isStoryArc: true,
    arcId: 'arc_main',
    title: '第九章　门',
    speaker: '第五战区 · 赤道一号方舟 · 一号闸门',
    banner: SCENE_ASSETS.zoneGate,
    text: join(
      '赤道一号方舟的闸门有四十米高，门缝里漏出来的风是暖的。',
      crowd,
      f.m_shutdown ? '天比前几天亮了一些。冷核停了，寒潮还在，但不会再更冷了。' : '',
      f.m_tower_skip || f.m_tower_failed ? '北边的天还是暗红色的。那座塔还在转，你没能碰它。' : '',
      f.m_evidence ? '你手里有冷核的全部日志，和那面墙的照片。' : run.hasWeatherTruth ? '你手里有冷核的罪证。' : '',
      f.m_wen === 'captured' ? '温叙被绑在你的后座上，一路没说话。' : '',
      hasCrew(run, 'zhou') ? '老周把手搭在你的椅背上：「到了。」' : '',
      f.m_family === 'aboard' && f.m_side_done !== 'family_stayed' ? '豆豆醒了，指着那道门问：「我们能进去吗？」' : '',
      '门边的扩音器在一个一个念名字。',
      '这一次，你选哪条路走到底？',
    ),
    choices,
  };
}

// ==========================================
// 支线（每局一条，第二战区开始，按车上的人选）
// ==========================================
function pickSideLine(run) {
  const f = flags(run);
  if (f.m_side) return f.m_side;
  // 前七天就请上车的老周优先；第一章收留的一家人其次；冰桥上才救下的老周排在苏婉后面
  if (hasCrew(run, 'zhou') && f.m_bridge !== 'saved') return 'zhou';
  if (f.m_family === 'aboard') return 'family';
  if (hasCrew(run, 'suwan')) return 'suwan';
  if (hasCrew(run, 'zhou')) return 'zhou';
  return 'aqing'; // 车上没人可牵挂的，就由短波里另一个锚点陪你走

}
// 支线三幕的位置：[战区, 位置, 最晚到哪个战区的哪个位置]。实测第五战区只剩三次事件（第八、九章和终局守关），所以支线放在第三、四战区
const SIDE_SPOTS = [[3, 0.3, 3, 0.7], [3, 0.72, 4, 0.4], [4, 0.4, 5, 0.1]];
function sideWindow(spot) {
  const at = zoneSpot(spot[0], spot[1]);
  return { minKm: at.minKm, endKm: spot[2] ? zoneSpot(spot[2], spot[3]).minKm : at.endKm };
}

function sideZhou(run, n) {
  const f = flags(run);
  if (n === 1) {
    return {
      title: '老周的电话', speaker: '公路上 · 老年机突然有了一格信号', banner: SCENE_ASSETS.zoneBridge,
      text: join(
        '老周那台老年机突然有了一格信号。是他闺女小禾。',
        '「爸，我跟着医院的转运车队在南边，血雾那边一个临时营地。腿上的刀口冻裂了……你别来，这边路断了。」',
        '电话断了。老周把手机攥了很久，屏幕早就黑了。',
      ),
      choices: [
        { label: '「我们绕过去接她。」', tag: '许诺', effect: (s) => { flags(s).m_side_promise = true; s.morale = Math.min(100, (s.morale || 50) + 10); bond(s, 'zhou', 10); return '老周没说谢谢。那天晚上他把车上所有的焊缝又补了一遍，补到凌晨三点。'; } },
        { label: '「先顾眼前，到了血雾那边再说。」', tag: '先顾眼前', effect: (s) => { bond(s, 'zhou', -5); s.scrap = (s.scrap || 0) + 8; return '老周点了点头，说「也是」。他把手机揣回兜里，再也没拿出来过。'; } },
      ],
    };
  }
  if (n === 2) {
    return {
      title: '抗生素', speaker: run.km < 600 ? '第三战区 · 酸雨区地下药市' : '第四战区 · 血雾边上的地下药市', banner: SCENE_ASSETS.shopBio,
      text: join('小禾的刀口要是感染，等不到血雾那边。', '路边的地下药市里，一盒头孢开价三块金子。卖药的人看了一眼老周花白的头发，又加了一句：「不还价。」'),
      choices: [
        { label: '用车上的药品换（药品 -2）', tag: '药品 -2', check: (s) => (s.med || 0) >= 2, failText: '药品不足 2', effect: (s) => { s.med -= 2; flags(s).m_side_med = true; return '你把两盒药放在柜台上，换回一盒头孢。老周把它装进贴身的口袋，拍了拍。'; } },
        { label: '付三块金子', tag: '黄金 -3', check: (s) => (s.goldLoot || 0) >= 3, failText: '黄金不足 3', effect: (s) => { s.goldLoot -= 3; flags(s).m_side_med = true; return '你把金子推过去。老周在旁边说：「记账上，到了地方我还你。」你说好。'; } },
        { label: '太贵了，走', tag: '不买', effect: () => '你们走出药市。老周回头看了一眼柜台，没说话。' },
      ],
    };
  }
  const ok = f.m_side_promise || f.m_side_med;
  return {
    title: ok ? '营地' : '空营地', speaker: '第四战区 · 血雾边缘 · 临时医疗营地', banner: SCENE_ASSETS.oasisCamp,
    text: ok
      ? join('营地比你想的小，十几顶帐篷围着一台柴油发电机。', '老周还没下车就喊了一声小禾的名字。一顶帐篷的门帘掀开，一个拄着拐的姑娘愣在那里。', f.m_side_med ? '头孢来得正好，刀口刚开始红肿。' : '')
      : join('营地已经空了。帐篷被风撕成了布条，发电机冻在雪里。', '一根帐篷杆上用铁丝绑着一张纸，是小禾的字：「爸，我们往南走了。你别来找。」'),
    choices: ok
      ? [
        { label: '让小禾上车', tag: '团聚', effect: (s) => { flags(s).m_side_done = 'reunion'; s.morale = Math.min(100, (s.morale || 50) + 20); bond(s, 'zhou', 20); s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 25; return '小禾坐在老周旁边，老周一路都在说话，说了很多你从没听他说过的事。那天他教了你一套焊重甲的手法，说是压箱底的。'; } },
      ]
      : [
        { label: '把纸条折好，交给老周', tag: '错过', effect: (s) => { flags(s).m_side_done = 'missed'; bond(s, 'zhou', 5); s.morale = Math.max(0, (s.morale || 50) - 6); return '老周把纸条夹进了他那本油乎乎的维修手册里。「往南走了好，」他说，「往南走了，就能见着。」'; } },
      ],
  };
}

function sideSuwan(run, n) {
  const f = flags(run);
  if (n === 1) {
    return {
      title: '抛锚的客车', speaker: '公路服务区', banner: SCENE_ASSETS.snowStuck,
      text: join('服务区里停着一辆抛锚的长途客车，车上一个孕妇已经见红了。', '苏婉只看了一眼就开始挽袖子：「今晚走不了。要么停一夜，要么她死在车上。」'),
      choices: [
        { label: '停一夜，车上的柴油拿去给客车供暖', tag: '柴油 -12L', effect: (s) => { s.fuel = Math.max(0, (s.fuel || 0) - 12); flags(s).m_baby = true; bond(s, 'suwan', 15); s.morale = Math.min(100, (s.morale || 50) + 12); return '凌晨四点，客车里传出一声哭。是个女孩。苏婉出来的时候满手是血，靠着车门坐在雪地上，笑了。'; } },
        { label: '留下药品和柴油，让客车上的人自己想办法', tag: '药品 -1', effect: (s) => { s.med = Math.max(0, (s.med || 0) - 1); bond(s, 'suwan', -10); return '苏婉把能写的都写在一张纸上，塞给了客车司机。上车以后，她一路看着窗外。'; } },
      ],
    };
  }
  if (n === 2) {
    if (!f.m_baby) return null;
    return {
      title: '发烧', speaker: '公路上 · 深夜', banner: SCENE_ASSETS.hospital,
      text: '客车一直跟在你车后面。第三天夜里，司机拍着你的车窗：孩子烧到了三十九度八。苏婉说，需要退烧药，还需要一个暖和的地方待两天。',
      choices: [
        { label: '把孩子和母亲接到你车上（药品 -1）', tag: '药品 -1', effect: (s) => { s.med = Math.max(0, (s.med || 0) - 1); flags(s).m_baby_saved = true; bond(s, 'suwan', 10); return '孩子在你车上睡了两天，烧退了。母亲问苏婉叫什么名字，说要给孩子起名叫小婉。苏婉说别，起个暖和点的名字。'; } },
        { label: '把药给他们，客车自己想办法取暖', tag: '药品 -1', effect: (s) => { s.med = Math.max(0, (s.med || 0) - 1); return '第二天早上，客车的烟囱还在冒烟。苏婉去看了一眼，回来说：「熬过来了。」'; } },
      ],
    };
  }
  return {
    title: '名字', speaker: '第四战区 · 血雾边缘 · 临时营地', banner: SCENE_ASSETS.oasisCamp,
    text: f.m_baby ? '客车在一处营地停下了，那家人决定在这里等春天。临走前，母亲抱着孩子来找苏婉，说想请她给孩子起个名字。' : '一处营地里，有人认出了苏婉——市立医院的苏医生。他们求她留下来，营地里有三十几个冻伤的人。',
    choices: f.m_baby
      ? [{ label: '让苏婉起', tag: '起名', effect: (s) => { flags(s).m_side_done = 'named'; s.morale = Math.min(100, (s.morale || 50) + 15); bond(s, 'suwan', 10); return '苏婉想了很久，说：「叫春生吧。」'; } }]
      : [
        { label: '「你想留下，我不拦你。」', tag: '苏婉留下', effect: (s) => { flags(s).m_side_done = 'stayed'; s.crew = (s.crew || []).filter((c) => c.id !== 'suwan'); s.humanity = (s.humanity || 0) + 2; addRep(s, 'survivor', 15); return '苏婉站在营地门口送你。她说：「到了门口，替我看看里面是什么样。」'; } },
        { label: '「门口还有更多人等着你。」', tag: '苏婉随行', effect: (s) => { flags(s).m_side_done = 'went'; s.med = (s.med || 0) + 2; return '苏婉留下了一半的药和一本手写的冻伤处理手册，然后上了车。'; } },
      ],
  };
}

function sideFamily(run, n) {
  const f = flags(run);
  if (n === 1) {
    return {
      title: '豆豆的画', speaker: '车上', banner: SCENE_ASSETS.prepGarage,
      text: join('豆豆在起雾的车窗上画了一辆车，车顶上画了一个太阳。', '周立看着你检修线路，憋了半天开口：「我干过十二年电工。车上的线，我能帮你理一理。」'),
      choices: [
        { label: '让他干', tag: '周立帮忙', effect: (s) => { flags(s).m_zhouli_work = true; s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 15; s.scrap = (s.scrap || 0) + 6; return '周立把一团乱麻似的线路拆了重接，暖风大了一档。干完活他话多了，说他以前最怕冷，豆豆随他。'; } },
        { label: '「你好好歇着，照顾孩子。」', tag: '让他歇着', effect: (s) => { s.morale = Math.min(100, (s.morale || 50) + 6); return '周立没再说什么。那天晚上，他把自己的那份口粮分了一半给豆豆。'; } },
      ],
    };
  }
  if (n === 2) {
    return {
      title: '阿琴病了', speaker: '公路上 · 深夜', banner: SCENE_ASSETS.hospital,
      text: '阿琴从昨天开始咳，今天咳出了血丝。周立把所有的衣服都盖在她身上，自己穿着单衣守了一夜。',
      choices: [
        { label: '用车上的药（药品 -2）', tag: '药品 -2', check: (s) => (s.med || 0) >= 2, failText: '药品不足 2', effect: (s) => { s.med -= 2; flags(s).m_aqin_saved = true; return '三天后，阿琴能坐起来了。她第一句话是问豆豆有没有吃饭。'; } },
        { label: '药不多了，只能让她扛', tag: '不用药', effect: (s) => { flags(s).m_aqin_saved = false; s.morale = Math.max(0, (s.morale || 50) - 8); return '阿琴扛了五天，瘦了一圈。周立一句埋怨都没有，可他再也没主动跟你说过话。'; } },
      ],
    };
  }
  return {
    title: '下车', speaker: '第四战区 · 血雾边缘 · 幸存者营地', banner: SCENE_ASSETS.oasisCamp,
    text: '路过一个幸存者营地，周立在人群里看见了他哥。营地有柴油发电机，有几十号人。周立站在车门口，回头看了看你，又看了看门的方向。',
    choices: [
      { label: '「留下吧。门那边，我替你们去看。」', tag: '他们留下', effect: (s) => { flags(s).m_side_done = 'family_stayed'; s.food = (s.food || 0) + 2; s.morale = Math.min(100, (s.morale || 50) + 8); return '豆豆把车窗上那幅画用手指描了一遍，跟你说再见。周立塞给你一个用电线缠的小太阳，说是豆豆让他做的。'; } },
      { label: '「一起走到门口。」', tag: '一起走', effect: (s) => { flags(s).m_side_done = 'family_went'; s.humanity = (s.humanity || 0) + 1; return '周立跟他哥抱了很久，然后上了车。豆豆坐回老位置，把手贴在出风口上。'; } },
    ],
  };
}

function sideAqing(run, n) {
  const f = flags(run);
  if (n === 1) {
    return {
      title: '频道里的冷链车', speaker: '全球短波 · 点对点频段', banner: SCENE_ASSETS.freight,
      text: join(
        '一个女声切进了你的点对点频段：「前面那辆车，听得见吗？我在你后面二十公里，开一辆冷链车。叫我阿青就行。」',
        '「我是第二次回来。上一次我一个人走，死在了血雾里。」她顿了顿，「我车上拉的是胰岛素，门里门外都有人等着用。两个锚点一起走，前面互相报个路况，行不行？」',
        carKind(run) === 'two' ? '她又补了一句：「你那车太单薄了，真遇上事，躲我车后面。」' : '',
      ),
      choices: [
        { label: '「行，一起走。」', tag: '结伴 · 互相报路况', effect: (s) => { flags(s).m_aqing = 'together'; s.fuel = (s.fuel || 0) + 10; s.morale = Math.min(100, (s.morale || 50) + 8); channel(s, [['锚点·阿青（二周目）', '路况', '前车已结伴。冰桥南段右侧车道冰下有钢筋，大家绕左边。']]); return '阿青每隔两个小时报一次路况，说话很快，像在念货单。她分了你半桶油，说是「结伴费」。'; } },
        { label: '「座位就那么多，各走各的。」', tag: '各走各的', effect: (s) => { flags(s).m_aqing = 'alone'; s.scrap = (s.scrap || 0) + 6; return '频道那头安静了几秒。「也对。」她说，「那祝你好运。」之后她没再切进来过，可你在公共频道里还常听见她给别人报路况。'; } },
      ],
    };
  }
  if (n === 2) {
    return {
      title: run.km < 600 ? '陷在酸雪里' : '陷在冻土里', speaker: run.km < 600 ? '第三战区 · 酸雨重工废墟' : '第四战区 · 血雾禁区', banner: run.km < 600 ? SCENE_ASSETS.zoneAcid : SCENE_ASSETS.zoneBlood,
      text: join(
        f.m_aqing === 'together' ? (run.km < 600 ? '阿青的路况停了四个小时。再切进来的时候，她的声音有点抖：「我陷进去了。酸雪在吃轮胎，车厢里的保温撑不过今晚。上一次我撑过了这儿，死在后面的血雾里——这一次连血雾都到不了。」' : '阿青的路况停了四个小时。再切进来的时候，她的声音有点抖：「我陷进冻土裂缝里了。血雾太浓，上一次我就是死在这儿的。车厢里的保温撑不过今晚。」') : '公共频道里，一个熟悉的女声在挨个呼叫：「有没有人在附近？冷链车陷了，车上是胰岛素，谁来拉一把，货分一半。」',
        `她的位置离你${f.m_aqing === 'together' ? '十二' : '二十七'}公里，要往回开。`,
      ),
      choices: [
        { label: '掉头去拉她（柴油 -15L，车甲受损）', tag: '回去', check: (s) => (s.fuel || 0) >= 15, failText: '柴油不足 15L', effect: (s) => { flags(s).m_aqing_saved = true; s.fuel -= 15; s.armor = Math.max(1, (s.armor || 0) - 15); s.humanity = (s.humanity || 0) + 1; channel(s, [['锚点·阿青（二周目）', '平安', '冷链车出来了。谢谢那位掉头回来的。']]); return (s.km < 600 ? '你们用了三个小时把冷链车拖出酸雪坑，两辆车的轮胎都被吃掉了一层。' : '你们用了三个小时把冷链车拖出冻土裂缝。') + '阿青从驾驶室跳下来，第一件事是去看车厢的温度计。然后她蹲在雪地里，很久没站起来。「上一次，没有人回来。」'; } },
        { label: '在频道里给她报最近的营地坐标，继续往前', tag: '报个坐标', effect: (s) => { flags(s).m_aqing_saved = false; return '你报完坐标，她说了声谢谢。那天晚上，公共频道里一直没再听见她的声音。'; } },
      ],
    };
  }
  return {
    title: f.m_aqing_saved ? '阿青的本子' : '冷链车', speaker: '第四战区 · 血雾边缘', banner: SCENE_ASSETS.zoneBlood,
    text: f.m_aqing_saved
      ? '进血雾之前，阿青把一个写满字的本子塞进你的车窗：「上一次我死之前记的。哪段路有埋伏、哪个营地的人不能信，都在里面。」她想了想，又说：「上一次我在门口远远看见过你。你一个人，车灯是黑的。这一次别那样。」'
      : '路边停着那辆冷链车，车门开着，驾驶室里没有人。车厢里的胰岛素整整齐齐码着，保温层还是好的。挡风玻璃上用口红写着一行字：「谁用得着谁拿走。」',
    choices: f.m_aqing_saved
      ? [{ label: '收下本子', tag: '一个锚点的经验', effect: (s) => { flags(s).m_side_done = 'aqing_alive'; s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 15; s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 15; return '本子的最后一页写着：「第二次。过了血雾，还没死。」字迹很新。'; } }]
      : [{ label: '拿走两箱，留下其余的', tag: '药品 +3', effect: (s) => { flags(s).m_side_done = 'aqing_gone'; s.med = (s.med || 0) + 3; return '你在挡风玻璃上那行字底下，写了一句：「拿了两箱。」你不知道她还会不会回来看。'; } }],
  };
}

function buildSide(run, n) {
  // 支线只能从第一幕开始；第一幕错过了，这局就不走支线
  if (n > 1 && !flags(run).m_side) return null;
  const line = pickSideLine(run);
  if (!line) return null;
  const body = { zhou: sideZhou, suwan: sideSuwan, family: sideFamily, aqing: sideAqing }[line](run, n);
  if (!body) return null;
  return {
    id: `side_${line}_${n}`,
    isStoryArc: true,
    arcId: 'arc_side',
    title: `${{ zhou: '老周', suwan: '苏婉', family: '一家三口', aqing: '阿青' }[line]} · ${body.title}`,
    speaker: body.speaker,
    banner: body.banner,
    text: body.text,
    choices: body.choices.map((c) => ({
      ...c,
      effect: (s, helpers) => {
        flags(s).m_side = line;
        setSide(s, n);
        return c.effect(s, helpers);
      },
    })),
  };
}

// ==========================================
// 排期
// ==========================================
const MAIN = [
  null, // 序章在前七天，单独处理
  { n: 1, at: zoneSpot(1, 0.25), build: buildCh1 },
  { n: 2, at: zoneSpot(1, 0.62), build: buildCh2 },
  { n: 3, at: zoneSpot(2, 0.18), build: buildCh3 },
  { n: 4, at: zoneSpot(2, 0.62), build: buildCh4 },
  { n: 5, at: zoneSpot(3, 0.15), build: buildCh5 },
  { n: 6, at: zoneSpot(3, 0.6), build: buildCh6 },
  { n: 7, at: zoneSpot(4, 0.2), build: buildCh7 },
  { n: 8, at: zoneSpot(5, 0.15), build: buildCh8 },
  { n: 9, at: zoneSpot(5, 0.58), build: buildCh9 },
];

/** 老存档（主线上线前开的局）接上主线：按旧气象武器线的进度折算。 */
export function migrateStory(run) {
  if (!run || !run.arcProgress || run.arcProgress.arc_main !== undefined) return;
  const old = run.arcProgress.arc_meteor || 0;
  const f = flags(run);
  let st = 1;
  if (old >= 1) { st = 3; if (f.meteor_trace) f.m_core_data = true; }
  if (old >= 2) { st = 4; f.m_key_half = true; }
  if (old >= 3) { st = 8; if (run.hasWeatherTruth) f.m_evidence = true; }
  // 老存档一律先补演回忆版序章，演完再接到旧进度对应的章节
  if (st > 1) f.m_resume = st;
  run.arcProgress.arc_main = 0;
  run.arcProgress.arc_side = run.arcProgress.arc_side || 0;
}

/** 过了战区还没触发的幕直接跳过，保证后面的幕在自己的战区里发生。在挑选事件前调用。 */
export function skipMissedStory(run) {
  if (!run?.arcProgress || run.arcProgress.arc_main === undefined || run.phase !== 'highway') return;
  for (;;) {
    const next = MAIN[stage(run)];
    if (!next || run.km < next.at.endKm) break;
    flags(run)[`m_skip_${next.n}`] = true;
    run.arcProgress.arc_main = next.n + 1;
  }
  for (;;) {
    const n = sideStage(run) + 1;
    const spot = SIDE_SPOTS[n - 1];
    if (!spot) break;
    if (run.km < sideWindow(spot).endKm) break;
    run.arcProgress.arc_side = n;
  }
}

/** 当下该出的主线 / 支线一幕；没有就返回 null。只读状态，可在读档时重建。 */
export function getNextMainStory(run, meta) {
  if (!run?.arcProgress || run.arcProgress.arc_main === undefined) return null;
  if (run.phase === 'prep') return stage(run) === 0 ? buildPrologue(run, meta) : null;
  if (run.phase !== 'highway' || run.endlessMode) return null;
  if (stage(run) === 0) return buildPrologue(run, meta);
  // 主线和支线同时到点时，谁的期限先到先演谁（都没到期限时主线优先）
  const cands = [];
  const next = MAIN[stage(run)];
  if (next && run.km >= next.at.minKm && run.km < next.at.endKm) cands.push({ end: next.at.endKm, main: true, build: () => next.build(run, meta) });
  const n = sideStage(run) + 1;
  const spot = SIDE_SPOTS[n - 1];
  if (spot) {
    const at = sideWindow(spot);
    if (run.km >= at.minKm && run.km < at.endKm) cands.push({ end: at.endKm, main: false, build: () => buildSide(run, n) });
  }
  cands.sort((a, b) => a.end - b.end || (b.main ? 1 : 0) - (a.main ? 1 : 0));
  for (const c of cands) {
    const ev = c.build();
    if (ev) return ev;
  }
  return null;
}

/** 旧故事链里被主线取代的几条，开了新主线的局不再出。 */
export const REPLACED_ARCS = new Set(['arc_meteor', 'arc_arkzero', 'arc_zhou', 'arc_loop']);
/** 新主线的局里，旧故事链只放行前任复仇线（它接着前七天的恩怨），其余旧链不出。 */
export function allowOldArc(run, arcId) {
  if (!run?.arcProgress || run.arcProgress.arc_main === undefined) return true;
  if (REPLACED_ARCS.has(arcId)) return false;
  // 实测放行一条旧链时，它几乎总是只演了第一幕就因过期断掉，开了头不收尾不如不出；新局里只留前任复仇线
  return arcId === 'arc_grudge';
}
// 旧故事链（storyArcs.js）前几幕的里程门槛，后面几幕的门槛在 SAGA_CHAPTER_SEEDS 里
const OLD_GATES = { arc_bio: [115, 490, 835], arc_faction: [155, 540, 775], arc_smuggler: [200, 515, 725] };
/** 旧链下一幕已经比它该出现的里程晚了 120km 以上，就不演了（免得在第四战区演第三战区的戏）。前任复仇线不受限。 */
export function oldArcFresh(run, arcId) {
  if (!run?.arcProgress || run.arcProgress.arc_main === undefined || arcId === 'arc_grudge') return true;
  const cur = run.arcProgress[arcId] || 0;
  const gate = OLD_GATES[arcId]?.[cur] ?? SAGA_CHAPTER_SEEDS.find((c) => c.arcId === arcId && c.stage === cur + 1)?.minKm;
  return gate === undefined || (run.km || 0) < gate + 120;
}
export function noteOldArc(run, arcId) {
  if (!run?.arcProgress || run.arcProgress.arc_main === undefined || arcId === 'arc_grudge') return;
  const f = flags(run);
  if (!f.m_extra_arc) f.m_extra_arc = arcId;
}

// ==========================================
// 结局
// ==========================================
const STORY_ENDING_IDS = ['true', 'open', 'spring', 'seize', 'last', 'inside', 'queue'];

// 尾声按结局分三种情况：in 大家都进了门（或在门口一起等）；back 跟你掉头往回走；apart 你进了门，车上的人留在门外
function crewEpilogue(run, mode) {
  const f = flags(run);
  const out = [];
  const pick3 = (v) => v[mode] ?? v.in;
  if (hasCrew(run, 'zhou')) {
    if (f.m_side_done === 'reunion') out.push(pick3({ in: '老周和小禾在门里开了一间修车铺，招牌是小禾写的。', back: '老周和小禾跟着车队往北走，一路修了四百多辆车。', apart: '老周和小禾留在了门外。隔着观察窗，你看见老周在给人修车，小禾在旁边递扳手。' }));
    else if (f.m_side_done === 'missed') out.push(pick3({ in: '老周每天去门边的登记处，打听一个叫小禾的姑娘。那本维修手册他一直带在身上。', back: '往回走的路上，老周每到一个营地都要问一句：有没有一个叫小禾的姑娘。', apart: '老周留在了门外。他说要在这儿等一个叫小禾的姑娘。' }));
    else if (f.m_bridge === 'saved') out.push(pick3({ in: '老周常说，他这条命是冰桥上捡回来的。', back: '老周常说，他这条命是冰桥上捡回来的，往回走正好还债。', apart: '老周留在了门外。你进门那天，他朝你摆了摆手，说：「冰桥上那回，算扯平了。」' }));
    else out.push(pick3({ in: '老周活过了第十五天。他自己不知道这有多难得，你知道。', apart: '老周活过了第十五天，然后留在了门外。他自己不知道这有多难得，你知道。' }));
  }
  if (f.m_shenqiu_dead) out.push('化工厂锅炉房背风的地方，有一块插着胸牌的雪坟。');
  else if (hasCrew(run, 'shenqiu')) out.push(f.m_key === 'shenqiu_doubt' ? '沈秋后来跟你说，那天晚上你问得对。' : '沈秋把那支烟一直留着，没再点过。');
  if (hasCrew(run, 'suwan')) out.push(pick3({ in: '苏婉在门里的医务室值夜班，二十四小时有人排队。', back: '苏婉跟着车队往回走，领头那辆车上挂着红十字。', apart: '苏婉在门外支了一顶帐篷，挂着红十字。她没有回头看那道门。' }));
  else if (f.m_side_done === 'stayed') out.push('苏婉留在了血雾边上的营地。听说那里冻伤的人，后来都活了。');
  if (f.m_side_done === 'named') out.push(f.m_baby_saved ? '春生在你车上退的烧。满月那天，她母亲给苏婉送来一碗面，也给你留了一碗。' : '春生满月那天，客车上的人给苏婉送来一碗面。');
  if (hasCrew(run, 'chenmo')) out.push('陈默还是不怎么说话。他把狙击枪拆了，零件一件一件送给了孩子们当玩具。');
  if (hasCrew(run, 'afei')) out.push('阿飞把一辈子攒的防空洞坐标全贴在了公告板上，一分钱没要。');
  if (f.m_family === 'aboard') {
    if (f.m_side_done === 'family_stayed') {
      out.push('血雾边上的营地里，有一扇窗户上贴着一个电线缠的小太阳。');
      if (f.m_zhouli_work) out.push('营地那台发电机是周立接的线，营地的灯从来没灭过。');
    } else {
      if (f.m_aqin_saved === false) out.push('阿琴的咳嗽落下了病根。周立说，能活着就好。');
      out.push(pick3({ in: '豆豆在门里上了学。老师让画「我最喜欢的东西」，她画了一辆车。', back: '豆豆跟着车队往回走。每到一个营地，她都在车窗上画一个太阳。', apart: '你最后一次看见豆豆，是隔着闸门的观察窗。她在外面朝你挥手，你没敢挥回去。' }));
      if (f.m_zhouli_work) out.push(pick3({ in: '周立在门里找了份电工的活。他接的第一根线，是给一间教室装灯。', back: '周立把车队每一辆车的线路都理了一遍。', apart: '周立在门外接了一台发电机，给排队的人供暖。' }));
    }
  } else if (f.m_family === 'gave') out.push('南边救助站的登记簿上，有一家三口的名字：周立、阿琴、豆豆。');
  if (f.m_side_done === 'aqing_alive') out.push(pick3({ in: '阿青的冷链车停在你车旁边。门里第一批胰岛素，是从她车上卸下来的。', back: '阿青没进门。她卸下胰岛素，掉头跟上了你的车队，在频道里报路况。', apart: '阿青把胰岛素交到门边，没有进去。她在频道里说：「第二次。还没死。」' }));
  else if (f.m_side_done === 'aqing_gone') out.push('公共频道里再也没有人报过路况。那本该是阿青的活。');
  else if (f.m_aqing === 'alone') out.push('你在门口听见有人用很快的语速报路况，像在念货单。你没有回头去找。');
  return out;
}

function grudgeEpilogue(run) {
  const ex = run.grudges?.find((g) => g.name === '林薇薇');
  if (!ex) return '';
  if ((run.arcProgress?.arc_grudge || 0) >= 3) return '林薇薇和周豪的车，留在了酸雨高架上。';
  if (run.worldFlags?.ex_slave) return '你在门外的人群里看见了林薇薇。她也看见了你，低下了头。';
  return '';
}

function vowLine(run) {
  const v = flags(run).m_vow;
  if (v === 'people') return '你在七天前对自己说过：一个都不丢下。';
  if (v === 'self') return '你在七天前对自己说过：只管自己活。';
  if (v === 'truth') return '你在七天前对自己说过：要弄明白这场寒潮是怎么来的。';
  return '';
}

/** 走完第九章的局，按抉择给结局；没走完返回 null，交给旧的结局判断。 */
export function resolveStoryEnding(run, meta) {
  const f = run.worldFlags || {};
  const e = f.m_ending;
  if (!e) return null;
  const n = lifeNo(meta);
  const vow = vowLine(run);
  const kept = {
    people: e !== 'inside' && (f.m_family === 'aboard' || f.m_bridge === 'saved' || f.m_list_leaked),
    self: e === 'inside' || e === 'queue',
    truth: f.m_evidence || run.hasWeatherTruth || f.m_shutdown,
  }[f.m_vow];
  const vowEnd = vow ? `${vow}${kept ? '你做到了。' : '你没有做到。'}` : '';
  const bodies = {
    true: {
      grade: 'S++',
      text: join(
        `第 ${run.day} 天。你按下了「是」。`,
        '冷核停了，日志在方舟的每一块屏幕上滚动，闸门在第三遍放完时被门里的人推开。',
        '然后，频道里所有锚点的黑匣子，在同一秒熄了灯。',
        `这是你的第 ${n} 次，也是最后一次。不会再有人在凌晨四点的出租屋里醒来，记得自己死在冰桥上。`,
        '第二年三月，北郊货运站的站台上化出了一滩水。你蹲下来看了很久，水是真的。',
      ),
    },
    open: {
      grade: 'S+',
      text: join(
        `第 ${run.day} 天。`,
        f.m_evidence || run.hasWeatherTruth ? '冷核的日志在方舟的每一块屏幕上滚了三遍。签批人一栏，每一页都是同一个名字。' : '',
        f.m_list_leaked ? '门外上万人一起念那份名单，念到一半，门里也有人跟着念。' : '',
        f.m_wen === 'captured' ? '温叙被带上扩音塔。他没有辩解，只说了一句：「三千二百个，是算过的。」' : '',
        '第三遍放完的时候，闸门里先是安静，然后有人从里面把门推开了。不是议会下的令——是门里的人自己推的。',
        '那天晚上，方舟里住进了一万四千人。挤，但是暖和。',
      ),
    },
    spring: {
      grade: 'S+',
      text: join(
        `第 ${run.day} 天。你没有进门。`,
        '冷核停了以后，气温每个月往上走半度。你带着门外的几百辆车往回开，沿途把还能用的加油站、仓库、营地一个个标在地图上，发到所有频段。',
        '第二年三月，北郊货运站的站台上，第一次化出了一滩水。',
      ),
    },
    inside: {
      grade: 'A',
      text: join(
        `第 ${run.day} 天。扩音器念到了你的名字，你走进了门。`,
        '方舟里有阳光灯、有热水，走廊里铺着地毯。你的编号卡贴在床头。',
        '车上的人留在了门外。你每天都去观察窗那里站一会儿。',
        '温叙在走廊里遇见你，朝你点了点头，像遇见一个老同事。',
      ),
    },
    seize: {
      grade: 'S',
      text: join(
        `第 ${run.day} 天。侧门在第三次撞击时倒了下去。`,
        f.m_tower_military ? '雷震的人跟在你车后冲了进去。议会的卫队没有开枪。' : '门外的人跟着你冲了进去。议会的卫队没有开枪。',
        '第二天，方舟有了新的议会。他们推你坐第一把椅子。',
        '你坐上去的时候想起了温叙。三千二百个座位，现在轮到你来算了。',
      ),
    },
    last: {
      grade: 'S',
      text: join(
        `第 ${run.day} 天。两只黑匣子在门前的雪地里碎成了一地电路板。`,
        `这是你的第 ${n} 次。你决定这是最后一次——不管门开不开，不管还能不能回去。`,
        '频道里有个锚点问你疯了没有。你没回。',
        '后来门开了，你没有急着进去。你在门外搭了个棚，帮人修车。',
      ),
    },
    queue: {
      grade: 'A',
      text: join(
        `第 ${run.day} 天。你在门外排了十一天的队。`,
        '第十二天早上，门开了一道缝，放进去两百个人。你是第一百九十七个。',
        '进门以前你回头看了一眼。队伍还很长。',
      ),
    },
  };
  const b = bodies[e] || bodies.queue;
  const key = STORY_ENDING_IDS.includes(e) ? e : 'queue';
  const def = ENDINGS_CATALOG.find((x) => x.id === `end_story_${key}`) || { id: `end_story_${key}`, title: '排队的人' };
  const mode = e === 'spring' ? 'back' : e === 'inside' ? 'apart' : 'in';
  const epi = [...crewEpilogue(run, mode), grudgeEpilogue(run), vowEnd].filter(Boolean);
  return { id: def.id, title: def.title, grade: b.grade, desc: b.text, epilogue: epi };
}

/** 死亡结局后面补一句和主线相关的话。 */
export function storyDeathNote(run) {
  const f = run.worldFlags || {};
  if (run.arcProgress?.arc_main === undefined) return '';
  if (f.m_family === 'aboard' && f.m_side_done !== 'family_stayed') return '黑匣子亮起来之前，你最后听见的是豆豆在后座叫你的声音。下一次，你会早一点到北郊货运站。';
  if (f.m_bridge === 'passed') return '你想起冰桥南段那个雪坑里的人。下一次，你会停车。';
  if (f.m_core_data && !f.m_evidence) return '冷核的日志还在黑匣子里。下一次，你会把它带到门口。';
  return '黑匣子在你断气前亮了一下。七天前的出租屋里，暖气片还烫手。';
}

/** 死亡时记下这一次死在哪，下一局序章里会想起来。车名只写车型大类，不写品牌。 */
export function deathRecord(run) {
  const z = HIGHWAY_ZONES.find((x) => run.km >= x.kmStart && run.km < x.kmEnd) || HIGHWAY_ZONES[HIGHWAY_ZONES.length - 1];
  const car = byCar(run, { two: '电动车', trike: '三轮车', small: '车', big: '大车' });
  return { km: run.km || 0, day: run.day || 8, zone: run.phase === 'prep' ? '城里' : z.short, car };
}
