// 《这车我改定了》v1.0 深度剧情与事件总库
// 涵盖：前7天恩怨与捡漏、豪车打脸、第8天断电高潮、五大1000km战区事件与守关Boss、5位专家招募、黑市二楼坑杀拍卖会、姿态专属打脸、血雾气象真相、玩家镜像与荒野路碑

import { SCENE_ASSETS, MONSTER_FACTIONS } from './catalog.js?v=136';

export const PLAYER_MIRRORS = [
  {
    id: 'm_wang',
    owner: '老王的武装五菱',
    kmRange: [30, 190],
    power: 46,
    banner: SCENE_ASSETS.car_wuling || './assets/images/car_wuling.jpg',
    carDesc: '一台车顶焊满铁丝网和射灯的银色五菱，车尾歪歪扭扭挂着半截农用拖斗。',
    quote: '“兄弟别硬闯！这高架我昨夜刚清完雪，留 15L 柴油或者 2 份罐头，我放你过去！”',
    tollFuel: 15, lootFuel: 28, lootScrap: 22, lootFood: 4, lootGold: 3,
  },
  {
    id: 'm_lin',
    owner: '林姐的极寒医疗队',
    kmRange: [120, 360],
    power: 76,
    friendly: true,
    banner: './assets/images/car_rv.jpg',
    carDesc: '两节涂着红十字的白色装甲房车停在雪坡背风处，烟囱冒着淡淡热气。',
    quote: '“车上有冻伤的吗？拿柴油来换抗生素和钢板，敢动歪心思，车顶狙击手不长眼。”',
    tollFuel: 14, lootFuel: 24, lootScrap: 30, lootFood: 5, lootGold: 4,
  },
  {
    id: 'm_qiang',
    owner: '阿强的核能大巴',
    kmRange: [260, 520],
    power: 128,
    banner: './assets/images/car_bus.jpg',
    carDesc: '三节车厢连成一条黑铁蜈蚣，车窗透出刺眼紫光温室灯，双联机枪正瞄着你的驾驶室。',
    quote: '“哟，单车也敢闯跨江桥？把你车上防爆零件拆下来，饶你一条命！”',
    tollFuel: 24, lootFuel: 42, lootScrap: 44, lootFood: 7, lootGold: 5,
  },
  {
    id: 'm_jay',
    owner: '港岛阿杰·六驱长龙',
    kmRange: [440, 740],
    power: 196,
    banner: './assets/images/car_truck.jpg',
    carDesc: '六驱军卡拖着熔炉车与炮塔车，履带般的重胎把酸雪碾出两条黑沟。',
    quote: '“靓仔，酸雨区我包场了！要么留下 28L 抗冻柴油，要么尝尝我车顶穿甲弹！”',
    tollFuel: 28, lootFuel: 50, lootScrap: 56, lootFood: 8, lootGold: 6,
  },
  {
    id: 'm_wolf',
    owner: '北境孤狼·宽体超跑团',
    kmRange: [650, 940],
    power: 268,
    banner: './assets/images/car_supercar.jpg',
    carDesc: '一台宽体改装雪地超跑领衔，后面紧跟着两节电磁炮挂车，大灯在血雾中格外刺眼。',
    quote: '“能开进血雾禁区的都是狠角色，敢不敢跟我拼一场真刀真枪的公路决斗？”',
    tollFuel: 32, lootFuel: 60, lootScrap: 68, lootFood: 10, lootGold: 8,
  },
];

export const WRECK_NOTES = [
  {
    owner: '第 19 天的老李',
    km: 65,
    note: '“千万别进前面亮红灯的隧道，里面全是冻不死的变异犬！副驾底下留了半桶油和两块金条，谁捡到算谁的。”',
    lootFuel: 18, lootScrap: 16, lootGold: 2,
  },
  {
    owner: '深圳陈工（三周目）',
    km: 195,
    note: '“跨江桥北头防空洞密码是 0714！我花两条命试出来的，里面有军用空投钥匙和成箱黄金！别谢我，替我把车开到赤道！”',
    lootFuel: 14, lootScrap: 24, lootGold: 3,
    grantsIntel: 'bunker_0714',
  },
  {
    owner: '渝州老赵（五周目）',
    km: 410,
    note: '“酸雨区没有复合防爆装甲别硬冲！另外黑市拍卖二楼坐着的黑衣男是托儿，敢抬价到 25 废铁就立刻撒手坑死他！”',
    lootFuel: 16, lootScrap: 30, lootGold: 4,
    grantsIntel: 'auction_scam',
  },
  {
    owner: '气象局逃亡研究员',
    km: 640,
    note: '“这场极寒根本不是自然天灾！血雾禁区里有一座废弃观测塔，门禁密钥是 9901，拿走里面的黑匣子磁带带进赤道方舟，就能揭穿真相！”',
    lootFuel: 14, lootScrap: 26, lootGold: 4,
    grantsIntel: 'tower_9901',
  },
];

