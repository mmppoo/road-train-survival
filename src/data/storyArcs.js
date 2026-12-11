// 《这车我改定了》v4.0 非孤立事件核心：6 条跨阶段连贯故事链（世界状态机 + 前后因果记忆 + 4 大势力声望检定）
// 每一条故事链均由 2~4 幕组成，横跨「前 7 天 → 第一至第五战区 → 终局」，后续事件会真实记住你前面救了谁、得罪了谁、帮了哪个势力！

import { SCENE_ASSETS, MONSTER_FACTIONS } from './catalog.js?v=111';

function addRep(s, factionId, delta) {
  if (!s.rep) s.rep = { caravan: 0, military: 0, survivor: 0, syndicate: 0 };
  s.rep[factionId] = Math.max(-100, Math.min(100, (s.rep[factionId] || 0) + delta));
}

// ==========================================
// 故事链调度器：根据里程、世界状态标记、车组专家与跨世次数，精准触发下一幕连贯剧情
// ==========================================
export function getNextStoryArcEvent(run, meta) {
  const wf = run.worldFlags || {};
  const ap = run.arcProgress || {};
  const km = run.km || 0;

  // 1) 主线长链 A：气象武器阴谋（4 幕）
  if ((ap.arc_meteor || 0) < 1 && km >= 95) {
    return buildMeteorStage1();
  }
  if ((ap.arc_meteor || 0) === 1 && km >= 240) {
    return buildMeteorStage2(run);
  }
  if ((ap.arc_meteor || 0) === 2 && km >= 650) {
    return buildMeteorStage3(run);
  }
  if ((ap.arc_meteor || 0) === 3 && wf.meteor_truth_taken && km >= 885) {
    return buildMeteorStage4(run);
  }

  // 2) 情感长链 B：老周与女儿小禾寻亲（3 幕，依赖前七天招老周）
  const hasZhou = run.crew?.some((c) => c.id === 'zhou');
  if (hasZhou && (ap.arc_zhou || 0) < 2 && km >= 270) {
    return buildZhouStage2(run);
  }
  if (hasZhou && wf.xiaohe_saved && (ap.arc_zhou || 0) === 2 && km >= 690) {
    return buildZhouStage3();
  }

  // 3) 复仇长链 C：前任林薇薇 & 富二代周豪终局崩坏（3 幕，记住第8天放逐还是收编！）
  if ((ap.arc_grudge || 0) < 3 && (wf.ex_abandoned || wf.ex_slave || wf.grudge_ex) && km >= 440) {
    return buildGrudgeStage3(run);
  }

  // 4) 科研长链 D：极寒变异起源与共生/净化抉择（3 幕）
  if ((ap.arc_bio || 0) < 1 && km >= 115) {
    return buildBioStage1();
  }
  if ((ap.arc_bio || 0) === 1 && km >= 490) {
    return buildBioStage2(run);
  }
  if ((ap.arc_bio || 0) === 2 && km >= 835) {
    return buildBioStage3(run);
  }

  // 5) 势力长链 E：北方商盟 × 旧世军工 × 黑市财团冰原博弈（3 幕）
  if ((ap.arc_faction || 0) < 1 && km >= 155) {
    return buildFactionStage1(run);
  }
  if ((ap.arc_faction || 0) === 1 && km >= 540) {
    return buildFactionStage2(run);
  }
  if ((ap.arc_faction || 0) === 2 && km >= 775) {
    return buildFactionStage3(run);
  }

  // 6) 轮回长链 F：跨世黑匣遗产密室（2 幕，第 2 世及以上触发！）
  if ((meta?.runs || 0) >= 1) {
    if ((ap.arc_loop || 0) < 1 && km >= 210) {
      return buildLoopStage1(meta);
    }
    if ((ap.arc_loop || 0) === 1 && wf.loop_vault_coord && km >= 610) {
      return buildLoopStage2(run, meta);
    }
  }

  // 7) 终章长链 G：零号方舟撤离协议（3 幕，连通副本「零号方舟遗迹」与全球短波真相！）
  if ((ap.arc_arkzero || 0) < 1 && km >= 55) {
    return buildArkZeroStage1();
  }
  if ((ap.arc_arkzero || 0) === 1 && km >= 415) {
    return buildArkZeroStage2(run);
  }
  if ((ap.arc_arkzero || 0) === 2 && km >= 855) {
    return buildArkZeroStage3(run);
  }

  // 8) 暗网长链 H：黑市鸦爷走私帝国契约（3 幕，连通黑市声望、拍卖会与暗网金库！）
  if ((ap.arc_smuggler || 0) < 1 && km >= 200) {
    return buildSmugglerStage1();
  }
  if ((ap.arc_smuggler || 0) === 1 && km >= 515) {
    return buildSmugglerStage2(run);
  }
  if ((ap.arc_smuggler || 0) === 2 && km >= 725) {
    return buildSmugglerStage3(run);
  }

  return null;
}

// ==========================================
// 故事链 A：气象武器阴谋（4 幕）
// ==========================================
function buildMeteorStage1() {
  return {
    id: 'arc_meteor_s1',
    isStoryArc: true,
    arcId: 'arc_meteor',
    title: '【主线 1/4】废弃气象观测站的异常脉冲',
    speaker: '第一战区 · 异常冷核信号源',
    banner: SCENE_ASSETS.zoneCity,
    text: '路过一座半塌的郊区气象雷达站，仪表盘竟然在全城断电后依旧发出微弱的加密脉冲！屏幕上滚动着“北极冷核工程 · 人工诱导降温阶段 II”的字样——这场灭世寒潮根本不是天灾！',
    choices: [
      {
        label: '冒寒拆下核心存储盘，把冷核频段写入车载电脑（追踪真相！）',
        tag: '推进主线 · 军工残部 +12',
        effect: (s) => {
          s.worldFlags.meteor_trace = true;
          s.arcProgress.arc_meteor = 1;
          addRep(s, 'military', 12);
          s.techChips = (s.techChips || 0) + 1;
          s.morale = Math.min(100, s.morale + 6);
          return '你拆下冷核频段数据盘，屏幕瞬间标记出第二战区一辆失联的科研押运车坐标！【主线 1/4 完成】军工芯片 +1，旧世军工声望 +12！';
        },
      },
      {
        label: '把数据副本加密发给黑市频道换赏金，同时留一份备份',
        tag: '双线获利 · 黑市财团 +15',
        effect: (s) => {
          s.worldFlags.meteor_trace = true;
          s.arcProgress.arc_meteor = 1;
          addRep(s, 'syndicate', 15);
          s.goldLoot += 2;
          return '黑市神秘买家秒打 2 块黄金封口费，你暗中留好了冷核频段副本！【主线 1/4 完成】黄金 +2，黑市财团声望 +15！';
        },
      },
    ],
  };
}

