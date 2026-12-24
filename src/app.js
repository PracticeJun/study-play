import { LEVELS } from './levels.js';
import {
  pickRound, buildSteps, makeTiles, shuffle, starsFor, stickerCount, starsToNext, inAppBrowser, installHow,
} from './logic.js';
import { h, emoji, cells, replay, wait } from './dom.js';
import { say, hush, voiceMissing } from './speech.js';
import { createPad, fontsReady, printedEnglish } from './pad.js';
import { createPuzzle } from './puzzle.js';
import { createColoring, PICTURES } from './coloring.js';
import { cheer, effects } from './cheer.js';
import { createBoard, STICKERS } from './stickers.js';
import { keepOffline } from './offline.js';
import { readStore, addKid, removeKid, currentKid, nextName, nextFace, FACES, MOST_KIDS } from './kids.js';
import { parseList, listLevel, packList, unpackList, cleanName } from './lists.js';

const app = document.getElementById('app');
const KEY = 'study-play';

function load() {
  try { return readStore(localStorage.getItem(KEY)); }
  catch { return readStore(null); }
}
const store = load();
let saved = currentKid(store); // 지금 하는 아이의 별과 기록
effects.sound = store.sound;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* 저장이 막힌 브라우저에서도 놀 수는 있다 */ }
}

let screen = 0; // 화면이 바뀌면 늘어난다. 늦게 끝난 일이 다른 화면을 건드리지 않게 한다.
function show(level, ...children) {
  screen++;
  hush();
  if (level) { app.dataset.level = level.num; app.dataset.lang = level.lang; } else { delete app.dataset.level; delete app.dataset.lang; }
  app.replaceChildren(...children);
  window.scrollTo(0, 0);
  if (!app.querySelector(RESTING)) guardBack();
}

// ---------- 뒤로 가기 ----------
// 폰에서 화면 가장자리를 밀면 뒤로 가기가 된다. 글씨를 쓰다가 앱이 꺼지지 않게 한 번 붙잡는다.
const RESTING = '.home, .who, .arrived'; // 여기서는 붙잡지 않고 그대로 나가게 둔다
let guarded = history.state?.guard === true;
function guardBack() {
  if (guarded) return;
  guarded = true;
  history.pushState({ guard: true }, '');
}
window.addEventListener('popstate', () => {
  if (location.hash.startsWith('#w=')) return; // 받은 링크를 여는 중이다
  guarded = false;
  if (app.querySelector(RESTING)) return;
  if (!app.querySelector('.playing, .form')) return home();
  guardBack();
  if (app.querySelector('.leave')) return;
  const ask = h('div', { class: 'leave', role: 'alertdialog', 'aria-label': '그만할까요?' }, h('div', {},
    h('p', {}, '그만할까요?'),
    h('div', { class: 'row' }, button('그만하기', home), button('계속하기', () => ask.remove(), 'go'))));
  app.append(ask);
});
const button = (label, onclick, cls = '') => h('button', { class: `btn ${cls}`, onclick }, label);
const listen = (text, lang) => button('🔊 다시 듣기', () => say(text, lang));

/** 맞는 글씨와 아이가 쓴 글씨. 한글은 칸마다, 영어는 네 줄 위에 보여 준다. 문장이면 낱말마다 나눈다. */
const partsOf = (item) => item.parts ?? [item.word];
const line = (src, word, cls) => h('img', { class: `line ${cls}`, src, alt: word });
const together = (list) => (list.length > 1 ? h('div', { class: 'words' }, list) : list[0]);
const printed = (item, cls = '') => together(partsOf(item).map((part) =>
  (item.lang === 'en' ? line(printedEnglish(part), part, cls) : cells([...part], cls))));
const written = (item, images, cls = '') => together(images.map((list, i) =>
  (item.lang === 'en' ? line(list[0], partsOf(item)[i], cls) : cells(list, cls))));
const picture = (item, cls) => (item.pic ? emoji(item.pic, cls) : '');
const meaning = (item) => (item.ko ? h('p', { class: 'meaning' }, item.ko) : '');

// ---------- 첫 화면 ----------
let outdated = false; // 새 버전이 준비되면 첫 화면으로 돌아올 때 바꾼다

