import { DEFAULTS, THRESHOLDS, isValidLoad, isValidCapacity, isValidThresholds, isValidForcedTilt, tiltOnlyLevel } from './risk.js';
import { createSimulator, SCENARIOS } from './simulator.js';
import { watchSpeed, isStale } from './gps.js';
import { createTransport } from './transport.js';
import { renderSignal, renderReadings, drawChart } from './dashboard.js';

const $ = (id) => document.getElementById(id);
const STALE_MS = 3000;

const state = {
  mode: null, // set by setMode() in init()
  loadKg: 350,
  capacityKg: DEFAULTS.capacityKg,
  sim: { speedKmh: 60, tiltDeg: 8.2, scenario: 'live' },
  // Device mode only: real tilt from the sensor, speed from the slider (e.g. while parked).
  speedSim: false,
  link: { transport: null, connected: false, connecting: false, lastMsg: '' },
  telemetry: null,
  telemetryAt: 0,
  gps: { on: false, speedKmh: null, at: 0, stop: null },
  history: [],
  seq: 0,
  // Buzzer pattern per level, sent to the device: 0 = off, 1 = continuous, otherwise on/off period in ms.
  buzz: { caution: 700, danger: 200 },
  // Score at which caution / danger start. Sent to the device so its LEDs match the app.
  thresholds: { ...THRESHOLDS },
  // Tilt (deg) at or above which the level is forced to danger.
  forcedTiltDeg: DEFAULTS.forcedTiltDeg,
};

const BUZZ_OPTIONS = [
  [0, '울리지 않음'],
  [700, '느리게 (0.7초)'],
  [200, '빠르게 (0.2초)'],
  [1, '계속 울림'],
];
const BUZZ_KEY = 'cargo-safety.buzz';

function loadBuzz() {
  try {
    const saved = JSON.parse(localStorage.getItem(BUZZ_KEY));
    const ok = (v) => BUZZ_OPTIONS.some(([ms]) => ms === v);
    if (saved && ok(saved.caution) && ok(saved.danger)) state.buzz = saved;
  } catch {
    // Storage unavailable: keep defaults.
  }
}

const THRESHOLD_KEY = 'cargo-safety.thresholds';

function loadThresholds() {
  try {
    const saved = JSON.parse(localStorage.getItem(THRESHOLD_KEY));
    if (isValidThresholds(saved)) state.thresholds = { caution: saved.caution, danger: saved.danger };
  } catch {
    // Storage unavailable: keep defaults.
  }
}

function saveThresholds() {
  try {
    localStorage.setItem(THRESHOLD_KEY, JSON.stringify(state.thresholds));
  } catch {
    // Storage unavailable: the setting still applies for this session.
  }
}

const FORCED_TILT_KEY = 'cargo-safety.forcedTilt';

function loadForcedTilt() {
  try {
    const saved = JSON.parse(localStorage.getItem(FORCED_TILT_KEY));
    if (isValidForcedTilt(saved)) state.forcedTiltDeg = saved;
  } catch {
    // Storage unavailable: keep default.
  }
}

function saveForcedTilt() {
  try {
    localStorage.setItem(FORCED_TILT_KEY, JSON.stringify(state.forcedTiltDeg));
  } catch {
    // Storage unavailable: the setting still applies for this session.
  }
}

function saveBuzz() {
  try {
    localStorage.setItem(BUZZ_KEY, JSON.stringify(state.buzz));
  } catch {
    // Storage unavailable: the setting still applies for this session.
  }
}

const simulate = createSimulator();
// Fallback calculator for when the device reports no valid input; keeps its own hysteresis.
const localCalc = createSimulator();

/* ---------- Derived view ---------- */

function speedNow() {
  if (state.mode === 'sim') return { speedKmh: state.sim.speedKmh, valid: true, source: '시뮬레이션' };
  if (state.speedSim) return { speedKmh: state.sim.speedKmh, valid: true, source: '시뮬레이션 속도' };
  if (!state.gps.on) return { speedKmh: null, valid: false, source: 'GPS 꺼짐' };
  // GPS often stops reporting while parked, so the latest known speed is kept and its age shown.
  if (state.gps.speedKmh === null) return { speedKmh: null, valid: false, source: 'GPS 미측정' };
  const source = isStale(state.gps.at) ? `GPS · ${Math.round((Date.now() - state.gps.at) / 1000)}초 전 값` : 'GPS';
  return { speedKmh: state.gps.speedKmh, valid: true, source };
}