function buildMeteorStage2(run) {
  const hasEdge = run.worldFlags?.meteor_trace || run.crew?.some((c) => c.id === 'shenqiu');
  return {
    id: 'arc_meteor_s2',
    isStoryArc: true,
    arcId: 'arc_meteor',
    faction: 'mech',
    enemyPower: 132,
    title: '【主线 2/4】冰桥截获「北极冷核」科研押运车',
    speaker: '第二战区 · 加密押运装甲车 × 自动炮蛛',
    banner: SCENE_ASSETS.monMech,
    text: '正如第一幕线索所示！一辆印着机密代号的纯白防弹科研押运车陷在跨江冰桥雪堆里，两台失控军工防卫机甲正死守着车门里的气象塔解密磁盘！',
    choices: [
      ...(hasEdge ? [{
        label: '【前置线索联动】发射冷核频段识别码让机甲进入休眠，零伤夺走磁盘！',
        tag: '因果完美破解 · 零伤爆芯片',
        effect: (s) => {
          s.worldFlags.coldcore_freq = true;
          s.arcProgress.arc_meteor = 2;
          s.intel.add('tower_9901');
          s.techChips = (s.techChips || 0) + 3;
          s.fuel += 24;
          addRep(s, 'military', 15);
          return '识别码生效！两台暴走机甲红灯转绿瞬间停机！你零伤拿走完整【气象塔解密磁盘】与门禁密钥 9901！【主线 2/4 完美完成】军工芯片 +3、柴油 +24L、军工声望 +15！';
        },
      }] : []),
      {
        label: '正面强攻摧毁防卫机甲，强撬押运车夺取解密磁盘（敌战力 132）',
        tag: '机械系硬仗',
        combatNeed: 132,
        faction: 'mech',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 132, '冷核押运防卫机甲', { faction: 'mech' });
          s.arcProgress.arc_meteor = 2;
          if (win.won) {
            s.worldFlags.coldcore_freq = true;
            s.intel.add('tower_9901');
            s.techChips = (s.techChips || 0) + 3;
            s.scrap += 26;
            return `${win.log}\n强撬防弹门拿到【气象塔解密磁盘】与密钥 9901！【主线 2/4 完成】军工芯片 +3、废铁 +26！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n你在撤离前拼死抢到残破密钥 9901，车甲 -${win.dmg}。`;
        },
      },
    ],
  };
}

function buildMeteorStage3(run) {
  const hasFullKey = run.worldFlags?.coldcore_freq || run.intel?.has('tower_9901');
  return {
    id: 'arc_meteor_s3',
    isStoryArc: true,
    arcId: 'arc_meteor',
    faction: 'eldritch',
    enemyPower: 255,
    title: '【主线 3/4】血雾深处 · 极寒气象武器实验塔',
    speaker: '第四战区 · 暗红高塔 · 幕后真相核心',
    banner: SCENE_ASSETS.zoneBlood,
    text: '冲破暗红血雾，一座直插云霄的旧世气象诱导塔轰鸣矗立！正是它持续抽取赤道外围热量制造零下七十度永冻！主控室里保存着幕后元凶名单与高空轨道武器接口！',
    choices: [
      ...(hasFullKey ? [{
        label: '【双幕闭环】插入解密磁盘接管高塔，带走铁证并绑定【极夜轨道炮支援】！',
        tag: '真结局铁证 + 永久战力 +55',
        effect: (s) => {
          s.hasWeatherTruth = true;
          s.worldFlags.meteor_truth_taken = true;
          s.worldFlags.orbital_support = true;
          s.arcProgress.arc_meteor = 3;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 55;
          s.blackboxKeys += 1;
          addRep(s, 'military', 25);
          addRep(s, 'survivor', 20);
          return '高塔主控屏全线变绿！你下载了全部气象武器铁证，并将高空轨道微波束绑定到车载雷达！【主线 3/4 封神】本世永久战力 +55、【绝密黑盒 +1】、军工与幸存者声望大涨！（注意：幕后黑手必会在第五战区截杀你！）';
        },
      }] : []),
      {
        label: '顶着血雾守卫强行爆破主控门抢走罪证黑匣！（敌战力 255）',
        tag: '血雾死战',
        combatNeed: 255,
        faction: 'eldritch',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 255, '实验塔寒渊守卫群', { faction: 'eldritch', isBoss: true });
          s.arcProgress.arc_meteor = 3;
          if (win.won) {
            s.hasWeatherTruth = true;
            s.worldFlags.meteor_truth_taken = true;
            s.blackboxKeys += 1;
            s.bioCrystals = (s.bioCrystals || 0) + 4;
            return `${win.log}\n冲进核心机房抢出全部罪证硬盘！【主线 3/4 完成】解锁真结局条件、【绝密黑盒 +1】、变异晶核 +4！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n守卫太过恐怖，被迫带伤撤离，车甲 -${win.dmg}。`;
        },
      },
    ],
  };
}

function buildMeteorStage4(run) {
  const hasOrbital = !!run.worldFlags?.orbital_support;
  const enemyPow = hasOrbital ? 280 : 350;
  return {
    id: 'arc_meteor_s4',
    isStoryArc: true,
    isBoss: true,
    arcId: 'arc_meteor',
    faction: 'human',
    enemyPower: enemyPow,
    title: '【主线终幕 4/4】赤道门前 · 方舟议会黑手套截杀队',
    speaker: '第五战区 · 绝密刺杀装甲团',
    banner: SCENE_ASSETS.monBoss,
    text: '距离赤道方舟巨门不足百公里，一支没有任何徽章的纯黑特种装甲车团封死了峡谷！电台里传来阴冷的贵族声音：“交出气象塔硬盘，赏你半座方舟执政权；否则你连明天太阳都见不到！”',
    choices: [
      {
        label: hasOrbital
          ? `呼叫【极夜轨道炮支援】削弱敌阵，全火轰碎灭口刺杀队！（敌战力降至 ${enemyPow}）`
          : `誓死护送真相！正面碾碎灭口刺杀队！（敌战力 ${enemyPow}）`,
        tag: '主线终幕决战 · 史诗奖励',
        combatNeed: enemyPow,
        faction: 'human',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, enemyPow, '方舟议会黑手套刺杀团', { faction: 'human', isBoss: true });
          s.arcProgress.arc_meteor = 4;
          if (win.won) {
            s.worldFlags.meteor_arc_done = true;
            s.goldLoot += 8;
            s.techChips = (s.techChips || 0) + 4;
            s.blackboxKeys += 1;
            s.supplyKeys += 2;
            s.morale = 100;
            addRep(s, 'survivor', 30);
            addRep(s, 'military', 25);
            return `${win.log}\n黑手套特种车团全军覆没！你向整个赤道方舟公共频道提前广播了罪证，全城欢呼如雷！【主线 4/4 彻底通关】黄金 +8、芯片 +4、绝密黑盒 +1、空投钥匙 +2！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n敌方特种兵火力极狠，你死死护住硬盘强行冲出包围圈，车甲 -${win.dmg}！`;
        },
      },
      {
        label: '假装交出空壳硬盘，趁对方验货瞬间丢烟雾弹强冲突围（耗 18L 油）',
        tag: '智取突围',
        check: (s) => s.fuel >= 18,
        failText: '柴油不足 18L',
        effect: (s) => {
          s.fuel -= 18;
          s.arcProgress.arc_meteor = 4;
          s.worldFlags.meteor_arc_done = true;
          s.km += 25;
          return '你丢出假硬盘引爆烟雾，全油门冲出封锁峡谷，真相铁证完好无损！【主线 4/4 完成】推进 +25km，柴油 -18L！';
        },
      },
    ],
  };
}

