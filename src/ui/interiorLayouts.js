// 《这车我改定了》车内布局生成：按车型 × 等级（原厂 / 进化 / T3）× 进化路线 × 已装改装件 × 挂车厢，
// 自动算出车厢尺寸、墙地材质、窗、灯和家具摆放。只有纯数据与计算，不依赖 three.js，可在 node 里测试。
//
// 车厢坐标（米）：x 从车尾门（-L/2，镜头所在）指向车头（+L/2），z 从左墙（-W/2）到右墙（+W/2），y 朝上。
// 家具模型约定：正面朝模型 +x，长边沿模型 z（行军床 cot 例外：长边沿 x，见 PROP_INFO.alongX）。

import { VEHICLE_CATALOG, TRAILER_CATALOG } from '../data/catalog.js?v=130';

// ---------- 家具：名称与尺寸（x 进深、y 高、z 长；与 assets/models/props/<编号>/size.json 一致，测试会核对） ----------
export const PROP_INFO = {
  ammo_rack: { name: '弹药架', size: [0.4, 1.2, 0.9] },
  bar_counter: { name: '吧台', size: [0.708, 1.33, 1.66] },
  bar_stool: { name: '吧台高凳', size: [0.4, 0.763, 0.4] },
  battery_bank: { name: '蓄电池组', size: [0.4, 1.25, 0.8] },
  bed: { name: '木床', size: [0.996, 0.96, 2.0], sym: true },
  bed_double: { name: '双人床', size: [1.494, 1.094, 2.0], sym: true },
  bottle_shelf: { name: '酒柜', size: [0.25, 1.2, 1.1] },
  bunk: { name: '上下铺', size: [0.848, 1.62, 1.976] },
  bus_seats: { name: '双人座椅', size: [0.583, 1.216, 0.95] },
  capacitor_bank: { name: '电容组', size: [0.45, 1.3, 1.0] },
  console: { name: '指挥台', size: [0.6, 1.26, 1.3] },
  cot: { name: '折叠行军床', size: [1.85, 0.586, 0.663], alongX: true },
  crates: { name: '弹药与物资箱', size: [0.47, 0.675, 0.95] },
  diesel_heater: { name: '驻车柴暖', size: [0.401, 0.837, 0.71] },
  dining: { name: '餐桌火锅', size: [0.7, 0.96, 1.1] },
  drone_rack: { name: '无人机挂架', size: [0.366, 1.3, 1.1] },
  fold_table: { name: '折叠小桌', size: [0.55, 0.806, 0.8] },
  furnace: { name: '熔炉', size: [0.96, 1.3, 1.0], chimney: true, glow: true },
  gold_vault: { name: '移动金库', size: [0.557, 0.626, 1.325] },
  grow_rack: { name: '水培种植架', size: [0.42, 1.45, 1.0] },
  gunner_seat: { name: '射手座椅', size: [0.586, 1.107, 0.604] },
  kitchen: { name: '灶台', size: [0.602, 1.19, 1.471] },
  locker: { name: '储物柜', size: [0.499, 1.55, 0.62] },
  med_bed: { name: '医疗床', size: [1.171, 1.75, 1.865] },
  med_cabinet: { name: '药品柜', size: [0.499, 1.55, 0.62] },
  reactor_core: { name: '微型核心', size: [0.944, 1.59, 0.9] },
  shelf: { name: '物资货架', size: [0.4, 1.5, 0.9] },
  sofa_bench: { name: '皮沙发', size: [0.636, 0.831, 1.354] },
  sofa_corner: { name: '转角沙发', size: [1.104, 0.861, 1.804] },
  stool: { name: '圆凳', size: [0.351, 0.461, 0.34] },
  stove: { name: '铸铁煤炉', size: [0.56, 1.25, 0.627], chimney: true, fire: true },
  water_tank: { name: '储水桶', size: [0.631, 0.94, 0.6] },
  workbench: { name: '工作台', size: [0.707, 1.13, 1.4] },
};

// ---------- 墙、地材质（文件在 assets/textures/interior/） ----------
export const SURFACES = {
  steel: { tex: 'wall_steel', tile: 1.1, normal: 2.2, rough: 0.62, metal: 0.55, color: '#c9ccd2', name: '铆钉钢板' },
  quilted: { tex: 'wall_quilted', tile: 0.7, normal: 1.6, rough: 0.85, metal: 0.1, color: '#d8d8d8', name: '保温软包' },
  wood: { tex: 'wall_wood', tile: 1.2, normal: 1.4, rough: 0.7, metal: 0.0, color: '#7a746e', name: '松木护墙板' },
  white: { tex: 'wall_white', tile: 1.0, normal: 0.8, rough: 0.45, metal: 0.15, color: '#e6e6e2', name: '白搪瓷钢板' },
  plastic: { tex: 'wall_plastic', tile: 1.0, normal: 1.0, rough: 0.7, metal: 0.05, color: '#9a9a9a', name: '原厂内饰板' },
  canvas: { tex: 'wall_canvas', tile: 0.6, normal: 1.6, rough: 0.95, metal: 0.0, color: '#a8a48e', name: '篷布' },
  floor_plate: { tex: 'floor_plate', tile: 0.7, normal: 3.0, rough: 0.55, metal: 0.65, color: '#b9b4ad' },
  floor_rubber: { tex: 'floor_rubber', tile: 0.8, normal: 2.0, rough: 0.85, metal: 0.0, color: '#9a9a9a' },
  floor_wood: { tex: 'floor_wood', tile: 0.9, normal: 1.6, rough: 0.7, metal: 0.0, color: '#6f5c4f' },
};