function forcedReasons(tiltDeg) {
  const r = [];
  if (state.loadKg > state.capacityKg) r.push('기준 적재량 초과');
  if (typeof tiltDeg === 'number' && Math.abs(tiltDeg) >= state.forcedTiltDeg) r.push(`기울기 ${state.forcedTiltDeg}° 이상`);
  return r;
}

function deriveView(now = Date.now()) {
  const speed = speedNow();
  if (state.mode === 'device' && !state.link.connected) {
    return {
      status: 'idle', lamp: 'off', score: null,
      meta: state.link.connecting ? '연결하는 중입니다' : state.link.lastMsg || '기기를 연결하세요',
    };
  }
  const t = state.telemetry;
  if (!t || now - state.telemetryAt > STALE_MS) {
    return { status: 'unknown', lamp: 'blink', score: null, meta: '수신이 3초 이상 끊겼습니다' };
  }
  // Simulated values are labelled as such so they are never mistaken for live readings.
  const ago = state.mode === 'sim' ? '시뮬레이션 값' : `수신 ${((now - state.telemetryAt) / 1000).toFixed(1)}초 전`;
  if (t.enabled === false) return { status: 'off', lamp: 'off', score: null, meta: '스위치가 꺼져 있습니다' };
  if (t.mode === 'error') return { status: 'error', lamp: 'blink', score: null, meta: '센서 연결을 확인하세요' };
  if (t.mode === 'tilt_only') {
    const lv = t.level ?? tiltOnlyLevel(t.tiltDeg);
    const word = { normal: '정상', caution: '주의', danger: '위험' }[lv] ?? '미확정';
    return { status: 'tilt_only', lamp: lv === 'danger' ? 'red' : 'blink', score: null, meta: `통신 끊김 · 기울기 ${word}` };
  }
  if (!speed.valid) return { status: 'unknown', lamp: 'blink', score: null, meta: '속도가 측정되지 않았습니다' };
  if (!t.inputValid || typeof t.risk !== 'number' || !t.level) {
    return { status: 'unknown', lamp: 'blink', score: null, meta: '입력값을 확인하세요' };
  }
  const forced = forcedReasons(t.tiltDeg);
  const level = forced.length ? 'danger' : t.level;
  const lamp = { normal: 'green', caution: 'yellow', danger: 'red' }[level];
  const meta = t.localCalc ? `${ago} · 앱 계산값` : ago;
  return { status: level, lamp, score: t.risk, meta, forced };
}

/* ---------- Render loop ---------- */

let lastView = null;

function render() {
  const view = deriveView();
  // Avoid re-announcing identical status text to screen readers every tick.
  const key = `${view.status}|${view.score}|${view.forced?.join()}|${view.meta.startsWith('수신') ? '' : view.meta}`;
  if (key !== lastView || view.meta.startsWith('수신')) renderSignal(view);  lastView = key;
  const speed = speedNow();
  renderReadings({
    speedKmh: speed.speedKmh,
    speedSource: speed.source,
    tiltDeg: state.telemetry && Date.now() - state.telemetryAt <= STALE_MS ? state.telemetry.tiltDeg : null,
    capacityKg: state.capacityKg,
  });
  return view;
}

function tickSim() {
  if (state.mode !== 'sim') return;
  state.telemetry = simulate({ loadKg: state.loadKg, capacityKg: state.capacityKg, ...state.sim, thresholds: state.thresholds, forcedTiltDeg: state.forcedTiltDeg });
  state.telemetryAt = Date.now();
}

