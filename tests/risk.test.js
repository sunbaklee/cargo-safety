import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeRisk, rawLevel, levelWithHysteresis, tiltOnlyLevel } from '../src/risk.js';

const at = (loadKg, speedKmh, tiltDeg = 8.2) => computeRisk({ loadKg, speedKmh, tiltDeg, capacityKg: 500 });

test('plan examples', () => {
  assert.equal(at(200, 30).score, 28);
  assert.equal(at(350, 60).score, 51);
  assert.equal(at(450, 90).score, 77);
});

test('score never decreases as load or speed rise at fixed tilt', () => {
  let prev = -1;
  for (let kg = 0; kg <= 600; kg += 25) {
    const s = at(kg, 60).score;
    assert.ok(s >= prev);
    prev = s;
  }
  prev = -1;
  for (let v = 0; v <= 140; v += 5) {
    const s = at(350, v).score;
    assert.ok(s >= prev);
    prev = s;
  }
});

test('boundaries 39/40 and 69/70', () => {
  assert.equal(rawLevel(39), 'normal');
  assert.equal(rawLevel(40), 'caution');
  assert.equal(rawLevel(69), 'caution');
  assert.equal(rawLevel(70), 'danger');
});

test('downward hysteresis of 3 points', () => {
  assert.equal(levelWithHysteresis(38, 'caution'), 'caution');
  assert.equal(levelWithHysteresis(37, 'caution'), 'caution');
  assert.equal(levelWithHysteresis(36, 'caution'), 'normal');
  assert.equal(levelWithHysteresis(67, 'danger'), 'danger');
  assert.equal(levelWithHysteresis(66, 'danger'), 'caution');
  assert.equal(levelWithHysteresis(40, 'normal'), 'caution');
});

test('invalid inputs are rejected, not zeroed', () => {
  assert.equal(computeRisk({ loadKg: -1, speedKmh: 10, tiltDeg: 0 }), null);
  assert.equal(computeRisk({ loadKg: NaN, speedKmh: 10, tiltDeg: 0 }), null);
  assert.equal(computeRisk({ loadKg: 100, speedKmh: null, tiltDeg: 0 }), null);
  assert.equal(computeRisk({ loadKg: 100, speedKmh: 10, tiltDeg: undefined }), null);
  assert.equal(computeRisk({ loadKg: 100, speedKmh: 10, tiltDeg: 0, capacityKg: 0 }), null);
});

test('forced alarms are reported separately from the score', () => {
  const over = at(520, 10);
  assert.deepEqual(over.forced, ['기준 적재량 초과']);
  const steep = computeRisk({ loadKg: 100, speedKmh: 10, tiltDeg: -20, capacityKg: 500 });
  assert.deepEqual(steep.forced, ['기울기 20° 이상']);
});

test('tilt-only fallback levels', () => {
  assert.equal(tiltOnlyLevel(4.9), 'normal');
  assert.equal(tiltOnlyLevel(5), 'caution');
  assert.equal(tiltOnlyLevel(-12), 'danger');
  assert.equal(tiltOnlyLevel(null), null);
});

test('custom thresholds move the level boundaries and hysteresis', async () => {
  const { isValidThresholds } = await import('../src/risk.js');
  const th = { caution: 30, danger: 60 };
  assert.equal(rawLevel(29, th), 'normal');
  assert.equal(rawLevel(30, th), 'caution');
  assert.equal(rawLevel(60, th), 'danger');
  assert.equal(levelWithHysteresis(57, 'danger', 3, th), 'danger');
  assert.equal(levelWithHysteresis(56, 'danger', 3, th), 'caution');
  assert.ok(isValidThresholds({ caution: 40, danger: 70 }));
  assert.ok(!isValidThresholds({ caution: 70, danger: 70 }));
  assert.ok(!isValidThresholds({ caution: 0, danger: 50 }));
  assert.ok(!isValidThresholds({ caution: 40.5, danger: 70 }));
  assert.ok(!isValidThresholds({ caution: 40, danger: 101 }));
});

test('forced tilt threshold is configurable', async () => {
  const { DEFAULTS, isValidForcedTilt } = await import('../src/risk.js');
  const r = computeRisk({ loadKg: 100, speedKmh: 10, tiltDeg: 12, capacityKg: 500 }, { ...DEFAULTS, forcedTiltDeg: 10 });
  assert.deepEqual(r.forced, ['기울기 10° 이상']);
  assert.deepEqual(at(100, 10, 12).forced, []);
  assert.ok(isValidForcedTilt(15));
  assert.ok(!isValidForcedTilt(0));
  assert.ok(!isValidForcedTilt(91));
  assert.ok(!isValidForcedTilt(12.5));
});
