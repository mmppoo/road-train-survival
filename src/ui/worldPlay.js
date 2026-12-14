// 以 3D 世界为主界面时，停车和车战里「直接点画面」的玩法（只在远途画面开着时生效）：
// · 停车时：点自己的车（或车上的「下车」）人就下车；点路面走过去，点路边的箱子去搜，点附近游荡的怪开打，点车上车。
//   每个停车点刷什么由引擎 rollStopRoam 定（同一处只刷一次、记进存档），开箱、打怪的结算和路上碰到的完全一样。
// · 车战时：点敌车开火（车上装了机枪塔 / 喷火阵列 / 电磁炮才有）；没装武器时点敌车是打方向用车身侧撞。
// 画面上的点按都从这里分发一次：先看点没点到标签，再看点没点到车、箱子、怪、敌车，最后才算点路面。
import { rollStopRoam, openRoadChest, scaledMonster, heroStats } from '../engine/heroEngine.js?v=136';

const WALK = 3.4;            // 走路速度（米/秒）
const REACH = 1.25;          // 走到箱子跟前多近开始搜
const FIGHT_RANGE = 4.2;     // 走到怪物跟前多近开打
const AMBUSH = 6.0;          // 怪物发现人以后，离多近会自己扑上来

export function createWorldPlay(ctx) {
  const { renderer, SFX, haptic } = ctx;
  const run = () => ctx.getRun();
  const meta = () => ctx.getMeta();
  const journey = { roam: true, encounter: null };   // 下车走动时打怪借用遭遇界面：它把这当成一段「路」
  let onFoot = false;
  let raf = 0, last = 0;
  const H = { x: 0, z: 0, face: 0, state: 'idle', t: 0, tx: null, tz: null, act: null };
  let spot = null, prow = null, opening = null, boardAfter = false, fightOrigin = null;
  let layer = null, hint = null, tagKey = '';
  let lastTagTap = 0;

  // ---------------------------------------------------------------- 画面上的标签层
  function ensureLayer() {
    if (layer) return layer;
    const wrap = document.querySelector('.viewport-wrap');
    if (!wrap) return null;
    layer = document.createElement('div');
    layer.className = 'wm-roam';
    wrap.appendChild(layer);
    hint = document.createElement('div');
    hint.className = 'wm-roam-hint';
    wrap.appendChild(hint);
    layer.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest('[data-rt]');
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      lastTagTap = performance.now();
      tapTarget(b.dataset.rt);
    });
    // 点画面：只认点在 3D 画面本身上的轻点（不是拖动，不是点在按钮上）
    let down = null;
    wrap.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY }; });
    wrap.addEventListener('pointerup', (ev) => {
      if (!down) return;
      const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
      down = null;
      if (moved > 18 || performance.now() - lastTagTap < 300) return;
      if (ev.target.closest('button, a, input, .wm-roam [data-rt], .wm-world [data-wt]')) return;
      if (!ev.target.closest('.longhaul-host') && ev.target.id !== 'vehicleCanvas' && ev.target !== wrap && ev.target !== layer) return;   // 2D 飘字画布盖在 3D 画面上，点它也算点画面
      const r = wrap.getBoundingClientRect();
      tapScreen(ev.clientX - r.left, ev.clientY - r.top, r);
    });
    return layer;
  }
  function tag(key, html) {
    let el = layer.querySelector(`[data-tk="${key}"]`);
    if (!el) {
      el = document.createElement('div');
      el.className = 'rt-wrap';
      el.dataset.tk = key;
      layer.appendChild(el);
    }
    if (el._html !== html) { el._html = html; el.innerHTML = html; }
    return el;
  }
  function place(el, p, r) {
    if (!p) { el.style.visibility = 'hidden'; return; }
    // 不压顶部状态栏（量它的下沿），也不压底部面板
    const top = topEdge(r) + 40;
    const x = Math.max(56, Math.min(r.width - 56, p.x)), y = Math.max(top, Math.min(r.height * 0.64, p.y));
    el.style.visibility = 'visible';
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  }
  let topCache = 0, topAt = 0;
  function topEdge(r) {
    const now = performance.now();
    if (now - topAt > 1000) {
      topAt = now;
      // 状态栏里最靠下的一行字的下沿
      let b = 0;
      for (const el of document.querySelectorAll('#viewportTopLeft, #viewportBadges, #btnToggleView')) {
        const rr = el.getBoundingClientRect();
        if (rr.height > 0 && rr.bottom - r.top < r.height * 0.45) b = Math.max(b, rr.bottom - r.top);
      }
      topCache = b || 200;
    }
    return topCache;
  }
  const px = (p, r) => (p ? { x: p.x * r.width, y: p.y * r.height } : null);

  // ---------------------------------------------------------------- 状态
  const world = () => document.body.classList.contains('world-main') && !!renderer.carLocal?.();
  const fighting = () => !!journey.encounter;
  function canRoam() {
    const r = run();
    return !!r && world() && ctx.canRoam();
  }
  function inCombat() {
    const r = run();
    return !!r && world() && !!r.activeCombat && ctx.combatOpen();
  }
  function gear() { const h = meta().hero || {}; return { coat: h.coat || 'cotton', weapon: h.weapon || 'crowbar' }; }

  function getOff() {
    if (onFoot || !canRoam()) return;
    const car = renderer.carLocal();
    const r = run(), m = meta();
    const rs = rollStopRoam(r, m);
    ctx.persist();
    const half = car.half || 4;
    onFoot = true;
    H.x = car.x - 1.05; H.z = car.z; H.face = 0; H.state = 'idle'; H.t = 0; H.tx = null; H.act = null;
    // 箱子半埋在路肩的雪里：在车的另一侧往前一段，或者同一侧更远处
    spot = rs.chest && !rs.chestDone ? { x: rs.side < 0 ? -(half + 0.7) : half + 0.75, z: rs.side < 0 ? -15 : -23, open01: 0, rot: rs.side < 0 ? Math.PI / 2 : -Math.PI / 2 } : null;
    if (rs.prowler && !rs.prowlerDone) {
      const sm = scaledMonster(r, rs.prowler);
      prow = { id: rs.prowler, model: sm.model, name: sm.name, x: -rs.side * 1.5, z: -31, home: -31, face: 0, state: 'walk', t: 0, alert: false, dir: 1 };
    } else prow = null;
    SFX.click?.(); haptic?.('light');
    hintUntil = performance.now() + 6000;
    hintText();
    setTimeout(hintText, 6100);
    push(0);
  }
  function board() {
    onFoot = false;
    H.tx = null; H.act = null; opening = null; boardAfter = false;
    renderer.setEncounter(null);
    hintText();
    SFX.click?.();
  }
  let hintUntil = 0;
  function hintText() {
    if (!hint) return;
    const show = onFoot && !fighting() && performance.now() < hintUntil;   // 刚下车时提示 6 秒，之后收起，不挡人
    hint.classList.toggle('on', show);
    if (show) {
      hint.textContent = '点路面走过去　点箱子去搜　点怪物开打　点自己的车上车';
      // 贴在底部面板上沿，不压状态栏
      const tb = document.querySelector('.terminal-body'), wr = layer?.parentElement;
      if (tb && wr) hint.style.top = `${Math.round(tb.getBoundingClientRect().top - wr.getBoundingClientRect().top - 36)}px`;
    }
  }
  function walkTo(x, z, act = null) {
    const car = renderer.carLocal();
    const half = car?.half || 4;
    H.tx = Math.max(-half - 2.2, Math.min(half + 2.2, x));
    H.tz = Math.max(-40, Math.min(9, z));
    H.act = act;
  }

  // ---------------------------------------------------------------- 点按分发
  function tapTarget(k) {
    if (k === 'off') { getOff(); return; }
    if (k === 'board') { if (onFoot) { const c = renderer.carLocal(); walkTo(c.x - 1.05, c.z, 'board'); } return; }
    if (k === 'chest' && spot && !opening) { walkTo(spot.x + (spot.x < 0 ? 0.9 : -0.9), spot.z + 0.4, 'chest'); return; }
    if (k === 'prow' && prow) { walkTo(prow.x, prow.z + 1.6, 'fight'); return; }
    if (k === 'fire') { ctx.combatTap(); }
  }
  function inBox(x, y, b, pad = 0) { return b && x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad; }
  function boxOf(which, r) {
    const head = renderer.projectEncounter?.(which), foot = renderer.projectEncounter?.(which, 0);
    if (!head || !foot) return null;
    const hx = head.x * r.width, hy = head.y * r.height, fy = foot.y * r.height;
    const half = Math.max(30, (fy - hy) * 0.45);
    return { x0: hx - half, x1: hx + half, y0: hy - 8, y1: fy + 8 };
  }
  function carBox(r) {
    const c = renderer.projectCar?.();
    if (!c) return null;
    return { x0: c.x * r.width - 48, x1: c.x * r.width + 48, y0: c.y * r.height - 60, y1: c.y * r.height + 40 };
  }
  function tapScreen(x, y, r) {
    if (inCombat()) {
      const b = renderer.combatBox?.();
      if (b && inBox(x, y, { x0: b.x0 * r.width, x1: b.x1 * r.width, y0: b.y0 * r.height, y1: b.y1 * r.height }, 16)) ctx.combatTap();
      return;
    }
    if (fighting() || !canRoam()) return;
    if (!onFoot) { if (inBox(x, y, carBox(r))) getOff(); return; }
    if (prow && inBox(x, y, boxOf('monster', r), 10)) { tapTarget('prow'); return; }
    if (spot && !opening && inBox(x, y, boxOf('prop', r), 14)) { tapTarget('chest'); return; }
    if (inBox(x, y, carBox(r))) { tapTarget('board'); return; }
    const g = renderer.screenToGround?.(x / r.width, y / r.height);
    if (g) { walkTo(g.x, g.z); haptic?.('light'); }
  }

  // ---------------------------------------------------------------- 开箱、打怪
  function openSpot() {
    if (!spot) return;
    const r = run(), m = meta();
    const res = openRoadChest(r, m, { probe: false });
    r.roamStop.chestDone = true;
    ctx.persist(); ctx.rerenderHud();
    if (res.mimic) {
      SFX.warn?.(); haptic?.('heavy');
      ctx.toast(res.text);
      spot = null;
      startFight('rm_mimic', { sneak: res.sneak, fromChest: true });
      return;
    }
    opening = { res };
    SFX.crateOpen?.('blue');
  }
  const tooWeak = () => { const st = heroStats(meta(), run()); return st.hp < st.maxHp * 0.15; };
  function startFight(id, opts = {}) {
    const r = run();
    if (!opts.fromChest && tooWeak()) {
      ctx.toast('人物血太少，先回车上休整再来打');
      H.tx = null; H.act = null;
      return;
    }
    if (id === r.roamStop?.prowler) r.roamStop.prowlerDone = true;   // 开打就算碰过：逃跑也不会再刷
    ctx.persist();
    if (prow && prow.id === id) prow = null;
    H.tx = null; H.act = null;
    hintText();
    fightOrigin = { x: H.x - 1.5, z: H.z + 5.7 };      // 打架站位（人在 1.5,-5.7）整体挪到人现在站的地方
    ctx.encUI().startRoamFight(id, { ...opts, origin: fightOrigin });
    ctx.rerenderPanel();
    hintText();
  }
  function afterFight(e) {
    // 逃跑的：人已经逃回车上
    if (e?.fight?.result === 'fled') { board(); ctx.rerenderPanel(); return; }
    // 打完回到路上：人站在打架的地方，接着走
    H.x = 1.5 + (fightOrigin?.x || 0); H.z = -5.7 + (fightOrigin?.z || 0); H.state = 'idle'; H.tx = null; H.act = null;
    hintText();
    ctx.rerenderPanel();
  }

  // ---------------------------------------------------------------- 每帧
  function push(dt) {
    renderer.setEncounter({
      kind: 'roam',
      roam: {
        hx: H.x, hz: H.z, face: H.face, state: H.state, t: H.t, gear: gear(), camYaw: 0,
        spot: spot ? { x: spot.x, z: spot.z, open01: spot.open01, rot: spot.rot } : null,
        prowler: prow ? { model: prow.model, x: prow.x, z: prow.z, face: prow.face, state: prow.state, t: prow.t } : null,
      },
    });
  }
  function stepHero(dt) {
    H.t += dt;
    if (H.state === 'attack1' && H.t > 0.7) { H.state = 'idle'; H.t = 0; }
    if (H.tx !== null) {
      const dx = H.tx - H.x, dz = H.tz - H.z, d = Math.hypot(dx, dz);
      if (d > 0.12) {
        const s = Math.min(d, WALK * dt);
        H.x += (dx / d) * s; H.z += (dz / d) * s;
        const want = Math.atan2(dx, dz) + Math.PI;
        const turn = Math.atan2(Math.sin(want - H.face), Math.cos(want - H.face));
        H.face += turn * Math.min(1, dt * 12);
        if (H.state !== 'run') { H.state = 'run'; H.t = 0; }
      } else {
        H.tx = null;
        if (H.state !== 'idle') { H.state = 'idle'; H.t = 0; }
        const act = H.act; H.act = null;
        if (act === 'board') board();
        else if (act === 'chest' && spot && Math.hypot(spot.x - H.x, spot.z - H.z) < REACH + 0.6) {
          H.face = Math.atan2(spot.x - H.x, spot.z - H.z) + Math.PI;
          H.state = 'attack1'; H.t = 0;
          openSpot();
        } else if (act === 'fight' && prow) startFight(prow.id);
      }
    }
    // 追着怪走：怪在动，目标跟着改
    if (H.act === 'fight' && prow) {
      H.tx = prow.x; H.tz = prow.z + 1.6;
      if (Math.hypot(prow.x - H.x, prow.z - H.z) < FIGHT_RANGE) startFight(prow.id);
    }
  }
  function stepProwler(dt) {
    if (!prow) return;
    prow.t += dt;
    const dx = H.x - prow.x, dz = H.z - prow.z, d = Math.hypot(dx, dz);
    if (d < AMBUSH && !tooWeak()) { ctx.toast(`${prow.name}扑了上来`); SFX.warn?.(); haptic?.('heavy'); startFight(prow.id); return; }
    if (d < 15) {
      // 发现人了：转过来盯着，慢慢逼近
      if (!prow.alert) { prow.alert = true; prow.t = 0; }
      prow.face = Math.atan2(dx, dz);
      prow.state = 'walk';
      prow.x += (dx / d) * 0.9 * dt; prow.z += (dz / d) * 0.9 * dt;
    } else {
      // 在路上来回溜达
      prow.alert = false;
      prow.state = 'walk';
      prow.x += prow.dir * 0.8 * dt;
      if (Math.abs(prow.x) > 3.2) prow.dir *= -1;
      prow.face = prow.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }
  function stepOpening(dt) {
    if (!opening || !spot) return;
    spot.open01 = Math.min(1, spot.open01 + dt * 1.1);
    if (spot.open01 >= 1 && opening.res) {
      ctx.toast(opening.res.text);
      opening.res = null;
      setTimeout(() => { spot = null; opening = null; }, 1600);
    }
  }
  function layout() {
    if (!ensureLayer()) return;
    const r = layer.parentElement.getBoundingClientRect();
    const showCar = canRoam() && !fighting();
    const combat = inCombat();
    const key = [showCar ? (onFoot ? 'b' : 'o') : '', onFoot && spot && !opening ? 'c' : '', onFoot && prow ? 'p' : '', combat ? `f${ctx.combatArmed() ? 1 : 0}` : ''].join('');
    if (key !== tagKey) {
      tagKey = key;
      layer.innerHTML = '';
    }
    if (showCar) {
      const el = tag('car', onFoot ? '<button class="rt rt-car" data-rt="board">返回座驾</button>' : '<button class="rt rt-off" data-rt="off">下车探索</button>');
      const c = renderer.projectCar?.();
      // 避开骑手头盔主体，偏移到座驾左外侧路面空档
      place(el, c ? { x: Math.max(66, c.x * r.width - 78), y: c.y * r.height + 6 } : null, r);
    }
    if (onFoot && spot && !opening && !fighting()) place(tag('chest', '<button class="rt rt-main" data-rt="chest">搜箱子</button>'), px(renderer.projectEncounter?.('prop'), r), r);
    if (onFoot && prow && !fighting()) place(tag('prow', `<button class="rt rt-danger" data-rt="prow">${prow.alert ? '它盯上你了　点它开打' : `${prow.name}　点它开打`}</button>`), px(renderer.projectEncounter?.('monster'), r), r);
    if (combat) {
      const b = renderer.combatBox?.();
      const armed = ctx.combatArmed();
      const el = tag('fire', `<button class="rt ${armed ? 'rt-main' : 'rt-alt'}" data-rt="fire">${armed ? '点敌车开火' : '点敌车侧撞'}</button>`);
      place(el, b ? { x: (b.x0 + b.x1) / 2 * r.width, y: b.y0 * r.height - 6 } : null, r);
    }
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.008, (now - (last || now)) / 1000));
    last = now;
    if (update(dt)) raf = requestAnimationFrame(frame);
    else { last = 0; if (layer) { layer.innerHTML = ''; tagKey = ''; } hintText(); }
  }
  function update(dt) {
    const roamOk = canRoam();
    // 要发车、出事件、进车战了：人先回车上（3D 画面只是暂停，比如切到后台，不算）
    if (onFoot && !fighting() && !ctx.canRoam()) board();
    if (onFoot && !world()) return true;
    if (onFoot && fighting()) {
      ctx.encUI().tick(dt);
    } else if (onFoot) {
      stepHero(dt);
      if (onFoot) { stepProwler(dt); stepOpening(dt); }
      if (onFoot && !fighting()) push(dt);
    }
    layout();
    return roamOk || onFoot || inCombat();
  }
  function sync() {
    if (!raf && (canRoam() || onFoot || inCombat())) { last = 0; raf = requestAnimationFrame(frame); }
    hintText();
  }
  // 3D 画面是异步启动的：每半秒看一眼，画面起来了就开始放标签；车战面板还是旧版的就换成紧凑版
  setInterval(() => {
    sync();
    if (inCombat() && document.querySelector('.combat-arena:not(.wm-compact)')) ctx.rerenderPanel();
  }, 600);
  // 本机检查用：按每秒 30 帧把走路、怪物、开箱往前推几秒（后台标签页里动画很慢）
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    window.__worldPlay = {
      advance(sec) { for (let i = 0; i < Math.round(sec * 30); i++) update(1 / 30); return this.state(); },
      state: () => ({ onFoot, hero: [+H.x.toFixed(2), +H.z.toFixed(2), H.state], target: H.tx === null ? null : [+H.tx.toFixed(1), +H.tz.toFixed(1), H.act], spot: spot && { ...spot }, prow: prow && [prow.x.toFixed(1), prow.z.toFixed(1), prow.state], fight: !!journey.encounter }),
    };
  }
  return {
    journey,
    sync,
    isOnFoot: () => onFoot,
    active: () => onFoot,
    board: () => { if (onFoot) { journey.encounter = null; board(); } },
    onFightDone: afterFight,
  };
}
