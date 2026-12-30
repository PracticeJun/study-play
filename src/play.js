// 놀이 화면: 짝 맞추기, 풍선 터뜨리기, 낱말 찾기, 줄 잇기, 점 잇기. 규칙은 games.js 와 dots.js 에 있다.
import { h, emoji, replay, wait } from './dom.js';
import { makeCards, balloonLabels, makeGrid, lineBetween } from './games.js';
import { shuffle, makeTiles } from './logic.js';
import { say } from './speech.js';

/** 글자가 칸을 넘지 않게 폭을 알려 준다. 영어는 글자 폭이 좁다. */
const wide = (word, lang) => `--len:${Math.max(2, [...word].length * (lang === 'en' ? 0.62 : 1))}`;

/** 그림과 글자의 짝 찾기. 뒤집을 때마다 읽어 주므로 글을 몰라도 할 수 있다. */
export function createMemory({ items, cols, onMatch, onDone }) {
  const cards = makeCards(items);
  const board = h('div', { class: 'memory', style: `--cols:${cols}; --rows:${cards.length / cols}` });
  let open = [], found = 0;
  const face = (i, up) => {
    buttons[i].classList.toggle('open', up);
    buttons[i].replaceChildren(!up ? '?' : cards[i].side === 'pic' ? emoji(cards[i].item.pic, '') : h('span', { style: wide(cards[i].item.word, cards[i].item.lang) }, cards[i].item.word));
    buttons[i].setAttribute('aria-label', up ? cards[i].item.word : `${i + 1}번째 카드`);
  };
  const close = () => { open.forEach((i) => face(i, false)); open = []; };
  async function flip(i) {
    if (open.includes(i) || buttons[i].disabled) return;
    if (open.length === 2) close(); // 틀린 두 장을 기다리지 않고 바로 다음 카드를 눌렀다
    face(i, true);
    open.push(i);
    const { item } = cards[i];
    say(item.word, item.lang);
    if (open.length < 2) return;
    const pair = open;
    if (cards[pair[0]].item === item) {
      open = [];
      pair.forEach((p) => { buttons[p].disabled = true; replay(buttons[p], 'pop'); });
      onMatch(item);
      if (++found === items.length) { await wait(1100); if (board.isConnected) onDone(); }
      return;
    }
    await wait(1300);
    if (open === pair) close();
  }
  const buttons = cards.map((_, i) => h('button', { class: 'card', onclick: () => flip(i) }));
  cards.forEach((_, i) => face(i, false));
  board.append(...buttons);
  return board;
}

const LANES = 3, BALLOONS = 6;
const PAINTS = ['#FFC61A', '#FF8A3C', '#8FD3FF', '#F7A8B8', '#C9B8FF', '#A6E08A'];

/** 소리를 듣고 맞는 풍선 터뜨리기. words 면 풍선에 글자를, 아니면 그림을 적는다. */
export function createBalloons({ items, rounds, words, seconds, onHit, onDone }) {
  const hint = h('div', { class: 'row hint' });
  const sky = h('div', { class: 'sky', style: `--fly:${seconds}s` });
  const queue = shuffle(items).slice(0, rounds);
  let at = 0;
  function round() {
    const target = queue[at];
    const answer = words ? target.word : target.pic;
    const labels = words ? balloonLabels(target, items, BALLOONS)
      : shuffle([target.pic, ...shuffle(items.filter((i) => i !== target).map((i) => i.pic)).slice(0, BALLOONS - 1)]);
    let popped = false;
    const paints = shuffle(PAINTS);
    const hit = async (e, label) => {
      const el = e.currentTarget;
      if (popped || el.classList.contains('gone')) return;
      if (label !== answer) {
        el.classList.add('gone');
        return say(target.word, target.lang);
      }
      popped = true;
      sky.classList.add('still');
      el.classList.add('popped');
      onHit(target);
      say(target.word, target.lang);
      await wait(1300);
      if (!sky.isConnected) return;
      if (++at < queue.length) round(); else onDone(queue);
    };
    hint.replaceChildren(words ? emoji(target.pic, 'pic small') : h('b', {}, target.word),
      h('button', { class: 'btn', onclick: () => say(target.word, target.lang) }, '🔊 듣기'),
      h('span', {}, `${at + 1} / ${queue.length}`));
    sky.classList.remove('still');
    sky.replaceChildren(...labels.map((label, i) => {
      const lane = i % LANES, second = i >= LANES;
      return h('button', {
        class: 'balloon', style: `--lane:${lane}; --paint:${paints[i]}; animation-delay:${-seconds * ((second ? 0.5 : 0) + lane * 0.17 + 0.12)}s`,
        'aria-label': words ? label : items.find((it) => it.pic === label).word,
        onpointerdown: (e) => hit(e, label),
        onclick: (e) => { if (e.detail === 0) hit(e, label); }, // 자판으로 누를 때
      }, h('span', { class: words ? 'text' : 'emoji', style: words ? wide(label, target.lang) : '' }, label));
    }));
    say(target.word, target.lang);
  }
  round();
  return h('div', { class: 'balloons' }, hint, sky);
}