// ---------- 홈 화면에 넣기 ----------
let askInstall = null; // 설치 창을 띄울 수 있는 브라우저가 주는 것
const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  askInstall = e;
  document.querySelector('.home .install')?.replaceWith(installCard());
});
window.addEventListener('appinstalled', () => { askInstall = null; closeInstall(); });
function closeInstall() {
  store.knowsInstall = true;
  save();
  if (app.querySelector('.home')) home();
}
function installCard(open = !store.knowsInstall) {
  const how = installHow(navigator.userAgent);
  if (installed || (!how && !askInstall)) return h('div', { class: 'install' });
  if (!open) {
    const small = h('button', { class: 'sound install', onclick: () => small.replaceWith(installCard(true)) }, '홈 화면에 앱으로 넣기');
    return small;
  }
  const text = h('p', {}, '홈 화면에 넣으면 앱처럼 아이콘으로 열려요.');
  const go = button('넣기', async () => {
    if (askInstall) { const ask = askInstall; askInstall = null; await ask.prompt(); return closeInstall(); }
    text.textContent = how;
    go.remove();
  }, 'go');
  return h('div', { class: 'notice install' }, text, h('div', { class: 'row' }, go, button('닫기', closeInstall)));
}

function home() {
  if (outdated) return location.reload();
  const notice = h('div');
  const levels = LEVELS.filter((l) => l.lang === saved.lang);
  const tab = (lang, label) => h('button', {
    class: 'tab', 'aria-pressed': String(saved.lang === lang), onclick: () => { saved.lang = lang; save(); home(); },
  }, label);
  show(null, h('div', { class: 'home' },
    h('div', { class: 'titlebar' }, store.kids.length > 1
      ? h('button', { class: 'me', 'aria-label': `${saved.name}. 다른 아이로 바꾸기`, onclick: chooseKid }, emoji(saved.pic, ''), h('span', {}, saved.name), h('small', {}, '바꾸기'))
      : h('h1', {}, '낱말놀이터'),
      h('button', { class: 'stars', 'aria-label': `별 ${saved.stars}개, 스티커판 열기`, onclick: stickerBoard }, `⭐ ${saved.stars}`)),
    !store.knowsInstall && installCard(),
    myLists(),
    h('div', { class: 'tabs' }, tab('ko', '한글'), tab('en', 'English')),
    notice,
    h('p', { class: 'ask' }, '몇 단계로 할까요?'),
    [...new Set(levels.map((l) => l.group))].map((group) => h('section', { class: 'group' },
      h('h2', {}, group),
      h('ul', { class: 'levels' }, levels.filter((l) => l.group === group).map((level) => h('li', {},
      h('button', { class: 'level', 'data-level': level.num, onclick: () => startRound(level) },
        h('span', { class: 'num' }, String(level.num)),
        h('span', { class: 'body' },
          h('span', { class: 'name' }, level.name, saved.last === level.id && h('span', { class: 'last' }, '지난번')),
          level.lang === 'en' ? h('span', { class: 'sample' }, level.sample) : cells([...level.sample])))))))),
    h('section', { class: 'free' },
      h('h2', {}, '그냥 놀기'),
      h('div', {}, button('🖍️ 색칠', pickPicture), button('🧩 퍼즐', pickPuzzle), button('🦄 스티커', stickerBoard))),
    h('div', { class: 'settings' },
      h('button', { class: 'sound', onclick: toggleSound }, store.sound ? '박수 소리 끄기' : '박수 소리 켜기'),
      store.kids.length < 2 && h('button', { class: 'sound', onclick: () => editKid() }, '아이마다 따로 기록하기'),
      store.knowsInstall && installCard())));
  const inApp = inAppNotice();
  if (inApp) return notice.append(inApp);
  const name = saved.lang === 'en' ? '영어' : '한국어';
  voiceMissing(saved.lang).then((missing) => {
    if (missing) notice.replaceChildren(h('p', { class: 'notice' },
      `이 기기에서 ${name} 소리를 찾지 못했어요. 기기 설정의 "텍스트 음성 변환"에서 ${name}를 받아 주세요.`));
  });
}

// ---------- 아이 고르기 ----------
function useKid(kid) {
  store.now = kid.id;
  saved = kid;
  save();
}
const kidButtons = (onpick) => store.kids.map((kid) =>
  h('button', { class: 'kid', onclick: () => onpick(kid) }, emoji(kid.pic, ''), h('span', {}, kid.name)));