// ---------- 每辆车三档车厢尺寸 [原厂, 进化, T3]（L 长、W 宽、H 高，米；随等级变大） ----------
const ROOMS = {
  tricycle:    [[2.0, 1.25, 1.25], [2.6, 1.7, 1.75], [3.2, 1.95, 1.9]],
  wuling:      [[2.0, 1.4, 1.25], [2.8, 1.65, 1.6], [3.4, 1.9, 1.85]],
  tank300:     [[1.9, 1.5, 1.2], [2.8, 1.75, 1.65], [3.5, 2.0, 1.85]],
  porsche:     [[1.7, 1.4, 1.05], [2.4, 1.6, 1.45], [3.0, 1.8, 1.75]],
  supercar:    [[1.6, 1.4, 1.0], [2.3, 1.6, 1.4], [2.9, 1.8, 1.7]],
  rv:          [[3.8, 2.1, 2.0], [4.6, 2.2, 2.05], [5.4, 2.4, 2.1]],
  ambulance:   [[3.2, 2.0, 1.9], [4.0, 2.2, 2.0], [4.8, 2.3, 2.05]],
  truck:       [[2.0, 1.6, 1.3], [3.2, 1.9, 1.8], [4.2, 2.1, 2.0]],
  cybertruck:  [[2.2, 1.7, 1.3], [3.3, 1.95, 1.8], [4.2, 2.1, 2.0]],
  armored_van: [[3.0, 2.0, 1.8], [3.9, 2.2, 1.95], [4.6, 2.3, 2.0]],
  bus:         [[8.0, 2.4, 2.1], [9.0, 2.4, 2.1], [10.0, 2.45, 2.15]],
  crawler:     [[4.0, 2.3, 2.0], [5.0, 2.4, 2.1], [6.0, 2.5, 2.2]],
  mining_rig:  [[6.0, 3.0, 2.4], [7.5, 3.2, 2.5], [9.0, 3.4, 2.6]],
  // 跨次元像素车
  px_neon:     [[1.6, 1.4, 1.0], [2.3, 1.6, 1.4], [2.9, 1.8, 1.7]],
  px_mecha:    [[4.0, 2.3, 2.0], [5.0, 2.4, 2.1], [6.0, 2.5, 2.2]],
  px_bus:      [[7.0, 2.3, 2.05], [8.2, 2.4, 2.1], [9.4, 2.45, 2.15]],
  px_hover:    [[2.2, 1.7, 1.3], [3.2, 1.9, 1.7], [4.0, 2.1, 1.95]],
};
const TRAILER_ROOM = [3.8, 2.2, 2.0];

// ---------- 进化路线 → 车内风格 ----------
const BRANCH_STYLE = {
  trike_gunboat: 'military', trike_haven: 'living',
  wuling_ram: 'military', wuling_cargo: 'cargo',
  tank_assault: 'military', tank_hunter: 'hunter',
  rv_haven: 'living', rv_gunship: 'military',
  amb_hospital: 'medical', amb_reaper: 'lab',
  truck_6x6: 'cargo', truck_artillery: 'military',
  cyber_tesla: 'tech', cyber_carrier: 'carrier',
  bus_citadel: 'military', bus_ark: 'living',
  porsche_rally: 'hunter', porsche_ghost: 'hunter',
  sc_madmax: 'military', sc_phantom: 'tech',
  van_vault: 'vault', van_juggernaut: 'military',
  crawler_titan: 'military', crawler_command: 'command',
  rig_dreadnought: 'military', rig_city: 'living',
  px_neon_overclock: 'tech', px_neon_glitch: 'hunter',
  px_mecha_siege: 'military', px_mecha_bulwark: 'command',
  px_bus_home: 'living', px_bus_checkpoint: 'carrier',
  px_hover_rift: 'tech', px_hover_shell: 'vault',
};