/** 판에 숨은 낱말 찾기. 끌거나, 첫 글자와 끝 글자를 차례로 누른다. */
export function createWordSearch({ items, size, slanted, showWords, fillers, onFound, onDone }) {
  const { letters, places } = makeGrid(items.map((i) => i.word), size, slanted, Math.random, fillers);
  const board = h('div', { class: 'search', style: `--n:${size}` });
  const tiles = letters.map((c, p) => h('button', { class: 'letter', 'data-at': p }, c));
  board.append(...tiles);
  const list = h('div', { class: 'row targets' }, items.map((item) =>
    h('button', { class: 'target', 'aria-label': `${item.word} 듣기`, onclick: () => say(item.word, item.lang) },
      emoji(item.pic, ''), showWords && h('span', {}, item.word))));
  const found = new Set();
  let from = null, to = null, anchor = null;
  const paint = (line) => tiles.forEach((t, p) => t.classList.toggle('now', line.includes(p)));
  const placeAt = (e) => {
    const r = board.getBoundingClientRect();
    const cell = (v, start, all) => Math.min(size - 1, Math.max(0, Math.floor(((v - start) / all) * size)));
    return cell(e.clientY, r.top, r.height) * size + cell(e.clientX, r.left, r.width);
  };
  async function check(line) {
    paint([]);
    const key = [...line].sort((a, b) => a - b).join();
    const n = places.findIndex((place, i) => !found.has(i) && [...place].sort((a, b) => a - b).join() === key);
    if (n < 0) { if (line.length > 1) replay(board, 'shake'); return; }
    found.add(n);
    places[n].forEach((p) => { tiles[p].classList.add('found'); replay(tiles[p], 'pop'); });
    list.children[n].classList.add('found');
    onFound(items[n]);
    say(items[n].word, items[n].lang);
    if (found.size === items.length) { await wait(1300); if (board.isConnected) onDone(); }
  }
  function release() {
    if (from === null) return;
    const [a, b] = [from, to];
    from = null;
    if (a !== b) { anchor = null; return check(lineBetween(a, b, size, slanted)); }
    if (anchor === null || anchor === a) { anchor = anchor === a ? null : a; return paint(anchor === null ? [] : [a]); }
    const line = lineBetween(anchor, a, size, slanted);
    anchor = null;
    check(line);
  }
  board.addEventListener('pointerdown', (e) => {
    from = to = placeAt(e);
    try { board.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 터치 */ }
    paint(anchor === null ? [from] : [anchor, from]);
  });
  board.addEventListener('pointermove', (e) => {
    if (from === null) return;
    to = placeAt(e);
    if (to !== from) paint(lineBetween(from, to, size, slanted));
  });
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', () => { from = null; paint([]); });
  board.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    from = to = Number(e.target.dataset.at);
    release();
  });
  return h('div', { class: 'searching' }, board, list);
}