function chooseKid() {
  if (outdated) return location.reload();
  const picks = kidButtons((kid) => { useKid(kid); home(); });
  show(null, h('div', { class: 'who' }, inAppNotice() ?? '', h('h1', {}, '누가 할까요?'),
    h('ul', { class: 'kids' }, store.kids.map((kid, i) => h('li', {}, picks[i],
      h('button', { class: 'sound', 'aria-label': `${kid.name} 고치기`, onclick: () => editKid(kid) }, '고치기')))),
    store.kids.length < MOST_KIDS && button('+ 아이 더하기', () => editKid(), 'plain')));
}

function editKid(kid) {
  let pic = kid?.pic ?? nextFace(store);
  const name = h('input', { type: 'text', maxlength: 8, id: 'kid-name', placeholder: kid?.name ?? nextName(store) });
  name.value = kid?.name ?? '';
  const faces = FACES.map((f) => h('button', { class: 'face', 'aria-pressed': String(f === pic), onclick: () => {
    pic = f;
    faces.forEach((b, i) => b.setAttribute('aria-pressed', String(FACES[i] === f)));
  } }, emoji(f, '')));
  const done = button('저장하기', () => {
    const next = { name: cleanName(name.value) || name.placeholder, pic };
    if (kid) Object.assign(kid, next); else addKid(store, next);
    save();
    chooseKid();
  }, 'go');
  const erase = kid && store.kids.length > 1 && button('지우기', () => {
    if (!erase.dataset.sure) {
      erase.dataset.sure = '1';
      erase.textContent = '별과 기록이 모두 사라져요. 지울까요?';
      return;
    }
    removeKid(store, kid);
    useKid(currentKid(store));
    if (store.kids.length > 1) chooseKid(); else home();
  }, 'plain');
  show(null, freeTop('그만두기', store.kids.length > 1 ? chooseKid : home), h('div', { class: 'form' },
    h('h1', { class: 'title' }, kid ? '아이 고치기' : '아이 더하기'),
    !kid && store.kids.length < 2 && h('p', { class: 'help' }, `지금까지 모은 별과 기록은 '${store.kids[0].name}'에게 남아요. 이름은 나중에 고칠 수 있어요.`),
    h('label', { for: 'kid-name' }, '이름'), name,
    h('p', { class: 'pickface' }, '얼굴'), h('div', { class: 'faces' }, faces),
    done, erase));
}

