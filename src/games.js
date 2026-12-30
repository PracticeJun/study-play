// 놀이 규칙만 모은 파일. 화면은 play.js 에 있다.
import { shuffle } from './logic.js';

/**
 * 놀이에 쓸 낱말. 배운 낱말을 먼저 쓰고(어려워한 것부터), 모자라면 지난번 단계와 가까운 단계에서 채운다.
 * 그림과 짝이 맞아야 하므로 문장은 빼고, 그림이나 글자가 겹치는 낱말도 뺀다.
 */
export function gameWords(levels, saved, last, count, random = Math.random) {
  const from = levels.find((l) => l.id === last)?.num ?? 1;
  const near = [...levels].sort((a, b) => Math.abs(a.num - from) - Math.abs(b.num - from) || a.num - b.num);
  const all = near.flatMap((level) => shuffle(level.items.filter((i) => !i.sentence), random)
    .map((item) => ({ item, past: saved[level.id]?.[item.id] })));
  const order = [...all.filter((w) => w.past?.hard), ...shuffle(all.filter((w) => w.past && !w.past.hard), random), ...all.filter((w) => !w.past)];
  const out = [];
  for (const { item } of order) {
    if (out.length < count && !out.some((o) => o.pic === item.pic || o.word === item.word)) out.push(item);
  }
  return out;
}

export const makeCards = (items, random = Math.random) =>
  shuffle(items.flatMap((item) => [{ item, side: 'pic' }, { item, side: 'word' }]), random);

/** 풍선에 적을 글자. 답, 잘못 쓴 글자, 다른 낱말 순서로 채운다. */
export function balloonLabels(target, items, count, random = Math.random) {
  const others = shuffle(items.filter((i) => i !== target).map((i) => i.word), random);
  return shuffle([...new Set([target.word, ...(target.wrong ?? []), ...others])].slice(0, count), random);
}

/** 판에 들어가는 낱말만 고른다. 다른 낱말 속에 든 낱말은 두 번 보이므로 뺀다. */
export function gridWords(items, size, count) {
  const out = [];
  for (const item of items) {
    const n = [...item.word].length;
    if (out.length === count) break;
    if (n < 2 || n > size || item.word.includes(' ')) continue;
    if (!out.some((o) => o.word.includes(item.word) || item.word.includes(o.word))) out.push(item);
  }
  return out;
}

const STEPS = [[0, 1], [1, 0], [1, 1]]; // 가로, 세로, 비스듬히

function linesOf(length, size, slanted) {
  const out = [];
  for (const [dy, dx] of slanted ? STEPS : STEPS.slice(0, 2)) {
    for (let y = 0; y + dy * (length - 1) < size; y++) {
      for (let x = 0; x + dx * (length - 1) < size; x++) {
        out.push(Array.from({ length }, (_, k) => (y + dy * k) * size + x + dx * k));
      }
    }
  }
  return out;
}

/** 낱말을 숨긴 판. letters 는 칸마다 글자, places 는 낱말마다 칸 번호. 빈칸은 fillers 로 채운다(없으면 숨긴 낱말의 글자라 어렵다). */
export function makeGrid(words, size, slanted, random = Math.random, fillers = words.join('')) {
  const pool = [...new Set(fillers)];
  for (;;) {
    const letters = Array(size * size).fill('');
    const places = words.map((word) => {
      const spots = linesOf([...word].length, size, slanted).filter((line) => line.every((p, k) => !letters[p] || letters[p] === [...word][k]));
      const line = spots[Math.floor(random() * spots.length)];
      line?.forEach((p, k) => { letters[p] = [...word][k]; });
      return line;
    });
    if (places.includes(undefined)) continue; // 자리가 모자라면 처음부터 다시 놓는다
    const lines = words.map((word) => linesOf([...word].length, size, true));
    const once = () => words.every((word, n) => lines[n].filter((line) => line.map((p) => letters[p]).join('') === word).length === 1);
    // 한 칸씩 채우면서, 같은 낱말이 하나 더 생기는 글자는 피한다
    const filled = letters.every((c, p) => c || shuffle(pool, random).some((letter) => { letters[p] = letter; return once(); }));
    if (filled && once()) return { letters, places };
  }
}

/** 끌기 시작한 칸에서 끝난 칸까지. 조금 비뚤어도 가장 가까운 곧은 줄로 본다. */
export function lineBetween(from, to, size, slanted) {
  const [y0, x0, y1, x1] = [Math.floor(from / size), from % size, Math.floor(to / size), to % size];
  const across = Math.abs(x1 - x0), down = Math.abs(y1 - y0), far = Math.max(across, down);
  const slant = slanted && Math.min(across, down) * 2 > far;
  const dx = slant || across >= down ? Math.sign(x1 - x0) : 0;
  const dy = slant || across < down ? Math.sign(y1 - y0) : 0;
  const line = [];
  for (let k = 0; k <= far; k++) {
    const y = y0 + dy * k, x = x0 + dx * k;
    if (y >= 0 && x >= 0 && y < size && x < size) line.push(y * size + x);
  }
  return line;
}

/**
 * 줄 잇기의 짝. kind 는 word(그림과 낱말), half(낱말의 앞쪽과 뒤쪽), ko(영어와 우리말 뜻).
 * 어느 쪽이든 같은 것이 둘이면 답이 헷갈리므로 뺀다.
 */
export function linePairs(items, kind, count) {
  const out = [], seen = new Set();
  for (const item of items) {
    const letters = [...item.word], cut = Math.ceil(letters.length / 2), front = letters.slice(0, cut).join(''), back = letters.slice(cut).join('');
    const pair = {
      word: { left: { pic: item.pic, lang: item.lang }, right: { text: item.word, lang: item.lang } },
      half: back && { left: { pic: item.pic, text: front, lang: item.lang }, right: { text: back, say: back, lang: item.lang } },
      ko: item.ko && { left: { text: item.word, lang: item.lang }, right: { text: item.ko, say: item.ko, lang: 'ko' } },
    }[kind];
    if (!pair) continue;
    const keys = ['left', 'right'].flatMap((side) => [pair[side].pic, pair[side].text].filter(Boolean).map((v) => side + v));
    if (keys.some((k) => seen.has(k))) continue;
    keys.forEach((k) => seen.add(k));
    out.push({ item, ...pair });
    if (out.length === count) break;
  }
  return out;
}
