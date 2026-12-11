// 轻量零依赖 Web Audio 工业音效合成（按键咔嗒、焊枪火花、引擎启动、空投撬箱金光、断电警报）

let audioCtx = null;
let muted = false;
let masterVolume = 0.8;

function ensureCtx() {
  if (muted || masterVolume <= 0.01) return null;
  if (!audioCtx && typeof window !== 'undefined') {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isMuted() {
  return muted;
}

export function setMuted(val) {
  muted = !!val;
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function getVolume() {
  return masterVolume;
}

export function setVolume(v) {
  masterVolume = Math.max(0, Math.min(1, Number(v) || 0));
  return masterVolume;
}

function tone(freq, dur, type = 'square', gainVal = 0.06, endFreq = null) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
  const scaledGain = Math.max(0.001, gainVal * masterVolume);
  gain.gain.setValueAtTime(scaledGain, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur);
}

export const SFX = {
  click: () => tone(420, 0.045, 'square', 0.04, 240),
  hit: () => {
    tone(140, 0.11, 'sawtooth', 0.08, 42);
    setTimeout(() => tone(90, 0.09, 'square', 0.06, 36), 55);
  },
  shield: () => tone(520, 0.14, 'sine', 0.06, 780),
  engine: () => {
    tone(78, 0.24, 'sawtooth', 0.07, 130);
    setTimeout(() => tone(115, 0.16, 'triangle', 0.05, 95), 90);
  },
  weld: () => {
    tone(680, 0.07, 'sawtooth', 0.05, 1280);
    setTimeout(() => tone(940, 0.1, 'square', 0.05, 420), 65);
  },
  blackout: () => {
    tone(220, 0.45, 'sawtooth', 0.09, 38);
    setTimeout(() => tone(140, 0.35, 'square', 0.06, 55), 180);
  },
  crateOpen: (rarity) => {
    const high = rarity === 'red' || rarity === 'gold';
    tone(260, 0.09, 'triangle', 0.07, 520);
    setTimeout(() => tone(high ? 587 : 440, 0.12, 'triangle', 0.08), 90);
    if (high) setTimeout(() => tone(880, 0.26, 'sine', 0.09, 1046), 190);
  },
  warn: () => {
    tone(520, 0.08, 'square', 0.05);
    setTimeout(() => tone(410, 0.12, 'square', 0.05), 100);
  },
};