function inAppNotice() {
  const inApp = inAppBrowser(navigator.userAgent);
  if (!inApp) return null;
  return h('div', { class: 'notice' }, inApp === 'kakao'
    ? [h('p', {}, '카카오톡 안에서는 소리가 안 나올 수 있어요.'), button('크롬이나 삼성 인터넷으로 열기', openOutside)]
    : h('p', {}, '이 앱 안에서는 소리가 안 나올 수 있어요. 메뉴에서 "다른 브라우저로 열기"를 눌러 주세요.'));
}
function openOutside() {
  location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`;
}
function toggleSound(e) {
  store.sound = effects.sound = !store.sound;
  save();
  e.currentTarget.textContent = store.sound ? '박수 소리 끄기' : '박수 소리 켜기';
  if (store.sound) cheer('big');
}

// ---------- 받아쓰기 낱말 직접 넣기 ----------
const NEW_LIST = '학교 받아쓰기 넣기';
function myLists() {
  return h('section', { class: 'my' },
    saved.lists.length ? h('ul', { class: 'levels' }, saved.lists.map((list) => h('li', {},
      h('button', { class: 'level', 'data-level': 'my', onclick: () => openList(list) },
        h('span', { class: 'num', 'aria-hidden': 'true' }, '가'),
        h('span', { class: 'body' },
          h('span', { class: 'name' }, list.name, String(saved.last).startsWith(`${list.id}-`) && h('span', { class: 'last' }, '지난번')),
          h('span', { class: 'few' }, parseList(list.text).items.map((i) => i.word).join(' / '))))))) : '',
    h('button', { class: 'add', onclick: () => editList() }, `+ ${NEW_LIST}`));
}

function openList(list) {
  const { items } = parseList(list.text);
  const note = h('div', { class: 'note' });
  const erase = button('지우기', () => {
    if (erase.dataset.sure) {
      saved.lists = saved.lists.filter((l) => l !== list);
      for (const mode of ['practice', 'exam']) delete saved.levels[listLevel(list, mode).id];
      save();
      return home();
    }
    erase.dataset.sure = '1';
    erase.textContent = '정말 지울까요?';
  }, 'plain');
  show(null, freeTop('처음으로', home), h('div', { class: 'stage' },
    h('h1', { class: 'title' }, list.name),
    wordList(items),
    h('div', { class: 'row' },
      button('보고 쓰기 연습', () => startRound(listLevel(list, 'practice'))),
      button('듣고 쓰기 시험', () => startRound(listLevel(list, 'exam')), 'go')),
    note,
    h('div', { class: 'row' }, button('고치기', () => editList(list), 'plain'),
      button('링크로 보내기', () => sendList(list, note), 'plain'), erase)));
}
const wordList = (items) => h('ol', { class: 'wordlist' }, items.map((i) => h('li', {}, i.word)));

function editList(list) {
  const name = h('input', { type: 'text', maxlength: 20, id: 'list-name', placeholder: `받아쓰기 ${saved.lists.length + 1}` });
  const text = h('textarea', { id: 'list-text', rows: 9, maxlength: 3000, placeholder: '맑은 하늘\n바람이 붑니다.\n친구와 놀아요.' });
  name.value = list?.name ?? '';
  text.value = list?.text ?? '';
  const count = h('p', { class: 'count', 'aria-live': 'polite' });
  const recount = () => {
    const { items, tooLong, over } = parseList(text.value);
    count.textContent = [
      items.length ? `${items.length}개를 찾았어요` : '아직 낱말이 없어요',
      tooLong && `너무 긴 ${tooLong}줄은 빠져요`,
      over && `30개까지 넣을 수 있어서 ${over}개는 빠져요`,
    ].filter(Boolean).join('. ');
    done.disabled = !items.length;
  };
  const done = button('저장하기', () => {
    const next = { id: list?.id ?? newListId(), name: cleanName(name.value) || name.placeholder, text: text.value };
    if (list) Object.assign(list, next); else saved.lists.push(next);
    save();
    openList(list ?? next);
  }, 'go');
  text.addEventListener('input', recount);
  show(null, freeTop('그만두기', () => (list ? openList(list) : home())), h('div', { class: 'form' },
    h('h1', { class: 'title' }, list ? '받아쓰기 고치기' : NEW_LIST),
    h('label', { for: 'list-name' }, '이름'), name,
    h('label', { for: 'list-text' }, '낱말이나 문장을 한 줄에 하나씩 적어요'), text,
    h('p', { class: 'help' }, '급수표를 붙여 넣어도 돼요. 앞에 붙은 번호는 알아서 빼요. 영어도 돼요.'),
    count, done));
  recount();
}
const newListId = () => `my${Date.now().toString(36)}`;

async function sendList(list, note) {
  const url = `${location.origin}${location.pathname}#w=${packList(list)}`;
  if (navigator.share) {
    try { return await navigator.share({ title: `낱말놀이터 ${list.name}`, url }); }
    catch (e) { if (e.name === 'AbortError') return; /* 보내기 창이 막힌 기기에서는 아래처럼 복사한다 */ }
  }
  try {
    await navigator.clipboard.writeText(url);
    note.replaceChildren(h('p', {}, '링크를 복사했어요. 메신저에 붙여 넣어 보내세요.'));
  } catch {
    const box = h('textarea', { rows: 3, readonly: true, 'aria-label': '보낼 링크' });
    box.value = url;
    note.replaceChildren(h('p', {}, '이 링크를 복사해서 보내세요.'), box);
    box.select();
  }
}