function tickSecond() {
  const view = deriveView();
  const speed = speedNow();
  state.history.push({
    at: Date.now(),
    score: typeof view.score === 'number' ? view.score : null,
    status: view.status,
    loadKg: state.loadKg,
    speedKmh: speed.speedKmh,
    tiltDeg: state.telemetry?.tiltDeg ?? null,
  });
  if (state.history.length > 60) state.history.shift();
  drawChart($('chart'), state.history, state.thresholds);
  sendInput();
}

/* ---------- Device link ---------- */

// Sends the latest load/speed to the device. Called every second and right after any value changes,
// so the device never computes from an older input than the app is showing.
function sendInput() {
  if (state.mode !== 'device' || !state.link.connected) return;
  const speed = speedNow();
  state.seq += 1;
  state.link.transport.send({
    type: 'input', seq: state.seq, loadKg: state.loadKg,
    speedKmh: speed.valid ? Math.round(speed.speedKmh * 10) / 10 : null,
    capacityKg: state.capacityKg, speedValid: speed.valid,
    buzzCaution: state.buzz.caution, buzzDanger: state.buzz.danger,
    cautionAt: state.thresholds.caution, dangerAt: state.thresholds.danger,
    forcedTilt: state.forcedTiltDeg,
  }).catch(() => {});
}

/* ---------- Zero calibration ---------- */

// The device may miss a line while it is transmitting, so the command is retried until it answers.
const ZERO_TRIES = 3;
const ZERO_WAIT_MS = 800;
const zero = { tries: 0, timer: null };

function setZeroMsg(text) {
  $('zero-msg').textContent = text;
}

function endZero() {
  clearTimeout(zero.timer);
  zero.timer = null;
  zero.tries = 0;
  $('zero-btn').disabled = false;
}

function sendZero() {
  if (!state.link.connected) {
    endZero();
    setZeroMsg('기기 연결이 끊겼습니다. 다시 연결해 주세요.');
    return;
  }
  zero.tries += 1;
  state.link.transport.send({ type: 'zero' }).catch(() => {});
  zero.timer = setTimeout(() => {
    if (zero.tries < ZERO_TRIES) sendZero();
    else {
      endZero();
      setZeroMsg('기기가 응답하지 않습니다. 다시 눌러 주세요.');
    }
  }, ZERO_WAIT_MS);
}

function requestZero() {
  if (state.mode !== 'device' || !state.link.connected) {
    setZeroMsg('기기를 연결한 뒤 눌러 주세요.');
    return;
  }
  if (zero.timer) return;
  $('zero-btn').disabled = true;
  setZeroMsg('영점을 맞추는 중입니다…');
  sendZero();
}

function onZeroed(msg) {
  if (!zero.timer) return;
  endZero();
  setZeroMsg(msg.ok ? '영점을 맞췄습니다. 지금 자세가 0°입니다.' : '영점을 맞추지 못했습니다. 센서 연결을 확인해 주세요.');
}

function acceptTelemetry(msg) {
  if (!msg || msg.type !== 'telemetry') return;
  const tilt = typeof msg.tiltDeg === 'number' && Number.isFinite(msg.tiltDeg) ? msg.tiltDeg : null;
  let risk = typeof msg.risk === 'number' && msg.risk >= 0 && msg.risk <= 100 ? msg.risk : null;
  let { level, inputValid } = msg;
  let local = false;

  // The device may still be holding an older (or lost) input. If the sensor reading is fine,
  // compute from the latest tilt, load and speed the app has.
  const live = msg.enabled !== false && (msg.mode ?? 'live') === 'live';
  if (live && tilt !== null && (!inputValid || risk === null || !level)) {
    const speed = speedNow();
    if (speed.valid) {
      const r = localCalc({
        loadKg: state.loadKg, capacityKg: state.capacityKg,
        speedKmh: speed.speedKmh, tiltDeg: tilt, scenario: 'live', thresholds: state.thresholds,
        forcedTiltDeg: state.forcedTiltDeg,
      });
      if (r.inputValid) {
        risk = r.risk;
        level = r.level;
        inputValid = true;
        local = true;
      }
    }
  }
  state.telemetry = { ...msg, tiltDeg: tilt, risk, level, inputValid, localCalc: local };
  state.telemetryAt = Date.now();
}

