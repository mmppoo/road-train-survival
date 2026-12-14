// 路边遭遇与人物界面（手机优先）：
// · 开车途中碰到怪物拦路 / 路边箱子 / 路边摊时停车，底部面板换成对应操作；
// · 下车打怪：底部大按钮（左闪 / 攻击 / 右闪 / 大招 / 吃药 / 托管 / 逃跑），画面上左右滑动也能闪避、点一下攻击；
// · 「人物」页：等级属性、武器外衣、车里铺的床被、背包里的吃食药品；
// · 四个新物资箱抽卡（物资券）。
import {
  rollLegEncounters, createFootFight, stepFootFight, footFightInput, footFightUseItem, autoFootInput, settleFootFight,
  autoResolveFootFight, ramRoadMonster, avoidRoadMonster, openRoadChest, makeShopVisit, buyShopOffer, currencyName,
  heroStats, scaledMonster, ensureHeroMeta, equipHeroGear, layBedding, beddingSlots, useConsumable, regenHeroHp,
  rollSupplyPool, itemDef, comfortBonus, RARITY_NAME,
} from '../engine/heroEngine.js?v=136';
import {
  HERO_WEAPONS, HERO_COATS, CONSUMABLES, BEDDING, SUPPLY_POOLS, heroXpNeed, CAR_STAR_MAX, carShardsNeed, PIXEL_CAR_UNLOCK_SHARDS, HERO_PERKS,
  ROAD_MONSTERS, ROADSIDE_SHOPS,
} from '../data/heroItems.js?v=136';
import { VEHICLE_CATALOG } from '../data/catalog.js?v=136';
import { computeVehicleStats } from '../engine/gameEngine.js?v=136';

const RARITY_COLOR = { blue: '#79c4f2', purple: '#b59cf0', gold: '#e5a23e', red: '#e0524f' };
const PIXEL_IDS = ['px_neon', 'px_mecha', 'px_bus', 'px_hover'];

/** 路边打怪时车的怠速（km/h）：车不停，人下车边跑边打 */
export const ROLL_KMH = 10;

