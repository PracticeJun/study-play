import { LEVELS } from './levels.js';
import {
  pickRound, buildSteps, makeTiles, shuffle, starsFor, stickerCount, starsToNext, inAppBrowser,
} from './logic.js';
import { h, emoji, cells, replay, wait } from './dom.js';
import { say, hush, koreanVoiceMissing } from './speech.js';
import { createPad, fontsReady } from './pad.js';
import { createPuzzle } from './puzzle.js';
import { createColoring, PICTURES } from './coloring.js';
import { cheer, effects } from './cheer.js';
import { createBoard, STICKERS } from './stickers.js';

const app = document.getElementById('app');
const KEY = 'study-play';

function load() {
  const empty = { last: null, levels: {}, stars: 0, board: {}, sound: true };
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { return empty; }
}
const saved = load();
effects.sound = saved.sound;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* 저장이 막힌 브라우저에서도 놀 수는 있다 */ }
}

let screen = 0; // 화면이 바뀌면 늘어난다. 늦게 끝난 일이 다른 화면을 건드리지 않게 한다.
function show(level, ...children) {
  screen++;
  hush();
  if (level) app.dataset.level = level; else delete app.dataset.level;
  app.replaceChildren(...children);
  window.scrollTo(0, 0);
}
const button = (label, onclick, cls = '') => h('button', { class: `btn ${cls}`, onclick }, label);
const listen = (text) => button('🔊 다시 듣기', () => say(text));

// ---------- 첫 화면 ----------
function home() {
  const notice = h('div');
  show(null, h('div', { class: 'home' },
    h('div', { class: 'titlebar' }, h('h1', {}, '낱말놀이터'),
      h('button', { class: 'stars', 'aria-label': `별 ${saved.stars}개, 스티커판 열기`, onclick: stickerBoard }, `⭐ ${saved.stars}`)),
    h('p', { class: 'ask' }, '몇 단계로 할까요?'),
    notice,
    [...new Set(LEVELS.map((l) => l.group))].map((group) => h('section', { class: 'group' },
      h('h2', {}, group),
      h('ul', { class: 'levels' }, LEVELS.filter((l) => l.group === group).map((level) => h('li', {},
      h('button', { class: 'level', 'data-level': level.id, onclick: () => startRound(level) },
        h('span', { class: 'num' }, String(level.id)),
        h('span', { class: 'body' },
          h('span', { class: 'name' }, level.name, saved.last === level.id && h('span', { class: 'last' }, '지난번')),
          cells([...level.sample])))))))),
    h('section', { class: 'free' },
      h('h2', {}, '그냥 놀기'),
      h('div', {}, button('🖍️ 색칠', pickPicture), button('🧩 퍼즐', pickPuzzle), button('🦄 스티커', stickerBoard))),
    h('button', { class: 'sound', onclick: toggleSound }, saved.sound ? '박수 소리 끄기' : '박수 소리 켜기')));
  const inApp = inAppBrowser(navigator.userAgent);
  if (inApp) {
    notice.append(h('div', { class: 'notice' }, inApp === 'kakao'
      ? [h('p', {}, '카카오톡 안에서는 소리가 안 나올 수 있어요.'), button('크롬이나 삼성 인터넷으로 열기', openOutside)]
      : h('p', {}, '이 앱 안에서는 소리가 안 나올 수 있어요. 메뉴에서 "다른 브라우저로 열기"를 눌러 주세요.')));
    return;
  }
  koreanVoiceMissing().then((missing) => {
    if (missing) notice.append(h('p', { class: 'notice' },
      '이 기기에서 한국어 소리를 찾지 못했어요. 기기 설정의 "텍스트 음성 변환"에서 한국어를 받아 주세요.'));
  });
}