/** 왼쪽과 오른쪽에서 짝을 찾아 줄을 긋는다. 긋거나 차례로 눌러도 된다. pairs 를 each 개씩 나누어 낸다. */
export function createLines({ pairs, each, onMatch, onDone }) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  const board = h('div', { class: 'lines' });
  const paints = shuffle(['#D5304A', '#1C74D4', '#2F9E5B', '#7A45D6', '#E07A1F']);
  let start = 0, ends = [], from = null, picked = null, joined = 0, trail = null;

  const make = (pair, side, n) => {
    const { pic, text, lang } = pair[side];
    const el = h('button', { class: `end ${side}`, 'data-n': n, 'aria-label': text ?? pair.item.word, onclick: (e) => { if (e.detail === 0) tap(end); } },
      pic && emoji(pic, ''), text && h('span', { style: wide(text, lang) }, text));
    const end = { el, pair, side };
    return end;
  };
  function round() {
    const now = pairs.slice(start, start + each);
    const right = makeTiles(now, []); // 왼쪽과 다른 차례로 섞는다
    const left = now.map((p, n) => make(p, 'left', n)), other = right.map((p, n) => make(p, 'right', n));
    ends = [...left, ...other];
    joined = 0;
    from = picked = trail = null;
    svg.replaceChildren();
    board.style.setProperty('--rows', now.length);
    board.replaceChildren(svg, ...now.flatMap((_, n) => [left[n].el, other[n].el]));
  }
  const spot = (x, y) => { const r = board.getBoundingClientRect(); return [((x - r.left) / r.width) * 100, ((y - r.top) / r.height) * 100]; };
  const edge = ({ el, side }) => { const r = el.getBoundingClientRect(); return spot(side === 'left' ? r.right : r.left, r.top + r.height / 2); };
  function draw(line, [x1, y1], [x2, y2]) { Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => line.setAttribute(k, v)); }
  function newLine() {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('stroke', paints[joined % paints.length]);
    svg.append(line);
    return line;
  }
  const under = (e) => ends.find(({ el }) => {
    const r = el.getBoundingClientRect(), slack = 6;
    return !el.disabled && e.clientX > r.left - slack && e.clientX < r.right + slack && e.clientY > r.top - slack && e.clientY < r.bottom + slack;
  });
  const read = ({ pair, side }) => say(pair[side].say ?? pair.item.word, pair[side].lang);
  const pick = (end) => { picked?.el.classList.remove('now'); picked = end; end?.el.classList.add('now'); };

  async function join(a, b) {
    pick(null);
    if (a.pair !== b.pair) {
      replay(a.el, 'shake');
      replay(b.el, 'shake');
      return read(b); // 잘못 이은 것이 무엇인지 들려준다
    }
    const line = newLine();
    draw(line, edge(a), edge(b));
    for (const { el } of [a, b]) { el.disabled = true; el.style.setProperty('--mine', line.getAttribute('stroke')); replay(el, 'pop'); }
    joined++;
    onMatch(a.pair.item);
    say(a.pair.item.word, a.pair.item.lang);
    if (joined < ends.length / 2) return;
    await wait(1300);
    if (!board.isConnected) return;
    start += each;
    if (start < pairs.length) round(); else onDone();
  }
  function tap(end) {
    if (picked && picked.side !== end.side) return join(picked, end);
    pick(picked === end ? null : end);
    read(end);
  }
  board.addEventListener('pointerdown', (e) => {
    from = under(e) ?? null;
    if (from) try { board.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 터치 */ }
  });
  board.addEventListener('pointermove', (e) => {
    if (!from) return;
    if (!trail) {
      if (under(e) === from) return;
      trail = newLine();
      trail.classList.add('trail');
      pick(from);
      read(from);
    }
    draw(trail, edge(from), spot(e.clientX, e.clientY));
  });
  const release = (e) => {
    const a = from, drawn = trail;
    from = trail = null;
    drawn?.remove();
    if (!a || e.type === 'pointercancel') return pick(null);
    const b = under(e);
    if (!drawn) return tap(a);
    if (b && b.side !== a.side) return join(a, b);
    pick(null);
  };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  round();
  return board;
}

/** 글자 차례대로 점을 누르거나 그어서 그림을 만든다. strip 이면 글자 차례를 위에 보여 준다. */
export function createDots({ shape, labels, lang, strip, onDone }) {
  const { points } = shape;
  const at = (list) => list.map(([x, y]) => `${x},${y}`).join(' ');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.innerHTML = '<polygon fill="none" points=""/><polyline fill="none" points=""/>';
  const [fill, line] = svg.children;
  const dots = points.map(([x, y], i) => h('button', { class: 'dot', style: `left:${x}%; top:${y}%`, onclick: (e) => { if (e.detail === 0) touch(i); } }, labels[i]));
  const board = h('div', { class: 'dots' }, svg, dots);
  const order = h('div', { class: 'order', 'aria-hidden': 'true' }, strip && labels.map((l) => h('span', {}, l)));
  let next = 0, down = false;

  const mark = () => [...order.children].forEach((el, i) => { el.className = i < next ? 'past' : i === next ? 'now' : ''; });
  async function join() {
    dots[next].classList.remove('hint');
    dots[next].classList.add('on');
    say(labels[next], lang);
    next++;
    line.setAttribute('points', at(points.slice(0, next)));
    mark();
    if (next < points.length) return;
    fill.setAttribute('points', at(points));
    fill.setAttribute('fill', shape.paint);
    board.classList.add('done');
    board.append(emoji(shape.pic, 'made pop'));
    await wait(700);
    if (board.isConnected) onDone();
  }
  function touch(i) {
    if (next === points.length) return;
    if (i === next) return join();
    if (i < next) return;
    replay(dots[i], 'miss');
    dots[next].classList.add('hint'); // 어디인지 알려 준다
    say(labels[next], lang);
  }
  const near = (e) => {
    const r = board.getBoundingClientRect();
    const far = points.map(([x, y]) => Math.hypot(e.clientX - r.left - (x / 100) * r.width, e.clientY - r.top - (y / 100) * r.height));
    const i = far.indexOf(Math.min(...far));
    return far[i] < r.width * 0.075 ? i : -1;
  };
  board.addEventListener('pointerdown', (e) => {
    down = true;
    try { board.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 터치 */ }
    const i = near(e);
    if (i >= 0) touch(i);
  });
  board.addEventListener('pointermove', (e) => { if (down && next < points.length && near(e) === next) join(); });
  for (const type of ['pointerup', 'pointercancel']) board.addEventListener(type, () => { down = false; });
  mark();
  return h('div', { class: 'dotting' }, order, board);
}