function setLinkMsg(text) {
  const el = $('link-msg');
  el.hidden = !text;
  el.textContent = text || '';
}

function updateConnectButton() {
  const btn = $('connect-btn');
  btn.disabled = state.link.connecting;
  btn.textContent = state.link.connecting ? '연결하는 중…' : state.link.connected ? '연결 해제' : '기기 연결';
}

async function connect() {
  setLinkMsg('');
  state.link.connecting = true;
  updateConnectButton();
  render();
  const transport = createTransport({
    onMessage: (msg) => (msg?.type === 'zeroed' ? onZeroed(msg) : acceptTelemetry(msg)),
    onDisconnect: () => {
      state.link.connected = false;
      state.link.lastMsg = '기기 연결이 끊겼습니다';
      setLinkMsg('기기 연결이 끊겼습니다. 다시 연결해 주세요.');
      updateConnectButton();
    },
  });
  try {
    await transport.connect();
    state.link.transport = transport;
    state.link.connected = true;
    state.link.lastMsg = '';
    state.telemetry = null;
  } catch (err) {
    const cancelled = err?.name === 'NotFoundError';
    setLinkMsg(cancelled ? '연결을 취소했습니다.' : err?.message || '연결하지 못했습니다. 기기 전원을 확인해 주세요.');
  } finally {
    state.link.connecting = false;
    updateConnectButton();
  }
}

function disconnect() {
  state.link.transport?.disconnect();
  state.link.transport = null;
  state.link.connected = false;
  state.link.lastMsg = '';
  updateConnectButton();
}

/* ---------- Mode ---------- */

/**
 * choice: 'device' (all real), 'speed' (real sensor, simulated speed), 'sim' (all simulated).
 * 'device' and 'speed' share the device link, so switching between them keeps the connection.
 */
function setMode(choice) {
  const mode = choice === 'sim' ? 'sim' : 'device';
  const linkChanged = mode !== state.mode;
  state.mode = mode;
  state.speedSim = choice === 'speed';
  document.querySelector(`input[name="mode"][value="${choice}"]`).checked = true;
  $('speed-panel').hidden = choice === 'device';
  $('sim').hidden = choice !== 'sim';
  $('gps-btn').hidden = choice !== 'device';
  // Never carry simulated history into live readings (or the reverse).
  state.history = [];
  drawChart($('chart'), state.history, state.thresholds);
  if (linkChanged) {
    state.telemetry = null;
    state.telemetryAt = 0;
    if (mode === 'sim') {
      disconnect();
      stopGps();
      setLinkMsg('');
    }
  }
  tickSim();
  sendInput();
  render();
}

/* ---------- GPS ---------- */

function startGps() {
  state.gps.on = true;
  $('gps-btn').textContent = 'GPS 끄기';
  state.gps.stop = watchSpeed(
    ({ speedKmh, at }) => {
      // A fix without speed keeps the previous speed instead of wiping it.
      if (speedKmh === null) return;
      state.gps.speedKmh = speedKmh;
      state.gps.at = at;
      sendInput();
    },
    (reason) => { setLinkMsg(reason); },
  );
}

function stopGps() {
  state.gps.stop?.();
  state.gps = { on: false, speedKmh: null, at: 0, stop: null };
  $('gps-btn').textContent = 'GPS 켜기';
}

/* ---------- Forms ---------- */

function bindNumberForm(formId, inputId, errorId, valid, message, apply) {
  const input = $(inputId);
  const error = $(errorId);
  $(formId).addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = input.value.trim();
    const v = raw === '' ? NaN : Number(raw);
    if (!valid(v)) {
      input.setAttribute('aria-invalid', 'true');
      error.textContent = message;
      error.hidden = false;
      return;
    }
    input.removeAttribute('aria-invalid');
    error.hidden = true;
    apply(v);
    tickSim();
    sendInput();
    render();
  });
}