// 前 7 天城市恩怨 / 捡漏 / 招募事件
export const PREP_EVENTS = [
  {
    id: 'prep_ex',
    title: '前任发来借钱语音',
    speaker: '通讯弹窗 · 林薇薇',
    banner: SCENE_ASSETS.supermarket,
    text: '手机屏幕亮起。上一次极寒第三天把你反锁在门外、卷走你所有口粮和羽绒服的前女友林薇薇发来语音：“听说你把存款都取出来了？正好我弟买婚房差 8 万，你先转我呗，大不了这周末陪你吃顿饭。”',
    choices: [
      {
        label: '反手套路她倒借 3 万（“急着周转，下周一连本带利还你 4 万”）',
        tag: '信息差反杀',
        effect: (s) => {
          s.cash += 30000;
          s.grudges.push({ id: 'g_ex', name: '林薇薇', power: 30, cleared: false, note: '灾变前被你反借走 3 万，正骂你忘恩负义' });
          return '你装作急需垫资给大项目，许诺下周一给她 1 万高息。贪财的林薇薇果然转了 3 万过来——反正第八天银行系统就崩了。现金 +¥30,000。';
        },
      },
      {
        label: '直接拉黑，省下时间去冷库多抢一车牛肉',
        tag: '利落省时',
        effect: (s) => {
          s.food += 6;
          s.grudges.push({ id: 'g_ex', name: '林薇薇', power: 30, cleared: false, note: '被你冷酷拉黑，扬言要让你后悔' });
          if (s.worldFlags) s.worldFlags.grudge_ex = true;
          if (s.arcProgress) s.arcProgress.arc_grudge = Math.max(s.arcProgress.arc_grudge || 0, 1);
          return '你面无表情按下拉黑，转头又搬空一车真空酱牛肉与自热火锅。口粮 +6 天。';
        },
      },
    ],
  },
  {
    id: 'prep_relative',
    title: '极品大伯堵在超市停车场',
    speaker: '仓储超市地下车库',
    banner: SCENE_ASSETS.supermarket,
    text: '你刚把两车压缩饼干和柴油桶搬上车，大伯背着手晃过来，拍着引擎盖冷笑：“花钱买台破车焊满铁皮，还往家里堆泡面？真信网上那些极寒末日谣言啊？借我开两天去水库钓鱼！”',
    choices: [
      {
        label: '“行啊，拿你地下室那台闲置柴油发电机和两桶油来押”',
        tag: '顺手薅装备',
        effect: (s) => {
          s.scrap += 22;
          s.fuel += 18;
          s.grudges.push({ id: 'g_uncle', name: '极品大伯', power: 35, cleared: false, note: '骂你神经病，等着看你笑话' });
          return '大伯骂你抠门，为了面子真把吃灰的柴油发电机和两桶油甩给你，结果车钥匙你压根没掏！废铁 +22，柴油 +18L。';
        },
      },
      {
        label: '丢下一句“第八天别来敲我车窗”，直接关门走人',
        tag: '立Flag',
        effect: (s) => {
          s.morale = Math.min(100, s.morale + 10);
          s.grudges.push({ id: 'g_uncle', name: '极品大伯', power: 35, cleared: false, note: '放话零下五十度也不会求你' });
          return '大伯在背后笑得直拍大腿。你坐进驾驶座擦了擦扳手，心情无比平静。士气 +10。';
        },
      },
    ],
  },
  {
    id: 'prep_mechanic',
    title: '汽修厂墙角的退役机械师',
    speaker: '城西汽修厂 · 老周',
    banner: './assets/images/crew_zhou.jpg',
    text: '上一次在极寒第 15 天替你修好断轴、最后自己冻死在雪坑里的老师傅老周，此刻正因为交不起闺女手术费，被黑心老板扣着工资赶出门。',
    choices: [
      {
        label: '直接甩出 ¥22,000 结清医药费，邀他第八天上车（招募专家【老周】）',
        tag: '招募首席机械师',
        costCash: 22000,
        effect: (s, helpers) => {
          s.cash -= 22000;
          helpers.recruitCrew(s, 'zhou');
          s.scrap += 18;
          if (s.worldFlags) s.worldFlags.zhou_hired = true;
          if (s.arcProgress) s.arcProgress.arc_zhou = Math.max(s.arcProgress.arc_zhou || 0, 1);
          return '老周红着眼眶接过钱，连夜扛着全套军用焊枪帮你加固了底盘，发誓这条命归你车队！招募传奇专家【老周】（开启老周寻亲专属故事链！每日修甲+8，战力+16），废铁 +18。';
        },
      },
      {
        label: '花 ¥6,000 买下他手里珍藏的装甲焊接图纸',
        tag: '稳妥投资',
        costCash: 6000,
        effect: (s) => {
          s.cash -= 6000;
          s.scrap += 28;
          return '老周感激地把珍藏的装甲焊接图和整箱军规焊条全给了你。废铁 +28。';
        },
      },
      {
        label: '手头拮据拿不出钱，留个联络频率并帮他搬完工具箱先撤',
        tag: '免费保底 · 不花钱',
        effect: (s) => {
          s.scrap += 6;
          s.morale = Math.min(100, s.morale + 4);
          return '老周叹了口气拍拍你肩膀：“都不容易，这几根军规焊条你拿去应急吧。”你没花一分钱离开汽修厂。废铁 +6，士气 +4。';
        },
      },
    ],
  },
  {
    id: 'prep_blackmarket',
    title: '废品站深处的神秘军箱',
    speaker: '城郊废品站',
    banner: SCENE_ASSETS.crateMilitary,
    text: '收废铁的瘸腿老板拉开帆布，露出两只带铅封的军绿色铁箱：“部队报废拍卖流出来的，不知道里头是垃圾还是宝贝，一口价 ¥18,000，赌不赌？”',
    choices: [
      {
        label: '直接刷卡搬上车！（获得军用空投钥匙 ×2）',
        tag: '必赚投资',
        costCash: 18000,
        effect: (s) => {
          s.cash -= 18000;
          s.supplyKeys += 2;
          return '你摸了摸箱角熟悉的军工编号，直接刷卡拉上车！获得【军用空投钥匙 ×2】，随时去「撬空投箱」抽拖挂车厢蓝图。';
        },
      },
      {
        label: '现金留着买柴油或存开局资金，先撤',
        tag: '保守求稳',
        effect: (s) => {
          s.fuel += 14;
          return '你转头去隔壁小油站多灌了两桶负 35 号防冻柴油。柴油 +14L。';
        },
      },
    ],
  },
  {
    id: 'prep_landlord',
    title: '黑心房东坐地涨租逼搬家',
    speaker: '老旧小区楼道 · 房东王扒皮',
    banner: SCENE_ASSETS.prepGarage,
    text: '听说你想提前退租拿回押金，房东王扒皮翘着二郎腿冷笑：“违约金扣光！你屋里那台空调划了道印子，还得赔我三千，不然别想把车开出小区！”',
    choices: [
      {
        label: '直接亮出提前录好的他偷接电表证据，逼他双倍退押金',
        tag: '反手拿捏',
        effect: (s) => {
          s.cash += 16000;
          s.morale = Math.min(100, s.morale + 6);
          return '王扒皮脸色刷白，哆哆嗦嗦当场转账赔了你一万六封口费！现金 +¥16,000，士气 +6。';
        },
      },
      {
        label: '懒得废话，顺手把他囤在储藏室的腊肉和备用柴油全搬走抵债',
        tag: '以物抵债',
        effect: (s) => {
          s.food += 5;
          s.fuel += 12;
          return '你一把撬开他的储藏室锁头，搬走半扇腊肉和两桶备油直接装车。口粮 +5，柴油 +12L。';
        },
      },
    ],
  },
  {
    id: 'prep_reunion',
    title: '富二代同学会当众嘲讽',
    speaker: '酒店停车场 · 昔日班长周豪',
    banner: SCENE_ASSETS.dealership,
    text: '你去酒店后厨批发冻肉，正好撞见开着保时捷的富二代班长周豪。他扫了眼你浑身机油味，当着一众同学嗤笑：“哟，听说你辞职买破车囤泡面？活得这么惨，要不来我公司当保安？”',
    choices: [
      {
        label: '冷笑递给他一张“第 8 天零下五十度求生须知”名片，转身收走后厨全部冻牛肉',
        tag: '记入恩怨簿',
        effect: (s) => {
          s.food += 8;
          s.grudges.push({ id: 'g_zhouhao', name: '富二代周豪', power: 82, cleared: false, note: '灾变前当众羞辱你，末日里靠家里钱组了支傲慢车队' });
          return '全场哄堂大笑把你当疯子。你把周豪的名字写进黑匣子恩怨簿，带着满满一车冻牛肉离开。口粮 +8。';
        },
      },
      {
        label: '借着酒局气氛反手把家里旧表高价卖给爱面子的周豪',
        tag: '精准割韭菜',
        effect: (s) => {
          s.cash += 24000;
          return '周豪为了在女同学面前装大方，咬牙花两万四买下你的旧机械表——三天后这表连半块压缩饼干都不值。现金 +¥24,000。';
        },
      },
    ],
  },
  // === v3.0 新增 6 个和平前七天高趣事件 ===
  {
    id: 'prep_meteor_friend',
    title: '气象局老同学深夜私发加密截图',
    speaker: '微信加密群 · 大学室友小陈',
    banner: SCENE_ASSETS.bank,
    text: '在国家气象中心值班的室友凌晨两点给你发来一张发紫的卫星云图：“哥们，别外传！北极冷核异常下沉，内部预案已经启动！趁大家还以为是普通寒潮，我把应急仓库打折渠道发你！”',
    choices: [
      {
        label: '花 ¥9,000 走内部团购拉一整批极地军粮与防冻柴油',
        tag: '内线抄底',
        costCash: 9000,
        effect: (s) => {
          s.cash -= 9000;
          s.food += 12;
          s.fuel += 30;
          s.morale = Math.min(100, s.morale + 6);
          return '走气象局后勤通道直接半价拖回一车军用自热粮和负 50 号柴油！口粮 +12，柴油 +30L。';
        },
      },
      {
        label: '托他帮忙查清楚冷核异变的真实源头坐标',
        tag: '提前布局真结局',
        effect: (s) => {
          s.intel.add('bunker_0714');
          s.morale = Math.min(100, s.morale + 8);
          if (s.worldFlags) s.worldFlags.meteor_trace = true;
          if (s.arcProgress) s.arcProgress.arc_meteor = Math.max(s.arcProgress.arc_meteor || 0, 1);
          return '他连夜发来冷核频段密档与旧时代防空洞密码「0714」（已永久写入黑匣子，并提前点亮【气象武器阴谋】主线第 1 幕！）。';
        },
      },
    ],
  },
  {
    id: 'prep_hardware_sale',
    title: '城郊五金钢材厂老板跑路清仓',
    speaker: '城南机电城 · 铁门半开',
    banner: SCENE_ASSETS.gasStation,
    text: '钢材老板欠了一屁股债准备连夜买机票出国，仓库里堆着几十吨高强度 Mn13 耐磨钢板和焊条，现场论堆甩卖！',
    choices: [
      {
        label: '砸 ¥11,000 全包！塞爆后备箱与车顶行李架',
        tag: '暴赚废铁',
        costCash: 11000,
        effect: (s) => {
          s.cash -= 11000;
          s.scrap += 55;
          return '这批特种钢进入第 8 天末日就是无价之宝！直接囤够两件武装件用料：废铁 +55！';
        },
      },
      {
        label: '顺手花 ¥4,000 收一套军工级备用焊机与急救照明包',
        tag: '稳妥淘货',
        costCash: 4000,
        effect: (s) => {
          s.cash -= 4000;
          s.scrap += 22;
          s.med += 2;
          return '抄底拿下一套便携焊机与急救箱，性价比爆表！废铁 +22，药品 +2。';
        },
      },
      {
        label: '现金见底买不起整批，顺手捡些门口散落的角铁焊条就走',
        tag: '免费保底 · 不花钱',
        effect: (s) => {
          s.scrap += 8;
          return '老板忙着装箱根本顾不上门口废料堆，你白捡了一捆高标号角铁与焊条装车走人。废铁 +8。';
        },
      },
    ],
  },
  {
    id: 'prep_scam_invest',
    title: '前同事热心推销“年化 40% 极寒概念基金”',
    speaker: '写字楼咖啡厅 · 理财经理阿凯',
    banner: SCENE_ASSETS.bank,
    text: '平时从不理你的前同事阿凯突然请你喝拿铁，拍胸脯推荐他代理的私人高息理财：“把钱放卡里干嘛？投我这儿，一个月稳赚四成！”你太清楚了，三天后整个金融网都要冻停。',
    choices: [
      {
        label: '反手演戏把他忽悠进二手车群，赚他 ¥18,000 中介介绍费',
        tag: '反向收割',
        effect: (s) => {
          s.cash += 18000;
          s.morale = Math.min(100, s.morale + 5);
          return '你假装大客户要买他的高息产品，条件是先帮朋友收一辆车并预付介绍佣金，转手净赚 ¥18,000！';
        },
      },
      {
        label: '顺手把他送的拉客礼品卡全换成超市购物券扫空零食区',
        tag: '白嫖物资',
        effect: (s) => {
          s.food += 6;
          s.fuel += 10;
          return '白拿了六箱能量棒、自热饭和两张中石化加油卡！口粮 +6，柴油 +10L。';
        },
      },
    ],
  },
  {
    id: 'prep_express_raid',
    title: '网购囤货快递站爆仓遭抢',
    speaker: '菜鸟驿站门口 · 混乱排队',
    banner: SCENE_ASSETS.supermarket,
    text: '全城气温骤降，网上订的冲锋衣和真空肉堆满快递站，几个横眉竖眼的街溜子想插队顺走你的大纸箱！',
    choices: [
      {
        label: '抄起扳手往地上一砸，硬气护住全部包裹还顺走打折清仓货',
        tag: '霸气护货',
        effect: (s) => {
          s.food += 8;
          s.med += 2;
          s.morale = Math.min(100, s.morale + 8);
          return '街溜子看你眼神狠得像见过血，骂骂咧咧退开了。快递站老板佩服你，顺手把拒收的两箱压缩饼干也送你！口粮 +8，药品 +2。';
        },
      },
      {
        label: '直接把整批紧俏暖宝宝翻倍转卖给现场富婆，赚一笔快钱',
        tag: '末日前套利',
        effect: (s) => {
          s.cash += 15000;
          return '恐慌刚起，富婆二话不说扫码买走你多囤的暖宝宝，现金 +¥15,000！';
        },
      },
    ],
  },
  {
    id: 'prep_ev_charger',
    title: '地下车库抢车位撞见暴躁豪车车主',
    speaker: '小区地库 B2 · 喇叭长鸣',
    banner: SCENE_ASSETS.prepGarage,
    text: '你正往车上搬成箱罐头，一辆乱停双车位的敞篷跑车堵死了出口，车主戴着墨镜冲你叫嚣：“开个破车占什么道？蹭掉一块漆你赔得起吗！”',
    choices: [
      {
        label: '默默拍下他违停报警，并把这嚣张货记进黑匣子恩怨簿',
        tag: '记仇 · 末日清算',
        effect: (s) => {
          s.grudges.push({ id: 'g_b2_rich', name: '地库敞篷哥', power: 65, cleared: false, note: '灾变前在地库堵门羞辱你，末日里他那台敞篷车怕是要冻成冰棍' });
          s.morale = Math.min(100, s.morale + 6);
          s.scrap += 12;
          return '交警十分钟就把他拖走了！你在物业废料间顺手捡了一捆方钢。废铁 +12，恩怨簿 +1。';
        },
      },
      {
        label: '懒得废话，趁他不注意顺走他后备箱没关严的两桶防冻玻璃水与拖车绳',
        tag: '顺手牵羊',
        effect: (s) => {
          s.fuel += 10;
          s.scrap += 14;
          return '你拿走全套高强度拖车钢缆与高标号添加剂扬长而去！柴油 +10L，废铁 +14。';
        },
      },
    ],
  },
  {
    id: 'prep_used_car_gem',
    title: '旧车市场老头低价处理军用淘汰工具箱',
    speaker: '城东汽配城角落 · 铁皮屋',
    banner: SCENE_ASSETS.dealership,
    text: '一位退休部队汽修老班长正打包返乡，翻出一箱未开封的军用应急破冰工具、一盒纳米补胎胶，甚至还有一枚退役照明弹。',
    choices: [
      {
        label: '花 ¥8,000 整箱拿下！（含高阶战术消耗品！）',
        tag: '超值奇遇',
        costCash: 8000,
        effect: (s) => {
          s.cash -= 8000;
          s.scrap += 20;
          s.items.it_nanokit = (s.items.it_nanokit || 0) + 1;
          s.items.it_flare = (s.items.it_flare || 0) + 1;
          return '老班长竖起大拇指：“小伙子眼光毒！”获得【军用纳米速修贴片 ×1】、【高频强光驱雾弹 ×1】、废铁 +20！';
        },
      },
      {
        label: '向老班长请教零下六十度柴油防挂蜡秘诀',
        tag: '白嫖技艺',
        effect: (s) => {
          s.fuel += 18;
          s.morale = Math.min(100, s.morale + 8);
          return '老班长教你掺入航空煤油防凝法，顺手送你一整桶特调防冻柴油！柴油 +18L，士气 +8。';
        },
      },
    ],
  },
];