/** 받은 링크로 열었으면 넣을지 물어본다. 묻지 않았으면 false */
function receiveList() {
  const code = /^#w=(.*)$/.exec(location.hash)?.[1];
  if (code === undefined) return false;
  const got = unpackList(code);
  const leave = () => { history.replaceState(null, '', location.pathname + location.search); home(); };
  if (!got) {
    show(null, h('div', { class: 'stage arrived' }, h('h1', { class: 'title' }, '낱말을 읽지 못했어요'),
      h('p', {}, '링크가 잘린 것 같아요. 보낸 분께 다시 보내 달라고 해 주세요.'), button('처음으로', leave, 'go')));
    return true;
  }
  const add = (kid) => {
    useKid(kid);
    const same = saved.lists.find((l) => l.name === got.name && l.text === got.text);
    const list = same ?? { id: newListId(), name: got.name || `받아쓰기 ${saved.lists.length + 1}`, text: got.text };
    if (!same) { saved.lists.push(list); save(); }
    leave();
    openList(list);
  };
  const many = store.kids.length > 1;
  show(null, h('div', { class: 'stage arrived' }, inAppNotice() ?? '',
    h('h1', { class: 'title' }, '받아쓰기가 왔어요'), h('p', {}, got.name),
    wordList(parseList(got.text).items),
    many && h('p', { class: 'guide' }, '누구에게 넣을까요?'),
    many && h('div', { class: 'row' }, kidButtons(add)),
    h('div', { class: 'row' }, button('안 넣을래요', leave), !many && button('넣기', () => add(saved), 'go'))));
  return true;
}
window.addEventListener('hashchange', receiveList);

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
async function startRound(level) {
  saved.last = level.id;
  const progress = (saved.levels[level.id] = saved.levels[level.id] ?? {});
  save();
  const items = pickRound(level.items, progress);
  const steps = buildSteps(level, items);
  const here = screen;
  await Promise.all(['ko', 'en'].map((lang) => {
    const text = items.filter((i) => i.lang === lang).map((i) => i.word).join('');
    return text && fontsReady(text, lang);
  }));
  if (here !== screen) return; // 기다리는 동안 다른 곳을 눌렀다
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
    const stage = h('div', { class: 'stage playing' });
    show({ num: level.num, lang: item.lang },
      h('div', { class: 'top' },
        h('button', { class: 'quit', onclick: home }, '그만하기'),
        counter,
        cells(items.map((i) => (done.has(i) ? i.pic ?? '⭐' : i === item ? '✏️' : '')))),
      stage);
    STEPS[kind]({ level, item, stage, next, reward, markHard: () => hard.add(item), keep: (images) => mine.set(item, images) });
  }
  next();
}