// 风格：墙、地、窗（slit 观察缝 / window 车窗）、[进化套件, T3 套件]
// 套件写法 '家具编号:位置'，位置 side 靠侧墙 / front 靠前墙 / center 过道中间 / table 围着桌子 / fwd 靠侧墙朝车头（座椅）
const STYLES = {
  military: { wall: ['steel', 'steel'], floor: ['floor_plate', 'floor_plate'], window: 'slit', turret: true,
    kits: [['bunk|cot:side', 'stove:front', 'ammo_rack:side', 'crates:side', 'locker:side', 'fold_table:center'],
      ['bunk|cot:side', 'stove:front', 'ammo_rack:side', 'bunk|cot:side', 'locker:side', 'sofa_bench:side', 'dining:center', 'stool:table', 'crates:side', 'kitchen:side', 'locker:side', 'shelf:side', 'water_tank:side']] },
  living: { wall: ['quilted', 'wood'], floor: ['floor_rubber', 'floor_wood'], window: 'window',
    kits: [['bed|bunk|cot:side', 'stove:front', 'grow_rack:side', 'sofa_bench:side', 'water_tank:side', 'fold_table:center', 'stool:table'],
      ['bed_double|bed|bunk:side', 'stove:front', 'grow_rack:side', 'sofa_corner|sofa_bench:side', 'kitchen:side', 'dining:center', 'stool:table', 'shelf:side', 'grow_rack:side', 'water_tank:side', 'bunk|cot:side', 'locker:side']] },
  medical: { wall: ['white', 'white'], floor: ['floor_rubber', 'floor_rubber'], window: 'window',
    kits: [['med_bed|bunk:side', 'med_cabinet:side', 'water_tank:side', 'diesel_heater:front', 'bunk|cot:side', 'stool:side'],
      ['med_bed|bunk:side', 'med_bed|bunk:side', 'med_cabinet:side', 'kitchen:side', 'diesel_heater:front', 'med_cabinet:side', 'bed|bunk|cot:side', 'water_tank:side', 'sofa_bench:side', 'fold_table:center', 'stool:table']] },
  lab: { wall: ['white', 'steel'], floor: ['floor_rubber', 'floor_plate'], window: 'slit',
    kits: [['med_bed|bunk:side', 'med_cabinet:side', 'workbench:side', 'diesel_heater:front', 'bunk|cot:side', 'water_tank:side'],
      ['med_bed|bunk:side', 'workbench:side', 'med_cabinet:side', 'capacitor_bank:side', 'diesel_heater:front', 'bed|bunk|cot:side', 'med_cabinet:side', 'water_tank:side', 'fold_table:center', 'stool:table']] },
  cargo: { wall: ['wood', 'wood'], floor: ['floor_wood', 'floor_wood'], window: 'window',
    kits: [['cot:side', 'shelf:side', 'shelf:side', 'crates:side', 'stove:front', 'water_tank:side'],
      ['bed|bunk|cot:side', 'shelf:side', 'shelf:side', 'kitchen:side', 'stove:front', 'sofa_bench:side', 'shelf:side', 'crates:side', 'dining:center', 'stool:table', 'water_tank:side', 'shelf:side']] },
  vault: { wall: ['steel', 'steel'], floor: ['floor_plate', 'floor_plate'], window: 'slit', turret: false,
    kits: [['gold_vault:side', 'cot:side', 'locker:side', 'diesel_heater:front', 'crates:side', 'ammo_rack:side'],
      ['gold_vault:side', 'bed|bunk|cot:side', 'gold_vault:side', 'locker:side', 'diesel_heater:front', 'sofa_bench:side', 'ammo_rack:side', 'kitchen:side', 'locker:side', 'fold_table:center', 'stool:table']] },
  hunter: { wall: ['quilted', 'steel'], floor: ['floor_rubber', 'floor_plate'], window: 'slit',
    kits: [['bunk|cot:side', 'workbench:side', 'ammo_rack:side', 'stove:front', 'locker:side', 'fold_table:center'],
      ['bed|bunk|cot:side', 'workbench:side', 'ammo_rack:side', 'stove:front', 'sofa_bench:side', 'kitchen:side', 'locker:side', 'dining:center', 'stool:table', 'shelf:side', 'water_tank:side']] },
  tech: { wall: ['plastic', 'plastic'], floor: ['floor_rubber', 'floor_rubber'], window: 'slit',
    kits: [['bunk|cot:side', 'console:front', 'battery_bank:side', 'capacitor_bank:side', 'locker:side', 'fold_table:center'],
      ['bed|bunk|cot:side', 'console:front', 'battery_bank:side', 'capacitor_bank:side', 'sofa_bench:side', 'kitchen:side', 'battery_bank:side', 'locker:side', 'dining:center', 'stool:table', 'water_tank:side']] },
  carrier: { wall: ['plastic', 'plastic'], floor: ['floor_rubber', 'floor_rubber'], window: 'slit',
    kits: [['bunk|cot:side', 'console:front', 'drone_rack:side', 'battery_bank:side', 'drone_rack:side', 'locker:side'],
      ['bed|bunk|cot:side', 'console:front', 'drone_rack:side', 'drone_rack:side', 'battery_bank:side', 'sofa_bench:side', 'kitchen:side', 'drone_rack:side', 'locker:side', 'dining:center', 'stool:table']] },
  command: { wall: ['steel', 'plastic'], floor: ['floor_plate', 'floor_rubber'], window: 'slit',
    kits: [['console:front', 'bunk|cot:side', 'battery_bank:side', 'locker:side', 'diesel_heater:side', 'fold_table:center'],
      ['console:front', 'console:side', 'bed|bunk|cot:side', 'sofa_corner|sofa_bench:side', 'kitchen:side', 'battery_bank:side', 'locker:side', 'dining:center', 'stool:table', 'shelf:side', 'water_tank:side']] },
};
// 原厂：简陋，睡行军床，篷布或原厂内饰板
const STOCK_KIT = ['cot:side', 'crates:side', 'water_tank:side', 'fold_table:center'];
// 大巴：车头一段是成排座椅
const BUS_SEATS = ['bus_seats:fwd', 'bus_seats:fwd', 'bus_seats:fwd', 'bus_seats:fwd', 'bus_seats:fwd', 'bus_seats:fwd'];

