// 第二战区 · 跨江冰桥（180–380km）：10 座 100% 独立手写多层副本（绝无模板批量生成！）

import { SCENE_ASSETS } from './catalog.js?v=111';

export const DUNGEONS_S2 = [
  {
    id: 'dng_11', sector: 's2', zoneReq: 180, recommendedPower: 138, fuelEntry: 8, faction: 'mech',
    name: '0714 旧世军工防空洞', short: '0714防空洞', banner: SCENE_ASSETS.zoneBridge,
    envEffect: '【密码直通】持有黑匣密码【0714】可走免战 VIP 军火捷径直取芯片！',
    storyLink: '联动深圳陈工遗言、老赵密码 0714 与雷震军工线',
    dropSummary: '军工芯片 / 穿甲弹 / EMP雷 / 钥匙×2 / 40钻',
    clearReward: { scrap: 48, techChips: 3, goldLoot: 3, supplyKeys: 2, bp: 4, diamonds: 40 },
    rooms: [
      {
        title: '入口段 · 0714 重型防爆密封门',
        banner: SCENE_ASSETS.signalTower,
        desc: '三米厚的防核冲击密封门红灯急闪，旁边的激光哨戒机枪正缓缓充能。只有输入正确的四位战备密码才能静默开启 VIP 军火捷径！',
        choices: [
          { label: '【0714 密码联动】输入密码「0714」无伤开启 VIP 战备密道！', tag: '零伤绝密捷径 · 芯片+2 废铁+22 EMP×1', kind: 'loot', reqIntel: 'bunker_0714', reward: { techChips: 2, scrap: 22, item: { id: 'it_emp', qty: 1 } }, armorDmg: 0 },
          { label: '硬扛外围哨戒火力用焊枪强行切开防爆门锁舌', tag: '暴力破门 · 车甲-14 / 废铁+18 柴油+10L', kind: 'loot', reward: { scrap: 18, fuel: 10 }, armorDmg: 14 },
        ],
      },
      {
        title: '中段廊道 · 失控六足哨戒炮蛛阵',
        banner: SCENE_ASSETS.monMech,
        desc: '天花板滑轨上吊着四台泛红光的自动炮蛛，走廊尽头整整齐齐码着两箱未拆封的高爆穿甲火箭弹！',
        choices: [
          { label: '正面轰碎天花板炮蛛阵，搬空穿甲火箭弹架！', tag: '机械精英(128战) · 爆芯片2+穿甲弹×2', kind: 'combat', enemyName: '0714自动炮蛛编队', faction: 'mech', power: 128, isBoss: false, reward: { techChips: 2, item: { id: 'it_ap_shell', qty: 2 } } },
          { label: '顺着通风检修渠摸黑绕过滑轨区保存车甲', tag: '潜行保甲 · 免费无伤+废铁12', kind: 'loot', reward: { scrap: 12 }, armorDmg: 0 },
        ],
      },
      {
        title: '地下战备主库 · 铁幕泰坦蛛 0714号',
        banner: SCENE_ASSETS.monMech,
        desc: '覆盖多层反应装甲的【铁幕泰坦蛛 · 0714守卫】展开蔚蓝能量护盾，把整座防空洞最珍贵的军工芯片库护在身下！',
        choices: [
          { label: '击穿能量护盾，拆毁「铁幕泰坦蛛 · 0714守卫」！', tag: '关底 Boss(152战) · 40钻+3芯片+2钥匙', kind: 'combat', enemyName: '铁幕泰坦蛛 · 0714守卫', faction: 'mech', power: 152, isBoss: true, reward: { techChips: 3, goldLoot: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_12', sector: 's2', zoneReq: 195, recommendedPower: 144, fuelEntry: 8, faction: 'human',
    name: '跨江大桥南锚碇堡垒', short: '南锚碇堡垒', banner: SCENE_ASSETS.evRaider,
    envEffect: '【江风横吹】高处桥墩风速极强，商盟声望高可策反守桥哨兵',
    storyLink: '联动北方铁道商盟跨江护镖支线',
    dropSummary: '黄金 / 柴油 / 废铁 / 42钻',
    clearReward: { goldLoot: 4, fuel: 28, scrap: 42, supplyKeys: 1, bp: 4, diamonds: 42 },
    rooms: [
      {
        title: '锚碇基座 · 过桥税卡哨塔',
        banner: SCENE_ASSETS.zoneBridge,
        desc: '铁链帮把跨江大桥南岸的巨型混凝土锚碇改造成了收税堡垒，底下堆满从过路商队抢来的防冻油桶与毛皮大衣。',
        choices: [
          { label: '趁换班间隙潜入油桶堆顺走 16L 防冻柴油与黄金', tag: '暗度陈仓 · 零伤+柴油16L+黄金1', kind: 'loot', reward: { fuel: 16, goldLoot: 1 }, armorDmg: 0 },
          { label: '直接加速撞塌木质收费亭，震慑岗哨顺手抄走工具箱', tag: '霸气破卡 · 车甲-6 / 废铁+22 士气+8', kind: 'loot', reward: { scrap: 22, morale: 8 }, armorDmg: 6 },
        ],
      },
      {
        title: '悬索检修梯 · 重机枪交叉火力点',
        banner: SCENE_ASSETS.evRaider,
        desc: '斜拉索钢缆之间焊着两座悬空铁皮碉堡，税匪正往下抛掷土制燃烧瓶封锁上坡通道！',
        choices: [
          { label: '精准集火打爆悬空碉堡油桶，端掉机枪火力点！', tag: '人系精英(134战) · 爆黄金2+废铁24', kind: 'combat', enemyName: '锚碇悬空机枪匪帮', faction: 'human', power: 134, isBoss: false, reward: { goldLoot: 2, scrap: 24 } },
          { label: '贴着混凝土桥墩死角高速切入堡垒内部电梯间', tag: '贴墙盲区 · 免费无伤+废铁14', kind: 'loot', reward: { scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '锚室大厅 · 桥头税官「铁链狂徒」',
        banner: SCENE_ASSETS.monBoss,
        desc: '驾驶满身挂满钢锚与重铁链的装甲拖头，【桥头税官 · 铁链狂徒】吼道：“过此桥者，留油留金留车厢！”',
        choices: [
          { label: '轰断他的重钢链，彻底拔除南锚碇税霸！', tag: '关底 Boss(158战) · 42钻+4黄金+28L油', kind: 'combat', enemyName: '桥头税官 · 铁链狂徒', faction: 'human', power: 158, isBoss: true, reward: { goldLoot: 3, fuel: 16 } },
        ],
      },
    ],
  },
  {
    id: 'dng_13', sector: 's2', zoneReq: 215, recommendedPower: 150, fuelEntry: 8, faction: 'eldritch',
    name: '冰封巨轮「北极星号」', short: '北极星巨轮', banner: SCENE_ASSETS.zoneBridge,
    envEffect: '【冻海船舱】金属船壳回音诡异，使用驱雾弹可大幅削弱幽灵船员',
    storyLink: '联动【幽灵列车北极号】江面加密信号共振',
    dropSummary: '黄金 / 变异晶核 / 驱雾弹 / 44钻',
    clearReward: { goldLoot: 4, bioCrystals: 3, item: { id: 'it_flare', qty: 2 }, supplyKeys: 1, bp: 4, diamonds: 44 },
    rooms: [
      {
        title: '主甲板 · 结冰的集装箱吊臂区',
        banner: SCENE_ASSETS.zoneBridge,
        desc: '万吨远洋货轮「北极星号」被一夜骤冻死死锁在江心冰面上，船体倾斜二十度，甲板上垂落着像瀑布般的巨型冰棱。',
        choices: [
          { label: '沿结冰舷梯登上甲板，撬开免税舱搬走金条与朗姆酒', tag: '搜刮船舱 · 零伤+黄金2+士气10', kind: 'loot', reward: { goldLoot: 2, morale: 10 }, armorDmg: 0 },
          { label: '去机舱抽干尚未凝固的船用轻柴油并拆走铜阀门', tag: '机舱抽油 · 柴油+18L / 废铁+18', kind: 'loot', reward: { fuel: 18, scrap: 18 }, armorDmg: 5 },
        ],
      },
      {
        title: '底舱冰库 · 冻僵水手幻影潮',
        banner: SCENE_ASSETS.monEldritch,
        desc: '船底舱门吱呀自行敞开，裹着霜雾的【冻海失魂水手群】提着幽绿马灯摇摇晃晃围拢过来！',
        choices: [
          { label: '点燃强光灯与烈焰净化底舱幽灵水手！', tag: '怪谈精英(140战) · 爆晶核3+驱雾弹×1', kind: 'combat', enemyName: '冻海失魂水手群', faction: 'eldritch', power: 140, isBoss: false, reward: { bioCrystals: 3, item: { id: 'it_flare', qty: 1 } } },
          { label: '反手锁死水密隔舱门，从外舷悬梯直爬驾驶舰桥', tag: '水密隔离 · 免费无伤+废铁14', kind: 'loot', reward: { scrap: 14 }, armorDmg: 0 },
        ],
      },
      {
        title: '顶层舰桥 · 冻海幽灵船长',
        banner: SCENE_ASSETS.monEldritch,
        desc: '双手冻在舵轮上的【冻海幽灵船长】缓缓抬头，整艘万吨巨轮发出令人牙酸的冰裂咆哮，航海保险箱就在舵台下方！',
        choices: [
          { label: '轰碎结冰舵台，终结「冻海幽灵船长」的永夜航程！', tag: '关底 Boss(165战) · 44钻+4黄金+3晶核', kind: 'combat', enemyName: '冻海幽灵船长', faction: 'eldritch', power: 165, isBoss: true, reward: { goldLoot: 3, bioCrystals: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_14', sector: 's2', zoneReq: 235, recommendedPower: 156, fuelEntry: 9, faction: 'mech',
    name: '旧世水电站深层涡轮井', short: '水电站涡轮井', banner: SCENE_ASSETS.signalTower,
    envEffect: '【高压电弧】装有【法拉第护罩】可吸收电弧免伤并额外获取芯片',
    storyLink: '联动【失控寒霜智脑】水电算力节点第3幕',
    dropSummary: '军工芯片 / 废铁 / 柴油 / 44钻',
    clearReward: { techChips: 4, scrap: 44, fuel: 20, supplyKeys: 1, bp: 4, diamonds: 44 },
    rooms: [
      {
        title: '大坝泄洪廊 · 冰柱封锁的检修通道',
        banner: SCENE_ASSETS.signalTower,
        desc: '曾经轰鸣发电的巨型水坝冻成一面百米冰壁，检修通道里残留着高频跳动的蓝白色高压电弧。',
        choices: [
          { label: '【法拉第护罩联动】硬穿电弧直取主控配电柜核心芯片！', tag: '需法拉第护罩 · 零伤+芯片2+废铁18', kind: 'loot', reqUpgrade: 'emp_shield', reward: { techChips: 2, scrap: 18 }, armorDmg: 0 },
          { label: '先断开接地闸刀再稳步推进，拆解沿途高纯铜排', tag: '安全断电 · 废铁+22 / 芯片+1', kind: 'loot', reward: { scrap: 22, techChips: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '水轮机层 · 失控电磁巡检球阵',
        banner: SCENE_ASSETS.monMech,
        desc: '六台磁悬浮球形巡检机兵围绕冻僵的巨型水轮机高速盘旋，随时准备释放高压电击网！',
        choices: [
          { label: '集中火力打爆磁悬浮轨道，收割整批精密芯片！', tag: '机械精英(146战) · 爆芯片3+废铁20', kind: 'combat', enemyName: '电磁悬浮巡检球阵', faction: 'mech', power: 146, isBoss: false, reward: { techChips: 3, scrap: 20 } },
          { label: '借水轮机叶片遮挡红外扫描，溜向深层发电机室', tag: '盲区潜入 · 免费无伤+芯片1', kind: 'loot', reward: { techChips: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '深层涡轮井底 · 冰涡电磁核心机兵',
        banner: SCENE_ASSETS.monMech,
        desc: '依托整个水电站残留电容供能的【冰涡电磁核心机兵】睁开炽白独眼，雷光在百米冰井中炸裂！',
        choices: [
          { label: '过载轰穿电容核心，摧毁「冰涡电磁核心机兵」！', tag: '关底 Boss(172战) · 44钻+4芯片+44废铁', kind: 'combat', enemyName: '冰涡电磁核心机兵', faction: 'mech', power: 172, isBoss: true, reward: { techChips: 3, scrap: 22 } },
        ],
      },
    ],
  },
  {
    id: 'dng_15', sector: 's2', zoneReq: 255, recommendedPower: 162, fuelEntry: 9, faction: 'human',
    name: '江北地下战备油库', short: '江北战备油库', banner: SCENE_ASSETS.gasStation,
    envEffect: '【满仓抗冻油】全游戏最肥柴油副本！注意防火防止油罐连环爆',
    storyLink: '联动全球短波频道商盟油荒警报',
    dropSummary: '海量负50#柴油 / 黄金 / 燃烧弹 / 46钻',
    clearReward: { fuel: 55, goldLoot: 3, item: { id: 'it_thermite', qty: 2 }, supplyKeys: 1, bp: 4, diamonds: 46 },
    rooms: [
      {
        title: '地下泵站 · 恒温防冻油管总阀',
        banner: SCENE_ASSETS.gasStation,
        desc: '深埋山体二十米的旧世战备油库依然储存着上百吨负 50 号极寒航空柴油，但油霸在泵房门口埋了一圈绊发雷。',
        choices: [
          { label: '小心剪断绊发雷引线，顺手接满 22L 顶级防冻柴油！', tag: '拆弹抽油 · 零伤+柴油22L', kind: 'loot', reward: { fuel: 22 }, armorDmg: 0 },
          { label: '远程一枪引爆门口雷区强冲，顺便搬走警卫室金条', tag: '强行排雷 · 车甲-10 / 柴油+18L 黄金+2', kind: 'loot', reward: { fuel: 18, goldLoot: 2 }, armorDmg: 10 },
        ],
      },
      {
        title: '三号储油洞 · 油霸火焰步兵排',
        banner: SCENE_ASSETS.evRaider,
        desc: '油霸手下开着改装油罐喷火卡车在洞口来回巡逻，口吐烈焰封锁了主输油管道！',
        choices: [
          { label: '打爆巡逻油罐车副油箱，抢夺全套铝热燃烧弹！', tag: '人系精英(152战) · 爆柴油28L+燃烧弹×1', kind: 'combat', enemyName: '油霸喷火巡逻排', faction: 'human', power: 152, isBoss: false, reward: { fuel: 28, item: { id: 'it_thermite', qty: 1 } } },
          { label: '钻进通风管廊绕到油库总控室后门', tag: '偷袭绕后 · 免费无伤+柴油12L', kind: 'loot', reward: { fuel: 12 }, armorDmg: 0 },
        ],
      },
      {
        title: '核心储罐厅 · 油霸武装机枪排',
        banner: SCENE_ASSETS.monBoss,
        desc: '把整座战备油库当私产的【油霸武装机枪排】架起三挺重机枪死守主油阀：“一滴油都不许带走！”',
        choices: [
          { label: '正面碾平机枪掩体，把江北战备油库灌进自家油箱！', tag: '关底 Boss(178战) · 46钻+55L柴油+3黄金', kind: 'combat', enemyName: '油霸武装机枪排', faction: 'human', power: 178, isBoss: true, reward: { fuel: 30, goldLoot: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_16', sector: 's2', zoneReq: 275, recommendedPower: 168, fuelEntry: 9, faction: 'human',
    name: '冰桥妇幼避难站外围', short: '妇幼避难站', banner: SCENE_ASSETS.evRaider,
    envEffect: '【仁心加护】幸存者声望高时可触发里应外合，大幅补充口粮药品',
    storyLink: '联动【老周与小禾寻亲】第2幕与林清守望者支线',
    dropSummary: '药品 / 口粮 / 空投钥匙 / 48钻',
    clearReward: { med: 5, food: 14, supplyKeys: 2, goldLoot: 2, bp: 4, diamonds: 48 },
    rooms: [
      {
        title: '院墙缺口 · 被掠夺者围困的医疗车',
        banner: SCENE_ASSETS.hospital,
        desc: '几名匪徒正砸着医院院墙外的流动采血车，楼上窗口藏着偷偷往外递纸条的护士：“后院锅炉房暗门没锁！”',
        choices: [
          { label: '按护士纸条从锅炉房暗门悄然潜入，顺手收走急救箱', tag: '暗门接应 · 零伤+药品3+口粮6', kind: 'loot', reward: { med: 3, food: 6 }, armorDmg: 0 },
          { label: '正面鸣笛吸引匪徒冲撞解围，收获避难站众人喝彩！', tag: '正面解围 · 车甲-6 / 士气+15 废铁+18', kind: 'loot', reward: { morale: 15, scrap: 18 }, armorDmg: 6 },
        ],
      },
      {
        title: '住院部广场 · 血手劫匪迫击炮组',
        banner: SCENE_ASSETS.evRaider,
        desc: '血手掠夺者在广场雪堆后架起土制迫击炮，正威胁地下室里的妇孺交出所有口粮和棉被！',
        choices: [
          { label: '一脚油门冲散迫击炮阵地，解救广场被困人员！', tag: '人系精英(158战) · 爆口粮8+药品2+黄金2', kind: 'combat', enemyName: '血手迫击炮匪组', faction: 'human', power: 158, isBoss: false, reward: { food: 8, med: 2, goldLoot: 2 } },
          { label: '用烟雾掩护从地下车库通道直插匪帮指挥部', tag: '地下穿插 · 免费无伤+药品2', kind: 'loot', reward: { med: 2 }, armorDmg: 0 },
        ],
      },
      {
        title: '避难站正门 · 血手掠夺者先锋营',
        banner: SCENE_ASSETS.monBoss,
        desc: '满身兽皮的【血手掠夺者先锋营】指挥车横堵大门，扬言要血洗整座避难站！',
        choices: [
          { label: '铁血拔除血手先锋营，守护冰桥避难站！', tag: '关底 Boss(184战) · 48钻+2钥匙+14口粮', kind: 'combat', enemyName: '血手掠夺者先锋营', faction: 'human', power: 184, isBoss: true, reward: { goldLoot: 3, food: 8 } },
        ],
      },
    ],
  },
  {
    id: 'dng_17', sector: 's2', zoneReq: 295, recommendedPower: 174, fuelEntry: 9, faction: 'mech',
    name: '冻土铁路重装编组站', short: '铁路编组站', banner: SCENE_ASSETS.freight,
    envEffect: '【重钢车厢】本副本废铁与车厢升级素材爆率极高',
    storyLink: '联动【零号方舟撤离协议】专列残骸与北极号支线',
    dropSummary: '海量废铁 / 军工芯片 / 空投钥匙 / 48钻',
    clearReward: { scrap: 62, techChips: 3, supplyKeys: 2, bp: 4, diamonds: 48 },
    rooms: [
      {
        title: '道岔控制塔 · 冻结的巨型转盘桥',
        banner: SCENE_ASSETS.freight,
        desc: '十二条结冰铁轨汇聚在机车转盘桥上，一节印着「ARK-0」残标的装甲货车正半悬在断轨边！',
        choices: [
          { label: '【零号黑匣联动】输入专列维护码解锁车厢，零伤搬空芯片箱！', tag: '需零号黑匣线索 · 零伤+芯片2+废铁26', kind: 'loot', reqFlag: 'arkzero_box', reward: { techChips: 2, scrap: 26 }, armorDmg: 0 },
          { label: '挂上拖车钢缆把脱轨货车拉稳，拆下厚装甲钢板', tag: '钢缆施救 · 废铁+28', kind: 'loot', reward: { scrap: 28 }, armorDmg: 4 },
        ],
      },
      {
        title: '机车检修库 · 自动铆焊机械臂群',
        banner: SCENE_ASSETS.monMech,
        desc: '几台用于组装火车的工业级重型焊臂被磁暴激活，挥舞着两千度等离子割炬横扫整个车库！',
        choices: [
          { label: '轰碎焊臂主控台，拆走军规等离子核心！', tag: '机械精英(164战) · 爆芯片2+废铁30', kind: 'combat', enemyName: '暴走等离子铆焊臂群', faction: 'mech', power: 164, isBoss: false, reward: { techChips: 2, scrap: 30 } },
          { label: '切断车库外侧气泵管路令焊臂停摆，轻松穿行', tag: '断气智取 · 免费无伤+废铁16', kind: 'loot', reward: { scrap: 16 }, armorDmg: 0 },
        ],
      },
      {
        title: '一号轨道尽头 · 脱轨装甲车头「铁犀」',
        banner: SCENE_ASSETS.monMech,
        desc: '百吨级自动防卫火车头【脱轨装甲车头 · 铁犀】燃起熊熊煤火，双联炮塔直指你的驾驶室！',
        choices: [
          { label: '击毁重装火车头「铁犀」，扫空整座编组站！', tag: '关底 Boss(192战) · 48钻+62废铁+3芯片', kind: 'combat', enemyName: '脱轨装甲车头 · 铁犀', faction: 'mech', power: 192, isBoss: true, reward: { scrap: 32, techChips: 2 } },
        ],
      },
    ],
  },
  {
    id: 'dng_18', sector: 's2', zoneReq: 315, recommendedPower: 182, fuelEntry: 9, faction: 'mutant',
    name: '江底冰封沉管隧道', short: '江底沉管隧道', banner: SCENE_ASSETS.monMutant,
    envEffect: '【江底高压】隧道渗水结出锋利冰牙，小心变异水栖巨兽突袭',
    storyLink: '联动【冰原移动学堂】过江隐秘隧道线索',
    dropSummary: '变异晶核 / 废铁 / 纳米贴片 / 50钻',
    clearReward: { bioCrystals: 4, scrap: 46, item: { id: 'it_nanokit', qty: 1 }, supplyKeys: 1, bp: 5, diamonds: 50 },
    rooms: [
      {
        title: '北口沉降段 · 垂满冰刃的逃生横洞',
        banner: SCENE_ASSETS.zoneBridge,
        desc: '整条沉管隧道半淹在冻成蓝冰的江水里，只有高处的应急逃生横洞可供战车贴壁穿行，里面停着逃难遗弃的物资车。',
        choices: [
          { label: '慢速贴壁穿过冰刃区，稳稳收走遗弃车上的柴油与压缩粮', tag: '精细控车 · 零伤+柴油14L+口粮6', kind: 'loot', reward: { fuel: 14, food: 6 }, armorDmg: 0 },
          { label: '加速碾碎薄冰冲进下层淹水区，强捞一只军用防水箱', tag: '破冰捞箱 · 车甲-9 / 晶核+2 黄金+2', kind: 'loot', reward: { bioCrystals: 2, goldLoot: 2 }, armorDmg: 9 },
        ],
      },
      {
        title: '江心中段 · 变异冰鳞巨蟹群',
        banner: SCENE_ASSETS.monMutant,
        desc: '江底变异的磨盘大甲壳巨蟹顺着排水沟爬上路面，厚重冰甲连普通机枪都只能打出白点！',
        choices: [
          { label: '全火力轰碎坚硬冰壳，掘出高纯度水生变异晶核！', tag: '变异精英(172战) · 爆晶核3+废铁20', kind: 'combat', enemyName: '江底冰鳞巨蟹群', faction: 'mutant', power: 172, isBoss: false, reward: { bioCrystals: 3, scrap: 20 } },
          { label: '趁巨蟹反应迟钝，开启高频声呐震退蟹群加速冲过去', tag: '声呐冲关 · 免费无伤+晶核1', kind: 'loot', reward: { bioCrystals: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '南口排风井 · 冰鳞双头鳄王',
        banner: SCENE_ASSETS.monMutant,
        desc: '盘踞江底的顶级掠食者【冰鳞双头鳄王】撞穿混凝土管壁扑出，两颗满是冰牙的巨口同时咬向车头！',
        choices: [
          { label: '在沉管塌陷前斩杀「冰鳞双头鳄王」！', tag: '关底 Boss(200战) · 50钻+4晶核+纳米贴片', kind: 'combat', enemyName: '冰鳞双头鳄王', faction: 'mutant', power: 200, isBoss: true, reward: { bioCrystals: 3, goldLoot: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_19', sector: 's2', zoneReq: 340, recommendedPower: 190, fuelEntry: 9, faction: 'mech',
    name: '冰川气象前哨观测站', short: '冰川气象站', banner: SCENE_ASSETS.signalTower,
    envEffect: '【冷核共振】持有【冷核频段】线索可直接关闭外围防卫炮阵',
    storyLink: '联动【气象武器阴谋】冷核押运车与 9901 实验塔',
    dropSummary: '军工芯片 / 黄金 / 空投钥匙 / 50钻',
    clearReward: { techChips: 4, goldLoot: 4, supplyKeys: 2, bp: 5, diamonds: 50 },
    rooms: [
      {
        title: '雷达山坡 · 加密卫星接收天线阵',
        banner: SCENE_ASSETS.signalTower,
        desc: '建在江岸山脊上的白色球形气象雷达仍在嗡嗡旋转，门口电子围栏亮着致命高压警示灯。',
        choices: [
          { label: '【冷核频段联动】广播冷核识别码令炮塔休眠，零伤拆走芯片库！', tag: '需冷核线索 · 零伤+芯片3+黄金2', kind: 'loot', reqFlag: 'coldcore_freq', reward: { techChips: 3, goldLoot: 2 }, armorDmg: 0 },
          { label: '用绝缘拖车钩拉断围栏主缆，稳妥推进雷达大厅', tag: '安全破网 · 废铁+22 / 芯片+1', kind: 'loot', reward: { scrap: 22, techChips: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '数据处理厅 · 自律激光防卫塔',
        banner: SCENE_ASSETS.monMech,
        desc: '为防气象武器机密外泄，大厅升起四座嵌入式双联激光防卫塔，将整个房间切成交叉红网！',
        choices: [
          { label: '全火力逐一拆毁激光防卫塔，截获机密金库芯片！', tag: '机械精英(178战) · 爆芯片3+黄金2', kind: 'combat', enemyName: '加密激光防卫塔阵', faction: 'mech', power: 178, isBoss: false, reward: { techChips: 3, goldLoot: 2 } },
          { label: '放出车载热诱饵干扰激光瞄准，斜切冲入地下发射井', tag: '诱饵突破 · 免费无伤+芯片1', kind: 'loot', reward: { techChips: 1 }, armorDmg: 0 },
        ],
      },
      {
        title: '球顶核心室 · 冷核频段防卫炮塔阵',
        banner: SCENE_ASSETS.monMech,
        desc: '三座联动充能的【冷核频段防卫炮塔阵】启动自毁倒计时，誓要将所有气象站机密连同你一起抹除！',
        choices: [
          { label: '抢在自毁前轰碎主炮塔核心，带走全站芯片与黄金！', tag: '关底 Boss(208战) · 50钻+4芯片+4黄金', kind: 'combat', enemyName: '冷核频段防卫炮塔阵', faction: 'mech', power: 208, isBoss: true, reward: { techChips: 3, goldLoot: 3 } },
        ],
      },
    ],
  },
  {
    id: 'dng_20', sector: 's2', zoneReq: 360, recommendedPower: 198, fuelEntry: 10, faction: 'human',
    name: '失联特种装甲旅残骸', short: '失联装甲旅', banner: SCENE_ASSETS.monBoss,
    envEffect: '【第二战区终极团本】高强度铁甲对决，首通额外掉落绝密黑盒！',
    storyLink: '联动【荒野十冠车王争霸】冰桥总决赛与旧世军工真相',
    dropSummary: '绝密黑盒 / 军工芯片 / 黄金 / 52钻',
    clearReward: { techChips: 4, goldLoot: 4, blackboxKeys: 1, supplyKeys: 1, bp: 5, diamonds: 52 },
    rooms: [
      {
        title: '雪原阵地 · 冻僵的步兵战车方阵',
        banner: SCENE_ASSETS.evRaider,
        desc: '整支旧世特种装甲旅被突如其来的 -60℃ 冰暴冻死在跨江高速尽头，几十台涂着迷彩的步战车像纪念碑般矗立，但营地深处却冒着炊烟！',
        choices: [
          { label: '搜索外围指挥车，带走满箱军用柴油与高爆穿甲弹', tag: '搜刮军车 · 零伤+柴油20L+穿甲弹×1', kind: 'loot', reward: { fuel: 20, item: { id: 'it_ap_shell', qty: 1 } }, armorDmg: 0 },
          { label: '直接拆解步战车反应装甲块焊到自己车身上', tag: '拆甲强身 · 永久护甲上限+10 / 废铁+20', kind: 'loot', reward: { permArmor: 10, scrap: 20 }, armorDmg: 4 },
        ],
      },
      {
        title: '弹药补给区 · 黑鹰武装突击排',
        banner: SCENE_ASSETS.evRaider,
        desc: '占领这片军械坟场的雇佣兵精锐【黑鹰武装突击排】开着翻新步战车迎面杀来，试图把你彻底留在跨江区！',
        choices: [
          { label: '正面硬碰硬！击溃黑鹰步战车突击排！', tag: '人系精英(186战) · 爆芯片2+黄金3', kind: 'combat', enemyName: '黑鹰步战车突击排', faction: 'human', power: 186, isBoss: false, reward: { techChips: 2, goldLoot: 3 } },
          { label: '借报废坦克残骸群打迂回战，直插中军旅部', tag: '残骸迂回 · 免费无伤+废铁18', kind: 'loot', reward: { scrap: 18 }, armorDmg: 0 },
        ],
      },
      {
        title: '旅部指挥堡 · 断桥黑鹰突击连长',
        banner: SCENE_ASSETS.monBoss,
        desc: '驾驶改装八轮突击炮车的【断桥黑鹰突击连长】冷笑拉栓：“能闯进我旅部的人，不是死人，就是配开走这把绝密黑盒的狠人！”',
        choices: [
          { label: '决战第二战区毕业 Boss「断桥黑鹰突击连长」！', tag: '关底 Boss(218战) · 52钻+绝密黑盒+4芯片', kind: 'combat', enemyName: '断桥黑鹰突击连长', faction: 'human', power: 218, isBoss: true, reward: { techChips: 3, goldLoot: 4 } },
        ],
      },
    ],
  },
];
