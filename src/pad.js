import { h } from './dom.js';
import { padLayout, scoreWord } from './logic.js';

const INK = '#1F2D4D';
// 글씨 크기에 견준 굵기: pen 쓰는 선, near 벗어나도 되는 둘레, wide 넓게 본 쓴 선, check 판정 그림의 크기
const STYLE = {
  ko: { font: "'Gowun Dodum', 'Noto Sans KR', 'Malgun Gothic', sans-serif", pen: 0.07, near: 0.2, wide: 0.17, check: 96 },
  en: { font: "'Andika', 'Comic Neue', 'Comic Sans MS', sans-serif", pen: 0.075, near: 0.17, wide: 0.15, check: 96 },
};
const EN_GAP = 0.07, EN_SIDE = 0.14, EN_EDGE = 0.12;
const ruler = h('canvas').getContext('2d');

/*
 * 판(plan)은 낱말을 놓을 자리다. 길이는 모두 unit 에 대한 비율이다.
 * 한글은 unit = 칸 하나, 영어는 unit = 글자 크기.
 */
function planKorean(word, width, maxHeight) {
  const { cols, rows, size } = padLayout(word.length, width, maxHeight);
  const boxes = [...word].map((c, i) => ({ c, x: i % cols, y: Math.floor(i / cols), w: 1, h: 1 }));
  return { lang: 'ko', unit: size, w: cols, h: rows, boxes };
}

function planEnglish(word, width, maxHeight) {
  ruler.font = `100px ${STYLE.en.font}`;
  const measure = (c) => ruler.measureText(c);
  const up = measure('h').actualBoundingBoxAscent / 100;
  const middle = measure('x').actualBoundingBoxAscent / 100;
  const down = measure('p').actualBoundingBoxDescent / 100;
  const base = EN_EDGE + up;
  const height = base + down + EN_EDGE;
  let x = EN_SIDE;
  const boxes = [...word].map((c) => {
    const w = measure(c).width / 100;
    const box = { c, x, y: 0, w, h: height };
    x += w + EN_GAP;
    return box;
  });
  const w = x - EN_GAP + EN_SIDE;
  return {
    lang: 'en', unit: Math.min(width / w, maxHeight / height, 200), w, h: height, boxes, base,
    lines: [EN_EDGE, base - middle, base, base + down],
  };
}

const makePlan = (word, lang, width, maxHeight) =>
  (lang === 'en' ? planEnglish : planKorean)(word, width, maxHeight);

function drawLetter(ctx, plan, box, s, extra) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = extra * s;
  let x, y;
  if (plan.lang === 'en') {
    ctx.font = `${s}px ${STYLE.en.font}`;
    ctx.textAlign = 'left';
    x = box.x * s; y = plan.base * s;
  } else {
    ctx.font = `${s * 0.76}px ${STYLE.ko.font}`;
    ctx.textAlign = 'center';
    // 글꼴마다 위아래 여백이 달라서 실제 글자 높이를 재서 가운데에 둔다
    const m = ctx.measureText(box.c);
    x = (box.x + 0.5) * s;
    y = (box.y + 0.5) * s + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  }
  ctx.fillText(box.c, x, y);
  if (extra) ctx.strokeText(box.c, x, y);
}

function drawStrokes(ctx, strokes, s, width) {
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = width * s;
  for (const line of strokes) {
    ctx.beginPath();
    ctx.moveTo(line[0][0] * s, line[0][1] * s);
    for (const [x, y] of line) ctx.lineTo(x * s, y * s);
    ctx.stroke();
  }
}

/** 한글은 깍두기공책 칸, 영어는 네 줄 */
function drawPaper(ctx, plan, s, weak = []) {
  ctx.fillStyle = '#FFFFFF';
  if (plan.lang === 'en') ctx.fillRect(0, 0, plan.w * s, plan.h * s);
  plan.boxes.forEach((b, i) => {
    ctx.fillStyle = weak.includes(i) ? '#FFE98A' : '#FFFFFF';
    ctx.fillRect(b.x * s, b.y * s, b.w * s, b.h * s);
  });
  const line = (x1, y1, x2, y2, color, width, dash = []) => {
    ctx.strokeStyle = color; ctx.lineWidth = width * s; ctx.setLineDash(dash.map((d) => d * s));
    ctx.beginPath(); ctx.moveTo(x1 * s, y1 * s); ctx.lineTo(x2 * s, y2 * s); ctx.stroke();
    ctx.setLineDash([]);
  };
  if (plan.lang === 'en') {
    plan.lines.forEach((y, i) => line(0, y, plan.w, y, i === 2 ? '#D5304A' : '#8CC7A2', i === 2 ? 0.02 : 0.012));
    return;
  }
  for (const { x, y } of plan.boxes) {
    line(x + 0.5, y, x + 0.5, y + 1, '#B9DDC6', 0.012, [0.04, 0.03]);
    line(x, y + 0.5, x + 1, y + 0.5, '#B9DDC6', 0.012, [0.04, 0.03]);
    ctx.strokeStyle = '#4FA873'; ctx.lineWidth = 0.024 * s;
    ctx.strokeRect((x + 0.012) * s, (y + 0.012) * s, 0.976 * s, 0.976 * s);
  }
}

