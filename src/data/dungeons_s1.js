// 第一战区 · 冰封死城（0–180km）：10 座 100% 独立手写多层副本（绝无模板批量生成！）
// 每座副本均具备专属环境机制、独特解谜/改装件捷径、独立精英与关底 Boss！

import { SCENE_ASSETS } from './catalog.js?v=111';

export const DUNGEONS_S1 = [
  {
    id: 'dng_01', sector: 's1', zoneReq: 0, recommendedPower: 68, fuelEntry: 6, faction: 'mutant',
    name: '冰封地下冷链枢纽', short: '冷链枢纽', banner: SCENE_ASSETS.supermarket,
    envEffect: '【氨气冷雾】强行砸门会触发毒雾掉甲，先关泄压阀或装柴暖可免疫',
    storyLink: '联动前七天冷库囤货与变异起源第1幕',
    dropSummary: '口粮 / 废铁 / 变异晶核 / 军用钥匙 / 25钻',
    clearReward: { scrap: 32, food: 12, bioCrystals: 2, supplyKeys: 1, bp: 2, diamonds: 25 },
    rooms: [
      {
        title: '负一层 · 氨气泄压货梯间',
        banner: SCENE_ASSETS.salvageDepot,
        desc: '自动装卸平台的液压门被半米黑冰死死卡住，天花板破裂的氨气管不断滴落冒白烟的毒液。墙角应急控制箱还闪着微弱绿灯。',
        choices: [
          { label: '戴紧防毒面罩先拧死红色氨气总阀，再重启货梯下行', tag: '精密解谜 · 零伤+废铁14+芯片1', kind: 'loot', reward: { scrap: 14, techChips: 1 }, armorDmg: 0 },
          { label: '直接挂低速挡用保险杠顶开冰门，顺手扫空门口一箱自热饭', tag: '粗暴破冰 · 车甲-6 / 口粮+6', kind: 'loot', reward: { food: 6, scrap: 10 }, armorDmg: 6 },
        ],
      },
      {
        title: '负二层 · 吊钩冻肉滑轨迷宫',
        banner: SCENE_ASSETS.monMutant,
        desc: '几百扇冻成铁块的整猪挂在头顶滑轨上吱呀晃动，两头胸口泛蓝光的【霜爪冷库猎狼】正舔食冷链托盘上的血冰，死死盯住你的车灯！',
        choices: [
          { label: '拉响车顶射灯惊散狼群，正面开火清空军用冷链肉库！', tag: '精英车战(62战) · 爆晶核×2+口粮8', kind: 'combat', enemyName: '霜爪冷库猎狼群', faction: 'mutant', power: 62, isBoss: false, reward: { food: 8, bioCrystals: 2, scrap: 12 } },
          { label: '割断头顶冻肉钢索砸出巨响引开狼群，走检修夹道潜行下层', tag: '智取绕过 · 免费无伤+口粮3', kind: 'loot', reward: { food: 3, scrap: 6 }, armorDmg: 0 },
        ],
      },
      {
        title: '负三层 · 中央氨冷压缩机房',
        banner: SCENE_ASSETS.monMutant,
        desc: '整座冷库的冰霜霸主【极寒屠夫 · 冷链收割者】拖着半截冻僵的液压钳爬出压缩机坑！它背后铁笼里锁着整箱未拆封的军用空投钥匙与高纯度晶核！',
        choices: [
          { label: '全火力集火压缩机旁油管，死战「极寒屠夫 · 冷链收割者」！', tag: '关底 Boss(78战) · 25钻+钥匙+晶核', kind: 'combat', enemyName: '极寒屠夫 · 冷链收割者', faction: 'mutant', power: 78, isBoss: true, reward: { bioCrystals: 2, goldLoot: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_02', sector: 's1', zoneReq: 15, recommendedPower: 74, fuelEntry: 6, faction: 'eldritch',
    name: '地铁3号线冰封停尸站', short: '3号停尸站', banner: SCENE_ASSETS.zoneCity,
    envEffect: '【隧道极暗】视野极差易降士气；装有【紫外破雾强光】可走零伤照亮捷径',
    storyLink: '联动【幽灵列车北极号】故事链与寒渊异变前兆',
    dropSummary: '废铁 / 药品 / 变异晶核 / 驱雾弹 / 26钻',
    clearReward: { scrap: 34, med: 3, bioCrystals: 2, supplyKeys: 1, bp: 2, diamonds: 26 },
    rooms: [
      {
        title: '站厅层 · 结冰安检闸机口',
        banner: SCENE_ASSETS.zoneCity,
        desc: '停电瞬间被困地下的通勤客把行李抛了一地，售票亭玻璃结满霜花，广播里断断续续循环着“下一班开往北极的列车已进站”的诡异电流声。',
        choices: [
          { label: '【强光改装联动】开启车顶紫外强光穿透冰雾，精准抄走值班室应急医药箱', tag: '需紫外强光 · 零伤+药品3+驱雾弹×1', kind: 'loot', reqUpgrade: 'searchlight', reward: { med: 3, item: { id: 'it_flare', qty: 1 }, scrap: 14 }, armorDmg: 0 },
          { label: '沿着壁灯盲摸搜刮失物招领处与铁皮票箱', tag: '摸黑搜刮 · 废铁+14 / 药品+1', kind: 'loot', reward: { scrap: 14, med: 1 }, armorDmg: 4 },
        ],
      },
      {
        title: '站台层 · 冻结的3号线车厢长廊',
        banner: SCENE_ASSETS.monEldritch,
        desc: '六节脱轨车厢横在冰封铁轨上，车窗内侧印满密密麻麻的霜掌印，几道半透明的【站台冰影怨灵】正从破碎车门飘出，寒气直往车厢里钻！',
        choices: [
          { label: '打开车载高音喇叭与强光灯迎战站台冰影群！', tag: '怪谈精英(68战) · 爆晶核×2+黄金1', kind: 'combat', enemyName: '站台冰影怨灵群', faction: 'eldritch', power: 68, isBoss: false, reward: { bioCrystals: 2, goldLoot: 1, scrap: 10 } },
          { label: '屏息关掉引擎沿屏蔽门外侧轨行道悄悄滑过', tag: '静默潜行 · 免费无伤+废铁8', kind: 'loot', reward: { scrap: 8 }, armorDmg: 0 },
        ],
      },
      {
        title: '隧道尽头 · 失控3号幽灵车头',
        banner: SCENE_ASSETS.monEldritch,
        desc: '变形扭曲的驾驶室里，身披冻僵制服的【冻轨噬魂者 · 3号列车长】猛然拉响刺耳汽笛，整条隧道冰锥如雨落下！',
        choices: [
          { label: '轰碎幽灵驾驶室挡风玻璃，终结「3号列车长」！', tag: '关底 Boss(84战) · 26钻+晶核+药品', kind: 'combat', enemyName: '冻轨噬魂者 · 3号列车长', faction: 'eldritch', power: 84, isBoss: true, reward: { bioCrystals: 2, goldLoot: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_03', sector: 's1', zoneReq: 25, recommendedPower: 78, fuelEntry: 6, faction: 'mutant',
    name: '市立三甲急诊大楼', short: '三甲急诊楼', banner: SCENE_ASSETS.hospital,
    envEffect: '【生化消毒雾】车上有【苏婉】医生或高士气可额外搜出稀有战地急救包',
    storyLink: '联动苏婉医生背景与【冰原移动学堂】儿童救治线索',
    dropSummary: '大量急救药 / 纳米速修贴片 / 晶核 / 28钻',
    clearReward: { med: 5, scrap: 26, bioCrystals: 2, item: { id: 'it_nanokit', qty: 1 }, bp: 2, diamonds: 28 },
    rooms: [
      {
        title: '一楼大厅 · 翻倒的分诊台与救护车通道',
        banner: SCENE_ASSETS.hospital,
        desc: '几台被砸烂玻璃的120救护车堵在急诊坡道上，药房卷帘门半拉着，地面散落着冻成冰坨的输液袋与未拆封的便携氧气瓶。',
        choices: [
          { label: '撬开120救护车后备箱，搬走全套院前急救药箱与备用柴油', tag: '稳妥搜救 · 药品+2 / 柴油+10L', kind: 'loot', reward: { med: 2, fuel: 10 }, armorDmg: 0 },
          { label: '冒险翻越倒塌挂号机钻进住院部冷链药库', tag: '高危淘药 · 车甲-6 / 药品+4 废铁+12', kind: 'loot', reward: { med: 4, scrap: 12 }, armorDmg: 6 },
        ],
      },
      {
        title: '三楼血库 · 低温恒温标本廊',
        banner: SCENE_ASSETS.shopBio,
        desc: '备用柴油发电机刚熄火不久，血库里的变异样本打破玻璃爬满走廊——【狂暴冰蚀护工犬】正撕咬着珍贵的纳米敷料密封箱！',
        choices: [
          { label: '开火清场夺下军用纳米敷料与低温血库晶核！', tag: '精英战(72战) · 爆纳米贴片×1+晶核2', kind: 'combat', enemyName: '狂暴冰蚀护工犬群', faction: 'mutant', power: 72, isBoss: false, reward: { bioCrystals: 2, item: { id: 'it_nanokit', qty: 1 }, med: 2 } },
          { label: '丢出两支酒精瓶引燃冰面逼退犬群，走消防楼梯上四楼', tag: '智避消耗 · 免费无伤+药品1', kind: 'loot', reward: { med: 1, scrap: 8 }, armorDmg: 0 },
        ],
      },
      {
        title: '四楼ICU · 无影灯手术禁区',
        banner: SCENE_ASSETS.monMutant,
        desc: '惨白应急灯下，融合了骨锯与极寒冰刺的恐怖畸变体【变异麻醉主刀兽】从无影灯架一跃而下，守着整栋医院最后的抗生素总库！',
        choices: [
          { label: '彻底净化手术禁区，斩杀「变异麻醉主刀兽」！', tag: '关底 Boss(88战) · 28钻+5药+纳米贴片', kind: 'combat', enemyName: '变异麻醉主刀兽', faction: 'mutant', power: 88, isBoss: true, reward: { bioCrystals: 2, goldLoot: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_04', sector: 's1', zoneReq: 40, recommendedPower: 84, fuelEntry: 7, faction: 'human',
    name: '城西重汽改装基地', short: '重汽改装厂', banner: SCENE_ASSETS.garageMod,
    envEffect: '【废钢火花】拆解车间钢材收益 +30%，拥有【老周】可开启隐藏工具库',
    storyLink: '联动前七天老周汽修厂往事与黑心厂长清算',
    dropSummary: '海量废铁 / 柴油 / 空投钥匙 / 28钻',
    clearReward: { scrap: 48, fuel: 16, supplyKeys: 1, goldLoot: 2, bp: 2, diamonds: 28 },
    rooms: [
      {
        title: '一号工位 · 悬空液压举升机阵',
        banner: SCENE_ASSETS.garageMod,
        desc: '四台装满钢筋的重卡悬在半空举升机上，门口拉着带倒刺的铁丝网。暴徒在车间柱子上挂着老周以前用过的工具箱当战利品。',
        choices: [
          { label: '【老周羁绊联动】按老周暗记绕去后墙配电井，无伤搬空绝密锰钢架！', tag: '需招老周 · 零伤+废铁26+柴油10L', kind: 'loot', reqFlag: 'zhou_hired', reward: { scrap: 26, fuel: 10 }, armorDmg: 0 },
          { label: '放气降下举升机砸开路障，顺手拆走四根重型槽钢', tag: '安全拆解 · 废铁+18', kind: 'loot', reward: { scrap: 18 }, armorDmg: 4 },
        ],
      },
      {
        title: '二号喷漆房 · 焊枪暴徒拦截线',
        banner: SCENE_ASSETS.evRaider,
        desc: '五名手持改装铆钉枪与喷火焊枪的汽修暴徒缩在防弹钢板后疯狂扫射，试图把你的车扣下来拆件！',
        choices: [
          { label: '撞碎防弹钢板碾压焊枪暴徒小队，抢走全套军规焊条！', tag: '人系精英(78战) · 爆废铁24+黄金2', kind: 'combat', enemyName: '重汽焊枪暴徒小队', faction: 'human', power: 78, isBoss: false, reward: { scrap: 24, goldLoot: 2, fuel: 10 } },
          { label: '拉响烤漆房排风阀制造白雾掩护，直接冲进龙门吊主车间', tag: '烟雾突防 · 免费无伤+废铁10', kind: 'loot', reward: { scrap: 10 }, armorDmg: 0 },
        ],
      },
      {
        title: '总装车间 · 龙门吊下「铁砧老大」',
        banner: SCENE_ASSETS.evRaider,
        desc: '开着双排重型清障车、车头焊着巨大压路钢辊的【焊枪暴徒 · 铁砧老大】轰鸣逼近：“老子的车间只进不出，把你车壳留下！”',
        choices: [
          { label: '正面撞翻压路清障车，击溃「铁砧老大」！', tag: '关底 Boss(94战) · 28钻+48废铁+钥匙', kind: 'combat', enemyName: '焊枪暴徒 · 铁砧老大', faction: 'human', power: 94, isBoss: true, reward: { scrap: 24, goldLoot: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_05', sector: 's1', zoneReq: 55, recommendedPower: 90, fuelEntry: 7, faction: 'human',
    name: '市中心金库地下层', short: '央行地下金库', banner: SCENE_ASSETS.bank,
    envEffect: '【黄金暴库】本副本黄金与跨世信托掉率翻倍，劫钞武装火力凶猛',
    storyLink: '联动金融街套现事件与黑市鸦爷黄金暗线',
    dropSummary: '大量足金金条 / 废铁 / 穿甲弹 / 30钻',
    clearReward: { goldLoot: 5, scrap: 30, supplyKeys: 1, bp: 3, diamonds: 30 },
    rooms: [
      {
        title: '地下夹层 · 红外报警防盗走廊',
        banner: SCENE_ASSETS.bank,
        desc: '虽然全城停电，金库自带的铅酸电池仍在给红外射线和防爆卷帘供电。纸币散落得像雪一样没人捡，只有角落保险箱里藏着真金条！',
        choices: [
          { label: '用镜面雪铲折射干扰红外探头，无伤摸走贵宾保管箱金条', tag: '巧破安保 · 零伤+黄金2', kind: 'loot', reward: { goldLoot: 2, scrap: 8 }, armorDmg: 0 },
          { label: '直接倒车撞烂铅酸蓄电池柜断电，顺便拆走厚铜排', tag: '暴力断电 · 车甲-7 / 废铁+20 黄金+1', kind: 'loot', reward: { scrap: 20, goldLoot: 1 }, armorDmg: 7 },
        ],
      },
      {
        title: '运钞车库 · 防弹押运车围攻',
        banner: SCENE_ASSETS.evGold,
        desc: '一伙提前潜入银行的退役保安武装开着两台重甲运钞车封死了退路，黑洞洞的霰弹枪口从射击孔伸了出来！',
        choices: [
          { label: '轰穿防弹运钞车轮胎，全歼劫钞前哨组！', tag: '人系精英(84战) · 爆黄金3+穿甲弹×1', kind: 'combat', enemyName: '武装劫钞前哨车组', faction: 'human', power: 84, isBoss: false, reward: { goldLoot: 3, item: { id: 'it_ap_shell', qty: 1 } } },
          { label: '朝大厅抛撒一捆百元大钞制造混乱，趁机钻进主金库通风口', tag: '声东击西 · 免费无伤+黄金1', kind: 'loot', reward: { goldLoot: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '二十吨不锈钢主金库内厅',
        banner: SCENE_ASSETS.evGold,
        desc: '装满标准足金金砖的货架前，满口镶金牙的【武装劫钞团 · 金牙队长】架起重型连发榴弹炮狂笑：“纸钱变废纸，但这里的金砖够买十座方舟！”',
        choices: [
          { label: '火并抢夺央行足金主库，击毙「金牙队长」！', tag: '关底 Boss(100战) · 30钻+5黄金+钥匙', kind: 'combat', enemyName: '武装劫钞团 · 金牙队长', faction: 'human', power: 100, isBoss: true, reward: { goldLoot: 4, scrap: 18 } },
        ],
      },
    ],
  },
  {
    id: 'dng_06', sector: 's1', zoneReq: 70, recommendedPower: 96, fuelEntry: 7, faction: 'mech',
    name: '冻僵高架立交枢纽', short: '高架立交枢纽', banner: SCENE_ASSETS.monMech,
    envEffect: '【黑冰斜坡】装有【雪地钉胎】可免伤爬坡直抄军工芯片箱',
    storyLink: '联动【失控寒霜智脑】源代码追踪第1幕',
    dropSummary: '军工芯片 / EMP雷 / 废铁 / 30钻',
    clearReward: { techChips: 3, scrap: 36, item: { id: 'it_emp', qty: 1 }, bp: 3, diamonds: 30 },
    rooms: [
      {
        title: '一层匝道 · 连环追尾冰封车阵',
        banner: SCENE_ASSETS.zoneCity,
        desc: '三百多台报废轿车像积木般冻死在四层立交匝道上，坡面结满镜面黑冰，一台坠毁的市政工程车就挂在护栏边摇摇欲坠。',
        choices: [
          { label: '【雪地胎联动】抓牢镜面黑冰拉回市政工程车，零伤拿下主控芯片！', tag: '需雪地钉胎 · 零伤+芯片2+废铁14', kind: 'loot', reqUpgrade: 'snow_tires', reward: { techChips: 2, scrap: 14 }, armorDmg: 0 },
          { label: '绕行应急车道拆解沿途车辆的铜线与防冻电瓶', tag: '稳健搜刮 · 废铁+18 / 柴油+8L', kind: 'loot', reward: { scrap: 18, fuel: 8 }, armorDmg: 3 },
        ],
      },
      {
        title: '二层环岛 · 失控扫雪巡逻无人机',
        banner: SCENE_ASSETS.monMech,
        desc: '几台被寒霜智脑接管的重型除冰轮式无人机正在切割桥面废车，听见引擎声瞬间调转激光焊枪扑了过来！',
        choices: [
          { label: '迎击失控除冰无人机编队，拆解军规芯片！', tag: '机械精英(90战) · 爆芯片2+废铁20', kind: 'combat', enemyName: '除冰激光无人机编队', faction: 'mech', power: 90, isBoss: false, reward: { techChips: 2, scrap: 20 } },
          { label: '躲进集装箱货车阴影关灯等巡逻扇面扫过', tag: '阴影潜伏 · 免费无伤+芯片1', kind: 'loot', reward: { techChips: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '顶层主跨 · 暴走市政除雪机甲 MK-II',
        banner: SCENE_ASSETS.monMech,
        desc: '高五米的双螺旋破冰滚筒轰然启动！【暴走市政除雪机甲 MK-II】将整条顶层高架封锁成钢铁绞肉机！',
        choices: [
          { label: '瘫痪螺旋破冰滚筒，拆毁「除雪机甲 MK-II」！', tag: '关底 Boss(108战) · 30钻+3芯片+EMP雷', kind: 'combat', enemyName: '暴走市政除雪机甲 MK-II', faction: 'mech', power: 108, isBoss: true, reward: { techChips: 2, scrap: 24 } },
        ],
      },
    ],
  },
  {
    id: 'dng_07', sector: 's1', zoneReq: 90, recommendedPower: 102, fuelEntry: 7, faction: 'mech',
    name: '城北热电厂煤仓', short: '热电厂煤仓', banner: SCENE_ASSETS.salvageDepot,
    envEffect: '【余温煤灰】残存炉火驱散严寒，本副本全程车内恒温不失温',
    storyLink: '揭开第8天零点全城变电站连环爆裂的真实原因',
    dropSummary: '大量柴油 / 废铁 / 军工芯片 / 32钻',
    clearReward: { fuel: 32, scrap: 40, techChips: 2, supplyKeys: 1, bp: 3, diamonds: 32 },
    rooms: [
      {
        title: '输煤廊道 · 未冻死的重油预热罐',
        banner: SCENE_ASSETS.gasStation,
        desc: '发电厂地下锅炉虽然停机，余温仍让角落两座重油预热罐保持液态！但输油泵被高压蒸汽管道泄漏的白雾封锁了。',
        choices: [
          { label: '先拉断锅炉旁泄压手柄散去蒸汽，安稳灌满 18L 热柴油', tag: '技术排险 · 零伤+柴油18L', kind: 'loot', reward: { fuel: 18, scrap: 10 }, armorDmg: 0 },
          { label: '硬顶蒸汽顺带撬开旁边变压器室拆走特种铜芯', tag: '冒烫拆铜 · 车甲-8 / 柴油+14L 废铁+22', kind: 'loot', reward: { fuel: 14, scrap: 22 }, armorDmg: 8 },
        ],
      },
      {
        title: '汽轮机大厅 · 自动消防巡检机器人',
        banner: SCENE_ASSETS.monMech,
        desc: '两台失控的履带式高压水炮消防机兵把你的发热引擎识别为“火灾源”，瞬间喷出零下四十度瞬冻高压水柱！',
        choices: [
          { label: '抢先轰碎消防机兵水箱，收缴军规耐热合金！', tag: '机械精英(96战) · 爆芯片2+废铁22', kind: 'combat', enemyName: '高压瞬冻消防机兵', faction: 'mech', power: 96, isBoss: false, reward: { techChips: 2, scrap: 22 } },
          { label: '故意点着路边废油桶把消防机兵引去灭火，趁机冲进主控室', tag: '调虎离山 · 免费无伤+柴油10L', kind: 'loot', reward: { fuel: 10 }, armorDmg: 0 },
        ],
      },
      {
        title: '主控锅炉塔 · 高压蒸汽机兵守卫',
        banner: SCENE_ASSETS.monMech,
        desc: '背负双联过热蒸汽罐的【熔炉守卫 · 高压蒸汽机兵】堵在主控黑匣前——这里藏着证明电网并非自然冻毁的过载日志！',
        choices: [
          { label: '击穿蒸汽背罐，轰垮「高压蒸汽机兵」！', tag: '关底 Boss(114战) · 32钻+32L油+2芯片', kind: 'combat', enemyName: '熔炉守卫 · 高压蒸汽机兵', faction: 'mech', power: 114, isBoss: true, reward: { techChips: 2, fuel: 16 } },
        ],
      },
    ],
  },
  {
    id: 'dng_08', sector: 's1', zoneReq: 110, recommendedPower: 108, fuelEntry: 7, faction: 'human',
    name: '旧世武警战备装备库', short: '武警装备库', banner: SCENE_ASSETS.shopArms,
    envEffect: '【防暴军械】本副本高概率爆出高爆穿甲弹与防爆装甲钢板',
    storyLink: '联动旧世军工指挥官雷震与军工残部声望',
    dropSummary: '穿甲弹 / 军工芯片 / 废铁 / 空投钥匙 / 34钻',
    clearReward: { scrap: 42, techChips: 2, item: { id: 'it_ap_shell', qty: 2 }, supplyKeys: 1, bp: 3, diamonds: 34 },
    rooms: [
      {
        title: '营区操场 · 翻覆的防暴装甲运兵车',
        banner: SCENE_ASSETS.shopArms,
        desc: '暴雪覆盖的操场上停着三台被拆掉轮胎的黑色防暴车，哨塔上挂着一张雷震留下的疏散通告：“装备库已被叛逃兵占据，见之即剿！”',
        choices: [
          { label: '搜查防暴车驾驶室武器柜，摸走穿甲弹与备用钢板', tag: '搜刮军车 · 零伤+穿甲弹×1+废铁14', kind: 'loot', reward: { item: { id: 'it_ap_shell', qty: 1 }, scrap: 14 }, armorDmg: 0 },
          { label: '顺手把哨塔顶上的军用柴油暖风机整台拆上车', tag: '拆机备料 · 废铁+24 / 柴油+8L', kind: 'loot', reward: { scrap: 24, fuel: 8 }, armorDmg: 4 },
        ],
      },
      {
        title: '靶场防爆墙 · 叛逃狙击观察哨',
        banner: SCENE_ASSETS.evRaider,
        desc: '三名身穿旧世防弹插板的叛逃特勤依托沙袋工事架起反器材狙击枪，子弹擦着你的A柱火花四溅！',
        choices: [
          { label: '硬顶火力加速压进沙袋工事，全歼叛逃观察哨！', tag: '人系精英(102战) · 爆芯片2+黄金2', kind: 'combat', enemyName: '叛逃特勤狙击观察哨', faction: 'human', power: 102, isBoss: false, reward: { techChips: 2, goldLoot: 2, scrap: 16 } },
          { label: '利用靶场翻倒铁靶作掩体绕到弹药库侧门', tag: '掩体迂回 · 免费无伤+废铁12', kind: 'loot', reward: { scrap: 12 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下弹药总库 · 叛逃特勤重装小队',
        banner: SCENE_ASSETS.monBoss,
        desc: '手握防爆钢盾与火箭筒的【叛逃特勤重装小队】死守着最后两箱军用穿甲弹与空投密钥！',
        choices: [
          { label: '替雷震清理门户，击溃「叛逃特勤重装小队」！', tag: '关底 Boss(120战) · 34钻+穿甲弹×2+钥匙', kind: 'combat', enemyName: '叛逃特勤重装小队', faction: 'human', power: 120, isBoss: true, reward: { goldLoot: 3, techChips: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_09', sector: 's1', zoneReq: 135, recommendedPower: 114, fuelEntry: 8, faction: 'mutant',
    name: '老旧防空地下商城', short: '地下防空商城', banner: SCENE_ASSETS.monMutant,
    envEffect: '【狼群伏击】商城回廊极易遭遇围猎，铝热燃烧弹可造成毁灭灼烧',
    storyLink: '联动【极寒变异起源】第一战区活体冰晶线索',
    dropSummary: '变异晶核 / 口粮 / 黄金 / 35钻',
    clearReward: { bioCrystals: 4, food: 10, goldLoot: 3, supplyKeys: 1, bp: 3, diamonds: 35 },
    rooms: [
      {
        title: '负一层步行街 · 被冻僵的珠宝与户外店',
        banner: SCENE_ASSETS.supermarket,
        desc: '昔日人声鼎沸的地下商业街如今化作水晶宫殿。左侧户外用品店挂满极地冲锋衣，右侧周大福柜台玻璃已被冰狼尾巴扫碎！',
        choices: [
          { label: '先冲进珠宝柜台捡走滚落冰缝的 2 块足金首饰', tag: '直奔硬通货 · 零伤+黄金2', kind: 'loot', reward: { goldLoot: 2 }, armorDmg: 0 },
          { label: '横扫户外店与干果铺，装满口粮与防寒装备', tag: '全面补给 · 口粮+8 / 士气+8 / 废铁+10', kind: 'loot', reward: { food: 8, morale: 8, scrap: 10 }, armorDmg: 0 },
        ],
      },
      {
        title: '中庭冰瀑 · 幽蓝幼狼狩猎圈',
        banner: SCENE_ASSETS.monMutant,
        desc: '商场中庭破裂的消防水柱冻成二十米高的巨型冰瀑，十几双幽蓝狼眼在冰柱后齐齐亮起！',
        choices: [
          { label: '点燃车头火焰全速冲散冰狼狩猎圈！', tag: '变异精英(108战) · 爆晶核3+口粮6', kind: 'combat', enemyName: '地下商城幽蓝冰狼群', faction: 'mutant', power: 108, isBoss: false, reward: { bioCrystals: 3, food: 6 } },
          { label: '拉响消防警铃震落冰锥制造障碍，抢先冲进地下美食城', tag: '巧用地形 · 免费无伤+晶核1', kind: 'loot', reward: { bioCrystals: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '负二层人防核心 · 霜狼母体巢穴',
        banner: SCENE_ASSETS.monMutant,
        desc: '体型堪比越野车的【霜狼母体 · 幽蓝狼王】卧在一堆散发蓝光的变异晶核上，仰天长嚎震得整座人防工程簌簌落灰！',
        choices: [
          { label: '斩首变异狼王，收割整窝活体晶核！', tag: '关底 Boss(126战) · 35钻+4晶核+3黄金', kind: 'combat', enemyName: '霜狼母体 · 幽蓝狼王', faction: 'mutant', power: 126, isBoss: true, reward: { bioCrystals: 3, goldLoot: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_10', sector: 's1', zoneReq: 155, recommendedPower: 122, fuelEntry: 8, faction: 'human',
    name: '暴雪物流国际分拨中心', short: '国际分拨中心', banner: SCENE_ASSETS.freight,
    envEffect: '【高速弯道】本副本为第一战区毕业大本，产出大量油粮与车王资格信物',
    storyLink: '联动【荒野十冠车王争霸】首轮资格与铁钩帮主前哨',
    dropSummary: '柴油 / 废铁 / 黄金 / 空投钥匙 / 38钻',
    clearReward: { fuel: 30, scrap: 46, goldLoot: 3, supplyKeys: 2, bp: 3, diamonds: 38 },
    rooms: [
      {
        title: 'A区装卸月台 · 满载进口物资的集装箱群',
        banner: SCENE_ASSETS.freight,
        desc: '三十多个未发出的海运集装箱整齐码在月台边，清单显示3号柜装的是军用防冻液，7号柜则是奢侈品与足金纪念币！',
        choices: [
          { label: '撬开 3 号集装箱，搬走整托盘高标号柴油与耐寒合金', tag: '实用优先 · 柴油+20L / 废铁+18', kind: 'loot', reward: { fuel: 20, scrap: 18 }, armorDmg: 0 },
          { label: '撬开 7 号集装箱，抢走纪念金条与高能压缩军粮', tag: '贵重物资 · 黄金+2 / 口粮+6', kind: 'loot', reward: { goldLoot: 2, food: 6 }, armorDmg: 0 },
        ],
      },
      {
        title: '分拣大厅 · 改装皮卡拦截赛',
        banner: SCENE_ASSETS.evRaider,
        desc: '几台刷着铁钩涂装的改装高速皮卡在宽阔的分拣大厅里绕圈漂移，叫嚣着要和你比一比谁的撞角更硬！',
        choices: [
          { label: '地板油正面迎撞！打爆铁钩帮高速皮卡编队！', tag: '人系精英(114战) · 爆黄金2+柴油16L', kind: 'combat', enemyName: '铁钩帮高速皮卡编队', faction: 'human', power: 114, isBoss: false, reward: { goldLoot: 2, fuel: 16, scrap: 16 } },
          { label: '利用叉车通道卡位切弯甩开追兵直奔总调度塔', tag: '极限甩尾 · 免费无伤+废铁14', kind: 'loot', reward: { scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '中央调度广场 · 高架车霸「铁钩副手」',
        banner: SCENE_ASSETS.monBoss,
        desc: '铁钩帮主最凶狠的二把手驾驶双联链锯牵引车横停在出口大门前：“想出冰封死城过江？先过了我这道铁钩阵！”',
        choices: [
          { label: '正面碾碎链锯牵引车，拿下第一战区毕业团本！', tag: '关底 Boss(134战) · 38钻+2钥匙+30L油', kind: 'combat', enemyName: '高架车霸 · 铁钩副手', faction: 'human', power: 134, isBoss: true, reward: { goldLoot: 3, scrap: 24 } },
        ],
      },
    ],
  },
];