// ==========================================
// 故事链 B：老周与女儿小禾寻亲（3 幕）
// ==========================================
function buildZhouStage2(run) {
  const repGood = (run.rep?.survivor || 0) >= 20;
  return {
    id: 'arc_zhou_s2',
    isStoryArc: true,
    arcId: 'arc_zhou',
    faction: 'human',
    enemyPower: 112,
    title: '【老周羁绊 2/3】冰桥妇幼避难站 · 血战救小禾',
    speaker: '第二战区 · 老周眼眶发红握紧扳手',
    banner: SCENE_ASSETS.evRaider,
    text: '老周猛地指着桥头一栋冒黑烟的社区医院喊道：“就是这儿！我闺女小禾发烧被转移到这儿的地下室！外面那伙掠夺者正在砸防盗门！”',
    choices: [
      ...(repGood ? [{
        label: '【幸存者声望联动】拉响自由幸存者救援信号，里应外合无伤救出小禾！',
        tag: '声望≥20免战 · 老周满好感',
        effect: (s) => {
          s.worldFlags.xiaohe_saved = true;
          s.arcProgress.arc_zhou = 2;
          const z = s.crew.find((c) => c.id === 'zhou');
          if (z) z.bond = 100;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 24;
          s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 35;
          s.morale = 100;
          addRep(s, 'survivor', 20);
          return '医院里的幸存者认出你的车徽，从二楼丢下燃烧瓶逼退匪徒！老周紧紧抱住小禾泣不成声，发誓拼命给你把车焊成移动堡垒！【羁绊 2/3 完成】老周好感满值 100，永久战力 +24、护甲上限 +35！';
        },
      }] : []),
      {
        label: '一脚油门撞飞匪徒路障，杀进医院把小禾接上车！（敌战力 112）',
        tag: '铁血营救 · 老周满好感',
        combatNeed: 112,
        faction: 'human',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 112, '医院外围掠夺者小队', { faction: 'human' });
          if (win.won) {
            s.worldFlags.xiaohe_saved = true;
            s.arcProgress.arc_zhou = 2;
            const z = s.crew.find((c) => c.id === 'zhou');
            if (z) z.bond = 100;
            s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 24;
            s.shopBuffs.maxArmor = (s.shopBuffs.maxArmor || 0) + 35;
            s.morale = 100;
            addRep(s, 'survivor', 20);
            return `${win.log}\n小禾平安扑进老周怀里！老周当场连夜替全车加焊双层大梁！【羁绊 2/3 完成】老周好感 100，永久战力 +24、护甲上限 +35！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          s.arcProgress.arc_zhou = 2;
          return `${win.log}\n激战中险些失守，好在老周趁乱从后窗把小禾背上了车！车甲 -${win.dmg}。`;
        },
      },
    ],
  };
}

function buildZhouStage3() {
  return {
    id: 'arc_zhou_s3',
    isStoryArc: true,
    arcId: 'arc_zhou',
    title: '【老周羁绊终幕 3/3】小禾的密钥卡 · 隐藏地下重工车库',
    speaker: '第四战区 · 覆雪隧道暗门',
    banner: SCENE_ASSETS.prepGarage,
    text: '路过一处极寒军工暗门，小禾突然举起脖子上妈妈生前留下的旧工牌：“爸！那个标志和我妈妈的厂牌一模一样！”老周刷卡一试，尘封的军工绝密改装库缓缓升起！',
    choices: [
      {
        label: '将车开进恒温车库全车满甲精修，并打包全部军工芯片与空投钥匙！',
        tag: '老周羁绊终幕大圆满',
        effect: (s) => {
          s.arcProgress.arc_zhou = 3;
          s.worldFlags.zhou_arc_done = true;
          s.scrap += 65;
          s.techChips = (s.techChips || 0) + 3;
          s.supplyKeys += 2;
          s.armor += 140;
          s.morale = 100;
          return '车库里竟备着顶级军工芯片、满架特种钢和两把空投钥匙！老周父女平安团圆，全队士气爆棚！【老周羁绊 3/3 完美收官】废铁 +65、军工芯片 +3、空投钥匙 +2、大幅修甲！';
        },
      },
    ],
  };
}

// ==========================================
// 故事链 C：前任林薇薇与富二代周豪终局崩坏（3 幕）
// ==========================================
function buildGrudgeStage3(run) {
  const isSlave = !!run.worldFlags?.ex_slave;
  return {
    id: 'arc_grudge_s3',
    isStoryArc: true,
    arcId: 'arc_grudge',
    faction: 'human',
    enemyPower: 165,
    title: isSlave
      ? '【复仇终幕 3/3】酸雨废墟 · 林薇薇戴罪献出周豪油库密码'
      : '【复仇终幕 3/3】酸雨高架 · 林薇薇联手周豪设伏复仇！',
    speaker: '第三战区 · 因果清算时刻',
    banner: SCENE_ASSETS.evRaider,
    text: isSlave
      ? '前方酸雨区盘踞着富二代周豪的奢华掠夺车团！一直在你后厢洗碗干活的林薇薇忽然红着眼眶递来一张纸条：“周豪的备用油库密码是我前几天偷听到的，只要引爆它，他整支车队就废了……求你别赶我下车！”'
      : '酸雨浓雾突然冲出三台涂着炫彩漆的武装豪车！扩音器里传来林薇薇歇斯底里的尖叫与周豪的狂笑：“那天断电夜你溅我一身黑雪，今天我跟周少把你连人带车全拆了喂雪熊！”',
    choices: isSlave ? [
      {
        label: '【因果回报】按下引爆频率炸穿周豪油库！零伤全歼周豪车团！',
        tag: '当初收编的隐藏暗线回报',
        effect: (s) => {
          s.arcProgress.arc_grudge = 3;
          s.worldFlags.grudge_arc_done = true;
          s.grudges.forEach((g) => { if (g.name.includes('林薇薇') || g.name.includes('周豪')) g.cleared = true; });
          s.fuel += 52;
          s.goldLoot += 5;
          s.supplyKeys += 2;
          s.morale = 100;
          return '轰隆巨响震碎酸雨云层！周豪车队还没来得及还手就被自家油库掀翻！你收编全部战利品，前世今生恩怨一笔勾销！【复仇链 3/3 完结】柴油 +52L、黄金 +5、空投钥匙 +2！';
        },
      },
    ] : [
      {
        label: '正愁找不到这对狗男女！全火齐开将周豪车团碾成废铁！（敌战力 165）',
        tag: '终极打脸清算 · 爆绝密黑盒',
        combatNeed: 165,
        faction: 'human',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 165, '周豪 & 林薇薇复仇车团', { faction: 'human', isBoss: true });
          s.arcProgress.arc_grudge = 3;
          if (win.won) {
            s.worldFlags.grudge_arc_done = true;
            s.grudges.forEach((g) => { if (g.name.includes('林薇薇') || g.name.includes('周豪')) g.cleared = true; });
            s.goldLoot += 7;
            s.scrap += 45;
            s.supplyKeys += 2;
            s.blackboxKeys += 1;
            s.morale = 100;
            return `${win.log}\n周豪的武装豪车被你撞成两截，林薇薇跪在酸雪里彻底崩溃！你带走他们搜刮来的全部黄金与绝密黑盒！【复仇链 3/3 完美清算】黄金 +7、废铁 +45、空投钥匙 +2、绝密黑盒 +1！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n周豪竟雇了一批重火佣兵，你硬吃一轮炮火冲出包围，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '亮出黑市财团交情或抛金条挑拨周豪手下叛变（需黄金 3）',
        tag: '智破伏击',
        check: (s) => (s.goldLoot || 0) >= 3,
        failText: '黄金不足 3',
        effect: (s) => {
          s.goldLoot -= 3;
          s.arcProgress.arc_grudge = 3;
          s.worldFlags.grudge_arc_done = true;
          s.scrap += 35;
          s.fuel += 30;
          return '你当场向周豪手下抛洒金条喊价收买，穷疯的佣兵瞬间反水绑了周豪和林薇薇！【复仇链 3/3 完结】柴油 +30L、废铁 +35！';
        },
      },
    ],
  };
}

