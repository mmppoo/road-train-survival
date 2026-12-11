// 第三战区 · 酸雨重工（380–600km）：10 座 100% 独立手写多层副本（绝无模板批量生成！）
// 每座副本均具备专属环境机制、独特解谜/情报/改装件捷径、独立精英与关底 Boss！

import { SCENE_ASSETS } from './catalog.js?v=111';

export const DUNGEONS_S3 = [
  {
    id: 'dng_21', sector: 's3', zoneReq: 380, recommendedPower: 220, fuelEntry: 10, faction: 'mutant',
    name: '731 酸雨化工母厂', short: '731化工母厂', banner: SCENE_ASSETS.zoneAcid,
    envEffect: '【强酸雾蚀】露天罐区酸雾持续咬穿漆面；携带【林博士样本线索】或启动碱性喷淋可零伤通往母液库',
    storyLink: '联动【极寒变异起源】林博士血清线与蚀骨母皇真相',
    dropSummary: '变异晶核×5 / 永久战力+5 / 绝密黑盒 / 55钻',
    clearReward: { bioCrystals: 5, permAttack: 5, blackboxKeys: 1, scrap: 55, bp: 6, diamonds: 55 },
    rooms: [
      {
        title: '一号中和车间 · 强酸喷淋廊道',
        banner: SCENE_ASSETS.zoneAcid,
        desc: '三座四十米高的硫酸蒸馏塔正滋滋冒着黄绿酸雾，地面瓷砖被咬出蜂窝状深坑。控制廊窗后亮着石灰碱中和阀的绿灯。',
        choices: [
          { label: '【生物线索联动】按林博士笔记配比启动顶棚碱性中和喷淋，零伤洗净酸雾直取血清箱！', tag: '需变异样本线索 · 零伤+晶核×2+药品3', kind: 'loot', reqFlag: 'bio_sample', reward: { bioCrystals: 2, med: 3, scrap: 22 }, armorDmg: 0 },
          { label: '把车身涂满库存黄油顶着酸雾强穿廊道，顺手拆走耐酸合金阀门', tag: '硬扛酸雾 · 车甲-12 / 废铁+28+芯片1', kind: 'loot', reward: { scrap: 28, techChips: 1 }, armorDmg: 12 },
          { label: '贴着下风口废弃管道绕行半圈避开主酸池', tag: '绕风潜行 · 零伤+废铁14', kind: 'loot', reward: { scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '三号反应釜 · 蚀骨酸液池',
        banner: SCENE_ASSETS.monMutant,
        desc: '炸裂的发酵釜底部泡着半池发光腐液，四头背甲滴落强酸的【蚀骨化工爬行兽】顺着管道壁滑了下来，吐出的酸箭在地上滋出青烟！',
        choices: [
          { label: '先打爆反应釜侧壁液氮管冻住酸池，再迎战「蚀骨化工爬行兽群」！', tag: '异化精英(205战) · 爆晶核×3+燃烧弹×1', kind: 'combat', enemyName: '蚀骨化工爬行兽群', faction: 'mutant', power: 205, isBoss: false, reward: { bioCrystals: 3, item: { id: 'it_thermite', qty: 1 }, scrap: 20 } },
          { label: '倒车绕过反应釜栈桥，沿二层天车钢梁潜入废液核心', tag: '栈桥绕行 · 零伤+口粮4', kind: 'loot', reward: { food: 4, scrap: 12 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下母液穹顶 · 蚀骨巢穴',
        banner: SCENE_ASSETS.monMutant,
        desc: '整座化工厂最深处的球形储罐被硬生生撑破，体长二十米的【蚀骨母皇 · 酸骸巨蜥】盘踞在发蓝光的原液堆上，腹下压着一只军工绝密黑盒！',
        choices: [
          { label: '全炮锁定母皇腹下发光腺体，死战「蚀骨母皇 · 酸骸巨蜥」！', tag: '关底 Boss(232战) · 55钻+黑盒+永久战力', kind: 'combat', enemyName: '蚀骨母皇 · 酸骸巨蜥', faction: 'mutant', power: 232, isBoss: true, reward: { bioCrystals: 3, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_22', sector: 's3', zoneReq: 400, recommendedPower: 228, fuelEntry: 10, faction: 'mech',
    name: '重型炼钢厂一号高炉', short: '一号高炉', banner: SCENE_ASSETS.salvageDepot,
    envEffect: '【余热炽浪】高炉残存千度余温使车载暖气过载；装有【反应装甲】或放空冷却水幕可免受热浪烫伤',
    storyLink: '联动熔炉车厢图纸与耐寒特种合金锻造工艺',
    dropSummary: '海量废铁 / 芯片 / 铝热燃烧弹 / 56钻',
    clearReward: { scrap: 95, techChips: 3, item: { id: 'it_thermite', qty: 2 }, bp: 6, diamonds: 56 },
    rooms: [
      {
        title: '高炉出铁口 · 凝固铁水沟',
        banner: SCENE_ASSETS.salvageDepot,
        desc: '极寒降临那天炼钢厂正在出钢，整条铁水沟半凝固成暗红发光的金属河，热浪和寒风对冲卷起漫天铁屑火星。',
        choices: [
          { label: '【重甲联动】凭【反应装甲】硬顶热浪，开进炉前平台搬空整垛军工特种钢锭！', tag: '需反应装甲 · 零伤+废铁52+芯片1', kind: 'loot', reqUpgrade: 'reactive_armor', reward: { scrap: 52, techChips: 1 }, armorDmg: 0 },
          { label: '先砸开循环冷却水阀喷出白雾降温，再稳步收取浇铸模里的合金块', tag: '降温取料 · 零伤+废铁32', kind: 'loot', reward: { scrap: 32, morale: 4 }, armorDmg: 0 },
          { label: '直接加速冲过余热铁水沟，顺路拖走一台半埋的电磁吊钩', tag: '高温强冲 · 车甲-10 / 废铁+45', kind: 'loot', reward: { scrap: 45, fuel: 4 }, armorDmg: 10 },
        ],
      },
      {
        title: '连铸机长廊 · 暴走锻压机械臂',
        banner: SCENE_ASSETS.monMech,
        desc: '失去指令的六台【红热锻压机器人】把你的列车当成了待轧钢坯，抡着烧红的百吨液压锤拦住通道！',
        choices: [
          { label: '贴近盲区点射液压软管，迎战「暴走锻压机兵队」！', tag: '机械精英(214战) · 爆芯片×2+废铁35', kind: 'combat', enemyName: '暴走锻压机兵队', faction: 'mech', power: 214, isBoss: false, reward: { techChips: 2, scrap: 35 } },
          { label: '趁吊车换轨空隙贴墙钻进地下出渣通道绕开机械臂', tag: '渣道潜行 · 零伤+废铁18', kind: 'loot', reward: { scrap: 18 }, armorDmg: 0 },
        ],
      },
      {
        title: '一号主高炉炉心 · 炼狱熔池',
        banner: SCENE_ASSETS.monMech,
        desc: '由整套炼钢炉维护机甲与凝固钢水熔合而成的【熔铁泰坦 · 钢水巨像】撕开炉门踏出，胸口炉膛咆哮着橙红烈焰！',
        choices: [
          { label: '集中火力击碎它胸口耐火砖护板，终结「熔铁泰坦 · 钢水巨像」！', tag: '关底 Boss(240战) · 56钻+海量废铁+燃烧弹', kind: 'combat', enemyName: '熔铁泰坦 · 钢水巨像', faction: 'mech', power: 240, isBoss: true, reward: { scrap: 48, techChips: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_23', sector: 's3', zoneReq: 420, recommendedPower: 235, fuelEntry: 10, faction: 'mutant',
    name: '酸蚀核废水处理池', short: '核废水处理池', banner: SCENE_ASSETS.shopBio,
    envEffect: '【辐射腐潮】深池不定时翻涌高能蓝光泡泡；提前激活离心过滤泵可换取永久抗寒体质强化',
    storyLink: '联动林博士地下实验室深水样本回收支线',
    dropSummary: '变异晶核 / 药品 / 永久保暖+6 / 58钻',
    clearReward: { bioCrystals: 4, med: 5, permHeat: 6, scrap: 48, bp: 6, diamonds: 58 },
    rooms: [
      {
        title: '沉淀一池 · 蓝光栅格走廊',
        banner: SCENE_ASSETS.shopBio,
        desc: '半个足球场大的沉淀池漂满荧光冰渣，盖革计数器在仪表台上疯响。池边化验室里倒扣着一排密封铅罐。',
        choices: [
          { label: '启动备用离心泵抽干北侧浅池，零伤打捞铅罐里的抗辐射疫苗与晶核', tag: '抽水排险 · 零伤+药品3+晶核×2', kind: 'loot', reward: { med: 3, bioCrystals: 2 }, armorDmg: 0 },
          { label: '挂绞盘硬拖沉在池心的铅封核电池盒，任由酸浪拍打底盘', tag: '强捞核匣 · 车甲-11 / 芯片×2+黄金2', kind: 'loot', reward: { techChips: 2, goldLoot: 2 }, armorDmg: 11 },
        ],
      },
      {
        title: '生物滤膜井 · 寄生吸盘群',
        banner: SCENE_ASSETS.monMutant,
        desc: '几十条手臂粗的【荧光腐液电鳗群】盘绕在过滤滚筒上，一旦车轮震动便齐齐射出带电酸粘液！',
        choices: [
          { label: '开启外置放火喷管烤干粘液，迎战「荧光腐液电鳗群」！', tag: '异化精英(222战) · 爆晶核×3+药品2', kind: 'combat', enemyName: '荧光腐液电鳗群', faction: 'mutant', power: 222, isBoss: false, reward: { bioCrystals: 3, med: 2, scrap: 20 } },
          { label: '彻底熄火滑过橡皮检修桥，不惊动水下电鳗直奔深井', tag: '静默滑桥 · 零伤+废铁16', kind: 'loot', reward: { scrap: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '主蓄液深槽 · 腐渊漩涡',
        banner: SCENE_ASSETS.monMutant,
        desc: '直径八米的吸盘口器猛然冲破蓝光冰面！【腐液深渊水蛭王】甩出三条布满倒刺的肉鞭，要把整辆车拖入核废深槽！',
        choices: [
          { label: '将高温弹药灌进它张开的吸盘腔，斩杀「腐液深渊水蛭王」！', tag: '关底 Boss(248战) · 58钻+永久保暖+6', kind: 'combat', enemyName: '腐液深渊水蛭王', faction: 'mutant', power: 248, isBoss: true, reward: { bioCrystals: 3, med: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_24', sector: 's3', zoneReq: 440, recommendedPower: 242, fuelEntry: 10, faction: 'human',
    name: '黑市地下拍卖黑库', short: '地下拍卖黑库', banner: SCENE_ASSETS.evGold,
    envEffect: '【暗道机关】黑库布满假拍品陷阱；持有【拍卖托儿情报】或【走私暗线】可直抄二楼密室横扫真金白银',
    storyLink: '持有【拍卖托儿情报】可走二楼密道！联动鸦爷地下黑市线',
    dropSummary: '海量黄金 / 绝密黑盒 / 跨世信托+¥2.5万 / 60钻',
    clearReward: { goldLoot: 7, blackboxKeys: 1, trustCash: 25000, bp: 6, diamonds: 60 },
    rooms: [
      {
        title: '地下拍卖大厅 · 镀金展台',
        banner: SCENE_ASSETS.evGold,
        desc: '倒塌的水晶吊灯埋在冰屑里，展台上陈列着一排标价天价的“古董金砖”——但仔细看底部焊缝，里面全是包铁铅块！',
        choices: [
          { label: '【情报警捷】凭【拍卖托儿情报】跳过假展台，拧开暗墙壁灯直入二楼真品保险室！', tag: '需拍卖情报 · 零伤+黄金4+黑盒×1', kind: 'loot', reqIntel: 'auction_scam', reward: { goldLoot: 4, blackboxKeys: 1, scrap: 24 }, armorDmg: 0 },
          { label: '【黑市暗线】对监控打出鸦爷手势暗号，让自动铁闸让出账房密道', tag: '需走私暗线 · 零伤+黄金3+信托¥1.5万', kind: 'loot', reqFlag: 'smuggler_deal', reward: { goldLoot: 3, trustCash: 15000 }, armorDmg: 0 },
          { label: '逐个敲击展台辨别真伪，只挑走角落两块真金条与一箱洋酒口粮', tag: '稳健鉴真 · 零伤+黄金2+口粮5', kind: 'loot', reward: { goldLoot: 2, food: 5 }, armorDmg: 0 },
        ],
      },
      {
        title: 'VIP 验货廊 · 毒气激光闸',
        banner: SCENE_ASSETS.evRaider,
        desc: '黑市雇佣的【黑库私兵清道夫】端着改制霰弹枪从双层防弹玻璃后现身，红点瞄准线密密麻麻锁死你的驾驶舱！',
        choices: [
          { label: '拉烟撞碎防弹展柜做掩体，全歼「黑库私兵清道夫」！', tag: '武装精英(228战) · 爆黄金×3+穿甲弹×1', kind: 'combat', enemyName: '黑库私兵清道夫', faction: 'human', power: 228, isBoss: false, reward: { goldLoot: 3, item: { id: 'it_ap_shell', qty: 1 }, scrap: 22 } },
          { label: '丢出两桶柴油制造浓烟瘫痪红外感应，沿货运坡道溜进金库外厅', tag: '烟幕潜行 · 耗油4L / 零伤+黄金1', kind: 'loot', costFuel: 4, reward: { goldLoot: 1, scrap: 16 }, armorDmg: 0 },
          { label: '钻进通风管缓慢爬行绕过验货厅，衣甲被铁皮划破些许', tag: '风管绕行 · 车甲-6 / 废铁+14', kind: 'loot', reward: { scrap: 14 }, armorDmg: 6 },
        ],
      },
      {
        title: '地下三层 · 蛇纹密码总金库',
        banner: SCENE_ASSETS.monBoss,
        desc: '满口镶金牙的【黑市金库卫队长 · 毒蛇】跨坐在一台改装防弹运钞车上，车顶双管火神炮疯狂预热，誓死守卫满屋金条与信托密钥！',
        choices: [
          { label: '穿甲炮直轰运钞车前轴油箱，击溃「黑市金库卫队长 · 毒蛇」！', tag: '关底 Boss(255战) · 60钻+7黄金+信托', kind: 'combat', enemyName: '黑市金库卫队长 · 毒蛇', faction: 'human', power: 255, isBoss: true, reward: { goldLoot: 4, supplyKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_25', sector: 's3', zoneReq: 465, recommendedPower: 250, fuelEntry: 11, faction: 'mech',
    name: '废弃主战坦克兵工厂', short: '坦克兵工厂', banner: SCENE_ASSETS.monMech,
    envEffect: '【自动炮试射场】厂区校炮靶道仍按旧日程定时开火；装有【电磁轨炮】可反制激光测距仪零伤穿行',
    storyLink: '联动雷震军工残部重火力重启计划',
    dropSummary: '军工芯片 / 废铁 / 穿甲弹 / 空投钥匙 / 60钻',
    clearReward: { techChips: 4, scrap: 68, item: { id: 'it_ap_shell', qty: 2 }, supplyKeys: 2, bp: 6, diamonds: 60 },
    rooms: [
      {
        title: '总装车间 · 履带吊装线',
        banner: SCENE_ASSETS.garageMod,
        desc: '十二辆半成品主战坦克整齐排在百米流水线上，车体炮塔悬在半空。每间隔二十秒，测试靶道就会自动发出一轮实弹校射。',
        choices: [
          { label: '【轨炮联动】用【电磁轨炮】精准打掉顶棚激光测距仪，全线停火后从容洗劫军工弹药架！', tag: '需电磁轨炮 · 零伤+芯片×2+穿甲弹×2', kind: 'loot', reqUpgrade: 'rail_cannon', reward: { techChips: 2, item: { id: 'it_ap_shell', qty: 2 }, scrap: 30 }, armorDmg: 0 },
          { label: '掐表听炮声间隔分三段冲刺，顺路卸下几块复合装甲板', tag: '掐点突进 · 零伤+废铁32+芯片1', kind: 'loot', reward: { scrap: 32, techChips: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '炮塔测试场 · 自主校射炮座群',
        banner: SCENE_ASSETS.monMech,
        desc: '四座固定在水泥墩上的【自动校射125mm炮塔】同时转过黑洞洞的炮口，火控雷达发出了令人头皮发麻的锁定蜂鸣！',
        choices: [
          { label: '急打方向蛇形机动贴脸轰碎底座，拔掉「自动校射炮塔阵」！', tag: '机械精英(236战) · 爆芯片×2+空投钥匙×1', kind: 'combat', enemyName: '自动校射125mm炮塔阵', faction: 'mech', power: 236, isBoss: false, reward: { techChips: 2, supplyKeys: 1, scrap: 26 } },
          { label: '沿地下排烟电缆沟潜行绕到炮塔群背后切断总闸', tag: '电缆沟绕后 · 零伤+芯片1', kind: 'loot', reward: { techChips: 1, scrap: 15 }, armorDmg: 0 },
        ],
      },
      {
        title: '终检试车场 · 99号重装擂台',
        banner: SCENE_ASSETS.monMech,
        desc: '编号 009 的【失控99式重装测试车】碾碎钢化玻璃大门轰然驶出！加挂全套主动防御系统的它，把你标定成了终极实弹标靶！',
        choices: [
          { label: '诱发它消耗完主动拦截弹后饱和灌顶，瘫痪「失控99式重装测试车」！', tag: '关底 Boss(264战) · 60钻+芯片×4+钥匙×2', kind: 'combat', enemyName: '失控99式重装测试车', faction: 'mech', power: 264, isBoss: true, reward: { techChips: 3, scrap: 42 } },
        ],
      },
    ],
  },
  {
    id: 'dng_26', sector: 's3', zoneReq: 485, recommendedPower: 258, fuelEntry: 11, faction: 'mutant',
    name: '林博士地下基因冷库', short: '基因冷库', banner: SCENE_ASSETS.shopBio,
    envEffect: '【液氮超冷】冷库恒温零下160度会瞬间冻僵普通电路；携带【共生体线索】或装有【柴暖系统】可激活保温阀',
    storyLink: '联动【极寒变异共生】第2幕深层基因秘库',
    dropSummary: '变异晶核 / 永久战力+10 / 药品 / 62钻',
    clearReward: { bioCrystals: 5, permAttack: 10, med: 4, bp: 7, diamonds: 62 },
    rooms: [
      {
        title: '负二层 · 液氮培养皿阵列',
        banner: SCENE_ASSETS.shopBio,
        desc: '三百根玻璃柱浸泡在幽蓝液氮里，里面悬浮着各种耐寒变异兽胚胎。控制台终端不断跳出“零号样本心跳异常”的红字。',
        choices: [
          { label: '【共生体联动】输入林博士共生密钥解冻备用强化仓，直接注射零号抗寒血清！', tag: '需变异共生线索 · 零伤+永久战力+5+晶核×2', kind: 'loot', reqFlag: 'bio_symbiote', reward: { permAttack: 5, bioCrystals: 2, med: 2 }, armorDmg: 0 },
          { label: '【柴暖联动】外接车载【柴暖系统】给主控台解冻，完整导出培养箱里的活性晶核', tag: '需柴暖系统 · 零伤+晶核×2+芯片1', kind: 'loot', reqUpgrade: 'heater', reward: { bioCrystals: 2, techChips: 1, scrap: 18 }, armorDmg: 0 },
          { label: '裹紧厚棉袄快速撬开最外排两个低温样本盒', tag: '速拿速撤 · 车甲-8 / 晶核×2+药品2', kind: 'loot', reward: { bioCrystals: 2, med: 2 }, armorDmg: 8 },
          { label: '顺手拿走入口消毒柜里的常规抗寒针与废铝罐', tag: '保守搜刮 · 零伤+药品2+废铁14', kind: 'loot', reward: { med: 2, scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '负三层 · 破损解剖观察厅',
        banner: SCENE_ASSETS.monMutant,
        desc: '厚达十厘米的观察玻璃被从内侧拍碎，三头全身覆满白霜骨刺的【冰棘基因猎手】正撕扯着残破的防化服！',
        choices: [
          { label: '倒车引它们踩进泄漏液氮区减速，集火剿灭「冰棘基因猎手」！', tag: '异化精英(244战) · 爆晶核×3+纳米贴片×1', kind: 'combat', enemyName: '冰棘基因猎手群', faction: 'mutant', power: 244, isBoss: false, reward: { bioCrystals: 3, item: { id: 'it_med_nano', qty: 1 }, scrap: 22 } },
          { label: '放下紧急防火卷帘门把它们锁在解剖厅里，自己从标本梯井滑下', tag: '卷帘封锁 · 零伤+药品1+废铁14', kind: 'loot', reward: { med: 1, scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '负四层 · 零号极低温收容室',
        banner: SCENE_ASSETS.monMutant,
        desc: '厚重钛合金收容门轰然飞出十米！身高四米、双臂凝结蓝冰巨拳的【失控实验体 · 零号雪猿】捶胸咆哮，震得整座冷库冰柱簌簌坠落！',
        choices: [
          { label: '全火力压制它肩部外露的抑制器接口，击败「失控实验体 · 零号雪猿」！', tag: '关底 Boss(272战) · 62钻+永久战力+10', kind: 'combat', enemyName: '失控实验体 · 零号雪猿', faction: 'mutant', power: 272, isBoss: true, reward: { bioCrystals: 4, med: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_27', sector: 's3', zoneReq: 510, recommendedPower: 266, fuelEntry: 11, faction: 'eldritch',
    name: '毒雾深层矿井4号坑', short: '毒雾4号矿坑', banner: SCENE_ASSETS.zoneAcid,
    envEffect: '【甲烷酸瘴】地下矿道严禁明火，否则易引发局部爆燃；装有【防撞除雪铲】可直接推开塌方碎石壁抄近道',
    storyLink: '联动卡特彼勒矿山巨兽重型底盘图纸残页',
    dropSummary: '海量废铁 / 黄金 / 变异晶核 / 64钻',
    clearReward: { scrap: 88, goldLoot: 4, bioCrystals: 4, bp: 7, diamonds: 64 },
    rooms: [
      {
        title: '4号斜井 · 塌方支护巷道',
        banner: SCENE_ASSETS.zoneAcid,
        desc: '深达地下三百米的巨型露天矿斜井灌满淡紫毒瘴，液压支柱半数折断，半埋在矿渣里的稀土矿车闪着暗金微光。',
        choices: [
          { label: '【重铲联动】顶起【重型破冰除雪铲】直接推开塌方矿石墙，抄出整箱稀土金砂与巨兽图纸残页！', tag: '需除雪铲 · 零伤+废铁48+黄金2', kind: 'loot', reqUpgrade: 'plow', reward: { scrap: 48, goldLoot: 2, bp: 2 }, armorDmg: 0 },
          { label: '关掉明火靠电池慢速倒进矿车边，手工筛取一袋稀土原矿', tag: '静默采矿 · 零伤+废铁30+黄金1', kind: 'loot', reward: { scrap: 30, goldLoot: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下300米 · 毒瘴碎石掘进面',
        banner: SCENE_ASSETS.monEldritch,
        desc: '岩壁突然鼓起诡异蠕动，一群吐着紫黑酸雾的【噬岩掘地毒虫群】钻透风化岩层扑面而来！',
        choices: [
          { label: '用实心破甲弹与强光灯压制虫群，杀穿「噬岩掘地毒虫群」！', tag: '怪谈精英(252战) · 爆晶核×3+驱雾弹×1', kind: 'combat', enemyName: '噬岩掘地毒虫群', faction: 'eldritch', power: 252, isBoss: false, reward: { bioCrystals: 3, item: { id: 'it_flare', qty: 1 }, scrap: 28 } },
          { label: '引爆远处一块空瓦斯罐把虫群震向侧巷，自己贴矿轨溜入主矿洞', tag: '声东击西 · 零伤+废铁18', kind: 'loot', reward: { scrap: 18 }, armorDmg: 0 },
        ],
      },
      {
        title: '深层地热矿腔 · 虫母产卵穹顶',
        banner: SCENE_ASSETS.monEldritch,
        desc: '整座矿洞像活物般剧烈震颤，半截身躯嵌在矿脉里的【酸雾掘地虫母】喷出遮天紫雾，锯齿口器足以嚼碎整台重型卡车！',
        choices: [
          { label: '瞄准虫母颈部发紫光的软甲节环，轰杀「酸雾掘地虫母」！', tag: '关底 Boss(282战) · 64钻+88废铁+4黄金', kind: 'combat', enemyName: '酸雾掘地虫母', faction: 'eldritch', power: 282, isBoss: true, reward: { scrap: 40, goldLoot: 3, bioCrystals: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_28', sector: 's3', zoneReq: 535, recommendedPower: 274, fuelEntry: 11, faction: 'human',
    name: '钢铁商盟酸雨前哨', short: '商盟酸雨前哨', banner: SCENE_ASSETS.shopCaravan,
    envEffect: '【哨塔交叉火网】前哨四座防酸碉堡互为犄角；用【氮气推进】高速切入盲区可先拔掉外围补给车',
    storyLink: '联动【钢铁商盟与军工残部争夺战】叛军截货事件',
    dropSummary: '海量柴油 / 黄金 / 空投钥匙 / 66钻',
    clearReward: { fuel: 36, goldLoot: 5, supplyKeys: 2, scrap: 55, bp: 7, diamonds: 66 },
    rooms: [
      {
        title: '前哨东闸 · 防酸水泥路障',
        banner: SCENE_ASSETS.shopCaravan,
        desc: '原本挂着商盟齿轮旗的补给站被叛军涂上了血红叉号，四座防酸碉堡架着机枪，闸口停着两辆来不及开走的油罐牵引车。',
        choices: [
          { label: '【氮气联动】开启【液氮瞬时推进】抢在碉堡转膛前切进死角，零伤顺走一车军用柴油与金条！', tag: '需氮气推进 · 零伤+柴油22L+黄金2', kind: 'loot', reqUpgrade: 'nitro', reward: { fuel: 22, goldLoot: 2 }, armorDmg: 0 },
          { label: '借酸雨能见度低沿着排水沟摸进后院，悄悄抽满二十升战备柴油', tag: '雨幕偷油 · 零伤+柴油18L+废铁14', kind: 'loot', reward: { fuel: 18, scrap: 14 }, armorDmg: 0 },
          { label: '直接加速撞断东闸栏杆强行冲关，挨了一梭子流弹但抢到物资箱', tag: '暴力冲闸 · 车甲-12 / 柴油24L+黄金1', kind: 'loot', reward: { fuel: 24, goldLoot: 1, scrap: 20 }, armorDmg: 12 },
        ],
      },
      {
        title: '物资停机坪 · 叛军机枪皮卡阵',
        banner: SCENE_ASSETS.evRaider,
        desc: '六辆焊满防酸铁板的【叛军高射机枪皮卡】拉响警报包围过来，车斗里架着拆自商盟哨塔的双联重机枪！',
        choices: [
          { label: '先打爆居中的油桶引燃车阵，正面碾碎「叛军机枪皮卡连」！', tag: '武装精英(260战) · 爆柴油18L+黄金2', kind: 'combat', enemyName: '叛军机枪皮卡连', faction: 'human', power: 260, isBoss: false, reward: { fuel: 18, goldLoot: 2, scrap: 24 } },
          { label: '趁对方通讯频道混乱冒充押运车溜进主货仓坡道', tag: '伪装混入 · 零伤+口粮5+废铁14', kind: 'loot', reward: { food: 5, scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '前哨主指挥堡 · 铁皮堡垒车库',
        banner: SCENE_ASSETS.monBoss,
        desc: '三辆首尾相扣的【叛变商盟装甲押运团】把主货仓堵得水泄不通，叛军头目在广播里狂笑，扬言要把你的车拆了卖零件！',
        choices: [
          { label: '逐辆点射连接铰链瓦解车阵，彻底清剿「叛变商盟装甲押运团」！', tag: '关底 Boss(290战) · 66钻+36L柴油+钥匙×2', kind: 'combat', enemyName: '叛变商盟装甲押运团', faction: 'human', power: 290, isBoss: true, reward: { fuel: 20, goldLoot: 3, supplyKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_29', sector: 's3', zoneReq: 560, recommendedPower: 282, fuelEntry: 11, faction: 'mech',
    name: '旧世军用无人机蜂巢', short: '无人机蜂巢', banner: SCENE_ASSETS.monMech,
    envEffect: '【电子蜂群压制】数千架微型侦察机组成低空雷达网；装有【EMP护盾】或持有【寒霜智脑线索】可一键静默外围蜂群',
    storyLink: '联动【失控寒霜智脑】第5幕低空监控核心节点',
    dropSummary: '军工芯片×5 / EMP雷 / 绝密黑盒 / 68钻',
    clearReward: { techChips: 5, item: { id: 'it_emp', qty: 2 }, blackboxKeys: 1, scrap: 58, bp: 7, diamonds: 68 },
    rooms: [
      {
        title: '蜂巢发射坪 · 六边形弹射格',
        banner: SCENE_ASSETS.signalTower,
        desc: '倒扣在山谷里的蜂窝状钢穹不断嗡嗡震响，几百个六边形弹射舱门半开半闭，密密麻麻的红外扫描线在酸雨里织成红网。',
        choices: [
          { label: '【智脑线索联动】广播寒霜智脑维护频段，外围蜂群集体归巢充电，零伤抄空芯片机柜！', tag: '需智脑第5幕线索 · 零伤+芯片×3+EMP×1', kind: 'loot', reqFlag: 'ai_s5', reward: { techChips: 3, item: { id: 'it_emp', qty: 1 }, scrap: 24 }, armorDmg: 0 },
          { label: '【护盾联动】开启【电磁EMP护盾】强行烧毁近空雷达网，顺势拆走高精飞控板', tag: '需EMP护盾 · 零伤+芯片×2+废铁26', kind: 'loot', reqUpgrade: 'emp_shield', reward: { techChips: 2, scrap: 26 }, armorDmg: 0 },
          { label: '用锡箔铝毯盖住车顶引擎热源，熄灯慢速滑进地下机库', tag: '热源伪装 · 零伤+芯片×1+废铁16', kind: 'loot', reward: { techChips: 1, scrap: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '装配中庭 · 自杀式巡飞弹群',
        banner: SCENE_ASSETS.monMech,
        desc: '尖锐的电机呼啸骤然响起！三十架挂着穿甲战斗部的【蜂群自杀巡飞弹阵】从顶部蜂格倾泻俯冲，直扑你的车顶炮塔！',
        choices: [
          { label: '拉满防空散射火力织出弹幕，扫空「蜂群自杀巡飞弹阵」！', tag: '机械精英(268战) · 爆芯片×3+EMP×1', kind: 'combat', enemyName: '蜂群自杀巡飞弹阵', faction: 'mech', power: 268, isBoss: false, reward: { techChips: 3, item: { id: 'it_emp', qty: 1 }, scrap: 22 } },
          { label: '一脚油门冲进地下防爆维护隧道甩掉追击巡飞弹', tag: '隧道脱身 · 车甲-7 / 芯片×1', kind: 'loot', reward: { techChips: 1, scrap: 15 }, armorDmg: 7 },
        ],
      },
      {
        title: '穹顶主发射井 · 苍穹母巢',
        banner: SCENE_ASSETS.monMech,
        desc: '翼展超过三十米的飞翼巨构【蜂群母舰 · 苍穹编织者】从井底缓缓升起，机腹密布激光导引镜与数百架待命攻击机！',
        choices: [
          { label: '集火轰断母舰机腹数据链天线，击坠「蜂群母舰 · 苍穹编织者」！', tag: '关底 Boss(298战) · 68钻+芯片×5+黑盒', kind: 'combat', enemyName: '蜂群母舰 · 苍穹编织者', faction: 'mech', power: 298, isBoss: true, reward: { techChips: 3, blackboxKeys: 1 } },
        ],
      },
    ],
  },
  {
    id: 'dng_30', sector: 's3', zoneReq: 580, recommendedPower: 292, fuelEntry: 12, faction: 'human',
    name: '酸雨重工炼油联合体', short: '炼油联合体', banner: SCENE_ASSETS.evRaider,
    envEffect: '【焦油火海】裂解塔随时喷发燃油火墙；装有【重型火神炮塔】或已完成【复仇终幕】可识破周豪余党的引爆埋伏',
    storyLink: '联动【复仇终幕】彻底清剿周豪与林薇薇的残存私兵',
    dropSummary: '海量柴油×45L / 黄金 / 绝密黑盒 / 70钻',
    clearReward: { fuel: 45, goldLoot: 6, blackboxKeys: 1, scrap: 64, bp: 8, diamonds: 70 },
    rooms: [
      {
        title: '常减压分馏塔 · 焦油暗雷阵',
        banner: SCENE_ASSETS.gasStation,
        desc: '周豪残党逃离冰城后霸占了这座巨型炼油厂，通往主储油罐的高架路面上泼满黑黏焦油，路边油桶里藏着遥控起爆器！',
        choices: [
          { label: '【复仇终幕联动】你太熟悉周豪的阴损套路了，提前远射引爆油桶并反向截获他的密账金箱！', tag: '需复仇终幕线索 · 零伤+黄金3+柴油22L', kind: 'loot', reqFlag: 'grudge_arc_done', reward: { goldLoot: 3, fuel: 22, morale: 10 }, armorDmg: 0 },
          { label: '【火神炮联动】用【重型火神机枪塔】沿路扫爆遥控起爆器，无伤清空引爆威胁', tag: '需火神炮塔 · 零伤+柴油18L+废铁24', kind: 'loot', reqUpgrade: 'turret', reward: { fuel: 18, scrap: 24 }, armorDmg: 0 },
          { label: '贴着输油管维修栈道绕过焦油路，顺手接满一桶精炼航空柴油', tag: '栈道绕雷 · 零伤+柴油16L', kind: 'loot', reward: { fuel: 16, scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '催化裂化区 · 烈焰摩托飙车帮',
        banner: SCENE_ASSETS.evRaider,
        desc: '二十辆排气管喷蓝火的【周豪狂飙纵火飞车党】顺着冷却塔斜坡冲下，挥舞着燃烧瓶和锯齿长矛嗷嗷怪叫！',
        choices: [
          { label: '全速迎头对撞碾碎前排，剿灭「周豪狂飙纵火飞车党」！', tag: '武装精英(278战) · 爆柴油20L+黄金2', kind: 'combat', enemyName: '周豪狂飙纵火飞车党', faction: 'human', power: 278, isBoss: false, reward: { fuel: 20, goldLoot: 2, scrap: 26 } },
          { label: '拧开路旁干粉灭火总管制造白雾墙甩脱飙车党追击', tag: '干粉脱身 · 零伤+柴油12L', kind: 'loot', reward: { fuel: 12, scrap: 15 }, armorDmg: 0 },
        ],
      },
      {
        title: '十万方储油穹顶 · 烈焰终结场',
        banner: SCENE_ASSETS.monBoss,
        desc: '周豪手下最疯的副官驾着由双油罐车焊成的【周豪残党 · 狂飙烈焰团】主战巨车堵死出口，车头喷火管照亮半片酸雨夜空！',
        choices: [
          { label: '打穿它背负的副压罐彻底终结周豪时代，血战「狂飙烈焰团」！', tag: '关底 Boss(310战) · 70钻+45L柴油+黑盒', kind: 'combat', enemyName: '周豪残党 · 狂飙烈焰团', faction: 'human', power: 310, isBoss: true, reward: { fuel: 25, goldLoot: 4, blackboxKeys: 1 } },
        ],
      },
    ],
  },
];