const paper = (w, ht) => h('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(ht)) });

/** 영어 낱말을 네 줄 위에 쓴 그림. strokes 를 주면 아이가 쓴 글씨로 그린다. */
function englishImage(plan, strokes) {
  const s = 120;
  const c = paper(plan.w * s, plan.h * s);
  const ctx = c.getContext('2d');
  drawPaper(ctx, plan, s);
  ctx.fillStyle = ctx.strokeStyle = INK;
  if (strokes) drawStrokes(ctx, strokes, s, STYLE.en.pen);
  else plan.boxes.forEach((b) => drawLetter(ctx, plan, b, s, 0));
  return c.toDataURL();
}
export const printedEnglish = (word) => englishImage(planEnglish(word, 1000, 1000));

/** 손가락으로 낱말을 한 번에 쓰는 판 */
export function createPad({ word, lang, guide = false }) {
  const style = STYLE[lang];
  const canvas = h('canvas', { 'aria-label': '글씨 쓰는 칸' });
  const el = h('div', { class: 'pad' }, canvas);
  let plan = null;
  let strokes = [];
  let current = null;
  let ghost = guide;
  let weak = [];

  function render() {
    if (!plan) return;
    const s = plan.unit * (window.devicePixelRatio || 1);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPaper(ctx, plan, s, weak);
    if (ghost) {
      ctx.fillStyle = ctx.strokeStyle = '#C9CFDB';
      plan.boxes.forEach((b) => drawLetter(ctx, plan, b, s, lang === 'ko' ? 0.03 : 0));
    }
    ctx.strokeStyle = INK;
    drawStrokes(ctx, strokes, s, style.pen);
  }

  function layout() {
    const width = el.clientWidth;
    if (!width) return;
    const before = plan;
    plan = makePlan(word, lang, width, Math.max(150, window.innerHeight * 0.46));
    // 폰을 돌려서 줄 수가 바뀌면 쓰던 글씨의 자리가 맞지 않으니 새로 쓴다
    if (before && before.w !== plan.w) { strokes = []; current = null; weak = []; }
    const px = window.devicePixelRatio || 1;
    canvas.style.width = `${plan.w * plan.unit}px`;
    canvas.style.height = `${plan.h * plan.unit}px`;
    canvas.width = Math.round(plan.w * plan.unit * px);
    canvas.height = Math.round(plan.h * plan.unit * px);
    render();
  }

  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * plan.w, ((e.clientY - r.top) / r.height) * plan.h];
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (current || !plan) return; // 손바닥이 같이 닿아도 첫 손가락만 쓴다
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
  let seenWidth = 0;
  function fit() {
    if (el.clientWidth === seenWidth) return; // 높이만 바뀐 것은 이 판이 스스로 바꾼 것이다
    seenWidth = el.clientWidth;
    layout();
  }
  new ResizeObserver(fit).observe(el);

  function toMask(draw) {
    const s = style.check;
    const c = paper(plan.w * s, plan.h * s);
    const ctx = c.getContext('2d');
    draw(ctx, s);
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    return { width: c.width, bits: Uint8Array.from({ length: c.width * c.height }, (_, i) => (data[i * 4 + 3] > 100 ? 1 : 0)) };
  }

  return {
    el,
    fit, // 화면에 붙인 뒤 한 번 부르면 크기가 바로 잡힌다
    undo() { strokes.pop(); current = null; weak = []; render(); },
    clear() { strokes = []; current = null; weak = []; render(); },
    showGhost(on) { ghost = on; render(); },
    get empty() { return strokes.length === 0; },
    check() {
      const letters = (extra) => toMask((ctx, s) => plan.boxes.forEach((b) => drawLetter(ctx, plan, b, s, extra)));
      const lines = (width) => toMask((ctx, s) => drawStrokes(ctx, strokes, s, width));
      const guideMask = letters(0);
      const s = style.check;
      const result = scoreWord(
        { guide: guideMask.bits, near: letters(style.near).bits, ink: lines(style.pen).bits, wide: lines(style.wide).bits },
        guideMask.width,
        plan.boxes.map((b) => ({ x0: b.x * s, x1: (b.x + b.w) * s, y0: b.y * s, y1: (b.y + b.h) * s })),
      );
      weak = result.weak;
      render();
      return result;
    },
    /** 한글은 글자마다 그림 한 장, 영어는 낱말 그림 한 장 */
    toImages() {
      if (lang === 'en') return [englishImage(plan, strokes)];
      return plan.boxes.map((b) => {
        const c = paper(160, 160);
        const ctx = c.getContext('2d');
        ctx.translate(-b.x * 160, -b.y * 160);
        ctx.strokeStyle = INK;
        drawStrokes(ctx, strokes, 160, style.pen);
        return c.toDataURL();
      });
    },
  };
}

/** 글꼴을 기다리되, 인터넷이 느리면 기기 글꼴로 시작한다 */
export const fontsReady = (text, lang) => Promise.race([
  document.fonts.load(`40px ${STYLE[lang].font}`, `${text}hxp`).catch(() => {}),
  new Promise((done) => setTimeout(done, 2500)),
]);