// ==========================================
// 故事链 D：极寒变异起源与共生/净化抉择（3 幕）
// ==========================================
function buildBioStage1() {
  return {
    id: 'arc_bio_s1',
    isStoryArc: true,
    arcId: 'arc_bio',
    title: '【变异起源 1/3】冰缝里跳动的荧光活体晶核',
    speaker: '第一战区 · 异常极寒冰裂',
    banner: SCENE_ASSETS.shopBio,
    text: '一只变异冰狼死在路边，胸口竟嵌着一枚像心脏般微微脉动的湛蓝活体晶核！它散发出的生物热能连零下五十度的冰雪都能融化。',
    choices: [
      {
        label: '用铅盒封存带走研究——这或许是人类在极寒进化的钥匙',
        tag: '共生路线 · 变异晶核 +3',
        effect: (s) => {
          s.worldFlags.bio_sample = true;
          s.arcProgress.arc_bio = 1;
          s.bioCrystals = (s.bioCrystals || 0) + 3;
          return '你小心翼翼将活体晶核封进恒温铅盒，车载生物传感器持续记录着它的奇异波长。【变异链 1/3 完成】变异晶核 +3！';
        },
      },
      {
        label: '立刻浇柴油烧毁净化，绝不把未知异变怪物带进车厢！',
        tag: '净化路线 · 军工残部 +15',
        effect: (s) => {
          s.worldFlags.bio_purged = true;
          s.arcProgress.arc_bio = 1;
          addRep(s, 'military', 15);
          s.items.it_thermite = (s.items.it_thermite || 0) + 2;
          return '烈焰将活体晶核烧成白灰，路过的军工巡逻侦察兵对你的果断竖起大拇指，留给你两枚【铝热燃烧弹 ×2】！军工声望 +15！';
        },
      },
    ],
  };
}

function buildBioStage2(run) {
  const isSymb = !!run.worldFlags?.bio_sample;
  return {
    id: 'arc_bio_s2',
    isStoryArc: true,
    arcId: 'arc_bio',
    title: isSymb
      ? '【变异起源 2/3】酸雨冷库 · 林博士的极寒共生融合'
      : '【变异起源 2/3】酸雨前哨 · 军工净化部队嘉奖',
    speaker: '第三战区 · 因果分歧展开',
    banner: SCENE_ASSETS.shopBio,
    text: isSymb
      ? '躲在酸雨地下冷库的基因学者林博士一眼认出你铅盒里的活体晶核！他激动地发抖：“有了这枚纯净母核，我能提炼出不失理智的【极寒共生血清】，让你全员适应零下七十度还能感应巨兽！”'
      : '军工残部的重装净化分队在酸雨区认出了你的车牌：“听说你在第一战区亲手焚毁了母核？干得漂亮！拿着这套最新军工热能净化套件，去终结极夜的霜骨巨兽吧！”',
    choices: isSymb ? [
      {
        label: '【共生路线】注入提炼完成的极寒共生血清！',
        tag: '永久战力 +36 / 保暖 +22',
        effect: (s) => {
          s.worldFlags.bio_symbiote = true;
          s.arcProgress.arc_bio = 2;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 36;
          s.shopBuffs.warmth = (s.shopBuffs.warmth || 0) + 22;
          s.bioCrystals = (s.bioCrystals || 0) + 3;
          return '淡蓝暖流瞬间涌遍全身，零下六十度的寒风拂面竟如春风！你隐约能听懂冻土深处巨兽的低鸣。【变异链 2/3 共生完成】永久战力 +36、保暖 +22、变异晶核 +3！';
        },
      },
    ] : [
      {
        label: '【净化路线】接收军工残部的热能净化套件与核心芯片！',
        tag: '军工芯片 +3 / 燃烧弹 ×2 / 战力 +28',
        effect: (s) => {
          s.worldFlags.bio_purifier = true;
          s.arcProgress.arc_bio = 2;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 28;
          s.techChips = (s.techChips || 0) + 3;
          s.items.it_thermite = (s.items.it_thermite || 0) + 2;
          addRep(s, 'military', 20);
          return '军工技师为你全车加装热能增幅模块！【变异链 2/3 净化完成】永久战力 +28、军工芯片 +3、铝热燃烧弹 ×2、军工声望 +20！';
        },
      },
    ],
  };
}