export function createEncounterUI(ctx) {
  const { renderer, elTerminal, icon, SFX, haptic } = ctx;
  const run = () => ctx.getRun();
  const meta = () => ctx.getMeta();
  let hud = null;
  let gesture = null;
  let auto = false;
  let lastResult = null;

  // ---------- 以 3D 世界为主界面时：操作直接点画面里的东西 ----------
  // 怪物拦路：点怪下车迎战；打起来以后点怪攻击、左右滑闪避、点自己的车回车。
  // 箱子：点箱子下车打开；路边摊：点摊子停车进店。其余选择是跟着目标走的小标签，不再是底部的一排大按钮。
  const worldMode = () => document.body.classList.contains('world-main');
  let world = null;
  function ensureWorld() {
    if (world) return world;
    const wrap = document.querySelector('.viewport-wrap');
    if (!wrap) return null;
    const el = document.createElement('div');
    el.className = 'wm-world';
    wrap.appendChild(el);
    world = { el, wrap, key: '', target: null, car: null };
    el.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest('[data-wt]');
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      const k = b.dataset.wt;
      if (k === 'flee') { SFX.click(); fleeFight(); return; }
      doEnc(k);
    });
    // 点在目标身上（不一定正好点到标签）也算
    let down = null;
    wrap.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY }; });
    wrap.addEventListener('pointerup', (ev) => {
      if (!down || !worldMode()) return;
      const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
      down = null;
      if (moved > 18) return;
      const e = ctx.getJourney()?.encounter;
      if (!e || e.stage !== 'ask' || e.busy || e.opening || !world.target) return;
      const r = wrap.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, b = world.target;
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) doEnc(b.primary);
    });
    return world;
  }
  // 目标在屏幕上的范围：头顶和脚底各投一次，拼成一个框，最小 64 像素宽
  function boxOf(which) {
    const head = renderer.projectEncounter?.(which);
    const foot = renderer.projectEncounter?.(which, 0);
    if (!head || !foot) return null;
    const r = world.wrap.getBoundingClientRect();
    const hx = head.x * r.width, hy = head.y * r.height, fy = foot.y * r.height;
    const tall = Math.max(40, fy - hy);
    const half = Math.max(32, tall * 0.42);
    return { cx: hx, top: hy, x0: hx - half, x1: hx + half, y0: hy - 10, y1: fy + 10, w: r.width, h: r.height };
  }
  function layoutWorld() {
    if (!worldMode()) return;
    const w = ensureWorld();
    if (!w) return;
    const e = ctx.getJourney()?.encounter;
    let key = '', html = '', which = null, primary = null;
    if (e && e.stage === 'ask' && !e.busy && !e.opening) {
      if (e.kind === 'monster') {
        const two = ['bicycle', 'ebike'].includes(run().carId);
        which = 'monster'; primary = 'fight'; key = 'm';
        html = `<button class="wt-main" data-wt="fight">点它，下车迎战</button>
          <div class="wt-alt"><button data-wt="ram">撞过去</button><button data-wt="avoid">绕开</button><button data-wt="autofight">托管</button></div>`;
        if (two) key += '2';
      } else if (e.kind === 'chest') {
        which = 'prop'; primary = 'open'; key = 'c';
        html = `<button class="wt-main" data-wt="open">点它，下车打开</button>
          <div class="wt-alt"><button data-wt="probe">远处撬开</button><button data-wt="skip">不理会</button></div>`;
      } else if (e.kind === 'shop' && !e.browsing) {
        which = 'prop'; primary = 'browse'; key = 's';
        html = `<button class="wt-main" data-wt="browse">点摊子，停车进店</button>
          <div class="wt-alt"><button data-wt="skip">不停车</button></div>`;
      }
    } else if (e && e.stage === 'fight' && e.fight && !e.fight.result) {
      key = 'f';
      html = `<button class="wt-car" data-wt="flee">回车</button>`;
    }
    if (key !== w.key) { w.key = key; w.el.innerHTML = html; }
    w.target = null;
    if (!key) return;
    if (key === 'f') {
      // 回车：贴在自己的车上；车不在画面里就贴在人物脚边
      const b = w.el.querySelector('.wt-car');
      const car = renderer.projectCar?.();
      const r = w.wrap.getBoundingClientRect();
      let p = car ? { x: car.x * r.width, y: car.y * r.height } : null;
      if (!p) { const hb = boxOf('hero'); if (hb) p = { x: hb.cx + 46, y: hb.y1 - 10 }; }
      if (p) { p.x = Math.max(44, Math.min(r.width - 44, p.x)); p.y = Math.max(220, Math.min(r.height - 180, p.y)); }   // 留在屏幕里，不压状态条和底部
      b.style.visibility = p ? 'visible' : 'hidden';
      if (p) b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
      return;
    }
    const box = boxOf(which);
    const vis = !!box && box.cx > 0 && box.cx < box.w && box.y1 > 0 && box.y0 < box.h;
    w.el.style.setProperty('--wt-vis', vis ? '1' : '0');
    w.el.classList.toggle('lost', !vis);
    if (!vis) return;
    w.target = { ...box, primary };
    // 标签挂在目标头顶上方；太靠上就挂到脚下
    const below = box.top < 230;   // 头顶太靠上会和状态条叠在一起，改挂到脚下
    const tx = Math.max(90, Math.min(box.w - 90, box.cx));
    const ty = below ? box.y1 + 8 : box.top - 8;
    w.el.style.setProperty('--wt-x', `${Math.round(tx)}px`);
    w.el.style.setProperty('--wt-y', `${Math.round(ty)}px`);
    w.el.classList.toggle('below', below);
    // 目标外框（四角），让人知道点哪里
    w.el.style.setProperty('--wb-x0', `${Math.round(box.x0)}px`);
    w.el.style.setProperty('--wb-y0', `${Math.round(box.y0)}px`);
    w.el.style.setProperty('--wb-w', `${Math.round(box.x1 - box.x0)}px`);
    w.el.style.setProperty('--wb-h', `${Math.round(box.y1 - box.y0)}px`);
  }

  // ---------- 画面上的打架信息（血条、蓄力警告） ----------
  function ensureHud() {
    if (hud) return hud;
    const wrap = document.querySelector('.viewport-wrap');
    if (!wrap) return null;
    hud = document.createElement('div');
    hud.className = 'foot-hud hidden';
    hud.innerHTML = `
      <div class="fh-mon"><span class="fh-name"></span><div class="fh-bar"><i></i></div></div>
      <div class="fh-warn">!</div>
      <div class="fh-banner"></div>
      <div class="fh-hero"><span class="fh-lv"></span><div class="fh-bar hero"><i></i></div><span class="fh-hp"></span></div>`;
    wrap.appendChild(hud);
    // 手势：左右滑动闪避，轻点攻击
    wrap.addEventListener('pointerdown', (e) => {
      const f = fightOf();
      if (!f || f.result) return;
      gesture = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    wrap.addEventListener('pointerup', (e) => {
      const f = fightOf();
      if (!f || f.result || !gesture) return;
      const dx = e.clientX - gesture.x;
      const dy = e.clientY - gesture.y;
      gesture = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) act(dx < 0 ? 'dodgeL' : 'dodgeR');
      else if (Math.hypot(dx, dy) < 18) {
        if (e.target.closest && e.target.closest('.wm-world [data-wt]')) return;   // 点在「回车」标签上，不算攻击
        act('attack');
      }
    });
    window.addEventListener('keydown', (e) => {
      const f = fightOf();
      if (!f || f.result) return;
      const k = e.key;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { act('dodgeL'); e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { act('dodgeR'); e.preventDefault(); }
      else if (k === ' ' || k === 'j' || k === 'J') { act('attack'); e.preventDefault(); }
      else if (k === 'k' || k === 'K') { act('skill'); e.preventDefault(); }
    });
    return hud;
  }
  let bannerTimer = 0;
  function banner(text, color) {
    const h = ensureHud();
    if (!h) return;
    const b = h.querySelector('.fh-banner');
    b.textContent = text;
    b.style.color = color;
    b.classList.remove('show');
    void b.offsetWidth;
    b.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => b.classList.remove('show'), 900);
  }
  function updateHud(f) {
    const h = ensureHud();
    if (!h) return;
    if (!f) { h.classList.add('hidden'); document.body.classList.remove('foot-fighting'); return; }
    h.classList.remove('hidden');
    document.body.classList.add('foot-fighting');
    h.querySelector('.fh-name').textContent = f.name;
    h.querySelector('.fh-mon .fh-bar i').style.width = `${Math.max(0, f.monster.hp / f.monster.maxHp * 100)}%`;
    h.querySelector('.fh-hero .fh-bar i').style.width = `${Math.max(0, f.hero.hp / f.hero.maxHp * 100)}%`;
    h.querySelector('.fh-hp').textContent = `${Math.ceil(f.hero.hp)}/${f.hero.maxHp}`;
    h.querySelector('.fh-lv').textContent = `人物 ${meta().hero.lv} 级`;
    const m = f.monster;
    const wind = m.strikes > 0 ? 0.4 : m.windup;
    const warn = !f.result && ((m.state === 'windup' && m.t > wind * 0.35) || (m.state === 'strike' && m.projectile > 0));
    h.querySelector('.fh-warn').classList.toggle('on', warn);
    const skillBtn = elTerminal.querySelector('[data-foot="skill"]');
    if (skillBtn) {
      const cdFrac = f.hero.skillCd > 0 ? Math.min(1, f.hero.skillCd / (f.hero.skillCdMax || 10)) : 0;
      skillBtn.disabled = f.hero.skillCd > 0 || !!f.result;
      skillBtn.style.setProperty('--cd', cdFrac.toFixed(3));
      skillBtn.classList.toggle('ready', cdFrac === 0 && !f.result);
      const sm = skillBtn.querySelector('small');
      if (sm) sm.textContent = f.hero.skillCd > 0 ? `${Math.ceil(f.hero.skillCd)} 秒` : '就绪';
    }
  }

  // ---------- 遭遇调度 ----------
  function schedule(j) {
    const r = run(); const m = meta();
    ensureHeroMeta(m);
    // 同一段路（同一个出发里程和天数）只排一次遭遇并记进存档：刷新页面重开这段路，碰过的不再出现，也不会重新随机
    const legKey = `${r.km}|${r.day}`;
    if (r.legEnc && r.legEnc.key === legKey) {
      j.encounters = r.legEnc.list.slice(r.legEnc.done);
    } else {
      regenHeroHp(r, m, 0.25);
      const list = rollLegEncounters(r, m);
      r.legEnc = { key: legKey, list, done: 0 };
      j.encounters = list.slice();
    }
    j.encounter = null;
    // 只预载这一段路会碰到的怪物和摊主（手机显存有限，不能一次全加载）
    const kinds = [];
    for (const e of j.encounters) {
      if (e.kind === 'monster') kinds.push(ROAD_MONSTERS.find((m) => m.id === e.id)?.model);
      else if (e.kind === 'shop') { const sh = ROADSIDE_SHOPS.find((x) => x.id === e.id); kinds.push(sh?.merchant, sh?.prop); }
    }
    renderer.preloadEncounter?.(kinds.filter(Boolean));
  }
  /** 行驶中每帧调用：到了遭遇点就停车，返回 true 表示现在停着 */
  function maybeTrigger(j) {
    if (j.encounter) return true;
    const next = j.encounters?.[0];
    if (!next) return false;
    if (j.traveledKm / Math.max(0.01, j.totalKm) < next.at) return false;
    j.encounters.shift();
    const r = run(); const m = meta();
    if (r.legEnc) { r.legEnc.done += 1; ctx.persist(); }
    j.encounter = { ...next, stage: 'ask' };
    if (next.kind === 'monster') {
      const sm = scaledMonster(r, next.id);
      j.encounter.model = sm.model; j.encounter.name = sm.name;
      renderer.setEncounter({ kind: 'monster', model: sm.model });
      SFX.warn?.(); haptic('medium');
    } else if (next.kind === 'chest') {
      renderer.setEncounter({ kind: 'chest', open01: 0 });
      SFX.click();
    } else if (next.kind === 'shop') {
      j.encounter.visit = makeShopVisit(r, m, next.id);
      renderer.setEncounter({ kind: 'shop', prop: j.encounter.visit.prop, merchant: j.encounter.visit.merchant, browsing: false });
      SFX.click();
    }
    // 车永远往前走：遇到怪物不停车，同伴把车降到怠速（约 10km/h）继续开，人跳下去边跑边打；
    // 开箱、路边摊要靠过去停一下（箱子和摊位不会动）
    const roll = next.kind === 'monster' ? ROLL_KMH : 0;
    renderer.setDriveState({ driving: false, targetSpeedKmh: 0, boosting: false, rollKmh: roll });
    if (!roll) renderer.triggerBrake?.();
    ctx.rerenderPanel();
    return true;
  }
  function fightOf() {
    const e = ctx.getJourney()?.encounter;
    return e && e.stage === 'fight' ? e.fight : null;
  }
  function resume() {
    const j = ctx.getJourney();
    if (!j) return;
    const prev = j.encounter;
    j.encounter = null;
    auto = false;
    if (j.roam) {
      // 停车下车走动时打完的怪：回到路上接着走，不发车
      if (world) { world.key = ''; world.el.innerHTML = ''; world.target = null; }
      updateHud(null);
      ctx.persist();
      ctx.onRoamResume?.(prev);
      return;
    }
    if (world) { world.key = ''; world.el.innerHTML = ''; world.target = null; }
    document.body.classList.remove('enc-shop');
    updateHud(null);
    renderer.setEncounter(null);
    const st = computeVehicleStats(run(), meta());
    renderer.setDriveState({ driving: true, targetSpeedKmh: st.cruiseSpeedKmh, rollKmh: 0 });
    j.lastTs = performance.now();
    ctx.persist();
    ctx.rerenderPanel();
  }

  // ---------- 打架 ----------
  function startFight(monsterId, opts = {}) {
    const j = ctx.getJourney();
    if (!j || !j.encounter) return; // 这段路已经结束或取消
    const r = run(); const m = meta();
    const f = createFootFight(r, m, monsterId, opts);
    j.encounter.stage = 'fight';
    j.encounter.fight = f;
    auto = false;
    ensureHud();
    pushStage();
    SFX.engine(); haptic('medium');
    ctx.rerenderPanel();
  }
  function pushStage() {
    const e = ctx.getJourney()?.encounter;
    if (!e || !e.fight) return;
    const f = e.fight;
    renderer.setEncounter({
      kind: 'fight', model: f.model,
      fight: { heroState: f.hero.state, heroT: f.hero.t, monsterState: f.monster.state, monsterT: f.monster.t, coat: f.hero.coat, weapon: f.hero.weapon, fromChest: f.fromChest, origin: e.origin || null },
    });
  }
  function act(action) {
    const f = fightOf();
    if (!f) return;
    if (auto) { auto = false; syncAutoBtn(); }
    if (footFightInput(f, action)) {
      if (action === 'attack') SFX.click();
      if (action === 'skill') { SFX.weld?.(); haptic('medium'); }
      if (action.startsWith('dodge')) haptic('light');
    }
  }
  function syncAutoBtn() {
    const b = elTerminal.querySelector('[data-foot="auto"]');
    if (b) b.classList.toggle('on', auto);
  }
  function floatAt(which, text, color) {
    const p = renderer.projectEncounter?.(which);
    if (p) renderer.floatAt?.(text, color, p.x, Math.max(0.08, p.y - 0.02));
  }
  /** 每帧调用（停车中） */
  function tick(dt) {
    const f = fightOf();
    if (f) {
      if (auto) autoFootInput(f, 0.62);
      const wasResult = f.result;
      stepFootFight(f, dt);
      for (const ev of f.events) {
        if (ev.type === 'monsterHit') { floatAt('monster', `${ev.crit ? '暴击 ' : ''}-${ev.dmg}`, ev.crit ? '#f5c773' : '#eef1f5'); renderer.burstEncounter?.('monster', ev.crit ? 'crit' : 'hit'); }
        else if (ev.type === 'heroHit') { floatAt('hero', `-${ev.dmg}`, '#f87171'); SFX.hit(); haptic('heavy'); renderer.burstEncounter?.('hero', 'hit'); }
        else if (ev.type === 'perfect') { banner('完美闪避 · 下两击必暴击', '#b4defa'); haptic('light'); }
        else if (ev.type === 'dodged') floatAt('hero', '闪开', '#a9cff0');
        else if (ev.type === 'interrupt') { banner('打断蓄力！', '#e5a23e'); SFX.shield(); }
        else if (ev.type === 'heal') floatAt('hero', `+${ev.amount}`, '#7fd9a3');
        else if (ev.type === 'revive') banner('肾上腺素：重新站起来了', '#7fd9a3');
        else if (ev.type === 'kill') { SFX.crateOpen?.('gold'); haptic('heavy'); }
      }
      f.events.length = 0;
      pushStage();
      updateHud(f);
      layoutWorld();
      if (!wasResult && f.result) {
        // 等倒地 / 胜利动作播一会儿再结算
        setTimeout(() => finishFight(), f.result === 'win' ? 900 : 1300);
      }
      return;
    }
    layoutWorld();
    const e = ctx.getJourney()?.encounter;
    if (e && e.kind === 'chest' && e.opening) {
      e.open01 = Math.min(1, (e.open01 || 0) + dt * 1.1);
      renderer.setEncounter({ kind: 'chest', open01: e.open01, heroOut: true, gear: { coat: meta().hero.coat, weapon: meta().hero.weapon } });
      if (e.open01 >= 1 && e.opening) { e.opening = false; finishChest(); }
    }
  }
  function finishFight() {
    const j = ctx.getJourney();
    const e = j?.encounter;
    if (!e || !e.fight || e.stage !== 'fight') return;
    const res = settleFootFight(run(), meta(), e.fight);
    e.stage = 'result';
    e.resultText = res.text;
    e.win = e.fight.result === 'win';
    updateHud(null);
    ctx.persist();
    ctx.rerenderHud();
    ctx.rerenderPanel();
  }
  function fleeFight() {
    const f = fightOf();
    if (!f || f.result) return;
    f.result = 'fled';
    finishFight();
  }

  // ---------- 箱子 ----------
  function openChest(probe) {
    const j = ctx.getJourney();
    const e = j.encounter;
    e.probe = probe;
    e.res = openRoadChest(run(), meta(), { probe });
    if (e.res.mimic) {
      e.open01 = 0.15;
      renderer.setEncounter({ kind: 'chest', open01: 0.15, heroOut: true, gear: { coat: meta().hero.coat, weapon: meta().hero.weapon } });
      SFX.warn?.(); haptic('heavy');
      ctx.toast(e.res.text);
      setTimeout(() => startFight('rm_mimic', { sneak: e.res.sneak, fromChest: true }), 650);
      return;
    }
    e.opening = true;
    e.open01 = 0;
    ctx.rerenderPanel();
  }
  function finishChest() {
    const e = ctx.getJourney()?.encounter;
    if (!e) return;
    e.stage = 'result';
    e.busy = false;
    e.resultText = e.res.text;
    e.win = true;
    SFX.crateOpen?.('blue');
    ctx.persist();
    ctx.rerenderHud();
    ctx.rerenderPanel();
  }

  // ---------- 面板 ----------
  function heroLine() {
    const st = heroStats(meta(), run());
    return `人物 ${st.lv} 级 · 血 ${Math.round(st.hp)}/${Math.round(st.maxHp)} · 攻 ${Math.round(st.atk)} · 防 ${Math.round(st.def)} · ${st.weapon.name} / ${st.coat.name}`;
  }
  function healItems() {
    const s = meta().stash || {};
    return CONSUMABLES.filter((c) => (c.heal || c.adrenaline) && s[c.id] > 0).sort((a, b) => (a.heal || 0) - (b.heal || 0));
  }
  function renderPanel() {
    const j = ctx.getJourney();
    const e = j?.encounter;
    // 逛路边摊时货架要多占一点位置：给 body 打个标记，CSS 据此把 3D 画面收矮
    document.body.classList.toggle('enc-shop', !!(e && e.kind === 'shop' && e.browsing && e.stage !== 'result'));
    if (!e) return false;
    const r = run(); const m = meta();
    let html = '';
    const wm = worldMode();
    if (wm && e.stage === 'fight') {
      // 打架：操作都在画面里（点怪攻击、滑动闪避、点车回车），底部只留血量、大招、药、托管
      const f = e.fight;
      const items = healItems().slice(0, 2);
      html = `
        <div class="foot-panel wm-compact">
          <div class="wm-fight-row">
            <button class="foot-btn skill" data-foot="skill" style="--cd:${f.hero.skillCd > 0 ? Math.min(1, f.hero.skillCd / (f.hero.skillCdMax || 10)).toFixed(3) : 0}">大招<small>${f.hero.skillCd > 0 ? `${Math.ceil(f.hero.skillCd)} 秒` : '就绪'}</small></button>
            ${items.map((c) => `<button class="foot-btn item" data-item="${c.id}"><span class="fi-name">${c.name}</span><b>×${meta().stash[c.id]}</b></button>`).join('')}
            <button class="foot-btn small ${auto ? 'on' : ''}" data-foot="auto">托管</button>
          </div>
          <div class="wm-hint">点怪物攻击　左右滑动闪避　点自己的车回车</div>
        </div>`;
    } else if (wm && e.stage === 'ask' && e.kind === 'monster') {
      const sm = scaledMonster(r, e.id);
      html = `
        <div class="enc-card wm-compact">
          <div class="enc-head"><div class="enc-title">${sm.name}</div><span class="enc-kind danger">前方拦路</span></div>
          <div class="wm-stats"><span>血量 <b>${sm.hp}</b></span><span>单次伤害 <b>${sm.atk}</b></span><span>出招 <b>${{ single: '单击', double: '连扑两下', sweep: '横扫', spit: '远程吐酸' }[sm.pattern]}</b></span></div>
          <div class="wm-hint">点画面里的怪物下车迎战，或选它旁边的撞过去、绕开</div>
        </div>`;
    } else if (wm && e.stage === 'ask' && e.kind === 'chest' && !e.opening) {
      html = `
        <div class="enc-card wm-compact">
          <div class="enc-head"><div class="enc-title">军用物资箱</div><span class="enc-kind">路边</span></div>
          <div class="wm-hint">点箱子下车打开。这条路上出没过宝箱怪，远处撬开更稳妥，但普通物资可能损坏。</div>
        </div>`;
    } else if (wm && e.stage === 'ask' && e.kind === 'shop' && !e.browsing) {
      html = `
        <div class="enc-card wm-compact">
          <div class="enc-head"><div class="enc-title">${e.visit.name}</div><span class="enc-kind">路边摊</span></div>
          <div class="wm-hint">${e.visit.desc}</div>
        </div>`;
    } else if (e.stage === 'fight') {
      const f = e.fight;
      const items = healItems().slice(0, 3);
      html = `
        <div class="foot-panel">
          <div class="foot-tip">画面上<strong>左右滑动</strong>闪避、<strong>轻点</strong>攻击。怪物头上亮起红色警示时立即闪避；蓄力时连续命中可打断，出招后的破绽受到的伤害更高。</div>
          <div class="foot-pad">
            <button class="foot-btn dodge" data-foot="dodgeL"><span class="fk-arrow">${icon('chevL', 20)}</span><span>左闪</span></button>
            <button class="foot-btn attack" data-foot="attack">${icon('blade', 26)}<span>攻击</span></button>
            <button class="foot-btn dodge" data-foot="dodgeR"><span class="fk-arrow">${icon('chevR', 20)}</span><span>右闪</span></button>
          </div>
          <div class="foot-row">
            <button class="foot-btn skill" data-foot="skill" style="--cd:${f.hero.skillCd > 0 ? Math.min(1, f.hero.skillCd / (f.hero.skillCdMax || 10)).toFixed(3) : 0}">${icon('bolt', 16)}<span>大招<small>${f.hero.skillCd > 0 ? `${Math.ceil(f.hero.skillCd)} 秒` : '就绪'}</small></span></button>
            ${items.map((c) => `<button class="foot-btn item" data-item="${c.id}"><span class="fi-name">${c.name}</span><b>${icon('med', 11)}×${m.stash[c.id]}</b></button>`).join('')}
          </div>
          <div class="foot-row sys">
            <button class="foot-btn small ${auto ? 'on' : ''}" data-foot="auto">${icon('auto', 14)} 托管</button>
            <button class="foot-btn small" data-foot="flee">${icon('exit', 14)} 逃回车上</button>
          </div>
        </div>`;
    } else if (e.stage === 'result') {
      html = `
        <div class="enc-card ${e.win ? 'win' : 'lose'}">
          <div class="enc-head">
            <div class="enc-title">${icon(e.win ? 'check' : 'alert', 16)} ${e.win ? '收获' : '失利'}</div>
            <span class="enc-kind ${e.win ? '' : 'danger'}">${e.win ? '战果结算' : '损失结算'}</span>
          </div>
          <p class="enc-text">${e.resultText}</p>
          <div class="enc-sub">${heroLine()}</div>
          <button class="btn-ignite enc-go" data-enc="go">${icon('route', 15)} ${j.roam ? '回到路上' : '继续赶路'}</button>
        </div>`;
    } else if (e.kind === 'monster') {
      const sm = scaledMonster(r, e.id);
      const st = heroStats(m, r);
      const cst = computeVehicleStats(r, m);
      const two = ['bicycle', 'ebike'].includes(r.carId);
      const ramEasy = !two && cst.combatPower >= (sm.hp / 4) * 1.1;
      html = `
        <div class="enc-card">
          <div class="enc-head">
            <div class="enc-title">${icon('alert', 16)} ${sm.name}</div>
            <span class="enc-kind danger">前方拦路</span>
          </div>
          <div class="enc-spec">
            <span>血量<b class="red">${sm.hp}</b></span>
            <span>单次伤害<b>${sm.atk}</b></span>
            <span>出招<b class="txt">${{ single: '单击', double: '连扑两下', sweep: '横扫', spit: '远程吐酸' }[sm.pattern]}</b></span>
          </div>
          ${{ sweep: '<div class="enc-sub">横扫范围大，闪避时机要更准。</div>', spit: '<div class="enc-sub">酸液飞到身前再闪避。</div>' }[sm.pattern] || ''}
          <div class="enc-sub">${heroLine()}</div>
          <div class="enc-actions">
            <button class="btn-ignite" data-enc="fight"><span>${icon('blade', 16)} 下车迎战</span><small>获胜可得全部战利品与人物经验</small></button>
            <div class="enc-alt">
              <button class="btn-secondary" data-enc="autofight"><span>${icon('auto', 14)} 托管</span><small>自动作战</small></button>
              <button class="btn-secondary" data-enc="ram"><span>${icon('truck', 14)} 撞过去</span><small>${two ? '撞不死，伤更重' : ramEasy ? '撞死，战利品减半' : '撞不死，掉车甲'}</small></button>
              <button class="btn-secondary" data-enc="avoid"><span>${icon('route', 14)} 绕开</span><small>多耗约 4L 柴油</small></button>
            </div>
          </div>
        </div>`;
    } else if (e.kind === 'chest') {
      html = `
        <div class="enc-card">
          <div class="enc-head">
            <div class="enc-title">${icon('crate', 16)} 军用物资箱</div>
            <span class="enc-kind">路边</span>
          </div>
          <p class="enc-text">${e.opening ? '正在撬开……' : '看上去是普通的物资箱，但这条路上出没过宝箱怪。'}</p>
          ${e.opening ? '' : `<div class="enc-actions">
            <button class="btn-ignite" data-enc="open"><span>${icon('crate', 16)} 下车打开</span><small>若是宝箱怪，会被它先手攻击</small></button>
            <div class="enc-alt" style="--n:2">
              <button class="btn-secondary" data-enc="probe"><span>${icon('wrench', 14)} 远处撬开</span><small>宝箱怪可先手偷袭；普通物资可能损坏</small></button>
              <button class="btn-secondary" data-enc="skip"><span>${icon('route', 14)} 不理会</span><small>直接继续赶路</small></button>
            </div>
          </div>`}
        </div>`;
    } else if (e.kind === 'shop') {
      const v = e.visit;
      if (!e.browsing) {
        html = `
          <div class="enc-card">
            <div class="enc-head">
              <div class="enc-title">${icon('shop', 16)} ${v.name}</div>
              <span class="enc-kind">路边摊</span>
            </div>
            <p class="enc-text">${v.desc}</p>
            <div class="enc-actions">
              <button class="btn-ignite" data-enc="browse"><span>${icon('shop', 16)} 停车进店</span></button>
              <button class="btn-secondary" data-enc="skip">${icon('route', 14)} 不停车</button>
            </div>
          </div>`;
      } else {
        const wallet = ['scrap', 'goldLoot', 'bioCrystals', 'techChips'].map((c) => `<span>${currencyName(c)}<b>${r[c] || 0}</b></span>`).join('');
        html = `
          <div class="enc-card shop">
            <div class="enc-head">
              <div class="enc-title">${icon('shop', 16)} ${v.name}</div>
              <span class="enc-kind">货架</span>
            </div>
            <div class="shop-wallet">${wallet}<span>物资券<b>${m.tickets}</b></span></div>
            <div class="shop-offers">
              ${v.offers.map((o, i) => `
                <div class="shop-offer ${o.sold ? 'sold' : ''}" style="--rar:${RARITY_COLOR[o.rarity] || '#a3adbb'}">
                  <div class="so-main"><strong>${o.label}</strong><span>${o.desc || ''}</span></div>
                  <button class="mini-btn" data-buy="${i}" ${o.sold || (r[o.currency] || 0) < o.price ? 'disabled' : ''}>${o.sold ? '已买' : `${o.price} ${currencyName(o.currency)}`}</button>
                </div>`).join('')}
            </div>
            <button class="btn-ignite enc-go" data-enc="go">${icon('route', 15)} 离开，继续赶路</button>
          </div>`;
      }
    }
    elTerminal.innerHTML = html;
    bindPanel();
    return true;
  }
  function bindPanel() {
    const j = ctx.getJourney();
    const e = j?.encounter;
    elTerminal.querySelectorAll('[data-foot]').forEach((b) => {
      const k = b.dataset.foot;
      const press = (ev) => {
        ev.preventDefault();
        if (k === 'auto') { auto = !auto; syncAutoBtn(); SFX.click(); return; }
        if (k === 'flee') { fleeFight(); return; }
        act(k);
      };
      b.addEventListener('pointerdown', press);
    });
    elTerminal.querySelectorAll('[data-item]').forEach((b) => {
      b.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        const f = fightOf();
        if (!f) return;
        const r2 = footFightUseItem(run(), meta(), f, b.dataset.item);
        if (!r2.ok) ctx.toast(r2.msg);
        else { SFX.click(); ctx.rerenderPanel(); }
      });
    });
    elTerminal.querySelectorAll('[data-enc]').forEach((b) => {
      b.onclick = () => doEnc(b.dataset.enc);
    });
    elTerminal.querySelectorAll('[data-buy]').forEach((b) => {
      b.onclick = () => {
        const r2 = buyShopOffer(run(), meta(), e.visit, Number(b.dataset.buy));
        ctx.toast(r2.msg);
        if (r2.ok) { SFX.crateOpen?.('blue'); ctx.persist(); ctx.rerenderHud(); ctx.rerenderPanel(); }
      };
    });
  }
  // 遭遇里的一个选择（底部按钮和画面里的标签都走这里）
  function doEnc(k) {
        const j = ctx.getJourney();
        const e = j?.encounter;
        if (!e) return;
        if (e.busy && e.stage !== 'result') return; // 已经点了一个选项（比如开箱后宝箱怪正要扑出来），别的按钮不再响应；结算出来后「继续赶路」照常能点
        SFX.click();
        if (world) { world.key = ''; world.el.innerHTML = ''; world.target = null; }
        if (k === 'go' || k === 'skip') { resume(); return; }
        if (k === 'fight') { startFight(e.id); return; }
        if (k === 'autofight') { startFight(e.id); auto = true; syncAutoBtn(); return; }
        if (k === 'ram') {
          const r2 = ramRoadMonster(run(), meta(), e.id);
          renderer.ram?.();
          e.stage = 'result'; e.resultText = r2.text; e.win = r2.kill;
          renderer.setEncounter(null);
          ctx.persist(); ctx.rerenderHud(); ctx.rerenderPanel();
          return;
        }
        if (k === 'avoid') {
          const r2 = avoidRoadMonster(run());
          e.stage = 'result'; e.resultText = r2.text; e.win = true;
          renderer.setEncounter(null);
          ctx.persist(); ctx.rerenderHud(); ctx.rerenderPanel();
          return;
        }
        if (k === 'open' || k === 'probe') { e.busy = true; elTerminal.querySelectorAll('[data-enc]').forEach((x) => { x.disabled = true; }); openChest(k === 'probe'); return; }
        if (k === 'browse') {
          e.browsing = true;
          renderer.setEncounter({ kind: 'shop', prop: e.visit.prop, merchant: e.visit.merchant, browsing: true });
          ctx.rerenderPanel();
        }
  }

  // ---------- 「人物」页 ----------
  let heroSub = 'gear';
  function renderHeroTab() {
    const r = run(); const m = meta();
    ensureHeroMeta(m);
    const st = heroStats(m, r);
    const h = m.hero;
    const need = heroXpNeed(h.lv);
    const comfort = r ? comfortBonus(r, m) : { warm: 0 };
    const subs = [['gear', '武器外衣'], ['bed', '车里床被'], ['bag', '背包吃食'], ['cars', '载具碎片']];
    let body = '';
    if (heroSub === 'gear') {
      const card = (kind, d, owned, star, on) => `
        <button class="gear-card ${on ? 'on' : ''} ${owned ? '' : 'locked'}" data-equip="${kind}:${d.id}" ${owned ? '' : 'disabled'} style="--rar:${RARITY_COLOR[d.rarity]}">
          <strong>${d.name}</strong><span>${owned ? `${'★'.repeat(star)}${'☆'.repeat(5 - star)}` : '未获得'}</span>
          <small>${kind === 'weapon' ? `攻 +${d.atk}` : `血 +${d.hp} · 防 +${d.def} · 车里 +${d.warm}℃`}</small>
        </button>`;
      body = `
        <div class="section-label"><span>武器（人物下车打怪用）</span><span>装备中：${st.weapon.name}</span></div>
        <div class="gear-grid">${HERO_WEAPONS.map((w) => card('weapon', w, !!h.weapons[w.id], h.weapons[w.id] || 0, h.weapon === w.id)).join('')}</div>
        <div class="section-label"><span>防寒外衣（也让车里更暖）</span><span>装备中：${st.coat.name}</span></div>
        <div class="gear-grid">${HERO_COATS.map((c) => card('coat', c, !!h.coats[c.id], h.coats[c.id] || 0, h.coat === c.id)).join('')}</div>`;
    } else if (heroSub === 'bed') {
      const slots = r ? beddingSlots(r) : 3;
      const owned = BEDDING.filter((b) => m.bedding[b.id] > 0);
      body = `
        <div class="section-label"><span>车里铺得下 ${slots} 件</span><span>保暖 +${comfort.warm}℃ / 上限 14℃</span></div>
        ${owned.length ? `<div class="gear-grid">${owned.map((b) => `
          <button class="gear-card ${m.beddingLaid.includes(b.id) ? 'on' : ''}" data-bed="${b.id}" style="--rar:${RARITY_COLOR[b.rarity]}">
            <strong>${b.name}${m.bedding[b.id] > 1 ? ` ×${m.bedding[b.id]}` : ''}</strong><span>${m.beddingLaid.includes(b.id) ? '已铺在车里' : '点一下铺进车里'}</span><small>${b.desc}</small>
          </button>`).join('')}</div>` : '<p class="enc-text">还没有寝具。去「物资抽卡」开暖窝寝具箱，或在路边的雪人杂货铺、军需倒爷帐篷买。</p>'}`;
    } else if (heroSub === 'bag') {
      const items = CONSUMABLES.filter((c) => m.stash[c.id] > 0);
      body = `
        <div class="section-label"><span>背包（局外保留）</span><span>${r && r.phase === 'highway' ? '点「吃 / 用」立刻生效' : '上了公路才能吃'}</span></div>
        ${items.length ? `<div class="bag-list">${items.map((c) => `
          <div class="bag-item" style="--rar:${RARITY_COLOR[c.rarity]}">
            <div><strong>${c.name} ×${m.stash[c.id]}</strong><span>${c.desc}</span></div>
            <button class="mini-btn" data-use="${c.id}" ${r && r.phase === 'highway' ? '' : 'disabled'}>${c.cat === 'food' ? '吃' : '用'}</button>
          </div>`).join('')}</div>` : '<p class="enc-text">背包是空的。打怪、开箱子、路边摊、生活补给箱都能弄到吃的和药。</p>'}`;
    } else {
      body = `
        <div class="section-label"><span>车型升星碎片</span><span>每星战力与车甲上限 +6%</span></div>
        <div class="radio-feed" style="margin-bottom:4px">像素特色车集齐 ${PIXEL_CAR_UNLOCK_SHARDS} 片碎片后解锁。</div>
        <div class="bag-list">${VEHICLE_CATALOG.map((c) => {
          const px = PIXEL_IDS.includes(c.id);
          const star = m.carStars[c.id] || 0;
          const sh = m.carShards[c.id] || 0;
          const unlocked = (m.unlockedCars || []).includes(c.id) || c.unlockType === 'free';
          const prog = px && !unlocked ? `${sh}/${PIXEL_CAR_UNLOCK_SHARDS} 片解锁` : star >= CAR_STAR_MAX ? '满星' : `${sh}/${carShardsNeed(star)} 片升下一星`;
          return `<div class="bag-item" style="--rar:${px ? '#f472b6' : '#6b7583'}"><div><strong>${c.shortName} ${'★'.repeat(star)}</strong><span>${prog}</span></div></div>`;
        }).join('')}</div>`;
    }
    elTerminal.innerHTML = `
      <div class="hero-sheet">
        <div class="hero-head">
          <div><div class="hero-lv">人物 <b>${h.lv}</b> 级</div><div class="hero-xp"><i style="width:${Math.min(100, h.xp / need * 100)}%"></i></div><small>经验 ${h.xp}/${need} · 交战 ${h.fights} 场 · 胜 ${h.wins} 场</small></div>
          <div class="hero-stats">
            <span>血 <b>${Math.round(st.maxHp)}</b></span><span>攻 <b>${Math.round(st.atk)}</b></span><span>防 <b>${Math.round(st.def)}</b></span><span>暴击 <b>${Math.round(st.crit * 100)}%</b></span>
          </div>
        </div>
        <div class="perk-row">${HERO_PERKS.map((p) => `<span class="perk ${h.lv >= p.lv ? 'on' : ''}" title="${p.desc}"><b>${p.lv} 级 · ${p.name}</b><small>${p.desc}</small></span>`).join('')}</div>
        <div class="rank-tabs">${subs.map(([id, n]) => `<button class="rank-tab ${heroSub === id ? 'active' : ''}" data-herosub="${id}">${n}</button>`).join('')}</div>
        ${body}
      </div>`;
    elTerminal.querySelectorAll('[data-herosub]').forEach((b) => { b.onclick = () => { SFX.click(); heroSub = b.dataset.herosub; renderHeroTab(); }; });
    elTerminal.querySelectorAll('[data-equip]').forEach((b) => {
      b.onclick = () => {
        const [kind, id] = b.dataset.equip.split(':');
        const r2 = equipHeroGear(meta(), kind, id);
        ctx.toast(r2.msg); SFX.click(); ctx.persist(); ctx.rerenderHud(); renderHeroTab();
      };
    });
    elTerminal.querySelectorAll('[data-bed]').forEach((b) => {
      b.onclick = () => {
        if (!run()) { ctx.toast('开一局之后才能往车里铺'); return; }
        const r2 = layBedding(meta(), run(), b.dataset.bed);
        ctx.toast(r2.msg); SFX.click(); ctx.persist(); ctx.rerenderHud(); renderHeroTab();
      };
    });
    elTerminal.querySelectorAll('[data-use]').forEach((b) => {
      b.onclick = () => {
        const r2 = useConsumable(run(), meta(), b.dataset.use);
        ctx.toast(r2.msg); if (r2.ok) SFX.crateOpen?.('blue');
        ctx.persist(); ctx.rerenderHud(); renderHeroTab();
      };
    });
  }

  // ---------- 四个物资箱 ----------
  function renderSupplyGacha(poolId, results) {
    const m = meta();
    ensureHeroMeta(m);
    const pool = SUPPLY_POOLS[poolId];
    const pity = m.supplyPity[poolId] || { p: 0, g: 0 };
    return `
      <div class="crate-stage">
        <div class="event-speaker">${pool.subtitle}</div>
        <div class="supply-ticket">物资券 <strong>${m.tickets}</strong> 张 · 距保底传说还差 <strong>${Math.max(1, pool.hardGold - pity.g)}</strong> 抽</div>
        <div class="start-actions">
          <button class="btn-secondary" data-supply="1" style="flex:1">开启 1 次 · 1 张</button>
          <button class="btn-ignite" data-supply="10" style="flex:1">${icon('bolt', 14)} 十连开启 · 10 张</button>
        </div>
        <div class="rate-table" style="margin-top:8px">
          ${['red', 'gold', 'purple', 'blue'].map((k) => `${RARITY_NAME[k]} ${(pool.rates[k] * 100).toFixed(1)}%`).join(' · ')}<br/>
          每 ${pool.softPurple} 抽必出史诗及以上；每 ${pool.hardGold} 抽必出传说或神话。物资券来源：每一局结算、打怪、开箱子、雾中当铺。
        </div>
        ${results && results.length ? `<div class="supply-results">${results.map((x) => `
          <div class="supply-res" style="--rar:${RARITY_COLOR[x.rarity]}"><strong>${RARITY_NAME[x.rarity]} · ${x.name}</strong><span>${x.detail || ''}</span></div>`).join('')}</div>` : ''}
      </div>`;
  }
  function bindSupplyGacha(poolId, rerender) {
    elTerminal.querySelectorAll('[data-supply]').forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.supply);
        const r2 = rollSupplyPool(meta(), poolId, n, { run: run() });
        if (!r2.ok) { ctx.toast(r2.msg); return; }
        const best = r2.results.reduce((a, x) => (['blue', 'purple', 'gold', 'red'].indexOf(x.rarity) > ['blue', 'purple', 'gold', 'red'].indexOf(a) ? x.rarity : a), 'blue');
        SFX.crateOpen?.(best); haptic(best === 'gold' || best === 'red' ? 'heavy' : 'medium');
        ctx.persist(); ctx.rerenderHud();
        rerender(r2.results);
      };
    });
  }

  // 停车下车走动时：点了附近游荡的怪 / 开出了宝箱怪，用路上同一套下车打怪
  function startRoamFight(monsterId, opts = {}) {
    const j = ctx.getJourney();
    if (!j || !j.roam) return;
    const sm = scaledMonster(run(), monsterId);
    j.encounter = { kind: opts.fromChest ? 'chest' : 'monster', id: monsterId, stage: 'ask', model: sm.model, name: sm.name, roam: true, origin: opts.origin || null };
    startFight(monsterId, opts);
  }
  return {
    startRoamFight,
    schedule, maybeTrigger, tick, renderPanel, isActive: () => !!ctx.getJourney()?.encounter, resume,
    renderHeroTab, renderSupplyGacha, bindSupplyGacha, hideHud: () => { document.body.classList.remove('enc-shop'); updateHud(null); },
    instantResolveRemaining(j) {
      // 直接冲抵 / 自动驾驶时跳过剩下的遭遇
      j.encounters = [];
    },
  };
}

/** 机器人/测试用：不走画面，直接把一段路的遭遇按「会玩的人」的选择结算掉 */
export function botResolveLeg(run, meta, rnd = Math.random, { skill = 0.6, fight = true } = {}) {
  const encs = rollLegEncounters(run, meta, rnd);
  const out = [];
  for (const e of encs) {
    if (e.kind === 'monster') {
      if (!fight) { out.push(avoidRoadMonster(run).text); continue; }
      const f = autoResolveFootFight(run, meta, e.id, { skill, rnd });
      out.push(settleFootFight(run, meta, f, rnd).text);
    } else if (e.kind === 'chest') {
      const r = openRoadChest(run, meta, { probe: true, rnd });
      if (r.mimic) {
        const f = autoResolveFootFight(run, meta, 'rm_mimic', { skill, rnd, sneak: true, fromChest: true });
        out.push(settleFootFight(run, meta, f, rnd).text);
      } else out.push(r.text);
    }
  }
  return out;
}

export { itemDef };
