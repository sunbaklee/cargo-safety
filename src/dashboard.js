// Rendering only. Receives a view model and paints the DOM and chart.

const $ = (id) => document.getElementById(id);

const WORDS = {
  normal: '정상',
  caution: '주의',
  danger: '위험',
  unknown: '미확정',
  tilt_only: '기울기 단독',
  off: '경보 꺼짐',
  error: '센서 오류',
  idle: '연결 대기',
};

const fmt = (v, digits = 0) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(digits) : '—');

export function renderSignal(view) {
  const signal = $('signal');
  signal.dataset.status = view.status;
  if (signal.dataset.lamp !== view.lamp) {
    signal.dataset.lamp = view.lamp;
    // Two-stage ignition: restart the dim-then-full step on every lamp change.
    signal.classList.remove('ignite');
    void signal.offsetWidth;
    signal.classList.add('ignite');
  }
  $('state-word').textContent = WORDS[view.status];
  $('score').textContent = fmt(view.score);
  $('score-max').hidden = typeof view.score !== 'number';
  $('chart-now').textContent = fmt(view.score);
  $('meta').textContent = view.meta || ' ';
  const forced = $('forced');
  forced.hidden = !view.forced?.length;
  forced.textContent = view.forced?.length ? `강제 경보 · ${view.forced.join(', ')}` : '';
}

export function renderReadings({ speedKmh, speedSource, tiltDeg, capacityKg }) {
  $('speed').textContent = fmt(speedKmh);
  $('speed-src').textContent = speedSource;
  // Whole degrees only; "+ 0" turns -0 into 0 so values like -0.3 show as 0°.
  const tilt = fmt(typeof tiltDeg === 'number' ? Math.round(tiltDeg) + 0 : tiltDeg);
  $('tilt').textContent = tilt === '—' ? tilt : `${tilt}°`;
  $('capacity-cap').textContent = `기준 ${fmt(capacityKg)} kg`;
}

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function drawChart(canvas, history, th = { caution: 40, danger: 70 }) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const pad = 4;
  const y = (s) => pad + (1 - s / 100) * (h - pad * 2);
  const x = (i) => (i / 59) * w;

  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = css('--red');
  ctx.beginPath(); ctx.moveTo(0, y(th.danger)); ctx.lineTo(w, y(th.danger)); ctx.stroke();
  ctx.strokeStyle = css('--yellow');
  ctx.beginPath(); ctx.moveTo(0, y(th.caution)); ctx.lineTo(w, y(th.caution)); ctx.stroke();
  ctx.setLineDash([]);

  const offset = 60 - history.length;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = css('--ink');
  ctx.beginPath();
  let pen = false;
  history.forEach((p, i) => {
    if (p.score === null) { pen = false; return; }
    const px = x(i + offset);
    const py = y(p.score);
    if (pen) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    pen = true;
  });
  ctx.stroke();

  const last = history[history.length - 1];
  if (last && last.score !== null) {
    ctx.fillStyle = css('--ink');
    ctx.beginPath(); ctx.arc(x(59), y(last.score), 3.5, 0, Math.PI * 2); ctx.fill();
  }}