function buildBioStage3(run) {
  const isSymb = !!run.worldFlags?.bio_symbiote;
  return {
    id: 'arc_bio_s3',
    isStoryArc: true,
    isBoss: true,
    arcId: 'arc_bio',
    faction: 'mutant',
    enemyPower: 310,
    title: '【变异起源终幕 3/3】极夜冻土 · 远古霜骨巨兽王挡道',
    speaker: '第五战区 · 四十米高冰晶巨兽',
    banner: SCENE_ASSETS.monMutant,
    text: '大地剧烈震颤！整片极夜冻土的真正霸主——背负冰川尖刺的远古霜骨巨兽王从雪崖缓缓站起，死死盯着你的车头灯光！',
    choices: [
      ...(isSymb ? [{
        label: '【共生路线终极回响】释放极寒共生频率，驯服巨兽王为你踏平前方五十公里冰墙！',
        tag: '零伤驯服 · 推进 +55km + 绝密黑盒',
        effect: (s) => {
          s.arcProgress.arc_bio = 3;
          s.worldFlags.bio_arc_done = true;
          s.km += 55;
          s.bioCrystals = (s.bioCrystals || 0) + 6;
          s.blackboxKeys += 1;
          s.morale = 100;
          return '霜骨巨兽王低头轻触你的车头保险杠，随即发出震天咆哮替你撞碎整整五十五公里冰障，并献上背脊掉落的纯净晶簇！【变异链 3/3 共生大圆满】推进 +55km、变异晶核 +6、绝密黑盒 +1！';
        },
      }] : []),
      {
        label: '全火轰杀！用钢铁与烈焰彻底终结极夜霜骨巨兽王！（敌战力 310）',
        tag: '巨兽史诗决战',
        combatNeed: 310,
        faction: 'mutant',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 310, '极夜远古霜骨巨兽王', { faction: 'mutant', isBoss: true });
          s.arcProgress.arc_bio = 3;
          if (win.won) {
            s.worldFlags.bio_arc_done = true;
            s.bioCrystals = (s.bioCrystals || 0) + 6;
            s.techChips = (s.techChips || 0) + 3;
            s.goldLoot += 6;
            s.blackboxKeys += 1;
            addRep(s, 'military', 25);
            return `${win.log}\n四十米巨兽轰然倒塌，化作满地晶核宝库！【变异链 3/3 净化完结】变异晶核 +6、军工芯片 +3、黄金 +6、绝密黑盒 +1！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n巨兽挥爪砸碎半边侧甲，你全速甩尾逃离冰谷，车甲 -${win.dmg}。`;
        },
      },
    ],
  };
}

