// 《这车我改定了 · 极寒前七天》v3.0 深度扩展主控制器
// 12 品牌车 × 24 分支进化 × 12 T3 终极核心 × 4 大怪物谱系 × 5 大末日废土商店 × 零 Emoji 工业 SVG 战术 UI

import {
  SCENE_ASSETS,
  VEHICLE_CATEGORIES,
  DRIVING_STANCES,
  CASH_OUT_OPTIONS,
  ORIGINS,
  VEHICLE_CATALOG,
  MONSTER_FACTIONS,
  MONSTER_CATALOG,
  TACTICAL_ITEMS,
  HIGHWAY_SHOPS,
  PREP_MARKETS,
  HEIRLOOM_UPGRADES,
  CREW_CATALOG,
  GOLDEN_FINGERS,
  CHASSIS_UPGRADES,
  TRAILER_CATALOG,
  TRAILER_SYNERGIES,
  DISASTER_TIMELINE,
  MILEAGE_PASS,
  LEADERBOARD_NPCS,
  ACHIEVEMENTS,
  ENDINGS_CATALOG,
  GACHA_POOLS,
  RARITY_META,
  ASCENSION_TIERS,
  WASTELAND_FACTIONS,
  TECH_TREE,
  STORY_ARCS_META,
  CRAFT_RECIPES,
  ROGUELITE_RELICS,
  RUN_BOUNTIES_DEF,
} from './data/catalog.js?v=70';
import {
  TARGET_SANCTUARY_KM,
  normalizeMeta,
  serializeRun,
  deserializeRun,
  getAscensionConfig,
  getTechLevel,
  upgradeTechNode,
  getDailyHuntLimit,
  getMonsterMasteryBonus,
  getScaledEnemyPower,
  getHighwayOfferCost,
  enterEndlessMode,
  getPrepNews,
  getVehicleDisplay,
  getCarPrice,
  getShopDiscount,
  getStartingTotalCash,
  upgradeHeirloom,
  claimMileagePass,
  createNewRun,
  abandonRunSafely,
  getStarterCar,
  talkToCrew,
  giftCrew,
  setDrivingStance,
  getEvolutionStatus,
  getT3Status,
  evolveVehicle,
  upgradeVehicleT3,
  computeVehicleStats,
  getFactionCounterInfo,
  getWinChancePreview,
  armTacticalItem,
  useNanoRepairKit,
  getZoneMonsters,
  startMonsterHunt,
  buyHighwayShopOffer,
  craftTacticalRecipe,
  getWeatherDef,
  getVehicleUltimate,
  chooseRelic,
  claimRunBounty,
  getTodayFlashDeal,
  buyPrepFlashDeal,
  doPrepHustle,
  getPrepReadiness,
  challengeLeaderboardNpc,
  settleGrudge,
  buyPrepMarketItem,
  buyOrUpgradeVehicle,
  executeCashOut,
  depositCashToVault,
  doPrepAction,
  addExtraPrepHours,
  installChassisUpgrade,
  attachTrailer,
  moveTrailerOrder,
  driveForward,
  generateRouteChoices,
  chooseRouteNode,
  executeCombatTurn,
  autoResolveCombat,
  scavengeStop,
  campRepair,
  chooseEventOption,
  reviveRun,
  doubleEndingRewards,
  rollGacha,
} from './engine/gameEngine.js?v=70';
import {
  MONETIZATION_MODES,
  initPlatform,
  getMonetizationMode,
  setMonetizationMode,
  hasMonthCard,
  activateMonthCard,
  getSettings,
  updateSettings,
  clearAllSaves,
  saveJson,
  loadJson,
  removeKey,
  haptic,
  requestRewardedAction,
} from './platform/platformBridge.js?v=70';
import { createVehicleRenderer } from './ui/vehicleCanvas.js?v=70';
import { SFX, isMuted, setMuted, setVolume } from './ui/sfx.js?v=70';
import { icon } from './ui/icons.js?v=70';

initPlatform();

const META_KEY = 'meta_v50';
const ACTIVE_RUN_KEY = 'active_run_v50';

// 兼容老存档平滑迁移
let meta = normalizeMeta(loadJson(META_KEY, null) || loadJson('meta_v40', null) || loadJson('meta_v30', null) || loadJson('meta_v20', null));
let savedActiveRun = deserializeRun(loadJson(ACTIVE_RUN_KEY, null) || loadJson('active_run_v40', null));
let run = null;
let userSettings = getSettings();

let startScreenMode = 'cover'; // 'cover' | 'wizard'
let wizardStep = 1;            // 1 | 2 | 3
let showCombatItems = false;

let activeTab = 'terminal';    // 'terminal' | 'train' | 'social' | 'gacha' | 'blackbox'
let activeMarketId = 'supermarket';
let hwSubTab = 'drive';        // 'drive' | 'shops' | 'hunt'
let activeHwShopId = 'shop_arms';
let socialSubTab = 'factions'; // 'factions' | 'crew' | 'rank' | 'grudge'
let bbSubTab = 'vault';        // 'vault' | 'tech' | 'codex' | 'bestiary' | 'intel'
let activeGachaPool = 'supply';
let viewportMode = 'car';      // 'car' | 'zone'
let carFilterCat = 'all';      // 'all' | 'entry' | 'offroad' | 'luxury' | 'heavy'
let dealerFilterCat = 'all';
let lastGachaDrops = [];
let showRateTable = false;

let selectedOrigin = 'worker';
let selectedFinger = 'space';
let selectedCar = 'wuling';
let selectedAscension = 0;

const elBrand = document.getElementById('brandPill');
const elStart = document.getElementById('startView');
const elCockpit = document.getElementById('cockpitView');
const elHud = document.getElementById('hudBar');
const elTerminal = document.getElementById('terminalBody');
const elTabs = document.getElementById('bottomTabs');
const elModal = document.getElementById('modalLayer');
const elToast = document.getElementById('toast');
const elViewportArtImg = document.getElementById('viewportArtImg');
const elViewportTopLeft = document.getElementById('viewportTopLeft');
const elViewportBadges = document.getElementById('viewportBadges');
const btnToggleView = document.getElementById('btnToggleView');
const btnHome = document.getElementById('btnHome');
const btnGuide = document.getElementById('btnGuide');
const btnSettings = document.getElementById('btnSettings');

elBrand.innerHTML = `${icon('truck', 16)} <span>这车我改定了</span> <span class="brand-badge">v7.0</span>`;
btnHome.innerHTML = `${icon('home', 15)} <span>封面</span>`;
btnGuide.innerHTML = `${icon('guide', 16)}`;
btnSettings.innerHTML = `${icon('settings', 16)}`;

function applySettings() {
  userSettings = getSettings();
  setMuted(!!userSettings.muted);
  setVolume(typeof userSettings.volume === 'number' ? userSettings.volume : 0.75);
  document.body.classList.toggle('font-large', userSettings.fontScale === 'large');
}
applySettings();

const renderer = createVehicleRenderer(document.getElementById('vehicleCanvas'));

let toastTimer = null;
function showToast(msg) {
  elToast.textContent = msg;
  elToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.add('hidden'), 2800);
}

function persistState() {
  saveJson(META_KEY, meta);
  if (run && run.phase !== 'ended') {
    const ser = serializeRun(run);
    saveJson(ACTIVE_RUN_KEY, ser);
    savedActiveRun = deserializeRun(ser);
  } else if (run && run.phase === 'ended') {
    removeKey(ACTIVE_RUN_KEY);
    savedActiveRun = null;
  }
}

function updateTopBar() {
  btnHome.classList.toggle('hidden', !run && startScreenMode === 'cover');
}

btnHome.addEventListener('click', () => {
  SFX.click();
  if (run && run.phase !== 'ended') {
    persistState();
    showToast('已自动保存本世进度，可在封面随时继续驾驶');
  }
  run = null;
  startScreenMode = 'cover';
  renderer.setState(null, meta);
  render();
});
btnGuide.addEventListener('click', () => { SFX.click(); openGuideModal(); });
btnSettings.addEventListener('click', () => { SFX.click(); openSettingsModal(); });
elModal.addEventListener('click', (e) => {
  if (e.target === elModal && (!run || run.phase !== 'ended') && !document.getElementById('adCancel')) {
    elModal.classList.add('hidden');
  }
});
btnToggleView.addEventListener('click', () => {
  SFX.click();
  viewportMode = viewportMode === 'car' ? 'zone' : 'car';
  renderViewportArt();
});

