import { h } from './dom.js';
import { isSolved, shuffledPieces } from './logic.js';

const SKIES = ['#8FD3FF', '#FFD9A0', '#C9B8FF', '#FFB9C6'];

/** 조각마다 달라 보이도록 배경까지 그린 그림 */
function scene(pic, cols, rows) {
  const width = cols * 160, height = rows * 160;
  const c = h('canvas', { width, height });
  const ctx = c.getContext('2d');
  ctx.fillStyle = SKIES[pic.codePointAt(0) % SKIES.length];
  ctx.fillRect(0, 0, width, height);
  const circle = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x * width, y * height, r * height, 0, 7); ctx.fill();
  };
  circle(0.06, 0.08, 0.17, '#FFC61A');
  circle(0.84, 0.13, 0.08, '#fff'); circle(0.93, 0.13, 0.1, '#fff');
  circle(0.12, 1.05, 0.36, '#4FA873'); circle(0.95, 1.12, 0.42, '#2F8757');
  ctx.fillStyle = '#7CCB8F';
  ctx.fillRect(0, height * 0.88, width, height * 0.12);
  circle(0.08, 0.93, 0.03, '#D5304A'); circle(0.9, 0.94, 0.03, '#FFC61A');
  ctx.fillStyle = '#000';
  ctx.font = `${height * 0.66}px 'Noto Color Emoji', 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(pic, width / 2, height * 0.54);
  return c.toDataURL();
}

/** 고른 사진을 조각 모양에 맞게 가운데만 잘라 낸다 */
function crop(photo, cols, rows) {
  const width = cols * 200, height = rows * 200;
  const c = h('canvas', { width, height });
  const scale = Math.max(width / photo.width, height / photo.height);
  const w = photo.width * scale, t = photo.height * scale;
  c.getContext('2d').drawImage(photo, (width - w) / 2, (height - t) / 2, w, t);
  return c.toDataURL('image/jpeg', 0.85);
}

/** 조각을 끌어다 놓거나, 두 조각을 차례로 눌러 자리를 바꾼다. */
export function createPuzzle({ pic, photo, cols, rows, onDone }) {
  const order = shuffledPieces(cols * rows);
  const image = photo ? crop(photo, cols, rows) : scene(pic, cols, rows);
  const board = h('div', { class: 'puzzle', style: `grid-template-columns: repeat(${cols}, 1fr); --shape: ${cols / rows}` });
  const pieces = order.map((_, place) => h('button', {
    class: 'piece', 'aria-label': `${place + 1}번째 조각`, 'data-place': place,
    style: `aspect-ratio: 1; background-image: url(${image}); background-size: ${cols * 100}% ${rows * 100}%`,
  }));
  board.append(...pieces);
  let held = null;   // 먼저 고른 자리
  let pressed = null;

  function render() {
    pieces.forEach((el, place) => {
      const x = order[place] % cols, y = Math.floor(order[place] / cols);
      el.style.backgroundPosition = `${cols > 1 ? (x / (cols - 1)) * 100 : 0}% ${rows > 1 ? (y / (rows - 1)) * 100 : 0}%`;
      el.classList.toggle('held', held === place);
    });
  }
  function swap(a, b) {
    [order[a], order[b]] = [order[b], order[a]];
    held = null;
    render();
    if (isSolved(order)) {
      board.classList.add('done', 'pop');
      pieces.forEach((p) => { p.disabled = true; });
      onDone();
    }
  }
  function choose(place) {
    if (held === null) held = place;
    else if (held === place) held = null;
    else return swap(held, place);
    render();
  }
  const placeAt = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    return el?.dataset?.place && board.contains(el) ? Number(el.dataset.place) : null;
  };
  board.addEventListener('pointerdown', (e) => {
    if (isSolved(order)) return;
    pressed = placeAt(e);
    if (pressed !== null && e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
  });
  window.addEventListener('pointerup', function up(e) {
    if (!board.isConnected) return window.removeEventListener('pointerup', up);
    const from = pressed, to = placeAt(e);
    pressed = null;
    if (from === null || to === null || isSolved(order)) return;
    if (from === to) choose(to); else swap(from, to);
  });
  board.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!isSolved(order)) choose(Number(e.target.dataset.place));
  });
  render();
  return board;
}