// ---------- 挂车厢：每节一间独立的屋 ----------
const TRAILER_ROOMS = {
  tr_greenhouse: { wall: 'quilted', floor: 'floor_rubber', window: 'window',
    kit: ['grow_rack:side', 'grow_rack:side', 'grow_rack:side', 'grow_rack:side', 'water_tank:front', 'grow_rack:side', 'grow_rack:side', 'shelf:side', 'stool:side'] },
  tr_medical: { wall: 'white', floor: 'floor_rubber', window: 'window',
    kit: ['med_bed|bunk:side', 'med_bed|bunk:side', 'med_cabinet:front', 'med_cabinet:side', 'water_tank:side', 'stool:side'] },
  tr_foundry: { wall: 'steel', floor: 'floor_plate', window: 'slit',
    kit: ['furnace:front', 'workbench:side', 'shelf:side', 'crates:side', 'water_tank:side', 'crates:side'] },
  tr_mg_car: { wall: 'steel', floor: 'floor_plate', window: 'slit', turret: true,
    kit: ['gunner_seat:turret', 'ammo_rack:side', 'ammo_rack:side', 'crates:side', 'locker:side', 'ammo_rack:side'] },
  tr_reactor: { wall: 'plastic', floor: 'floor_rubber', window: 'slit',
    kit: ['reactor_core:front', 'battery_bank:side', 'battery_bank:side', 'console:side', 'locker:side', 'battery_bank:side'] },
  tr_railgun: { wall: 'plastic', floor: 'floor_rubber', window: 'slit', turret: true,
    kit: ['capacitor_bank:front', 'capacitor_bank:side', 'capacitor_bank:side', 'gunner_seat:turret', 'console:side', 'battery_bank:side'] },
  tr_tavern: { wall: 'wood', floor: 'floor_wood', window: 'window',
    kit: ['bottle_shelf:front', 'bar_counter:side', 'sofa_bench:side', 'bar_stool:bar', 'bar_stool:bar', 'bar_stool:bar', 'dining:center', 'stool:table', 'stove:side'] },
  tr_barracks: { wall: 'steel', floor: 'floor_plate', window: 'slit',
    kit: ['bunk|cot:side', 'bunk|cot:side', 'bunk|cot:side', 'locker:front', 'locker:side', 'ammo_rack:side', 'fold_table:center', 'stool:table'] },
};

// ---------- 手调布局（自动生成之外，单独调过的形态） ----------
const HAND = {
  'tricycle:trike_gunboat': {
    room: { L: 2.6, W: 1.7, H: 1.75 }, wall: 'steel', floor: 'floor_plate', window: 'slit',
    props: [
      { id: 'cot', x: 0.08, z: -0.5, rot: 0 },
      { id: 'stove', x: 0.98, z: 0.5, rot: Math.PI },
      { id: 'crates', x: -0.42, z: 0.56, rot: Math.PI / 2, filler: true },
    ],
    rug: { x: 0.15, z: 0.1, w: 1.3, d: 0.8 },
    lamps: [{ x: 0.05, z: -0.2, drop: 0.38, power: 2.6 }],
    turret: { x: 0.35, z: 0.15, r: 0.3 },
    windows: [{ x: -0.2, y: 1.2 }, { x: 0.55, y: 1.2 }],
    moon: { x: 0.75, y: 2.55, z: 0.85 + 2.5, tx: 0.0, ty: 0.55, tz: -0.45 },
    camera: { x: -1.15, y: 1.15, z: 0.1, lookX: 1.3, lookY: 0.62, lookZ: -0.1 },
  },
};

export const TWO_WHEELERS = ['bicycle', 'ebike'];

/** 这辆车有没有车厢可看（两轮车没有）。 */
export function hasInteriorFor(run) {
  return !!(run && run.carId && ROOMS[run.carId]);
}

