import { computeRisk, levelWithHysteresis, tiltOnlyLevel, DEFAULTS, THRESHOLDS } from './risk.js';

export const SCENARIOS = {
  live: '정상 수신',
  tilt_only: '통신 끊김',
  off: '스위치 OFF',
  error: '센서 오류',
};

/**
 * Produces a telemetry message shaped like the Arduino's, from slider values.
 * Same formula as the firmware; hysteresis keeps the previous level.
 */
export function createSimulator() {
  let seq = 0;
  let prevLevel = null;
  return function step({ loadKg, speedKmh, tiltDeg, capacityKg, scenario, thresholds = THRESHOLDS, forcedTiltDeg = DEFAULTS.forcedTiltDeg }) {
    seq += 1;
    const base = { type: 'telemetry', seq, tiltDeg, enabled: true, mode: 'live', inputValid: true, risk: null, level: null };
    if (scenario === 'off') return { ...base, enabled: false };
    if (scenario === 'error') return { ...base, mode: 'error', tiltDeg: null };
    if (scenario === 'tilt_only') return { ...base, mode: 'tilt_only', level: tiltOnlyLevel(tiltDeg) };

    const r = computeRisk({ loadKg, speedKmh, tiltDeg, capacityKg }, { ...DEFAULTS, forcedTiltDeg });
    if (!r) {
      prevLevel = null;
      return { ...base, inputValid: false };
    }
    prevLevel = levelWithHysteresis(r.score, prevLevel, DEFAULTS.hysteresis, thresholds);
    return { ...base, risk: r.score, level: r.forced.length ? 'danger' : prevLevel };
  };
}