export function buildPrestigeCarEvent(carName) {
  return {
    id: 'prep_prestige_slap',
    title: `开着「${carName}」停进仓储超市，全场死寂`,
    speaker: '仓储会员店卸货区 · 全场瞩目',
    banner: SCENE_ASSETS.dealership,
    text: `你一脚轰油门，把刚从顶级 4S 店全款提出来的【${carName}】横停在超市卸货区，锃亮的原厂车漆在灯光下格外刺眼。正好撞见挽着富二代新欢的林薇薇和极品大伯——两人看清车标，下巴直接掉在地上！林薇薇瞬间甩开新欢冲过来：“你哪来这么多钱全款提的这种豪车？！之前是我糊涂了……”`,
    choices: [
      {
        label: '按下车窗，丢给超市经理五千小费直接包场装货，理都不理她',
        tag: '顶级装逼打脸',
        effect: (s) => {
          s.food += 14;
          s.morale = 100;
          s.goldLoot += 3;
          s.grudges.push({ id: 'g_ex', name: '林薇薇', power: 30, cleared: false, note: '看见你全款提豪车悔青肠子，却被你当众无视' });
          return '超市经理亲自带着六个壮汉帮你把整排牛肉罐头和极地睡袋塞满车厢！林薇薇站在原地气得发抖。口粮 +14，士气拉满，顺手收走银行VIP送的 3 块纪念金条！';
        },
      },
      {
        label: '微笑踩一脚声浪：“多谢上一次教我做人，第八天零下五十度见”',
        tag: '气场碾压',
        effect: (s) => {
          s.morale = 100;
          s.fuel += 28;
          s.scrap += 15;
          return 'V10 引擎咆哮引来满场围观，旁边加油站老板看你座驾霸气直接按内部价塞满防冻柴油！柴油 +28L，废铁 +15，士气拉满。';
        },
      },
    ],
  };
}

export function buildDay8ClimaxEvent(state) {
  const exG = state.grudges.find((g) => g.name === '林薇薇');
  const uncleG = state.grudges.find((g) => g.name === '极品大伯');
  const who = exG
    ? '前几天还想管你借钱的前女友林薇薇和她弟弟'
    : uncleG
      ? '前几天在车库骂你疯子的极品大伯一家'
      : '平时在楼道里最势利眼、嘲笑你囤泡面像神经病的邻居一家';
  const targetGrudge = exG || uncleG || null;
  return {
    id: 'day8_climax',
    title: '第 8 天 · 全城断电，车窗外的疯狂拍打',
    speaker: '车外 -42℃ ｜ 极寒断电夜 · 车内暖灯亮起',
    banner: SCENE_ASSETS.snowStuck,
    text: `凌晨四点，整座城市灯光啪地全灭，鹅毛大雪夹着冰雹砸在挡风玻璃上，大街上几十台没做准备的私家车瞬间熄火冻死在雪里。\n你打开车内暖风，自热毛肚火锅咕嘟咕嘟冒着红油香气。忽然，车窗被冻得发紫的手疯狂拍响——${who}缩在雪里尖叫：“开门！你车里那么暖和！快放我们上去，不然我砸你玻璃了！”`,
    choices: [
      {
        label: '摇下两指车窗，吹一口火锅热气，一脚油门溅他一身黑雪',
        tag: '极致爽感 · 士气暴涨',
        effect: (s) => {
          s.morale = Math.min(100, s.morale + 20);
          s.km += 20;
          s.slappedDay8 = true;
          if (s.worldFlags) s.worldFlags.ex_abandoned = true;
          if (s.arcProgress) s.arcProgress.arc_grudge = Math.max(s.arcProgress.arc_grudge || 0, 2);
          if (targetGrudge) targetGrudge.note += '（第 8 天断电夜被你冷酷溅了一身黑雪）';
          return '你端着热汤朝窗外晃了晃，在对方绝望的咒骂声中挂挡踩死油门，碾着积雪一路冲上出城高架！士气 +20，行驶 +20km。（这段因果将在第三战区迎来终局回响！）';
        },
      },
      {
        label: '“把身上的金饰和退烧药交出来，否则立刻滚蛋”',
        tag: '榨干价值 · 赚下一局黄金',
        effect: (s) => {
          s.goldLoot += 2;
          s.med += 2;
          s.morale = Math.max(20, s.morale - 4);
          s.tyrantScore = (s.tyrantScore || 0) + 1;
          if (targetGrudge) targetGrudge.cleared = true;
          return '对方为了活命哆哆嗦嗦交出金链子和退烧药，你收好应急药和黄金（结算折算成下一局巨额继承金！），在前面路口把白眼狼踢下车。黄金 +2，药品 +2。';
        },
      },
      {
        label: '扔两包压缩饼干在雪地里，掉头绝尘而去',
        tag: '留一线因果',
        effect: (s) => {
          s.food = Math.max(0, s.food - 1);
          s.morale = Math.min(100, s.morale + 10);
          s.humanity = (s.humanity || 0) + 2;
          if (s.worldFlags) s.worldFlags.ex_slave = true;
          if (s.arcProgress) s.arcProgress.arc_grudge = Math.max(s.arcProgress.arc_grudge || 0, 2);
          if (s.rep) s.rep.survivor = Math.min(100, (s.rep.survivor || 0) + 12);
          return '两包饼干与后厢一角留给了悔悟的落难者，这一念因果将在后续酸雨战区为你带来意想不到的暗线回报！口粮 -1，士气 +10，自由幸存者声望 +12。';
        },
      },
    ],
  };
}