/** 当前形态：0 原厂 / 1 进化 / 2 T3 */
export function formTier(run) {
  if (run.t3Unlocked && run.evolved) return 2;
  return run.evolved ? 1 : 0;
}

/** 车内可切换的房间列表：主车厢 + 每节挂车厢 */
export function interiorRooms(run) {
  const list = [{ key: 'main', label: '主车厢' }];
  (run.trailers || []).forEach((tid, i) => {
    const t = TRAILER_CATALOG.find((x) => x.id === tid);
    if (t && TRAILER_ROOMS[tid]) list.push({ key: `t${i}`, label: t.short || t.name });
  });
  return list;
}

function parseKit(list) {
  // '甲|乙:side'：先试甲，放不下再试乙
  return list.map((s) => { const [ids, at] = s.split(':'); const alts = ids.split('|'); return { id: alts[0], alts, at: at || 'side' }; });
}

// 每种风格放完套件后，用来填空位的小件（数量有上限，按车厢面积算）
const FILLERS = {
  military: ['crates', 'ammo_rack', 'locker', 'water_tank'], living: ['shelf', 'water_tank', 'grow_rack', 'stool'],
  medical: ['med_cabinet', 'water_tank', 'stool'], lab: ['med_cabinet', 'workbench', 'water_tank'],
  cargo: ['crates', 'shelf', 'water_tank'], vault: ['gold_vault', 'locker', 'crates'], hunter: ['crates', 'locker', 'water_tank'],
  tech: ['battery_bank', 'locker', 'water_tank'], carrier: ['drone_rack', 'battery_bank', 'locker'], command: ['locker', 'shelf', 'water_tank'],
  stock: ['crates', 'water_tank'], trailer: ['crates', 'water_tank', 'stool'],
};

// ---------- 摆放 ----------
const GAP = 0.03;      // 家具离墙
const MARGIN = 0.05;   // 家具之间至少留的缝

function footprint(info, rot) {
  // 返回转过 rot 后沿车厢 x、z 的占地
  const [sx, , sz] = info.size;
  const q = Math.round(rot / (Math.PI / 2)) % 2 !== 0;
  return q ? [sz, sx] : [sx, sz];
}

function overlaps(a, b, m = MARGIN) {
  return a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;
}

/**
 * 生成布局。
 * @param run 整局状态（carId、evolved、evolvedBranch、t3Unlocked、installedUpgrades、trailers）
 * @param roomKey 'main' 或 't0'、't1'…（第几节挂车厢）
 */
