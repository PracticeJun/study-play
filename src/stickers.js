import { h } from './dom.js';

export const STICKERS = ['🦄', '🦖', '🐼', '🐨', '🦁', '🐵', '🐸', '🐧', '🐝', '🐞', '🐬', '🦈',
  '🎈', '🎁', '🏰', '🎡', '🚂', '🚁', '⛵', '🍩', '🍭', '👑', '🤖', '👾'];

const clamp = (n) => Math.min(94, Math.max(6, n));

/** 모은 스티커를 끌어서 붙이는 판. places 는 스티커 번호마다 [가로%, 세로%] */
export function createBoard({ count, places, onMove }) {
  const board = h('div', { class: 'board' });
  let top = 0;
  STICKERS.slice(0, count).forEach((pic, i) => {
    const el = h('button', { class: 'emoji sticker', 'aria-label': `${i + 1}번째 스티커` }, pic);
    const put = ([x, y]) => { el.style.left = `${x}%`; el.style.top = `${y}%`; };
    put(places[i] ?? [12 + (i % 5) * 19, 14 + Math.floor(i / 5) * 18]);
    let moving = false;
    el.addEventListener('pointerdown', (e) => {
      moving = true;
      try { el.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 터치 */ }
      el.style.zIndex = ++top; // 잡은 스티커를 맨 위로
    });
    el.addEventListener('pointermove', (e) => {
      if (!moving) return;
      const r = board.getBoundingClientRect();
      places[i] = [clamp(((e.clientX - r.left) / r.width) * 100), clamp(((e.clientY - r.top) / r.height) * 100)];
      put(places[i]);
    });
    for (const type of ['pointerup', 'pointercancel']) {
      el.addEventListener(type, () => { if (moving) { moving = false; onMove(); } });
    }
    board.append(el);
  });
  return board;
}