// ==========================================
// 故事链 E：北方商盟 × 旧世军工 × 黑市财团势力博弈（3 幕）
// ==========================================
function buildFactionStage1() {
  return {
    id: 'arc_faction_s1',
    isStoryArc: true,
    arcId: 'arc_faction',
    faction: 'human',
    enemyPower: 78,
    title: '【势力风云 1/3】北方铁道商盟雪原遇袭',
    speaker: '第一战区边境 · 商盟重型补给大篷车',
    banner: SCENE_ASSETS.shopCaravan,
    text: '北方铁道商盟的一支货车编队被黑市蒙面劫匪逼入雪沟，商队大掌柜在公共频道狂喊：“哪位英雄出手救场，商盟奉上金徽章，以后全废土五大商店一律给你打折！”',
    choices: [
      {
        label: '拔刀相助！轰散劫匪护送铁道商盟脱险（敌战力 78）',
        tag: '铁道商盟 +30 · 自由幸存者 +15',
        combatNeed: 78,
        faction: 'human',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 78, '黑市蒙面劫镖车队', { faction: 'human' });
          s.arcProgress.arc_faction = 1;
          if (win.won) {
            addRep(s, 'caravan', 30);
            addRep(s, 'survivor', 15);
            s.goldLoot += 3;
            s.fuel += 22;
            return `${win.log}\n商盟大掌柜双手奉上【北方铁道商盟金徽】！废土五大商店即刻享受 8 折特权！【势力 1/3 完成】铁道商盟 +30、幸存者 +15、黄金 +3、柴油 +22L！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          addRep(s, 'caravan', 12);
          return `${win.log}\n虽未全歼匪帮但也替商队拖足了撤离时间，车甲 -${win.dmg}，商盟声望 +12。`;
        },
      },
      {
        label: '跟黑市财团做笔大买卖：联手截走这批商盟紧俏柴油与黄金！',
        tag: '黑市财团 +30 · 商盟 -20 · 暴富',
        effect: (s) => {
          s.arcProgress.arc_faction = 1;
          addRep(s, 'syndicate', 30);
          addRep(s, 'caravan', -20);
          s.fuel += 38;
          s.goldLoot += 5;
          s.tyrantScore = (s.tyrantScore || 0) + 1;
          return '黑市财团大佬赏你一枚暗金令牌，从此黑市拍卖免押金且典当行暴涨汇率！【势力 1/3 完成】黑市财团 +30、柴油 +38L、黄金 +5！';
        },
      },
    ],
  };
}

function buildFactionStage2() {
  return {
    id: 'arc_faction_s2',
    isStoryArc: true,
    arcId: 'arc_faction',
    title: '【势力风云 2/3】坠落轨道导航核心 · 三方竞价争夺',
    speaker: '第三战区 · 三大势力同时现身',
    banner: SCENE_ASSETS.monMech,
    text: '你在废墟里挖出一枚完好的旧世赤道导航主控核，消息瞬间惊动了旧世军工残部、北方铁道商盟和血雾黑市财团，三方车队同时堵在路口开出天价！',
    choices: [
      {
        label: '移交给【旧世军工残部】——换取重火改装与军工芯片',
        tag: '军工残部 +32 · 芯片 +3 · 永久战力 +22',
        effect: (s) => {
          s.arcProgress.arc_faction = 2;
          addRep(s, 'military', 32);
          s.techChips = (s.techChips || 0) + 3;
          s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 22;
          return '军工指挥官行了个标准军礼，当场替你升级火控系统！【势力 2/3 完成】军工声望 +32、芯片 +3、永久战力 +22！';
        },
      },
      {
        label: '卖给【北方铁道商盟】——换取巨额黄金与离岸信托凭证',
        tag: '铁道商盟 +32 · 信托 +¥40,000 · 黄金 +5',
        effect: (s) => {
          s.arcProgress.arc_faction = 2;
          addRep(s, 'caravan', 32);
          s.goldLoot += 5;
          s.pendingVaultDeposit = (s.pendingVaultDeposit || 0) + 40000;
          s.fuel += 30;
          return '商盟直接签发跨世离岸黄金信托凭证！【势力 2/3 完成】商盟声望 +32、托管信托 +¥40,000、黄金 +5、柴油 +30L！';
        },
      },
      {
        label: '交给【血雾黑市财团】——换取绝密黑盒与暗黑基因晶核',
        tag: '黑市财团 +32 · 绝密黑盒 +1 · 晶核 +4',
        effect: (s) => {
          s.arcProgress.arc_faction = 2;
          addRep(s, 'syndicate', 32);
          s.blackboxKeys += 1;
          s.bioCrystals = (s.bioCrystals || 0) + 4;
          s.goldLoot += 3;
          return '黑市大佬笑得合不拢嘴，亲手奉上一只未拆封的【绝密黑盒】！【势力 2/3 完成】黑市声望 +32、绝密黑盒 +1、晶核 +4！';
        },
      },
    ],
  };
}

function buildFactionStage3(run) {
  const rep = run.rep || {};
  const bestFac = Object.entries(rep).sort((a, b) => b[1] - a[1])[0] || ['survivor', 0];
  const [facId, val] = bestFac;
  const facNames = { caravan: '北方铁道商盟', military: '旧世军工残部', survivor: '冰原自由幸存者', syndicate: '血雾黑市财团' };
  const topName = facNames[facId] || '冰原联盟';

  return {
    id: 'arc_faction_s3',
    isStoryArc: true,
    arcId: 'arc_faction',
    title: `【势力终幕 3/3】赤道前线 · ${topName}旗舰支援会师`,
    speaker: `第四战区边境 · 当前最高声望：${topName} (${val})`,
    banner: SCENE_ASSETS.zoneGate,
    text: `你在极寒公路上的一举一动早已传遍冰原！【${topName}】的先遣旗舰车队主动在赤道走廊外侧拉响欢迎汽笛，宣布全力支援你最后两百公里的冲锋！`,
    choices: [
      {
        label: `接受【${topName}】总动员补给，冲击赤道一号方舟！`,
        tag: '势力终幕史诗加持',
        effect: (s) => {
          s.arcProgress.arc_faction = 3;
          addRep(s, facId, 20);
          s.fuel += 45;
          s.scrap += 45;
          s.armor += 100;
          s.morale = 100;
          s.supplyKeys += 2;
          if (facId === 'military') s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 35;
          else if (facId === 'caravan') s.pendingVaultDeposit = (s.pendingVaultDeposit || 0) + 50000;
          else if (facId === 'syndicate') s.goldLoot += 8;
          else s.shopBuffs.warmth = (s.shopBuffs.warmth || 0) + 25;
          return `在【${topName}】几十台战车护航下，你的车队完成战前终极补给！【势力 3/3 完结】柴油 +45L、废铁 +45、空投钥匙 +2 及专属势力旗舰加成！`;
        },
      },
    ],
  };
}

// ==========================================
// 故事链 F：跨世黑匣遗产密室（2 幕 · 第 2 世及以上触发！）
// ==========================================
function buildLoopStage1(meta) {
  return {
    id: 'arc_loop_s1',
    isStoryArc: true,
    arcId: 'arc_loop',
    title: `【跨世轮回 1/2】第 ${meta.runs + 1} 世黑匣共鸣 · 前世暗记`,
    speaker: '第二战区 · 桥墩内侧熟悉的刻痕',
    banner: SCENE_ASSETS.crateBlackbox,
    text: `车载黑匣子忽然发出尖锐滴鸣！你在跨江大桥涵洞里看到一行歪歪扭扭、却完全属于你自己笔迹的铁钉刻字：“给下一世的我：血雾 610km 处红砖水塔下，我藏了最后的家当。”`,
    choices: [
      {
        label: '将坐标锁定进导航系统，顺手挖走涵洞里留的应急备油',
        tag: '开启 610km 前世密室',
        effect: (s) => {
          s.worldFlags.loop_vault_coord = true;
          s.arcProgress.arc_loop = 1;
          s.fuel += 22;
          s.goldLoot += 2;
          s.morale = Math.min(100, s.morale + 12);
          return '导航已永久标亮 610km 红砖水塔密室坐标！这一世你绝不会重蹈覆辙。柴油 +22L，黄金 +2！';
        },
      },
    ],
  };
}

function buildLoopStage2(run, meta) {
  return {
    id: 'arc_loop_s2',
    isStoryArc: true,
    arcId: 'arc_loop',
    title: `【跨世轮回 2/2】开启第 ${meta.runs} 世自己留下的应急金库`,
    speaker: `第四战区 610km · 红砖水塔地窖（当前灾变 ${run.ascension || 0} 级）`,
    banner: SCENE_ASSETS.evGold,
    text: `按前世留下的坐标掀开积雪铁板，地窖里整整齐齐码着防水箱！箱盖上贴着前世留的字条：“既然走到了第 ${meta.runs + 1} 世，拿着这些芯片和晶核直接冲穿赤道方舟吧——这车，咱们改定了！”`,
    choices: [
      {
        label: '收下前世自己的全部遗赠，全油门冲向终局！',
        tag: '跨世丰厚遗赠',
        effect: (s) => {
          s.arcProgress.arc_loop = 2;
          s.fuel += 42;
          s.scrap += 50;
          s.techChips = (s.techChips || 0) + 2;
          s.bioCrystals = (s.bioCrystals || 0) + 2;
          s.supplyKeys += 1;
          s.goldLoot += 4;
          s.morale = 100;
          return '跨世接力完成！获得前世应急储备：柴油 +42L、废铁 +50、军工芯片 +2、变异晶核 +2、黄金 +4、空投钥匙 +1！';
        },
      },
    ],
  };
}

// ==========================================
// 故事链 G：零号方舟撤离协议（3 幕 · 连通死城列车 → 酸雨解码 → 极夜零号遗迹副本！）
// ==========================================
function buildArkZeroStage1() {
  return {
    id: 'arc_arkzero_s1',
    isStoryArc: true,
    arcId: 'arc_arkzero',
    title: '【零号方舟 1/3】冰封死城脱轨的「零号专列」',
    speaker: '第一战区 55km · 覆雪高铁站台',
    banner: SCENE_ASSETS.zoneCity,
    text: '高架桥下斜插着一列印有「ARK-0 零号撤离专列」涂装的重装甲列车！车头驾驶室早已冻僵，广播仍在循环一段电流嘶鸣：“……一号方舟已被议会篡夺……真正的生存火种与时间黑匣埋在零号遗迹……”',
    choices: [
      {
        label: '攀上列车驾驶室拆下【ARK-0 航行黑匣】，同步写入世界编年史！',
        tag: '推进零号主线 · 芯片+1 柴油+18L',
        effect: (s) => {
          s.worldFlags.arkzero_box = true;
          s.arcProgress.arc_arkzero = 1;
          s.techChips = (s.techChips || 0) + 1;
          s.fuel += 18;
          addRep(s, 'survivor', 10);
          return '你拆下冰冷的 ARK-0 航行黑匣并抽干列车备用副油箱！上面隐约指向酸雨重工区的一座秘密中继站。【零号方舟 1/3 完成】军工芯片 +1、柴油 +18L、幸存者声望 +10！';
        },
      },
      {
        label: '顺手把列车车厢里的应急保温钢板和军用口粮全部搬空',
        tag: '实用主义 · 废铁+24 口粮+6',
        effect: (s) => {
          s.worldFlags.arkzero_box = true;
          s.arcProgress.arc_arkzero = 1;
          s.scrap += 24;
          s.food += 6;
          return '你顺走黑匣子简报的同时把两节车厢的钢板和罐头搬了个精光！【零号方舟 1/3 完成】废铁 +24、口粮 +6！';
        },
      },
    ],
  };
}

function buildArkZeroStage2(run) {
  const hasBox = !!run.worldFlags?.arkzero_box;
  return {
    id: 'arc_arkzero_s2',
    isStoryArc: true,
    arcId: 'arc_arkzero',
    title: '【零号方舟 2/3】酸雨中继站 · 破译零号遗迹深渊坐标',
    speaker: '第三战区 415km · 隐藏地下通信井',
    banner: SCENE_ASSETS.loc_signal_tower || SCENE_ASSETS.signalTower,
    text: '藏在化工废墟地底的旧世中继站电源尚存！终端闪烁着「ARK-0 权限校验」提示——如果在此完成解码，就能彻底定位第五战区的【零号方舟遗迹副本】并联系到旧世留守舰队！',
    choices: [
      {
        label: hasBox ? '【前置黑匣联动】插入 ARK-0 航行黑匣一键解码！全频发送真实坐标！' : '强行接入车载电台破解中继站坐标！',
        tag: hasBox ? '完美联动 · 永久战力+20 + 芯片+2' : '强行破译 · 废铁+20',
        effect: (s) => {
          s.worldFlags.arkzero_coord = true;
          s.arcProgress.arc_arkzero = 2;
          if (hasBox) {
            s.shopBuffs.attack = (s.shopBuffs.attack || 0) + 20;
            s.techChips = (s.techChips || 0) + 2;
            s.supplyKeys += 1;
            addRep(s, 'military', 15);
            addRep(s, 'survivor', 15);
            return 'ARK-0 黑匣完美解码！中继站自动向你开放了军工火控补丁，并在地图上标亮了【零号方舟遗迹】坐标！【零号方舟 2/3 完美完成】永久战力 +20、军工芯片 +2、空投钥匙 +1！';
          }
          s.scrap += 20;
          s.techChips = (s.techChips || 0) + 1;
          return '顶着电磁干扰终于抄下零号遗迹大致方位！【零号方舟 2/3 完成】废铁 +20、军工芯片 +1！';
        },
      },
      {
        label: '将零号坐标加密副本高价卖给全球短波频道匿名财团',
        tag: '双线变现 · 黄金+4 黑市+15',
        effect: (s) => {
          s.worldFlags.arkzero_coord = true;
          s.arcProgress.arc_arkzero = 2;
          s.goldLoot += 4;
          addRep(s, 'syndicate', 15);
          return '你留好主坐标，把副本甩给黑市暗网秒入 4 块金条！【零号方舟 2/3 完成】黄金 +4、黑市声望 +15！';
        },
      },
    ],
  };
}

function buildArkZeroStage3(run) {
  const hasCoord = !!run.worldFlags?.arkzero_coord;
  return {
    id: 'arc_arkzero_s3',
    isStoryArc: true,
    arcId: 'arc_arkzero',
    title: '【零号方舟终幕 3/3】极夜火种对接 · 零号留守团宣誓效忠',
    speaker: '第五战区 855km · 零号方舟地下通道入口',
    banner: SCENE_ASSETS.zoneGate,
    text: '穿过零下七十度极夜暴雪，三台尘封多年的白色核动力破冰车齐刷刷亮起远光灯！零号基地最后的留守队长通过短波致敬：“按照 ARK-0 撤离协议，我们等的就是你这样把民用车改造成钢铁巨兽的领航者！”',
    choices: [
      {
        label: '接收零号留守团全部战备遗产，随时踏平【零号方舟遗迹副本】与赤道巨门！',
        tag: '终章史诗加持 · 满甲+黑盒+芯片晶核',
        effect: (s) => {
          s.arcProgress.arc_arkzero = 3;
          s.worldFlags.arkzero_done = true;
          s.fuel += 45;
          s.scrap += 55;
          s.techChips = (s.techChips || 0) + (hasCoord ? 3 : 2);
          s.bioCrystals = (s.bioCrystals || 0) + 2;
          s.blackboxKeys += 1;
          s.armor += 120;
          s.morale = 100;
          addRep(s, 'survivor', 20);
          return '零号留守团将珍藏的军工能源、黑盒密钥与特种钢全部装入你的列车！【零号方舟 3/3 完结】柴油 +45L、废铁 +55、芯片 +3、晶核 +2、绝密黑盒 +1！';
        },
      },
    ],
  };
}

// ==========================================
// 故事链 H：黑市鸦爷走私帝国契约（3 幕 · 连通冰桥运镖 → 酸雨密约 → 血雾金库分红！）
// ==========================================
function buildSmugglerStage1() {
  return {
    id: 'arc_smuggler_s1',
    isStoryArc: true,
    arcId: 'arc_smuggler',
    title: '【暗网契约 1/3】冰桥暗巷 · 鸦爷的加密走私黑箱',
    speaker: '第二战区 200km · 黑市信使雪地摩托',
    banner: SCENE_ASSETS.crateBlackbox,
    text: '一名蒙面黑市信使飙车贴近你的车窗，抛进一只上了铅封的钛合金密箱：“鸦爷点名请你护送这口箱子穿过冰桥送到酸雨区！事成之后不仅给黄金，还拉你进全冰原最高权限的暗网频道！”',
    choices: [
      {
        label: '爽快接单！帮鸦爷把加密黑箱押送到第三战区酸雨黑市',
        tag: '结交鸦爷 · 黄金+2 黑市+15',
        effect: (s) => {
          s.worldFlags.smuggler_deal = true;
          s.arcProgress.arc_smuggler = 1;
          s.goldLoot += 2;
          s.fuel += 14;
          addRep(s, 'syndicate', 15);
          return '信使立刻转来 2 块定金金条和一桶私油：“酸雨黑市见，老板！”【暗网契约 1/3 完成】黄金 +2、柴油 +14L、黑市声望 +15！';
        },
      },
      {
        label: '拒绝替黑市跑腿，直接把黑箱截留拆解（交好旧世军工！）',
        tag: '截胡归军工 · 芯片+2 军工+15',
        effect: (s) => {
          s.worldFlags.smuggler_betrayed = true;
          s.arcProgress.arc_smuggler = 1;
          s.techChips = (s.techChips || 0) + 2;
          s.scrap += 22;
          addRep(s, 'military', 15);
          addRep(s, 'syndicate', -10);
          return '撬开箱子竟是两枚走私军工芯片！你把情报转交旧世军工，但黑市鸦爷记下了这笔账！【暗网契约 1/3 分歧】军工芯片 +2、废铁 +22、军工声望 +15！';
        },
      },
    ],
  };
}

function buildSmugglerStage2(run) {
  const betrayed = !!run.worldFlags?.smuggler_betrayed;
  return {
    id: 'arc_smuggler_s2',
    isStoryArc: true,
    arcId: 'arc_smuggler',
    faction: 'human',
    enemyPower: 185,
    title: betrayed ? '【暗网契约 2/3】酸雨伏击 · 鸦爷雇佣兵拦路讨债！' : '【暗网契约 2/3】酸雨黑市贵宾室 · 鸦爷亲授暗网黑卡',
    speaker: '第三战区 515km · 因果分支结算',
    banner: SCENE_ASSETS.evGold,
    text: betrayed
      ? '刚进酸雨区，黑市鸦爷的武装追债车队便横堵路口：“吞了鸦爷的货还敢过酸雨区？把车皮剥下来抵债！”'
      : '酸雨黑市大本营为你敞开最高级防爆车库！鸦爷亲自端着红酒迎出来：“兄弟守信！这笔货让我赚翻了，不仅给足尾款，还把拍卖会二楼托儿底细和血雾暗网金库密码全交给你！”',
    choices: betrayed ? [
      {
        label: '怕他个锤子！全火轰穿鸦爷追债团反抢他们的运金车！（敌战力 185）',
        tag: '硬刚黑市 · 反抢黄金+5',
        combatNeed: 185,
        faction: 'human',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 185, '鸦爷黑市追债武装团', { faction: 'human' });
          s.arcProgress.arc_smuggler = 2;
          if (win.won) {
            s.worldFlags.smuggler_vault = true;
            s.goldLoot += 5;
            s.scrap += 36;
            s.supplyKeys += 1;
            return `${win.log}\n追债团被打得屁滚尿流，你从领头车里搜出血雾暗网金库地图！【暗网 2/3 完成】黄金 +5、废铁 +36、空投钥匙 +1！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n杀出重围但车身中弹，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '拉响旧世军工频道呼救，借雷震巡逻队名头逼退追债团（免费脱身）',
        tag: '借势脱身 · 军工+8',
        effect: (s) => {
          s.arcProgress.arc_smuggler = 2;
          addRep(s, 'military', 8);
          s.morale = Math.min(100, s.morale + 6);
          return '追债团听见军工重装频道逼近，骂骂咧咧调头撤退！【暗网 2/3 完成】无伤脱身，军工声望 +8！';
        },
      },
    ] : [
      {
        label: '【守信回报】收下尾款黄金、拍卖会托儿密档与血雾暗网金库密钥！',
        tag: '因果丰厚回报 · 黄金+4 + 暗网金库',
        effect: (s) => {
          s.worldFlags.smuggler_vault = true;
          s.arcProgress.arc_smuggler = 2;
          s.goldLoot += 4;
          s.intel.add('auction_scam');
          s.pendingVaultDeposit = (s.pendingVaultDeposit || 0) + 35000;
          addRep(s, 'syndicate', 20);
          return '鸦爷直接替你往跨世离岸信托打了 ¥35,000，并送出 4 块金条与血雾暗网金库密码！【暗网 2/3 完美完成】托管信托 +¥35,000、黄金 +4、永久解锁拍卖托儿情报！';
        },
      },
    ],
  };
}