// 5 大战区守关 Boss 事件（支持四大怪物谱系克制 + 战术道具投放！）
export function buildZoneBossEvent(zone) {
  const facId = zone.bossFaction || 'human';
  const fac = MONSTER_FACTIONS[facId] || MONSTER_FACTIONS.human;
  return {
    id: `boss_${zone.id}`,
    isBoss: true,
    faction: facId,
    enemyPower: zone.bossPower,
    title: `【战区守关】${zone.bossName}`,
    speaker: `${zone.name} · 里程 ${zone.bossKm}km ｜ ${fac.name}`,
    banner: zone.index === 5 ? SCENE_ASSETS.monBoss : (facId === 'mech' ? SCENE_ASSETS.monMech : facId === 'eldritch' ? SCENE_ASSETS.monEldritch : SCENE_ASSETS.evRaider),
    text: `通往下一个战区的必经关口被彻底封死！${zone.bossName}率领精锐军阵横在雪路中央，弱点情报：【${fac.weaknessText}】。你可以在开火前装配一枚战术道具大幅压制敌方！`,
    choices: [
      {
        label: `全火齐开！进入多回合战术决战「${zone.bossName}」（基础战力 ${zone.bossPower}）`,
        tag: '多回合Boss决战 · 最高爆率',
        combatNeed: zone.bossPower,
        faction: facId,
        tactical: true, // 实际进入多回合车战，胜算要按车战实打估算
        effect: (s, helpers) => {
          if (helpers.startTacticalCombat) {
            helpers.startTacticalCombat(s, {
              title: `【战区守关 Boss】${zone.bossName}`,
              enemyName: zone.bossName,
              faction: facId,
              isBoss: true,
              banner: zone.index === 5 ? SCENE_ASSETS.monBoss : (facId === 'mech' ? SCENE_ASSETS.monMech : facId === 'eldritch' ? SCENE_ASSETS.monEldritch : SCENE_ASSETS.evRaider),
              power: zone.bossPower,
              bossZoneId: zone.id,
              rewards: {
                supplyKeys: 1,
                blackboxKeys: zone.index >= 3 ? 1 : 0,
                goldLoot: 3 + zone.index,
                techChips: 1 + Math.floor(zone.index / 2),
                bioCrystals: 1 + Math.floor(zone.index / 2),
                scrap: 26 + zone.index * 8,
                fuel: 26,
                km: 24,
              },
            });
            return `战斗警报拉响！你与【${zone.bossName}】正式进入多回合近距决战！`;
          }
          const win = helpers.resolveCombat(s, zone.bossPower, zone.bossName, { isBoss: true, faction: facId });
          if (win.won) {
            s.defeatedBosses.push(zone.id);
            s.km += 24;
            return `${win.log}\n击破守关 Boss！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n被迫撤退，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '趁暴雪夜袭侧翼（耗 20L 柴油，敌方战力直降 25%）',
        tag: '战术奇袭',
        combatNeed: Math.round(zone.bossPower * 0.75),
        faction: facId,
        tactical: true,
        fuelCost: 20,
        check: (s) => s.fuel >= 20,
        failText: '柴油不足 20L',
        effect: (s, helpers) => {
          s.fuel -= 20;
          const weakened = Math.round(zone.bossPower * 0.75);
          if (helpers.startTacticalCombat) {
            helpers.startTacticalCombat(s, {
              title: `【夜袭奇袭战】${zone.bossName}（已被削弱25%）`,
              enemyName: `${zone.bossName}（侧翼混乱）`,
              faction: facId,
              isBoss: true,
              banner: zone.index === 5 ? SCENE_ASSETS.monBoss : (facId === 'mech' ? SCENE_ASSETS.monMech : facId === 'eldritch' ? SCENE_ASSETS.monEldritch : SCENE_ASSETS.evRaider),
              power: weakened,
              bossZoneId: zone.id,
              rewards: {
                supplyKeys: 1,
                goldLoot: 2 + zone.index,
                techChips: 1,
                scrap: 22 + zone.index * 5,
                km: 22,
              },
            });
            return `你关灯绕过主阵地，从风雪盲区炸毁了敌方弹药车！敌方战力直降 25%，进入多回合决战！`;
          }
          const win = helpers.resolveCombat(s, weakened, `${zone.bossName}（混乱侧翼）`, { isBoss: true, faction: facId });
          if (win.won) {
            s.defeatedBosses.push(zone.id);
            s.km += 22;
            return `${win.log}\n成功冲破战区封锁！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n侧翼伏击受阻，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '暂退 15 公里去废土商路补给或改装升级，改天再来拆了他',
        tag: '战略后撤',
        effect: (s) => {
          s.km = Math.max(0, s.km - 15);
          s.fuel = Math.max(0, s.fuel - 6);
          return '君子报仇不急一时，你掉头回撤 15km 避开关口火力，准备先攒晶核/芯片强化座驾再杀回来！';
        },
      },
    ],
  };
}

// 公路深度随机事件池（含 4 位公路专家招募、黑市二楼坑杀拍卖、姿态反杀/威压、运钞车金库、血雾气象实验塔）
export const HIGHWAY_EVENTS = [
  {
    id: 'hw_auction_fair',
    minKm: 80,
    title: '高架桥底 · 废土黑市地下拍卖会',
    speaker: '铁轨黑市二楼包厢 · 竞价敲槌',
    banner: SCENE_ASSETS.evGold,
    text: '黑市今晚压轴拍品是一只未拆封的「军用红色图纸盲盒」。你刚举牌出价 12 废铁，二楼包厢一个满身貂皮的暴发户立刻嗤笑压你一头：“穷鬼凑什么热闹？我出 22 废铁！有种再跟啊！”',
    choices: [
      {
        label: '冷笑设局抬价到 28 废铁，等他跟到 32 立刻撒手坑杀他！（流拍捡漏！）',
        tag: '二楼坑杀 · 智取',
        effect: (s) => {
          const hasEdge = s.fingerId === 'appraiser' || s.intel.has('auction_scam') || s.crew.some((c) => c.id === 'afei');
          s.auctionTrapDone = true;
          if (hasEdge || Math.random() < 0.68) {
            s.supplyKeys += 1;
            s.goldLoot += 2;
            s.morale = Math.min(100, s.morale + 12);
            return '你一眼看出那只华丽箱子是空壳，故意装作志在必得把价抬到天上，最后关头突然撒手！二楼暴发户砸光家底拍了个空铁盒当场吐血，你顺手用 8 废铁底价捡漏了角落蒙尘的真军用蓝图箱！获得【空投钥匙 +1】、黄金 +2、士气 +12。';
          }
          s.scrap = Math.max(0, s.scrap - 12);
          s.supplyKeys += 1;
          return '对方咬牙没上当，你花 12 废铁直接拍下盲盒，撬开拿出一把军用空投钥匙。废铁 -12，空投钥匙 +1。';
        },
      },
      {
        label: '直接花 18 废铁稳稳买走旁边的流拍军用油罐与空投钥匙',
        tag: '稳妥交易',
        check: (s) => s.scrap >= 18,
        failText: '废铁不足 18',
        effect: (s) => {
          s.scrap -= 18;
          s.fuel += 26;
          s.supplyKeys += 1;
          return '你不跟二楼斗气，安静收走全套防冻柴油与空投钥匙。废铁 -18，柴油 +26L，空投钥匙 +1。';
        },
      },
      {
        label: '用 4 天多余口粮换 28 废铁与 20L 柴油',
        tag: '以粮换油铁',
        check: (s) => s.food >= 4,
        failText: '口粮不足 4 天',
        effect: (s) => {
          s.food -= 4;
          s.scrap += 28;
          s.fuel += 20;
          return '热乎的真空牛肉在黑市堪比黄金！口粮 -4，废铁 +28，柴油 +20L。';
        },
      },
    ],
  },
  {
    id: 'hw_stealth_slap',
    onlyStance: 'stealth',
    title: '熄灯潜行遇劫道：他们把你当成了肥羊',
    speaker: '扮猪吃虎 · 路障匪帮',
    banner: SCENE_ASSETS.evRaider,
    text: '因为你一直「熄灯潜行」，路边一伙端着土枪的匪帮以为你是没油没炮的落单软柿子，嘻嘻哈哈拦在车头敲引擎盖：“哥们，把车里热汤和娘们交出来，饶你不死！”',
    choices: [
      {
        label: '咔嚓掀开伪装帆布露出车顶重炮塔！全火反杀收缴双倍战利品！',
        tag: '扮猪吃虎 · +50%收益',
        combatNeed: 42,
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 42, '有眼无珠的雪地匪帮');
          if (win.won) {
            s.fuel += 32;
            s.scrap += 30;
            s.goldLoot += 3;
            s.morale = Math.min(100, s.morale + 14);
            return `帆布一掀，重机枪管直接怼到匪首脑门上，对方当场吓尿！${win.log}\n爽快收缴整座匪窝：柴油 +32L、废铁 +30、黄金 +3、士气 +14！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n对方人数比想象中多，你撞开路障强行突围，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '扔两包压缩饼干趁黑绕走，懒得浪费弹药',
        tag: '稳健潜行',
        effect: (s) => {
          s.food = Math.max(0, s.food - 2);
          s.km += 14;
          return '你保持低调迅速脱离险境，口粮 -2，推进 +14km。';
        },
      },
    ],
  },
  {
    id: 'hw_dominant_awe',
    onlyStance: 'dominant',
    title: '全灯鸣笛震慑：小车队主动让道进贡',
    speaker: '威压外放 · 公路霸主气场',
    banner: SCENE_ASSETS.zoneBridge,
    text: '你的远光探照灯和重型气笛在雪原十公里外就能听见！前方盘踞在加油站的十几名武装分子望见你这头钢铁巨兽杀气腾腾开过来，腿肚子当场发软，举着白旗小跑上前递烟。',
    choices: [
      {
        label: '居高临下收下他们的 20L 柴油与 18 废铁“过路平安费”',
        tag: '不战而屈',
        effect: (s) => {
          s.fuel += 20;
          s.scrap += 18;
          s.morale = Math.min(100, s.morale + 10);
          s.tyrantScore = (s.tyrantScore || 0) + 1;
          return '对方点头哈腰把油桶搬上你的拖挂架，连大气都不敢喘。柴油 +20L，废铁 +18，士气 +10。';
        },
      },
      {
        label: '只要他们交出这片区域的暗道地图与防空洞情报，不抢普通物资',
        tag: '恩威并施',
        effect: (s) => {
          s.km += 26;
          s.goldLoot += 2;
          s.humanity = (s.humanity || 0) + 1;
          return '对方感激涕零，主动帮你清理了前方暗冰捷径并奉上 2 块金条。行驶 +26km，黄金 +2。';
        },
      },
    ],
  },
  {
    id: 'hw_bank_vault',
    title: '雪坡侧翻的防弹运钞金库车',
    speaker: '翻覆防弹运钞车 · 黄金闪耀',
    banner: SCENE_ASSETS.evGold,
    text: '一辆侧翻的银行防弹运钞车半埋在雪坡下，后门被撞裂一道口子，满车闪着冷光的银行标准金条散落在雪地里！黑匣子能把这些黄金凭证折现带回下一局的前七天！',
    choices: [
      {
        label: '武装警戒，把整箱金条搬上车！（下一局提超跑专用）',
        tag: '发财暴富',
        combatNeed: 54,
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 54, '闻讯赶来的雪地匪帮');
          if (win.won) {
            s.goldLoot += 6;
            s.scrap += 16;
            return `${win.log}\n整整 6 块标准金条收入暗格！下一局重生直接变现十多万去提超跑！黄金 +6，废铁 +16。`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          s.goldLoot += 2;
          return `${win.log}\n顶着冷枪抢了 2 块金条赶紧撤！黄金 +2，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '顺手捡两块散落雪地的金条就跑，绝不恋战',
        tag: '零风险',
        effect: (s) => {
          s.goldLoot += 2;
          return '落袋为安！悄悄收走 2 块金条，踩油门扬长而去。黄金 +2。';
        },
      },
    ],
  },
  {
    id: 'hw_weather_tower',
    minKm: 600,
    once: true,
    title: '血雾深处 · 旧时代气象武器实验塔',
    speaker: '机密设施 · 极寒真相',
    banner: SCENE_ASSETS.zoneBlood,
    text: '暗红雾气尽头耸立着一座被冰柱包裹的秘密雷达塔，铁门旁蚀刻着绝密编号。这里藏着极寒灾变并非天灾、而是高空人工冷核实验失控的铁证与终极停机密钥！',
    choices: [
      {
        label: '输入路碑破译的门禁密钥「9901」，带走真相磁带与黑盒！',
        tag: '真结局钥匙',
        onlyIfIntel: 'tower_9901',
        effect: (s) => {
          s.hasWeatherTruth = true;
          s.blackboxKeys += 1;
          s.goldLoot += 5;
          return '防爆门轰然滑开！你取走封存着灾变真相的磁带与核心停机密钥（抵达赤道方舟将解锁 S+ 真结局！），顺手拿走绝密黑盒钥匙 +1、黄金 +5！';
        },
      },
      {
        label: '强行爆破闯入，迎战自动防卫机甲炮塔（敌方战力 210）',
        tag: '硬闯真相',
        combatNeed: 210,
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 210, '实验塔自动防卫机甲');
          if (win.won) {
            s.hasWeatherTruth = true;
            s.intel.add('tower_9901');
            s.blackboxKeys += 1;
            return `${win.log}\n你轰碎自动防卫机甲，带走气象真相磁带并将密钥 9901 永久写入黑匣子！获得【绝密黑盒 +1】！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          s.intel.add('tower_9901');
          return `${win.log}\n炮塔火力恐怖，但你在撤退前死死拍下了墙上的门禁密钥「9901」（下一局零伤直开！），车甲 -${win.dmg}。`;
        },
      },
      {
        label: '太危险了，先保命冲向赤道方舟',
        tag: '绕行',
        effect: (s) => {
          s.km += 18;
          return '你踩油门穿过令人窒息的红雾区，推进 +18km。';
        },
      },
    ],
  },
  // 4 位公路专家招募事件（每人配高清实绘立绘）
  {
    id: 'hw_recruit_shenqiu',
    once: true,
    minKm: 70,
    title: '雪地里举着信号弹的武器工程师',
    speaker: '公路护栏旁 · 沈秋',
    banner: './assets/images/crew_shenqiu.jpg',
    text: '一位背着精密仪器的冷艳女工程师半身陷在雪里，她的履带探测车翻进了冰沟。“别开枪！我是南方一号避难所的武器设计师沈秋，带我上车，我能把你车厢连成高压杀阵！”',
    choices: [
      {
        label: '开门拉她上车，递上热牛肉罐头（招募专家【沈秋】）',
        tag: '战力+28 · 羁绊增伤',
        effect: (s, helpers) => {
          s.food = Math.max(0, s.food - 1);
          helpers.recruitCrew(s, 'shenqiu');
          s.scrap += 16;
          return '沈秋喝完热汤立刻帮你重接了火控线路！招募传奇专家【沈秋】，口粮 -1，废铁 +16。';
        },
      },
      {
        label: '只拆她探测车上的高阶电容，不收陌生人',
        tag: '冷血独行',
        effect: (s) => {
          s.scrap += 32;
          s.fuel += 10;
          s.tyrantScore = (s.tyrantScore || 0) + 1;
          return '你拆光翻掉的探测车留下一包饼干后扬长而去。废铁 +32，柴油 +10L。';
        },
      },
    ],
  },
  {
    id: 'hw_recruit_chenmo',
    once: true,
    minKm: 160,
    title: '高架狙击台上的孤狼狙击手',
    speaker: '冰封瞭望塔 · 陈默',
    banner: './assets/images/crew_chenmo.jpg',
    text: '三发精准点射帮你的车队扫清了前方埋伏的变异犬群。一名裹着雪地伪装斗篷的男人滑索落地，收起狙击枪：“我叫陈默，弹药快见底了。搭我一程去南方，一路上的远程威胁我包了。”',
    choices: [
      {
        label: '递上热茶和弹药箱，请他上车顶狙击位（招募专家【陈默】）',
        tag: '战力+36 · 暴击点杀',
        effect: (s, helpers) => {
          s.scrap = Math.max(0, s.scrap - 8);
          helpers.recruitCrew(s, 'chenmo');
          return '陈默利落跃上车顶射击位，冷冷点头：“开车吧。”招募传奇专家【陈默】，废铁 -8。';
        },
      },
      {
        label: '扔给他两盒罐头道谢，各自赶路',
        tag: '萍水相逢',
        effect: (s) => {
          s.food = Math.max(0, s.food - 2);
          s.morale = Math.min(100, s.morale + 10);
          return '陈默抬手敬礼，帮你标注了前方安全路线。口粮 -2，士气 +10。';
        },
      },
    ],
  },
  {
    id: 'hw_recruit_suwan',
    once: true,
    minKm: 240,
    title: '坚守冰封急诊楼的女外科医生',
    speaker: '市立医院三楼 · 苏婉',
    banner: './assets/images/crew_suwan.jpg',
    text: '整座医院早已断电结冰，只有三楼手术室还点着应急灯。女医生苏婉护着最后几箱恒温疫苗，被一伙暴徒堵在门外。',
    choices: [
      {
        label: '轰开医院铁门赶跑暴徒，接她和全套药箱上车（招募专家【苏婉】）',
        tag: '每日士气+6 · 车队保暖+8',
        combatNeed: 64,
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 64, '医院劫药暴徒');
          if (win.won) {
            helpers.recruitCrew(s, 'suwan');
            s.med += 4;
            s.humanity = (s.humanity || 0) + 2;
            return `${win.log}\n苏婉提着手术箱登上你的车队！招募传奇专家【苏婉】，急救药品 +4。`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n暴徒火力凶狠，你掩护她突围失败被迫撤离，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '只从一楼救护车抽油拿药，不卷入冲突',
        tag: '明哲保身',
        effect: (s) => {
          s.fuel += 16;
          s.med += 2;
          return '你在救护车副油箱抽满柴油顺走急救包后离去。柴油 +16L，药品 +2。';
        },
      },
    ],
  },
  {
    id: 'hw_recruit_afei',
    once: true,
    minKm: 320,
    title: '被黑市追杀的情报贩子',
    speaker: '隧道口 · 阿飞',
    banner: './assets/images/crew_afei.jpg',
    text: '一个背着老式军用电台的机灵小伙抱着两块金条狂奔过来，身后追着三辆摩托匪帮：“哥！拉我一把！我手里有全荒野黑市的底价和隐藏防空洞坐标，上车我就给你当军师！”',
    choices: [
      {
        label: '猛打方向盘漂移甩尾拦住摩托，一把拽他上车（招募专家【阿飞】）',
        tag: '战力+14 · 拍卖必赢/黄金+1',
        effect: (s, helpers) => {
          helpers.recruitCrew(s, 'afei');
          s.goldLoot += 2;
          s.intel.add('auction_scam');
          return '阿飞一屁股跌进副驾，把两块金条塞进你手里，还透露了黑市二楼拍卖托儿的内幕！招募专家【阿飞】，黄金 +2。';
        },
      },
      {
        label: '不收惹祸精，加速甩开他们',
        tag: '避嫌',
        effect: (s) => {
          s.km += 16;
          return '你稳稳加速驶离隧道口，行驶 +16km。';
        },
      },
    ],
  },
  // 常规高密度公路事件
  {
    id: 'hw_service_area',
    title: '被雪埋半截的高速服务区',
    speaker: '车载雷达 · 800m 处发现微弱热源',
    banner: SCENE_ASSETS.zoneCity,
    text: '服务区便利店卷帘门被撬开一半，停车场停着三辆熄火的冷链货车。雪地里有杂乱脚印，里面藏着冻硬的物资，也可能蹲着饿红眼的暴徒。',
    choices: [
      {
        label: '开大灯直接冲进货车区搜刮（搜打撤 · 高收益）',
        tag: '高风险高回报',
        combatNeed: 42,
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 42, '服务区暴徒小队');
          if (win.won) {
            const foodGain = helpers.scaleSupply(s, 7);
            const fuelGain = helpers.scaleSupply(s, 24);
            s.food += foodGain;
            s.fuel += fuelGain;
            s.scrap += 18;
            s.goldLoot += 2;
            return `${win.log}\n搬空冷链车厢和副油箱！口粮 +${foodGain}，柴油 +${fuelGain}L，废铁 +18，黄金 +2。`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n对方从屋顶砸下燃烧瓶，被迫倒车突围，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '只抽外围弃车油箱，见好就收',
        tag: '稳妥',
        effect: (s, helpers) => {
          const fuelGain = helpers.scaleSupply(s, 15);
          s.fuel += fuelGain;
          s.scrap += 10;
          return `专挑外圈大货车抽完副油箱就撤。柴油 +${fuelGain}L，废铁 +10。`;
        },
      },
    ],
  },
  {
    id: 'hw_airdrop_crash',
    title: '雪原坠毁的军用运输机空投',
    speaker: '短波警报 · 橙色信标闪烁',
    banner: SCENE_ASSETS.crateMilitary,
    text: '一具挂着降落伞的军绿色空投铁箱砸在路边雪沟里，信标还在滴滴作响。远处已有两台越野车冒着黑烟狂飙而来！',
    choices: [
      {
        label: '踩死油门抢先截胡，硬刚越野抢劫队！',
        tag: '必抢空投',
        combatNeed: 58,
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 58, '荒野越野抢劫队');
          if (win.won) {
            s.supplyKeys += 1;
            s.scrap += 22;
            s.goldLoot += 3;
            return `${win.log}\n把两台越野车逼翻进雪沟，拖上整只军用铁箱！获得【军用空投钥匙 ×1】、废铁 +22、黄金 +3。`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          s.scrap += 10;
          return `${win.log}\n对方火力太猛，只顺走散落零件箱，车甲 -${win.dmg}，废铁 +10。`;
        },
      },
      {
        label: '远程丢烟雾弹顺走伞绳上的急救包和油桶就撤',
        tag: '避战',
        effect: (s) => {
          s.fuel += 14;
          s.med += 2;
          return '趁乱捞走急救包和油桶绝不恋战。柴油 +14L，药品 +2。';
        },
      },
    ],
  },
  {
    id: 'hw_bunker',
    title: '山体深处的旧时代防空洞',
    speaker: '厚重防爆钢门 · 四位密码盘',
    banner: SCENE_ASSETS.crateBlackbox,
    text: '你在隧道岔口发现一扇没被撬开的战备物资库钢门，电子密码锁靠应急电池还亮着微红的灯。门边雪地上冻着半张写了一半的纸条。',
    choices: [
      {
        label: '输入黑匣子密码「0714」（零风险直开！）',
        tag: '情报截胡',
        onlyIfIntel: 'bunker_0714',
        effect: (s) => {
          s.bunkerOpenedWithCode = true;
          s.supplyKeys += 1;
          s.blackboxKeys += 1;
          s.fuel += 28;
          s.food += 7;
          s.goldLoot += 4;
          return '滴滴滴——绿灯亮起！厚重钢门缓缓滑开，里面堆着未开封军粮、柴油、战备黄金与【绝密黑盒】！获得空投钥匙 +1、黑盒 +1、黄金 +4、柴油 +28L、口粮 +7！';
        },
      },
      {
        label: '用切割机强行破门（大概率触发警报引来异变体）',
        tag: '强拆',
        effect: (s, helpers) => {
          s.fuel = Math.max(0, s.fuel - 10);
          s.intel.add('bunker_0714');
          const win = helpers.resolveCombat(s, 56, '警报引来的冻土异变体');
          if (win.won) {
            s.supplyKeys += 1;
            s.food += 5;
            s.goldLoot += 2;
            return `切开钢门同时抄下了维护密码「0714」（已永久写入黑匣子！）。${win.log}\n抢出【军用空投钥匙 +1】、黄金 +2、口粮 +5。`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `刚切开缝就拉响尖啸警报！你死死记住密码「0714」（下一局零伤直开！）后倒车狂逃，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '不冒这个险，绕路赶行程',
        tag: '稳健',
        effect: (s) => {
          s.km += 14;
          return '你踩油门离开阴森岔口，多赶了 14 公里路。';
        },
      },
    ],
  },
  {
    id: 'hw_acid_steelworks',
    minKm: 360,
    title: '酸雨笼罩的废弃重工炼钢厂',
    speaker: '第三战区 · 腐蚀酸雪警告',
    banner: SCENE_ASSETS.zoneAcid,
    text: '黄绿色酸雾在巨大高炉间翻滚，仓库里堆满足以打造军用拖挂车厢的特种合金钢，但每停留一小时都在啃噬车身油漆。',
    choices: [
      {
        label: '顶着酸雨强拆特种合金钢与军用备用油库',
        tag: '高产钢材',
        effect: (s) => {
          const protectedCar = s.installedUpgrades.includes('armor_plate') || s.carId === 'crawler' || (s.fingerId === 'workbench' && s.fingerLevel >= 4);
          s.scrap += 46;
          s.fuel += 24;
          s.goldLoot += 2;
          if (protectedCar) {
            return '你的防爆防腐装甲硬生生扛住了强酸腐蚀，满载高阶合金钢与柴油扬长而去！废铁 +46，柴油 +24L，黄金 +2。';
          }
          s.armor = Math.max(0, s.armor - 24);
          return '车皮被酸雪腐蚀得滋滋作响，好在抢出成吨特种钢！废铁 +46，柴油 +24L，车甲 -24。';
        },
      },
      {
        label: '加速冲过酸雨走廊，减少车体接触',
        tag: '保全护甲',
        effect: (s) => {
          s.km += 24;
          s.fuel = Math.max(0, s.fuel - 8);
          return '你开启全速雨刷一口气冲出重工区，推进 +24km，柴油 -8L。';
        },
      },
    ],
  },
  // === v3.0 新增 14 个高可玩性公路随机奇遇事件 ===
  {
    id: 'hw_ice_lake_shortcut',
    title: '冰封巨湖 · 致命抄近道',
    speaker: '冻裂冰面 · 省路 45km',
    banner: SCENE_ASSETS.zoneBridge,
    text: '导航显示绕山公路已被雪崩彻底埋死，但眼前宽阔的冰湖已冻实近两米。冰层深处隐约传来沉闷的冰裂声与水下黑影游动……',
    choices: [
      {
        label: '挂高速挡贴冰飙车冲过去！（大概率狂赚 +45km！）',
        tag: '高风险高回报',
        effect: (s) => {
          const lightFast = s.carId === 'supercar' || s.carId === 'porsche' || s.carId === 'wuling' || s.installedUpgrades.includes('snow_tires');
          if (lightFast || Math.random() < 0.65) {
            s.km += 45;
            s.morale = Math.min(100, s.morale + 10);
            return '轮胎在蓝冰上划出惊心动魄的漂移弧线，身后冰面轰然裂开半秒后你已冲上南岸！推进 +45km，士气 +10！';
          }
          s.km += 26;
          s.armor = Math.max(0, s.armor - 22);
          s.fuel = Math.max(0, s.fuel - 8);
          return '后轮压塌一块薄冰，你踩死油门硬拖上岸，底盘磕伤但仍省了大段路！推进 +26km，车甲 -22，柴油 -8L。';
        },
      },
      {
        label: '老老实实铲雪绕行山道（耗 12L 柴油，零损伤）',
        tag: '稳健保车',
        effect: (s) => {
          s.fuel = Math.max(0, s.fuel - 12);
          s.scrap += 12;
          return '绕山时顺手拆了辆冻僵的工程车钢梁。柴油 -12L，废铁 +12。';
        },
      },
    ],
  },
  {
    id: 'hw_abandoned_racetrack',
    minKm: 60,
    title: '大雪掩埋的国际赛车场修理库',
    speaker: '废墟车库 · 顶级改装件',
    banner: SCENE_ASSETS.prepGarage,
    text: '你在高速旁发现一座废弃的 GT 赛车维修站，卷帘门里整整齐齐摆着进口碳陶刹车、高标号赛车燃料与一块军工级 ECU 芯片！',
    choices: [
      {
        label: '强拆防盗门搬空核心零件（可能惊动盘踞的霜狼）',
        tag: '爆芯片与燃油',
        combatNeed: 62,
        faction: 'mutant',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 62, '车库霜皮冰狼群', { faction: 'mutant' });
          if (win.won) {
            s.techChips = (s.techChips || 0) + 2;
            s.bioCrystals = (s.bioCrystals || 0) + 1;
            s.fuel += 26;
            s.scrap += 22;
            return `${win.log}\n清空赛车库收获爆棚！获得【军工芯片 +2】、变异晶核 +1、赛车级防冻油 +26L、废铁 +22！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n狼群从车底扑出，你抓起一桶油退回车内，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '只抽走门外储油罐里的 20L 燃料就撤',
        tag: '安全稳赚',
        effect: (s) => {
          s.fuel += 20;
          s.scrap += 10;
          return '静悄悄抽满一桶高标号油就溜！柴油 +20L，废铁 +10。';
        },
      },
    ],
  },
  {
    id: 'hw_satellite_crash',
    minKm: 150,
    title: '天降火球 · 旧世军用卫星坠落雪原',
    speaker: '雷达强电磁脉冲 · 冒烟弹坑',
    banner: SCENE_ASSETS.monMech,
    text: '一颗近地侦察卫星拖着橘红尾焰砸在前方雪坡，滚烫的钛合金外壳正融化积雪，里面闪烁着完好的军工核心芯片与自动防卫机炮！',
    choices: [
      {
        label: '击毁自动防卫机炮，独吞卫星核心芯片！（机甲系战斗）',
        tag: '海量军工芯片',
        combatNeed: 105,
        faction: 'mech',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 105, '卫星自动防卫机炮阵', { faction: 'mech' });
          if (win.won) {
            s.techChips = (s.techChips || 0) + 3;
            s.scrap += 32;
            s.supplyKeys += 1;
            return `${win.log}\n你硬生生撬出卫星黑匣核心！获得【军工芯片 +3】、【空投钥匙 +1】、特种废铁 +32！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n激光防卫网火力惊人，车甲 -${win.dmg}，被迫撤离！`;
        },
      },
      {
        label: '用拖车绳远远勾走散落的外壳钛合金与一枚 EMP 电容',
        tag: '稳拿道具',
        effect: (s) => {
          s.scrap += 22;
          s.items.it_emp = (s.items.it_emp || 0) + 1;
          return '把卫星电容改成了一枚【EMP 电磁脉冲雷 ×1】，外加废铁 +22！';
        },
      },
    ],
  },
  {
    id: 'hw_arms_smuggler',
    title: '暴雪夜敲响车窗的独眼军火贩',
    speaker: '流动黑市单车 · 暗号接头',
    banner: SCENE_ASSETS.shopArms,
    text: '一个披着熊皮大衣的独眼汉子骑着雪地摩托停在车旁，掀开防水布露出成排燃烧弹、穿甲火箭筒与纳米修甲片：“哥们，前面怪多，要不要现场囤点保命货？”',
    choices: [
      {
        label: '花 22 废铁买全套战术大礼包（燃烧弹 + EMP + 纳米贴片）',
        tag: '超值军火包',
        check: (s) => s.scrap >= 22,
        failText: '废铁不足 22',
        effect: (s) => {
          s.scrap -= 22;
          s.items.it_thermite = (s.items.it_thermite || 0) + 1;
          s.items.it_emp = (s.items.it_emp || 0) + 1;
          s.items.it_nanokit = (s.items.it_nanokit || 0) + 1;
          return '一口气抄底三件救命战术消耗品：【铝热燃烧弹 ×1】、【EMP雷 ×1】、【纳米速修贴片 ×1】！';
        },
      },
      {
        label: '用 1 块黄金换 1 枚穿甲火箭弹 + 1 颗军工芯片',
        tag: '以金换芯',
        check: (s) => (s.goldLoot || 0) >= 1,
        failText: '黄金不足 1',
        effect: (s) => {
          s.goldLoot -= 1;
          s.items.it_ap_shell = (s.items.it_ap_shell || 0) + 1;
          s.techChips = (s.techChips || 0) + 1;
          return '交易痛快！获得【高爆穿甲火箭弹 ×1】与【军工芯片 +1】。';
        },
      },
      {
        label: '顺口打听前方怪物情报，各奔前程',
        tag: '免费情报',
        effect: (s) => {
          s.morale = Math.min(100, s.morale + 6);
          s.km += 12;
          return '独眼贩子标出了避开雪坑的路线，顺带提醒你用火克变异兽、用电克机甲！推进 +12km，士气 +6。';
        },
      },
    ],
  },
  {
    id: 'hw_hot_spring',
    minKm: 120,
    title: '极寒地裂 · 冒着白雾的天然温泉山谷',
    speaker: '地热微气候 +14℃ · 罕见绿洲',
    banner: SCENE_ASSETS.zoneBridge,
    text: '零下五十度的雪原裂缝中竟涌出一片热气腾腾的天然硫磺温泉！周围结冰的树枝上还长着耐寒浆果，连冻僵的发动机都发出舒适的轰鸣。',
    choices: [
      {
        label: '停车半日，全员泡热汤、吃热火锅并彻底融冰检修底盘',
        tag: '全员回满状态',
        effect: (s) => {
          s.morale = Math.min(100, s.morale + 28);
          s.armor += 32;
          s.food += 4;
          return '在零下极寒里洗了个热水澡，连底盘冻冰都化干净了！车甲 +32，士气 +28，口粮 +4！';
        },
      },
      {
        label: '沿着温泉地热管道深挖，寻找沉淀的变异晶核与矿脉',
        tag: '采集稀有晶核',
        effect: (s) => {
          s.bioCrystals = (s.bioCrystals || 0) + 3;
          s.goldLoot += 2;
          return '在灼热泉眼边缘撬出三块散发微光的纯净【变异晶核 +3】与砂金【黄金 +2】！';
        },
      },
    ],
  },
  {
    id: 'hw_frozen_clinic',
    title: '冰封的高速服务区方舱实验室',
    speaker: '应急红灯闪烁 · 低温样本库',
    banner: SCENE_ASSETS.shopBio,
    text: '服务区广场停着一辆被遗弃的科研采血车，车载冰箱仍靠太阳能微微运转，里面躺着成排高纯度基因血清与急救抗生素，但车门后传来诡异抓挠声。',
    choices: [
      {
        label: '架起火枪清剿车内变异体，收走全部血清与晶核！',
        tag: '变异怪战斗 · 爆晶核',
        combatNeed: 74,
        faction: 'mutant',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 74, '实验室变异冻骨犬群', { faction: 'mutant' });
          if (win.won) {
            s.bioCrystals = (s.bioCrystals || 0) + 3;
            s.med += 4;
            s.geneBonus = (s.geneBonus || 0) + 10;
            return `${win.log}\n你注射了一支稳定版耐寒强化血清并打包全部样本！永久战力 +10、【变异晶核 +3】、急救药 +4！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n变异体太迅猛，被迫拉上防爆门撤退，车甲 -${win.dmg}。`;
        },
      },
      {
        label: '砸碎侧窗只捞走外排的急救药箱就走',
        tag: '无伤取药',
        effect: (s) => {
          s.med += 3;
          return '拿到三盒满满的抗生素与冻伤膏安全撤离！药品 +3。';
        },
      },
    ],
  },
  {
    id: 'hw_nomad_gamble',
    minKm: 180,
    title: '流浪商队雪原斗车赛',
    speaker: '高架桥下灯火广场 · 欢呼如雷',
    banner: SCENE_ASSETS.shopCaravan,
    text: '几十辆改装废土车围成一圈打开远光灯，正在举行疯狂的冰面直线冲刺与撞击赛！庄家拍着油桶大喊：“敢不敢押 20 废铁上场跑一圈？赢了翻三倍还送黑市芯片！”',
    choices: [
      {
        label: '亲自挂挡下场！用你的座驾教废土飙车党做人',
        tag: '拼车速与战力',
        check: (s) => s.scrap >= 20,
        failText: '废铁不足 20',
        effect: (s) => {
          s.scrap -= 20;
          const isFast = ['supercar', 'porsche', 'cybertruck', 'tank300'].includes(s.carId) || s.evolved || s.installedUpgrades.includes('nitro');
          if (isFast || Math.random() < 0.55) {
            s.scrap += 62;
            s.techChips = (s.techChips || 0) + 2;
            s.goldLoot += 2;
            s.morale = Math.min(100, s.morale + 14);
            return '全场的探照灯全追着你的尾焰！一圈冰面漂移直接甩对手半公里，庄家哭着交出彩头：废铁 +62、【军工芯片 +2】、黄金 +2、士气 +14！';
          }
          s.armor = Math.max(0, s.armor - 14);
          return '冰面暗坑甩偏了车身，险些翻车，虽保住车但输掉了彩头。车甲 -14。';
        },
      },
      {
        label: '不下场，趁人群欢呼去旁边摊位低价淘油粮',
        tag: '趁机捡漏',
        effect: (s) => {
          s.fuel += 18;
          s.food += 5;
          return '商队老头看你沉稳，按老乡价卖了你一桶防冻柴油和肉干！柴油 +18L，口粮 +5。';
        },
      },
    ],
  },
  {
    id: 'hw_ghost_radio',
    minKm: 220,
    title: '午夜 FM44.4 · 来自车队后方的诡异求救',
    speaker: '车载电台滋滋作响 · 温度骤降',
    banner: SCENE_ASSETS.monEldritch,
    text: '午夜零点，车载电台突然自己拧开了开关，里面传出与你一模一样的声音：“快停车……别往南开了……我们在血雾里等你……”后视镜里浮现出一排没有车手的惨白车灯！',
    choices: [
      {
        label: '全灯远光加高频驱雾反击！正面碾碎寒渊幻影！',
        tag: '寒渊怪谈战斗 · 爆黑盒/晶核',
        combatNeed: 118,
        faction: 'eldritch',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 118, 'FM44.4 寒渊幻影车队', { faction: 'eldritch' });
          if (win.won) {
            s.bioCrystals = (s.bioCrystals || 0) + 3;
            s.goldLoot += 3;
            s.supplyKeys += 1;
            s.morale = Math.min(100, s.morale + 14);
            return `${win.log}\n惨白幻影在强光中炸成漫天冰晶！雪地上留下【空投钥匙 +1】、【变异晶核 +3】、黄金 +3！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          s.morale = Math.max(0, s.morale - 14);
          return `${win.log}\n刺骨寒意渗进驾驶室，车甲 -${win.dmg}，士气 -14！`;
        },
      },
      {
        label: '一把扯断电台天线，全油门逃离这片诡异路段',
        tag: '快速脱身',
        effect: (s) => {
          s.fuel = Math.max(0, s.fuel - 10);
          s.morale = Math.max(0, s.morale - 6);
          s.km += 18;
          return '油门踩到底冲出二十公里，后视镜里的白光才彻底消失。柴油 -10L，推进 +18km，士气 -6。';
        },
      },
    ],
  },
  {
    id: 'hw_supply_train_wreck',
    minKm: 260,
    title: '脱轨的跨省军用物资专列',
    speaker: '冰封铁道桥 · 倾覆装甲车厢',
    banner: SCENE_ASSETS.zoneAcid,
    text: '一列印着战备编号的重型货运火车在寒潮来袭那夜脱轨横卧在铁桥上，好几节集装箱车皮还没被彻底撬开！',
    choices: [
      {
        label: '动用拖车绞盘拉开车门，全量搬空军备箱！（耗 10L 油）',
        tag: '大丰收',
        check: (s) => s.fuel >= 10,
        failText: '柴油不足 10L',
        effect: (s) => {
          s.fuel -= 10;
          s.scrap += 38;
          s.food += 8;
          s.techChips = (s.techChips || 0) + 1;
          s.items.it_ap_shell = (s.items.it_ap_shell || 0) + 1;
          return '车门轰然崩开，滚出整箱军用压缩粮、合金钢、军工芯片与穿甲弹！废铁 +38、口粮 +8、【军工芯片 +1】、【穿甲火箭弹 ×1】！';
        },
      },
      {
        label: '只拆走机车头里的柴油和蓄电池',
        tag: '补油求稳',
        effect: (s) => {
          s.fuel += 28;
          s.scrap += 16;
          return '抽光了内燃机车的防冻柴油！柴油 +28L，废铁 +16。';
        },
      },
    ],
  },
  {
    id: 'hw_mech_factory',
    minKm: 340,
    title: '半自动军工装配厂 · 失控流水线',
    speaker: '第三战区 · 机械警报红光',
    banner: SCENE_ASSETS.monMech,
    text: '一座依赖地热供电的无人军工车间竟然还在运转！传送带上每隔十分钟就吐出一枚崭新的军工核心芯片，但两台失控安保机甲守在电闸前。',
    choices: [
      {
        label: '强攻摧毁安保机甲，直接搬空整条芯片传送带！',
        tag: '机械系硬仗 · 巨量芯片',
        combatNeed: 175,
        faction: 'mech',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 175, '军工车间失控安保机甲', { faction: 'mech' });
          if (win.won) {
            s.techChips = (s.techChips || 0) + 4;
            s.scrap += 44;
            s.supplyKeys += 1;
            return `${win.log}\n你一刀切断总闸，把流水线上闪闪发光的核心芯片全扫进背包！【军工芯片 +4】、【空投钥匙 +1】、废铁 +44！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n工业激光焊臂差点切穿车顶，车甲 -${win.dmg}！`;
        },
      },
      {
        label: '用铁钩隔着通风口偷勾两箱零配件就溜',
        tag: '潜行摸金',
        effect: (s) => {
          s.techChips = (s.techChips || 0) + 1;
          s.scrap += 20;
          return '神不知鬼不觉顺走【军工芯片 +1】与废铁 +20！';
        },
      },
    ],
  },
  {
    id: 'hw_mutant_nest',
    minKm: 420,
    title: '隧道深处的变异兽冰晶巢穴',
    speaker: '隧道内壁挂满荧光冰晶 · 兽吼阵阵',
    banner: SCENE_ASSETS.monMutant,
    text: '整条三公里长的穿山隧道被变异兽做成了育巢，隧道深处堆着亮瞎眼的纯净变异晶核，还有几辆倒霉掠夺者遗留的黄金油箱！',
    choices: [
      {
        label: '开火焚毁巢穴！一口气收割所有晶核与黄金！',
        tag: '变异怪大战 · 晶核爆发',
        combatNeed: 205,
        faction: 'mutant',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 205, '隧道霜骨异变兽群', { faction: 'mutant' });
          if (win.won) {
            s.bioCrystals = (s.bioCrystals || 0) + 5;
            s.goldLoot += 4;
            s.food += 10;
            return `${win.log}\n隧道巢穴被彻底清空！满载【变异晶核 +5】、黄金 +4、高能肉粮 +10！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n隧道狭窄难以施展火力，车甲 -${win.dmg}，倒车冲出洞口！`;
        },
      },
      {
        label: '从山脊盘山便道绕过隧道',
        tag: '避战前行',
        effect: (s) => {
          s.fuel = Math.max(0, s.fuel - 8);
          s.km += 16;
          return '安全绕过凶险兽巢，推进 +16km，柴油 -8L。';
        },
      },
    ],
  },
  {
    id: 'hw_fuel_refinery',
    minKm: 280,
    title: '雪原半废炼油厂 · 最后一罐航空煤油',
    speaker: '高耸蒸馏塔 · 仍有余温',
    banner: SCENE_ASSETS.gasStation,
    text: '废弃炼油厂的地下储罐里封存着上百升零下八十度都不结冰的军用航空煤油，但管阀已经冻死，需要废铁和人力拆修阀门。',
    choices: [
      {
        label: '消耗 16 废铁抢修抽油泵，把全车油箱灌到溢出！',
        tag: '海量燃油',
        check: (s) => s.scrap >= 16,
        failText: '废铁不足 16',
        effect: (s) => {
          s.scrap -= 16;
          s.fuel += 68;
          s.morale = Math.min(100, s.morale + 8);
          return '油泵轰隆隆启动，清澈的航空防冻煤油瞬间灌满主副油箱！柴油 +68L，士气 +8！';
        },
      },
      {
        label: '手摇泵简单抽一桶应急油就走',
        tag: '零耗补油',
        effect: (s) => {
          s.fuel += 22;
          return '手摇半小时抽满一桶应急柴油！柴油 +22L。';
        },
      },
    ],
  },
  {
    id: 'hw_blizzard_shelter',
    title: '暴风雪中挥舞信号棒的避难所流民',
    speaker: '路边坍塌收费站 · 十余名冻伤幸存者',
    banner: SCENE_ASSETS.snowStuck,
    text: '一队躲在收费站水泥柱后的幸存者燃起了最后半根求救信号棒，为首的老工程师双手捧着一块军用数据板喊道：“只要给点热饭和药，我们把这片战区的地下商路密码和钢材全给您！”',
    choices: [
      {
        label: '分给他们 4 天口粮和 1 份药，换取珍贵军工芯片与高额好人值',
        tag: '仁义双收',
        check: (s) => s.food >= 4 && s.med >= 1,
        failText: '需口粮 4 且药品 1',
        effect: (s) => {
          s.food -= 4;
          s.med -= 1;
          s.humanity = (s.humanity || 0) + 2;
          s.techChips = (s.techChips || 0) + 2;
          s.morale = Math.min(100, s.morale + 16);
          return '老工程师泪流满面地交出芯片和藏宝图！获得【军工芯片 +2】、士气 +16、仁善值 +2！';
        },
      },
      {
        label: '自身物资也不宽裕，扔下几包压缩饼干加速南行',
        tag: '量力而行',
        effect: (s) => {
          s.food = Math.max(0, s.food - 1);
          s.humanity = (s.humanity || 0) + 1;
          s.km += 15;
          return '你扔下一包热饼干鸣笛致意继续赶路。口粮 -1，推进 +15km。';
        },
      },
    ],
  },
  {
    id: 'hw_bio_vault',
    minKm: 560,
    title: '血雾边缘 · 冰封生物基因保险库',
    speaker: '第四战区 · 绝密冷链舱',
    banner: SCENE_ASSETS.shopBio,
    text: '一扇刻着双螺旋标记的厚重舱门斜插在血雾冻土中，舱内封存着旧时代为应对冰河世纪研制的基因进化液与绝密黑盒！',
    choices: [
      {
        label: '击破门卫寄生体，强夺进化液与绝密黑盒！',
        tag: '寒渊精英战 · 爆黑盒',
        combatNeed: 255,
        faction: 'eldritch',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, 255, '基因库寒渊寄生守卫', { faction: 'eldritch' });
          if (win.won) {
            s.blackboxKeys += 1;
            s.bioCrystals = (s.bioCrystals || 0) + 4;
            s.geneBonus = (s.geneBonus || 0) + 22;
            return `${win.log}\n舱门大开！你吞服顶级极寒进化液并收走黑盒：永久战力 +22、【绝密黑盒 +1】、【变异晶核 +4】！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n寄生体释放极寒冲击波，车甲 -${win.dmg}，被迫撤出！`;
        },
      },
      {
        label: '收集门外散落的冷链晶核碎片后迅速撤离',
        tag: '安全拿晶核',
        effect: (s) => {
          s.bioCrystals = (s.bioCrystals || 0) + 2;
          s.med += 2;
          return '安全回收【变异晶核 +2】与急救药 +2！';
        },
      },
    ],
  },
];

