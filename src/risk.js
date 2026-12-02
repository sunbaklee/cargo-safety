// Demo-only risk model. Not a validated vehicle safety model.

export const DEFAULTS = Object.freeze({
  capacityKg: 500,
  refSpeedKmh: 100,
  refTiltDeg: 20,
  forcedTiltDeg: 20,
  hysteresis: 3,
});

export const THRESHOLDS = Object.freeze({ caution: 40, danger: 70 });

const RANK = { normal: 0, caution: 1, danger: 2 };

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function isValidLoad(v) {
  return isNum(v) && v >= 0;
}

/** Forced-danger tilt: whole degrees from 1 to 90. */
export function isValidForcedTilt(v) {
  return Number.isInteger(v) && v >= 1 && v <= 90;
}

export function isValidCapacity(v) {
  return isNum(v) && v > 0;
}

/**
 * Returns { score, forced: string[] } or null when any input is missing or invalid.
 * Missing values are never replaced with 0.
 */
export function computeRisk(input, cfg = DEFAULTS) {
  const { loadKg, speedKmh, tiltDeg, capacityKg = cfg.capacityKg } = input;
  if (!isValidLoad(loadKg) || !isNum(speedKmh) || speedKmh < 0 || !isNum(tiltDeg) || !isValidCapacity(capacityKg)) {
    return null;
  }
  const L = clamp(loadKg / capacityKg, 0, 1);
  const V = clamp(speedKmh / cfg.refSpeedKmh, 0, 1);
  const T = clamp(Math.abs(tiltDeg) / cfg.refTiltDeg, 0, 1);
  const score = Math.round(100 * (0.4 * L + 0.4 * V * V + 0.2 * T));

  const forced = [];
  if (loadKg > capacityKg) forced.push('기준 적재량 초과');
  if (Math.abs(tiltDeg) >= cfg.forcedTiltDeg) forced.push(`기울기 ${cfg.forcedTiltDeg}° 이상`);
  return { score, forced };
}

/** Caution and danger start scores: whole numbers, 1 <= caution < danger <= 100. */
export function isValidThresholds(t) {
  return !!t && Number.isInteger(t.caution) && Number.isInteger(t.danger)
    && t.caution >= 1 && t.caution < t.danger && t.danger <= 100;
}

/** Raw level from a score with no hysteresis. */
export function rawLevel(score, th = THRESHOLDS) {
  if (score >= th.danger) return 'danger';
  if (score >= th.caution) return 'caution';
  return 'normal';
}

/**
 * Level with downward hysteresis: stepping down requires the score to fall
 * `h` points below the boundary of the current level.
 */
export function levelWithHysteresis(score, prev, h = DEFAULTS.hysteresis, th = THRESHOLDS) {
  const next = rawLevel(score, th);
  if (!prev || !(prev in RANK) || RANK[next] >= RANK[prev]) return next;
  const boundary = prev === 'danger' ? th.danger : th.caution;
  if (score > boundary - 1 - h) return prev;
  return next;
}

/** Tilt-only fallback when the link is down: <5 normal, <10 caution, else danger. */
export function tiltOnlyLevel(tiltDeg) {
  if (!isNum(tiltDeg)) return null;
  const a = Math.abs(tiltDeg);
  if (a < 5) return 'normal';
  if (a < 10) return 'caution';
  return 'danger';
}
