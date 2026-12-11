// 平台桥接抽象层：统一收口存档、广告/内购双轨、震动反馈
// 后续对接 TapTap H5 SDK 或 Capacitor (iOS App Store StoreKit + AdMob) 时只需替换本文件内部实现

const STORAGE_PREFIX = 'zcwgdl.v1.';

export const MONETIZATION_MODES = {
  IAA: 'iaa',       // 国内 TapTap H5 / 小游戏：纯激励视频驱动开箱
  HYBRID: 'hybrid', // 海外 App Store / Google Play：免广告月卡 + 战令 + 空投内购混变
};

let currentMode = MONETIZATION_MODES.IAA;
let monthCardActive = false;
let userSettings = {
  muted: false,
  volume: 0.8,
  haptics: true,
  fontScale: 'normal', // 'normal' | 'large'
  fastMode: false,
  autoBattle: false,
};

export function initPlatform() {
  try {
    const savedMode = localStorage.getItem(STORAGE_PREFIX + 'monetization_mode');
    if (savedMode === MONETIZATION_MODES.IAA || savedMode === MONETIZATION_MODES.HYBRID) {
      currentMode = savedMode;
    }
    monthCardActive = localStorage.getItem(STORAGE_PREFIX + 'month_card') === '1';
    const rawSettings = localStorage.getItem(STORAGE_PREFIX + 'settings');
    if (rawSettings) {
      userSettings = { ...userSettings, ...JSON.parse(rawSettings) };
    }
  } catch (e) {
    // 内存兜底
  }
}

export function getSettings() {
  return { ...userSettings };
}

export function updateSettings(patch) {
  userSettings = { ...userSettings, ...(patch || {}) };
  try {
    localStorage.setItem(STORAGE_PREFIX + 'settings', JSON.stringify(userSettings));
  } catch (e) {}
  return getSettings();
}

export function clearAllSaves() {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch (e) {}
}

export function getMonetizationMode() {
  return currentMode;
}

export function setMonetizationMode(mode) {
  currentMode = mode === MONETIZATION_MODES.HYBRID ? MONETIZATION_MODES.HYBRID : MONETIZATION_MODES.IAA;
  try {
    localStorage.setItem(STORAGE_PREFIX + 'monetization_mode', currentMode);
  } catch (e) {}
  return currentMode;
}

export function hasMonthCard() {
  return monthCardActive;
}

export function activateMonthCard() {
  monthCardActive = true;
  try {
    localStorage.setItem(STORAGE_PREFIX + 'month_card', '1');
  } catch (e) {}
}

export function saveJson(key, value) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadJson(key, fallback = null) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

export function removeKey(key) {
  try {
    localStorage.removeItem(STORAGE_PREFIX + key);
  } catch (e) {}
}

export function haptic(style = 'light') {
  if (!userSettings.haptics) return;
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(style === 'heavy' ? 35 : style === 'medium' ? 18 : 8);
    }
  } catch (e) {}
}

// 激励视频统一入口：若已开通免广告月卡则直接免看发奖
export function requestRewardedAction({ reason, onReward, onShowModal }) {
  if (monthCardActive) {
    haptic('medium');
    onReward({ skippedByMonthCard: true });
    return;
  }
  if (typeof onShowModal === 'function') {
    onShowModal({ reason, onComplete: () => onReward({ skippedByMonthCard: false }) });
  } else {
    onReward({ skippedByMonthCard: false });
  }
}