export function buildMirrorEncounterEvent(mirror) {
  return {
    id: `mirror_${mirror.id}`,
    isMirror: true,
    faction: 'human',
    enemyPower: mirror.power,
    title: `【公路镜像】遭遇玩家「${mirror.owner}」`,
    speaker: `异步车队快照 · 掠夺者武装 · 战力 ${mirror.power}`,
    banner: mirror.banner || SCENE_ASSETS.evRaider,
    text: `${mirror.carDesc}\n车载电台滋滋响起对方留下的语音：${mirror.quote}`,
    choices: [
      {
        label: `直接开火强攻！打爆对方缴获物资与黄金（敌方战力 ${mirror.power}）`,
        tag: '异步PVP',
        combatNeed: mirror.power,
        faction: 'human',
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, mirror.power, `玩家镜像「${mirror.owner}」`, { faction: 'human' });
          if (win.won) {
            s.fuel += mirror.lootFuel;
            s.scrap += mirror.lootScrap;
            s.food += mirror.lootFood;
            s.goldLoot += mirror.lootGold || 2;
            s.pvpWins += 1;
            return `${win.log}\n对方镜像防线崩塌，你拖走整车战利品！（离线战报已推送）\n缴获：柴油 +${mirror.lootFuel}L、废铁 +${mirror.lootScrap}、口粮 +${mirror.lootFood}、黄金 +${mirror.lootGold || 2}。`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          return `${win.log}\n对方火力太硬，吃了一记重炮被迫倒车撤退，车甲 -${win.dmg}。`;
        },
      },
      {
        label: mirror.friendly
          ? `友好交易：用 ${mirror.tollFuel}L 柴油换 3 份急救药与 24 废铁`
          : `交 ${mirror.tollFuel}L 过路柴油，平安过关不结仇`,
        tag: mirror.friendly ? '等价交换' : '破财免灾',
        check: (s) => s.fuel >= mirror.tollFuel,
        failText: `柴油不足 ${mirror.tollFuel}L`,
        effect: (s) => {
          s.fuel -= mirror.tollFuel;
          if (mirror.friendly) {
            s.med += 3;
            s.scrap += 24;
            return `双方隔着雪地完成交接，在电台里互祝一路平安。柴油 -${mirror.tollFuel}L，药品 +3，废铁 +24。`;
          }
          s.km += 18;
          return `扔下油桶，对方收起枪口让开半条车道。柴油 -${mirror.tollFuel}L，推进 +18km。`;
        },
      },
      {
        label: '熄灯走冰雪便道绕行（多耗 8L 油，轻微刮伤）',
        tag: '绕行',
        effect: (s) => {
          s.fuel = Math.max(0, s.fuel - 8);
          s.armor = Math.max(0, s.armor - 6);
          return '关灯摸黑从河滩冰面绕了过去，保住全车物资。柴油 -8L，车甲 -6。';
        },
      },
    ],
  };
}