function openSimulatedAdModal({ reason, onComplete }) {
  let sec = 3;
  elModal.classList.remove('hidden');
  const draw = () => {
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="event-speaker">REWARDED VIDEO // 本地 3 秒速播预览</div>
        <h3 class="modal-title">${reason}</h3>
        <p class="event-text">上线 TapTap H5 或海外 App Store 时此处拉起原生激励视频；开通海外「免广告月卡」后全部奖励免看直领。</p>
        <div style="text-align:center;font-family:var(--font-mono);font-size:19px;color:var(--amber-hi);margin:10px 0;">
          ${sec > 0 ? `奖励倒计时：${sec}s` : '观看完成，可领取奖励'}
        </div>
        <div class="start-actions">
          <button id="adCancel" class="btn-secondary">关闭</button>
          <button id="adClaim" class="btn-ignite" ${sec > 0 ? 'disabled' : ''}>${sec > 0 ? '请稍候…' : '领取奖励'}</button>
        </div>
      </div>
    `;
    document.getElementById('adCancel').onclick = () => { clearInterval(iv); elModal.classList.add('hidden'); };
    if (sec <= 0) {
      document.getElementById('adClaim').onclick = () => {
        elModal.classList.add('hidden');
        SFX.crateOpen('gold');
        onComplete();
        persistState();
        render();
      };
    }
  };
  draw();
  const iv = setInterval(() => { sec -= 1; if (sec <= 0) clearInterval(iv); draw(); }, 1000);
}

function triggerReward(reason, callback) {
  requestRewardedAction({
    reason,
    onShowModal: openSimulatedAdModal,
    onReward: (info) => {
      callback(info);
      if (info.skippedByMonthCard) showToast('免广告月卡生效：已直接领取奖励');
      persistState();
      render();
    },
  });
}

function openHeirloomModal() {
  elModal.classList.remove('hidden');
  const draw = () => {
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="event-speaker">REINCARNATION ARCHIVE // 跨世永久传承</div>
        <h3 class="modal-title">轮回遗产库（剩余轮回点：${meta.reincarnationPts || 0}）</h3>
        <div class="radio-feed" style="margin-bottom:10px">
          跨世暗账当前可用余额：<strong style="color:#fde68a">¥${(meta.vaultCash || 0).toLocaleString()}</strong><br/>
          每世结算继承金与托管信托均自动汇入于此，逐步解锁 12 款品牌神车直至 <strong>兰博超跑 (¥36万)</strong>、<strong>乌尼莫克 (¥62万)</strong> 与 <strong>卡特彼勒矿山巨兽 (¥98万)</strong>！
        </div>
        <div class="option-list" style="margin-bottom:12px">
          ${HEIRLOOM_UPGRADES.map((hl) => {
            const cur = meta.heirlooms[hl.id] || 0;
            const cost = hl.baseCost + cur * 2;
            const maxed = cur >= hl.maxLv;
            return `
              <div class="list-card">
                <div class="list-card-info">
                  <div class="list-card-title">${hl.name} <span class="pick-tag">Lv.${cur}/${hl.maxLv}</span></div>
                  <div class="list-card-desc">${hl.desc}</div>
                </div>
                <button class="small-action-btn" data-hl-up="${hl.id}" ${maxed || (meta.reincarnationPts || 0) < cost ? 'disabled' : ''}>
                  ${maxed ? '已满级' : `升级 · ${cost}点`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <button id="btnCloseHl" class="btn-ignite" style="width:100%">返回</button>
      </div>
    `;
    elModal.querySelectorAll('[data-hl-up]').forEach((b) => {
      b.onclick = () => {
        const res = upgradeHeirloom(meta, b.dataset.hlUp);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold');
        showToast(res.msg);
        saveJson(META_KEY, meta);
        draw();
        if (!run) renderStartView();
      };
    });
    document.getElementById('btnCloseHl').onclick = () => elModal.classList.add('hidden');
  };
  draw();
}

function openTechTreeModal() {
  elModal.classList.remove('hidden');
  const branchNames = { chassis: '重工底盘系', trade: '商贸外交系', tactics: '末日战术系' };
  const draw = () => {
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="event-speaker">BLUEPRINT RESEARCH // 跨世蓝图科技树（12项）</div>
        <h3 class="modal-title">跨世蓝图研发（剩余蓝图积分：${meta.blueprintPts || 0}）</h3>
        <div class="radio-feed" style="margin-bottom:9px">
          通关赤道方舟、征服高阶灾变难度（0→10级）、击败无尽极夜环带霸主与达成故事链成就均可获得海量蓝图积分！
        </div>
        ${['chassis', 'trade', 'tactics'].map((br) => `
          <div class="section-label" style="margin-top:4px"><span>${branchNames[br]}</span><span>Lv.1→Lv.5</span></div>
          <div class="option-list" style="margin-bottom:8px">
            ${TECH_TREE.filter((t) => t.branch === br).map((node) => {
              const cur = getTechLevel(meta, node.id);
              const cost = node.baseCost + cur * 3;
              const maxed = cur >= node.maxLv;
              return `
                <div class="list-card">
                  <div class="list-card-info">
                    <div class="list-card-title">${node.name} <span class="pick-tag">Lv.${cur}/${node.maxLv}</span></div>
                    <div class="list-card-desc">${node.desc}</div>
                  </div>
                  <button class="small-action-btn" data-tc-up="${node.id}" ${maxed || (meta.blueprintPts || 0) < cost ? 'disabled' : ''}>
                    ${maxed ? '已满' : `${cost}分升`}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        `).join('')}
        <button id="btnCloseTc" class="btn-ignite" style="width:100%">返回</button>
      </div>
    `;
    elModal.querySelectorAll('[data-tc-up]').forEach((b) => {
      b.onclick = () => {
        const res = upgradeTechNode(meta, b.dataset.tcUp);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold');
        showToast(res.msg);
        saveJson(META_KEY, meta);
        draw();
        if (!run) renderStartView();
      };
    });
    document.getElementById('btnCloseTc').onclick = () => elModal.classList.add('hidden');
  };
  draw();
}

function openStartGachaModal() {
  elModal.classList.remove('hidden');
  const draw = () => {
    const pool = GACHA_POOLS[activeGachaPool];
    const isBB = activeGachaPool === 'blackbox';
    const keys = isBB ? meta.blackboxKeys : meta.supplyKeys;
    const goldPityLeft = pool.hardPityGold - (isBB ? meta.pity.blackboxGold : meta.pity.supplyGold);
    const crateImg = isBB ? SCENE_ASSETS.crateBlackbox : SCENE_ASSETS.crateMilitary;

    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div class="event-speaker">SUPPLY DROP // 跨世蓝图与金手指补给</div>
        <h3 class="modal-title">${pool.name}（钥匙：${keys}）</h3>
        <div class="action-grid" style="margin-bottom:8px">
          <button class="act-btn ${!isBB ? 'ad-btn' : ''}" id="mPoolSupply">
            <span class="act-title">${icon('crate', 12)} 军用空投箱</span>
            <span class="act-sub">钥匙 ${meta.supplyKeys} 把</span>
          </button>
          <button class="act-btn ${isBB ? 'ad-btn' : ''}" id="mPoolBB">
            <span class="act-title">${icon('lock', 12)} 绝密黑盒</span>
            <span class="act-sub">钥匙 ${meta.blackboxKeys} 把</span>
          </button>
        </div>
        <div class="crate-stage" style="margin-bottom:10px">
          <img id="mCrateArt" class="crate-art-img" src="${crateImg}" alt="${pool.name}" style="width:112px;height:112px" />
          <div style="font-size:11px;color:var(--amber-hi);font-family:var(--font-mono);margin-bottom:8px">
            距保底${isBB ? '红/金品' : '金品'}差 <strong>${Math.max(1, goldPityLeft)}</strong> 抽
          </div>
          <div class="start-actions">
            <button id="mRoll1" class="btn-secondary" style="flex:1">撬 1 次</button>
            <button id="mRoll5" class="btn-ignite" style="flex:1">五连狂撬</button>
          </div>
          ${lastGachaDrops.length > 0 ? `
            <div class="drop-results">
              ${lastGachaDrops.map((d) => {
                const rm = RARITY_META[d.rarity] || RARITY_META.blue;
                return `
                  <div class="drop-item" style="border-color:${rm.color};background:${rm.bg}">
                    <div style="font-size:9.5px;color:${rm.color};font-weight:800">[${rm.label}] ${d.isNew ? 'NEW' : ''}</div>
                    <div style="font-size:11.5px;font-weight:800;margin:2px 0">${d.name}</div>
                    <div style="font-size:9.5px;color:#e2e8f0;line-height:1.3">${d.detail}</div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
        <button id="btnCloseStartGacha" class="btn-secondary" style="width:100%">返回开局选车</button>
      </div>
    `;
    document.getElementById('mPoolSupply').onclick = () => { SFX.click(); activeGachaPool = 'supply'; draw(); };
    document.getElementById('mPoolBB').onclick = () => { SFX.click(); activeGachaPool = 'blackbox'; draw(); };
    const doModalRoll = (n) => {
      const res = rollGacha(meta, activeGachaPool, n);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      lastGachaDrops = res.results;
      const best = res.results.find((r) => r.rarity === 'red' || r.rarity === 'gold')?.rarity || 'purple';
      SFX.crateOpen(best);
      haptic(best === 'red' || best === 'gold' ? 'heavy' : 'medium');
      saveJson(META_KEY, meta);
      draw();
      renderStartView();
      const art = document.getElementById('mCrateArt');
      if (art) art.classList.add('shake');
    };
    document.getElementById('mRoll1').onclick = () => doModalRoll(1);
    document.getElementById('mRoll5').onclick = () => doModalRoll(5);
    document.getElementById('btnCloseStartGacha').onclick = () => { elModal.classList.add('hidden'); renderStartView(); };
  };
  draw();
}

// ==========================================
// v5.0 原生 iOS 系统设置抽屉（音效/音量/震动/大字/战斗倍速/自动托管/商业模式/存档导出导入/清空）
// ==========================================
function encodeSaveBundle() {
  const payload = {
    v: 50,
    ts: Date.now(),
    meta,
    activeRun: run && run.phase !== 'ended' ? serializeRun(run) : (savedActiveRun ? serializeRun(savedActiveRun) : null),
  };
  const json = JSON.stringify(payload);
  return btoa(unescape(encodeURIComponent(json)));
}

function importSaveBundle(code) {
  try {
    const raw = decodeURIComponent(escape(atob(code.trim())));
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.meta) return { ok: false, msg: '存档码格式无效' };
    meta = normalizeMeta(parsed.meta);
    saveJson(META_KEY, meta);
    if (parsed.activeRun) {
      saveJson(ACTIVE_RUN_KEY, parsed.activeRun);
      savedActiveRun = deserializeRun(parsed.activeRun);
    } else {
      removeKey(ACTIVE_RUN_KEY);
      savedActiveRun = null;
    }
    run = null;
    startScreenMode = 'cover';
    return { ok: true, msg: `成功导入第 ${meta.runs + 1} 世存档（暗账 ¥${(meta.vaultCash || 0).toLocaleString()}）！` };
  } catch {
    return { ok: false, msg: '解析失败：请确认粘贴了完整的 Base64 存档码' };
  }
}

function openSettingsModal() {
  elModal.classList.remove('hidden');
  let confirmClear = false;
  let exportedCode = '';

  const draw = () => {
    const s = getSettings();
    const mode = getMonetizationMode();
    const volPct = Math.round((typeof s.volume === 'number' ? s.volume : 0.75) * 100);
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div>
            <div class="event-speaker">SYSTEM SETTINGS // iOS 原生游戏设置</div>
            <h3 class="modal-title" style="margin:2px 0 0">游戏设置与存档管理</h3>
          </div>
          <button id="btnCloseSetX" class="ios-icon-btn" aria-label="关闭">${icon('close', 16)}</button>
        </div>

        <div class="setting-group">
          <div class="setting-row">
            <div>
              <div class="setting-label">音效总开关</div>
              <div class="setting-sub">引擎、炮火、开箱与警报音效</div>
            </div>
            <button id="swSound" class="ios-switch ${!s.muted ? 'on' : ''}" aria-label="音效开关"></button>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">主音量（${volPct}%）</div>
              <div class="setting-sub">拖动调节 WebAudio 合成音效响度</div>
            </div>
            <input id="rngVol" class="ios-range" type="range" min="0" max="100" value="${volPct}" />
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">触觉震动反馈</div>
              <div class="setting-sub">出炮、撞击打断与开出红/金品质时震动</div>
            </div>
            <button id="swHaptic" class="ios-switch ${s.haptics ? 'on' : ''}" aria-label="震动开关"></button>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-row">
            <div>
              <div class="setting-label">显示字号</div>
              <div class="setting-sub">大字护眼模式适合手机单手阅读剧情</div>
            </div>
            <div class="seg-ctrl">
              <button class="seg-btn ${s.fontScale !== 'large' ? 'active' : ''}" data-font="normal">标准</button>
              <button class="seg-btn ${s.fontScale === 'large' ? 'active' : ''}" data-font="large">大字护眼</button>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">战斗节奏</div>
              <div class="setting-sub">切换动画与战报反馈速度</div>
            </div>
            <div class="seg-ctrl">
              <button class="seg-btn ${!s.fastMode ? 'active' : ''}" data-fast="0">标准</button>
              <button class="seg-btn ${s.fastMode ? 'active' : ''}" data-fast="1">极速</button>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label">商业化演示模式</div>
              <div class="setting-sub">${mode === MONETIZATION_MODES.HYBRID ? '当前：海外 App Store 混变（含月卡/礼包）' : '当前：TapTap H5 纯广告（零内购）'}</div>
            </div>
            <div class="seg-ctrl">
              <button class="seg-btn ${mode === MONETIZATION_MODES.IAA ? 'active' : ''}" data-mon="iaa">纯广告</button>
              <button class="seg-btn ${mode === MONETIZATION_MODES.HYBRID ? 'active' : ''}" data-mon="hybrid">海外混变</button>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:7px">
            <div style="display:flex;align-items:center;justify-content:space-between">
              <div class="setting-label">${icon('download', 13)} 跨设备存档码导入 / 导出</div>
              <span class="pick-tag">自动保存已开启</span>
            </div>
            <textarea id="txtSaveCode" class="save-code-area" placeholder="点击下方「导出存档码」生成备份，或粘贴别人的存档码后点「导入」…">${exportedCode}</textarea>
            <div style="display:flex;gap:7px">
              <button id="btnExportSave" class="btn-secondary" style="flex:1;min-height:40px">${icon('download', 13)} 导出并复制</button>
              <button id="btnImportSave" class="btn-secondary" style="flex:1;min-height:40px">${icon('upload', 13)} 导入存档码</button>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-label" style="color:#fda4af">清除全部本地存档</div>
              <div class="setting-sub">清空暗账、蓝图、成就与所有轮回记录</div>
            </div>
            <button id="btnClearAll" class="small-action-btn" style="background:rgba(239,68,68,0.2);border-color:#ef4444;color:#fecaca">
              ${confirmClear ? '再次点击确认清空' : '重置存档'}
            </button>
          </div>
        </div>

        <button id="btnCloseSet" class="btn-ignite" style="width:100%;min-height:48px;border-radius:12px">完成并返回</button>
      </div>
    `;

    const close = () => elModal.classList.add('hidden');
    document.getElementById('btnCloseSetX').onclick = close;
    document.getElementById('btnCloseSet').onclick = close;

    document.getElementById('swSound').onclick = () => {
      updateSettings({ muted: !getSettings().muted });
      applySettings();
      if (!isMuted()) SFX.click();
      draw();
    };
    document.getElementById('rngVol').oninput = (e) => {
      const v = Number(e.target.value) / 100;
      updateSettings({ volume: v, muted: v === 0 });
      applySettings();
      draw();
    };
    document.getElementById('swHaptic').onclick = () => {
      updateSettings({ haptics: !getSettings().haptics });
      applySettings();
      SFX.click();
      haptic('light');
      draw();
    };
    elModal.querySelectorAll('[data-font]').forEach((b) => {
      b.onclick = () => {
        SFX.click();
        updateSettings({ fontScale: b.dataset.font });
        applySettings();
        draw();
      };
    });
    elModal.querySelectorAll('[data-fast]').forEach((b) => {
      b.onclick = () => {
        SFX.click();
        updateSettings({ fastMode: b.dataset.fast === '1' });
        applySettings();
        draw();
      };
    });
    elModal.querySelectorAll('[data-mon]').forEach((b) => {
      b.onclick = () => {
        SFX.click();
        setMonetizationMode(b.dataset.mon === 'hybrid' ? MONETIZATION_MODES.HYBRID : MONETIZATION_MODES.IAA);
        showToast(b.dataset.mon === 'hybrid' ? '已切换【海外 App Store 混变】' : '已切换【TapTap 纯广告】');
        draw();
        render();
      };
    });
    document.getElementById('btnExportSave').onclick = () => {
      SFX.click();
      exportedCode = encodeSaveBundle();
      draw();
      const ta = document.getElementById('txtSaveCode');
      if (ta) { ta.select(); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(exportedCode).then(() => showToast('存档码已复制到剪贴板！')).catch(() => showToast('已生成存档码，长按文本框可全选复制'));
      } else {
        showToast('已生成存档码，长按文本框可全选复制');
      }
    };
    document.getElementById('btnImportSave').onclick = () => {
      const val = document.getElementById('txtSaveCode')?.value || '';
      const res = importSaveBundle(val);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold');
      showToast(res.msg);
      elModal.classList.add('hidden');
      render();
    };
    document.getElementById('btnClearAll').onclick = () => {
      if (!confirmClear) {
        SFX.warn();
        confirmClear = true;
        draw();
        return;
      }
      clearAllSaves();
      meta = normalizeMeta(null);
      savedActiveRun = null;
      run = null;
      startScreenMode = 'cover';
      applySettings();
      elModal.classList.add('hidden');
      showToast('已彻底清空本地存档，开启全新第 1 世！');
      render();
    };
  };
  draw();
}

function openGuideModal() {
  elModal.classList.remove('hidden');
  elModal.innerHTML = `
    <div class="modal-box">
      <div class="sheet-handle"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <div>
          <div class="event-speaker">SURVIVAL MANUAL // 极寒列车硬核玩法手册</div>
          <h3 class="modal-title" style="margin:2px 0 0">核心物理逻辑与战术指南</h3>
        </div>
        <button id="btnCloseGuideX" class="ios-icon-btn" aria-label="关闭">${icon('close', 16)}</button>
      </div>

      <div class="guide-card">
        <h4>${icon('clock', 14)} 1. 灾变前 7 天：提车、囤货、合法改装</h4>
        <p>前 168 小时是和平期，货币仍有购买力（但物价逐天恐慌上涨）。务必先在汽修厂加装【驻车柴暖】防冻、在超市囤够口粮与防冻柴油，多余现金可存入【跨世离岸信托】留给下世提兰博超跑与矿山巨兽！</p>
      </div>
      <div class="guide-card">
        <h4>${icon('temp', 14)} 2. 真实失温与货舱载重物理</h4>
        <p>第 8 天骤降至 -42℃，车厢仅自带 +18℃ 基础保暖，裸车上路每天都会严重失温冻伤！同时车辆有真实【货舱载重上限】，超载将导致油耗 +25%、车速下降；每挂 1 节拖挂车厢也会增加牵引油耗。</p>
      </div>
      <div class="guide-card">
        <h4>${icon('shield', 14)} 3. 多回合战术车战：读意图、打断与克制</h4>
        <p>遭遇怪物、高危猎区精英或守关 Boss 时进入多回合车战。紧盯红色【蓄力重击】预告——用【破冰冲撞】可直接打断敌方重击，或切【护盾规避】减伤 65% 并回甲！投掷克制炸弹（如对机甲投 EMP、对变异兽投燃烧弹）可直接清盾并造成弱点暴击。</p>
      </div>
      <div class="guide-card">
        <h4>${icon('map', 14)} 4. 3 选 1 公路分支路线图</h4>
        <p>公路每天可从 3 条路线做战术抉择：高速主干道（极速推进+触发 6 大连贯故事链）、废弃油库（稳健补油铁粮）、高危猎区（1.5 倍晶核/芯片掉率）或避风驿站（回甲暖车）。战区守关 Boss 封锁线不可绕过。</p>
      </div>
      <div class="guide-card">
        <h4>${icon('branch', 14)} 5. T1→T2 双分支 → T3 终极车魂 & 灾变 0-10</h4>
        <p>12 大品牌车进入末日后装满 2 件武装即可在两条专属路线间 2 选 1 进化（24 种构筑），收集晶核与军工芯片可突破 T3 终极核心！通关 1000km 赤道方舟可开启无尽极夜远征，并逐级解锁灾变 1→10 级炼狱与 12 项跨世蓝图科技树。</p>
      </div>

      <div class="guide-card">
        <h4>${icon('bolt', 14)} 6. 12件传奇车魂模组(3选1) × 过载绝技 × 工作台</h4>
        <p>进入第 8 天及每次击破战区 Boss 都可进行【传奇车魂模组 3 选 1】（连射流、嗜血打断流、灼烧融甲流、反伤铁壁流、无限吞噬流等 12 种流派核心）！战斗积攒 100% 过载充能可释放座驾专属大招，工作台可随时手搓弹药与炼油！</p>
      </div>

      <button id="btnCloseGuide" class="btn-ignite" style="width:100%;min-height:48px;border-radius:12px;margin-top:4px">明白了，上车出发</button>
    </div>
  `;
  const close = () => elModal.classList.add('hidden');
  document.getElementById('btnCloseGuideX').onclick = close;
  document.getElementById('btnCloseGuide').onclick = close;
}

function openGaragePreviewModal() {
  elModal.classList.remove('hidden');
  let filter = 'all';
  const draw = () => {
    const list = filter === 'all' ? VEHICLE_CATALOG : VEHICLE_CATALOG.filter((c) => c.category === filter);
    elModal.innerHTML = `
      <div class="modal-box">
        <div class="sheet-handle"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <div>
            <div class="event-speaker">SHOWROOM // 12大品牌车 · 24分支进化 · 12终极T3</div>
            <h3 class="modal-title" style="margin:2px 0 0">末日名车展厅（分支已解锁 ${meta.unlockedBranches?.length || 0}/24）</h3>
          </div>
          <button id="btnCloseGarX" class="ios-icon-btn" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="cat-filter-bar" style="margin-bottom:9px">
          ${VEHICLE_CATEGORIES.map((cat) => `
            <button class="cat-pill ${filter === cat.id ? 'active' : ''}" data-gar-cat="${cat.id}">${cat.label}</button>
          `).join('')}
        </div>
        <div class="choice-grid" style="margin-bottom:12px">
          ${list.map((c) => {
            const hasEvo = meta.evolvedCars.includes(c.id);
            const hasT3 = meta.t3Cars.includes(c.id);
            return `
              <div class="pick-card car-card" style="cursor:default">
                <div class="car-thumb-wrap">
                  <img class="car-thumb" src="${hasEvo ? c.evoImageUrl : c.stockImageUrl}" alt="${c.stockName}" />
                  <span class="car-tier-badge">${c.brand} · ${c.shortName}</span>
                  <span class="car-model-badge">${hasT3 ? 'T3已破' : hasEvo ? 'T2已觉醒' : '原厂'}</span>
                </div>
                <div class="car-card-body">
                  <div class="pick-desc" style="color:#fff;font-weight:800">${c.stockName}</div>
                  <div class="pick-desc">甲${c.maxArmor} · 攻${c.baseAttack} · 货舱${c.maxCargo} · 挂钩${c.maxTrailers}</div>
                  <div class="pick-desc" style="color:#7dd3fc;margin-top:2px">T2：${c.branches.map((b) => b.name).join(' / ')}</div>
                  <div class="pick-foot">¥${c.price.toLocaleString()}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <button id="btnCloseGar" class="btn-ignite" style="width:100%;min-height:46px;border-radius:12px">返回封面</button>
      </div>
    `;
    elModal.querySelectorAll('[data-gar-cat]').forEach((b) => {
      b.onclick = () => { SFX.click(); filter = b.dataset.garCat; draw(); };
    });
    const close = () => elModal.classList.add('hidden');
    document.getElementById('btnCloseGarX').onclick = close;
    document.getElementById('btnCloseGar').onclick = close;
  };
  draw();
}

// ==========================================
// 主渲染入口
// ==========================================
function render() {
  updateTopBar();
  if (!run) {
    elStart.classList.remove('hidden');
    elCockpit.classList.add('hidden');
    renderStartView();
    return;
  }
  elStart.classList.add('hidden');
  elCockpit.classList.remove('hidden');
  renderer.setState(run, meta);
  renderHud();
  renderViewportArt();
  renderTerminalTab();
  renderBottomTabs();
  if (run.phase === 'ended') renderEndingModal();
}

// ==========================================
// v5.0 原生 iOS 全屏主封面 + 3步极速开局向导（告别 3000px 网页长表单！）
// ==========================================
function renderStartView() {
  const cashInfo = getStartingTotalCash(meta, selectedOrigin);
  if (cashInfo.total < getCarPrice(selectedCar, selectedOrigin, meta, 168)) selectedCar = 'wuling';
  if (selectedAscension > (meta.maxAscensionUnlocked || 0)) selectedAscension = meta.maxAscensionUnlocked || 0;

  if (startScreenMode === 'cover') {
    const rDisp = savedActiveRun ? getVehicleDisplay(savedActiveRun) : null;
    const resumeSub = savedActiveRun
      ? (savedActiveRun.phase === 'prep'
          ? `灾变前七天 · 剩余 ${savedActiveRun.hoursLeft}h · ¥${savedActiveRun.cash.toLocaleString()}`
          : `极寒公路 · 第 ${savedActiveRun.day} 天 · ${savedActiveRun.km}/${TARGET_SANCTUARY_KM}km`)
      : '';

    elStart.innerHTML = `
      <div class="home-cover" style="background-image:url('${SCENE_ASSETS.highwayBlizzard}')">
        <div class="home-currency-bar">
          <span class="glass-pill">${icon('route', 12)} 第 ${meta.runs + 1} 世 · 最远 ${meta.bestKm}km</span>
          <span class="glass-pill gold">${icon('vault', 12)} 暗账 ¥${(meta.vaultCash || 0).toLocaleString()}</span>
          <span class="glass-pill">${icon('chip', 12)} 蓝图 ${meta.blueprintPts || 0}</span>
          <span class="glass-pill">${icon('flame', 12)} 灾变 ${meta.maxAscensionUnlocked || 0}/10</span>
        </div>

        <div class="home-center">
          <div class="home-kicker">${icon('bolt', 12)} 零下六十度 · 陆地公路列车求生</div>
          <h1 class="home-title">这车我改定了</h1>
          <div class="home-sub">极寒倒计时 168 小时 · 12 品牌双分支进化 · 多回合战术车战 · 6 大因果故事链</div>

          ${savedActiveRun ? `
            <div class="home-resume-pill">
              <div>
                <div style="font-size:12px;font-weight:900;color:#7dd3fc">${icon('truck', 12)} 存档：第 ${savedActiveRun.runNumber} 世 · ${rDisp.shortName}</div>
                <div style="font-size:11px;color:#cbd5e1;margin-top:2px">${resumeSub}</div>
              </div>
              <button id="btnAbandonSaved" class="mini-btn" style="color:#fda4af;border-color:rgba(244,63,94,0.4)">放弃</button>
            </div>
          ` : ''}
        </div>

        <div class="home-bottom-stack">
          ${savedActiveRun ? `
            <button id="btnResumeRun" class="home-primary-cta">${icon('play', 18)} 继续第 ${savedActiveRun.runNumber} 世征途</button>
            <div class="home-secondary-row">
              <button id="btnEnterWizard" class="home-ghost-btn">${icon('bolt', 15)} 开启全新一世（选出身/金手指/4S提车）</button>
            </div>
          ` : `
            <button id="btnEnterWizard" class="home-primary-cta">${icon('bolt', 18)} 开始第 ${meta.runs + 1} 世极寒征途</button>
          `}

          <div class="home-dock">
            <button id="btnDockGarage" class="dock-btn">
              ${icon('truck', 20)}
              <span>车库展厅</span>
              <span class="dock-badge">${meta.unlockedBranches?.length || 0}/24</span>
            </button>
            <button id="btnOpenHeirloom" class="dock-btn">
              ${icon('vault', 20)}
              <span>轮回遗产</span>
              ${(meta.reincarnationPts || 0) > 0 ? `<span class="dock-badge">${meta.reincarnationPts}</span>` : ''}
            </button>
            <button id="btnOpenTech" class="dock-btn">
              ${icon('chip', 20)}
              <span>蓝图科技</span>
              ${(meta.blueprintPts || 0) > 0 ? `<span class="dock-badge">${meta.blueprintPts}</span>` : ''}
            </button>
            <button id="btnStartCrate" class="dock-btn">
              ${icon('crate', 20)}
              <span>空投补给</span>
              ${(meta.supplyKeys + meta.blackboxKeys) > 0 ? `<span class="dock-badge">${meta.supplyKeys + meta.blackboxKeys}</span>` : ''}
            </button>
          </div>
        </div>
      </div>
    `;

    const btnResume = document.getElementById('btnResumeRun');
    if (btnResume && savedActiveRun) {
      btnResume.onclick = () => {
        SFX.engine();
        run = savedActiveRun;
        activeTab = 'terminal';
        hwSubTab = 'drive';
        viewportMode = 'car';
        render();
      };
    }
    const btnAbandon = document.getElementById('btnAbandonSaved');
    if (btnAbandon && savedActiveRun) {
      btnAbandon.onclick = () => {
        SFX.click();
        const refunded = savedActiveRun.phase === 'prep' ? (savedActiveRun.vaultWithdrawn || 0) : 0;
        abandonRunSafely(savedActiveRun, meta);
        removeKey(ACTIVE_RUN_KEY);
        savedActiveRun = null;
        saveJson(META_KEY, meta);
        showToast(refunded > 0
          ? `已放弃存档，暗账老本 ¥${refunded.toLocaleString()} 已退回`
          : '已清理上次存档');
        renderStartView();
      };
    }
    document.getElementById('btnEnterWizard').onclick = () => {
      SFX.click();
      startScreenMode = 'wizard';
      wizardStep = 1;
      updateTopBar();
      renderStartView();
    };
    document.getElementById('btnDockGarage').onclick = () => { SFX.click(); openGaragePreviewModal(); };
    document.getElementById('btnOpenHeirloom').onclick = () => { SFX.click(); openHeirloomModal(); };
    document.getElementById('btnOpenTech').onclick = () => { SFX.click(); openTechTreeModal(); };
    document.getElementById('btnStartCrate').onclick = () => { SFX.click(); openStartGachaModal(); };
    return;
  }

  // 3 步原生 iOS 极速开局向导（吸顶步骤条 + 独立滚动选卡 + 吸底下一步/点火按钮）
  const ascCfg = getAscensionConfig(selectedAscension);
  const filteredCars = carFilterCat === 'all'
    ? VEHICLE_CATALOG
    : VEHICLE_CATALOG.filter((c) => c.category === carFilterCat);
  const curOriginName = ORIGINS.find((o) => o.id === selectedOrigin)?.name || '';
  const curFingerName = GOLDEN_FINGERS.find((f) => f.id === selectedFinger)?.name || '';
  const curCarName = getStarterCar(selectedCar).shortName;

  let stepBodyHtml = '';
  if (wizardStep === 1) {
    stepBodyHtml = `
      <div class="asc-box">
        <div class="asc-row">
          <div>
            <div style="font-size:13px;font-weight:900;color:#fda4af">${icon('flame', 14)} ${ascCfg.name}</div>
            <div style="font-size:11px;color:var(--text-dim);margin-top:2px">${ascCfg.desc}</div>
          </div>
          <div class="asc-stepper">
            <button class="asc-btn" id="btnAscMinus" ${selectedAscension <= 0 ? 'disabled' : ''}>-</button>
            <span class="asc-lv-val">${selectedAscension}/${meta.maxAscensionUnlocked || 0}</span>
            <button class="asc-btn" id="btnAscPlus" ${selectedAscension >= (meta.maxAscensionUnlocked || 0) ? 'disabled' : ''}>+</button>
          </div>
        </div>
      </div>

      <div class="section-label">
        <span>选择前世出身（8种差异化开局）</span>
        <span style="color:#fde68a">启动资金 ¥${cashInfo.total.toLocaleString()}</span>
      </div>
      <div class="choice-grid">
        ${ORIGINS.map((o) => `
          <button class="pick-card ${selectedOrigin === o.id ? 'selected' : ''}" data-pick-origin="${o.id}">
            <div class="pick-head">
              <span class="pick-name">${o.name}</span>
              <span class="pick-tag">${o.tag}</span>
            </div>
            <div class="pick-desc">${o.bonusText}</div>
          </button>
        `).join('')}
      </div>
    `;
  } else if (wizardStep === 2) {
    stepBodyHtml = `
      <div class="section-label">
        <span>激活随身金手指（10种 · Lv.1→Lv.5）</span>
        <span>里程/黑盒解锁</span>
      </div>
      <div class="choice-grid">
        ${GOLDEN_FINGERS.map((f) => {
          const lv = meta.fingerLevels[f.id] || 0;
          const locked = lv <= 0;
          const rm = RARITY_META[f.rarity];
          return `
            <button class="pick-card ${selectedFinger === f.id ? 'selected' : ''} ${locked ? 'locked' : ''}" data-pick-finger="${f.id}">
              <div class="pick-head">
                <span class="pick-name" style="color:${rm.color}">${f.name}</span>
                <span class="pick-tag" style="background:${rm.bg};color:${rm.color}">${locked ? '未解锁' : `Lv.${lv}`}</span>
              </div>
              <div class="pick-desc">${locked ? (f.milestoneText || '绝密黑盒抽取解锁') : f.tagline}</div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  } else {
    stepBodyHtml = `
      <div class="section-label">
        <span>和平 4S 店提原厂车（12品牌 · 双分支进化）</span>
        <span style="color:#fde68a">余额 ¥${cashInfo.total.toLocaleString()}</span>
      </div>
      <div class="cat-filter-bar">
        ${VEHICLE_CATEGORIES.map((cat) => `
          <button class="cat-pill ${carFilterCat === cat.id ? 'active' : ''}" data-car-cat="${cat.id}">${cat.label}</button>
        `).join('')}
      </div>
      <div class="choice-grid">
        ${filteredCars.map((c) => {
          const price = getCarPrice(c.id, selectedOrigin, meta, 168);
          const canBuy = cashInfo.total >= price;
          const hasT3 = meta.t3Cars.includes(c.id);
          const bNames = c.branches ? c.branches.map((b) => b.name).join(' / ') : '';
          return `
            <button class="pick-card car-card ${selectedCar === c.id ? 'selected' : ''} ${!canBuy ? 'locked' : ''}" data-pick-car="${c.id}">
              <div class="car-thumb-wrap">
                <img class="car-thumb" src="${c.stockImageUrl}" alt="${c.stockName}" />
                <span class="car-tier-badge">${c.brand} · ${c.shortName}</span>
                <span class="car-model-badge">${hasT3 ? 'T3已破' : `货舱${c.maxCargo}`}</span>
              </div>
              <div class="car-card-body">
                <div class="pick-desc" style="color:#fff;font-weight:800">${c.stockName}</div>
                <div class="pick-desc">甲${c.maxArmor} · 攻${c.baseAttack} · 挂钩${c.maxTrailers}${c.lowGroundClearance ? ' · 低趴' : ''}</div>
                <div class="pick-desc" style="color:#7dd3fc;margin-top:2px">${icon('branch', 10)} ${bNames}</div>
                <div class="pick-foot" style="${!canBuy ? 'color:#fca5a5' : ''}">
                  ${canBuy ? `4S提车 ¥${price.toLocaleString()}` : `需 ¥${price.toLocaleString()}`}
                </div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  elStart.innerHTML = `
    <div class="wizard-shell">
      <div class="wizard-header">
        <div class="wizard-steps">
          <button class="wizard-step-tab ${wizardStep === 1 ? 'active' : ''}" data-wstep="1">1. 出身灾变</button>
          <button class="wizard-step-tab ${wizardStep === 2 ? 'active' : ''}" data-wstep="2">2. 金手指</button>
          <button class="wizard-step-tab ${wizardStep === 3 ? 'active' : ''}" data-wstep="3">3. 4S提车</button>
        </div>
        <div class="wizard-summary-bar">
          <span>${curOriginName} · ${curFingerName} · ${curCarName}</span>
          <span style="color:#fde68a">¥${cashInfo.total.toLocaleString()}</span>
        </div>
      </div>

      <div class="wizard-body">${stepBodyHtml}</div>

      <div class="wizard-footer">
        <button id="btnWizBack" class="btn-secondary">${wizardStep === 1 ? '返回封面' : '上一步'}</button>
        ${wizardStep < 3
          ? `<button id="btnWizNext" class="btn-ignite">下一步：${wizardStep === 1 ? '选金手指' : '去4S提车'}</button>`
          : `<button id="btnIgnite" class="btn-ignite">${icon('bolt', 16)} 点火重生 · 进入前七天</button>`
        }
      </div>
    </div>
  `;

  elStart.querySelectorAll('[data-wstep]').forEach((b) => {
    b.onclick = () => { SFX.click(); wizardStep = Number(b.dataset.wstep); renderStartView(); };
  });
  document.getElementById('btnWizBack').onclick = () => {
    SFX.click();
    if (wizardStep === 1) { startScreenMode = 'cover'; updateTopBar(); }
    else wizardStep -= 1;
    renderStartView();
  };
  const btnNext = document.getElementById('btnWizNext');
  if (btnNext) {
    btnNext.onclick = () => { SFX.click(); wizardStep += 1; renderStartView(); };
  }

  const btnAscM = document.getElementById('btnAscMinus');
  const btnAscP = document.getElementById('btnAscPlus');
  if (btnAscM) btnAscM.onclick = () => { if (selectedAscension > 0) { SFX.click(); selectedAscension -= 1; renderStartView(); } };
  if (btnAscP) btnAscP.onclick = () => { if (selectedAscension < (meta.maxAscensionUnlocked || 0)) { SFX.click(); selectedAscension += 1; renderStartView(); } };

  elStart.querySelectorAll('[data-car-cat]').forEach((b) => {
    b.onclick = () => { SFX.click(); carFilterCat = b.dataset.carCat; renderStartView(); };
  });
  elStart.querySelectorAll('[data-pick-origin]').forEach((b) => {
    b.onclick = () => { SFX.click(); selectedOrigin = b.dataset.pickOrigin; renderStartView(); };
  });
  elStart.querySelectorAll('[data-pick-finger]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.pickFinger;
      if ((meta.fingerLevels[id] || 0) <= 0) {
        SFX.warn();
        showToast('该金手指尚未解锁：达成里程碑或去「绝密黑盒」抽取');
        return;
      }
      SFX.click();
      selectedFinger = id;
      renderStartView();
    };
  });
  elStart.querySelectorAll('[data-pick-car]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.pickCar;
      const price = getCarPrice(id, selectedOrigin, meta, 168);
      if (cashInfo.total < price) {
        SFX.warn();
        showToast(`资金差 ¥${(price - cashInfo.total).toLocaleString()}，先进游戏跑图赚黄金存信托，下一世即可提豪车！`);
        return;
      }
      SFX.click();
      selectedCar = id;
      renderStartView();
    };
  });

  const btnIgnite = document.getElementById('btnIgnite');
  if (btnIgnite) {
    btnIgnite.onclick = () => {
      SFX.engine();
      haptic('medium');
      if (savedActiveRun) {
        abandonRunSafely(savedActiveRun, meta);
        removeKey(ACTIVE_RUN_KEY);
        savedActiveRun = null;
      }
      run = createNewRun(meta, { originId: selectedOrigin, fingerId: selectedFinger, carId: selectedCar, ascension: selectedAscension });
      startScreenMode = 'cover';
      activeTab = 'terminal';
      hwSubTab = 'drive';
      activeMarketId = 'supermarket';
      viewportMode = 'car';
      persistState();
      render();
    };
  }
}

// ==========================================
// 顶部战术仪表 HUD
// ==========================================
function renderHud() {
  const stats = computeVehicleStats(run, meta);
  const isPrep = run.phase === 'prep';
  const armorPct = Math.max(0, Math.min(100, Math.round((run.armor / stats.maxArmor) * 100)));
  const fuelPct = Math.max(0, Math.min(100, Math.round((run.fuel / stats.maxFuel) * 100)));
  const kmPct = Math.min(100, Math.round((run.km / TARGET_SANCTUARY_KM) * 100));

  const ascTag = (run.ascension || 0) > 0 ? ` · 灾变${run.ascension}` : '';
  const endlessTag = run.endlessMode ? ` · 无尽环${(run.endlessRing || 0) + 1}` : '';

  elHud.innerHTML = `
    <div class="hud-row-top">
      <span class="phase-chip ${isPrep ? 'prep' : 'highway'}">
        ${isPrep ? `${icon('clock', 12)} 灾变倒计时 ${run.hoursLeft}h (第${run.day}天${ascTag})` : `${icon('route', 12)} 第 ${run.day} 天 · ${stats.zone.short}${ascTag}${endlessTag}`}
      </span>
      <div class="temp-box">
        ${icon('temp', 12)}
        <span class="temp-out">外 ${stats.outsideTemp}℃</span>
        <span style="color:#475569">/</span>
        <span class="temp-in ${stats.insideTemp < 0 ? 'cold-warn' : ''}">内 ${stats.insideTemp > 0 ? '+' : ''}${stats.insideTemp}℃</span>
      </div>
    </div>

    ${isPrep ? `
      <div class="km-progress-wrap">
        <span>手头 <strong style="color:#fde68a">¥${run.cash.toLocaleString()}</strong></span>
        <div class="km-bar-bg"><div class="km-bar-fill" style="width:${Math.min(100, Math.round((run.hoursLeft / 168) * 100))}%"></div></div>
        <span style="color:#7dd3fc">信托 ¥${(run.pendingVaultDeposit || 0).toLocaleString()}</span>
      </div>
    ` : run.endlessMode ? `
      <div class="km-progress-wrap">
        <span style="color:#c084fc">${run.km}km</span>
        <div class="km-bar-bg"><div class="km-bar-fill" style="width:${Math.min(100, Math.round(((run.km - 1000) % 250) / 2.5))}%;background:linear-gradient(90deg,#c084fc,#f43f5e)"></div></div>
        <span style="color:#fda4af">下个深渊霸主 ${1000 + ((run.endlessRing || 0) + 1) * 250}km</span>
      </div>
    ` : `
      <div class="km-progress-wrap">
        <span>${run.km}km</span>
        <div class="km-bar-bg"><div class="km-bar-fill" style="width:${kmPct}%"></div></div>
        <span>赤道方舟 ${TARGET_SANCTUARY_KM}km</span>
      </div>
    `}

    <div class="gauge-grid">
      <div class="gauge-item">
        <div class="gauge-top"><span class="gauge-lbl">${icon('fuel', 11)}柴油</span><span class="gauge-val ${run.fuel < 15 ? 'low' : ''}">${run.fuel}L</span></div>
        <div class="gauge-meter"><div class="gauge-fill" style="width:${fuelPct}%;background:#f59e0b"></div></div>
      </div>
      <div class="gauge-item">
        <div class="gauge-top"><span class="gauge-lbl">${icon('armor', 11)}车甲</span><span class="gauge-val ${armorPct < 30 ? 'low' : ''}">${run.armor}/${stats.maxArmor}</span></div>
        <div class="gauge-meter"><div class="gauge-fill" style="width:${armorPct}%;background:#38bdf8"></div></div>
      </div>
      <div class="gauge-item">
        <div class="gauge-top"><span class="gauge-lbl">${icon('food', 11)}口粮</span><span class="gauge-val ${run.food <= 2 ? 'low' : ''}">${run.food}天</span></div>
        <div class="gauge-meter"><div class="gauge-fill" style="width:${Math.min(100, run.food * 4)}%;background:#22c55e"></div></div>
      </div>
      <div class="gauge-item">
        <div class="gauge-top"><span class="gauge-lbl">${icon('scrap', 11)}废铁</span><span class="gauge-val">${run.scrap}</span></div>
        <div class="gauge-meter"><div class="gauge-fill" style="width:${Math.min(100, run.scrap * 2)}%;background:#fb923c"></div></div>
      </div>
    </div>
  `;
}

// ==========================================
// 顶部双视角高清实绘视窗（T1 原厂 → T2 分支重装 → T3 终极觉醒！）
// ==========================================
function renderViewportArt() {
  const disp = getVehicleDisplay(run);
  const stats = computeVehicleStats(run, meta);
  const isPrep = run.phase === 'prep';
  const vpWrap = elViewportArtImg.closest('.viewport-wrap');
  if (vpWrap) vpWrap.classList.toggle('in-combat', !!run.activeCombat);
  const imgSrc = viewportMode === 'zone'
    ? (isPrep ? SCENE_ASSETS.prepGarage : stats.zone.banner)
    : disp.imageUrl;

  if (elViewportArtImg.getAttribute('src') !== imgSrc) {
    elViewportArtImg.setAttribute('src', imgSrc);
  }
  elViewportArtImg.classList.toggle('driving', !isPrep && run.phase !== 'ended' && viewportMode === 'car');

  btnToggleView.innerHTML = viewportMode === 'car'
    ? `${icon('radar', 11)} 看战区实景`
    : `${icon('truck', 11)} 看当前座驾`;

  elViewportTopLeft.innerHTML = `
    <span class="v-stage-tag">${viewportMode === 'car' ? `[${disp.tierLabel}] ${stats.stageName} · 战力 ${stats.combatPower}` : stats.zone.name}</span>
  `;

  const badges = [
    { html: `${icon('morale', 10)} 士气 ${run.morale}` },
    { html: `${icon('med', 10)} 药 ${run.med}` },
    { html: `${icon('cargo', 10)} 货舱 ${stats.cargoUsed}/${stats.maxCargo}${stats.isOverloaded ? ' 超载!' : ''}`, cls: stats.isOverloaded ? 'overload' : '' },
    { html: `${icon('train', 10)} 车厢 ${run.trailers.length}/${stats.maxTrailers}` },
  ];
  if (run.goldLoot > 0) badges.push({ html: `${icon('gold', 10)} 黄金 ${run.goldLoot}`, cls: 'gold' });
  if ((run.bioCrystals || 0) > 0) badges.push({ html: `${icon('crystal', 10)} 晶核 ${run.bioCrystals}`, cls: 'green' });
  if ((run.techChips || 0) > 0) badges.push({ html: `${icon('chip', 10)} 芯片 ${run.techChips}`, cls: 'cyan' });
  if (stats.activeSynergies.length > 0) badges.push({ html: `${icon('bolt', 10)} 羁绊 ×${stats.activeSynergies.length}`, cls: 'purple' });
  if (!isPrep && stats.insideTemp < 0) {
    badges.push({ html: `${icon('temp', 10)} 失温 ${stats.insideTemp}℃·快装柴暖`, cls: 'overload' });
  }
  if (!isPrep && stats.hasLowClearanceRisk) {
    badges.push({ html: `${icon('warn', 10)} 低趴易托底·快装雪地胎`, cls: 'warn' });
  }

  elViewportBadges.innerHTML = badges
    .map((b) => `<span class="v-badge ${b.cls || ''}">${b.html}</span>`)
    .join('');
}

// ==========================================
// 5 大中段功能页
// ==========================================
function renderTerminalTab() {
  if (activeTab === 'terminal') renderMainTerminal();
  else if (activeTab === 'train') renderTrainAssembly();
  else if (activeTab === 'social') renderSocialAndRank();
  else if (activeTab === 'gacha') renderGachaPanel();
  else renderBlackboxPanel();
}

function renderCombatArena(stats) {
  const c = run.activeCombat;
  const fac = MONSTER_FACTIONS[c.faction] || MONSTER_FACTIONS.human;
  const cInfo = getFactionCounterInfo(run, meta, c.faction, { isBoss: c.isBoss, monsterId: c.monsterId });
  const hpPct = Math.max(0, Math.min(100, Math.round((c.enemyHp / c.enemyMaxHp) * 100)));
  const shieldPct = c.enemyShield > 0 ? Math.min(100, Math.round((c.enemyShield / Math.max(1, c.enemyMaxHp * 0.4)) * 100)) : 0;
  const isHeavy = c.intent.type === 'heavy';
  const totalItems = TACTICAL_ITEMS.reduce((sum, it) => sum + (run.items?.[it.id] || 0), 0);
  const od = Math.min(100, c.overdrive || 0);
  const ult = getVehicleUltimate(run.carId);
  const st = c.statuses || {};
  const statusPills = [
    c.phase2Triggered ? `<span class="status-pill p2">二阶段狂暴</span>` : '',
    st.burn > 0 ? `<span class="status-pill burn">灼烧 ${st.burn}回合</span>` : '',
    st.shock > 0 ? `<span class="status-pill shock">感电 +30%伤 (${st.shock})</span>` : '',
    st.exposed > 0 ? `<span class="status-pill exposed">破绽 +35%伤 (${st.exposed})</span>` : '',
  ].filter(Boolean).join('');

  const hitFb = c.lastHitFeedback;

  elTerminal.innerHTML = `
    <div class="combat-arena">
      <div class="combat-banner-wrap compact ${hitFb ? 'hit-shake' : ''}">
        <img class="combat-banner-img" src="${c.banner}" alt="${c.enemyName}" />
        ${hitFb ? `<div class="hit-float ${hitFb.kind}">${hitFb.text}</div>` : ''}
        <div class="combat-banner-overlay">
          <div class="combat-top-row">
            <span class="faction-badge" style="color:${fac.color};background:rgba(8,12,18,0.86);border:1px solid ${fac.color}">
              ${icon(fac.icon, 11)} ${fac.name}${c.isBoss ? ' · 强敌' : ''}
            </span>
            <span class="combat-turn-pill">第 ${c.turn} 回合</span>
          </div>
          <div>
            <div class="combat-enemy-name">${c.enemyName}</div>
            <div style="font-size:11px;color:#cbd5e1;font-family:var(--font-mono)">
              敌方战力 ${c.enemyPower} ｜ 我方实战 ${cInfo.effectivePower}${cInfo.bonusPct > 0 ? ` (克制 +${cInfo.bonusPct}%)` : ''}
            </div>
          </div>
        </div>
      </div>

      <div class="combat-body">
        <div class="enemy-bars">
          <div class="bar-row">
            <span style="color:#fda4af">敌方耐久</span>
            <span>${c.enemyHp} / ${c.enemyMaxHp}</span>
          </div>
          <div class="bar-track"><div class="bar-fill-hp" style="width:${hpPct}%"></div></div>
          ${c.enemyShield > 0 ? `
            <div class="bar-row" style="margin-top:2px">
              <span style="color:#7dd3fc">${icon('shield', 11)} 能量护盾</span>
              <span style="color:#7dd3fc">${c.enemyShield}</span>
            </div>
            <div class="bar-track"><div class="bar-fill-shield" style="width:${shieldPct}%"></div></div>
          ` : ''}
        </div>

        ${statusPills ? `<div class="status-pills-row">${statusPills}</div>` : ''}

        <div class="intent-banner ${c.intent.type}">
          ${icon(isHeavy ? 'warn' : c.intent.type === 'shield' ? 'shield' : 'flame', 16)}
          <span>下回合意图：${c.intent.label}</span>
        </div>

        <button class="ult-btn ${od >= 100 ? 'ready' : ''}" id="btnCbUlt" ${od < 100 ? 'disabled' : ''}>
          <div class="ult-top">
            <span>${icon('bolt', 14)} ${od >= 100 ? `点击释放绝技：${ult.name}！` : `座驾绝技：${ult.name}`}</span>
            <span style="font-family:var(--font-mono);color:${od >= 100 ? '#fde047' : '#94a3b8'}">${od}% / 100%</span>
          </div>
          <div style="font-size:10.5px;color:${od >= 100 ? '#fef3c7' : '#94a3b8'}">${ult.tag}</div>
          <div class="ult-track"><div class="ult-fill" style="width:${od}%"></div></div>
        </button>

        <div class="combat-actions-grid">
          <button class="combat-btn fire" id="btnCbFire">
            <span class="combat-btn-title">${icon('flame', 14)} 主炮齐射</span>
            <span class="combat-btn-sub">稳定输出 · 充能+25% · 触发装备异常</span>
          </button>
          <button class="combat-btn ram ${isHeavy ? 'recommend' : ''}" id="btnCbRam" ${run.fuel < 4 ? 'disabled' : ''}>
            <span class="combat-btn-title">${icon('bolt', 14)} 破冰冲撞 (-4L油)</span>
            <span class="combat-btn-sub">${isHeavy ? '打断重击 + 挂破绽易伤35% + 充能40%！' : '1.55倍爆发破盾 · 撞角/老周零反震'}</span>
          </button>
          <button class="combat-btn brace" id="btnCbBrace">
            <span class="combat-btn-title">${icon('shield', 14)} 护盾规避</span>
            <span class="combat-btn-sub">减伤65% · 回甲+10 · 充能+25%</span>
          </button>
          <button class="combat-btn" id="btnCbItems" ${totalItems <= 0 ? 'disabled' : ''}>
            <span class="combat-btn-title">${icon('bomb', 14)} 战术弹药 (${totalItems})</span>
            <span class="combat-btn-sub">${totalItems > 0 ? '克制炸弹清盾挂灼烧/感电' : '去「工作台」手搓或黑市购买'}</span>
          </button>
        </div>

        ${showCombatItems && totalItems > 0 ? `
          <div class="tactical-belt" style="margin:0">
            <div class="tactical-belt-title">
              <span>选择立即使用的战术道具（弱点：${fac.weaknessText}）</span>
              <button class="mini-btn" id="btnHideCbItems">收起</button>
            </div>
            <div class="tactical-belt-grid">
              ${TACTICAL_ITEMS.map((it) => {
                const qty = run.items?.[it.id] || 0;
                const rec = it.counter === c.faction;
                return `
                  <button class="bomb-btn ${rec && qty > 0 ? 'recommended' : ''}" data-cb-item="${it.id}" ${qty <= 0 ? 'disabled' : ''}>
                    <span>${icon(it.icon, 11)} ${it.name}${rec ? '(克制)' : ''}</span>
                    <span style="font-family:var(--font-mono)">×${qty}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <div class="combat-util-row">
          <button class="btn-secondary" id="btnCbFlee" style="flex:1;min-height:40px" ${run.fuel < 6 ? 'disabled' : ''}>拉烟撤退 (-6L油)</button>
          <button class="btn-secondary" id="btnCbAuto" style="flex:1;min-height:40px;border-color:rgba(56,189,248,0.5);color:#7dd3fc">${icon('bolt', 12)} 自动托管本战</button>
        </div>

        <div class="combat-log-box">
          ${(c.logs || []).slice(0, 5).map((l) => `<div>${l}</div>`).join('')}
        </div>
      </div>
    </div>
  `;

  const handleTurn = (action, itemId = null) => {
    const res = executeCombatTurn(run, meta, action, itemId);
    if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
    if (action === 'ult') SFX.crateOpen('gold');
    else if (action === 'brace') SFX.shield();
    else if (action === 'flee') SFX.engine();
    else SFX.hit();
    haptic(action === 'ult' ? 'heavy' : action === 'ram' || action === 'item' ? 'medium' : 'light');
    showCombatItems = false;
    if (res.ended && res.won) {
      SFX.crateOpen('gold');
      showToast(`击毁【${c.enemyName}】！战利品已入仓`);
    }
    persistState();
    render();
  };

  document.getElementById('btnCbUlt').onclick = () => handleTurn('ult');
  document.getElementById('btnCbFire').onclick = () => handleTurn('fire');
  document.getElementById('btnCbRam').onclick = () => handleTurn('ram');
  document.getElementById('btnCbBrace').onclick = () => handleTurn('brace');
  document.getElementById('btnCbItems').onclick = () => {
    SFX.click();
    showCombatItems = !showCombatItems;
    renderCombatArena(stats);
  };
  const btnHide = document.getElementById('btnHideCbItems');
  if (btnHide) btnHide.onclick = () => { showCombatItems = false; renderCombatArena(stats); };
  elTerminal.querySelectorAll('[data-cb-item]').forEach((b) => {
    b.onclick = () => handleTurn('item', b.dataset.cbItem);
  });
  document.getElementById('btnCbFlee').onclick = () => handleTurn('flee');
  document.getElementById('btnCbAuto').onclick = () => {
    const res = autoResolveCombat(run, meta);
    showCombatItems = false;
    if (res.won) SFX.crateOpen('gold');
    else SFX.hit();
    haptic('medium');
    persistState();
    render();
  };
}

function renderMainTerminal() {
  const stats = computeVehicleStats(run, meta);
  const isPrep = run.phase === 'prep';

  // v5.0 多回合战术车战优先接管中控台！
  if (run.activeCombat) {
    renderCombatArena(stats);
    return;
  }

  // v7.0 传奇车魂模组 3选1 构筑抽选（进入第8天 & 每次击破守关 Boss！）
  if (!run.pendingEvent && Array.isArray(run.pendingRelicChoices) && run.pendingRelicChoices.length > 0) {
    const picks = run.pendingRelicChoices
      .map((id) => ROGUELITE_RELICS.find((r) => r.id === id))
      .filter(Boolean);
    if (picks.length > 0) {
      elTerminal.innerHTML = `
        <div class="relic-draft-box">
          <div class="event-speaker">ROGUELITE BUILD // 传奇车魂模组 · 3 选 1</div>
          <h3 class="event-title" style="margin:0;font-size:16px">选择一件流派核心模组（本世永久生效）</h3>
          <div style="font-size:11.5px;color:#cbd5e1">已装配模组：${run.relics?.length || 0} 件。不同模组组合可激活打断嗜血流、灼烧融甲流、感电大招流等终极套路！</div>
          <div class="option-list">
            ${picks.map((r) => {
              const rm = RARITY_META[r.rarity] || RARITY_META.gold;
              return `
                <button class="relic-choice-card ${r.rarity}" data-pick-relic="${r.id}">
                  <div class="pick-head">
                    <span style="font-size:14px;font-weight:900;color:${rm.color}">${icon('bolt', 13)} ${r.name}</span>
                    <span class="pick-tag" style="background:${rm.bg};color:${rm.color}">${r.tag}</span>
                  </div>
                  <div style="font-size:12px;color:#e2e8f0;line-height:1.45">${r.desc}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
      elTerminal.querySelectorAll('[data-pick-relic]').forEach((b) => {
        b.onclick = () => {
          const res = chooseRelic(run, meta, b.dataset.pickRelic);
          if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
          SFX.crateOpen('gold');
          haptic('heavy');
          showToast(`已装配【${res.relic.name}】！`);
          persistState();
          render();
        };
      });
      return;
    }
  }

  if (run.pendingEvent) {
    const ev = run.pendingEvent;
    const cardClass = ev.isStoryArc ? 'story-arc' : ev.isBoss ? 'boss' : ev.isMirror ? 'mirror' : ev.isWreck ? 'wreck' : '';
    const visibleChoices = ev.choices
      .map((c, idx) => ({ c, idx }))
      .filter(({ c }) => !c.onlyIfIntel || run.intel.has(c.onlyIfIntel));
    const hasCombat = visibleChoices.some(({ c }) => !!c.combatNeed);
    const evFaction = ev.faction || visibleChoices.find(({ c }) => c.faction)?.faction || null;
    const facDef = evFaction ? MONSTER_FACTIONS[evFaction] : null;
    const combatBombs = TACTICAL_ITEMS.filter((it) => !it.isInstant);

    const bombBeltHtml = hasCombat ? `
      <div class="tactical-belt">
        <div class="tactical-belt-title">
          <span>${icon('bomb', 12)} 战前战术弹药装填（点击装填后开火）</span>
          ${facDef ? `<span class="faction-badge" style="color:${facDef.color};background:${facDef.bg}">${icon(facDef.icon, 10)} ${facDef.name}</span>` : ''}
        </div>
        <div class="tactical-belt-grid">
          ${combatBombs.map((it) => {
            const qty = run.items?.[it.id] || 0;
            const armed = run.armedItemId === it.id;
            const rec = evFaction && it.counter === evFaction;
            return `
              <button class="bomb-btn ${armed ? 'armed' : ''} ${rec && qty > 0 ? 'recommended' : ''}" data-arm-item="${it.id}" ${qty <= 0 ? 'disabled' : ''}>
                <span>${icon(it.icon, 11)} ${it.name}${rec ? '(克制)' : ''}</span>
                <span style="font-family:var(--font-mono)">${armed ? '已装填' : `×${qty}`}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    elTerminal.innerHTML = `
      <div class="event-card ${cardClass}">
        ${ev.banner ? `<img class="event-banner" src="${ev.banner}" alt="${ev.title}" />` : ''}
        <div class="event-body">
          <div class="event-speaker">${ev.speaker}</div>
          <h3 class="event-title">${ev.title}</h3>
          <div class="event-text">${ev.text}</div>
          ${bombBeltHtml}
          <div class="option-list">
            ${visibleChoices.map(({ c, idx }) => {
              const lackCash = c.costCash && run.cash < c.costCash;
              const lackCond = c.check && !c.check(run);
              const disabled = lackCash || lackCond;
              let chanceHtml = '';
              let counterHtml = '';
              if (c.combatNeed) {
                const cFac = c.faction || evFaction;
                const cOpts = { isBoss: ev.isBoss, monsterId: ev.monsterId };
                const cInfo = getFactionCounterInfo(run, meta, cFac, cOpts);
                const scaledNeed = getScaledEnemyPower(run, c.combatNeed);
                const pct = getWinChancePreview(run, meta, c.combatNeed, cFac, cOpts);
                chanceHtml = `<span class="opt-chance ${pct < 55 ? 'risk' : ''}">胜算 ${pct}%（实战 ${cInfo.effectivePower} vs 敌 ${scaledNeed}）</span>`;
                if (cInfo.bonusPct > 0) {
                  counterHtml = `<span class="counter-pill">${icon('bolt', 10)} 弱点克制 +${cInfo.bonusPct}%</span>`;
                }
              }
              return `
                <button class="opt-btn" data-choice-idx="${idx}" ${disabled ? 'disabled' : ''}>
                  <span class="opt-main">${c.label}</span>
                  <span class="opt-sub">
                    ${c.tag ? `<span class="opt-tag">${c.tag}</span>` : ''}
                    ${counterHtml}
                    ${chanceHtml}
                    ${lackCash ? `<span style="color:#fca5a5">现金不足 ¥${c.costCash.toLocaleString()}</span>` : ''}
                    ${lackCond ? `<span style="color:#fca5a5">${c.failText}</span>` : ''}
                  </span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
    elTerminal.querySelectorAll('[data-arm-item]').forEach((b) => {
      b.onclick = () => {
        const res = armTacticalItem(run, b.dataset.armItem);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.click();
        showToast(res.msg);
        renderMainTerminal();
      };
    });
    elTerminal.querySelectorAll('[data-choice-idx]').forEach((b) => {
      b.onclick = () => {
        const res = chooseEventOption(run, meta, Number(b.dataset.choiceIdx));
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.click();
        haptic('light');
        persistState();
        render();
      };
    });
    return;
  }

  if (isPrep) {
    renderPrepMarketsView();
  } else {
    renderHighwayCockpit(stats);
  }
}

// ==========================================
// 末日公路三合一中控台：公路推进 / 废土五大商路 / 区域怪物狩猎
// ==========================================
function renderHighwayCockpit(stats) {
  const huntLimit = getDailyHuntLimit(meta);
  const huntsLeft = run.huntDay === run.day ? Math.max(0, huntLimit - (run.huntsToday || 0)) : huntLimit;

  let bodyHtml = '';
  if (hwSubTab === 'drive') {
    const curStance = DRIVING_STANCES.find((s) => s.id === run.stance) || DRIVING_STANCES[1];
    const evoSt = getEvolutionStatus(run, meta);
    const t3St = getT3Status(run, meta);
    const nanoQty = run.items?.it_nanokit || 0;
    const todayW = getWeatherDef(run.weatherId);
    const nextW = getWeatherDef(run.nextWeatherId);
    const myRelics = (run.relics || []).map((id) => ROGUELITE_RELICS.find((r) => r.id === id)).filter(Boolean);
    const bounties = (run.bounties || []).map((b) => {
      const def = RUN_BOUNTIES_DEF.find((d) => d.id === b.id);
      return def ? { ...def, progress: b.progress || 0, claimed: !!b.claimed } : null;
    }).filter(Boolean);
    const claimableB = bounties.find((b) => !b.claimed && b.progress >= b.target);
    const nextB = claimableB || bounties.find((b) => !b.claimed);

    bodyHtml = `
      ${myRelics.length > 0 ? `
        <div class="relic-strip">
          ${myRelics.map((r) => `<span class="relic-chip" title="${r.desc}">${icon('bolt', 10)} ${r.name}</span>`).join('')}
        </div>
      ` : ''}

      ${nextB ? `
        <div class="bounty-banner ${claimableB ? 'claimable' : ''}">
          <div class="list-card-info">
            <div style="font-size:11.5px;font-weight:900;color:${claimableB ? '#86efac' : '#fde68a'}">
              ${icon('trophy', 12)} 征途悬赏：${nextB.title} (${nextB.progress}/${nextB.target})
            </div>
            <div style="font-size:10.5px;color:#cbd5e1">奖励：${nextB.rewardText}</div>
          </div>
          ${claimableB ? `<button class="small-action-btn" id="btnClaimBounty" data-bounty-id="${claimableB.id}" style="background:#22c55e;color:#052e16;border-color:#86efac">立即领奖</button>` : `<span class="pick-tag">进行中</span>`}
        </div>
      ` : ''}

      <div class="weather-strip">
        <div class="weather-row">
          <span style="color:${todayW.color}"><span class="weather-dot" style="background:${todayW.color}"></span>今日天象：${todayW.name}</span>
          <span style="color:#94a3b8;font-size:10.5px;font-family:var(--font-mono)">明日预报：${nextW.name}</span>
        </div>
        <div style="font-size:10.5px;color:#cbd5e1;line-height:1.4">${todayW.desc}</div>
      </div>

      <div class="radio-feed">${run.lastResultText}</div>

      ${evoSt.canEvolve ? `
        <button class="act-btn primary" id="btnQuickGotoEvolve" style="min-height:44px">
          <span class="act-title">${icon('branch', 14)} 武装已齐！前往【车厢改装】选择 T2 分支进化路线</span>
          <span class="act-sub">2 条专属重装进化路线任选 · 立绘蜕变 + 战力飙升</span>
        </button>
      ` : t3St.canUnlock ? `
        <button class="act-btn primary" id="btnQuickGotoEvolve" style="min-height:44px">
          <span class="act-title">${icon('crown', 14)} 晶核与芯片已齐！前往【车厢改装】突破 T3 终极车魂</span>
          <span class="act-sub">融合 ${t3St.t3.name} · 晋升终极形态！</span>
        </button>
      ` : ''}

      <div>
        <div class="section-label"><span>行车姿态（影响油耗、隐蔽与威压）</span><span>${curStance.name}</span></div>
        <div class="stance-bar">
          ${DRIVING_STANCES.map((st) => `
            <button class="stance-btn ${run.stance === st.id ? 'active' : ''}" data-stance="${st.id}">
              ${icon(st.icon, 13)} ${st.name}
            </button>
          `).join('')}
        </div>
      </div>

      <div>
        <div class="section-label">
          <span>${icon('map', 12)} 选择前方公路分支路线（+1天）</span>
          <span>下个守关 ${stats.zone.bossKm}km</span>
        </div>
        <div class="route-grid">
          ${(() => {
            if (!Array.isArray(run.routeChoices) || run.routeChoices.length === 0) {
              run.routeChoices = generateRouteChoices(run, meta);
            }
            return run.routeChoices.map((node, idx) => {
              const estBurn = Math.max(2, Math.round(stats.fuelBurn * (node.fuelMult || 1)));
              const kindIcon = node.kind === 'boss' ? 'flame' : node.kind === 'hazard' ? 'hunt' : node.kind === 'signal' ? 'radar' : node.kind === 'oasis' ? 'shield' : node.kind === 'salvage' ? 'cargo' : 'truck';
              return `
                <button class="route-card ${node.kind}" data-route-idx="${idx}">
                  <div class="route-head">
                    <span class="route-title">${icon(kindIcon, 14)} ${node.title}</span>
                    <span class="route-tag">${node.tag}</span>
                  </div>
                  <div class="route-desc">${node.desc}</div>
                  <div class="route-foot">
                    <span>预计耗油 ${estBurn}L${stats.isOverloaded ? ' (含超载+25%)' : ''}</span>
                    <span style="color:var(--amber-hi);font-weight:800">出发 →</span>
                  </div>
                </button>
              `;
            }).join('');
          })()}
        </div>
      </div>

      <div class="action-grid">
        <button class="act-btn" id="btnScavenge" ${run.scavengedDay === run.day ? 'disabled' : ''}>
          <span class="act-title">${icon('radar', 13)} ${run.scavengedDay === run.day ? '本路段已搜空' : '路边废墟搜打撤'}</span>
          <span class="act-sub">${run.scavengedDay === run.day ? '推进一天后可再搜' : '耗油 4L · 每天限 1 次'}</span>
        </button>
        <button class="act-btn" id="btnRepair" ${run.repairedDay === run.day ? 'disabled' : ''}>
          <span class="act-title">${icon('wrench', 13)} ${run.repairedDay === run.day ? '今日已整备' : '停车焊甲与休整'}</span>
          <span class="act-sub">${run.repairedDay === run.day ? '推进一天后可再修' : '10铁修甲 / 1药回士气'}</span>
        </button>
        ${nanoQty > 0 ? `
          <button class="act-btn" id="btnUseNano" style="grid-column:span 2;border-color:var(--green);background:rgba(34,197,94,0.12)">
            <span class="act-title" style="color:#86efac">${icon('armor', 13)} 使用军用纳米速修贴片（库存 ×${nanoQty}）</span>
            <span class="act-sub">不受每日修甲限制，瞬间回复 +90 车甲与 +15 士气</span>
          </button>
        ` : ''}
        <button class="act-btn ad-btn" id="btnRoadAirdrop" style="grid-column:span 2">
          <span class="act-title">${hasMonthCard() ? `${icon('crown', 13)} 月卡直领` : `${icon('play', 12)} 截获低空经过的军用补给`}</span>
          <span class="act-sub">立即空投：柴油 +24L、废铁 +16、军用空投钥匙 +1</span>
        </button>
      </div>
    `;
  } else if (hwSubTab === 'shops') {
    const shop = HIGHWAY_SHOPS.find((s) => s.id === activeHwShopId) || HIGHWAY_SHOPS[0];
    const curLabels = { scrap: '废铁', goldLoot: '黄金', med: '药品', bioCrystals: '晶核', techChips: '芯片' };

    bodyHtml = `
      <div class="wallet-strip">
        <span class="wallet-pill">${icon('scrap', 11)} 废铁 ${run.scrap}</span>
        <span class="wallet-pill" style="color:#fde68a">${icon('gold', 11)} 黄金 ${run.goldLoot}</span>
        <span class="wallet-pill" style="color:#86efac">${icon('crystal', 11)} 晶核 ${run.bioCrystals || 0}</span>
        <span class="wallet-pill" style="color:#7dd3fc">${icon('chip', 11)} 芯片 ${run.techChips || 0}</span>
        <span class="wallet-pill">${icon('med', 11)} 药 ${run.med}</span>
      </div>

      <div class="market-grid-tabs">
        ${HIGHWAY_SHOPS.map((s) => `
          <button class="market-pill ${activeHwShopId === s.id ? 'active' : ''}" data-hw-shop="${s.id}">${s.short}</button>
        `).join('')}
      </div>

      <div class="market-banner" style="background-image:url('${shop.banner}')">
        <div style="font-size:13px;font-weight:900;color:#fff">${shop.name} <span class="pick-tag">${shop.badge}</span></div>
        <div style="font-size:10.5px;color:#cbd5e1;margin-top:2px">${shop.desc}</div>
      </div>

      <div class="option-list">
        ${shop.offers.map((o) => {
          const bought = o.oncePerRun && run.boughtShopOffers.includes(o.id);
          const finalCost = getHighwayOfferCost(run, meta, shop.id, o);
          const hasDisc = finalCost < o.cost;
          const have = Number(run[o.costType] || 0);
          const canBuy = !bought && have >= finalCost;
          return `
            <div class="list-card" style="${bought ? 'opacity:0.5' : ''}">
              <div class="list-card-info">
                <div class="list-card-title">${o.name} ${o.oncePerRun ? '<span class="pick-tag">限1次</span>' : ''} ${hasDisc ? '<span class="counter-pill">势力/科技折扣</span>' : ''}</div>
                <div class="list-card-desc">${o.desc}</div>
              </div>
              <button class="small-action-btn" data-buy-hw-shop="${shop.id}" data-buy-hw-offer="${o.id}" ${!canBuy ? 'disabled' : ''}>
                ${bought ? '已购' : `${finalCost} ${curLabels[o.costType] || o.costType}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (hwSubTab === 'craft') {
    const costLabels = { scrap: '废铁', techChips: '芯片', bioCrystals: '晶核' };
    bodyHtml = `
      <div class="wallet-strip">
        <span class="wallet-pill">${icon('scrap', 11)} 废铁 ${run.scrap}</span>
        <span class="wallet-pill" style="color:#86efac">${icon('crystal', 11)} 晶核 ${run.bioCrystals || 0}</span>
        <span class="wallet-pill" style="color:#7dd3fc">${icon('chip', 11)} 芯片 ${run.techChips || 0}</span>
        <span class="wallet-pill" style="color:#fde68a">${icon('bomb', 11)} 弹药 ${TACTICAL_ITEMS.reduce((a, i) => a + (run.items?.[i.id] || 0), 0)}</span>
      </div>
      <div class="section-label">
        <span>${icon('wrench', 12)} 车载战术工作台（战地随时手搓）</span>
        <span>零时间消耗</span>
      </div>
      <div class="option-list">
        ${CRAFT_RECIPES.map((rec) => {
          const canCraft = Object.entries(rec.cost).every(([k, v]) => (run[k] || 0) >= v);
          const costStr = Object.entries(rec.cost).map(([k, v]) => `${v}${costLabels[k] || k}`).join('+');
          return `
            <div class="list-card">
              <div class="list-card-info">
                <div class="list-card-title">${rec.name}</div>
                <div class="list-card-desc">${rec.desc}</div>
              </div>
              <button class="small-action-btn" data-craft-id="${rec.id}" ${!canCraft ? 'disabled' : ''}>
                ${costStr}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    const mons = getZoneMonsters(run.km);
    bodyHtml = `
      <div class="wallet-strip">
        <span class="wallet-pill">${icon('hunt', 11)} 今日剩余狩猎：${huntsLeft}/${huntLimit} 次</span>
        <span class="wallet-pill" style="color:#86efac">${icon('crystal', 11)} 变异晶核 ${run.bioCrystals || 0}</span>
        <span class="wallet-pill" style="color:#7dd3fc">${icon('chip', 11)} 军工芯片 ${run.techChips || 0}</span>
      </div>

      <div class="section-label">
        <span>${stats.zone.name} · 活跃怪物与精英悬赏</span>
        <span>每次出击耗 5L 柴油</span>
      </div>

      <div class="option-list">
        ${mons.map((m) => {
          const fac = MONSTER_FACTIONS[m.faction];
          const mOpts = { isBoss: m.elite, monsterId: m.id };
          const cInfo = getFactionCounterInfo(run, meta, m.faction, mOpts);
          const scaledPow = getScaledEnemyPower(run, m.power);
          const pct = getWinChancePreview(run, meta, m.power, m.faction, mOpts);
          const mastery = getMonsterMasteryBonus(meta, m.id);
          const lootStr = [
            m.loot.bioCrystals ? `晶核+${m.loot.bioCrystals}` : '',
            m.loot.techChips ? `芯片+${m.loot.techChips}` : '',
            m.loot.goldLoot ? `黄金+${m.loot.goldLoot}` : '',
            m.loot.supplyKeys ? `钥匙+${m.loot.supplyKeys}` : '',
            m.loot.blackboxKeys ? `黑盒+${m.loot.blackboxKeys}` : '',
            m.loot.scrap ? `废铁+${m.loot.scrap}` : '',
          ].filter(Boolean).join(' / ');
          return `
            <div class="hunt-card ${m.elite ? 'elite' : ''}">
              <div class="hunt-top">
                <img class="hunt-thumb" src="${m.banner}" alt="${m.name}" />
                <div class="list-card-info">
                  <div class="list-card-title">
                    <span>${m.name}</span>
                    ${m.elite ? '<span class="pick-tag" style="background:rgba(245,158,11,0.2);color:#fde68a">精英</span>' : ''}
                    <span class="faction-badge" style="color:${fac.color};background:${fac.bg}">${icon(fac.icon, 10)} ${fac.name}</span>
                  </div>
                  <div class="list-card-desc">${m.trait}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">
                    <span class="opt-tag">战力 ${scaledPow}</span>
                    <span class="opt-chance ${pct < 55 ? 'risk' : ''}">胜算 ${pct}%</span>
                    ${cInfo.bonusPct > 0 ? `<span class="counter-pill">克制 +${cInfo.bonusPct}%</span>` : ''}
                    ${mastery.label ? `<span class="pick-tag">${mastery.label}</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="hunt-foot">
                <span>掉落：${lootStr}</span>
                <button class="small-action-btn" data-hunt-mon="${m.id}" ${huntsLeft <= 0 || run.fuel < 5 ? 'disabled' : ''}>
                  ${huntsLeft <= 0 ? '今日已满' : '出击 5L油'}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  elTerminal.innerHTML = `
    <div class="sub-tabs" style="grid-template-columns:repeat(4,1fr)">
      <button class="sub-tab-btn ${hwSubTab === 'drive' ? 'active' : ''}" data-hw-tab="drive">${icon('map', 12)} 路线</button>
      <button class="sub-tab-btn ${hwSubTab === 'craft' ? 'active' : ''}" data-hw-tab="craft">${icon('wrench', 12)} 工作台</button>
      <button class="sub-tab-btn ${hwSubTab === 'shops' ? 'active' : ''}" data-hw-tab="shops">${icon('cart', 12)} 商路</button>
      <button class="sub-tab-btn ${hwSubTab === 'hunt' ? 'active' : ''}" data-hw-tab="hunt">${icon('hunt', 12)} 狩猎(${huntsLeft})</button>
    </div>
    ${bodyHtml}
  `;

  elTerminal.querySelectorAll('[data-hw-tab]').forEach((b) => {
    b.onclick = () => { SFX.click(); hwSubTab = b.dataset.hwTab; renderTerminalTab(); };
  });

  if (hwSubTab === 'drive') {
    const qEvo = document.getElementById('btnQuickGotoEvolve');
    if (qEvo) qEvo.onclick = () => { SFX.click(); activeTab = 'train'; render(); };
    const btnClaimB = document.getElementById('btnClaimBounty');
    if (btnClaimB) {
      btnClaimB.onclick = () => {
        const res = claimRunBounty(run, meta, btnClaimB.dataset.bountyId);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold');
        haptic('heavy');
        showToast(res.msg);
        persistState();
        render();
      };
    }
    elTerminal.querySelectorAll('[data-stance]').forEach((b) => {
      b.onclick = () => { SFX.click(); setDrivingStance(run, b.dataset.stance); persistState(); render(); };
    });
    elTerminal.querySelectorAll('[data-route-idx]').forEach((b) => {
      b.onclick = () => {
        SFX.engine();
        haptic('light');
        chooseRouteNode(run, meta, Number(b.dataset.routeIdx));
        persistState();
        render();
      };
    });
    document.getElementById('btnScavenge').onclick = () => {
      const res = scavengeStop(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.click();
      persistState();
      render();
    };
    document.getElementById('btnRepair').onclick = () => {
      const res = campRepair(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.weld();
      renderer.triggerWeldSparks();
      persistState();
      render();
    };
    const nanoBtn = document.getElementById('btnUseNano');
    if (nanoBtn) {
      nanoBtn.onclick = () => {
        const res = useNanoRepairKit(run, meta);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold');
        renderer.triggerWeldSparks();
        showToast(res.msg);
        persistState();
        render();
      };
    }
    document.getElementById('btnRoadAirdrop').onclick = () => {
      triggerReward('截获低空军用补给（柴油+24L、废铁+16、空投钥匙+1）', () => {
        run.fuel += 24;
        run.scrap += 16;
        meta.supplyKeys += 1;
        run.lastResultText = '军用补给箱精准落在车头百米处！已拖上车：柴油 +24L、废铁 +16、军用空投钥匙 +1。';
      });
    };
  } else if (hwSubTab === 'shops') {
    elTerminal.querySelectorAll('[data-hw-shop]').forEach((b) => {
      b.onclick = () => { SFX.click(); activeHwShopId = b.dataset.hwShop; renderTerminalTab(); };
    });
    elTerminal.querySelectorAll('[data-buy-hw-offer]').forEach((b) => {
      b.onclick = () => {
        const res = buyHighwayShopOffer(run, meta, b.dataset.buyHwShop, b.dataset.buyHwOffer);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.crateOpen('gold');
        haptic('medium');
        showToast(res.msg);
        persistState();
        render();
      };
    });
  } else if (hwSubTab === 'craft') {
    elTerminal.querySelectorAll('[data-craft-id]').forEach((b) => {
      b.onclick = () => {
        const res = craftTacticalRecipe(run, meta, b.dataset.craftId);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.weld();
        haptic('light');
        showToast(res.msg);
        persistState();
        render();
      };
    });
  } else {
    elTerminal.querySelectorAll('[data-hunt-mon]').forEach((b) => {
      b.onclick = () => {
        const res = startMonsterHunt(run, meta, b.dataset.huntMon);
        if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
        SFX.engine();
        haptic('medium');
        persistState();
        render();
      };
    });
  }
}

// ==========================================
// 第一幕：前 7 天和平都市五场所（支持 12 车分类 4S 店）
// ==========================================
function renderPrepMarketsView() {
  const market = PREP_MARKETS.find((m) => m.id === activeMarketId) || PREP_MARKETS[0];
  const disc = getShopDiscount(run, meta);
  const news = getPrepNews(run.hoursLeft);
  const oldCar = getStarterCar(run.carId);
  const tradeIn = Math.round(getCarPrice(oldCar.id, run.originId, meta, 168) * 0.8);
  const shortNames = { supermarket: '仓储超市', gas_hardware: '油站五金', pharmacy: '大药房', dealership: '4S店车市', bank: '金融暗账' };

  let bodyHtml = '';
  if (market.isDealership) {
    const dealerCars = dealerFilterCat === 'all'
      ? VEHICLE_CATALOG
      : VEHICLE_CATALOG.filter((c) => c.category === dealerFilterCat);

    bodyHtml = `
      <div class="section-label">
        <span>旧车折价 ¥${tradeIn.toLocaleString()} · 12大品牌正规原厂车</span>
        <span>${run.hoursLeft < 49 ? '恐慌期车价 +10%' : '原厂现车'}</span>
      </div>
      <div class="cat-filter-bar">
        ${VEHICLE_CATEGORIES.map((cat) => `
          <button class="cat-pill ${dealerFilterCat === cat.id ? 'active' : ''}" data-dealer-cat="${cat.id}">${cat.label}</button>
        `).join('')}
      </div>
      <div class="choice-grid">
        ${dealerCars.map((c) => {
          const isCur = run.carId === c.id;
          const buyP = getCarPrice(c.id, run.originId, meta, run.hoursLeft);
          const net = Math.max(0, buyP - tradeIn);
          const canBuy = !isCur && run.cash >= net;
          return `
            <div class="pick-card car-card ${isCur ? 'selected' : ''}" style="cursor:default">
              <div class="car-thumb-wrap">
                <img class="car-thumb" src="${c.stockImageUrl}" alt="${c.stockName}" />
                <span class="car-tier-badge">${c.brand} · ${c.shortName}</span>
                <span class="car-model-badge">${c.stockModel3dUrl ? '3D模型' : '3D槽预留'}</span>
              </div>
              <div class="car-card-body">
                <div class="pick-desc" style="color:#fff;font-weight:700">${c.stockName}</div>
                <div class="pick-desc">甲${c.maxArmor} · 攻${c.baseAttack} · 挂钩${c.maxTrailers}${c.lowGroundClearance ? ' · 低趴' : ''}</div>
                <button class="small-action-btn" style="width:100%;margin-top:6px" data-buy-car="${c.id}" ${isCur || !canBuy ? 'disabled' : ''}>
                  ${isCur ? '当前原厂座驾' : canBuy ? `补差 ¥${net.toLocaleString()} 提车` : `差 ¥${(net - run.cash).toLocaleString()}`}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (market.isBank) {
    bodyHtml = `
      <div class="radio-feed" style="border-left-color:var(--ice)">
        <strong>已生效跨世暗账：¥${(meta.vaultCash || 0).toLocaleString()}</strong> ｜ <strong style="color:#fde68a">本世托管信托：¥${(run.pendingVaultDeposit || 0).toLocaleString()}</strong><br/>
        防刷规则：三项变现每世各限 1 次；存入【跨世离岸信托】的资金将在<strong>进入第 8 天末日并完成本世结算</strong>后 100% 汇入下世暗账！
      </div>
      <div class="option-list">
        ${CASH_OUT_OPTIONS.map((co) => {
          const used = run.usedCashOuts.includes(co.id);
          const gain = co.gain + (co.demoBonus && run.originId === 'demolition' ? co.demoBonus : 0);
          return `
            <div class="list-card" style="${used ? 'opacity:0.52' : ''}">
              <div class="list-card-info">
                <div class="list-card-title">${co.name} <span class="pick-tag">耗 ${co.hours}h · 限1次</span></div>
                <div class="list-card-desc">${co.desc}</div>
              </div>
              <button class="small-action-btn" data-cashout-id="${co.id}" ${used ? 'disabled' : ''}>
                ${used ? '已套空' : `+¥${gain.toLocaleString()}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
      <div class="action-grid" style="margin-top:2px">
        <button class="act-btn" data-vault-dep="20000" ${run.cash < 20000 ? 'disabled' : ''}>
          <span class="act-title">${icon('vault', 13)} 存 ¥20,000 进信托</span>
          <span class="act-sub">本世结算后留给下世买豪车</span>
        </button>
        <button class="act-btn" data-vault-dep="${run.cash}" ${run.cash <= 0 ? 'disabled' : ''}>
          <span class="act-title">${icon('gold', 13)} 全部现金存入信托</span>
          <span class="act-sub">托管 ¥${run.cash.toLocaleString()}</span>
        </button>
      </div>
    `;
  } else {
    const asc = getAscensionConfig(run.ascension || 0);
    bodyHtml = `
      <div class="option-list">
        ${market.items.map((item) => {
          const cost = Math.max(500, Math.round(item.cost * (1 - disc) * news.priceMult * asc.priceMult));
          const canBuy = run.cash >= cost;
          return `
            <div class="list-card">
              <div class="list-card-info">
                <div class="list-card-title">${item.name} <span class="pick-tag">耗 ${item.hours}h</span></div>
                <div class="list-card-desc">${item.desc}</div>
              </div>
              <button class="small-action-btn" data-buy-market="${market.id}" data-buy-item="${item.id}" ${!canBuy ? 'disabled' : ''}>
                ¥${cost.toLocaleString()}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  const ready = getPrepReadiness(run, meta);
  const flashDeal = getTodayFlashDeal(run);
  const flashCost = flashDeal ? Math.max(500, Math.round(flashDeal.cost * (1 - disc))) : 0;
  const hustleLeft = Math.max(0, 3 - (run.prepHustleCount || 0));
  const prepStats = computeVehicleStats(run, meta);
  const hustleEarn = Math.round(9500 + prepStats.maxCargo * 75 + (run.day || 1) * 1200);

  elTerminal.innerHTML = `
    <div class="news-ticker ${news.priceMult > 1 ? 'surge' : ''}">
      <div>${news.text}</div>
      <span class="news-badge">${news.label}</span>
    </div>

    <div class="readiness-bar" title="第8天极寒-42℃生存体检">
      <div class="ready-pill ${ready.hasWarmth ? 'ok' : ''}">${ready.hasWarmth ? '柴暖已备' : '缺柴暖!'}</div>
      <div class="ready-pill ${ready.hasFood ? 'ok' : ''}">${ready.hasFood ? '口粮充足' : '口粮<10天'}</div>
      <div class="ready-pill ${ready.hasFuel ? 'ok' : ''}">${ready.hasFuel ? '柴油充足' : '柴油<45L'}</div>
      <div class="ready-pill ${ready.noOverload ? 'ok' : ''}">${ready.noOverload ? '货舱健康' : '已超载!'}</div>
    </div>

    ${flashDeal ? `
      <div class="flash-deal-card ${flashDeal.bought ? 'bought' : ''}">
        <div class="list-card-info">
          <div class="list-card-title" style="color:#fde68a">${flashDeal.title}</div>
          <div class="list-card-desc">${flashDeal.desc}（耗 ${flashDeal.hours}h）</div>
        </div>
        <button class="small-action-btn" id="btnBuyFlashDeal" ${flashDeal.bought || run.cash < flashCost ? 'disabled' : ''}>
          ${flashDeal.bought ? '已抢光' : `¥${flashCost.toLocaleString()}`}
        </button>
      </div>
    ` : ''}

    <div class="radio-feed">${run.lastResultText}</div>

    <div class="market-grid-tabs">
      ${PREP_MARKETS.map((m) => `
        <button class="market-pill ${activeMarketId === m.id ? 'active' : ''}" data-market-tab="${m.id}">${shortNames[m.id] || m.name}</button>
      `).join('')}
    </div>

    <div class="market-banner" style="background-image:url('${market.banner}')">
      <div style="font-size:13px;font-weight:900;color:#fff">${market.name} <span class="pick-tag">${market.badge}</span></div>
      <div style="font-size:10.5px;color:#cbd5e1;margin-top:2px">${market.desc}</div>
    </div>

    ${bodyHtml}

    <div class="action-grid" style="margin-top:3px">
      <button class="act-btn" id="btnPrepHustle" style="grid-column:span 2;border-color:rgba(56,189,248,0.55);background:rgba(56,189,248,0.1)" ${hustleLeft <= 0 || run.hoursLeft < 10 ? 'disabled' : ''}>
        <span class="act-title" style="color:#7dd3fc">${icon('cargo', 13)} 接末日前急单包车货运（耗 10h · 净赚 +¥${hustleEarn.toLocaleString()}）</span>
        <span class="act-sub">${hustleLeft > 0 ? `利用当前货舱运力(${prepStats.maxCargo})抢赚快钱去4S店换车！剩余 ${hustleLeft}/3 次` : '前七天急单额度已跑满'}</span>
      </button>
      <button class="act-btn ad-btn" id="btnExtraPrep" ${run.adExtraPrepUsed ? 'disabled' : ''}>
        <span class="act-title">${hasMonthCard() ? `${icon('crown', 12)} 月卡直领` : `${icon('clock', 12)} 激励补给`} +24h</span>
        <span class="act-sub">${run.adExtraPrepUsed ? '本世已领取' : '多挤一整天狠囤物资'}</span>
      </button>
      <button class="act-btn" data-prep="skip_to_day8" style="border-color:var(--amber);background:var(--amber-soft)">
        <span class="act-title" style="color:#fde68a">${icon('bolt', 12)} 直接进入第 8 天</span>
        <span class="act-sub">余钱 30% 自动转入本世信托</span>
      </button>
    </div>
  `;

  const btnFlash = document.getElementById('btnBuyFlashDeal');
  if (btnFlash) {
    btnFlash.onclick = () => {
      const res = buyPrepFlashDeal(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold');
      haptic('medium');
      showToast(res.msg);
      persistState();
      render();
    };
  }
  const btnHustle = document.getElementById('btnPrepHustle');
  if (btnHustle) {
    btnHustle.onclick = () => {
      const res = doPrepHustle(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.engine();
      haptic('light');
      showToast(res.msg);
      persistState();
      render();
    };
  }

  elTerminal.querySelectorAll('[data-dealer-cat]').forEach((b) => {
    b.onclick = () => { SFX.click(); dealerFilterCat = b.dataset.dealerCat; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-market-tab]').forEach((b) => {
    b.onclick = () => { SFX.click(); activeMarketId = b.dataset.marketTab; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-buy-item]').forEach((b) => {
    b.onclick = () => {
      const res = buyPrepMarketItem(run, meta, b.dataset.buyMarket, b.dataset.buyItem);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); }
      else SFX.click();
      persistState();
      render();
    };
  });
  elTerminal.querySelectorAll('[data-buy-car]').forEach((b) => {
    b.onclick = () => {
      const res = buyOrUpgradeVehicle(run, meta, b.dataset.buyCar);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.engine();
      haptic('heavy');
      renderer.triggerWeldSparks();
      showToast(res.msg);
      persistState();
      render();
    };
  });
  elTerminal.querySelectorAll('[data-cashout-id]').forEach((b) => {
    b.onclick = () => {
      const res = executeCashOut(run, meta, b.dataset.cashoutId);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); }
      else SFX.crateOpen('gold');
      showToast(res.msg);
      persistState();
      render();
    };
  });
  elTerminal.querySelectorAll('[data-vault-dep]').forEach((b) => {
    b.onclick = () => {
      const res = depositCashToVault(run, meta, Number(b.dataset.vaultDep));
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold');
      showToast(res.msg);
      persistState();
      render();
    };
  });
  elTerminal.querySelectorAll('[data-prep]').forEach((b) => {
    b.onclick = () => {
      const res = doPrepAction(run, meta, b.dataset.prep);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      if (res.transitioned) { SFX.blackout(); haptic('heavy'); renderer.triggerBlackout(); }
      else SFX.click();
      persistState();
      render();
    };
  });
  const extraBtn = document.getElementById('btnExtraPrep');
  if (extraBtn && !run.adExtraPrepUsed) {
    extraBtn.onclick = () => triggerReward('灾变前七天额外争取 24 小时筹备窗口', () => addExtraPrepHours(run));
  }
}

// ==========================================
// Tab 2：3 阶专属分支进化树（T1→T2双路线→T3终极核心）· 14大改装 · 8车厢编组
// ==========================================
function renderTrainAssembly() {
  const stats = computeVehicleStats(run, meta);
  const car = getStarterCar(run.carId);
  const disp = getVehicleDisplay(run);
  const evoSt = getEvolutionStatus(run, meta);
  const t3St = getT3Status(run, meta);
  const isPrep = run.phase === 'prep';
  const emptySlots = Math.max(0, stats.maxTrailers - run.trailers.length);

  const origin = ORIGINS.find((o) => o.id === run.originId);
  const wbDiscount = run.fingerId === 'workbench' ? ([0, 0.25, 0.3, 0.35, 0.35, 0.4][run.fingerLevel] || 0.25) : 0;
  const zhouDisc = run.crew.some((c) => c.id === 'zhou') ? 0.1 : 0;
  const trailerWbDisc = run.fingerId === 'workbench' ? 0.25 : 0;

  const legalMods = CHASSIS_UPGRADES.filter((u) => u.phase === 'any');
  const militaryMods = CHASSIS_UPGRADES.filter((u) => u.phase === 'highway');

  const renderModCard = (up) => {
    const done = run.installedUpgrades.includes(up.id);
    const rm = RARITY_META[up.rarity];
    const lockedInPrep = isPrep && up.phase === 'highway';
    const prepCost = Math.round(up.prepCostCash * (1 - (origin?.carDiscount || 0)) * (1 - wbDiscount - zhouDisc));
    const hwCost = Math.max(6, Math.round(up.scrapCost * (1 - wbDiscount - zhouDisc)));
    const costText = isPrep ? `¥${prepCost.toLocaleString()}` : `${hwCost}废铁`;
    const counterTags = (up.counterFactions || []).map((fid) => {
      const f = MONSTER_FACTIONS[fid];
      return f ? `<span class="faction-badge" style="color:${f.color};background:${f.bg}">克${f.name.slice(0, 3)}</span>` : '';
    }).join('');

    return `
      <div class="list-card" style="${lockedInPrep ? 'opacity:0.56' : ''}">
        <div class="list-card-info">
          <div class="list-card-title">
            <span style="color:${rm.color}">${up.name}</span>
            ${counterTags}
            ${done ? '<span class="pick-tag" style="background:rgba(34,197,94,0.18);color:#86efac">已装</span>' : ''}
            ${lockedInPrep ? '<span class="locked-tag">和平禁装</span>' : ''}
          </div>
          <div class="list-card-desc">${up.desc}</div>
        </div>
        <button class="small-action-btn" data-up-id="${up.id}" ${done || lockedInPrep ? 'disabled' : ''}>
          ${done ? '已装' : lockedInPrep ? '第8天解锁' : `${isPrep ? '加装' : '焊装'} · ${costText}`}
        </button>
      </div>
    `;
  };

  elTerminal.innerHTML = `
    <div class="evolve-card ${run.evolved ? 'done' : ''}">
      <div class="list-card-title" style="justify-content:space-between">
        <span style="color:${run.evolved ? '#86efac' : '#fde68a'}">${icon('branch', 14)} ${car.brand}专属升级树 · ${disp.tierLabel}</span>
        <span class="pick-tag">${run.evolved ? disp.shortName : `武装件 ${evoSt.milInstalled}/${evoSt.milNeed}`}</span>
      </div>
      <div class="evolve-preview-row">
        <div class="evolve-thumb-box">
          <img src="${car.stockImageUrl}" alt="${car.stockName}" />
          <span class="evolve-thumb-lbl">T1 原厂 · ${car.shortName}</span>
        </div>
        <div class="evolve-arrow">&gt;&gt;</div>
        <div class="evolve-thumb-box" style="${run.evolved ? 'border-color:#22c55e' : ''}">
          <img src="${car.evoImageUrl}" alt="${car.evoName}" />
          <span class="evolve-thumb-lbl">T2/T3 重装 · ${car.evoShortName}</span>
        </div>
      </div>

      <div class="branch-grid">
        ${(car.branches || []).map((br) => {
          const isChosen = run.evolved && run.evolvedBranch === br.id;
          const dimmed = run.evolved && !isChosen;
          return `
            <div class="branch-card ${isChosen ? 'chosen' : ''}" style="${dimmed ? 'opacity:0.45' : ''}">
              <div>
                <div class="branch-title">${br.name}</div>
                <span class="branch-tag">${br.tag}</span>
                <div class="branch-desc" style="margin-top:4px">${br.desc}</div>
              </div>
              <button class="small-action-btn" style="width:100%" data-evolve-branch="${br.id}" ${run.evolved || !evoSt.canEvolve ? 'disabled' : ''}>
                ${isChosen ? '已走此路线' : run.evolved ? '未选路线' : isPrep ? '第8天开放' : evoSt.canEvolve ? `选此觉醒 (-${evoSt.scrapNeed}铁)` : `需${evoSt.milNeed}武装+${evoSt.scrapNeed}铁`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    ${t3St.available ? `
      <div class="t3-card ${t3St.unlocked ? 'done' : ''}">
        <div class="list-card-title" style="justify-content:space-between">
          <span style="color:${t3St.unlocked ? '#fde68a' : '#e9d5ff'}">${icon('crown', 14)} ${t3St.t3.name}</span>
          <span class="pick-tag">${t3St.unlocked ? 'T3 已达成' : '终极形态'}</span>
        </div>
        <div class="list-card-desc">${t3St.t3.desc}</div>
        <div class="wallet-strip" style="padding:4px 7px">
          <span>废铁 ${run.scrap}/${t3St.scrapNeed}</span>
          <span style="color:#7dd3fc">芯片 ${run.techChips || 0}/${t3St.chipNeed}</span>
          <span style="color:#86efac">晶核 ${run.bioCrystals || 0}/${t3St.crystalNeed}</span>
        </div>
        ${!t3St.unlocked ? `
          <button id="btnUpgradeT3" class="btn-ignite" style="min-height:38px;font-size:12px" ${!t3St.canUnlock ? 'disabled' : ''}>
            ${!run.evolved ? '需先完成上方 T2 分支重装觉醒' : t3St.canUnlock ? `突破 T3 终极形态【${t3St.t3.t3Title}】` : '材料不足（去「荒野狩猎」打机械/变异怪掉芯片与晶核）'}
          </button>
        ` : `<div style="font-size:11px;color:#fde68a;font-weight:800">终极车魂已融合：${t3St.t3.t3Title}</div>`}
      </div>
    ` : ''}

    <div class="section-label">
      <span>陆地列车编组（左右调位触发相邻羁绊）</span>
      <span>${isPrep ? '第8天末日后可挂接' : `${run.trailers.length}/${stats.maxTrailers} 节`}</span>
    </div>
    <div class="train-strip">
      ${Array.from({ length: emptySlots }).map(() => `
        <div class="train-slot empty">
          <div style="font-size:12px;font-weight:800">空挂钩</div>
          <div style="font-size:10px;color:var(--text-muted);margin-top:3px">${isPrep ? '末日解锁' : '下方挂接车厢'}</div>
        </div>
      `).join('')}
      ${[...run.trailers].reverse().map((trId, revIdx) => {
        const realIdx = run.trailers.length - 1 - revIdx;
        const tr = TRAILER_CATALOG.find((t) => t.id === trId);
        const star = meta.trailerBlueprints[trId] || 1;
        return `
          <div class="train-slot" style="border-color:${tr.color}">
            <img class="train-slot-img" src="${tr.imageUrl}" alt="${tr.short}" />
            <div class="train-slot-body">
              <div style="font-size:11px;font-weight:800">${tr.short}</div>
              <div style="font-size:9.5px;color:var(--amber-hi)">${star}星</div>
              <div class="train-move-row">
                <button class="move-btn" data-move-idx="${realIdx}" data-move-dir="1" ${realIdx === run.trailers.length - 1 ? 'disabled' : ''}>左移</button>
                <button class="move-btn" data-move-idx="${realIdx}" data-move-dir="-1" ${realIdx === 0 ? 'disabled' : ''}>右移</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
      <div class="train-slot head">
        <img class="train-slot-img" src="${disp.imageUrl}" alt="${disp.shortName}" />
        <div class="train-slot-body">
          <div style="font-size:11px;font-weight:800">${disp.tierLabel}</div>
          <div style="font-size:9.5px;color:var(--amber-hi)">${disp.shortName}</div>
        </div>
      </div>
    </div>

    <div class="synergy-banner">
      ${stats.activeSynergies.length > 0
        ? stats.activeSynergies.map((s) => `<div style="color:${s.color};font-weight:800">${icon('bolt', 12)} 羁绊激活【${s.name}】：${s.desc}</div>`).join('')
        : `<div style="color:var(--text-dim)">相邻羁绊组合：<strong>温室车+医疗舱</strong>（生机循环）、<strong>熔炉车+炮塔车</strong>（无限弹链）、<strong>核电舱+轨道炮</strong>（高压超频）、<strong>酒馆车+兵营车</strong>（死忠铁卫）。</div>`
      }
    </div>

    <div class="section-label" style="margin-top:3px"><span>和平合法民用改装（前7天可装 · 5件）</span><span>${isPrep ? '汽修厂花现金' : '公路花废铁'}</span></div>
    ${legalMods.map(renderModCard).join('')}

    <div class="section-label" style="margin-top:4px"><span>末日武装黑科技（第8天后解锁 · 9件含四系克制）</span><span>${isPrep ? '和平年代禁装' : '满2件可分支进化'}</span></div>
    ${militaryMods.map(renderModCard).join('')}

    <div class="section-label" style="margin-top:4px"><span>拖挂功能车厢蓝图库（8种实绘）</span><span>${isPrep ? '第8天末日解锁挂接' : '撬空投箱抽取升星'}</span></div>
    ${TRAILER_CATALOG.map((tr) => {
      const star = meta.trailerBlueprints[tr.id] || 0;
      const attached = run.trailers.includes(tr.id);
      const rm = RARITY_META[tr.rarity];
      const pairedSyn = TRAILER_SYNERGIES.find((s) => s.pair.includes(tr.id));
      const trScrap = Math.max(10, Math.round(tr.buildScrap * (1 - trailerWbDisc)));
      return `
        <div class="list-card" style="${star === 0 || isPrep ? 'opacity:0.6' : ''}">
          <img class="list-thumb" src="${tr.imageUrl}" alt="${tr.name}" />
          <div class="list-card-info">
            <div class="list-card-title">
              <span style="color:${rm.color}">${tr.name}</span>
              <span class="pick-tag" style="background:${rm.bg};color:${rm.color}">${star > 0 ? `${star}星` : '未解锁'}</span>
              ${isPrep ? '<span class="locked-tag">第8天解锁</span>' : ''}
            </div>
            <div class="list-card-desc">${tr.desc}${pairedSyn ? ` ｜ 羁绊：【${pairedSyn.name}】` : ''}</div>
          </div>
          ${star > 0
            ? `<button class="small-action-btn" data-attach-tr="${tr.id}" ${attached || isPrep ? 'disabled' : ''}>${attached ? '已挂' : isPrep ? '末日解锁' : `挂接 ${trScrap}铁`}</button>`
            : `<button class="small-action-btn ice" data-goto-gacha="1">去撬箱</button>`
          }
        </div>
      `;
    }).join('')}
  `;

  elTerminal.querySelectorAll('[data-evolve-branch]').forEach((b) => {
    b.onclick = () => {
      const res = evolveVehicle(run, meta, b.dataset.evolveBranch);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('red');
      haptic('heavy');
      renderer.triggerWeldSparks();
      viewportMode = 'car';
      showToast(`钢铁觉醒！座驾已分支蜕变为【${res.branch.name}】！`);
      persistState();
      render();
    };
  });
  const btnT3 = document.getElementById('btnUpgradeT3');
  if (btnT3) {
    btnT3.onclick = () => {
      const res = upgradeVehicleT3(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('red');
      haptic('heavy');
      renderer.triggerWeldSparks();
      viewportMode = 'car';
      showToast(res.msg);
      persistState();
      render();
    };
  }
  elTerminal.querySelectorAll('[data-up-id]').forEach((b) => {
    b.onclick = () => {
      const res = installChassisUpgrade(run, meta, b.dataset.upId);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.weld(); haptic('medium'); renderer.triggerWeldSparks(); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-attach-tr]').forEach((b) => {
    b.onclick = () => {
      const res = attachTrailer(run, meta, b.dataset.attachTr);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.weld(); haptic('heavy'); renderer.triggerWeldSparks(); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-move-idx]').forEach((b) => {
    b.onclick = () => { SFX.click(); moveTrailerOrder(run, meta, Number(b.dataset.moveIdx), Number(b.dataset.moveDir)); persistState(); render(); };
  });
  elTerminal.querySelectorAll('[data-goto-gacha]').forEach((b) => {
    b.onclick = () => { SFX.click(); activeTab = 'gacha'; render(); };
  });
}

// ==========================================
// Tab 3：车组专家 · 榜单战令 · 恩怨清算
// ==========================================
function renderSocialAndRank() {
  const stats = computeVehicleStats(run, meta);

  let content = '';
  if (socialSubTab === 'factions') {
    content = `
      <div class="section-label"><span>四大末日势力声望（贯穿故事链、商店折扣与隐藏结局）</span></div>
      ${WASTELAND_FACTIONS.map((fac) => {
        const val = run.rep?.[fac.id] || 0;
        const pct = Math.max(0, Math.min(100, Math.round(((val + 50) / 150) * 100)));
        const rankLabel = val >= 60 ? '崇拜' : val >= 30 ? '信赖' : val >= 0 ? '中立' : '敌对';
        return `
          <div class="rep-card" style="border-color:${val >= 30 ? fac.color + '88' : 'var(--border-steel)'}">
            <div class="list-card-title" style="justify-content:space-between">
              <span style="color:${fac.color}">${icon(fac.icon, 13)} ${fac.name}</span>
              <span class="pick-tag" style="color:${fac.color}">${rankLabel} · ${val}</span>
            </div>
            <div class="rep-bar-bg"><div class="rep-bar-fill" style="width:${pct}%;background:${fac.color}"></div></div>
            <div class="list-card-desc" style="${val >= 30 ? 'color:#86efac' : ''}">• ${fac.perk30}</div>
            <div class="list-card-desc" style="${val >= 60 ? 'color:#fde68a' : ''}">• ${fac.perk60}</div>
          </div>
        `;
      }).join('')}
    `;
  } else if (socialSubTab === 'crew') {
    content = `
      <div class="section-label"><span>本世车组专家（${run.crew.length}/5）</span><span>好感越高属性加成越强</span></div>
      ${CREW_CATALOG.map((def) => {
        const hired = run.crew.find((c) => c.id === def.id);
        return `
          <div class="list-card" style="${!hired ? 'opacity:0.56' : 'border-color:rgba(245,158,11,0.45)'}">
            <img class="crew-avatar" src="${def.portrait}" alt="${def.name}" />
            <div class="list-card-info">
              <div class="list-card-title">
                <span>${def.name}</span>
                <span class="pick-tag">${def.role}</span>
                ${hired ? `<span class="pick-tag" style="background:rgba(245,158,11,0.18);color:#fde68a">好感 ${hired.bond}/100</span>` : '<span class="pick-tag">未招募</span>'}
              </div>
              <div class="list-card-desc">${def.bio}</div>
              ${hired ? `
                <div style="display:flex;gap:5px;margin-top:6px">
                  <button class="small-action-btn ice" data-crew-talk="${def.id}">车内叙话</button>
                  <button class="small-action-btn" data-crew-gift="${def.id}" ${hired.giftedDay === run.day ? 'disabled' : ''}>${hired.giftedDay === run.day ? '今日已赠' : def.giftText}</button>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    `;
  } else if (socialSubTab === 'rank') {
    content = `
      <div class="section-label"><span>废土里程战令（按历史最远 ${meta.bestKm}km 免费领奖）</span></div>
      ${MILEAGE_PASS.map((tier) => {
        const claimed = meta.claimedPassKm.includes(tier.km);
        const ready = meta.bestKm >= tier.km && !claimed;
        return `
          <div class="list-card">
            <div class="list-card-info">
              <div class="list-card-title">${tier.label} <span class="pick-tag">${tier.rewardText}</span></div>
            </div>
            <button class="small-action-btn" data-claim-pass="${tier.km}" ${!ready ? 'disabled' : ''}>
              ${claimed ? '已领' : ready ? '领取' : `${meta.bestKm}/${tier.km}`}
            </button>
          </div>
        `;
      }).join('')}

      <div class="section-label" style="margin-top:4px"><span>钢铁战力榜 · 异步镜像挑战（我方战力 ${stats.combatPower}）</span></div>
      ${LEADERBOARD_NPCS.map((npc, idx) => {
        const beaten = meta.defeatedLeaderboardIds.includes(npc.id);
        const pct = getWinChancePreview(run, meta, npc.power, 'human');
        return `
          <div class="list-card">
            <div class="list-card-info">
              <div class="list-card-title">
                <span style="color:var(--amber-hi);font-family:var(--font-mono)">#${idx + 1}</span>
                <span>${npc.name}</span>
                <span class="pick-tag">战力 ${npc.power}</span>
              </div>
              <div class="list-card-desc">${npc.car}（${npc.trailers}节）｜胜算 ${pct}%｜首胜奖空投钥匙+黄金${npc.lootGold}</div>
            </div>
            <button class="small-action-btn ${beaten ? 'ice' : ''}" data-chal-npc="${npc.id}" ${run.phase !== 'highway' ? 'disabled' : ''}>
              ${beaten ? '再战' : '挑战 8L油'}
            </button>
          </div>
        `;
      }).join('')}
    `;
  } else {
    content = `
      <div class="section-label"><span>恩怨簿（${run.grudges.length} 笔）</span><span>第 8 天后可雷达锁定清算</span></div>
      ${run.grudges.length > 0 ? run.grudges.map((g, idx) => `
        <div class="list-card">
          <div class="list-card-info">
            <div class="list-card-title" style="color:${g.cleared ? '#86efac' : '#fca5a5'}">${g.name} <span class="pick-tag">${g.cleared ? '已清算' : `敌战力 ${g.power || 40}`}</span></div>
            <div class="list-card-desc">${g.note}</div>
          </div>
          <button class="small-action-btn" data-settle-g="${idx}" ${g.cleared || run.phase !== 'highway' ? 'disabled' : ''}>
            ${g.cleared ? '已了断' : '雷达清算'}
          </button>
        </div>
      `).join('') : '<div class="list-card"><div class="list-card-desc">前七天遇到前任林薇薇、极品大伯、富二代周豪、地库敞篷哥后将自动记入恩怨簿。</div></div>'}
    `;
  }

  elTerminal.innerHTML = `
    <div class="sub-tabs">
      <button class="sub-tab-btn ${socialSubTab === 'factions' ? 'active' : ''}" data-s-tab="factions">${icon('crown', 11)} 势力</button>
      <button class="sub-tab-btn ${socialSubTab === 'crew' ? 'active' : ''}" data-s-tab="crew">${icon('crew', 11)} 专家</button>
      <button class="sub-tab-btn ${socialSubTab === 'rank' ? 'active' : ''}" data-s-tab="rank">${icon('trophy', 11)} 榜单</button>
      <button class="sub-tab-btn ${socialSubTab === 'grudge' ? 'active' : ''}" data-s-tab="grudge">${icon('crosshair', 11)} 恩怨</button>
    </div>
    ${content}
  `;

  elTerminal.querySelectorAll('[data-s-tab]').forEach((b) => {
    b.onclick = () => { SFX.click(); socialSubTab = b.dataset.sTab; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-crew-talk]').forEach((b) => {
    b.onclick = () => {
      const res = talkToCrew(run, meta, b.dataset.crewTalk);
      if (res.ok) { SFX.click(); showToast(res.text); persistState(); render(); }
    };
  });
  elTerminal.querySelectorAll('[data-crew-gift]').forEach((b) => {
    b.onclick = () => {
      const res = giftCrew(run, meta, b.dataset.crewGift);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-claim-pass]').forEach((b) => {
    b.onclick = () => {
      const res = claimMileagePass(meta, Number(b.dataset.claimPass));
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-chal-npc]').forEach((b) => {
    b.onclick = () => {
      const res = challengeLeaderboardNpc(run, meta, b.dataset.chalNpc);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.engine(); showToast(res.won ? '异步车队挑战胜利！战利品已入账' : '挑战受挫，已撤回公路'); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-settle-g]').forEach((b) => {
    b.onclick = () => {
      const res = settleGrudge(run, meta, Number(b.dataset.settleG));
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
}

// ==========================================
// Tab 4：军用空投箱 & 绝密黑盒（双轨变现）
// ==========================================
function renderGachaPanel() {
  const pool = GACHA_POOLS[activeGachaPool];
  const isBB = activeGachaPool === 'blackbox';
  const keys = isBB ? meta.blackboxKeys : meta.supplyKeys;
  const goldPityLeft = pool.hardPityGold - (isBB ? meta.pity.blackboxGold : meta.pity.supplyGold);
  const mode = getMonetizationMode();
  const crateImg = isBB ? SCENE_ASSETS.crateBlackbox : SCENE_ASSETS.crateMilitary;

  elTerminal.innerHTML = `
    <div class="action-grid">
      <button class="act-btn ${!isBB ? 'ad-btn' : ''}" id="tabPoolSupply">
        <span class="act-title">${icon('crate', 13)} 军用空投箱</span>
        <span class="act-sub">拥有钥匙：${meta.supplyKeys} 把</span>
      </button>
      <button class="act-btn ${isBB ? 'ad-btn' : ''}" id="tabPoolBB">
        <span class="act-title">${icon('lock', 13)} 绝密黑盒（神话金手指）</span>
        <span class="act-sub">拥有钥匙：${meta.blackboxKeys} 把</span>
      </button>
    </div>

    <div class="crate-stage">
      <div class="event-speaker">${pool.subtitle}</div>
      <img id="crateArt" class="crate-art-img" src="${crateImg}" alt="${pool.name}" />
      <div style="font-size:11.5px;color:var(--amber-hi);font-family:var(--font-mono);margin-bottom:9px">
        距离保底${isBB ? '红/金品' : '金品'}仅差 <strong>${Math.max(1, goldPityLeft)}</strong> 抽 ｜ 当前钥匙：<strong>${keys}</strong>
      </div>
      <div class="start-actions">
        <button id="btnRoll1" class="btn-secondary" style="flex:1">撬开 1 次（1把）</button>
        <button id="btnRoll5" class="btn-ignite" style="flex:1">${icon('bolt', 14)} 五连狂撬（5把）</button>
      </div>
      <div style="margin-top:8px">
        <button id="btnToggleRates" class="mini-btn">${icon('blackbox', 11)} 概率与保底公示（App Store 3.1.1）</button>
      </div>
      ${showRateTable ? `
        <div class="rate-table">
          <strong>${pool.name} 公开掉率：</strong><br/>
          ${pool.rates.map((r) => `• ${r.label}：${r.pctText}`).join('<br/>')}<br/>
          <strong>硬保底：</strong>每 ${pool.softPityPurple} 抽必出史诗紫品及以上；每 ${pool.hardPityGold} 抽必出顶级金/红品。重复蓝图自动转碎片升星（满 5 星全属性 +72%）。
        </div>
      ` : ''}
      ${lastGachaDrops.length > 0 ? `
        <div class="drop-results">
          ${lastGachaDrops.map((d) => {
            const rm = RARITY_META[d.rarity] || RARITY_META.blue;
            return `
              <div class="drop-item" style="border-color:${rm.color};background:${rm.bg}">
                <div style="font-size:9.5px;color:${rm.color};font-weight:800">[${rm.label}] ${d.isNew ? 'NEW' : ''}</div>
                <div style="font-size:12px;font-weight:800;margin:2px 0">${d.name}</div>
                <div style="font-size:10px;color:#e2e8f0;line-height:1.3">${d.detail}</div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>

    ${mode === MONETIZATION_MODES.IAA ? `
      <div class="section-label" style="margin-top:2px"><span>TapTap H5 / 小游戏 · 纯广告补给（0版号0内购）</span><span>全自愿</span></div>
      <div class="action-grid">
        <button class="act-btn ad-btn" id="btnAdSupplyKey">
          <span class="act-title">${icon('play', 12)} 领空投钥匙 ×2</span>
          <span class="act-sub">激励视频 · 立刻撬车厢蓝图</span>
        </button>
        <button class="act-btn ad-btn" id="btnAdBBKey">
          <span class="act-title">${icon('play', 12)} 领绝密黑盒 ×1</span>
          <span class="act-sub">激励视频 · 抽神话金手指</span>
        </button>
      </div>
    ` : `
      <div class="section-label" style="margin-top:2px"><span>海外 App Store / 港澳台混变商店（演示）</span><span>USD / HKD</span></div>
      <div class="list-card" style="border-color:#c084fc;background:rgba(192,132,252,0.09)">
        <div class="list-card-info">
          <div class="list-card-title" style="color:#e9d5ff">${icon('crown', 13)} 免广告特权月卡（主力爆款）</div>
          <div class="list-card-desc">全部激励视频免看直领 + 立刻送空投钥匙 ×5、绝密黑盒 ×1</div>
        </div>
        <button class="small-action-btn" id="btnBuyMonthCard" ${hasMonthCard() ? 'disabled' : ''}>${hasMonthCard() ? '已生效' : '$3.99'}</button>
      </div>
      <div class="list-card">
        <div class="list-card-info">
          <div class="list-card-title" style="color:#fbbf24">${icon('bolt', 13)} 新手破冰首充包</div>
          <div class="list-card-desc">空投钥匙 ×5 + 黑盒 ×2 + 跨世暗账立赠 ¥50,000</div>
        </div>
        <button class="small-action-btn" id="btnBuyFirst" ${meta.firstTopupClaimed ? 'disabled' : ''}>${meta.firstTopupClaimed ? '已购' : '$0.99'}</button>
      </div>
      <div class="list-card">
        <div class="list-card-info">
          <div class="list-card-title" style="color:#38bdf8">${icon('crate', 13)} 军用空投十连补给箱</div>
          <div class="list-card-desc">军用空投钥匙 ×10 + 绝密黑盒 ×2</div>
        </div>
        <button class="small-action-btn" id="btnBuyTen">$4.99</button>
      </div>
    `}
  `;

  document.getElementById('tabPoolSupply').onclick = () => { SFX.click(); activeGachaPool = 'supply'; render(); };
  document.getElementById('tabPoolBB').onclick = () => { SFX.click(); activeGachaPool = 'blackbox'; render(); };
  document.getElementById('btnToggleRates').onclick = () => { SFX.click(); showRateTable = !showRateTable; render(); };

  const doRoll = (n) => {
    const res = rollGacha(meta, activeGachaPool, n);
    if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
    lastGachaDrops = res.results;
    const best = res.results.find((r) => r.rarity === 'red' || r.rarity === 'gold')?.rarity || 'purple';
    SFX.crateOpen(best);
    haptic(best === 'red' || best === 'gold' ? 'heavy' : 'medium');
    persistState();
    render();
    const art = document.getElementById('crateArt');
    if (art) art.classList.add('shake');
  };
  document.getElementById('btnRoll1').onclick = () => doRoll(1);
  document.getElementById('btnRoll5').onclick = () => doRoll(5);

  if (mode === MONETIZATION_MODES.IAA) {
    document.getElementById('btnAdSupplyKey').onclick = () => triggerReward('领取军用空投钥匙 ×2', () => { meta.supplyKeys += 2; });
    document.getElementById('btnAdBBKey').onclick = () => triggerReward('领取绝密黑盒钥匙 ×1', () => { meta.blackboxKeys += 1; });
  } else {
    const mc = document.getElementById('btnBuyMonthCard');
    if (mc && !hasMonthCard()) {
      mc.onclick = () => { activateMonthCard(); meta.supplyKeys += 5; meta.blackboxKeys += 1; SFX.crateOpen('gold'); showToast('已开通免广告月卡，钥匙已到账'); persistState(); render(); };
    }
    const bf = document.getElementById('btnBuyFirst');
    if (bf && !meta.firstTopupClaimed) {
      bf.onclick = () => { meta.firstTopupClaimed = true; meta.supplyKeys += 5; meta.blackboxKeys += 2; meta.vaultCash += 50000; SFX.crateOpen('gold'); showToast('首充礼包与跨世暗账 ¥50,000 已到账'); persistState(); render(); };
    }
    document.getElementById('btnBuyTen').onclick = () => { meta.supplyKeys += 10; meta.blackboxKeys += 2; SFX.crateOpen('red'); showToast('十连补给箱钥匙已到账'); persistState(); render(); };
  }
}

// ==========================================
// Tab 5：行车黑匣子（暗账遗产 / 成就结局 / 怪物图鉴 / 情报日志）
// ==========================================
function renderBlackboxPanel() {
  let content = '';
  if (bbSubTab === 'vault') {
    content = `
      <div class="list-card" style="border-color:rgba(245,158,11,0.55);background:rgba(245,158,11,0.08)">
        <div class="list-card-info">
          <div class="list-card-title" style="color:#fde68a">已生效暗账：¥${(meta.vaultCash || 0).toLocaleString()} ｜ 托管信托：¥${(run.pendingVaultDeposit || 0).toLocaleString()}</div>
          <div class="list-card-desc">轮回点：${meta.reincarnationPts || 0} ｜ 黄金 ${run.goldLoot || 0}（每块结算 ¥2,800+）｜ 晶核 ${run.bioCrystals || 0} ｜ 芯片 ${run.techChips || 0}</div>
        </div>
      </div>
      <div class="section-label"><span>永久轮回遗产天赋（6项）</span><span>跨世永久生效</span></div>
      ${HEIRLOOM_UPGRADES.map((hl) => {
        const cur = meta.heirlooms[hl.id] || 0;
        const cost = hl.baseCost + cur * 2;
        const maxed = cur >= hl.maxLv;
        return `
          <div class="list-card">
            <div class="list-card-info">
              <div class="list-card-title">${hl.name} <span class="pick-tag">Lv.${cur}/${hl.maxLv}</span></div>
              <div class="list-card-desc">${hl.desc}</div>
            </div>
            <button class="small-action-btn" data-bb-hl="${hl.id}" ${maxed || (meta.reincarnationPts || 0) < cost ? 'disabled' : ''}>
              ${maxed ? '已满' : `${cost}点升`}
            </button>
          </div>
        `;
      }).join('')}
    `;
  } else if (bbSubTab === 'tech') {
    const branchNames = { chassis: '重工底盘系', trade: '商贸外交系', tactics: '末日战术系' };
    content = `
      <div class="list-card" style="border-color:rgba(56,189,248,0.55);background:rgba(56,189,248,0.08)">
        <div class="list-card-info">
          <div class="list-card-title" style="color:#7dd3fc">跨世蓝图积分：${meta.blueprintPts || 0} ｜ 最高已通灾变：${(meta.bestAscensionCleared ?? -1) >= 0 ? `灾变 ${meta.bestAscensionCleared} 级` : '尚未首通'}</div>
          <div class="list-card-desc">12 项永久跨世科技树，专为征服灾变 1→10 级与无尽极夜深渊设计！</div>
        </div>
      </div>
      ${['chassis', 'trade', 'tactics'].map((br) => `
        <div class="section-label" style="margin-top:3px"><span>${branchNames[br]}</span><span>跨世永久生效</span></div>
        ${TECH_TREE.filter((t) => t.branch === br).map((node) => {
          const cur = getTechLevel(meta, node.id);
          const cost = node.baseCost + cur * 3;
          const maxed = cur >= node.maxLv;
          return `
            <div class="list-card">
              <div class="list-card-info">
                <div class="list-card-title">${node.name} <span class="pick-tag">Lv.${cur}/${node.maxLv}</span></div>
                <div class="list-card-desc">${node.desc}</div>
              </div>
              <button class="small-action-btn" data-bb-tc="${node.id}" ${maxed || (meta.blueprintPts || 0) < cost ? 'disabled' : ''}>
                ${maxed ? '已满' : `${cost}分升`}
              </button>
            </div>
          `;
        }).join('')}
      `).join('')}
    `;
  } else if (bbSubTab === 'codex') {
    content = `
      <div class="section-label"><span>结局图鉴（已解锁 ${meta.unlockedEndings.length}/${ENDINGS_CATALOG.length}）</span></div>
      ${ENDINGS_CATALOG.map((e) => {
        const got = meta.unlockedEndings.includes(e.id);
        return `
          <div class="list-card" style="${!got ? 'opacity:0.5' : 'border-color:rgba(245,158,11,0.45)'}">
            <div class="list-card-info">
              <div class="list-card-title">${got ? e.title : '未解锁结局'} <span class="pick-tag">${e.tier}级</span></div>
            </div>
            <span class="pick-tag" style="${got ? 'background:rgba(34,197,94,0.18);color:#86efac' : ''}">${got ? '已达成' : '待探索'}</span>
          </div>
        `;
      }).join('')}

      <div class="section-label" style="margin-top:4px"><span>成就殿堂（已点亮 ${meta.unlockedAchievements.length}/${ACHIEVEMENTS.length}）</span></div>
      ${ACHIEVEMENTS.map((a) => {
        const got = meta.unlockedAchievements.includes(a.id);
        return `
          <div class="list-card" style="${!got ? 'opacity:0.55' : 'border-color:rgba(56,189,248,0.45)'}">
            <div class="list-card-info">
              <div class="list-card-title">${a.name}</div>
              <div class="list-card-desc">${a.desc}</div>
            </div>
            <span class="pick-tag" style="${got ? 'background:rgba(34,197,94,0.18);color:#86efac' : ''}">${got ? '已领奖' : '未达成'}</span>
          </div>
        `;
      }).join('')}
    `;
  } else if (bbSubTab === 'bestiary') {
    content = `
      <div class="section-label"><span>四大谱系怪物图鉴（已击杀收录 ${meta.discoveredMonsters.length}/${MONSTER_CATALOG.length} · 累计击杀 ${meta.totalMonsterKills || 0}）</span></div>
      ${Object.values(MONSTER_FACTIONS).map((fac) => `
        <div class="list-card" style="border-color:${fac.color}55">
          <div class="list-card-info">
            <div class="list-card-title" style="color:${fac.color}">${icon(fac.icon, 13)} ${fac.name}</div>
            <div class="list-card-desc">核心弱点：${fac.weaknessText}</div>
          </div>
        </div>
      `).join('')}
      <div class="section-label" style="margin-top:4px"><span>具名怪物档案（16种）</span></div>
      ${MONSTER_CATALOG.map((m) => {
        const seen = meta.discoveredMonsters.includes(m.id);
        const fac = MONSTER_FACTIONS[m.faction];
        const mastery = getMonsterMasteryBonus(meta, m.id);
        return `
          <div class="list-card" style="${!seen ? 'opacity:0.55' : `border-color:${fac.color}66`}">
            <img class="list-thumb" src="${m.banner}" alt="${m.name}" />
            <div class="list-card-info">
              <div class="list-card-title">
                <span>${m.name}</span>
                <span class="faction-badge" style="color:${fac.color};background:${fac.bg}">${fac.name}</span>
                <span class="pick-tag">第${m.zone}战区 · 战力${m.power}</span>
              </div>
              <div class="list-card-desc">${m.trait}${mastery.kills > 0 ? ` ｜ 累计击杀 ${mastery.kills} 次${mastery.bonus > 0 ? `（${mastery.label}）` : ''}` : ''}</div>
            </div>
            <span class="pick-tag" style="${seen ? 'background:rgba(34,197,94,0.18);color:#86efac' : ''}">${seen ? (mastery.level >= 2 ? '大师' : mastery.level >= 1 ? '精通' : '已录') : '未录'}</span>
          </div>
        `;
      }).join('')}
    `;
  } else {
    content = `
      <div class="section-label"><span>本世 6 大连贯故事链追踪（历史通关 ${meta.completedArcs?.length || 0}/6）</span></div>
      ${STORY_ARCS_META.map((arc) => {
        const cur = run.arcProgress?.[arc.id] || 0;
        const done = cur >= arc.stages;
        return `
          <div class="arc-progress-card ${done ? 'done' : ''}">
            <div class="list-card-title" style="justify-content:space-between">
              <span style="color:${done ? '#86efac' : '#fde68a'}">${arc.name}</span>
              <span class="pick-tag">${done ? '已完结' : `进度 ${cur}/${arc.stages}`}</span>
            </div>
            <div class="list-card-desc">${arc.desc}</div>
          </div>
        `;
      }).join('')}
      <div class="section-label" style="margin-top:4px"><span>跨世情报密钥（${meta.intel.length} 条）</span></div>
      <div class="radio-feed">
        ${meta.intel.length > 0
          ? meta.intel.map((code) => {
              if (code === 'bunker_0714') return '• 战备防空洞门禁密码：【0714】（下世路过零伤直开）';
              if (code === 'auction_scam') return '• 黑市情报：二楼黑衣男是托儿，抬价坑杀必胜';
              if (code === 'tower_9901') return '• 血雾气象实验塔密钥：【9901】（解锁 S+ 真结局铁证）';
              return `• ${code}`;
            }).join('\n')
          : '暂未收录隐藏密钥。公路上留意「荒野路碑」、去「黑匣典当行」或培养沈秋好感即可解锁。'}
      </div>
      <div class="section-label"><span>七大天灾与五大 1000km 战区</span></div>
      ${DISASTER_TIMELINE.map((d) => `
        <div class="list-card" style="${run.day >= d.day ? 'border-color:rgba(239,68,68,0.45)' : ''}">
          <div class="list-card-info">
            <div class="list-card-title">第 ${d.day} 天 · ${d.name} <span class="pick-tag">${d.outsideTemp}℃</span></div>
            <div class="list-card-desc">${d.desc}</div>
          </div>
        </div>
      `).join('')}
      <div class="section-label"><span>最近行车电台记录</span></div>
      <div class="radio-feed" style="font-size:11px">${run.logs.slice(0, 14).join('\n')}</div>
    `;
  }

  elTerminal.innerHTML = `
    <div class="sub-tabs">
      <button class="sub-tab-btn ${bbSubTab === 'vault' ? 'active' : ''}" data-bb-tab="vault">${icon('vault', 11)} 暗账</button>
      <button class="sub-tab-btn ${bbSubTab === 'tech' ? 'active' : ''}" data-bb-tab="tech">${icon('chip', 11)} 科技</button>
      <button class="sub-tab-btn ${bbSubTab === 'codex' ? 'active' : ''}" data-bb-tab="codex">${icon('star', 11)} 成就</button>
      <button class="sub-tab-btn ${bbSubTab === 'bestiary' ? 'active' : ''}" data-bb-tab="bestiary">${icon('book', 11)} 怪物</button>
      <button class="sub-tab-btn ${bbSubTab === 'intel' ? 'active' : ''}" data-bb-tab="intel">${icon('blackbox', 11)} 剧情</button>
    </div>
    ${content}
  `;

  elTerminal.querySelectorAll('[data-bb-tab]').forEach((b) => {
    b.onclick = () => { SFX.click(); bbSubTab = b.dataset.bbTab; renderTerminalTab(); };
  });
  elTerminal.querySelectorAll('[data-bb-hl]').forEach((b) => {
    b.onclick = () => {
      const res = upgradeHeirloom(meta, b.dataset.bbHl);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
  elTerminal.querySelectorAll('[data-bb-tc]').forEach((b) => {
    b.onclick = () => {
      const res = upgradeTechNode(meta, b.dataset.bbTc);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('gold'); showToast(res.msg); persistState(); render();
    };
  });
}

// ==========================================
// 底部五键物理拨片 Tab（纯 SVG 无 Emoji）
// ==========================================
function renderBottomTabs() {
  const totalKeys = meta.supplyKeys + meta.blackboxKeys;
  const claimablePass = MILEAGE_PASS.filter((t) => meta.bestKm >= t.km && !meta.claimedPassKm.includes(t.km)).length;
  const evoSt = getEvolutionStatus(run, meta);
  const t3St = getT3Status(run, meta);
  const trainDot = evoSt.canEvolve ? 'T2' : t3St.canUnlock ? 'T3' : '';

  const hasBountyReady = (run.bounties || []).some((b) => {
    const def = RUN_BOUNTIES_DEF.find((d) => d.id === b.id);
    return def && !b.claimed && (b.progress || 0) >= def.target;
  });
  const termDot = run.activeCombat ? '战'
    : (run.pendingRelicChoices?.length > 0) ? '选'
    : run.pendingEvent ? '!'
    : hasBountyReady ? '奖' : '';

  const tabs = [
    { id: 'terminal', ico: run.phase === 'prep' ? 'shop' : 'radar', label: run.phase === 'prep' ? '超市车行' : '公路商猎', dot: termDot },
    { id: 'train',    ico: 'wrench',   label: '进化改装', dot: trainDot },
    { id: 'social',   ico: 'trophy',   label: '势力榜单', dot: claimablePass > 0 ? String(claimablePass) : '' },
    { id: 'gacha',    ico: 'crate',    label: '撬空投箱', dot: totalKeys > 0 ? String(totalKeys) : '' },
    { id: 'blackbox', ico: 'blackbox', label: '黑匣科技', dot: '' },
  ];

  elTabs.innerHTML = tabs.map((t) => `
    <button class="tab-btn ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
      ${icon(t.ico, 16)}
      <span>${t.label}</span>
      ${t.dot ? `<span class="tab-dot">${t.dot}</span>` : ''}
    </button>
  `).join('');

  elTabs.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => { SFX.click(); activeTab = b.dataset.tab; render(); };
  });
}

// ==========================================
// 终局 / 转世清算弹窗
// ==========================================
function renderEndingModal() {
  const e = run.ending;
  if (!e) return;
  elModal.classList.remove('hidden');
  elModal.innerHTML = `
    <div class="modal-box" style="text-align:center">
      <div class="sheet-handle"></div>
      <div class="event-speaker">${e.victory ? 'SANCTUARY REACHED // 赤道新纪元' : 'BLACKBOX TRANSMISSION // 转世资产清算'}</div>
      <div class="grade-badge">${e.grade} 级评定</div>
      <h3 class="modal-title">${e.title}</h3>
      <p class="event-text" style="text-align:left">${e.desc}</p>
      <div class="radio-feed" style="text-align:left;margin-bottom:12px">
        • 本世战绩：灾变 ${run.ascension || 0} 级 ｜ 第 ${run.day} 天 ｜ ${run.km}km ｜ 猎杀怪物 ${run.monsterKills || 0} 只<br/>
        ${e.unlockedNextAsc ? `• <strong style="color:#fda4af">新难度解锁：已开启【灾变 ${e.newMaxAsc} 级】！</strong><br/>` : ''}
        ${e.trustSettled > 0 ? `• <strong style="color:#7dd3fc">本世托管信托回传：+¥${e.trustSettled.toLocaleString()}</strong><br/>` : ''}
        • <strong style="color:#fde68a">转世战绩继承金：+¥${(e.rewardInheritanceCash || 0).toLocaleString()}</strong>（下世暗账总额 ¥${(meta.vaultCash || 0).toLocaleString()}）<br/>
        • 永久传承：轮回点 +${e.rewardReincarnationPts || 0} ｜ <strong style="color:#7dd3fc">蓝图积分 +${e.rewardBlueprintPts || 0}</strong> ｜ 空投 +${e.rewardSupplyKeys}${e.rewardBlackboxKeys > 0 ? ` ｜ 黑盒 +${e.rewardBlackboxKeys}` : ''}${e.doubled ? '（已翻倍）' : ''}
      </div>
      <div class="option-list">
        ${e.canEnterEndless ? `
          <button id="btnEnterEndless" class="act-btn" style="align-items:center;text-align:center;border-color:#c084fc;background:rgba(192,132,252,0.18)">
            <span class="act-title" style="color:#e9d5ff">${icon('flame', 13)} 冲破赤道巨门 · 开启无尽极夜远征 (1000km → ∞)</span>
            <span class="act-sub">满甲补油继续冲击深渊环带霸主，狂刷蓝图积分与全服里程纪录！</span>
          </button>
        ` : ''}
        ${!e.victory && !run.reviveUsed ? `
          <button id="btnRevive" class="act-btn ad-btn" style="align-items:center;text-align:center">
            <span class="act-title">${hasMonthCard() ? `${icon('crown', 13)} 月卡免看` : `${icon('play', 12)} 激励续命`} · 启动备用核电池原地复活</span>
            <span class="act-sub">每世限 1 次，恢复 65% 车甲与 28L 应急柴油</span>
          </button>
        ` : ''}
        ${!e.doubled ? `
          <button id="btnDoubleReward" class="act-btn ad-btn" style="align-items:center;text-align:center">
            <span class="act-title">${hasMonthCard() ? `${icon('crown', 13)} 月卡免看` : `${icon('play', 12)} 激励翻倍`} · 继承金 + 轮回点 + 钥匙全部 ×2</span>
          </button>
        ` : ''}
        <button id="btnReincarnate" class="btn-ignite">${icon('bolt', 15)} 带着资金与黑匣子转世回前七天</button>
      </div>
    </div>
  `;

  const endlessBtn = document.getElementById('btnEnterEndless');
  if (endlessBtn) {
    endlessBtn.onclick = () => {
      const res = enterEndlessMode(run, meta);
      if (!res.ok) { SFX.warn(); showToast(res.msg); return; }
      SFX.crateOpen('red');
      haptic('heavy');
      elModal.classList.add('hidden');
      showToast('已冲破赤道巨门，正式进入无尽极夜深渊远征！');
      persistState();
      render();
    };
  }
  const revBtn = document.getElementById('btnRevive');
  if (revBtn) {
    revBtn.onclick = () => triggerReward('紧急启动备用核电池原地复活', () => { reviveRun(run, meta); elModal.classList.add('hidden'); });
  }
  const dblBtn = document.getElementById('btnDoubleReward');
  if (dblBtn) {
    dblBtn.onclick = () => triggerReward('转世继承金、轮回点与空投钥匙全部翻倍', () => doubleEndingRewards(run, meta));
  }
  document.getElementById('btnReincarnate').onclick = () => {
    SFX.engine();
    elModal.classList.add('hidden');
    run = null;
    removeKey(ACTIVE_RUN_KEY);
    savedActiveRun = null;
    renderer.setState(null, meta);
    saveJson(META_KEY, meta);
    render();
  };
}

render();