const STEPS = {
  // 듣고 따라 말하기
  meet({ item, stage, next }) {
    stage.append(picture(item), item.parts ? h('p', { class: 'reading' }, item.word) : printed(item, 'big'), meaning(item),
      h('p', { class: 'guide' }, '듣고 큰 소리로 말해요'),
      h('div', { class: 'row' }, listen(item.word, item.lang), button('말했어요', next, 'go')));
    say(item.word, item.lang);
  },

  // 흐린 글씨 따라쓰기. 낱말을 한 번에 쓴다. 문장이면 낱말마다 차례로 쓴다.
  trace({ item, stage, next, reward, markHard, keep }) {
    const parts = partsOf(item), images = [];
    const hint = '흐린 글씨를 따라 써요';
    let missed = false;
    const begin = () => {
      let tries = 0;
      const pad = createPad({ word: parts[images.length], lang: item.lang, guide: true });
      const guide = h('p', { class: 'guide' }, hint);
      const check = () => {
        if (pad.empty) { guide.textContent = '손가락으로 써 보세요'; return replay(pad.el, 'shake'); }
        const { ok, strayed } = pad.check();
        if (!ok) missed = true;
        if (!ok && ++tries < 3) {
          guide.textContent = strayed ? '글씨 밖으로 나간 선을 지워 볼까요?' : '노란 곳을 더 써 볼까요?';
          return replay(pad.el, 'shake');
        }
        if (!ok) markHard();
        images.push(pad.toImages());
        if (images.length < parts.length) return begin();
        keep(images);
        reward({ missed });
        stage.replaceChildren(picture(item), h('div', { class: 'pop' }, written(item, images, 'big')), meaning(item),
          h('p', { class: 'guide' }, '내가 쓴 글씨예요!'), button('다음', next, 'go'));
        say(item.word, item.lang);
      };
      stage.replaceChildren(h('div', { class: 'row' }, picture(item, 'pic small'), meaning(item), whereNow(item, images, true)), pad.el, guide,
        h('div', { class: 'row tools' },
          button('지우기', () => { pad.undo(); guide.textContent = hint; }),
          button('모두 지우기', () => { pad.clear(); guide.textContent = hint; }),
          button('다 썼어요', check, 'go')));
      pad.fit();
      if (parts.length > 1) say(parts[images.length], item.lang);
    };
    begin();
  },

  // 소리를 듣고 빈칸에 쓰기. 낱말을 한 번에 쓴다. 문장이면 낱말마다 차례로 쓴다.
  write({ item, stage, next, reward, markHard, keep, retried = false }) {
    const sound = item.sentence ?? item.word;
    const parts = partsOf(item), images = [];
    const begin = () => {
      const part = parts[images.length];
      const pad = createPad({ word: part, lang: item.lang });
      const guide = h('p', { class: 'guide' }, item.sentence ? '빈칸에 들어갈 말을 써요' : '듣고 써요');
      const peek = async () => {
        markHard();
        pad.showGhost(true);
        await wait(1500);
        pad.showGhost(false);
      };
      const check = () => {
        if (pad.empty) { guide.textContent = '손가락으로 써 보세요'; return replay(pad.el, 'shake'); }
        images.push(pad.toImages());
        if (images.length < parts.length) begin(); else compare();
      };
      stage.replaceChildren(
        item.sentence ? blankSentence(item) : picture(item, 'pic small'), meaning(item), whereNow(item, images, false),
        pad.el, guide,
        h('div', { class: 'row tools' },
          parts.length > 1 ? [button('🔊 전체', () => say(sound, item.lang)), button('🔊 낱말', () => say(part, item.lang))]
            : button('🔊 듣기', () => say(sound, item.lang)),
          button('살짝 보기', peek)),
        h('div', { class: 'row tools' }, button('지우기', () => pad.undo()), button('모두 지우기', () => pad.clear()), button('다 썼어요', check, 'go')));
      pad.fit();
      say(images.length ? part : sound, item.lang);
    };
    const compare = () => {
      stage.replaceChildren(
        h('div', { class: 'compare' }, h('p', {}, '내가 쓴 글씨'), written(item, images, 'big')),
        h('div', { class: 'compare' }, h('p', {}, '맞는 글씨'), printed(item, 'big'),
          parts.join(' ') !== item.word && h('p', { class: 'sentence' }, item.word)),
        h('p', { class: 'guide' }, retried ? '똑같이 썼나요?' : '다르면 다시 써요. 별을 하나 더 받아요!'),
        h('div', { class: 'row' },
          button('다시 쓸래요', () => { markHard(); STEPS.write({ item, stage, next, reward, markHard, keep, retried: true }); }),
          button('똑같아요', () => { keep(images); reward({ retried }); next(); }, 'go')));
      say(item.word, item.lang);
    };
    begin();
  },

  // 먼저 혼자 읽고, 그다음에 소리를 듣고 맞춰 본다
  read({ item, stage, next, reward }) {
    const guide = h('p', { class: 'guide' }, '혼자 소리 내어 읽어요');
    const row = h('div', { class: 'row' });
    if (item.lang === 'en') row.append(button('🔊 먼저 듣기', () => say(item.sentence, item.lang)));
    row.append(button('읽었어요', () => {
      reward();
      guide.textContent = '이렇게 읽어요';
      say(item.sentence, item.lang);
      row.replaceChildren(listen(item.sentence, item.lang), button('다음', next, 'go'));
    }, 'go'));
    stage.append(emoji(item.pic), h('p', { class: 'reading' }, item.sentence), meaning(item), guide, row);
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
      say(sound, item.lang);
      if (item.tip) { // 설명은 아이가 읽을 만큼 두고, 직접 넘긴다
        stage.replaceChildren(emoji(item.pic), h('p', { class: 'sentence' }, item.sentence),
          meaning(item), printed(item, 'big'), h('p', { class: 'tip' }, item.tip),
          h('div', { class: 'row' }, listen(sound, item.lang), button('써 볼래요', next, 'go')));
        return;
      }
      guide.textContent = '맞았어요';
      replay(el, 'pop');
      await wait(1200);
      if (here === screen) next();
    };
    stage.append(emoji(item.pic), item.sentence ? blankSentence(item) : '', meaning(item), guide,
      h('div', { class: 'options' }, shuffle([item.word, ...item.wrong]).map((word) => h('button', { class: 'option', onclick: (e) => pick(e, word) }, word))),
      listen(sound, item.lang));
    say(sound, item.lang);
  },

  puzzle({ level, item, stage, next, reward }) {
    const go = button('다음', next, 'go');
    const guide = h('p', { class: 'guide' }, '조각을 끌어서 자리를 바꿔요');
    go.style.visibility = 'hidden';
    stage.append(guide, createPuzzle({
      ...level.puzzle, pic: item.pic,
      onDone() { guide.textContent = '다 맞췄어요!'; go.style.visibility = ''; reward(); say(item.word, item.lang); },
    }), go);
  },
};