function bindThresholdForm() {
  loadThresholds();
  const caution = $('th-caution');
  const danger = $('th-danger');
  const error = $('threshold-error');
  caution.value = String(state.thresholds.caution);
  danger.value = String(state.thresholds.danger);
  $('threshold-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const next = { caution: Number(caution.value.trim() || NaN), danger: Number(danger.value.trim() || NaN) };
    if (!isValidThresholds(next)) {
      caution.setAttribute('aria-invalid', 'true');
      danger.setAttribute('aria-invalid', 'true');
      error.textContent = '1~100 사이 정수로, 주의 기준을 위험 기준보다 작게 입력하세요.';
      error.hidden = false;
      return;
    }
    caution.removeAttribute('aria-invalid');
    danger.removeAttribute('aria-invalid');
    error.hidden = true;
    state.thresholds = next;
    saveThresholds();
    drawChart($('chart'), state.history, state.thresholds);
    tickSim();
    sendInput();
    render();
  });
}

function exportCsv() {
  const head = 'time,score,status,load_kg,speed_kmh,tilt_deg';
  const rows = state.history.map((h) =>
    [new Date(h.at).toISOString(), h.score ?? '', h.status, h.loadKg, h.speedKmh ?? '', h.tiltDeg ?? ''].join(','));
  const blob = new Blob([[head, ...rows].join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
  a.href = URL.createObjectURL(blob);
  a.download = `cargo-safety-${stamp}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- Wiring ---------- */

function init() {
  const scenario = $('sim-scenario');
  for (const [value, label] of Object.entries(SCENARIOS)) scenario.add(new Option(label, value));

  document.querySelectorAll('input[name="mode"]').forEach((r) =>
    r.addEventListener('change', () => setMode(r.value)));

  const speed = $('sim-speed');
  const tilt = $('sim-tilt');
  speed.addEventListener('input', () => {
    state.sim.speedKmh = Number(speed.value);
    $('sim-speed-val').textContent = speed.value;
    tickSim();
    sendInput();
    render();
  });
  tilt.addEventListener('input', () => { state.sim.tiltDeg = Number(tilt.value); tickSim(); render(); });
  scenario.addEventListener('change', () => { state.sim.scenario = scenario.value; tickSim(); render(); });

  bindNumberForm('load-form', 'load', 'load-error', isValidLoad, '0 이상의 숫자를 입력하세요.', (v) => { state.loadKg = v; });
  bindNumberForm('capacity-form', 'capacity', 'capacity-error', isValidCapacity, '0보다 큰 숫자를 입력하세요.', (v) => { state.capacityKg = v; });
  loadForcedTilt();
  $('forced-tilt').value = String(state.forcedTiltDeg);
  bindNumberForm('forced-tilt-form', 'forced-tilt', 'forced-tilt-error', isValidForcedTilt, '1~90 사이 정수를 입력하세요.', (v) => {
    state.forcedTiltDeg = v;
    saveForcedTilt();
  });

  bindThresholdForm();
  const dialog = $('settings');
  $('settings-btn').addEventListener('click', () => dialog.showModal());
  $('settings-close').addEventListener('click', () => dialog.close());
  // Tapping the dimmed area outside the sheet closes it.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  loadBuzz();
  for (const level of ['caution', 'danger']) {
    const select = $(`buzz-${level}`);
    for (const [ms, label] of BUZZ_OPTIONS) select.add(new Option(label, String(ms)));
    select.value = String(state.buzz[level]);
    select.addEventListener('change', () => {
      state.buzz[level] = Number(select.value);
      saveBuzz();
      sendInput();
    });
  }

  $('gps-btn').addEventListener('click', () => (state.gps.on ? stopGps() : startGps()));
  $('csv-btn').addEventListener('click', exportCsv);
  $('zero-btn').addEventListener('click', requestZero);
  $('connect-btn').addEventListener('click', () => {
    if (state.link.connected) { disconnect(); render(); return; }
    if (state.mode !== 'device') setMode('device');
    connect();
  });

  window.addEventListener('resize', () => drawChart($('chart'), state.history, state.thresholds));

  setMode('sim');
  tickSecond();
  setInterval(() => { tickSim(); render(); }, 200);
  setInterval(tickSecond, 1000);
}

init();
