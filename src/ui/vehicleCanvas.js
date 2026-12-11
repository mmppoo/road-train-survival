// 高质感立绘叠加动态 FX Canvas 渲染器
// 底层展示真实实绘场景与 6 款高精度载具立绘，本层透明叠加：暴风雪粒子、车灯光束、焊枪火花、战斗火光、断电闪烁与极寒霜边

import { computeVehicleStats } from '../engine/gameEngine.js';

const W = 480;
const H = 224;

export function createVehicleRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const snow = Array.from({ length: 110 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: -2.2 - Math.random() * 3.8,
    vy: 1.0 + Math.random() * 2.2,
    r: 0.8 + Math.random() * 1.8,
    alpha: 0.35 + Math.random() * 0.6,
  }));

  const sparks = [];
  let t = 0;
  let blackoutTimer = 0;
  let muzzleTimer = 0;
  let currentRun = null;
  let currentMeta = null;

  function setState(run, meta) {
    currentRun = run;
    currentMeta = meta;
    if (run && run.combatFlash > 0) {
      muzzleTimer = 28;
      run.combatFlash = 0;
    }
  }

  function triggerWeldSparks() {
    for (let i = 0; i < 36; i++) {
      sparks.push({
        x: W * 0.52 + (Math.random() - 0.5) * 140,
        y: H * 0.58 + (Math.random() - 0.5) * 54,
        vx: (Math.random() - 0.5) * 6.5,
        vy: -2.5 - Math.random() * 4.5,
        life: 18 + Math.random() * 20,
      });
    }
  }

  function triggerBlackout() {
    blackoutTimer = 95;
  }

  function frame() {
    t += 1;
    if (blackoutTimer > 0) blackoutTimer -= 1;
    if (muzzleTimer > 0) muzzleTimer -= 1;

    ctx.clearRect(0, 0, W, H);
    if (!currentRun) {
      requestAnimationFrame(frame);
      return;
    }

    const isPrep = currentRun.phase === 'prep';
    const stats = computeVehicleStats(currentRun, currentMeta);
    const isBloodMist = !isPrep && (currentRun.km >= 600 || currentRun.day >= 42);

    // 1. 公路极寒模式：大气光晕、暴风雪斜掠粒子、冰霜边缘
    if (!isPrep) {
      // 左侧向右侧投射的微弱远光灯散射
      const beam = ctx.createRadialGradient(W * 0.78, H * 0.62, 6, W * 0.88, H * 0.62, 130);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, W, H);

      if (isBloodMist) {
        ctx.fillStyle = 'rgba(136, 19, 55, 0.22)';
        ctx.fillRect(0, 0, W, H);
      }

      // 动态风雪粒子
      for (const s of snow) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < -4) s.x = W + 4;
        if (s.y > H + 4) { s.y = -4; s.x = Math.random() * W; }
        ctx.strokeStyle = isBloodMist
          ? `rgba(254, 205, 211, ${s.alpha.toFixed(2)})`
          : `rgba(224, 242, 254, ${s.alpha.toFixed(2)})`;
        ctx.lineWidth = s.r;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 1.6, s.y - s.vy * 1.6);
        ctx.stroke();
      }

      // 四角极寒冰霜暗角
      const frostAlpha = Math.max(0.18, Math.min(0.5, Math.abs(stats.outsideTemp + 20) / 95));
      const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, `rgba(125, 211, 252, ${frostAlpha.toFixed(2)})`);
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);
    } else {
      // 前 7 天汽修厂微弱暖光浮尘
      const glow = ctx.createRadialGradient(W * 0.5, 0, 10, W * 0.5, H * 0.35, W * 0.55);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. 战斗枪口火光闪烁
    if (muzzleTimer > 0 && muzzleTimer % 5 < 3) {
      const flash = ctx.createRadialGradient(W * 0.65, H * 0.42, 4, W * 0.65, H * 0.42, 110);
      flash.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      flash.addColorStop(0.5, 'rgba(249, 115, 22, 0.32)');
      flash.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, W, H);
    }

    // 3. 焊枪火花粒子
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.25;
      sp.life -= 1;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.fillStyle = sp.life > 14 ? '#fef08a' : '#f97316';
      ctx.fillRect(sp.x, sp.y, 3, 3);
    }

    // 4. 第 8 天断电闪烁演出
    if (blackoutTimer > 0) {
      const blink = blackoutTimer > 60
        ? (blackoutTimer % 8 < 4 ? 0.94 : 0.18)
        : (blackoutTimer > 28 ? 0.96 : (blackoutTimer / 28) * 0.85);
      ctx.fillStyle = `rgba(3, 7, 14, ${blink.toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
      if (blackoutTimer > 22 && blackoutTimer < 75) {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GRID OFFLINE // -42°C BLIZZARD', W / 2, H / 2);
        ctx.textAlign = 'left';
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  return {
    setState,
    triggerWeldSparks,
    triggerBlackout,
    panCamera: () => {},
    resetCamera: () => {},
  };
}
