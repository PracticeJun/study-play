import { h } from './dom.js';

// 차례가 곧 기록 번호다. 바꾸면 아이들이 붙여 둔 자리가 어긋난다. 더할 때는 뒤에만 붙인다.
export const BOARDS = [
  { name: '들판', scene: 'field', stickers: ['🦄', '🦖', '🐼', '🐨', '🦁', '🐵', '🐸', '🐧', '🐝', '🐞', '🐬', '🦈',
    '🎈', '🎁', '🏰', '🎡', '🚂', '🚁', '⛵', '🍩', '🍭', '👑', '🤖', '👾'] },
  { name: '바다', scene: 'sea', stickers: ['🐠', '🐳', '🦀', '🐢', '🐡', '🦑', '🐚', '🐟', '🦐', '🧜', '🦞', '🐊',
    '🦆', '🦢', '🚤', '🚢', '⚓', '🎣', '🛶', '🏝️', '🌊', '💎', '🗺️', '🏖️'] },
  { name: '우주', scene: 'space', stickers: ['🚀', '👽', '🌍', '🛸', '🌙', '👩‍🚀', '☀️', '🛰️', '🐶', '👨‍🚀', '🌟', '🐱',
    '🔭', '☄️', '🌕', '📡', '🐹', '🌈', '🎮', '💫', '🧸', '⚡', '🎆', '🏆'] },
];
export const STICKERS = BOARDS.flatMap((b) => b.stickers);
const PER_BOARD = BOARDS[0].stickers.length;
export const boardOf = (n) => Math.floor(n / PER_BOARD);

const clamp = (n) => Math.min(94, Math.max(6, n));

/** 모은 스티커를 끌어서 붙이는 판. places 는 스티커 번호(친구가 된 보스는 이름표)마다 [가로%, 세로%] */
export function createBoard({ page, count, friends, places, onMove }) {
  const board = h('div', { class: `board ${BOARDS[page].scene}` });
  const first = page * PER_BOARD;
  const mine = STICKERS.slice(first, Math.max(first, Math.min(count, first + PER_BOARD))).map((pic, n) => ({ pic, i: first + n, n }));
  const pals = friends.map(({ id, pic }, n) => ({ pic, i: id, n: PER_BOARD - 1 - n, big: true }));
  let top = 0;
  [...mine, ...pals].forEach(({ pic, i, n, big }) => {
    const el = h('button', { class: `emoji sticker ${big ? 'friend' : ''}`, 'aria-label': big ? '친구가 된 보스' : `${n + 1}번째 스티커` }, pic);
    const put = ([x, y]) => { el.style.left = `${x}%`; el.style.top = `${y}%`; };
    put(places[i] ?? [12 + (n % 5) * 19, 14 + Math.floor(n / 5) * 18]);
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
