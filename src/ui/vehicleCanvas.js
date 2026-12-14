// 《这车我改定了》v9.0 60fps 实时公路列车驾驶 & 战斗动态舞台引擎
// 支持：5大战区多层视差滚动公路、实时车速与里程标牌、15款载具轮廓+全部改装件可视化+拖挂车厢编队、
// 前方地标逼近与刹车入站、行驶中可点击拾取路边油桶/废铁箱、以及实时车战炮火/冲撞/绝技动画！

import { computeVehicleStats, getStarterCar } from '../engine/gameEngine.js?v=136';
import { TRAILER_CATALOG } from '../data/catalog.js?v=136';

const W = 640;
let H = 300;   // 画布高度跟着画面的宽高比走，铺满大画面时字不会被竖着拉长
const ROAD_Y = 190;

export function createVehicleRenderer(canvas, callbacks = {}) {
  canvas.width = W;
  canvas.height = H;
  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    new ResizeObserver(() => {
      const r = canvas.parentElement.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      const h = Math.max(120, Math.round(W * r.height / r.width));
      if (h !== H) { H = h; canvas.height = H; }
    }).observe(canvas.parentElement);
  }
  const ctx = canvas.getContext('2d');

  // 雪花与风速线
  const snow = Array.from({ length: 95 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: -1.8 - Math.random() * 2.4,
    vy: 0.9 + Math.random() * 1.9,
    r: 0.9 + Math.random() * 1.9,
    alpha: 0.35 + Math.random() * 0.55,
  }));

  const sparks = [];
  const exhaustPuffs = [];
  const snowSprays = [];
  const floatTexts = [];
  const pickups = [];
  const projectiles = [];

  let lastTs = performance.now();
  let t = 0;
  let scrollPx = 0;
  let wheelAngle = 0;
  let blackoutTimer = 0;
  let shakeTimer = 0;
  let ramLunge = 0;
  let shieldTimer = 0;
  let ultFlashTimer = 0;
  let brakeFlare = 0;

  let currentRun = null;
  let currentMeta = null;
  let currentStats = null;

  // 远途画面（GPT 全景纵深版的公路世界）默认打开；地址里写 ?longhaul=0 可退回原来的公路画面
  const longhaulWanted = typeof location !== 'undefined' && new URLSearchParams(location.search).get('longhaul') !== '0';
  // 实时 3D 公路画面：能加载就用，加载失败或不支持 WebGL 时继续用下面的 2D 画法
  let scene3d = null;
  let suspended = false; // 车内视角打开时暂停 3D 公路渲染，避免同时跑两套 3D 画面
  let vehicleDirty = true;
  import('./roadScene3d.js?v=136')
    .then((mod) => mod.createRoadScene3D(canvas.parentElement, {
      fullRes: longhaulWanted,
      trailerColor: (id) => TRAILER_CATALOG.find((tr) => tr.id === id)?.color || '#5b6573',
      onPickup: (item, scr) => {
        addFloatText(item.popText, item.color, scr.x * W, Math.max(30, scr.y * H - 16));
        if (callbacks.onRoadPickup) callbacks.onRoadPickup(item);
      },
      // 撞上或躲过路上的障碍：扣多少车甲由主程序找引擎算，再回来飘字
      onHazard: (ev, scr) => {
        const res = callbacks.onRoadHazard ? callbacks.onRoadHazard(ev) : null;
        if (ev.hit && scr) addFloatText(res?.text || `撞上${ev.label}`, '#f87171', scr.x * W, Math.max(30, scr.y * H - 10));
        else if (!ev.hit && ev.near) addFloatText('擦身而过', '#7dd3fc', W * 0.5, H * 0.42);
      },
      // 红绿灯：变红时提示停车；停完、闯了，交给主程序找引擎结算
      onSignal: (ev) => {
        const res = callbacks.onRoadSignal ? callbacks.onRoadSignal(ev) : null;
        if (ev.type === 'red') addFloatText('红灯 · 停在线后', '#ff5a4a', W * 0.5, H * 0.3);
        else if (ev.type === 'ran') addFloatText(res?.text || '闯了红灯', '#ff3b30', W * 0.5, H * 0.36);
        else if (ev.type === 'waited') addFloatText(res?.text || '绿灯了', '#4ade80', W * 0.5, H * 0.36);
        else if (res?.text) addFloatText(res.text, res.bad ? '#ff5a4a' : '#cbd5e1', W * 0.5, H * 0.34);
        return res;
      },
    }))
    .then((sc) => { scene3d = sc; scene3dFailed = !sc; if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.__road3d = sc; /* 本机调试用 */ if (scene3d) { scene3d.setActive(false); if (currentRun) scene3d.preload(currentRun); } })
    .catch((err) => { console.warn('3D 公路画面加载失败，改用座驾写真：', err); scene3d = null; scene3dFailed = true; });
  let scene3dFailed = false;
  let scene3dErrors = 0;
  // 行驶中上方画面换成 GPT 全景纵深版的远途世界；停车、路边遭遇、车战仍用原来的画面。
  let longhaul = null;
  const TWO_WHEEL = new Set(['bicycle', 'ebike', 'motorbike', 'scooter']);
  let encounterOn = false;
  let lastDriving = null;
  let coverSpot = null;
  if (longhaulWanted) {
    // 以 3D 世界为主界面：画面铺满整屏，其他内容作为叠在上面的信息层（styles/world-main.css）
    document.body.classList.add('world-main');
    const term = document.getElementById('terminalBody');
    if (term) {
      // 点操作区最上沿的拉手：展开 / 收起
      term.addEventListener('click', (ev) => {
        const r = term.getBoundingClientRect();
        const y = ev.clientY - r.top;
        if (ev.isTrusted && y >= 0 && y < 22) document.body.classList.toggle('wm-open');
      });
      // 出现事件、遭遇、结算时自动展开一半，回到发车页时收起
      const watch = () => {
        const busy = !!term.querySelector('.event-card, .enc-card:not(.wm-compact), .outcome-card, .relic-draft-box, .combat-arena:not(.wm-compact)');
        document.body.classList.toggle('wm-event', busy);
      };
      new MutationObserver(watch).observe(term, { childList: true, subtree: true });
      watch();
    }
    import('../longhaul/longhaulView.js')
      .then((m) => m.createLonghaulView(canvas.parentElement, canvas))
      .then((v) => { longhaul = v; if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.__longhaul = v; })
      .catch((err) => { console.warn('远途画面加载失败，继续用原来的公路画面：', err); longhaul = null; });
  }
  let combatCfg = null;          // 回合车战的上方演出配置（main.js 每次渲染时更新）
  // 3D 还没加载好、或者这台手机跑不动 3D 时：上方显示座驾写真照片（不再画旧的像素公路）
  const vpWrapEl = canvas.closest('.viewport-wrap');
  const setNo3d = (on) => { if (vpWrapEl && vpWrapEl.classList.contains('no3d') !== on) vpWrapEl.classList.toggle('no3d', on); };

  // 驾驶时按住画面左右拖动转向（手指横向位置 = 车在路上的横向位置）
  let steering = false;
  function steerFromEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    if (longhaul && longhaul.isVisible() && driveState.driving) {
      longhaul.steerToScreenX((ev.clientX - rect.left) / Math.max(1, rect.width));
      return true;
    }
    if (!scene3d || !scene3d.isActive() || !driveState.driving) return false;
    scene3d.steerToScreenX((ev.clientX - rect.left) / Math.max(1, rect.width));
    return true;
  }
  canvas.addEventListener('pointerdown', (ev) => {
    if (steerFromEvent(ev)) {
      steering = true;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* 部分内核不支持 */ }
    }
  });
  canvas.addEventListener('pointermove', (ev) => { if (steering) steerFromEvent(ev); });
  const endSteer = () => { steering = false; if (longhaul) longhaul.releaseSteer(); };
  canvas.addEventListener('pointerup', endSteer);
  canvas.addEventListener('pointercancel', endSteer);
  canvas.style.touchAction = 'none';
  let visualMode = 'live'; // 'live' (实时动态公路) | 'art' (静态立绘写真)

  // 实时驾驶状态（由 main.js 驱动，也可直接由 canvas 计算平滑速度）
  let driveState = {
    driving: false,
    boosting: false,
    speedKmh: 0,
    targetSpeedKmh: 0,
    displayKm: 0,
    legTotalKm: 0,
    legRemainKm: 0,
    targetLabel: '',
    targetKind: 'main',
    pickupsCollected: 0,
    pickupCooldown: 1.1,
  };

  function setState(run, meta, mode = null) {
    currentRun = run;
    currentMeta = meta;
    currentStats = run ? computeVehicleStats(run, meta) : null;
    vehicleDirty = true;
    if (run && scene3d) scene3d.preload(run);
    if (mode) visualMode = mode;
    if (run && !driveState.driving) {
      driveState.displayKm = run.km || 0;
    }
    if (run && run.combatFlash > 0) {
      triggerCombatFx('fire');
      run.combatFlash = 0;
    }
  }

  function setDriveState(patch) {
    Object.assign(driveState, patch);
  }

  function clearRoadPickups() {
    pickups.length = 0;
    if (scene3d) { scene3d.clearPickups(); scene3d.clearHazards(); scene3d.resetForLeg(); }
  }

  function triggerWeldSparks() {
    for (let i = 0; i < 42; i++) {
      sparks.push({
        x: W * 0.48 + (Math.random() - 0.5) * 160,
        y: ROAD_Y - 26 + (Math.random() - 0.5) * 44,
        vx: (Math.random() - 0.5) * 8,
        vy: -2.8 - Math.random() * 5.2,
        life: 20 + Math.random() * 22,
        color: Math.random() < 0.5 ? '#fef08a' : '#f97316',
      });
    }
  }

  function triggerBlackout() {
    blackoutTimer = 90;
  }

  function triggerBrake() {
    brakeFlare = 34;
    if (scene3d) scene3d.brake();
    for (let i = 0; i < 18; i++) {
      snowSprays.push({
        x: W * 0.36 + (Math.random() - 0.5) * 60,
        y: ROAD_Y + 2,
        vx: 2.2 + Math.random() * 4.5,
        vy: -1.4 - Math.random() * 2.8,
        r: 2.5 + Math.random() * 3.5,
        life: 18 + Math.random() * 14,
      });
    }
  }

  function triggerCombatFx(kind = 'fire', label = '') {
    if (scene3d && kind === 'ram') scene3d.ram();
    else if (scene3d) scene3d.hit();
    if (kind === 'ram') {
      ramLunge = 1.0;
      shakeTimer = 18;
      for (let i = 0; i < 28; i++) {
        sparks.push({
          x: W * 0.66 + (Math.random() - 0.5) * 40,
          y: ROAD_Y - 34 + (Math.random() - 0.5) * 34,
          vx: (Math.random() - 0.5) * 9,
          vy: -3 - Math.random() * 5,
          life: 18 + Math.random() * 16,
          color: '#fb923c',
        });
      }
    } else if (kind === 'brace') {
      shieldTimer = 40;
    } else if (kind === 'ult') {
      ultFlashTimer = 36;
      shakeTimer = 24;
      for (let i = 0; i < 4; i++) {
        projectiles.push({
          x: W * 0.42,
          y: ROAD_Y - 40 - i * 6,
          vx: 24 + i * 3,
          vy: (i - 1.5) * 0.7,
          len: 52,
          color: '#38bdf8',
          life: 18,
        });
      }
    } else if (kind === 'item') {
      shakeTimer = 20;
      projectiles.push({
        x: W * 0.44,
        y: ROAD_Y - 46,
        vx: 16,
        vy: -2.2,
        len: 22,
        color: '#f97316',
        life: 24,
        gravity: 0.2,
      });
    } else {
      shakeTimer = 10;
      projectiles.push({
        x: W * 0.46,
        y: ROAD_Y - 42,
        vx: 26,
        vy: (Math.random() - 0.5) * 1.2,
        len: 36,
        color: '#fde047',
        life: 14,
      });
    }
    const anc = longhaul ? longhaul.combatAnchor() : scene3d && scene3d.combatAnchor ? scene3d.combatAnchor() : null;   // 有 3D 时飘在敌人头顶
    if (label) {
      floatTexts.push({
        x: anc ? anc.x * W : W * 0.74,
        y: anc ? anc.y * H : ROAD_Y - 82,
        big: !!anc,
        vy: -1.1,
        text: label,
        color: kind === 'ult' ? '#38bdf8' : kind === 'brace' ? '#86efac' : '#fde047',
        life: 44,
      });
    }
  }

  function addFloatText(text, color = '#4ade80', x = W * 0.48, y = ROAD_Y - 68) {
    floatTexts.push({ x, y, vy: -1.1, text, color, life: 46 });
  }

  // 画布点击：行驶中点击拾取漂浮路边补给箱/油桶！
  function handleCanvasClick(ev) {
    if ((scene3d && scene3d.isActive()) || (longhaul && longhaul.isVisible())) return; // 3D 画面里物资靠开过去拾取
    if (!driveState.driving || pickups.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((ev.clientX - rect.left) / rect.width) * W;
    const cy = ((ev.clientY - rect.top) / rect.height) * H;
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      const dist = Math.hypot(cx - p.x, cy - p.y);
      if (dist <= 44) {
        pickups.splice(i, 1);
        for (let k = 0; k < 16; k++) {
          sparks.push({
            x: p.x,
            y: p.y,
            vx: (Math.random() - 0.5) * 6,
            vy: -2 - Math.random() * 4,
            life: 16 + Math.random() * 12,
            color: p.color,
          });
        }
        addFloatText(p.popText, p.color, p.x, p.y - 16);
        if (callbacks.onRoadPickup) callbacks.onRoadPickup(p);
        return;
      }
    }
  }
  canvas.addEventListener('pointerdown', handleCanvasClick);

  function getZoneTheme(km) {
    if (km >= 820) return { id: 5, skyTop: '#04060d', skyBot: '#151b32', mtn: '#111827', mid: '#1e293b', road: '#192231', accent: '#f59e0b', snowColor: 'rgba(226,232,240,', aurora: true, arkBeacon: true };
    if (km >= 600) return { id: 4, skyTop: '#1c050d', skyBot: '#4c0519', mtn: '#310a16', mid: '#450a1e', road: '#221319', accent: '#f43f5e', snowColor: 'rgba(254,205,211,', bloodMoon: true };
    if (km >= 380) return { id: 3, skyTop: '#0b1812', skyBot: '#1e3528', mtn: '#14261c', mid: '#1b3124', road: '#1a231e', accent: '#84cc16', snowColor: 'rgba(217,249,157,', acidFog: true };
    if (km >= 180) return { id: 2, skyTop: '#071426', skyBot: '#143152', mtn: '#0f233b', mid: '#162f4f', road: '#1a2738', accent: '#38bdf8', snowColor: 'rgba(224,242,254,', bridge: true };
    return { id: 1, skyTop: '#050b16', skyBot: '#13253e', mtn: '#0e1b2e', mid: '#162438', road: '#1b2432', accent: '#38bdf8', snowColor: 'rgba(224,242,254,', aurora: true, cityRuins: true };
  }

  function drawSkyAndParallax(theme, speedPx) {
    // 1. 天空渐变
    const sky = ctx.createLinearGradient(0, 0, 0, ROAD_Y);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(1, theme.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, ROAD_Y);

    // 2. 极光 / 血月 / 赤道方舟灯塔
    if (theme.aurora) {
      ctx.save();
      for (let i = 0; i < 2; i++) {
        const yBase = 42 + i * 24;
        ctx.beginPath();
        ctx.moveTo(0, yBase);
        for (let x = 0; x <= W; x += 32) {
          const wave = Math.sin(x * 0.014 + t * 0.018 + i * 2.1) * 14;
          ctx.lineTo(x, yBase + wave);
        }
        ctx.lineTo(W, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        const ag = ctx.createLinearGradient(0, yBase - 24, 0, yBase + 24);
        ag.addColorStop(0, 'rgba(34, 211, 238, 0)');
        ag.addColorStop(0.5, i === 0 ? 'rgba(52, 211, 153, 0.16)' : 'rgba(56, 189, 248, 0.12)');
        ag.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = ag;
        ctx.fill();
      }
      ctx.restore();
    }
    if (theme.bloodMoon) {
      const bm = ctx.createRadialGradient(W * 0.78, 56, 4, W * 0.78, 56, 54);
      bm.addColorStop(0, 'rgba(251, 113, 133, 0.92)');
      bm.addColorStop(0.45, 'rgba(225, 29, 72, 0.45)');
      bm.addColorStop(1, 'rgba(225, 29, 72, 0)');
      ctx.fillStyle = bm;
      ctx.fillRect(W * 0.6, 0, 240, 140);
    }
    if (theme.arkBeacon) {
      ctx.save();
      const bx = W * 0.86;
      const beam = ctx.createLinearGradient(bx, ROAD_Y - 10, bx, 0);
      beam.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      beam.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx - 6, ROAD_Y - 40);
      ctx.lineTo(bx - 52, 0);
      ctx.lineTo(bx + 52, 0);
      ctx.lineTo(bx + 6, ROAD_Y - 40);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. 远景雪山层 (0.08x 视差)
    const farOff = (scrollPx * 0.08) % 320;
    ctx.fillStyle = theme.mtn;
    ctx.beginPath();
    ctx.moveTo(0, ROAD_Y);
    for (let x = -320; x <= W + 320; x += 80) {
      const sx = x - farOff;
      const peak = 110 + Math.abs(Math.sin(x * 0.017)) * 55;
      ctx.lineTo(sx, peak);
      ctx.lineTo(sx + 40, peak + 28);
    }
    ctx.lineTo(W, ROAD_Y);
    ctx.closePath();
    ctx.fill();

    // 4. 中景战区建筑/大桥/炼油塔 (0.28x 视差)
    const midOff = (scrollPx * 0.28) % 240;
    ctx.fillStyle = theme.mid;
    for (let x = -240; x <= W + 240; x += 240) {
      const bx = x - midOff;
      if (theme.bridge) {
        // 跨江冰桥巨型桥塔与斜拉索
        ctx.fillRect(bx + 90, 56, 16, ROAD_Y - 56);
        ctx.fillRect(bx + 82, 86, 32, 8);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.4;
        for (let c = 1; c <= 4; c++) {
          ctx.beginPath();
          ctx.moveTo(bx + 98, 66 + c * 14);
          ctx.lineTo(bx + 98 - c * 28, ROAD_Y - 12);
          ctx.moveTo(bx + 98, 66 + c * 14);
          ctx.lineTo(bx + 98 + c * 28, ROAD_Y - 12);
          ctx.stroke();
        }
      } else if (theme.acidFog) {
        // 重工废墟烟囱与储油罐
        ctx.fillRect(bx + 20, 128, 36, ROAD_Y - 128);
        ctx.fillRect(bx + 70, 92, 12, ROAD_Y - 92);
        ctx.fillRect(bx + 125, 148, 56, ROAD_Y - 148);
        ctx.fillRect(bx + 195, 108, 14, ROAD_Y - 108);
      } else {
        // 冰封废墟楼群剪影
        ctx.fillRect(bx + 12, 118, 44, ROAD_Y - 118);
        ctx.fillRect(bx + 68, 142, 34, ROAD_Y - 142);
        ctx.fillRect(bx + 114, 98, 48, ROAD_Y - 98);
        ctx.fillRect(bx + 178, 134, 40, ROAD_Y - 134);
        // 破损顶角
        ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
        ctx.fillRect(bx + 12, 118, 44, 4);
        ctx.fillRect(bx + 114, 98, 48, 4);
        ctx.fillStyle = theme.mid;
      }
    }

    // 5. 近景路灯杆与真实公里里程牌 (0.72x 视差)
    const poleSpacing = 220;
    const poleOff = (scrollPx * 0.72) % poleSpacing;
    const baseKmPost = Math.floor((scrollPx * 0.72) / poleSpacing);
    for (let i = -1; i <= Math.ceil(W / poleSpacing) + 1; i++) {
      const px = i * poleSpacing - poleOff;
      // 倾斜冻僵路灯
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px, ROAD_Y - 10);
      ctx.lineTo(px + 6, ROAD_Y - 76);
      ctx.lineTo(px + 22, ROAD_Y - 72);
      ctx.stroke();

      // 公路绿牌里程碑（真实跟随行驶递增！）
      const kmVal = Math.max(0, Math.round((driveState.displayKm || 0) + (i - 1) * 2));
      const signX = px + 95;
      ctx.fillStyle = '#334155';
      ctx.fillRect(signX + 16, ROAD_Y - 26, 3, 18);
      ctx.fillStyle = '#0f3d2e';
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.55)';
      ctx.lineWidth = 1;
      ctx.fillRect(signX, ROAD_Y - 40, 36, 15);
      ctx.strokeRect(signX, ROAD_Y - 40, 36, 15);
      ctx.fillStyle = '#dcfce7';
      ctx.font = 'bold 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${kmVal}K`, signX + 18, ROAD_Y - 30);
    }
    ctx.textAlign = 'left';

    // 6. 积雪路肩与高速公路路面 (1.0x 全速视差)
    ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
    ctx.fillRect(0, ROAD_Y - 12, W, 12);

    // 护栏立柱
    const railOff = scrollPx % 36;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.fillRect(0, ROAD_Y - 16, W, 3);
    for (let x = -36; x <= W + 36; x += 36) {
      ctx.fillRect(x - railOff, ROAD_Y - 16, 3, 10);
    }

    // 沥青冻土路面
    const roadGrad = ctx.createLinearGradient(0, ROAD_Y, 0, H);
    roadGrad.addColorStop(0, theme.road);
    roadGrad.addColorStop(1, '#090d14');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, ROAD_Y, W, H - ROAD_Y);

    // 公路中线虚线（强速度感核心！）
    const dashPeriod = 72;
    const dashOff = scrollPx % dashPeriod;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
    for (let x = -dashPeriod; x <= W + dashPeriod; x += dashPeriod) {
      ctx.fillRect(x - dashOff, ROAD_Y + 26, 36, 4);
    }

    // 路面冰雪划痕与高速流线
    if (speedPx > 3.5) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${Math.min(0.32, (speedPx - 3) * 0.04).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const ly = ROAD_Y + 10 + ((i * 23 + t * 3) % 44);
        const lx = W - ((scrollPx * 1.45 + i * 130) % (W + 120));
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 24 + speedPx * 4, ly);
        ctx.stroke();
      }
    }
  }

  function drawWheel(x, y, r, isTread = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#0b0f17';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 旋转轮毂辐条（肉眼可见飞转！）
    ctx.rotate(wheelAngle);
    ctx.strokeStyle = isTread ? '#f59e0b' : '#cbd5e1';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r * 0.25), Math.sin(a) * (r * 0.25));
      ctx.lineTo(Math.cos(a) * (r * 0.78), Math.sin(a) * (r * 0.78));
      ctx.stroke();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTrailers(run, leadRearX, bounceBase) {
    const trList = run.trailers || [];
    if (trList.length === 0) return;
    let cursorX = leadRearX;
    for (let i = 0; i < trList.length; i++) {
      const trId = trList[i];
      const tr = TRAILER_CATALOG.find((x) => x.id === trId);
      const tw = 64;
      const th = 32;
      const gap = 10;
      const tx = cursorX - gap - tw;
      const bounce = Math.sin(t * 0.34 - (i + 1) * 0.9) * (driveState.speedKmh > 5 ? 1.8 : 0.3);
      const ty = ROAD_Y - 12 - th + bounce;

      // 拖挂牵引钢杆
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx + tw, ty + th - 6);
      ctx.lineTo(cursorX + 4, ROAD_Y - 18 + bounceBase);
      ctx.stroke();

      // 车厢主体
      const bodyGrad = ctx.createLinearGradient(tx, ty, tx, ty + th);
      bodyGrad.addColorStop(0, '#334155');
      bodyGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = tr?.color || '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, 4);
      ctx.fill();
      ctx.stroke();

      // 车厢专属特征发光窗/炮管/反应堆
      if (trId === 'tr_greenhouse') {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.78)';
        ctx.fillRect(tx + 8, ty + 6, tw - 16, 12);
      } else if (trId === 'tr_foundry') {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
        ctx.fillRect(tx + 12, ty + 10, 22, 12);
        ctx.fillStyle = '#475569';
        ctx.fillRect(tx + 44, ty - 10, 8, 12);
      } else if (trId === 'tr_reactor') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.88)';
        ctx.beginPath();
        ctx.arc(tx + tw / 2, ty + th / 2, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (trId === 'tr_railgun' || trId === 'tr_mg_car') {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(tx + 20, ty - 9, 18, 9);
        ctx.fillStyle = trId === 'tr_railgun' ? '#38bdf8' : '#e2e8f0';
        ctx.fillRect(tx + 36, ty - 7, 28, 4);
      } else if (trId === 'tr_medical') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(tx + 24, ty + 8, 16, 14);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(tx + 30, ty + 10, 4, 10);
        ctx.fillRect(tx + 27, ty + 13, 10, 4);
      } else {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
        ctx.fillRect(tx + 10, ty + 8, 14, 10);
        ctx.fillRect(tx + 32, ty + 8, 14, 10);
      }

      drawWheel(tx + 16, ROAD_Y - 4, 9);
      drawWheel(tx + tw - 16, ROAD_Y - 4, 9);
      cursorX = tx;
    }
  }

  function drawHeroVehicle(run) {
    const car = getStarterCar(run.carId);
    const ups = run.installedUpgrades || [];
    const speedFactor = Math.min(1, driveState.speedKmh / 90);
    const bounce = Math.sin(t * (0.28 + speedFactor * 0.25)) * (driveState.speedKmh > 4 ? 2.1 : 0.45);
    const lungeOffset = ramLunge * 72;
    const baseX = (run.trailers?.length > 0 ? 292 : 246) + lungeOffset;
    const baseY = ROAD_Y - 8 + bounce;

    // 先画拖挂车厢（挂在主车后方）
    const cat = car.category || 'civil';
    const isTwoWheel = car.id === 'bicycle' || car.id === 'ebike';
    const isTrike = car.id === 'tricycle';
    const isBig = ['bus', 'rv', 'truck', 'crawler', 'mining_rig', 'px_bus', 'px_mecha'].includes(car.id);
    const isSport = car.id === 'supercar' || car.id === 'zeekr' || car.id === 'px_neon' || car.id === 'px_hover';
    const bodyW = isTwoWheel ? 60 : isTrike ? 78 : isBig ? 132 : isSport ? 114 : 106;
    const bodyH = isTwoWheel ? 28 : isTrike ? 34 : isBig ? 52 : isSport ? 30 : 40;

    drawTrailers(run, baseX - bodyW * 0.5, bounce);

    // 底部阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(baseX, ROAD_Y + 4, bodyW * 0.56, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 远光灯锥形光束（潜行弱光 / 巡航暖白 / 全灯强光紫外光束！）
    const stance = run.stance || 'cruise';
    const hasSearch = ups.includes('searchlight');
    const beamLen = stance === 'stealth' ? 85 : (stance === 'dominant' || hasSearch) ? 275 : 195;
    const beamAlpha = stance === 'stealth' ? 0.14 : (stance === 'dominant' || hasSearch) ? 0.42 : 0.28;
    const lampX = baseX + bodyW * 0.48;
    const lampY = baseY - bodyH * 0.36;
    const beamGrad = ctx.createLinearGradient(lampX, lampY, lampX + beamLen, lampY + 12);
    beamGrad.addColorStop(0, hasSearch ? `rgba(125, 211, 252, ${beamAlpha})` : `rgba(254, 240, 138, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(lampX, lampY - 4);
    ctx.lineTo(lampX + beamLen, lampY - 38);
    ctx.lineTo(lampX + beamLen, ROAD_Y + 16);
    ctx.lineTo(lampX, lampY + 6);
    ctx.closePath();
    ctx.fill();

    // 涡轮氮气尾焰（加速或装了氮气时喷射蓝橙尾焰！）
    if (driveState.boosting || (driveState.speedKmh > 65 && (ups.includes('nitro') || run.evolved))) {
      const flLen = driveState.boosting ? 38 + Math.random() * 18 : 18 + Math.random() * 10;
      const exX = baseX - bodyW * 0.52;
      const exY = baseY - 12;
      const fg = ctx.createLinearGradient(exX, exY, exX - flLen, exY);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.35, driveState.boosting ? '#38bdf8' : '#fb923c');
      fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(exX, exY - 5);
      ctx.lineTo(exX - flLen, exY);
      ctx.lineTo(exX, exY + 5);
      ctx.closePath();
      ctx.fill();
    }

    // 车身主体（根据车型分精绘轮廓 + T2/T3 进化装甲光效）
    const leftX = baseX - bodyW * 0.5;
    const topY = baseY - bodyH - 6;
    const primaryCol = run.t3Unlocked
      ? '#f59e0b'
      : run.evolved
        ? '#38bdf8'
        : isSport
          ? '#eab308'
          : car.id === 'ebike'
            ? '#38bdf8'
            : car.id === 'tricycle'
              ? '#ef4444'
              : '#cbd5e1';

    ctx.save();
    if (isTwoWheel) {
      // 山地自行车 / 雅迪电动车轮廓
      ctx.strokeStyle = primaryCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(leftX + 12, baseY - 4);
      ctx.lineTo(leftX + 28, topY + 8);
      ctx.lineTo(leftX + 46, topY + 6);
      ctx.lineTo(leftX + 48, baseY - 4);
      ctx.stroke();
      // 车手剪影与挡风罩
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(leftX + 18, topY - 14, 18, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(leftX + 29, topY - 18, 6, 0, Math.PI * 2);
      ctx.fill();
      drawWheel(leftX + 12, baseY - 2, 11);
      drawWheel(leftX + 48, baseY - 2, 11);
    } else if (isTrike) {
      // 金彭货运三轮车
      ctx.fillStyle = '#334155';
      ctx.fillRect(leftX, topY + 6, 44, 24);
      ctx.fillStyle = primaryCol;
      ctx.beginPath();
      ctx.roundRect(leftX + 42, topY, 34, 30, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.fillRect(leftX + 54, topY + 5, 18, 12);
      drawWheel(leftX + 16, baseY - 2, 10);
      drawWheel(leftX + 64, baseY - 2, 10);
    } else {
      // 四轮/重卡/超跑/房车/履带战车金属车身
      const bodyGrad = ctx.createLinearGradient(leftX, topY, leftX, baseY);
      bodyGrad.addColorStop(0, run.evolved ? '#334155' : '#475569');
      bodyGrad.addColorStop(0.55, '#1e293b');
      bodyGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = primaryCol;
      ctx.lineWidth = run.t3Unlocked ? 2.4 : 1.7;

      ctx.beginPath();
      if (isSport) {
        // 楔形宽体超跑
        ctx.moveTo(leftX, baseY - 8);
        ctx.lineTo(leftX + 8, topY + 8);
        ctx.lineTo(leftX + 44, topY);
        ctx.lineTo(leftX + 78, topY + 3);
        ctx.lineTo(leftX + bodyW, topY + 14);
        ctx.lineTo(leftX + bodyW, baseY - 6);
        ctx.closePath();
      } else if (isBig) {
        // 重卡/大巴/极地履带/矿山巨兽
        ctx.roundRect(leftX, topY, bodyW - 14, bodyH, 5);
        ctx.rect(leftX + bodyW - 28, topY + 12, 28, bodyH - 12);
      } else {
        // 五菱/SUV/皮卡/赛博皮卡
        ctx.moveTo(leftX, baseY - 8);
        ctx.lineTo(leftX + 4, topY + 4);
        ctx.lineTo(leftX + bodyW * 0.62, topY);
        ctx.lineTo(leftX + bodyW * 0.82, topY + 14);
        ctx.lineTo(leftX + bodyW, topY + 18);
        ctx.lineTo(leftX + bodyW, baseY - 6);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();

      // 驾驶舱暖光车窗（装柴暖后窗内透出温暖橙光！）
      const warmWindow = ups.includes('heater') || run.fingerId === 'furnace_god' || run.fingerId === 'frost_sovereign';
      ctx.fillStyle = warmWindow ? 'rgba(251, 191, 36, 0.72)' : 'rgba(125, 211, 252, 0.55)';
      ctx.beginPath();
      ctx.roundRect(leftX + bodyW * 0.48, topY + 7, bodyW * 0.28, bodyH * 0.36, 3);
      ctx.fill();

      // 前车灯与尾灯（刹车时尾灯爆红！）
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(leftX + bodyW - 4, lampY - 3, 5, 6);
      ctx.fillStyle = brakeFlare > 0 ? '#ff2a4b' : 'rgba(239, 68, 68, 0.72)';
      ctx.fillRect(leftX - 1, topY + bodyH * 0.5, 4, 7);
      if (brakeFlare > 0) {
        const bg = ctx.createRadialGradient(leftX, topY + bodyH * 0.54, 2, leftX, topY + bodyH * 0.54, 26);
        bg.addColorStop(0, 'rgba(244, 63, 94, 0.85)');
        bg.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = bg;
        ctx.fillRect(leftX - 28, topY, 56, 56);
      }

      // 车轮或履带
      const wr = isBig ? 14 : isSport ? 11 : 12;
      const isTread = car.id === 'crawler' || car.id === 'mining_rig' || car.id === 'px_mecha' || run.evolved;
      drawWheel(leftX + bodyW * 0.22, ROAD_Y - 2, wr, isTread);
      if (isBig) drawWheel(leftX + bodyW * 0.48, ROAD_Y - 2, wr, isTread);
      drawWheel(leftX + bodyW * 0.80, ROAD_Y - 2, wr, isTread);
    }

    // === 实时可视化所有已安装改装件！ ===
    // 1. 车顶光伏电板
    if (ups.includes('solar')) {
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 1;
      ctx.fillRect(leftX + 12, topY - 5, bodyW * 0.36, 5);
      ctx.strokeRect(leftX + 12, topY - 5, bodyW * 0.36, 5);
    }
    // 2. 破冰撞角 / 防撞钢梁
    if (ups.includes('plow') || ups.includes('bumper')) {
      ctx.fillStyle = ups.includes('plow') ? '#f59e0b' : '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(leftX + bodyW, baseY - 4);
      ctx.lineTo(leftX + bodyW + (ups.includes('plow') ? 20 : 9), baseY - 2);
      ctx.lineTo(leftX + bodyW + (ups.includes('plow') ? 10 : 6), baseY - 22);
      ctx.lineTo(leftX + bodyW, baseY - 20);
      ctx.closePath();
      ctx.fill();
    }
    // 3. 车顶重机枪塔 / 电磁脉冲炮
    if (ups.includes('turret') || ups.includes('rail_cannon')) {
      const gunX = leftX + bodyW * 0.34;
      const gunY = topY - 12;
      ctx.fillStyle = '#475569';
      ctx.fillRect(gunX, gunY, 20, 12);
      ctx.fillStyle = ups.includes('rail_cannon') ? '#38bdf8' : '#e2e8f0';
      ctx.fillRect(gunX + 18, gunY + 3, 28, 4);
    }
    // 4. 复合装甲/爆反装甲块
    if (ups.includes('armor_plate') || ups.includes('reactive_armor')) {
      ctx.fillStyle = ups.includes('reactive_armor') ? 'rgba(244, 63, 94, 0.72)' : 'rgba(148, 163, 184, 0.65)';
      for (let b = 0; b < 3; b++) {
        ctx.fillRect(leftX + 14 + b * 18, topY + bodyH - 14, 14, 8);
      }
    }
    // 5. 护盾规避能量罩
    if (shieldTimer > 0) {
      ctx.strokeStyle = `rgba(56, 189, 248, ${(shieldTimer / 40).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(baseX, baseY - bodyH * 0.45, bodyW * 0.66, bodyH * 0.85, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 车轮扬雪粒子
    if (driveState.speedKmh > 12 && Math.random() < 0.65) {
      snowSprays.push({
        x: leftX + bodyW * 0.16,
        y: ROAD_Y + 2,
        vx: -2.2 - driveState.speedKmh * 0.04,
        vy: -0.9 - Math.random() * 1.8,
        r: 1.8 + Math.random() * 2.8,
        life: 14 + Math.random() * 10,
      });
    }
    // 柴油排气管烟雾
    if (driveState.speedKmh > 6 && !isTwoWheel && Math.random() < 0.35) {
      exhaustPuffs.push({
        x: leftX - 2,
        y: baseY - 12,
        vx: -1.8 - driveState.speedKmh * 0.03,
        vy: -0.5 - Math.random() * 0.6,
        r: 3 + Math.random() * 3,
        life: 24,
      });
    }
  }

  function drawApproachingLandmark() {
    if (!driveState.driving || driveState.legTotalKm <= 0) return;
    const rem = driveState.legRemainKm;
    if (rem > 7) return;
    // 最后 7km 目标地标/据点从画面右侧稳步逼近到车头前方！
    const progress = Math.max(0, Math.min(1, (7 - rem) / 7));
    const lx = W + 40 - progress * 210;
    const isDanger = driveState.targetKind === 'boss' || driveState.targetKind === 'hazard';
    const col = isDanger ? '#f43f5e' : driveState.targetKind === 'oasis' ? '#22c55e' : '#f59e0b';

    ctx.save();
    // 地标剪影（碉堡/哨塔/商队帐篷/巨兽轮廓）
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(lx - 26, ROAD_Y - 62, 54, 62, 6);
    ctx.fill();
    ctx.stroke();

    // 闪烁信标塔光
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.25);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(lx + 1, ROAD_Y - 72, 4 + pulse * 3, 0, Math.PI * 2);
    ctx.fill();

    // 目标雷达距离标牌
    ctx.fillStyle = 'rgba(8, 12, 20, 0.88)';
    ctx.fillRect(lx - 48, ROAD_Y - 102, 96, 22);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - 48, ROAD_Y - 102, 96, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`到达 ${rem.toFixed(1)}km`, lx, ROAD_Y - 87);
    ctx.restore();
  }

  function drawCombatEnemy(combat) {
    const ex = W * 0.78 + Math.sin(t * 0.08) * 6;
    const ey = ROAD_Y - 10 + Math.sin(t * 0.22) * 2;
    const facColors = { human: '#f59e0b', mutant: '#22c55e', mech: '#38bdf8', eldritch: '#c084fc' };
    const col = facColors[combat.faction] || '#f43f5e';
    const isBoss = !!combat.isBoss;
    const scale = isBoss ? 1.24 : 1.0;

    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(scale, scale);

    // 敌方气场光环
    const aura = ctx.createRadialGradient(0, -34, 8, 0, -34, 68);
    aura.addColorStop(0, `${col}44`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(-75, -100, 150, 110);

    // 敌方剪影（机甲/巨兽/掠夺者装甲车/血雾怪谈）
    ctx.fillStyle = '#141c2c';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    if (combat.faction === 'mech') {
      ctx.beginPath();
      ctx.roundRect(-34, -56, 68, 36, 6);
      ctx.fill();
      ctx.stroke();
      // 机械蜘蛛腿与炮口
      ctx.beginPath();
      ctx.moveTo(-26, -20); ctx.lineTo(-44, 6);
      ctx.moveTo(26, -20); ctx.lineTo(44, 6);
      ctx.moveTo(-10, -20); ctx.lineTo(-16, 6);
      ctx.moveTo(10, -20); ctx.lineTo(16, 6);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-46, -44, 16, 6);
    } else if (combat.faction === 'mutant') {
      ctx.beginPath();
      ctx.ellipse(0, -34, 42, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-26, -42, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (combat.faction === 'eldritch') {
      ctx.beginPath();
      ctx.moveTo(0, -76);
      ctx.quadraticCurveTo(38, -42, 22, 0);
      ctx.lineTo(-22, 0);
      ctx.quadraticCurveTo(-38, -42, 0, -76);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(-8, -46, 3.5, 0, Math.PI * 2);
      ctx.arc(8, -46, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 掠夺者武装卡车
      ctx.beginPath();
      ctx.roundRect(-44, -46, 88, 36, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-54, -36, 18, 5);
      drawWheel(-24, 2, 11);
      drawWheel(24, 2, 11);
    }

    // 能量护盾条纹
    if (combat.enemyShield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -32, 52, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  function updateAndDrawPickups(dt, speedPx) {
    if (driveState.driving && driveState.pickupsCollected < 2 && driveState.legRemainKm > 5) {
      driveState.pickupCooldown -= dt;
      if (driveState.pickupCooldown <= 0 && pickups.length < 1) {
        driveState.pickupCooldown = 2.1 + Math.random() * 1.1;
        const pool = [
          { kind: 'fuel', label: '柴油桶', popText: '+3L 柴油', color: '#f59e0b', qty: 3 },
          { kind: 'scrap', label: '废铁箱', popText: '+5 废铁', color: '#fb923c', qty: 5 },
          { kind: 'food', label: '军粮箱', popText: '+1天口粮', color: '#4ade80', qty: 1 },
        ];
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        pickups.push({
          ...chosen,
          x: W + 24,
          y: ROAD_Y - 18,
        });
      }
    }

    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.x -= Math.max(2.4, speedPx * 0.72);
      if (p.x < -40) {
        pickups.splice(i, 1);
        continue;
      }
      const pulse = 1 + Math.sin(t * 0.24) * 0.14;
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(8, 12, 20, 0.86)';
      ctx.beginPath();
      ctx.roundRect(p.x - 16, p.y - 12, 32, 24, 5);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.color;
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('点拾', p.x, p.y + 3);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(p.label, p.x, p.y - 24);
      ctx.restore();
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
    lastTs = now;
    t += 1;
    if (blackoutTimer > 0) blackoutTimer -= 1;
    if (shakeTimer > 0) shakeTimer -= 1;
    if (shieldTimer > 0) shieldTimer -= 1;
    if (ultFlashTimer > 0) ultFlashTimer -= 1;
    if (brakeFlare > 0) brakeFlare -= 1;
    if (ramLunge > 0) ramLunge = Math.max(0, ramLunge - 0.08);

    ctx.clearRect(0, 0, W, H);
    if (!currentRun) {
      requestAnimationFrame(frame);
      return;
    }

    const isPrep = currentRun.phase === 'prep';
    const stats = currentStats || computeVehicleStats(currentRun, currentMeta);

    // 决定是否渲染全屏 60fps 动态公路场景
    // 出发前准备也画 3D：全屏主界面下，车停在 GPT 世界里「空城黎明」那段路边（由 setCoverSpot 指定位置）
    const renderLiveRoad = (!isPrep || (!!longhaul && !!coverSpot)) && visualMode === 'live';
    // 战斗时顶部画面会收成一条状态栏，3D 不再渲染
    const use3d = !!scene3d && renderLiveRoad && !document.hidden && !suspended;
    // 远途画面只接管「在路上开」的时候；停车、遭遇、车战交回原画面
    const useLonghaul = use3d && !!longhaul;   // 停车、路边遭遇、车战都在同一个远途世界里
    if (longhaul && driveState.driving !== lastDriving) { lastDriving = driveState.driving; longhaul.resync(); }   // 发车、到站时对一次位置
    if (longhaul) longhaul.show(useLonghaul);
    if (scene3d) scene3d.setActive(use3d && !useLonghaul);
    setNo3d(renderLiveRoad && !scene3d);

    if (use3d) {
      const desired3d = driveState.driving
        ? driveState.targetSpeedKmh * (driveState.boosting ? 1.58 : 1.0)
        : (currentRun.activeCombat ? 32 : (driveState.rollKmh || 0)); // rollKmh：路边打怪时车不停，同伴开着车怠速跟着走
      driveState.speedKmh += (desired3d - driveState.speedKmh) * Math.min(1, dt * 2.2);
      if (!driveState.driving && !currentRun.activeCombat && !driveState.rollKmh && driveState.speedKmh < 0.8) driveState.speedKmh = 0;
      if (useLonghaul) {
        try {
          const v = scene3d.ensureVehicle?.(currentRun) || scene3d.debug?.().vehicle;
          if (v) longhaul.setVehicle(v.group, (currentRun.carId || '') + '|' + (v.detail ? v.detail.uuid : 'simple') + '|' + (currentRun.installedUpgrades || []).join(',') + '|' + (v.modGroup ? v.modGroup.children.length : 0), TWO_WHEEL.has(currentRun.carId));   // 改装件精模是后到的：到了再复制一次
          longhaul.setCombat(combatCfg);
          longhaul.cover?.((coverSpot && window.__coverOverride) || coverSpot);   // __coverOverride：本机挑封面场景时用
          longhaul.frame(dt, { speedKmh: driveState.speedKmh, km: currentRun.km || 0 }); /* 按存档所在战区选路段，不跟着一段路里临时显示的里程跳 */ }
        catch (err) { console.warn('远途画面出错，退回原来的公路画面：', err); longhaul.show(false); longhaul = null; }
      } else try {
        scene3d.setCombat?.(combatCfg);
        scene3d.frame(dt, { run: currentRun, drive: driveState, stats, vehicleDirty });
        vehicleDirty = false;
      } catch (err) {
        // 3D 出错：先关掉后期特效和投影再试；连续出错三次才放弃，改显示座驾写真
        scene3dErrors += 1;
        console.warn(`3D 公路画面出错（第 ${scene3dErrors} 次）：`, err);
        if (scene3dErrors < 3) { try { scene3d.safeMode?.(); } catch (e) { /* 忽略 */ } }
        else {
          try { scene3d.setActive(false); scene3d.canvas.remove(); } catch (e) { /* 忽略 */ }
          scene3d = null; scene3dFailed = true;
        }
      }
    } else if (renderLiveRoad && !renderLiveRoad) {   // 旧的像素公路画法已停用（3D 不可用时显示座驾写真）
      // 平滑逼近目标速度
      const desired = driveState.driving
        ? driveState.targetSpeedKmh * (driveState.boosting ? 1.58 : 1.0)
        : (currentRun.activeCombat ? 32 : 0);
      driveState.speedKmh += (desired - driveState.speedKmh) * Math.min(1, dt * 4.5);
      if (!driveState.driving && !currentRun.activeCombat && driveState.speedKmh < 0.8) {
        driveState.speedKmh = 0;
      }

      const speedPx = driveState.speedKmh * 0.145;
      scrollPx += speedPx;
      wheelAngle += speedPx * 0.09;

      const theme = getZoneTheme(driveState.displayKm || currentRun.km || 0);

      ctx.save();
      if (shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
      }

      drawSkyAndParallax(theme, speedPx);
      drawApproachingLandmark();
      updateAndDrawPickups(dt, speedPx);
      drawHeroVehicle(currentRun);
      if (currentRun.activeCombat) {
        drawCombatEnemy(currentRun.activeCombat);
      }

      // 炮弹/激光弹道
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.x += pr.vx;
        pr.y += pr.vy;
        if (pr.gravity) pr.vy += pr.gravity;
        pr.life -= 1;
        if (pr.life <= 0) { projectiles.splice(i, 1); continue; }
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(pr.x, pr.y);
        ctx.lineTo(pr.x - pr.len, pr.y - pr.vy * 1.4);
        ctx.stroke();
      }

      // 排气管烟雾与扬雪
      for (let i = exhaustPuffs.length - 1; i >= 0; i--) {
        const p = exhaustPuffs[i];
        p.x += p.vx; p.y += p.vy; p.r += 0.18; p.life -= 1;
        if (p.life <= 0) { exhaustPuffs.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(148, 163, 184, ${(p.life / 48).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = snowSprays.length - 1; i >= 0; i--) {
        const p = snowSprays[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life -= 1;
        if (p.life <= 0) { snowSprays.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(224, 242, 254, ${(p.life / 24).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }

      // 暴风雪斜掠粒子（随车速拉长成高速雪线！）
      const windVx = -1.6 - speedPx * 0.95;
      for (const s of snow) {
        s.x += s.vx + windVx;
        s.y += s.vy;
        if (s.x < -12) s.x = W + 12;
        if (s.y > H + 8) { s.y = -8; s.x = Math.random() * W; }
        ctx.strokeStyle = `${theme.snowColor}${s.alpha.toFixed(2)})`;
        ctx.lineWidth = s.r;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - (s.vx + windVx) * 1.35, s.y - s.vy * 1.35);
        ctx.stroke();
      }

      // 极寒冰霜暗角
      const frostAlpha = Math.max(0.14, Math.min(0.45, Math.abs(stats.outsideTemp + 20) / 100));
      const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.44, W / 2, H / 2, W * 0.62);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(125, 211, 252, ${frostAlpha.toFixed(2)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      // 绝技全屏闪电高光
      if (ultFlashTimer > 0 && ultFlashTimer % 6 < 3) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    } else {
      // 立绘写真模式 / 前7天车库模式：透明叠加飘雪/暖尘与火花
      if (!isPrep) {
        for (const s of snow) {
          s.x += s.vx; s.y += s.vy;
          if (s.x < -4) s.x = W + 4;
          if (s.y > H + 4) { s.y = -4; s.x = Math.random() * W; }
          ctx.strokeStyle = `rgba(224, 242, 254, ${s.alpha.toFixed(2)})`;
          ctx.lineWidth = s.r;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 1.5, s.y - s.vy * 1.5);
          ctx.stroke();
        }
      } else {
        const glow = ctx.createRadialGradient(W * 0.5, 0, 10, W * 0.5, H * 0.4, W * 0.55);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.18)');
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // 旧像素公路的粒子已不再画，别让它们越攒越多
    if (projectiles.length) projectiles.length = 0;
    if (exhaustPuffs.length) exhaustPuffs.length = 0;
    if (snowSprays.length) snowSprays.length = 0;
    // 3D 画面在跑时车战火花由 3D 场景自己画
    if (use3d && currentRun.activeCombat) sparks.length = 0;

    // 焊枪与撞击火花（全模式可见）
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.25; sp.life -= 1;
      if (sp.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = sp.color || '#fef08a';
      ctx.fillRect(sp.x, sp.y, 3.5, 3.5);
    }

    // 飘字提示（拾取油桶 / 暴击伤害）
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y += ft.vy; ft.life -= 1;
      if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life / 14);
      ctx.font = ft.big ? '900 30px "PingFang SC", "Noto Sans SC", system-ui, sans-serif' : 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 第 8 天断电闪烁演出
    if (blackoutTimer > 0) {
      const blink = blackoutTimer > 58
        ? (blackoutTimer % 8 < 4 ? 0.94 : 0.18)
        : (blackoutTimer > 26 ? 0.96 : (blackoutTimer / 26) * 0.85);
      ctx.fillStyle = `rgba(3, 7, 14, ${blink.toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
      if (blackoutTimer > 20 && blackoutTimer < 74) {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('全城断电 · 零下 42℃ 暴风雪', W / 2, H / 2);
        ctx.textAlign = 'left';
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  return {
    setState,
    setDriveState,
    clearRoadPickups,
    triggerWeldSparks,
    triggerBlackout,
    triggerBrake,
    triggerCombatFx,
    addFloatText,
    getSpeedKmh: () => Math.round(driveState.speedKmh),
    getPaceFactor: () => (longhaul && longhaul.isVisible() ? longhaul.getPaceFactor() : scene3d && scene3d.isActive() ? scene3d.getPaceFactor() : 1),
    is3dActive: () => !!((scene3d && scene3d.isActive()) || (longhaul && longhaul.isVisible())),
    setSuspended: (v) => { suspended = !!v; },
    setThrottle: (v) => { if (scene3d) scene3d.setThrottle(v); if (longhaul) longhaul.setThrottle(v); },
    // 路边遭遇：交给 3D 舞台摆模型、接管镜头；project 返回角色头顶在画面上的位置（0～1）
    setEncounter: (enc) => { encounterOn = !!enc; if (longhaul) longhaul.setEncounter(enc); else if (scene3d) scene3d.setEncounter(enc); },
    // 回合车战的上方演出（每帧同步给 3D，3D 晚加载好也能接上）
    setCombat: (c) => { combatCfg = c || null; },
    planRoadside: (info) => { if (scene3d) scene3d.planRoadside?.(info); },
    combatBeat: (b) => { if (longhaul) { longhaul.setCombat(combatCfg); longhaul.combatBeat(b); } else if (scene3d) { scene3d.setCombat?.(combatCfg); scene3d.combatBeat?.(b); } },
    projectEncounter: (which, atY) => (longhaul ? longhaul.projectEncounter(which, atY) : scene3d ? scene3d.projectEncounter(which, atY) : null),
    projectCar: () => (longhaul ? longhaul.projectCar() : null),
    // 封面停在 GPT 世界里挑好的一处（null 恢复按里程对位）
    setCoverSpot: (spot) => { coverSpot = spot || null; },
    combatBox: () => (longhaul && longhaul.isVisible() ? longhaul.combatBox() : null),
    screenToGround: (nx, ny) => (longhaul && longhaul.isVisible() ? longhaul.screenToGround(nx, ny) : null),
    carLocal: () => (longhaul && longhaul.isVisible() ? longhaul.carLocal() : null),
    burstEncounter: (which, kind) => { if (longhaul) longhaul.burstEncounter(which, kind); else if (scene3d) scene3d.burstEncounter?.(which, kind); },
    preloadEncounter: (kinds) => (longhaul ? longhaul.preloadEncounter(kinds) : scene3d ? scene3d.preloadEncounter(kinds) : null),
    getSceneList: () => (longhaul?.getSceneList ? longhaul.getSceneList() : []),
    getCurrentScene: () => (longhaul?.getCurrentScene ? longhaul.getCurrentScene() : null),
    setSceneOverride: (id) => { if (longhaul?.setSceneOverride) longhaul.setSceneOverride(id); },
    floatAt: (text, color, nx, ny) => addFloatText(text, color, nx * W, ny * H),
  };
}