function openOutside() {
  location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`;
}
function toggleSound(e) {
  saved.sound = effects.sound = !saved.sound;
  save();
  e.currentTarget.textContent = saved.sound ? '박수 소리 끄기' : '박수 소리 켜기';
  if (saved.sound) cheer('big');
}

// ---------- 스티커판 ----------
function stickerBoard() {
  const count = stickerCount(saved.stars, STICKERS.length);
  const left = starsToNext(saved.stars, STICKERS.length);
  show(null, freeTop('처음으로', home), h('div', { class: 'stage' },
    h('p', { class: 'guide' }, left ? `별 ${left}개를 더 모으면 새 스티커가 나와요` : '스티커를 모두 모았어요!'),
    createBoard({ count, places: saved.board, onMove: save }),
    h('p', {}, count ? '스티커를 끌어서 옮겨 보세요' : '낱말을 배우면 별을 받아요')));
}

// ---------- 한 판 ----------
function startRound(level) {
  saved.last = level.id;
  const progress = (saved.levels[level.id] = saved.levels[level.id] ?? {});
  save();
  const items = pickRound(level.items, progress);
  const steps = buildSteps(level, items);
  const mine = new Map(); // 낱말마다 아이가 쓴 글씨
  const hard = new Set();
  const done = new Set();
  let at = -1;
  const stickersBefore = stickerCount(saved.stars, STICKERS.length);
  let earned = 0;
  let paid = true; // 한 문제에 별은 한 번만
  const counter = h('span', { class: 'stars' });
  const showStars = () => { counter.textContent = `⭐ ${saved.stars}`; };
  function reward(result) {
    if (paid) return;
    paid = true;
    const { kind, item } = steps[at];
    const stars = starsFor(kind, result);
    saved.stars += stars;
    earned += stars;
    save();
    showStars();
    replay(counter, 'pop');
    cheer(steps[at + 1]?.item === item ? 'small' : 'big', stars);
  }

  const finishItem = (item) => {
    done.add(item);
    progress[item.id] = { at: Date.now(), hard: hard.has(item) };
    save();
  };
  function next() {
    reward();
    const before = steps[at], after = steps[at + 1];
    if (before && !done.has(before.item) && before.item !== after?.item) finishItem(before.item);
    at++;
    if (!after) return finish({ level, items, mine, hard, earned, stickersBefore });
    paid = false;
    showStars();
    const { kind, item } = after;
    const stage = h('div', { class: 'stage' });
    show(level.id,
      h('div', { class: 'top' },
        h('button', { class: 'quit', onclick: home }, '그만하기'),
        counter,
        cells(items.map((i) => (done.has(i) ? i.pic : i === item ? '✏️' : '')))),
      stage);
    STEPS[kind]({ level, item, stage, next, reward, markHard: () => hard.add(item), keep: (images) => mine.set(item, images) });
  }
  next();
}

const STEPS = {
  // 듣고 따라 말하기
  meet({ item, stage, next }) {
    stage.append(emoji(item.pic), cells([...item.word], 'big'),
      h('p', { class: 'guide' }, '듣고 큰 소리로 말해요'),
      h('div', { class: 'row' }, listen(item.word), button('말했어요', next, 'go')));
    say(item.word);
  },

  // 흐린 글씨 따라쓰기
  async trace({ item, stage, next, reward, markHard, keep }) {
    const here = screen;
    await fontsReady(item.word);
    if (here !== screen) return;
    const letters = [...item.word], images = [];
    let tries = 0, missed = false;
    const pad = createPad({ guide: true });
    const strip = h('div');
    const guide = h('p', { class: 'guide' });
    const redraw = () => strip.replaceChildren(stripCells(letters, images));
    const begin = () => { tries = 0; pad.setLetter(letters[images.length]); guide.textContent = '흐린 글씨를 따라 써요'; redraw(); };
    const check = () => {
      if (pad.empty) { guide.textContent = '손가락으로 써 보세요'; return replay(pad.el, 'shake'); }
      const { ok, strayed } = pad.check();
      if (!ok) missed = true;
      if (!ok && ++tries < 3) {
        guide.textContent = strayed ? '글씨 위로 다시 써 볼까요?' : '아직 덜 쓴 곳이 있어요';
        if (strayed) pad.clear(); // 덜 썼을 때는 이어서 쓰게 남겨 둔다
        return replay(pad.el, 'shake');
      }
      if (!ok) markHard();
      say(letters[images.length]);
      images.push(pad.toImage());
      if (images.length < letters.length) return begin();
      keep(images);
      reward({ missed });
      showWritten({ item, stage, images, next });
    };
    stage.append(h('div', { class: 'row' }, emoji(item.pic, 'pic small'), strip), pad.el, guide,
      h('div', { class: 'row' }, button('지우기', () => { pad.clear(); guide.textContent = '흐린 글씨를 따라 써요'; }), button('다 썼어요', check, 'go')));
    begin();
  },

  // 소리를 듣고 빈칸에 쓰기
  async write({ item, stage, next, reward, markHard, keep, retried = false }) {
    const here = screen;
    await fontsReady(item.word);
    if (here !== screen) return;
    const letters = [...item.word], images = [];
    const sound = item.sentence ?? item.word;
    const pad = createPad();
    const strip = h('div');
    const guide = h('p', { class: 'guide' }, item.sentence ? '빈칸에 들어갈 말을 써요' : '듣고 써요');
    const redraw = () => strip.replaceChildren(stripCells(letters, images));
    const begin = () => { pad.setLetter(letters[images.length]); redraw(); };
    const peek = async () => {
      markHard();
      pad.showGhost(true);
      await wait(1500);
      pad.showGhost(false);
    };
    const check = () => {
      if (pad.empty) { guide.textContent = '손가락으로 써 보세요'; return replay(pad.el, 'shake'); }
      images.push(pad.toImage());
      if (images.length < letters.length) return begin();
      compare();
    };
    const compare = () => {
      stage.replaceChildren(
        h('div', { class: 'compare' }, h('p', {}, '내가 쓴 글씨'), cells(images, 'big')),
        h('div', { class: 'compare' }, h('p', {}, '맞는 글씨'), cells(letters, 'big')),
        h('p', { class: 'guide' }, retried ? '똑같이 썼나요?' : '다르면 다시 써요. 별을 하나 더 받아요!'),
        h('div', { class: 'row' },
          button('다시 쓸래요', () => { markHard(); stage.replaceChildren(); STEPS.write({ item, stage, next, reward, markHard, keep, retried: true }); }),
          button('똑같아요', () => { keep(images); reward({ retried }); next(); }, 'go')));
      say(item.word);
    };
    stage.append(
      item.sentence ? blankSentence(item) : emoji(item.pic, 'pic small'),
      strip, pad.el, guide,
      h('div', { class: 'row tools' }, button('🔊', () => say(sound)), button('살짝 보기', peek),
        button('지우기', () => pad.clear()), button('다 썼어요', check, 'go')));
    begin();
    say(sound);
  },

  // 먼저 혼자 읽고, 그다음에 소리를 듣고 맞춰 본다
  read({ item, stage, next, reward }) {
    const guide = h('p', { class: 'guide' }, '혼자 소리 내어 읽어요');
    const row = h('div', { class: 'row' });
    row.append(button('읽었어요', () => {
      reward();
      guide.textContent = '이렇게 읽어요';
      say(item.sentence);
      row.replaceChildren(listen(item.sentence), button('다음', next, 'go'));
    }, 'go'));
    stage.append(emoji(item.pic), h('p', { class: 'reading' }, item.sentence), guide, row);
  },

  // 흩어진 글자로 낱말 만들기
  build({ level, item, stage, next, reward, markHard }) {
    const letters = [...item.word];
    const others = level.items.filter((i) => i !== item).flatMap((i) => [...i.word]).filter((c) => !letters.includes(c));
    arrange({ stage, item, answer: letters, extra: shuffle(others).slice(0, 2), text: item.word, guide: '글자를 순서대로 눌러요', next, reward, markHard });
  },

  // 들은 문장 순서대로 놓기
  order({ item, stage, next, reward, markHard }) {
    arrange({ stage, item, answer: item.sentence.split(' '), extra: [], text: item.sentence, guide: '들은 순서대로 눌러요', next, reward, markHard, words: true });
  },

  // 바르게 쓴 글자 고르기
  choose({ item, stage, next, reward, markHard }) {
    let missed = false;
    const sound = item.sentence ?? item.word;
    const guide = h('p', { class: 'guide' }, item.sentence ? '빈칸에 바르게 쓴 것을 골라요' : '바르게 쓴 것을 골라요');
    const pick = async (e, word) => {
      const el = e.currentTarget;
      if (word !== item.word) {
        missed = true;
        markHard();
        el.disabled = true;
        guide.textContent = '다시 골라 볼까요?';
        return replay(el, 'shake');
      }
      const here = screen;
      stage.querySelectorAll('.option').forEach((o) => { if (o !== el) o.disabled = true; });
      reward({ missed });
      say(sound);
      if (item.tip) { // 설명은 아이가 읽을 만큼 두고, 직접 넘긴다
        stage.replaceChildren(emoji(item.pic), h('p', { class: 'sentence' }, item.sentence),
          cells([...item.word], 'big pop'), h('p', { class: 'tip' }, item.tip),
          h('div', { class: 'row' }, listen(sound), button('써 볼래요', next, 'go')));
        return;
      }
      guide.textContent = '맞았어요';
      replay(el, 'pop');
      await wait(1200);
      if (here === screen) next();
    };
    stage.append(emoji(item.pic), item.sentence ? blankSentence(item) : '', guide,
      ...shuffle([item.word, ...item.wrong]).map((word) => h('button', { class: 'option', onclick: (e) => pick(e, word) }, word)),
      listen(sound));
    say(sound);
  },

  puzzle({ level, item, stage, next, reward }) {
    const go = button('다음', next, 'go');
    const guide = h('p', { class: 'guide' }, '조각을 끌어서 자리를 바꿔요');
    go.style.visibility = 'hidden';
    stage.append(guide, createPuzzle({
      ...level.puzzle, pic: item.pic,
      onDone() { guide.textContent = '다 맞췄어요!'; go.style.visibility = ''; reward(); say(item.word); },
    }), go);
  },
};

function stripCells(letters, images) {
  const row = cells(letters.map((_, i) => images[i] ?? ''), 'mid');
  row.children[images.length]?.classList.add('now');
  return row;
}

function blankSentence(item) {
  const [before, after] = item.sentence.split(item.word);
  return h('p', { class: 'sentence' }, before, h('b', { 'aria-label': '빈칸' }, item.word), after);
}

function showWritten({ item, stage, images, next }) {
  stage.replaceChildren(emoji(item.pic), cells(images, 'big pop'),
    h('p', { class: 'guide' }, '내가 쓴 글씨예요!'), button('다음', next, 'go'));
  say(item.word);
}

function arrange({ stage, item, answer, extra, text, guide: hint, next, reward, markHard, words = false }) {
  const guide = h('p', { class: 'guide' }, hint);
  const slots = h('div');
  const placed = []; // 누른 조각의 번호
  const tiles = makeTiles(answer, extra);
  let locked = false, missed = false;
  const buttons = tiles.map((tile, i) => h('button', { class: `tile ${words ? 'word' : ''}`, onclick: () => put(i) }, tile));

  function draw() {
    const filled = answer.map((_, i) => (placed[i] === undefined ? '' : tiles[placed[i]]));
    slots.replaceChildren(words
      ? h('div', { class: 'slots' }, filled.map((t) => h('span', { class: t ? 'slot full' : 'slot' }, t)))
      : cells(filled, answer.length > 4 ? 'mid' : 'big'));
    buttons.forEach((b, i) => { b.disabled = placed.includes(i); });
  }
  function undo() { if (!locked) { placed.pop(); draw(); } }
  async function put(i) {
    if (locked) return;
    placed.push(i);
    draw();
    if (placed.length < answer.length) return;
    const here = screen;
    locked = true;
    // 처음 틀린 자리부터만 되돌려서, 맞게 놓은 것은 남긴다
    const wrongAt = answer.findIndex((a, n) => tiles[placed[n]] !== a);
    if (wrongAt < 0) {
      guide.textContent = '맞았어요';
      replay(slots, 'pop');
      reward({ missed });
      say(text);
      await wait(words ? 2600 : 1500);
      if (here === screen) next();
      return;
    }
    missed = true;
    markHard();
    guide.textContent = '순서를 다시 볼까요?';
    replay(slots, 'shake');
    say(text);
    await wait(900);
    if (here !== screen) return;
    placed.length = wrongAt;
    locked = false;
    draw();
  }
  draw();
  stage.append(emoji(item.pic), slots, guide, h('div', { class: 'row' }, buttons),
    h('div', { class: 'row' }, listen(text), button('하나 빼기', undo)));
  say(text);
}

function finish({ level, items, mine, hard, earned, stickersBefore }) {
  const fresh = STICKERS.slice(stickersBefore, stickerCount(saved.stars, STICKERS.length));
  const up = hard.size === 0 && LEVELS.find((l) => l.id === level.id + 1);
  show(level.id, h('div', { class: 'stage' },
    h('h1', {}, '오늘 내가 쓴 낱말'),
    h('ul', { class: 'mine pop' }, items.map((i) => h('li', {}, emoji(i.pic, ''), cells(mine.get(i) ?? [...i.word])))),
    h('p', { class: 'guide' }, `이번에 별 ${earned}개를 모았어요`),
    fresh.length ? h('div', { class: 'row gift' }, emoji(fresh.join(''), 'pic small pop'), h('p', {}, '새 스티커가 나왔어요!')) : '',
    h('div', { class: 'row' },
      fresh.length ? button('스티커 붙이기', stickerBoard, 'go') : '',
      button('🖍️ 색칠하기', pickPicture, fresh.length ? '' : 'go'),
      button('한 판 더', () => startRound(level)),
      up && button(`${up.id}단계 해보기`, () => startRound(up)),
      button('처음으로', home))));
  cheer('finale');
  setTimeout(() => say('참 잘했어요'), 900);
}

// ---------- 그냥 놀기 ----------
const freeTop = (label, back) => h('div', { class: 'top' }, h('button', { class: 'quit', onclick: back }, label));

function pickPicture() {
  show(null, freeTop('처음으로', home), h('div', { class: 'stage' },
    h('p', { class: 'guide' }, '무엇을 색칠할까요?'),
    h('div', { class: 'row' }, PICTURES.map((p) => button(`${p.pic} ${p.name}`, () => paint(p))))));
}
function paint(picture) {
  const { paper, crayons, clear } = createColoring(picture);
  show(null, freeTop('다른 그림', pickPicture), h('div', { class: 'stage' }, paper, crayons, button('모두 지우기', clear)));
}

function pickPuzzle() {
  const sizes = [['쉬워요 4조각', 2, 2], ['보통 9조각', 3, 3], ['어려워요 12조각', 4, 3]];
  show(null, freeTop('처음으로', home), h('div', { class: 'stage' },
    h('p', { class: 'guide' }, '몇 조각으로 할까요?'),
    ...sizes.map(([label, cols, rows]) => button(label, () => freePuzzle(cols, rows)))));
}
function freePuzzle(cols, rows) {
  const all = LEVELS.slice(0, 4).flatMap((l) => l.items);
  const item = all[Math.floor(Math.random() * all.length)];
  const guide = h('p', { class: 'guide' }, '조각을 끌어서 자리를 바꿔요');
  const again = button('다른 퍼즐', () => freePuzzle(cols, rows), 'go');
  show(null, freeTop('조각 수 고르기', pickPuzzle), h('div', { class: 'stage' }, guide,
    createPuzzle({ pic: item.pic, cols, rows, onDone() { guide.textContent = item.word; cheer('big'); say(item.word); } }), again));
}

home();