/** 문장에서 지금 쓰는 자리. reveal 이면 글자를 보여 주고, 아니면 빈칸만 보여 준다. */
function whereNow(item, images, reveal) {
  const parts = partsOf(item);
  if (parts.length < 2) return '';
  return h('p', { class: 'where' }, parts.map((part, i) =>
    h('span', { class: i === images.length ? 'now' : i < images.length ? 'past' : '' }, reveal || i < images.length ? part : '')));
}

function blankSentence(item) {
  const [before, after] = item.sentence.split(item.word);
  return h('p', { class: 'sentence' }, before, h('b', { 'aria-label': '빈칸' }, item.word), after);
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
      say(text, item.lang);
      await wait(words ? 2600 : 1500);
      if (here === screen) next();
      return;
    }
    missed = true;
    markHard();
    guide.textContent = '순서를 다시 볼까요?';
    replay(slots, 'shake');
    say(text, item.lang);
    await wait(900);
    if (here !== screen) return;
    placed.length = wrongAt;
    locked = false;
    draw();
  }
  draw();
  stage.append(emoji(item.pic), meaning(item), slots, guide, h('div', { class: 'row' }, buttons),
    h('div', { class: 'row' }, listen(text, item.lang), button('하나 빼기', undo)));
  say(text, item.lang);
}

function finish({ level, items, mine, hard, earned, stickersBefore }) {
  const fresh = STICKERS.slice(stickersBefore, stickerCount(saved.stars, STICKERS.length));
  const list = saved.lists.find((l) => listLevel(l, 'practice').id === level.id);
  const up = list ? listLevel(list, 'exam') : hard.size === 0 && LEVELS.find((l) => l.id === level.id + 1);
  show(level, h('div', { class: 'stage' },
    h('h1', {}, '오늘 내가 쓴 낱말'),
    h('ul', { class: 'mine pop' }, items.map((i) => h('li', {}, emoji(i.pic ?? '✏️', ''), mine.has(i) ? written(i, mine.get(i)) : printed(i)))),
    h('p', { class: 'guide' }, `이번에 별 ${earned}개를 모았어요`),
    fresh.length ? h('div', { class: 'row gift' }, emoji(fresh.join(''), 'pic small pop'), h('p', {}, '새 스티커가 나왔어요!')) : '',
    h('div', { class: 'row' },
      fresh.length ? button('스티커 붙이기', stickerBoard, 'go') : '',
      button('🖍️ 색칠하기', pickPicture, fresh.length ? '' : 'go'),
      button('한 판 더', () => startRound(level)),
      up && button(list ? '듣고 쓰기 시험' : `${up.num}단계 해보기`, () => startRound(up)),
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
  const all = LEVELS.filter((l) => l.lang === saved.lang).flatMap((l) => l.items).filter((i) => !i.sentence);
  const item = all[Math.floor(Math.random() * all.length)];
  const guide = h('p', { class: 'guide' }, '조각을 끌어서 자리를 바꿔요');
  const again = button('다른 퍼즐', () => freePuzzle(cols, rows), 'go');
  show(null, freeTop('조각 수 고르기', pickPuzzle), h('div', { class: 'stage' }, guide,
    createPuzzle({ pic: item.pic, cols, rows, onDone() { guide.textContent = item.word; cheer('big'); say(item.word, item.lang); } }), again));
}

const start = () => (store.kids.length > 1 ? chooseKid() : home());
if (!receiveList()) start();

// 고치는 동안 옛 파일이 나오지 않게, 인터넷에 올린 주소에서만 담아 둔다
if (location.protocol === 'https:') {
  keepOffline({
    myText: JSON.stringify(store.kids),
    onUpdate() { outdated = true; if (app.querySelector('.home, .who')) home(); },
  }).catch(() => { /* 담지 못해도 인터넷이 있으면 그대로 쓸 수 있다 */ });
}
