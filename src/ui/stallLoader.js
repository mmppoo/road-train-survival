// 玄门路边摊（代码建模）：每家摊子一个模块 src/ui/stalls/<摊位>.js，导出 build(THREE, kit)。
// 模块还没写好或者出错时，调用方退回 roadsideProps 里原来那套简单摊子。
// 对外接口和 roadsideProps.buildRoadsideProp 一致：{ group, update, dispose, width, depth, height, hd }

const KINDS = ['shop_yeti', 'shop_rat', 'shop_scrap', 'shop_fog', 'shop_cook', 'shop_army'];
const mods = {};
const loads = {};

export function preloadStalls(kinds = KINDS) {
  return Promise.all(kinds.filter((k) => KINDS.includes(k)).map((kind) => {
    if (!loads[kind]) {
      loads[kind] = import(`./stalls/${kind}.js?v=132`)
        .then((m) => { if (typeof m.build === 'function') mods[kind] = m; return !!mods[kind]; })
        .catch((e) => { console.warn('摊位模块加载失败：', kind, e); return false; });
    }
    return loads[kind];
  }));
}
export const hasStall = (kind) => !!mods[kind];

export async function weatherKit() {
  const w = await import('./weathering.js?v=132');
  return { weatherMaterial: w.weatherMaterial };
}

let kitCache = null;
export function buildStall(THREE, kind) {
  const m = mods[kind];
  if (!m) return null;
  let r;
  try { r = m.build(THREE, kitCache || {}); } catch (e) { console.warn('摊位建模出错：', kind, e); return null; }
  if (!r || !r.group) return null;
  const group = r.group;
  group.name = group.name || 'stall_' + kind;
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3(); box.getSize(size);
  return {
    group, hd: true,
    width: +size.z.toFixed(3), depth: +size.x.toFixed(3), height: +size.y.toFixed(3),
    update(dt = 0, t = 0) { r.tick?.(t, dt); },
    setSeason(id) { const s = group.getObjectByName('seasonSnow'); if (s) s.visible = id !== 'summer' && id !== 'autumn'; },
    dispose() {
      r.dispose?.();
      group.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite) { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const mm of ms) mm?.dispose?.(); } });
    },
  };
}
// 做旧工具先加载好，供各摊位模块用（kit.weatherMaterial）
weatherKit().then((k) => { kitCache = k; }).catch(() => {});
