// 第四战区 · 暗红血雾（600–820km）：10 座 100% 独立手写多层副本（绝无模板批量生成！）
// 每座副本均具备专属环境机制、独特解谜/情报/改装件捷径、独立精英与关底 Boss！

import { SCENE_ASSETS } from './catalog.js?v=111';

export const DUNGEONS_S4 = [
  {
    id: 'dng_31', sector: 's4', zoneReq: 600, recommendedPower: 315, fuelEntry: 12, faction: 'eldritch',
    name: '9901 气象武器实验塔', short: '9901气象塔', banner: SCENE_ASSETS.zoneBlood,
    envEffect: '【冷核微波共振】实验塔周期性发射高频寒渊波干扰仪表；持有【9901密钥】可直穿主控机房免战拿铁证！',
    storyLink: '持有【9901密钥】走终极主控捷径！揭晓极寒灾难人工制造铁证',
    dropSummary: '气象武器铁证 / 绝密黑盒 / 芯片 / 75钻',
    clearReward: { weatherTruth: true, blackboxKeys: 1, techChips: 5, scrap: 70, bp: 9, diamonds: 75 },
    rooms: [
      {
        title: '塔基隔离闸 · 9901 虹膜安检厅',
        banner: SCENE_ASSETS.signalTower,
        desc: '高达三百米的银灰信号塔刺入暗红血雾，塔底钛金大门贴满“绝密 · 平流层冰核计划”封条，门禁读卡器仍在闪烁红光。',
        choices: [
          { label: '【9901 绝密密钥】直接刷入前七天黑匣截获的【9901 密钥】，免战乘 VIP 电梯直达冷核数据机房！', tag: '需9901密钥 · 零伤+气象铁证+黑盒×1+芯片3', kind: 'loot', reqIntel: 'tower_9901', reward: { weatherTruth: true, blackboxKeys: 1, techChips: 3, scrap: 30 }, armorDmg: 0 },
          { label: '【冷核频段联动】用截获的冷核频率骗过隔离闸警报，无伤进入底层线缆井', tag: '需冷核频段 · 零伤+芯片×2+废铁26', kind: 'loot', reqFlag: 'coldcore_freq', reward: { techChips: 2, scrap: 26 }, armorDmg: 0 },
          { label: '挂绞盘强撕隔离闸维修盖板，被防入侵电弧刮掉一层车甲', tag: '强拆闸门 · 车甲-14 / 芯片×2+废铁24', kind: 'loot', reward: { techChips: 2, scrap: 24 }, armorDmg: 14 },
          { label: '绕到塔基外侧冷却塔顺着排风坡道缓速切入下层', tag: '风道潜入 · 零伤+废铁16', kind: 'loot', reward: { scrap: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '中层谐振室 · 血雾全息幻影阵',
        banner: SCENE_ASSETS.monEldritch,
        desc: '微波阵列扭曲了整层空气，血雾凝结出六尊手持长戟的【冷核微波拟态影卫】，每次闪烁都在车窗上刻出诡异霜纹！',
        choices: [
          { label: '全开紫外驱雾与高能炮火，打散「冷核微波拟态影卫」！', tag: '怪谈精英(300战) · 爆晶核×3+驱雾弹×2', kind: 'combat', enemyName: '冷核微波拟态影卫', faction: 'eldritch', power: 300, isBoss: false, reward: { bioCrystals: 3, item: { id: 'it_flare', qty: 2 }, techChips: 2 } },
          { label: '拉断配电室备用蓄电池切断全息投影，趁暗穿过谐振室', tag: '断电绕过 · 零伤+芯片×1+废铁16', kind: 'loot', reward: { techChips: 1, scrap: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '塔顶发射台 · 寒渊冷核原型',
        banner: SCENE_ASSETS.monEldritch,
        desc: '暗红天幕在此处裂开漩涡！悬浮在超导环中央的【寒渊投影 · 冷核原型机】发出震碎耳膜的低频共鸣，四周空气瞬间凝成血色冰晶！',
        choices: [
          { label: '集火轰爆三组超导液氦冷却柱，彻底摧毁「寒渊投影 · 冷核原型机」！', tag: '关底 Boss(335战) · 75钻+气象铁证+黑盒', kind: 'combat', enemyName: '寒渊投影 · 冷核原型机', faction: 'eldritch', power: 335, isBoss: true, reward: { weatherTruth: true, techChips: 3, bioCrystals: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_32', sector: 's4', zoneReq: 620, recommendedPower: 322, fuelEntry: 12, faction: 'eldritch',
    name: '血雾深渊地下地铁枢纽', short: '血雾地铁枢纽', banner: SCENE_ASSETS.monEldritch,
    envEffect: '【幽灵鸣笛】每隔片刻便有看不见的幻影列车穿轨而过；持有【幽灵列车线索】或【紫外强光】可看清真轨逃生道',
    storyLink: '联动【幽灵列车北极号】血雾核心章与迷失车队日记',
    dropSummary: '变异晶核 / 驱雾弹 / 黄金 / 76钻',
    clearReward: { bioCrystals: 5, item: { id: 'it_flare', qty: 2 }, goldLoot: 5, bp: 9, diamonds: 76 },
    rooms: [
      {
        title: '换乘大厅 · 逆行时钟站牌',
        banner: SCENE_ASSETS.zoneBlood,
        desc: '七条地铁线交汇的巨大地下枢纽弥漫着暗红雾气，电子站牌上的时钟正在倒着走，每节报废车厢里都摆着写有不同年份的乘车票。',
        choices: [
          { label: '【幽灵列车联动】按北极号老车长留下的换乘口诀直穿 4 号暗道，零伤掘出整箱旧世金币与晶核！', tag: '需幽灵列车第6幕 · 零伤+黄金4+晶核×2', kind: 'loot', reqFlag: 'convoy_s6', reward: { goldLoot: 4, bioCrystals: 2, morale: 8 }, armorDmg: 0 },
          { label: '【强光联动】全功率开启【紫外破雾强光】照穿红雾幻象，安全绕开隐形陷坑拾取军需包', tag: '需紫外强光 · 零伤+驱雾弹×1+黄金2', kind: 'loot', reqUpgrade: 'searchlight', reward: { item: { id: 'it_flare', qty: 1 }, goldLoot: 2, scrap: 24 }, armorDmg: 0 },
          { label: '紧贴最外侧扶梯栏杆摸索前进，收集散落的行李箱与硬币', tag: '贴边潜行 · 零伤+黄金1+废铁20', kind: 'loot', reward: { goldLoot: 1, scrap: 20 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下编组轨 · 血霜检票幽影',
        banner: SCENE_ASSETS.monEldritch,
        desc: '漆黑铁轨上突然燃起一排幽红信号灯，十余名提着冰晶打孔钳的【血雾诡轨检票团】沿着车窗爬了上来！',
        choices: [
          { label: '启动车体高压防盗放电并齐射，轰散「血雾诡轨检票团」！', tag: '怪谈精英(308战) · 爆晶核×3+黄金2', kind: 'combat', enemyName: '血雾诡轨检票团', faction: 'eldritch', power: 308, isBoss: false, reward: { bioCrystals: 3, goldLoot: 2, scrap: 22 } },
          { label: '掰动道岔把车滑进废弃检修地沟避开巡逻幽影', tag: '道岔避险 · 零伤+废铁18', kind: 'loot', reward: { scrap: 18 }, armorDmg: 0 },
        ],
      },
      {
        title: '深渊折返环线 · 幽灵机车巢',
        banner: SCENE_ASSETS.monEldritch,
        desc: '一列通体缠绕血色冰链的蒸汽与磁悬浮混合怪物【血轨吞噬者 · 幽灵机车】从虚空隧道里冲出，车头大灯如两轮血月！',
        choices: [
          { label: '提前炸毁前方道岔逼它脱轨侧翻，绝杀「血轨吞噬者 · 幽灵机车」！', tag: '关底 Boss(342战) · 76钻+晶核×5+黄金5', kind: 'combat', enemyName: '血轨吞噬者 · 幽灵机车', faction: 'eldritch', power: 342, isBoss: true, reward: { bioCrystals: 4, goldLoot: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_33', sector: 's4', zoneReq: 640, recommendedPower: 330, fuelEntry: 12, faction: 'eldritch',
    name: '血雾极寒精神病院禁区', short: '血雾精神病院', banner: SCENE_ASSETS.hospital,
    envEffect: '【猩红妄念场】高浓度精神污染不断侵蚀士气；保留镇静药物或依靠【重装火焰喷射器】焚净走廊霉斑可稳住心神',
    storyLink: '联动血雾精神污染源头调查与苏婉医生的药理记录',
    dropSummary: '大量药品 / 变异晶核 / 绝密黑盒 / 78钻',
    clearReward: { med: 7, bioCrystals: 5, blackboxKeys: 1, morale: 15, bp: 9, diamonds: 78 },
    rooms: [
      {
        title: '封闭病区大厅 · 涂满红霜的病历墙',
        banner: SCENE_ASSETS.hospital,
        desc: '铁栅栏门上挂着上百把生锈剪刀，墙壁用暗红血冰写满同一句话：“雾里有声音在教我们怎么不觉得冷。”药房冷柜竟还亮着备用灯。',
        choices: [
          { label: '【喷火联动】用【重装火焰喷射器】一键烧净墙面猩红菌毯，零伤搬空药房冷柜里的全套特效药！', tag: '需火焰喷射器 · 零伤+药品5+士气+10', kind: 'loot', reqUpgrade: 'flamethrower', reward: { med: 5, morale: 10, scrap: 20 }, armorDmg: 0 },
          { label: '戴上隔音耳罩无视走廊耳语，速拿护士站急救箱与镇静剂', tag: '隔音速拿 · 零伤+药品3+晶核×1', kind: 'loot', reward: { med: 3, bioCrystals: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '电休克治疗层 · 妄念病患游荡群',
        banner: SCENE_ASSETS.monEldritch,
        desc: '几台老式电疗仪噼啪冒着蓝紫火花，一群双目赤红、拖着铁床架的【猩红妄念狂暴体】齐刷刷转过头来！',
        choices: [
          { label: '用驱雾强光破除幻觉，迎战「猩红妄念狂暴体」！', tag: '怪谈精英(316战) · 爆晶核×3+纳米贴片×1', kind: 'combat', enemyName: '猩红妄念狂暴体', faction: 'eldritch', power: 316, isBoss: false, reward: { bioCrystals: 3, item: { id: 'it_med_nano', qty: 1 }, med: 2 } },
          { label: '借电梯井滑绳绕开病房长廊直下院长档案室', tag: '梯井绕过 · 零伤+药品2', kind: 'loot', reward: { med: 2, scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '顶楼玻璃花房 · 猩红诊疗台',
        banner: SCENE_ASSETS.monEldritch,
        desc: '破碎穹顶下血雾翻涌，披着沾满冰晶白大褂的【妄念收割者 · 猩红院长】漂浮在半空，背后十二支巨型注射骨针齐齐对准车窗！',
        choices: [
          { label: '死守心神拉满全部重火轰穿诊疗台，终结「妄念收割者 · 猩红院长」！', tag: '关底 Boss(350战) · 78钻+7药品+黑盒', kind: 'combat', enemyName: '妄念收割者 · 猩红院长', faction: 'eldritch', power: 350, isBoss: true, reward: { bioCrystals: 4, med: 3, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_34', sector: 's4', zoneReq: 660, recommendedPower: 338, fuelEntry: 12, faction: 'mech',
    name: '失控高能电磁炮阵地', short: '高能电磁炮阵', banner: SCENE_ASSETS.signalTower,
    envEffect: '【高压电弧场】阵地电容每隔数秒向地面乱放闪电；装有【EMP护盾】或【太阳能矩阵】可反向窃电充满武器系统',
    storyLink: '联动沈秋武器设计师终极轨道炮蓝图验证',
    dropSummary: '军工芯片×6 / 废铁 / 永久战力+8 / 80钻',
    clearReward: { techChips: 6, scrap: 76, permAttack: 8, bp: 9, diamonds: 80 },
    rooms: [
      {
        title: '超级电容廊道 · 蓝弧跳电区',
        banner: SCENE_ASSETS.signalTower,
        desc: '二十座巨型军用电容柜像墓碑一样列在血雾里，失控的电弧在钢架间乱窜，空气里满是刺鼻臭氧味。',
        choices: [
          { label: '【护盾联动】开启【电磁EMP护盾】做避雷针，反向吸收电容余能永久强化车载火力！', tag: '需EMP护盾 · 零伤+永久战力+6+芯片×2', kind: 'loot', reqUpgrade: 'emp_shield', reward: { permAttack: 6, techChips: 2, scrap: 24 }, armorDmg: 0 },
          { label: '【光伏联动】接入【车顶太阳能稳压矩阵】导出富余电流，顺手搬走整排超导线圈', tag: '需太阳能板 · 零伤+芯片×2+废铁30', kind: 'loot', reqUpgrade: 'solar', reward: { techChips: 2, scrap: 30 }, armorDmg: 0 },
          { label: '等电弧充能间歇踩油门冲刺，顺路捡起地上的穿甲钨芯弹', tag: '间歇冲刺 · 零伤+穿甲弹×1+废铁20', kind: 'loot', reward: { item: { id: 'it_ap_shell', qty: 1 }, scrap: 20 }, armorDmg: 0 },
        ],
      },
      {
        title: '火控中继堡 · 激光导引哨兵',
        banner: SCENE_ASSETS.monMech,
        desc: '两台履带式【雷霆火控引导机兵】正在为主炮阵锁定目标，它们头顶旋转的相控阵雷达正把你的位置实时回传！',
        choices: [
          { label: '全火力点射相控阵雷达罩，瘫痪「雷霆火控引导机兵」！', tag: '机械精英(324战) · 爆芯片×3+EMP×1', kind: 'combat', enemyName: '雷霆火控引导机兵', faction: 'mech', power: 324, isBoss: false, reward: { techChips: 3, item: { id: 'it_emp', qty: 1 }, scrap: 26 } },
          { label: '沿着防雷地下电缆涵洞绕进炮台基座，避开正面雷射锁定', tag: '涵洞绕行 · 零伤+芯片×1+废铁16', kind: 'loot', reward: { techChips: 1, scrap: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '一号主轨炮台 · 雷神穹顶',
        banner: SCENE_ASSETS.monMech,
        desc: '炮管长达三十米的【轨炮堡垒 · 雷神一号】轰鸣转塔，导轨间爆出刺目蓝白等离子辉光，一发齐射足以轰平半座山头！',
        choices: [
          { label: '抢在它满蓄力前集火烧穿右侧供电母线，攻破「轨炮堡垒 · 雷神一号」！', tag: '关底 Boss(358战) · 80钻+芯片×6+永久战力', kind: 'combat', enemyName: '轨炮堡垒 · 雷神一号', faction: 'mech', power: 358, isBoss: true, reward: { techChips: 4, scrap: 45 } },
        ],
      },
    ],
  },
  {
    id: 'dng_35', sector: 's4', zoneReq: 680, recommendedPower: 346, fuelEntry: 13, faction: 'mutant',
    name: '霜骨巨兽冰窟繁殖巢', short: '霜骨巨兽巢', banner: SCENE_ASSETS.monMutant,
    envEffect: '【巨兽震波】冰窟岩顶挂满千斤钟乳冰刺，高分贝炮击可能震落冰锥；装有【防弹反应装甲】可稳吃碎冰反打',
    storyLink: '联动【极寒变异起源】终局霜骨生态链与护甲锻骨材料',
    dropSummary: '变异晶核×6 / 永久护甲+25 / 82钻',
    clearReward: { bioCrystals: 6, permArmor: 25, scrap: 68, bp: 10, diamonds: 82 },
    rooms: [
      {
        title: '冰窟外道 · 巨兽蜕皮骸骨堆',
        banner: SCENE_ASSETS.monMutant,
        desc: '高逾二十米的冰洞两侧堆满像白玉般坚硬的霜骨蜕甲，甚至连废弃装甲车都被巨兽当筑巢树枝衔进了洞口。',
        choices: [
          { label: '【重甲联动】凭【反应装甲】顶住头顶落冰，切割整块完整幼皇蜕骨焊补车体，永久提升护甲上限！', tag: '需反应装甲 · 零伤+护甲上限+15+晶核×2', kind: 'loot', reqUpgrade: 'reactive_armor', reward: { permArmor: 15, bioCrystals: 2, scrap: 24 }, armorDmg: 0 },
          { label: '【变异样本联动】识别出蜕骨旁的高纯晶核腺囊，精准剥离不惊动洞顶冰锥', tag: '需变异样本线索 · 零伤+晶核×3+药品2', kind: 'loot', reqFlag: 'bio_sample', reward: { bioCrystals: 3, med: 2 }, armorDmg: 0 },
          { label: '轻手轻脚挑走洞口散落的几块碎霜骨与残骸里的柴油桶', tag: '轻取撤步 · 零伤+晶核×1+柴油14L', kind: 'loot', reward: { bioCrystals: 1, fuel: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '孵卵暖穴 · 护巢霜骨幼兽群',
        banner: SCENE_ASSETS.monMutant,
        desc: '地热裂缝烤暖的冰窝里滚落着十几枚人高的蓝纹巨蛋，五头浑身覆盖骨盾的【护巢霜骨巨蜥】发出低沉咆哮堵住去路！',
        choices: [
          { label: '使用铝热火攻熔穿骨盾缝隙，清剿「护巢霜骨巨蜥群」！', tag: '异化精英(332战) · 爆晶核×4+口粮8', kind: 'combat', enemyName: '护巢霜骨巨蜥群', faction: 'mutant', power: 332, isBoss: false, reward: { bioCrystals: 4, food: 8, scrap: 22 } },
          { label: '投掷两份生肉口粮引开幼兽注意力，贴着暖穴冰壁滑进主巢', tag: '诱饵绕行 · 耗口粮3 / 零伤+晶核×2', kind: 'loot', costFood: 3, reward: { bioCrystals: 2, scrap: 18 }, armorDmg: 0 },
          { label: '沿着头顶冰拱夹缝硬挤过去，车顶刮落几片雪屑', tag: '夹缝强穿 · 车甲-9 / 废铁+20', kind: 'loot', reward: { scrap: 20 }, armorDmg: 9 },
        ],
      },
      {
        title: '冰窟主穹顶 · 霜骨霸主王座',
        banner: SCENE_ASSETS.monMutant,
        desc: '整座山腹骤然塌陷般震动！【极寒巨兽幼皇 · 霜骨霸主】扬起布满锯齿冰棘的巨尾扫碎半片岩柱，琥珀巨瞳死死锁住了你的钢铁列车！',
        choices: [
          { label: '专攻它胸口尚未完全骨化的发光软鳞，死战「极寒巨兽幼皇 · 霜骨霸主」！', tag: '关底 Boss(366战) · 82钻+晶核×6+护甲上限+25', kind: 'combat', enemyName: '极寒巨兽幼皇 · 霜骨霸主', faction: 'mutant', power: 366, isBoss: true, reward: { bioCrystals: 5, scrap: 42 } },
        ],
      },
    ],
  },
  {
    id: 'dng_36', sector: 's4', zoneReq: 700, recommendedPower: 354, fuelEntry: 13, faction: 'mech',
    name: '红砖水塔跨世黑匣密室', short: '跨世黑匣密室', banner: SCENE_ASSETS.crateBlackbox,
    envEffect: '【时间锚点畸变】密室内的金属物件呈现多重叠加残影；持有【前世密室坐标】可识别真门免触发时空警报',
    storyLink: '联动【跨世轮回黑匣密室】揭晓前世留下的跨周目宝库',
    dropSummary: '黄金×6 / 芯片 / 绝密黑盒×2 / 84钻',
    clearReward: { goldLoot: 6, techChips: 5, blackboxKeys: 2, trustCash: 35000, bp: 10, diamonds: 84 },
    rooms: [
      {
        title: '红砖水塔底井 · 刻着你字迹的铁门',
        banner: SCENE_ASSETS.crateBlackbox,
        desc: '血雾中矗立着一座格格不入的旧红砖水塔，塔底锈门内侧竟然用焊枪刻着你前世独有的签名与一串六位动态口令！',
        choices: [
          { label: '【轮回坐标联动】输入前世留给自己的密码，免触发影卫警报直接打开跨世寄存柜！', tag: '需轮回密室坐标 · 零伤+黑盒×1+信托¥2.5万+黄金3', kind: 'loot', reqFlag: 'loop_vault_coord', reward: { blackboxKeys: 1, trustCash: 25000, goldLoot: 3 }, armorDmg: 0 },
          { label: '【挂钩联动】用【重型拖拽挂钩】拉开卡死的砖塔暗井盖，顺着干井绳梯潜入中层', tag: '需拖拽挂钩 · 零伤+黄金2+芯片×2', kind: 'loot', reqUpgrade: 'hitch', reward: { goldLoot: 2, techChips: 2 }, armorDmg: 0 },
          { label: '硬破铁门门栓进入水塔底层，顺手抄走墙角密封袋里的金条', tag: '破锁进入 · 车甲-10 / 黄金2+废铁24', kind: 'loot', reward: { goldLoot: 2, scrap: 24 }, armorDmg: 10 },
          { label: '先仔细记录门上刻痕再从侧窗滑进走廊，避免触发正面防卫', tag: '侧窗潜入 · 零伤+芯片×1+废铁18', kind: 'loot', reward: { techChips: 1, scrap: 18 }, armorDmg: 0 },
        ],
      },
      {
        title: '水塔中层 · 镜像时钟防卫厅',
        banner: SCENE_ASSETS.monMech,
        desc: '四尊与你的座驾外形隐约相似的【时隙防卫机械影偶】从水银镜墙里一步踏出，炮口同步模仿着你的每一次转向！',
        choices: [
          { label: '反常规急刹变向打乱镜像同步，击碎「时隙防卫机械影偶」！', tag: '机械精英(340战) · 爆芯片×3+黑盒×1', kind: 'combat', enemyName: '时隙防卫机械影偶', faction: 'mech', power: 340, isBoss: false, reward: { techChips: 3, blackboxKeys: 1, goldLoot: 2 } },
          { label: '蒙住前大灯靠盲操倒车切入楼梯盲区甩开镜像扫描', tag: '熄灯盲穿 · 零伤+黄金1+废铁18', kind: 'loot', reward: { goldLoot: 1, scrap: 18 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下密室核心 · 黑匣锚点台',
        banner: SCENE_ASSETS.monMech,
        desc: '悬浮在青铜罗盘上的黑匣发出低频嗡鸣，通体流转银蓝数据的【时间锚点防卫影卫】举起高频光刃，考验你是否配得上前世遗产！',
        choices: [
          { label: '全炮共振轰碎罗盘外环护盾，击败「时间锚点防卫影卫」！', tag: '关底 Boss(374战) · 84钻+2黑盒+信托¥3.5万', kind: 'combat', enemyName: '时间锚点防卫影卫', faction: 'mech', power: 374, isBoss: true, reward: { techChips: 3, goldLoot: 3, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_37', sector: 's4', zoneReq: 725, recommendedPower: 362, fuelEntry: 13, faction: 'eldritch',
    name: '暗红血雾幽灵船坞', short: '血雾幽灵船坞', banner: SCENE_ASSETS.zoneBlood,
    envEffect: '【冻潮船钟】每当鬼雾中响起十二声铜钟，坞内碎冰便会上涌夹击车轮；装有【极地防滑雪地胎】可稳抓冻冰脱离',
    storyLink: '联动极寒海岸线废弃核动力破冰舰队档案',
    dropSummary: '废铁 / 黄金 / 驱雾弹 / 86钻',
    clearReward: { scrap: 92, goldLoot: 6, item: { id: 'it_flare', qty: 2 }, bioCrystals: 4, bp: 10, diamonds: 86 },
    rooms: [
      {
        title: '一号干船坞 · 倾斜巨锚坡道',
        banner: SCENE_ASSETS.zoneBlood,
        desc: '三万吨级核动力破冰船侧倾在结满血红海冰的干船坞里，生锈锚链垂进浓雾，沉闷的船钟声隔着雾墙一下下敲击心房。',
        choices: [
          { label: '【雪胎联动】凭【极地钉刺雪地胎】稳抓倾斜冰甲板，零伤开进船长室顺走航海黄金箱与舰队密档！', tag: '需雪地胎 · 零伤+黄金4+废铁34', kind: 'loot', reqUpgrade: 'snow_tires', reward: { goldLoot: 4, scrap: 34 }, armorDmg: 0 },
          { label: '沿船坞底部维修台阶缓步前行，拆下成排耐寒铜缆与救生口粮', tag: '坞底拾荒 · 零伤+废铁32+口粮6', kind: 'loot', reward: { scrap: 32, food: 6 }, armorDmg: 0 },
        ],
      },
      {
        title: '破冰船机舱 · 霜锈水手幽影',
        banner: SCENE_ASSETS.monEldritch,
        desc: '漆黑主机房里传出整齐的铁靴踏步声，一队浑身挂满红冰缆绳的【血雾冻海舰员灵】正拖着鱼叉炮涌出舱门！',
        choices: [
          { label: '点燃船舱残存机油封路反击，驱散「血雾冻海舰员灵」！', tag: '怪谈精英(348战) · 爆晶核×3+驱雾弹×1+黄金2', kind: 'combat', enemyName: '血雾冻海舰员灵', faction: 'eldritch', power: 348, isBoss: false, reward: { bioCrystals: 3, item: { id: 'it_flare', qty: 1 }, goldLoot: 2 } },
          { label: '趁血钟回响间隙从烟囱检修通道滑进上层舰桥', tag: '烟囱绕行 · 零伤+废铁20+黄金1', kind: 'loot', reward: { scrap: 20, goldLoot: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '指挥舰桥 · 猩红破冰舰首',
        banner: SCENE_ASSETS.monEldritch,
        desc: '整艘破冰船的钢铁意志与血雾异变融为一体，化作覆盖半个舰桥的巨型幽影【猩红破冰舰灵】，挥动凝冰船艏劈浪压来！',
        choices: [
          { label: '轰碎主舵轮中央发光的红霜罗盘，彻底超度「猩红破冰舰灵」！', tag: '关底 Boss(382战) · 86钻+92废铁+6黄金', kind: 'combat', enemyName: '猩红破冰舰灵', faction: 'eldritch', power: 382, isBoss: true, reward: { scrap: 48, goldLoot: 4, bioCrystals: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_38', sector: 's4', zoneReq: 750, recommendedPower: 372, fuelEntry: 13, faction: 'mech',
    name: '旧世科研总院地下9层', short: '科研总院地下9层', banner: SCENE_ASSETS.workbench,
    envEffect: '【逻辑防火墙】每一扇防爆门都由 AI 实时更换校验码；持有【寒霜智脑第7幕线索】可直接覆盖门禁权限',
    storyLink: '联动【失控寒霜智脑】主脑觉醒章与人类火种数据库',
    dropSummary: '军工芯片×7 / 变异晶核 / 绝密黑盒 / 88钻',
    clearReward: { techChips: 7, bioCrystals: 4, blackboxKeys: 1, scrap: 72, bp: 10, diamonds: 88 },
    rooms: [
      {
        title: '地下7层 · 超算液冷阵列厅',
        banner: SCENE_ASSETS.workbench,
        desc: '百排黑色服务器机柜浸泡在透明氟化液里，指示灯像千万只蓝眼睛同时转向你。广播里响起冷漠电子音：“检测到未授权碳基驾驶员。”',
        choices: [
          { label: '【智脑线索联动】注入前序截获的管理员根密钥，直接接管液冷厅提取成箱军用超算芯片！', tag: '需智脑第7幕 · 零伤+芯片×4+黑盒×1', kind: 'loot', reqFlag: 'ai_s7', reward: { techChips: 4, blackboxKeys: 1, scrap: 24 }, armorDmg: 0 },
          { label: '用物理剪切钳断开副机柜光纤，抢在报警前顺走两盘芯片组', tag: '物理断纤 · 零伤+芯片×2+废铁24', kind: 'loot', reward: { techChips: 2, scrap: 24 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下8层 · 洁净室激光卫队',
        banner: SCENE_ASSETS.monMech,
        desc: '无尘实验室玻璃幕墙齐齐降下，四台装备高能切割激光的【科研院自律守望机甲】滑行封锁了直达 9 层的重型货梯！',
        choices: [
          { label: '用烟雾弹散射激光束后近身重炮轰杀「自律守望机甲」！', tag: '机械精英(358战) · 爆芯片×3+EMP×1', kind: 'combat', enemyName: '科研院自律守望机甲', faction: 'mech', power: 358, isBoss: false, reward: { techChips: 3, item: { id: 'it_emp', qty: 1 }, scrap: 26 } },
          { label: '打碎液冷管制造满地绝缘白雾，滑入消防楼梯直下 9 层', tag: '雾遁下层 · 零伤+芯片×1+废铁16', kind: 'loot', reward: { techChips: 1, scrap: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下9层 · 球形主脑审判庭',
        banner: SCENE_ASSETS.monMech,
        desc: '占据三层楼高的全息棱镜缓缓展开，机械臂承载着银白人形内核——【寒霜智脑分身 · 逻辑审判者】冷酷宣判：“唯有抹除低效碳基，方能延续文明。”',
        choices: [
          { label: '用钢铁车轮碾碎它的冷血算式，摧毁「寒霜智脑分身 · 逻辑审判者」！', tag: '关底 Boss(392战) · 88钻+芯片×7+黑盒', kind: 'combat', enemyName: '寒霜智脑分身 · 逻辑审判者', faction: 'mech', power: 392, isBoss: true, reward: { techChips: 4, bioCrystals: 3, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_39', sector: 's4', zoneReq: 775, recommendedPower: 382, fuelEntry: 14, faction: 'human',
    name: '暗网走私冰雪大地窖', short: '暗网冰雪地窖', banner: SCENE_ASSETS.evGold,
    envEffect: '【黑帮诡雷网】地窖货架暗藏连环绊雷；持有【鸦爷金库线索】或装有【重型防撞梁】可强破暗墙直抄真窖',
    storyLink: '联动【鸦爷走私帝国】血雾暗网终极金库与叛徒清算',
    dropSummary: '黄金×8 / 跨世信托+¥4万 / 绝密黑盒 / 90钻',
    clearReward: { goldLoot: 8, trustCash: 40000, blackboxKeys: 1, fuel: 25, bp: 11, diamonds: 90 },
    rooms: [
      {
        title: '冰窖前厅 · 冻肉墙后的假账房',
        banner: SCENE_ASSETS.evGold,
        desc: '表面看只是座囤满冻牛羊肉的乡村大冰窖，但扒开最里排冻肉墙，背后竟藏着成堆军火箱与防潮防弹的暗网金库通道！',
        choices: [
          { label: '【鸦爷金库联动】按鸦爷给的暗门砖序按下三块冰砖，避开全套绊雷直搬核心金条箱！', tag: '需走私金库线索 · 零伤+黄金5+信托¥2.5万', kind: 'loot', reqFlag: 'smuggler_vault', reward: { goldLoot: 5, trustCash: 25000, fuel: 14 }, armorDmg: 0 },
          { label: '【撞梁联动】用【重型防撞钢梁】直接撞开侧面未设雷的砖墙，扫走整排军火弹药与金块', tag: '需防撞梁 · 零伤+黄金3+穿甲弹×1', kind: 'loot', reqUpgrade: 'bumper', reward: { goldLoot: 3, item: { id: 'it_ap_shell', qty: 1 }, scrap: 24 }, armorDmg: 0 },
          { label: '小心剪断入口两根绊雷铁丝，稳稳拿走前厅外围金袋与口粮', tag: '排雷搜刮 · 零伤+黄金2+口粮6', kind: 'loot', reward: { goldLoot: 2, food: 6 }, armorDmg: 0 },
        ],
      },
      {
        title: '暗网分拣库 · 走私武装打手队',
        banner: SCENE_ASSETS.evRaider,
        desc: '叛逃鸦爷的【血雾走私武装私兵】推倒整排货架当掩体，扛着火箭筒和连发霰弹枪封死地窖主通道！',
        choices: [
          { label: '全火力压制货架掩体，清剿「血雾走私武装私兵」！', tag: '武装精英(368战) · 爆黄金×4+柴油18L', kind: 'combat', enemyName: '血雾走私武装私兵', faction: 'human', power: 368, isBoss: false, reward: { goldLoot: 4, fuel: 18, scrap: 24 } },
          { label: '放空一排液氮冷气管淹没大厅视线，趁乱摸进内层密窖', tag: '冷雾突围 · 零伤+黄金2', kind: 'loot', reward: { goldLoot: 2, scrap: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下冰窖最深处 · 屠夫金砖厅',
        banner: SCENE_ASSETS.monBoss,
        desc: '左手装满改装链锯铁钩的【血雾走私王 · 断指屠夫】坐在一台镀金防爆铲车里狂笑，身后的冰壁里冻着上百根标准金砖与黑盒！',
        choices: [
          { label: '轰碎铲车防弹玻璃与液压油管，结果「血雾走私王 · 断指屠夫」！', tag: '关底 Boss(402战) · 90钻+8黄金+信托¥4万', kind: 'combat', enemyName: '血雾走私王 · 断指屠夫', faction: 'human', power: 402, isBoss: true, reward: { goldLoot: 5, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_40', sector: 's4', zoneReq: 800, recommendedPower: 392, fuelEntry: 14, faction: 'eldritch',
    name: '血月祭坛冻土裂谷', short: '血月冻土裂谷', banner: SCENE_ASSETS.monEldritch,
    envEffect: '【血月潮汐】裂谷上空低垂着扭曲的暗红血月，所有怪谈敌人护盾大增；携【紫外强光】或【电磁轨炮】可斩断献祭光柱',
    storyLink: '联动血月异变大潮与第四战区终极封印破除',
    dropSummary: '变异晶核×6 / 芯片 / 绝密黑盒×2 / 92钻',
    clearReward: { bioCrystals: 6, techChips: 5, blackboxKeys: 2, permAttack: 8, bp: 11, diamonds: 92 },
    rooms: [
      {
        title: '裂谷边缘 · 冰封黑石碑林',
        banner: SCENE_ASSETS.zoneBlood,
        desc: '百米宽的大地裂谷冒着暗红寒气，十二根刻满逆转星图的黑曜石碑围成圆阵，无数冻僵的旧世探险车头朝圆心诡异停放。',
        choices: [
          { label: '【强光联动】开启【紫外破雾强光】对准中心石碑反向折射，震碎血月幻境白捡探险队遗留黑盒！', tag: '需紫外强光 · 零伤+黑盒×1+晶核×3', kind: 'loot', reqUpgrade: 'searchlight', reward: { blackboxKeys: 1, bioCrystals: 3, scrap: 26 }, armorDmg: 0 },
          { label: '逐辆搜检边缘冻结的探险车后备箱，带走军用驱雾弹与精炼油料', tag: '边缘搜检 · 零伤+驱雾弹×2+柴油16L', kind: 'loot', reward: { item: { id: 'it_flare', qty: 2 }, fuel: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '裂谷中段 · 血月朝圣异化群',
        banner: SCENE_ASSETS.monEldritch,
        desc: '几十道拖着长长冰影的【血月无面朝圣者】从裂谷岩缝里攀爬而出，齐声发出令人大脑嗡鸣的低频吟唱！',
        choices: [
          { label: '全车喇叭对轰打断诡异吟唱，扫平「血月无面朝圣者」！', tag: '怪谈精英(378战) · 爆晶核×4+驱动芯片×2', kind: 'combat', enemyName: '血月无面朝圣者', faction: 'eldritch', power: 378, isBoss: false, reward: { bioCrystals: 4, techChips: 2, goldLoot: 2 } },
          { label: '关掉所有电子屏幕顺着裂谷底部的干涸冰河潜入祭坛背面', tag: '冰河绕后 · 零伤+晶核×2+废铁20', kind: 'loot', reward: { bioCrystals: 2, scrap: 20 }, armorDmg: 0 },
        ],
      },
      {
        title: '裂谷最深处 · 血月织梦祭坛',
        banner: SCENE_ASSETS.monEldritch,
        desc: '暗红天穹垂下三道血霜光柱，形如千眼冰蝶的【寒渊织梦主宰】在祭坛上空张开百米光翼，第四战区所有的血雾皆由它呼吸吐出！',
        choices: [
          { label: '倾泻全列车终极火力击碎主宰核心，撕裂血雾迎向极夜方舟！', tag: '关底 Boss(415战) · 92钻+2黑盒+永久战力+8', kind: 'combat', enemyName: '寒渊织梦主宰', faction: 'eldritch', power: 415, isBoss: true, reward: { bioCrystals: 5, blackboxKeys: 1, techChips: 3 } },
        ],
      },
    ],
  },
];