export function buildLayout(run, roomKey = 'main') {
  const car = VEHICLE_CATALOG.find((c) => c.id === run.carId);
  if (!car || !ROOMS[run.carId]) return null;
  const tier = formTier(run);
  const installed = new Set(run.installedUpgrades || []);
  let L, W, H, wall, floor, windowType, kit, turret = false, title, tierLabel, fillKey = 'trailer', hand = null;

  if (roomKey !== 'main') {
    const idx = Number(roomKey.slice(1));
    const tid = (run.trailers || [])[idx];
    const tr = TRAILER_ROOMS[tid];
    const t = TRAILER_CATALOG.find((x) => x.id === tid);
    if (!tr || !t) return null;
    [L, W, H] = TRAILER_ROOM;
    ({ wall, floor } = tr);
    windowType = tr.window;
    kit = parseKit(tr.kit);
    turret = !!tr.turret;
    title = t.name;
    tierLabel = `第 ${idx + 1} 节挂车厢`;
  } else {
    const branch = (car.branches || []).find((b) => b.id === run.evolvedBranch);
    const handKey = `${run.carId}:${run.evolvedBranch}`;
    // 手调过的形态：家具位置照手调的放，改装件再往空位里加
    if (tier === 1 && HAND[handKey]) hand = HAND[handKey];
    [L, W, H] = hand ? [hand.room.L, hand.room.W, hand.room.H] : ROOMS[run.carId][tier];
    if (hand) {
      ({ wall, floor } = hand);
      windowType = hand.window;
      kit = [];
      turret = !!hand.turret;
      title = branch.name;
      tierLabel = '进化形态';
      fillKey = null;
    } else if (tier === 0 || !branch) {
      const styleWall = run.carId === 'tricycle' ? 'canvas' : 'plastic';
      wall = styleWall; floor = run.carId === 'tricycle' ? 'floor_plate' : 'floor_rubber';
      windowType = 'window';
      kit = parseKit(run.carId === 'bus' ? [...BUS_SEATS, ...BUS_SEATS, ...STOCK_KIT] : STOCK_KIT);
      title = `${car.shortName} · 原厂车厢`;
      fillKey = 'stock';
      tierLabel = '原厂';
    } else {
      fillKey = BRANCH_STYLE[branch.id] || 'military';
      const st = STYLES[fillKey] || STYLES.military;
      const ti = tier === 2 ? 1 : 0;
      wall = st.wall[ti]; floor = st.floor[ti]; windowType = st.window;
      kit = parseKit([...(run.carId === 'bus' ? BUS_SEATS.slice(0, tier === 2 ? 2 : 4) : []), ...st.kits[ti]]);
      turret = !!st.turret;
      title = tier === 2 ? (car.t3Upgrade?.t3Title || branch.name) : branch.name;
      tierLabel = tier === 2 ? 'T3 终极形态' : '进化形态';
    }
    // 改装件进车内
    // 改装件排在本路线核心家具之后：小车厢先保住床、炉子、种植架这些标志性的东西
    const core = Math.min(kit.length, tier === 0 ? 2 : 4);
    if (installed.has('heater') && !kit.some((k) => k.id === 'diesel_heater')) kit.splice(core, 0, { id: 'diesel_heater', at: 'side' });
    if (installed.has('solar')) kit.splice(core + 1, 0, { id: 'battery_bank', at: 'side' });
    if (installed.has('turret')) { turret = true; kit.splice(1, 0, { id: 'gunner_seat', at: 'turret' }); }
    if (installed.has('armor_plate') && windowType === 'window') windowType = 'slit';
    // 「人物背包」里铺进车的床被也摆进车厢（摆不下的跳过）
    const BED_PROP = { b_cot: 'cot', b_stove: 'stove', b_mattress: 'bed_double', b_quilt: 'bed', b_wool: 'bed', b_sleepbag: 'cot', b_elecmat: 'bed', b_blanket: 'sofa_bench' };
    for (const bid of run.beddingView || []) {
      const pid = BED_PROP[bid];
      if (pid && !kit.some((k) => k.id === pid)) kit.splice(Math.min(kit.length, core + 2), 0, { id: pid, at: 'side' });
    }
  }

  const placed = [];
  const boxes = [];
  // 镜头前留一段空地，免得水桶、柜子贴着镜头挡满画面；车厢越长留得越多
  const rearLimit = -L / 2 + Math.max(0.55, Math.min(0.9, L * 0.22));
  // 高过膝盖的家具（水桶、沙发、柜子）再往前让一段，镜头前只留矮凳、箱子这类
  const rearLimitTall = -L / 2 + Math.max(0.55, Math.min(1.25, L * 0.27));
  const sideUsed = { left: 0, right: 0 };
  const onWall = new Set(); // 靠侧墙摆的家具，摆完后才允许挪位置
  if (hand) {
    for (const p of hand.props) {
      const [fx, fz] = footprint(PROP_INFO[p.id], p.rot || 0);
      boxes.push({ x0: p.x - fx / 2, x1: p.x + fx / 2, z0: p.z - fz / 2, z1: p.z + fz / 2 });
      placed.push({ ...p });
    }
  }

  function tryPut(id, rot, x, z, extra = {}) {
    const info = PROP_INFO[id];
    const [fx, fz] = footprint(info, rot);
    const b = { x0: x - fx / 2, x1: x + fx / 2, z0: z - fz / 2, z1: z + fz / 2 };
    if (b.x0 < -L / 2 + 0.01 || b.x1 > L / 2 - 0.01 || b.z0 < -W / 2 + 0.01 || b.z1 > W / 2 - 0.01) return null;
    if (info.size[1] > H - 0.06) return null;
    if (boxes.some((o) => overlaps(o, b, extra.margin ?? MARGIN))) return null;
    boxes.push(b);
    const p = { id, x, z, rot, ...extra };
    placed.push(p);
    return p;
  }

  function slideAlong(id, side) {
    const info = PROP_INFO[id];
    let rot, z;
    const [sx, , sz] = info.size;
    if (side === 'left' || side === 'right') {
      const s = side === 'left' ? -1 : 1;
      // 左墙朝 +z（-90°），右墙朝 -z（+90°）；左右对称的床转成床头朝车头，镜头看到的是床尾和被子
      rot = info.alongX ? 0 : (info.sym ? Math.PI / 2 : s * Math.PI / 2);
      const [, fz] = footprint(info, rot);
      z = s * (W / 2 - GAP - fz / 2);
      const [fx] = footprint(info, rot);
      // 矮的小件（箱子、水桶）可以一直放到车尾门边，当前景
      // 小车厢里行军床可以一直放到尾门边，其余家具都不进镜头身后那一段
      const limit = info.alongX && L < 2.8 ? -L / 2 + 0.1 : rearLimit;
      for (let x = L / 2 - GAP - fx / 2; x - fx / 2 >= limit; x -= 0.05) {
        const p = tryPut(id, rot, x, z);
        if (p) { sideUsed[side] += fx; onWall.add(p); return p; }
      }
      return null;
    }
    if (side === 'front') {
      rot = info.alongX ? Math.PI / 2 : Math.PI;
      const [fx] = footprint(info, rot);
      const x = L / 2 - GAP - fx / 2;
      for (const zz of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) {
        const p = tryPut(id, rot, x, zz);
        if (p) return p;
      }
      return null;
    }
    return null;
  }

  function fwdSeat(id) {
    // 大巴座椅：靠侧墙，正面朝车头，两侧轮流
    const info = PROP_INFO[id];
    for (const side of sideUsed.left <= sideUsed.right ? ['left', 'right'] : ['right', 'left']) {
      const s = side === 'left' ? -1 : 1;
      const z = s * (W / 2 - GAP - info.size[2] / 2);
      for (let x = L / 2 - 0.9 - info.size[0] / 2; x - info.size[0] / 2 >= rearLimit; x -= 0.05) {
        const p = tryPut(id, 0, x, z, { margin: 0.25 });
        if (p) { sideUsed[side] += info.size[0] + 0.25; return p; }
      }
    }
    return null;
  }

  let table = null;
  let bar = null;
  const turretPos = hand?.turret || (turret ? { x: Math.max(rearLimit + 0.5, Math.min(L / 2 - 0.6, L * 0.08)), z: 0, r: 0.3 } : null);

  function placeItem(item) {
    if (!PROP_INFO[item.id]) return null;
    let p = null;
    if (item.at === 'front') p = slideAlong(item.id, 'front') || slideAlong(item.id, sideUsed.left <= sideUsed.right ? 'left' : 'right');
    else if (item.at === 'side') {
      const order = sideUsed.left <= sideUsed.right ? ['left', 'right'] : ['right', 'left'];
      p = slideAlong(item.id, order[0]) || slideAlong(item.id, order[1]);
    } else if (item.at === 'fwd') p = fwdSeat(item.id);
    else if (item.at === 'center') {
      const info = PROP_INFO[item.id];
      for (const x of [0, 0.25, -0.25, 0.5, -0.5, 0.8, 1.1, 1.4].map((d) => d + (L > 4 ? L * 0.12 : 0))) {
        for (const z of [0, 0.08, -0.08]) {
          p = tryPut(item.id, Math.PI / 2, x, z, { margin: 0.18 });
          if (p) break;
        }
        if (p) break;
      }
      if (p) table = p;
    } else if (item.at === 'table' && table) {
      const tinfo = PROP_INFO[table.id];
      const [, tfz] = footprint(tinfo, table.rot);
      for (const s of [1, -1]) {
        p = tryPut(item.id, 0, table.x, table.z + s * (tfz / 2 + 0.22), { margin: 0.02 });
        if (p) break;
      }
    } else if (item.at === 'bar') {
      bar = bar || placed.find((q) => q.id === 'bar_counter');
      if (bar) {
        const n = placed.filter((q) => q.id === 'bar_stool').length;
        const s = bar.z > 0 ? -1 : 1;
        const [bfx] = footprint(PROP_INFO.bar_counter, bar.rot);
        p = tryPut(item.id, 0, bar.x - bfx / 2 + 0.3 + n * 0.5, bar.z + s * (PROP_INFO.bar_counter.size[0] / 2 + 0.28), { margin: 0.02 });
      }
    } else if (item.at === 'turret' && turretPos) {
      p = tryPut(item.id, 0, turretPos.x, turretPos.z, { margin: 0.1 });
    }
    return p;
  }
  for (const item of kit) {
    // 手调的小车厢放不下改装件时，让出“物资箱”这类可有可无的东西
    if (hand && !placeItem({ ...item })) {
      const fi = placed.findIndex((q) => q.filler);
      if (fi >= 0) {
        const [fp] = placed.splice(fi, 1); const [fb] = boxes.splice(fi, 1);
        if (!placeItem({ ...item })) { placed.splice(fi, 0, fp); boxes.splice(fi, 0, fb); }
      }
      continue;
    }
    if (hand) continue;
    for (const id of item.alts || [item.id]) {
      // 侧墙大件进深超过车宽一半就换下一个候选，免得一张床把过道堵死
      if (item.at === 'side' && (item.alts || []).length > 1 && id !== item.alts[item.alts.length - 1]) {
        const info = PROP_INFO[id];
        const depth = info.alongX ? info.size[2] : info.size[0];
        if (depth > W * 0.65) continue;
      }
      if (placeItem({ ...item, id })) break;
    }
  }
  // 填空位：按面积估计这间屋该有多少件
  const want = Math.floor((L * W) / 1.35);
  const fillers = FILLERS[fillKey] || FILLERS.trailer;
  let guard = 0;
  while (fillKey !== null && placed.length < want && guard++ < 24) {
    const id = fillers[guard % fillers.length];
    if (placed.filter((q) => q.id === id).length >= 3) continue;
    placeItem({ id, at: 'side' });
  }
  // 摆完后：镜头旁边的高家具（水桶、柜子、沙发）若前面还有空位，就挪过去，免得贴着镜头挡画面
  if (!hand) {
    for (let i = 0; i < placed.length; i++) {
      const p = placed[i];
      const info = PROP_INFO[p.id];
      if (!onWall.has(p) || info.size[1] <= 0.7 || boxes[i].x0 >= rearLimitTall) continue;
      const [fx] = footprint(info, p.rot || 0);
      const [old] = boxes.splice(i, 1);
      const [op] = placed.splice(i, 1);
      let moved = null;
      for (let x = L / 2 - GAP - fx / 2; x - fx / 2 >= rearLimitTall && !moved; x -= 0.05) {
        for (const zz of [p.z, -p.z]) {
          moved = tryPut(p.id, zz === p.z ? p.rot : -(p.rot || 0) + (info.sym || info.alongX ? 2 * (p.rot || 0) : 0), x, zz, Object.fromEntries(Object.entries(op).filter(([k]) => !['id', 'x', 'z', 'rot'].includes(k))));
          if (moved) break;
        }
      }
      if (moved) {
        // tryPut 放到了末尾，挪回原位次，保持顺序
        placed.splice(i, 0, placed.pop());
        boxes.splice(i, 0, boxes.pop());
      } else if (['water_tank', 'shelf'].includes(p.id) && placed.some((q) => q.id === 'diesel_heater' || q.id === 'battery_bank')) {
        // 装了柴暖、蓄电池把屋子挤满时，挪不动的水桶、货架让位，不然正好堵在镜头跟前
        i--;
      } else {
        placed.splice(i, 0, op);
        boxes.splice(i, 0, old);
      }
    }
  }
  for (const p of placed) {
    const info = PROP_INFO[p.id];
    if (info.chimney) p.chimney = true;
    if (info.fire) p.fire = true;
    if (info.glow) p.glow = true;
  }

  // 地毯：桌子底下，没桌子就铺在过道
  let rug = null;
  if (!['steel', 'white', 'plastic'].includes(wall) || table) {
    const cx = table ? table.x : 0;
    rug = { x: cx, z: 0, w: Math.min(1.6, L * 0.45), d: Math.min(1.0, W * 0.42) };
  }

  // 灯：沿过道每隔 2.2 米一盏，第一盏投影
  const nLamps = Math.max(1, Math.round(L / 2.4));
  const lamps = [];
  for (let i = 0; i < nLamps; i++) {
    const x = -L / 2 + L * (i + 1) / (nLamps + 1); // 均匀分布，第一盏离镜头有一段距离
    lamps.push({ x, z: -0.12, drop: Math.min(0.42, H * 0.22), power: 2.2 + W * 0.5 });
  }

  // 窗：右墙一排；观察缝或车窗
  const nWin = Math.max(1, Math.floor(L / 1.3));
  const windows = [];
  const wy = windowType === 'slit' ? Math.min(H - 0.4, 1.3) : Math.min(H - 0.45, H * 0.62);
  for (let i = 0; i < nWin; i++) windows.push({ x: -L / 2 + L * (i + 0.5) / nWin, y: wy });
  // 冷月光：从靠中间的那扇窗打向对面地面
  const mw = windows[Math.floor((nWin - 1) / 2)];
  const target = { x: mw.x - 0.2, y: 0.35, z: -W / 4 };
  const dir = { x: mw.x - target.x, y: mw.y - target.y, z: W / 2 - target.z };
  const k = 2.6 / Math.hypot(dir.x, dir.y, dir.z);
  const moon = { x: mw.x + dir.x * k, y: mw.y + dir.y * k, z: W / 2 + dir.z * k, tx: target.x, ty: target.y, tz: target.z };

  // 镜头站在车尾过道正中：看镜头前方 1.6 米内两侧家具的边，取中间
  const camX = -L / 2 + 0.22;
  let leftEdge = -W / 2, rightEdge = W / 2;
  for (const b of boxes) {
    if (b.x0 > camX + 1.6) continue;
    if (b.z1 < 0.05) leftEdge = Math.max(leftEdge, b.z1);
    else if (b.z0 > -0.05) rightEdge = Math.min(rightEdge, b.z0);
  }
  const camZ = Math.max(-W / 2 + 0.25, Math.min(W / 2 - 0.25, (leftEdge + rightEdge) / 2));
  const camY = Math.min(1.28, H - 0.38);
  const camera = { x: camX, y: camY, z: camZ, lookX: L / 2, lookY: Math.min(0.62, H * 0.42), lookZ: camZ * 0.4 };

  const names = [];
  for (const p of placed) { const n = PROP_INFO[p.id].name; if (!names.includes(n)) names.push(n); }
  if (turret) names.push('炮塔座圈');

  const out = {
    title, tierLabel, room: { L, W, H }, wall, floor, window: windowType,
    props: placed, rug, lamps, turret: turretPos, windows, moon, camera,
    facilities: names, rooms: interiorRooms(run),
  };
  // 手调形态：灯、窗、月光、镜头、地毯都用手调的
  if (hand) Object.assign(out, { rug: hand.rug, lamps: hand.lamps, windows: hand.windows, moon: hand.moon, camera: hand.camera, turret: hand.turret });
  return out;
}
