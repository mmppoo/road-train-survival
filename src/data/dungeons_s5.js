// 第五战区 · 极夜方舟（820–1000km）：8 座 100% 独立手写多层副本（绝无模板批量生成！）
// 包含 4 层终极史诗团本「零号方舟 · 极夜遗迹」，每座副本拥有独立环境机制与改装/故事捷径！

import { SCENE_ASSETS } from './catalog.js?v=111';

export const DUNGEONS_S5 = [
  {
    id: 'dng_41', sector: 's5', zoneReq: 820, recommendedPower: 430, fuelEntry: 15, faction: 'human',
    name: '零号方舟 · 极夜遗迹', short: '零号方舟遗迹', banner: SCENE_ASSETS.zoneGate,
    envEffect: '【极夜永冻力场】全战区核心 4 层终极团本！温度低至零下120度；持有【零号方舟坐标】可开启贵宾气闸跳过外环扫射',
    storyLink: '联动【零号方舟撤离协议】4层史诗团本！直面零号方舟旧主',
    dropSummary: '120钻 / 绝密黑盒×2 / 15蓝图 / 永久战力+12',
    clearReward: { diamonds: 120, blackboxKeys: 2, bp: 15, permAttack: 12, techChips: 7, goldLoot: 8 },
    rooms: [
      {
        title: '一层 · 方舟外环破冰气闸',
        banner: SCENE_ASSETS.zoneGate,
        desc: '深埋在千米冰川下的钛合金方舟巨门终于显露真容。十二座半冻僵的近防激光塔守在冰原拱门上方，门楣刻着：“零号方舟 · 新人类火种库”。',
        choices: [
          { label: '【方舟坐标联动】发送【零号方舟撤离协议】加密识别码，气闸自动向你敞开 VIP 货运廊！', tag: '需零号方舟坐标 · 零伤+黑盒×1+芯片×3', kind: 'loot', reqFlag: 'arkzero_coord', reward: { blackboxKeys: 1, techChips: 3, scrap: 36 }, armorDmg: 0 },
          { label: '【重铲联动】挂低速四驱用【重型破冰除雪铲】顶开半结冰的维修侧闸强行切入', tag: '需除雪铲 · 零伤+废铁48+柴油20L', kind: 'loot', reqUpgrade: 'plow', reward: { scrap: 48, fuel: 20 }, armorDmg: 0 },
          { label: '沿着破冰排水暗渠缓速切入方舟底层，顺路带走守军弃置的军用弹药箱', tag: '排水渠潜入 · 零伤+穿甲弹×2+废铁26', kind: 'loot', reward: { item: { id: 'it_ap_shell', qty: 2 }, scrap: 26 }, armorDmg: 0 },
        ],
      },
      {
        title: '二层 · 沉睡舱生态穹顶',
        banner: SCENE_ASSETS.oasisCamp,
        desc: '上万具休眠舱环绕着干涸的人造水培森林，然而守在穹顶中央的【零号方舟禁卫装甲连】已将炮口对准你——他们只保护权贵名单上的人！',
        choices: [
          { label: '轰碎虚伪的权贵隔离墙，正面击溃「零号方舟禁卫装甲连」！', tag: '武装精英(415战) · 爆黄金×4+芯片×3+满甲恢复', kind: 'combat', enemyName: '零号方舟禁卫装甲连', faction: 'human', power: 415, isBoss: false, reward: { goldLoot: 4, techChips: 3, fullHeal: true } },
          { label: '切断穹顶人工照明借黑暗从休眠舱底部检修轨绕行至三层', tag: '断灯绕行 · 零伤+口粮8+药品3', kind: 'loot', reward: { food: 8, med: 3 }, armorDmg: 0 },
        ],
      },
      {
        title: '三层 · 核聚变冷循环长廊',
        banner: SCENE_ASSETS.monMech,
        desc: '蓝白色重水循环管道贯穿千米长廊，两台高达八米的【方舟核心自律清道机甲】提着高频冰锯拦在反应堆门前，脚下堆满挑战者的残骸！',
        choices: [
          { label: '投掷电磁干扰并集火膝关节轴承，拆毁「方舟核心自律清道机甲」！', tag: '机械精英(438战) · 爆芯片×4+EMP×2+废铁45', kind: 'combat', enemyName: '方舟核心自律清道机甲', faction: 'mech', power: 438, isBoss: false, reward: { techChips: 4, item: { id: 'it_emp', qty: 2 }, scrap: 45 } },
          { label: '利用维修滑轨绕进重水阀门间直插主核厅，车体被逸散冷气擦伤少许', tag: '阀门间强穿 · 车甲-12 / 芯片×2+黄金2', kind: 'loot', reward: { techChips: 2, goldLoot: 2 }, armorDmg: 12 },
          { label: '花时间拆解廊道侧壁闲置检修梯缓慢潜行通过，毫发无损', tag: '检修梯潜行 · 零伤+废铁24', kind: 'loot', reward: { scrap: 24 }, armorDmg: 0 },
        ],
      },
      {
        title: '四层 · 零号永冻引擎核心大厅',
        banner: SCENE_ASSETS.monBoss,
        desc: '曾经启动极寒灭世计划的幕后执掌者将自身与反应堆焊为一体——【方舟旧主 · 零号永冻引擎】驱动整座钢铁圣殿轰然苏醒！',
        choices: [
          { label: '倾尽整趟末日公路积攒的全部火力，彻底埋葬「方舟旧主 · 零号永冻引擎」！', tag: '终极 Boss(468战) · 120钻+2黑盒+15蓝图+永久战力', kind: 'combat', enemyName: '方舟旧主 · 零号永冻引擎', faction: 'human', power: 468, isBoss: true, reward: { goldLoot: 6, techChips: 4, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_42', sector: 's5', zoneReq: 845, recommendedPower: 442, fuelEntry: 15, faction: 'mech',
    name: '赤道地热主干深井', short: '赤道地热深井', banner: SCENE_ASSETS.zoneGate,
    envEffect: '【地热岩浆喷涌】地下五千米热蒸汽与地表极寒形成致命冰爆；装有【柴暖系统】或【反应装甲】可稳抗气压剧变',
    storyLink: '联动赤道方舟供暖核心真相与地热永久抗寒改造',
    dropSummary: '军工芯片×6 / 海量废铁 / 永久保暖+10 / 100钻',
    clearReward: { techChips: 6, scrap: 96, permHeat: 10, fuel: 30, bp: 12, diamonds: 100 },
    rooms: [
      {
        title: '地热井口 · 超高压蒸汽阀阵',
        banner: SCENE_ASSETS.zoneGate,
        desc: '直径三十米的巨型地热竖井不断喷出白茫茫高温水柱，水汽升到半空瞬间凝成冰雹砸落，井壁布满耐高温钛管与监控探头。',
        choices: [
          { label: '【柴暖联动】将车载【柴暖系统】与地热交换管对接充能，零伤永久提升全车极寒保暖上限！', tag: '需柴暖系统 · 零伤+永久保暖+6+废铁34', kind: 'loot', reqUpgrade: 'heater', reward: { permHeat: 6, scrap: 34, morale: 10 }, armorDmg: 0 },
          { label: '等蒸汽泄压间歇顺着螺旋检修坡道下行，拆走一箱耐热合金阀芯', tag: '间歇下井 · 零伤+废铁38+芯片×2', kind: 'loot', reward: { scrap: 38, techChips: 2 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下三千米 · 井壁钻探维护车阵',
        banner: SCENE_ASSETS.monMech,
        desc: '五台沿着螺旋轨攀爬的【地热深井凿岩机兵】启动钻头冲了上来，高速旋转的金刚石钻刃火花四溅！',
        choices: [
          { label: '引诱它们钻入高压蒸汽盲管炸伤外壳，迎战「地热深井凿岩机兵」！', tag: '机械精英(425战) · 爆芯片×3+废铁48', kind: 'combat', enemyName: '地热深井凿岩机兵', faction: 'mech', power: 425, isBoss: false, reward: { techChips: 3, scrap: 48, fuel: 15 } },
          { label: '挂低速挡沿副井排渣轨道悄然绕过钻探机群', tag: '渣轨绕行 · 零伤+废铁26', kind: 'loot', reward: { scrap: 26 }, armorDmg: 0 },
        ],
      },
      {
        title: '地幔热交换室 · 巨无霸主钻台',
        banner: SCENE_ASSETS.monMech,
        desc: '整台重达五百吨的失控全断面盾构机【地热钻探巨无霸】横亘在岩浆发光井底，九支激光破岩臂轰鸣齐转！',
        choices: [
          { label: '点射盾构机背后暴露的散热翅片过载主电机，击败「地热钻探巨无霸」！', tag: '关底 Boss(475战) · 100钻+永久保暖+10', kind: 'combat', enemyName: '地热钻探巨无霸', faction: 'mech', power: 475, isBoss: true, reward: { techChips: 4, scrap: 52 } },
        ],
      },
    ],
  },
  {
    id: 'dng_43', sector: 's5', zoneReq: 870, recommendedPower: 455, fuelEntry: 15, faction: 'human',
    name: '议会黑手套秘密机场', short: '黑手套秘密机场', banner: SCENE_ASSETS.monBoss,
    envEffect: '【极地横风跑道】十级极夜暴风吹过千米冻冰跑道；持有【气象武器铁证】或装有【雪地胎】可反客为主围堵运输机',
    storyLink: '联动【气象武器阴谋】终幕截杀团大本营与权贵出逃货机',
    dropSummary: '黄金×9 / 穿甲弹 / 绝密黑盒×2 / 105钻',
    clearReward: { goldLoot: 9, item: { id: 'it_ap_shell', qty: 3 }, blackboxKeys: 2, trustCash: 50000, bp: 13, diamonds: 105 },
    rooms: [
      {
        title: '地下机库滑行道 · 装满金砖的重型货机',
        banner: SCENE_ASSETS.evGold,
        desc: '三架涂着无编号哑光黑漆的巨型极地运输机正开着辅助动力预热，履带牵引车正忙着把一箱箱金砖和议会密档往货舱里塞！',
        choices: [
          { label: '【铁证联动】向机场全频段广播你夺得的【气象武器铁证】，地勤士兵瞬间哗变让你零伤洗劫 1 号金库机！', tag: '需气象铁证 · 零伤+黄金5+信托¥3万+黑盒×1', kind: 'loot', reqFlag: 'meteor_truth_taken', reward: { goldLoot: 5, trustCash: 30000, blackboxKeys: 1 }, armorDmg: 0 },
          { label: '【雪胎联动】借【极地防滑雪地胎】在冰跑道漂移截停最后一辆金砖牵引车', tag: '需雪地胎 · 零伤+黄金4+柴油20L', kind: 'loot', reqUpgrade: 'snow_tires', reward: { goldLoot: 4, fuel: 20 }, armorDmg: 0 },
          { label: '趁机库大门换岗间隙摸进地勤物资库，顺走军用穿甲弹与黄金箱', tag: '潜入地勤库 · 零伤+穿甲弹×2+黄金2', kind: 'loot', reward: { item: { id: 'it_ap_shell', qty: 2 }, goldLoot: 2 }, armorDmg: 0 },
        ],
      },
      {
        title: '主跑道中段 · 空降步战车拦截线',
        banner: SCENE_ASSETS.evRaider,
        desc: '四辆涂着黑手套徽章的【议会黑手套空降步战车】从运输机尾舱咆哮冲出，30毫米机关炮在冻冰上犁出四道火线！',
        choices: [
          { label: '正面硬撼高速对射，全歼「议会黑手套空降步战车」！', tag: '武装精英(440战) · 爆黄金×4+空投钥匙×2', kind: 'combat', enemyName: '议会黑手套空降步战车', faction: 'human', power: 440, isBoss: false, reward: { goldLoot: 4, supplyKeys: 2, fuel: 22 } },
          { label: '拐进除冰车地下通道避开步战车正面火线，直扑塔台停机坪', tag: '除冰道绕过 · 零伤+柴油16L+废铁24', kind: 'loot', reward: { fuel: 16, scrap: 24 }, armorDmg: 0 },
        ],
      },
      {
        title: '主起飞跑道尽头 · 黑手套重装旅部',
        banner: SCENE_ASSETS.monBoss,
        desc: '武装到牙齿的【黑手套空降装甲旅长】亲自驾着双炮塔重型指挥车横在跑道尽头，头顶盘旋着武装无人机掩护！',
        choices: [
          { label: '穿甲齐射轰断指挥车履带，当场击毙「黑手套空降装甲旅长」！', tag: '关底 Boss(490战) · 105钻+9黄金+2黑盒', kind: 'combat', enemyName: '黑手套空降装甲旅长', faction: 'human', power: 490, isBoss: true, reward: { goldLoot: 5, blackboxKeys: 1, techChips: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_44', sector: 's5', zoneReq: 895, recommendedPower: 468, fuelEntry: 15, faction: 'mech',
    name: '永冻星舰地下发射井', short: '星舰发射井', banner: SCENE_ASSETS.signalTower,
    envEffect: '【轨道锁定倒计时】井口微波雷达持续扫描地表热源；拥有【轨道支援线索】或【电磁轨炮】可反劫发射井火力',
    storyLink: '联动高空轨道微波武器发射枢纽与近地防卫网接管',
    dropSummary: '军工芯片×8 / 绝密黑盒×2 / 13蓝图 / 110钻',
    clearReward: { techChips: 8, blackboxKeys: 2, bp: 13, scrap: 84, diamonds: 110 },
    rooms: [
      {
        title: '星舰总装大厅 · 液氧加注栈桥',
        banner: SCENE_ASSETS.signalTower,
        desc: '百米高的纯白航天巨箭笔直矗立在冰封发射井中央，液氧管路嘶嘶喷吐寒雾，大厅控制屏仍闪烁着“轨道微波发射待命”的字样。',
        choices: [
          { label: '【轨道支援联动】输入近地轨道授权口令接管副控台，下载整套航天军工芯片与绝密黑盒！', tag: '需轨道支援线索 · 零伤+芯片×4+黑盒×1', kind: 'loot', reqFlag: 'orbital_support', reward: { techChips: 4, blackboxKeys: 1, scrap: 32 }, armorDmg: 0 },
          { label: '【轨炮联动】用【电磁轨炮】精准切断发射井热成像探头，零伤搜刮液氧库备用电池组', tag: '需电磁轨炮 · 零伤+芯片×3+废铁38', kind: 'loot', reqUpgrade: 'rail_cannon', reward: { techChips: 3, scrap: 38 }, armorDmg: 0 },
          { label: '沿着航天员逃生滑槽贴边潜行，拿走应急工具箱里的航天钛合金', tag: '逃生滑槽 · 零伤+芯片×2+废铁26', kind: 'loot', reward: { techChips: 2, scrap: 26 }, armorDmg: 0 },
        ],
      },
      {
        title: '导流槽底 · 星港轨道防卫机群',
        banner: SCENE_ASSETS.monMech,
        desc: '六台双足步行、背挂微波发射器的【星舰发射井轨道卫士】从导流槽升降机升起，瞬间用高热微波封锁整条撤离通道！',
        choices: [
          { label: '开启全车散热冲刺贴近死角，击毁「星舰发射井轨道卫士」！', tag: '机械精英(452战) · 爆芯片×4+EMP×2', kind: 'combat', enemyName: '星舰发射井轨道卫士', faction: 'mech', power: 452, isBoss: false, reward: { techChips: 4, item: { id: 'it_emp', qty: 2 }, scrap: 34 } },
          { label: '打开导流槽蓄水阀制造漫天冰雾屏蔽微波，借机滑进核心控制井', tag: '冰雾遮蔽 · 零伤+芯片×2', kind: 'loot', reward: { techChips: 2, scrap: 20 }, armorDmg: 0 },
        ],
      },
      {
        title: '发射井顶盖 · 近地防卫主穹顶',
        banner: SCENE_ASSETS.monMech,
        desc: '由星舰一级推进器与轨道激光塔改造而成的巨型机甲【近地轨道防卫机皇】展开双翼遮住极光，锁定了你的钢铁列车！',
        choices: [
          { label: '全火力直击它背部的液氧燃料阀引发连锁殉爆，击落「近地轨道防卫机皇」！', tag: '关底 Boss(504战) · 110钻+芯片×8+2黑盒', kind: 'combat', enemyName: '近地轨道防卫机皇', faction: 'mech', power: 504, isBoss: true, reward: { techChips: 5, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_45', sector: 's5', zoneReq: 920, recommendedPower: 482, fuelEntry: 16, faction: 'human',
    name: '方舟外环重型防空炮台', short: '方舟防空炮台', banner: SCENE_ASSETS.monBoss,
    envEffect: '【铁幕炮火覆盖】炮台每轮轰击均附带破甲震荡波；装有【重型火神炮塔】或【氮气推进】可切入炮座盲区反压制',
    storyLink: '联动【四大势力总决战】方舟外环铁幕防线正面突破',
    dropSummary: '黄金×7 / 芯片×6 / 空投钥匙×3 / 112钻',
    clearReward: { goldLoot: 7, techChips: 6, supplyKeys: 3, scrap: 92, bp: 14, diamonds: 112 },
    rooms: [
      {
        title: '外环壕沟 · 冰封铁丝网阵地',
        banner: SCENE_ASSETS.monBoss,
        desc: '长达两公里的反坦克壕沟前插满钢筋冰刺，三座重型防空雷达塔正缓缓旋转，地下弹药补给轨仍在源源不断向上输送炮弹。',
        choices: [
          { label: '【氮气联动】启动【液氮瞬时推进】一举飞跃反坦克断沟，抄掉敌后无人看守的军火弹药车！', tag: '需氮气推进 · 零伤+穿甲弹×3+钥匙×1+黄金2', kind: 'loot', reqUpgrade: 'nitro', reward: { item: { id: 'it_ap_shell', qty: 3 }, supplyKeys: 1, goldLoot: 2 }, armorDmg: 0 },
          { label: '【火神炮联动】用【重型火神机枪塔】远距扫断钢筋铁丝网并压制哨位，稳步推进收缴弹药箱', tag: '需火神炮塔 · 零伤+废铁44+芯片×2', kind: 'loot', reqUpgrade: 'turret', reward: { scrap: 44, techChips: 2 }, armorDmg: 0 },
          { label: '沿地下弹药输送轨钻进堡垒外墙，避开主炮台射界', tag: '弹药轨潜入 · 零伤+废铁30+柴油14L', kind: 'loot', reward: { scrap: 30, fuel: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '副炮连阵地 · 双联高射压制排',
        banner: SCENE_ASSETS.evRaider,
        desc: '守军把四门88毫米高射炮放平改作反坦克直射，【铁幕防空炮手重装排】拉响战备警报朝你的车阵疯狂倾泻高爆弹！',
        choices: [
          { label: '蛇形突进贴脸点射炮盾弹药架，拔除「铁幕防空炮手重装排」！', tag: '武装精英(466战) · 爆黄金×3+芯片×3+钥匙×1', kind: 'combat', enemyName: '铁幕防空炮手重装排', faction: 'human', power: 466, isBoss: false, reward: { goldLoot: 3, techChips: 3, supplyKeys: 1 } },
          { label: '借浓烟绕到炮位侧后炸毁观测镜后滑入主指挥碉堡', tag: '盲目绕后 · 零伤+废铁26+黄金1', kind: 'loot', reward: { scrap: 26, goldLoot: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '一号铁幕指挥穹顶 · 元帅炮座',
        banner: SCENE_ASSETS.monBoss,
        desc: '身披厚重动力外骨骼的【方舟守门督军 · 铁幕元帅】坐镇在可升降八联装巨炮台中央，嘶吼着要把所有闯入者轰成冻土碎渣！',
        choices: [
          { label: '正面硬扛炮火集火轰塌升降基座，斩落「方舟守门督军 · 铁幕元帅」！', tag: '关底 Boss(520战) · 112钻+7黄金+钥匙×3', kind: 'combat', enemyName: '方舟守门督军 · 铁幕元帅', faction: 'human', power: 520, isBoss: true, reward: { goldLoot: 4, techChips: 3, supplyKeys: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_46', sector: 's5', zoneReq: 945, recommendedPower: 496, fuelEntry: 16, faction: 'human',
    name: '旧世央行极地黄金库', short: '极地央行黄金库', banner: SCENE_ASSETS.evGold,
    envEffect: '【重力金砖闸】每搬走一箱储备金便会触发一道防爆落闸；装有【重型防撞梁】或【拖拽挂钩】可撑住铁闸满载而归',
    storyLink: '联动跨世暗账终极暴富宝库——单趟足以让下周目开局坐拥亿万现金！',
    dropSummary: '黄金×14 / 跨世信托+¥8万 / 绝密黑盒 / 115钻',
    clearReward: { goldLoot: 14, trustCash: 80000, blackboxKeys: 1, bp: 14, diamonds: 115 },
    rooms: [
      {
        title: '地下花岗岩穹厅 · 央行运钞卸货口',
        banner: SCENE_ASSETS.evGold,
        desc: '整座山体被掏空浇筑成三米厚钢筋混凝土，卸货大厅里横着十二辆印有央行徽章的防弹运钞卡车，车厢后门微微敞开，露出刺眼金光！',
        choices: [
          { label: '【挂钩联动】用【重型拖拽挂钩】直接把整台满载金砖的运钞挂车拖出防爆闸外！', tag: '需拖拽挂钩 · 零伤+黄金6+信托¥4万', kind: 'loot', reqUpgrade: 'hitch', reward: { goldLoot: 6, trustCash: 40000 }, armorDmg: 0 },
          { label: '【撞梁联动】用【重型防撞钢梁】顶住正在下落的千斤防爆闸门，顺手搬空三箱纪念金币', tag: '需防撞梁 · 零伤+黄金5+废铁30', kind: 'loot', reqUpgrade: 'bumper', reward: { goldLoot: 5, scrap: 30 }, armorDmg: 0 },
          { label: '只捡走闸门外散落的央行金条与旧世不记名债券，安全进军中层', tag: '稳妥拾金 · 零伤+黄金3+信托¥2万', kind: 'loot', reward: { goldLoot: 3, trustCash: 20000 }, armorDmg: 0 },
        ],
      },
      {
        title: '红外激光金廊 · 央行自律哨兵队',
        banner: SCENE_ASSETS.evRaider,
        desc: '警报红灯瞬间染红满屋黄金！【极地央行防暴武装特卫】依托金砖垛构筑交叉火力，穿甲弹雨密集泼来！',
        choices: [
          { label: '用重甲顶住弹雨近身突破，清空「极地央行防暴武装特卫」！', tag: '武装精英(480战) · 爆黄金×5+穿甲弹×2', kind: 'combat', enemyName: '极地央行防暴武装特卫', faction: 'human', power: 480, isBoss: false, reward: { goldLoot: 5, item: { id: 'it_ap_shell', qty: 2 }, scrap: 34 } },
          { label: '打爆天花板干冰灭火罐制造低能见度白雾绕过红外长廊', tag: '干冰潜行 · 零伤+黄金2', kind: 'loot', reward: { goldLoot: 2, scrap: 22 }, armorDmg: 0 },
        ],
      },
      {
        title: '核心一号黄金圣殿 · 万吨金库主厅',
        banner: SCENE_ASSETS.monBoss,
        desc: '高达十五米的黄金砖山在车灯下熠熠生辉！身穿全封闭重型防爆甲的【极地金库自律重装卫队】启动最高防卫指令，寸步不让！',
        choices: [
          { label: '全火力压垮防爆盾墙，夺取旧世最后的黄金圣殿！', tag: '关底 Boss(535战) · 115钻+14黄金+信托¥8万', kind: 'combat', enemyName: '极地金库自律重装卫队', faction: 'human', power: 535, isBoss: true, reward: { goldLoot: 6, trustCash: 30000, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_47', sector: 's5', zoneReq: 965, recommendedPower: 512, fuelEntry: 16, faction: 'mech',
    name: '冰川轨道电梯基座', short: '轨道电梯基座', banner: SCENE_ASSETS.zoneGate,
    envEffect: '【超导强磁场】碳纳米管巨缆周围存在极强磁暴，会干扰未屏蔽电路；持有【智脑第9幕线索】或【EMP护盾】可化磁为盾',
    storyLink: '联动【失控寒霜智脑】终局轨道数据上传点',
    dropSummary: '军工芯片×9 / 变异晶核×5 / 绝密黑盒×2 / 118钻',
    clearReward: { techChips: 9, bioCrystals: 5, blackboxKeys: 2, permArmor: 30, bp: 15, diamonds: 118 },
    rooms: [
      {
        title: '巨缆锚定广场 · 极光碳索基塔',
        banner: SCENE_ASSETS.zoneGate,
        desc: '一根直插星海深处的巨型碳纳米管缆绳从万米冰川拔地而起，绿紫极光缠绕缆身噼啪作响，基座大厅停着几台太空级货运爬升舱。',
        choices: [
          { label: '【智脑终幕联动】将反制病毒接入主缆数据口，直接解锁太空爬升舱的顶级军工黑盒！', tag: '需智脑第9幕 · 零伤+黑盒×1+芯片×5', kind: 'loot', reqFlag: 'ai_s9', reward: { blackboxKeys: 1, techChips: 5, scrap: 36 }, armorDmg: 0 },
          { label: '【护盾联动】开启【电磁EMP护盾】抵消强磁干扰，拆走整套碳纳米复合装甲板永久强化护甲！', tag: '需EMP护盾 · 零伤+护甲上限+18+芯片×3', kind: 'loot', reqUpgrade: 'emp_shield', reward: { permArmor: 18, techChips: 3 }, armorDmg: 0 },
          { label: '贴着非磁性混凝土廊柱绕进电梯检修区，收取散落航天芯片', tag: '绕磁潜行 · 零伤+芯片×2+废铁32', kind: 'loot', reward: { techChips: 2, scrap: 32 }, armorDmg: 0 },
        ],
      },
      {
        title: '超导配重环 · 磁悬浮防卫双子',
        banner: SCENE_ASSETS.monMech,
        desc: '两台贴着环形超导轨高速滑行的【轨道电梯磁暴拦截机】如电光般夹击而来，所过之处冰屑化为等离子火花！',
        choices: [
          { label: '预判环形轨道切线齐射重炮，截杀「轨道电梯磁暴拦截机」！', tag: '机械精英(495战) · 爆芯片×4+EMP×2+晶核×2', kind: 'combat', enemyName: '轨道电梯磁暴拦截机', faction: 'mech', power: 495, isBoss: false, reward: { techChips: 4, item: { id: 'it_emp', qty: 2 }, bioCrystals: 2 } },
          { label: '按下紧急制动闸锁死外环配重滑轨，趁机溜进核心升降井', tag: '锁轨绕行 · 零伤+芯片×2+废铁24', kind: 'loot', reward: { techChips: 2, scrap: 24 }, armorDmg: 0 },
        ],
      },
      {
        title: '天穹升降大厅 · 巨神锚定台',
        banner: SCENE_ASSETS.monMech,
        desc: '高达二十米的太空级守护巨像【天穹升降机守护巨神】从磁浮井底冉冉升起，双肩电磁翼展开，整座冰川为之共振！',
        choices: [
          { label: '集火轰断巨神胸口的碳索磁力耦合环，击溃「天穹升降机守护巨神」！', tag: '关底 Boss(552战) · 118钻+芯片×9+2黑盒', kind: 'combat', enemyName: '天穹升降机守护巨神', faction: 'mech', power: 552, isBoss: true, reward: { techChips: 5, blackboxKeys: 1, bioCrystals: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_48', sector: 's5', zoneReq: 985, recommendedPower: 528, fuelEntry: 16, faction: 'mutant',
    name: '极夜核动力破冰母港', short: '破冰核能母港', banner: SCENE_ASSETS.monBoss,
    envEffect: '【深海核冰浪】被核燃料异化的冰海巨兽随时撞裂码头冰层；持有【车王第9幕线索】或【火焰喷射器】可融冰占优',
    storyLink: '联动【荒野十冠车王争霸】极夜海港最终试炼与深海核巨兽',
    dropSummary: '变异晶核×8 / 绝密黑盒×2 / 16蓝图 / 125钻',
    clearReward: { bioCrystals: 8, blackboxKeys: 2, bp: 16, permAttack: 10, diamonds: 125 },
    rooms: [
      {
        title: '一号核港栈桥 · 冻裂的破冰舰队',
        banner: SCENE_ASSETS.monBoss,
        desc: '五艘十万吨级核动力破冰巨舰斜插在极夜浮冰海里，船体反应堆裂纹渗出幽绿荧光，将方圆十里的海冰染成诡异翡翠色。',
        choices: [
          { label: '【车王试炼联动】按荒野车王留下的冰缝漂移路线高速飞跃断桥，抢先截获舰首补给黑盒！', tag: '需车王第9幕 · 零伤+黑盒×1+柴油28L+黄金4', kind: 'loot', reqFlag: 'arena_s9', reward: { blackboxKeys: 1, fuel: 28, goldLoot: 4 }, armorDmg: 0 },
          { label: '【喷火联动】开启【重装火焰喷射器】扫净栈桥附着的核异化藤壶，零伤搬空舰桥晶核库', tag: '需火焰喷射器 · 零伤+晶核×4+废铁36', kind: 'loot', reqUpgrade: 'flamethrower', reward: { bioCrystals: 4, scrap: 36 }, armorDmg: 0 },
          { label: '沿港务局防波堤稳步绕行，收集冲上冰岸的核能电池与口粮', tag: '防波堤搜刮 · 零伤+晶核×2+口粮10', kind: 'loot', reward: { bioCrystals: 2, food: 10 }, armorDmg: 0 },
        ],
      },
      {
        title: '核燃料卸载池 · 异化冰甲虎鲸群',
        banner: SCENE_ASSETS.monMutant,
        desc: '厚冰咔嚓裂开！四头长出陆行骨足、体表流淌绿色核荧光的【深海核变冰鳍掠食者】翻身跃上码头拦截车队！',
        choices: [
          { label: '铝热燃烧弹封冰面全火力齐射，斩杀「深海核变冰鳍掠食者」！', tag: '异化精英(510战) · 爆晶核×5+燃烧弹×2', kind: 'combat', enemyName: '深海核变冰鳍掠食者', faction: 'mutant', power: 510, isBoss: false, reward: { bioCrystals: 5, item: { id: 'it_thermite', qty: 2 }, scrap: 38 } },
          { label: '引爆岸边废油罐把它们震回冰海裂缝，趁机冲入主船坞', tag: '爆油退敌 · 零伤+晶核×2+废铁26', kind: 'loot', reward: { bioCrystals: 2, scrap: 26 }, armorDmg: 0 },
        ],
      },
      {
        title: '深水母港湾 · 利维坦破冰海域',
        banner: SCENE_ASSETS.monBoss,
        desc: '整座十万吨破冰船被一只宛如移动冰山的史前巨物硬生生顶翻！【深海冰鲲 · 核能利维坦】张开布满幽绿核辉的巨口咆哮震天！',
        choices: [
          { label: '在它吐出核冰吐息的瞬间全炮灌入口腔核心，屠戮「深海冰鲲 · 核能利维坦」！', tag: '关底 Boss(570战) · 125钻+8晶核+2黑盒', kind: 'combat', enemyName: '深海冰鲲 · 核能利维坦', faction: 'mutant', power: 570, isBoss: true, reward: { bioCrystals: 6, blackboxKeys: 1, goldLoot: 5 } },
        ],
      },
    ],
  },
];
