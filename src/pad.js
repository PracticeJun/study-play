import { h } from './dom.js';
import { scoreTrace } from './logic.js';

const FONT = "'Gowun Dodum', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
const PEN = 0.07;      // 칸 크기에 대한 선 굵기
const CHECK = 96;      // 판정할 때 쓰는 작은 그림 크기

function drawLetter(ctx, size, letter, extra) {
  ctx.font = `${size * 0.76}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // 글꼴마다 위아래 여백이 달라서 실제 글자 높이를 재서 가운데에 둔다
  const m = ctx.measureText(letter);
  const y = size / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  ctx.lineJoin = 'round';
  ctx.lineWidth = extra;
  ctx.fillText(letter, size / 2, y);
  if (extra) ctx.strokeText(letter, size / 2, y);
}

function drawStrokes(ctx, size, strokes, width) {
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  for (const s of strokes) {
    ctx.beginPath();
    ctx.moveTo(s[0][0] * size, s[0][1] * size);
    for (const [x, y] of s) ctx.lineTo(x * size, y * size);
    ctx.stroke();
  }
}

function toMask(draw) {
  const c = h('canvas', { width: CHECK, height: CHECK });
  const ctx = c.getContext('2d');
  draw(ctx);
  const { data } = ctx.getImageData(0, 0, CHECK, CHECK);
  return Uint8Array.from({ length: CHECK * CHECK }, (_, i) => (data[i * 4 + 3] > 100 ? 1 : 0));
}

/** 손가락으로 쓰는 칸 하나 */
export function createPad({ guide = false } = {}) {
  const canvas = h('canvas', { 'aria-label': '글씨 쓰는 칸' });
  const el = h('div', { class: 'pad' }, canvas);
  let letter = '';
  let strokes = [];
  let current = null;
  let ghost = guide;

  function render() {
    const size = canvas.clientWidth;
    if (!size) return;
    const px = Math.round(size * (window.devicePixelRatio || 1));
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, px, px);
    if (ghost && letter) {
      ctx.fillStyle = ctx.strokeStyle = '#C9CFDB';
      drawLetter(ctx, px, letter, px * 0.03);
    }
    ctx.strokeStyle = '#1F2D4D';
    drawStrokes(ctx, px, strokes, px * PEN);
  }

  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (current) return; // 손바닥이 같이 닿아도 첫 손가락만 쓴다
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 터치 */ }
    current = { id: e.pointerId, points: [point(e)] };
    strokes.push(current.points);
    render();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!current || e.pointerId !== current.id) return;
    current.points.push(point(e));
    render();
  });
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (e) => { if (current?.id === e.pointerId) current = null; });
  }
  new ResizeObserver(render).observe(canvas);

  return {
    el,
    setLetter(next) { letter = next; strokes = []; current = null; render(); },
    clear() { strokes = []; current = null; render(); },
    showGhost(on) { ghost = on; render(); },
    get empty() { return strokes.length === 0; },
    check() {
      return scoreTrace({
        guide: toMask((c) => drawLetter(c, CHECK, letter, 0)),
        near: toMask((c) => drawLetter(c, CHECK, letter, CHECK * 0.2)),
        ink: toMask((c) => drawStrokes(c, CHECK, strokes, CHECK * PEN)),
        wide: toMask((c) => drawStrokes(c, CHECK, strokes, CHECK * 0.17)),
      });
    },
    toImage() {
      const c = h('canvas', { width: 160, height: 160 });
      const ctx = c.getContext('2d');
      ctx.strokeStyle = '#1F2D4D';
      drawStrokes(ctx, 160, strokes, 160 * PEN);
      return c.toDataURL();
    },
  };
}

export const fontsReady = (text) =>
  document.fonts.load(`40px ${FONT}`, text).catch(() => {}); // 글꼴을 못 받으면 기기 글꼴로 쓴다