export function buildWreckEvent(wreck) {
  return {
    id: `wreck_${wreck.km}`,
    isWreck: true,
    title: `【荒野路碑】${wreck.owner} 的残骸`,
    speaker: `公路 ${wreck.km}km 处 · 冻僵的金属墓碑`,
    banner: SCENE_ASSETS.highwayBlizzard,
    text: `路边雪堆里斜插着一辆被冻成冰雕的改装车，挡风玻璃上用红漆写着前人临终留下的话：\n${wreck.note}`,
    choices: [
      {
        label: '鸣笛三声祭奠前辈，带走对方留下的补给与情报',
        tag: '继承遗志',
        effect: (s) => {
          s.fuel += wreck.lootFuel;
          s.scrap += Math.round(wreck.lootScrap * 0.7);
          s.goldLoot += wreck.lootGold || 1;
          s.morale = Math.min(100, s.morale + 10);
          s.humanity = (s.humanity || 0) + 1;
          let extra = '';
          if (wreck.grantsIntel) {
            s.intel.add(wreck.grantsIntel);
            extra = ' 并将关键密码永久写入行车黑匣子！';
          }
          return `长鸣三声汽笛在雪原回荡。你带走备油与金条继续向南！柴油 +${wreck.lootFuel}L，黄金 +${wreck.lootGold || 1}，士气 +10。${extra}`;
        },
      },
      {
        label: '把整台车骸拆个底朝天（废铁最大化）',
        tag: '极致拆解',
        effect: (s) => {
          s.fuel += wreck.lootFuel;
          s.scrap += wreck.lootScrap + 14;
          s.goldLoot += wreck.lootGold || 1;
          let extra = '';
          if (wreck.grantsIntel) {
            s.intel.add(wreck.grantsIntel);
            extra = ' 顺便抄下了暗码！';
          }
          return `末日不讲虚礼，钢板和柴油才是活下去的硬道理。柴油 +${wreck.lootFuel}L，废铁 +${wreck.lootScrap + 14}，黄金 +${wreck.lootGold || 1}。${extra}`;
        },
      },
    ],
  };
}

