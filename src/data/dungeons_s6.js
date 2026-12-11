// 第六战区 · 无尽极夜深渊环带（1000–2000km+）：7 座 100% 独立手写终极深渊团本！
// 包含 4 层最终大结局团本「终焉环带 · 零号创世熔炉」，专为百小时毕业车神打造的巅峰挑战！

import { SCENE_ASSETS } from './catalog.js?v=111';

export const DUNGEONS_S6 = [
  {
    id: 'dng_49', sector: 's6', zoneReq: 1000, recommendedPower: 560, fuelEntry: 18, faction: 'mutant',
    name: '第一环带 · 寒渊永冻冰窟', short: '寒渊永冻冰窟', banner: SCENE_ASSETS.monMutant,
    envEffect: '【绝对零度吐息】冰窟深处温度逼近物理极限，普通金属一碰即脆；装有【柴暖系统】或【重装火焰喷射器】可融开龙息坚冰',
    storyLink: '无尽极夜第1环带专属深渊团本 · 追寻万年霜龙的原始冷晶',
    dropSummary: '变异晶核×10 / 绝密黑盒×2 / 18蓝图 / 135钻',
    clearReward: { bioCrystals: 10, blackboxKeys: 2, bp: 18, permHeat: 12, diamonds: 135 },
    rooms: [
      {
        title: '万载冰裂谷 · 霜龙蜕鳞回廊',
        banner: SCENE_ASSETS.monMutant,
        desc: '千米深的纯蓝冰壁折射出极光，地面铺满如盾牌般厚重的半透明龙鳞，寒气凝成看得见的白河沿着车底流淌。',
        choices: [
          { label: '【喷火联动】全功率开启【重装火焰喷射器】融开坚冰夹层，完整起出冰封万年的原初霜龙晶核！', tag: '需火焰喷射器 · 零伤+晶核×5+永久保暖+8', kind: 'loot', reqUpgrade: 'flamethrower', reward: { bioCrystals: 5, permHeat: 8, scrap: 42 }, armorDmg: 0 },
          { label: '沿龙鳞铺就的天然冰道缓速切入，收集晶化冰髓与探险者遗留物资', tag: '冰道搜刮 · 零伤+晶核×3+药品4', kind: 'loot', reward: { bioCrystals: 3, med: 4 }, armorDmg: 0 },
        ],
      },
      {
        title: '龙巢前厅 · 永冻霜裔守卫群',
        banner: SCENE_ASSETS.monMutant,
        desc: '六头翼展十米、全身宛如蓝宝石雕琢的【寒渊永冻双足冰龙】从洞顶倒挂俯冲，锐利冰爪在车顶划出刺耳火星！',
        choices: [
          { label: '热熔弹幕齐射折断它们的晶翼，剿灭「寒渊永冻双足冰龙」！', tag: '深渊精英(545战) · 爆晶核×6+燃烧弹×2', kind: 'combat', enemyName: '寒渊永冻双足冰龙', faction: 'mutant', power: 545, isBoss: false, reward: { bioCrystals: 6, item: { id: 'it_thermite', qty: 2 }, goldLoot: 4 } },
          { label: '熄火贴冰棱阴影滑行，借冰窟气流回声掩盖行踪溜进主巢', tag: '冰影潜行 · 零伤+晶核×3+废铁34', kind: 'loot', reward: { bioCrystals: 3, scrap: 34 }, armorDmg: 0 },
        ],
      },
      {
        title: '寒渊底心 · 冰渊始祖王殿',
        banner: SCENE_ASSETS.monMutant,
        desc: '盘踞整座地心冰洞的史前霸主【冰渊始祖 · 万年霜龙】缓缓睁开双翼与璀璨冰瞳，吐出的极寒龙息令整片空间瞬间结霜！',
        choices: [
          { label: '以钢铁列车的滚烫引擎硬撼万年寒霜，屠灭「冰渊始祖 · 万年霜龙」！', tag: '深渊 Boss(605战) · 135钻+10晶核+2黑盒', kind: 'combat', enemyName: '冰渊始祖 · 万年霜龙', faction: 'mutant', power: 605, isBoss: true, reward: { bioCrystals: 7, blackboxKeys: 1, scrap: 60 } },
        ],
      },
    ],
  },
  {
    id: 'dng_50', sector: 's6', zoneReq: 1150, recommendedPower: 610, fuelEntry: 18, faction: 'mech',
    name: '第二环带 · 失落自律机械城', short: '失落机械城', banner: SCENE_ASSETS.monMech,
    envEffect: '【零度算力矩阵】全城建筑均为可变形机械魔方，每次选择都会重构巷道；装有【电磁轨炮】或【EMP护盾】可锁死变形节点',
    storyLink: '无尽极夜第2环带专属深渊团本 · 闯入全自动极地智械之都',
    dropSummary: '军工芯片×12 / 绝密黑盒×2 / 20蓝图 / 145钻',
    clearReward: { techChips: 12, blackboxKeys: 2, bp: 20, permAttack: 14, diamonds: 145 },
    rooms: [
      {
        title: '魔方城门 · 自重构钛金大道',
        banner: SCENE_ASSETS.monMech,
        desc: '一座完全没有人类居住痕的纯黑金属巨城在雪原下自动运转，街道地砖如魔方般翻转变幻，无数机械臂正在用极地矿石自我复制。',
        choices: [
          { label: '【轨炮联动】用【电磁轨炮】一炮钉死核心传动齿轮，定格全城变形并洗劫中央超算核心库！', tag: '需电磁轨炮 · 零伤+芯片×6+废铁58', kind: 'loot', reqUpgrade: 'rail_cannon', reward: { techChips: 6, scrap: 58 }, armorDmg: 0 },
          { label: '【护盾联动】开启【电磁EMP护盾】瘫痪半条街的机械臂，从容装车整排军工超导芯片', tag: '需EMP护盾 · 零伤+芯片×5+EMP×2', kind: 'loot', reqUpgrade: 'emp_shield', reward: { techChips: 5, item: { id: 'it_emp', qty: 2 } }, armorDmg: 0 },
          { label: '记准地砖翻动节拍逐格稳步推进，顺手捡走报废机兵的运算模组', tag: '节拍突进 · 零伤+芯片×3+废铁38', kind: 'loot', reward: { techChips: 3, scrap: 38 }, armorDmg: 0 },
        ],
      },
      {
        title: '组装广场 · 零度自律百夫长军团',
        banner: SCENE_ASSETS.monMech,
        desc: '十二台列成方阵、盾牌联结成激光壁垒的【零度矩阵自律百夫长】齐步逼近，每一步都在钢铁地面震出蓝光波纹！',
        choices: [
          { label: 'EMP破盾后饱和重炮覆盖，轰碎「零度矩阵自律百夫长」！', tag: '深渊精英(595战) · 爆芯片×6+废铁55', kind: 'combat', enemyName: '零度矩阵自律百夫长', faction: 'mech', power: 595, isBoss: false, reward: { techChips: 6, scrap: 55, item: { id: 'it_emp', qty: 2 } } },
          { label: '钻入地下废金属回炉传送带躲过方阵扫描，直达核心主塔', tag: '传送带绕行 · 零伤+芯片×3+废铁32', kind: 'loot', reward: { techChips: 3, scrap: 32 }, armorDmg: 0 },
        ],
      },
      {
        title: '机械城中枢 · 零度矩阵王座',
        banner: SCENE_ASSETS.monMech,
        desc: '整座机械城的千百座高塔向中央坍缩拼装，化作遮天蔽日的超巨型金属君主——【机械大帝 · 零度矩阵】降下亿万束激光审判！',
        choices: [
          { label: '全车超载直插矩阵胸口核心运算核，终结「机械大帝 · 零度矩阵」！', tag: '深渊 Boss(660战) · 145钻+芯片×12+永久战力+14', kind: 'combat', enemyName: '机械大帝 · 零度矩阵', faction: 'mech', power: 660, isBoss: true, reward: { techChips: 7, blackboxKeys: 1, scrap: 72 } },
        ],
      },
    ],
  },
  {
    id: 'dng_51', sector: 's6', zoneReq: 1300, recommendedPower: 665, fuelEntry: 18, faction: 'eldritch',
    name: '第三环带 · 血雾母树核心', short: '血雾母树核心', banner: SCENE_ASSETS.monEldritch,
    envEffect: '【猩红根系脉动】千里冰原下的血色根须会不断汲取车体热量并孵化孢子；装有【紫外破雾强光】可灼断母树神经索',
    storyLink: '无尽极夜第3环带专属深渊团本 · 斩断全球血雾异变的根源母体',
    dropSummary: '变异晶核×12 / 绝密黑盒×2 / 22蓝图 / 155钻',
    clearReward: { bioCrystals: 12, blackboxKeys: 2, bp: 22, permArmor: 35, diamonds: 155 },
    rooms: [
      {
        title: '血雾林缘 · 倒悬猩红冰根洞',
        banner: SCENE_ASSETS.zoneBlood,
        desc: '无数水桶粗的半透明赤红冰根从天空倒垂插入冰原，根脉内部像血管般搏动着暗红荧光，整片空气弥漫着甜腻的血霜气息。',
        choices: [
          { label: '【强光联动】全功率开启【紫外破雾强光】炙烤母树神经根，逼它吐出吞噬多年的军用绝密黑盒！', tag: '需紫外强光 · 零伤+黑盒×1+晶核×6', kind: 'loot', reqUpgrade: 'searchlight', reward: { blackboxKeys: 1, bioCrystals: 6, morale: 12 }, armorDmg: 0 },
          { label: '沿枯萎发黑的旧根间隙缓慢推进，顺手收集高活性血晶和急救药包', tag: '根隙潜行 · 零伤+晶核×4+药品5', kind: 'loot', reward: { bioCrystals: 4, med: 5 }, armorDmg: 0 },
        ],
      },
      {
        title: '树冠胞室 · 猩红孢子守望者群',
        banner: SCENE_ASSETS.monEldritch,
        desc: '几十枚巨大的暗红冰苞同时绽放，身披血晶羽衣的【母树猩红孢子使徒】飘浮在雾中，将你的视界拖入层层血红梦魇！',
        choices: [
          { label: '抛射驱雾弹清屏并齐射重火，肃清「母树猩红孢子使徒」！', tag: '深渊精英(650战) · 爆晶核×6+驱雾弹×3', kind: 'combat', enemyName: '母树猩红孢子使徒', faction: 'eldritch', power: 650, isBoss: false, reward: { bioCrystals: 6, item: { id: 'it_flare', qty: 3 }, goldLoot: 5 } },
          { label: '向根壁喷洒高浓度车用防冻液阻断孢子感应，趁隙溜进母树树心', tag: '药液隐匿 · 零伤+晶核×3+废铁36', kind: 'loot', reward: { bioCrystals: 3, scrap: 36 }, armorDmg: 0 },
        ],
      },
      {
        title: '猩红地核 · 寒渊神树主干',
        banner: SCENE_ASSETS.monEldritch,
        desc: '高耸千米、通体流淌血色冰浆的【猩红神树 · 寒渊母体】剧烈苏醒！亿万根冰晶枝条编织成遮天巨爪拍落，仿佛要将世界拖回永恒血夜！',
        choices: [
          { label: '将全部高爆燃烧火力灌进神树裂开的搏动树心，彻底焚毁「猩红神树 · 寒渊母体」！', tag: '深渊 Boss(720战) · 155钻+12晶核+2黑盒', kind: 'combat', enemyName: '猩红神树 · 寒渊母体', faction: 'eldritch', power: 720, isBoss: true, reward: { bioCrystals: 8, blackboxKeys: 1, permArmor: 15 } },
        ],
      },
    ],
  },
  {
    id: 'dng_52', sector: 's6', zoneReq: 1450, recommendedPower: 725, fuelEntry: 20, faction: 'human',
    name: '第四环带 · 永冻泰坦墓场', short: '永冻泰坦墓场', banner: SCENE_ASSETS.monBoss,
    envEffect: '【车神残魂回响】历代战死在极夜公路的传奇车王座驾残骸遍布雪原；装有【防弹反应装甲】或【氮气推进】可接下传奇车队竞速邀战',
    storyLink: '无尽极夜第4环带专属深渊团本 · 与旧世十大传奇车王的终极对决',
    dropSummary: '黄金×16 / 绝密黑盒×2 / 25蓝图 / 165钻',
    clearReward: { goldLoot: 16, blackboxKeys: 2, bp: 25, trustCash: 100000, diamonds: 165 },
    rooms: [
      {
        title: '泰坦残骸峡谷 · 百辆传奇车冢',
        banner: SCENE_ASSETS.monBoss,
        desc: '漫山遍野矗立着被冰雪封存的巨型改装战车：重卡、超跑、装甲列车……每一辆车头都插着一面迎风猎猎作响的旧世车神战旗！',
        choices: [
          { label: '【氮气联动】按下【液氮瞬时推进】与峡谷风雪竞速，抢先摘取最高车冢顶端的初代冠军金箱！', tag: '需氮气推进 · 零伤+黄金8+信托¥5万+柴油35L', kind: 'loot', reqUpgrade: 'nitro', reward: { goldLoot: 8, trustCash: 50000, fuel: 35 }, armorDmg: 0 },
          { label: '【重甲联动】凭【反应装甲】顶开压在巨型矿卡上的雪崩冰岩，卸下传奇车王遗留的顶级钛金装甲', tag: '需反应装甲 · 零伤+废铁85+黄金5', kind: 'loot', reqUpgrade: 'reactive_armor', reward: { scrap: 85, goldLoot: 5 }, armorDmg: 0 },
          { label: '向这群荒野先驱鸣笛三声致敬，拾走祭坛上完好保存的油桶与黄金', tag: '鸣笛致敬 · 零伤+黄金4+柴油28L+士气+15', kind: 'loot', reward: { goldLoot: 4, fuel: 28, morale: 15 }, armorDmg: 0 },
        ],
      },
      {
        title: '冰原竞速环道 · 无畏先锋幻影车队',
        banner: SCENE_ASSETS.evRaider,
        desc: '引擎轰鸣骤然撕裂极夜寂静！六辆燃着幽蓝排气管火焰的【永冻传奇先锋车队】并排横切赛道，向你发出最高规格的荒野决斗！',
        choices: [
          { label: '踩死油门正面应战，用实力赢得「永冻传奇先锋车队」的尊重！', tag: '深渊精英(710战) · 爆黄金×7+穿甲弹×3+满甲恢复', kind: 'combat', enemyName: '永冻传奇先锋车队', faction: 'human', power: 710, isBoss: false, reward: { goldLoot: 7, item: { id: 'it_ap_shell', qty: 3 }, fullHeal: true } },
          { label: '沿着外环积雪护堤漂亮漂移超车，直接切入冠军终点祭坛', tag: '漂移超车 · 零伤+黄金4+柴油20L', kind: 'loot', reward: { goldLoot: 4, fuel: 20 }, armorDmg: 0 },
        ],
      },
      {
        title: '终点冰封竞技场 · 旧世车神军团',
        banner: SCENE_ASSETS.monBoss,
        desc: '十道引擎同时发出撼动大地的怒吼！【旧世车神军团残影】驾驶着十台神话级末日巨兽呈箭头阵全速冲来，只为加冕唯一的新时代公路之王！',
        choices: [
          { label: '全列车过载鸣笛迎头冲锋，击败「旧世车神军团残影」登顶车神王座！', tag: '深渊 Boss(785战) · 165钻+16黄金+信托¥10万', kind: 'combat', enemyName: '旧世车神军团残影', faction: 'human', power: 785, isBoss: true, reward: { goldLoot: 8, blackboxKeys: 1, techChips: 5 } },
        ],
      },
    ],
  },
  {
    id: 'dng_53', sector: 's6', zoneReq: 1600, recommendedPower: 790, fuelEntry: 20, faction: 'eldritch',
    name: '第五环带 · 时间黑匣源点', short: '时间黑匣源点', banner: SCENE_ASSETS.crateBlackbox,
    envEffect: '【时间回溯奇点】这里凝固着你前十次轮回的所有瞬间；持有【跨世黑匣坐标】或【拖拽挂钩】可从时间裂缝里钓出历代遗产',
    storyLink: '揭晓黑匣跨世轮回终极真相的深渊团本 · 直面另一个自己',
    dropSummary: '绝密黑盒×3 / 28蓝图 / 永久全属性强化 / 180钻',
    clearReward: { blackboxKeys: 3, bp: 28, permAttack: 16, permArmor: 40, diamonds: 180 },
    rooms: [
      {
        title: '时隙回廊 · 前七天记忆碎片厅',
        banner: SCENE_ASSETS.crateBlackbox,
        desc: '纯白空间悬浮着无数发光的记忆冰镜：有你前世惨死在加油站的画面，也有你在五金店抢货、和老周通宵焊车的每一帧！',
        choices: [
          { label: '【轮回坐标联动】伸手触碰属于第零次轮回的暗金冰镜，直接收割前世封存的跨世绝密黑盒与信托！', tag: '需轮回密室坐标 · 零伤+黑盒×2+信托¥8万', kind: 'loot', reqFlag: 'loop_vault_coord', reward: { blackboxKeys: 2, trustCash: 80000, morale: 20 }, armorDmg: 0 },
          { label: '【挂钩联动】抛出【重型拖拽挂钩】从时空裂缝里拽回一台历代沉没的军工补给箱', tag: '需拖拽挂钩 · 零伤+芯片×6+晶核×6', kind: 'loot', reqUpgrade: 'hitch', reward: { techChips: 6, bioCrystals: 6 }, armorDmg: 0 },
          { label: '平复心境吸收四周漂浮的战斗经验残影，永久精进车队攻防', tag: '吸收记忆 · 零伤+永久战力+8+护甲上限+20', kind: 'loot', reward: { permAttack: 8, permArmor: 20 }, armorDmg: 0 },
        ],
      },
      {
        title: '因果分岔口 · 历代败北轮回影',
        banner: SCENE_ASSETS.monEldritch,
        desc: '三辆在过去轮回里因缺油、失温、被背叛而未能走到终点的【败北时间线执念车队】从裂隙驶出，怨毒地质问你凭什么能活到现在！',
        choices: [
          { label: '用这一世百折不挠的火力正面击败过去的软弱，斩断「败北时间线执念车队」！', tag: '深渊精英(775战) · 爆黑盒×1+晶核×6+芯片×5', kind: 'combat', enemyName: '败北时间线执念车队', faction: 'eldritch', power: 775, isBoss: false, reward: { blackboxKeys: 1, bioCrystals: 6, techChips: 5 } },
          { label: '拉响鸣笛向过去的自己道别并切入因果主轨，零伤迈向源点', tag: '直面因果 · 零伤+士气+20+黑盒×1', kind: 'loot', reward: { morale: 20, blackboxKeys: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '黑匣奇点核心 · 镜面审判之座',
        banner: SCENE_ASSETS.monEldritch,
        desc: '一个与你拥有一模一样座驾、一样伤疤、一样冷峻眼神的存在缓缓走出镜海——【轮回观测者 · 镜面之你】低语：“赢过我，你才真正跳出轮回！”',
        choices: [
          { label: '超越极限与过去的宿命，全力击溃「轮回观测者 · 镜面之你」！', tag: '深渊 Boss(855战) · 180钻+3黑盒+28蓝图', kind: 'combat', enemyName: '轮回观测者 · 镜面之你', faction: 'eldritch', power: 855, isBoss: true, reward: { blackboxKeys: 2, goldLoot: 8, techChips: 6 } },
        ],
      },
    ],
  },
  {
    id: 'dng_54', sector: 's6', zoneReq: 1800, recommendedPower: 860, fuelEntry: 20, faction: 'mech',
    name: '第六环带 · 冷核母舰坠落点', short: '冷核母舰坠落点', banner: SCENE_ASSETS.signalTower,
    envEffect: '【平流层冷核辐射】坠毁的巨型平流层气象母舰仍在泄露超低温射线；装有【EMP护盾】或【太阳能矩阵】可逆向超载武器',
    storyLink: '无尽极夜第6环带专属深渊团本 · 彻底摧毁制造全球极寒的罪魁母舰',
    dropSummary: '军工芯片×16 / 绝密黑盒×3 / 32蓝图 / 195钻',
    clearReward: { techChips: 16, blackboxKeys: 3, bp: 32, permAttack: 20, diamonds: 195 },
    rooms: [
      {
        title: '坠毁舰艏 · 撕裂十里的金属冰谷',
        banner: SCENE_ASSETS.signalTower,
        desc: '长达三公里的浮空气象母舰斜插在万年冰川里，断裂的聚变引擎仍吞吐着惨白寒焰——正是当年它播撒的冰核摧毁了整个人类世界！',
        choices: [
          { label: '【光伏联动】展开【车顶太阳能稳压矩阵】反向吸收母舰散逸的高能粒子，瞬间大幅永久增幅主炮威力！', tag: '需太阳能板 · 零伤+永久战力+14+芯片×6', kind: 'loot', reqUpgrade: 'solar', reward: { permAttack: 14, techChips: 6 }, armorDmg: 0 },
          { label: '【护盾联动】开启【电磁EMP护盾】硬穿冷核辐射裂口，顺走舰桥机密军工数据库', tag: '需EMP护盾 · 零伤+黑盒×1+芯片×7', kind: 'loot', reqUpgrade: 'emp_shield', reward: { blackboxKeys: 1, techChips: 7 }, armorDmg: 0 },
          { label: '沿母舰外层耐寒蒙皮裂缝切入腹舱，收集军用应急弹药包', tag: '蒙皮切入 · 零伤+芯片×4+EMP×3', kind: 'loot', reward: { techChips: 4, item: { id: 'it_emp', qty: 3 } }, armorDmg: 0 },
        ],
      },
      {
        title: '气象播撒舱 · 暴雪播撒无人机母阵',
        banner: SCENE_ASSETS.monMech,
        desc: '上百架仍在机械执行灭世任务的【平流层冰核播撒机群】倾巢扑来，每一架机腹都挂着能冻裂钢板的液氦炸弹！',
        choices: [
          { label: '全防空弹幕引爆液氦链式殉爆，全灭「平流层冰核播撒机群」！', tag: '深渊精英(845战) · 爆芯片×8+废铁80+黑盒×1', kind: 'combat', enemyName: '平流层冰核播撒机群', faction: 'mech', power: 845, isBoss: false, reward: { techChips: 8, scrap: 80, blackboxKeys: 1 } },
          { label: '钻入母舰冷核弹药滑槽甩脱机群追击，直达主控舰桥', tag: '弹槽潜入 · 零伤+芯片×4+废铁44', kind: 'loot', reward: { techChips: 4, scrap: 44 }, armorDmg: 0 },
        ],
      },
      {
        title: '母舰总主脑殿 · 冷核完全体',
        banner: SCENE_ASSETS.monMech,
        desc: '悬在百米冰柱中央的巨型多面体主脑【平流层冷核主脑完全体】启动最后反击，冰风暴、激光阵列与高能电磁波同时倾泻而下！',
        choices: [
          { label: '为千千万万死于极寒的普通人复仇，彻底粉碎「平流层冷核主脑完全体」！', tag: '深渊 Boss(935战) · 195钻+芯片×16+3黑盒', kind: 'combat', enemyName: '平流层冷核主脑完全体', faction: 'mech', power: 935, isBoss: true, reward: { techChips: 10, blackboxKeys: 2, goldLoot: 8 } },
        ],
      },
    ],
  },
  {
    id: 'dng_55', sector: 's6', zoneReq: 2000, recommendedPower: 940, fuelEntry: 22, faction: 'mech',
    name: '终焉环带 · 零号创世熔炉', short: '零号创世熔炉', banner: SCENE_ASSETS.zoneGate,
    envEffect: '【人造太阳临界点】全游戏 55 座副本最终 4 层大结局！点燃熔炉核心即可重铸地平线上的第一缕朝阳，彻底终结极寒纪元！',
    storyLink: '第55座最终史诗4层团本 · 点燃新纪元太阳核心，书写人类复苏传奇！',
    dropSummary: '260钻 / 绝密黑盒×5 / 45蓝图 / 永久神级全属性',
    clearReward: { diamonds: 260, blackboxKeys: 5, bp: 45, permAttack: 30, permArmor: 80, permHeat: 25, goldLoot: 25 },
    rooms: [
      {
        title: '一层 · 创世圣殿光铸前门',
        banner: SCENE_ASSETS.zoneGate,
        desc: '在极夜两千公里的尽头，一座由旧世全人类最后资源合建的球形聚变奇迹矗立雪原——【零号创世熔炉】，只差最后一股火种便能重燃人造太阳！',
        choices: [
          { label: '【全能车神联动】凭【电磁轨炮】精准点亮门廊三座聚变校准棱镜，零伤唤醒圣殿迎宾火炬！', tag: '需电磁轨炮 · 零伤+永久战力+15+黑盒×1+满甲', kind: 'loot', reqUpgrade: 'rail_cannon', reward: { permAttack: 15, blackboxKeys: 1, fullHeal: true }, armorDmg: 0 },
          { label: '【重甲联动】以【反应装甲】硬顶门廊溢出的聚变热流，开进礼仪大厅搬空全套创世补给箱', tag: '需反应装甲 · 零伤+芯片×8+晶核×8+满甲', kind: 'loot', reqUpgrade: 'reactive_armor', reward: { techChips: 8, bioCrystals: 8, fullHeal: true }, armorDmg: 0 },
          { label: '沿圣殿外环观礼坡道沉稳驶入，检修全车并将士气推至巅峰', tag: '整备进殿 · 零伤+满甲恢复+士气+30+柴油40L', kind: 'loot', reward: { fullHeal: true, morale: 30, fuel: 40 }, armorDmg: 0 },
        ],
      },
      {
        title: '二层 · 聚变磁场三重试炼廊',
        banner: SCENE_ASSETS.monMech,
        desc: '熔炉的最高安全协议启动！三尊分别代表寒霜、钢铁与风暴的【创世熔炉三圣守护机神】从金白光柱里迈出，检验闯入者是否配得上重启太阳！',
        choices: [
          { label: '以全列车终极武装正面对决，堂堂正正战胜「创世熔炉三圣守护机神」！', tag: '终焉精英(920战) · 爆芯片×10+晶核×10+黑盒×2', kind: 'combat', enemyName: '创世熔炉三圣守护机神', faction: 'mech', power: 920, isBoss: false, reward: { techChips: 10, bioCrystals: 10, blackboxKeys: 2 } },
          { label: '驾驶座驾沿磁束盲区高速穿行三重校准环，直抵反应堆点火井', tag: '极速穿环 · 零伤+黄金8+芯片×5', kind: 'loot', reward: { goldLoot: 8, techChips: 5 }, armorDmg: 0 },
        ],
      },
      {
        title: '三层 · 太阳火种点火井',
        banner: SCENE_ASSETS.relicForge,
        desc: '距离核心仅一步之遥，最后一道失控的【赤红聚变等离子护卫阵】封锁了点火控制台，炙热金光把千年的冰雪融成漫天彩虹水雾！',
        choices: [
          { label: '撕开等离子幕墙并全火力压制，扫平「赤红聚变等离子护卫阵」！', tag: '终焉精英(960战) · 爆全战术弹药×2+黑盒×1+满甲', kind: 'combat', enemyName: '赤红聚变等离子护卫阵', faction: 'mech', power: 960, isBoss: false, reward: { blackboxKeys: 1, fullHeal: true, goldLoot: 10, item: { id: 'it_ap_shell', qty: 2 } } },
          { label: '关闭外置传感器凭直觉贴着冷却水槽切入主点火台，蓄满最后一格能量', tag: '水槽切入 · 零伤+满甲恢复+柴油30L', kind: 'loot', reward: { fullHeal: true, fuel: 30 }, armorDmg: 0 },
        ],
      },
      {
        title: '四层 · 新纪元太阳核心圣坛',
        banner: SCENE_ASSETS.monBoss,
        desc: '炽白如昼的巨型聚变球在穹顶中央悬浮，浑身缠绕日冕光环的终极试炼者【新纪元太阳核心守护神】降临！战胜它，极夜终结，朝阳将再次照亮人类公路！',
        choices: [
          { label: '点燃人类最后的钢铁意志，终极决战「新纪元太阳核心守护神」！', tag: '全服终极 Boss(1050战) · 260钻+5黑盒+45蓝图', kind: 'combat', enemyName: '新纪元太阳核心守护神', faction: 'mech', power: 1050, isBoss: true, reward: { blackboxKeys: 2, goldLoot: 15, techChips: 12 } },
        ],
      },
    ],
  },
];