function buildSmugglerStage3(run) {
  const hasVault = !!run.worldFlags?.smuggler_vault;
  return {
    id: 'arc_smuggler_s3',
    isStoryArc: true,
    arcId: 'arc_smuggler',
    title: '【暗网终幕 3/3】血雾冰窖 · 启封跨世暗网储备金库',
    speaker: '第四战区 725km · 极密地下走私库',
    banner: SCENE_ASSETS.evGold,
    text: hasVault
      ? '凭着前面拿到的暗网金库密钥，你推开血雾悬崖下的伪装雪墙——里面整整齐齐堆满走私黄金、军工弹药和一把绝密黑盒钥匙！'
      : '你在血雾边缘撞见了鸦爷废弃的旧走私点，虽然主金库锁着，外围仍留着不少应急柴油与废铁。',
    choices: [
      {
        label: hasVault ? '满载搬空暗网储备金库，顺手写入下世信托暗账！' : '搜刮外围走私物资继续南下',
        tag: hasVault ? '暗网终幕暴富 · 黑盒+1 黄金+6' : '外围补给 · 柴油+20L 废铁+28',
        effect: (s) => {
          s.arcProgress.arc_smuggler = 3;
          s.worldFlags.smuggler_done = true;
          if (hasVault) {
            s.goldLoot += 6;
            s.blackboxKeys += 1;
            s.fuel += 30;
            s.pendingVaultDeposit = (s.pendingVaultDeposit || 0) + 45000;
            return '跨世暗网金库洗劫一空！【暗网契约 3/3 完结】绝密黑盒 +1、黄金 +6、柴油 +30L、下世托管信托 +¥45,000！';
          }
          s.fuel += 20;
          s.scrap += 28;
          return '外围物资顺利装车！【暗网契约 3/3 完结】柴油 +20L、废铁 +28！';
        },
      },
    ],
  };
}