// v3.0 四大谱系怪物遭遇 / 悬赏狩猎事件生成器
export function buildMonsterEncounterEvent(monster, isBounty = false) {
  const fac = MONSTER_FACTIONS[monster.faction] || MONSTER_FACTIONS.human;
  const lootDescParts = [];
  if (monster.loot.bioCrystals) lootDescParts.push(`变异晶核+${monster.loot.bioCrystals}`);
  if (monster.loot.techChips) lootDescParts.push(`军工芯片+${monster.loot.techChips}`);
  if (monster.loot.goldLoot) lootDescParts.push(`黄金+${monster.loot.goldLoot}`);
  if (monster.loot.scrap) lootDescParts.push(`废铁+${monster.loot.scrap}`);
  if (monster.loot.fuel) lootDescParts.push(`柴油+${monster.loot.fuel}L`);
  if (monster.loot.food) lootDescParts.push(`口粮+${monster.loot.food}`);
  if (monster.loot.supplyKeys) lootDescParts.push(`空投钥匙+${monster.loot.supplyKeys}`);
  if (monster.loot.blackboxKeys) lootDescParts.push(`绝密黑盒+${monster.loot.blackboxKeys}`);

  return {
    id: `mon_${monster.id}_${Date.now()}`,
    isMonster: true,
    isBoss: !!monster.elite,
    monsterId: monster.id,
    faction: monster.faction,
    enemyPower: monster.power,
    title: `${isBounty ? '【悬赏围猎】' : '【荒野遇袭】'}${monster.name}${monster.elite ? '（精英）' : ''}`,
    speaker: `${fac.name} · 敌方战力 ${monster.power} ｜ 弱点：${fac.weaknessText}`,
    banner: monster.banner,
    text: `雷达屏幕猛地爆出红框！前方雪雾中冲出【${monster.name}】！\n特性：${monster.trait}\n预计掉落：${lootDescParts.join('、')}。\n提示：下方可直接装配针对【${fac.name}】的战术道具（如燃烧弹/EMP/穿甲弹/驱雾弹）后再开火！`,
    choices: [
      {
        label: `锁定目标全火开战！（敌方战力 ${monster.power}）`,
        tag: `${fac.name} · 丰厚掉落`,
        combatNeed: monster.power,
        faction: monster.faction,
        effect: (s, helpers) => {
          const win = helpers.resolveCombat(s, monster.power, monster.name, { faction: monster.faction, isBoss: monster.elite });
          if (win.won) {
            if (helpers.recordMonsterKill) helpers.recordMonsterKill(monster.id);
            const gains = [];
            const bonusBio = (s.evolvedBranch === 'amb_reaper' && monster.faction === 'mutant') ? 2 : 0;
            if (monster.loot.bioCrystals || bonusBio) {
              const g = (monster.loot.bioCrystals || 0) + bonusBio;
              s.bioCrystals = (s.bioCrystals || 0) + g;
              gains.push(`变异晶核 +${g}`);
            }
            if (monster.loot.techChips) { s.techChips = (s.techChips || 0) + monster.loot.techChips; gains.push(`军工芯片 +${monster.loot.techChips}`); }
            if (monster.loot.goldLoot) { s.goldLoot += monster.loot.goldLoot; gains.push(`黄金 +${monster.loot.goldLoot}`); }
            if (monster.loot.scrap) { s.scrap += monster.loot.scrap; gains.push(`废铁 +${monster.loot.scrap}`); }
            if (monster.loot.fuel) { s.fuel += monster.loot.fuel; gains.push(`柴油 +${monster.loot.fuel}L`); }
            if (monster.loot.food) { s.food += monster.loot.food; gains.push(`口粮 +${monster.loot.food}`); }
            if (monster.loot.supplyKeys) { s.supplyKeys += monster.loot.supplyKeys; gains.push(`空投钥匙 +${monster.loot.supplyKeys}`); }
            if (monster.loot.blackboxKeys) { s.blackboxKeys += monster.loot.blackboxKeys; gains.push(`绝密黑盒 +${monster.loot.blackboxKeys}`); }
            return `${win.log}\n成功猎杀【${monster.name}】！战利品入仓：${gains.join('、')}！`;
          }
          s.armor = Math.max(0, s.armor - win.dmg);
          let extraPen = '';
          if (monster.faction === 'human' && s.fuel > 6) {
            s.fuel = Math.max(0, s.fuel - 6);
            extraPen = '，被顺走 6L 柴油';
          } else if (monster.faction === 'eldritch') {
            s.morale = Math.max(0, s.morale - 10);
            extraPen = '，车厢士气 -10';
          }
          return `${win.log}\n猎杀失利被迫急退，车甲 -${win.dmg}${extraPen}！（建议装上克制武器或投掷战术炸弹再战）`;
        },
      },
      {
        label: '急打方向拉烟脱战（耗 6L 柴油，避免硬拼）',
        tag: '战术脱离',
        effect: (s) => {
          s.fuel = Math.max(0, s.fuel - 6);
          return `你一脚地板油拉出浓烟甩开了【${monster.name}】，保全车身。柴油 -6L。`;
        },
      },
    ],
  };
}
