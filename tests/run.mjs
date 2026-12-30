import assert from 'assert';
import fs from 'fs';
import { LEVELS } from '../src/levels.js';
import {
  shuffle, pickRound, buildSteps, makeTiles, isSolved, shuffledPieces, scoreTrace,
  starsFor, stickerCount, starsToNext, inAppBrowser, installHow, padLayout, scoreWord,
} from '../src/logic.js';
import { parseList, listLevel, packList, unpackList, allNew } from '../src/lists.js';
import { fontFiles } from '../src/offline.js';
import { readStore, addKid, removeKid, currentKid, nextName, nextFace } from '../src/kids.js';
import { misspell } from '../src/spell.js';
import { BOSSES, FOES, bossOf, learned, bossPlan, myBossPlan, pickFoe, nextStop, crownsOf, stageName, unseen } from '../src/ladder.js';
import { gameWords, makeCards, balloonLabels, gridWords, makeGrid, lineBetween, linePairs } from '../src/games.js';
import { DOTS, dotLabels } from '../src/dots.js';
import { BOARDS, STICKERS as ALL_STICKERS, boardOf } from '../src/stickers.js';
import { appFiles, stampOf, readStamp } from '../tools/stamp.mjs';

// 브라우저에만 있는 함수라 Node 에서는 같은 일을 하는 것으로 채운다
if (!globalThis.btoa) globalThis.btoa = (s) => Buffer.from(s, 'binary').toString('base64');
if (!globalThis.atob) globalThis.atob = (s) => Buffer.from(s, 'base64').toString('binary');

let failed = 0;
function test(name, fn) {
  try { fn(); console.log('통과', name); }
  catch (e) { failed++; console.log('실패', name, '\n   ', e.message); }
}
// 정해진 순서로 값을 내는 난수 (테스트가 매번 같은 결과를 내도록)
function seeded(seed = 1) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}
const mask = (s) => [...s].map(Number);
const hasBatchim = (ch) => (ch.charCodeAt(0) - 0xac00) % 28 !== 0;
const KO = LEVELS.filter((l) => l.lang === 'ko');
const EN = LEVELS.filter((l) => l.lang === 'en');
const level = (n) => KO.find((l) => l.num === n);
const english = (n) => EN.find((l) => l.num === n);
const ids = (items) => items.map((i) => i.id);

// --- 단계별 내용 ---
test('한글은 8단계, 영어는 6단계까지 있고 번호표가 겹치지 않는다', () => {
  assert.deepStrictEqual(KO.map((l) => l.num), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepStrictEqual(EN.map((l) => l.num), [1, 2, 3, 4, 5, 6]);
  assert.strictEqual(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
});
test('단계마다 문제가 20개이고 겹치지 않는다', () => {
  for (const l of LEVELS) {
    assert.strictEqual(l.items.length, 20, `${l.id}단계`);
    assert.strictEqual(new Set(ids(l.items)).size, 20, `${l.id}단계`);
    assert.strictEqual(new Set(l.items.map((i) => i.word)).size, 20, `${l.id}단계 낱말`);
  }
});
test('낱말마다 그림이 있다', () => {
  for (const l of LEVELS) for (const i of l.items) assert.match(i.pic, /\p{Extended_Pictographic}/u, i.id);
});
test('한글 단계에서 쓰는 글자는 모두 완성된 한글이다', () => {
  for (const l of KO) for (const i of l.items) assert.match(i.word, /^[가-힣]+$/, i.id);
});
test('1단계에는 받침이 없다', () => {
  for (const i of level(1).items) assert.ok(![...i.word].some(hasBatchim), i.word);
});
test('2단계 낱말에는 모두 받침이 있다', () => {
  for (const i of level(2).items) assert.ok([...i.word].some(hasBatchim), i.word);
});
test('3단계 낱말은 세 글자 이상이다', () => {
  for (const i of level(3).items) assert.ok(i.word.length >= 3, i.word);
});
test('고르기 보기는 정답과 다르고 서로도 다르다', () => {
  for (const l of LEVELS.filter((x) => x.steps.includes('choose'))) {
    for (const i of l.items) assert.strictEqual(new Set([i.word, ...i.wrong]).size, 3, i.word);
  }
});
test('문장에는 빈칸으로 만들 낱말이 한 번만 들어 있다', () => {
  for (const l of LEVELS) for (const i of l.items) {
    if (i.sentence) assert.strictEqual(i.sentence.split(i.word).length, 2, i.sentence);
  }
});
test('6단계 정답이나 보기에는 쌍자음이 나온다', () => {
  const tense = (ch) => {
    const n = ch.charCodeAt(0) - 0xac00;
    return [1, 4, 8, 10, 13].includes(Math.floor(n / 588)) || [2, 20].includes(n % 28);
  };
  for (const i of level(6).items) assert.ok([...i.word, ...i.wrong.join('')].some(tense), i.word);
});
test('7단계 정답에는 모두 겹받침이 있다', () => {
  const double = [3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18]; // ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ
  for (const i of level(7).items) {
    assert.ok([...i.word].some((c) => double.includes((c.charCodeAt(0) - 0xac00) % 28)), i.word);
  }
});
test('6~8단계에는 왜 그렇게 쓰는지 설명이 있다', () => {
  for (const n of [6, 7, 8]) for (const i of level(n).items) assert.ok(i.tip && i.tip.length > 5, i.word);
});
test('단계는 쉬움, 보통, 어려움 순서로 묶인다', () => {
  assert.deepStrictEqual(KO.map((l) => l.group), ['쉬움', '쉬움', '보통', '보통', '보통', '어려움', '어려움', '어려움']);
});

// --- 영어 ---
test('영어 낱말은 소문자이고 우리말 뜻이 있다', () => {
  for (const l of EN) for (const i of l.items) {
    assert.match(i.word, /^[a-z]+$/);
    assert.match(i.ko, /[가-힣]/, i.word);
  }
});
test('영어 1, 2, 3단계는 세 글자, 네 글자, 다섯 글자다', () => {
  for (const [n, size] of [[1, 3], [2, 4], [3, 5]]) {
    for (const i of english(n).items) assert.strictEqual(i.word.length, size, i.word);
  }
});
test('영어 6단계에는 왜 그렇게 쓰는지 설명이 있다', () => {
  for (const i of english(6).items) assert.ok(i.tip && i.tip.length > 5, i.word);
});
test('영어 문장 단계는 혼자 읽기로 끝난다', () => {
  for (const n of [5, 6]) assert.strictEqual(english(n).steps[english(n).steps.length - 1], 'read');
});

// --- 낱말을 한 번에 쓰는 칸 ---
const shape = (...a) => { const { cols, rows } = padLayout(...a); return [cols, rows]; };
test('폰에서 세 글자까지는 한 줄로 쓴다', () => {
  assert.deepStrictEqual(shape(2, 344, 360), [2, 1]);
  assert.deepStrictEqual(shape(3, 344, 360), [3, 1]);
});
test('폰에서 칸이 너무 작아지면 두 줄로 나눈다', () => {
  assert.deepStrictEqual(shape(4, 344, 360), [2, 2]);
  assert.deepStrictEqual(shape(5, 344, 360), [3, 2]);
});
test('넓은 화면에서는 긴 낱말도 한 줄로 쓴다', () => assert.deepStrictEqual(shape(5, 680, 500), [5, 1]));
test('칸은 주어진 자리를 넘지 않는다', () => {
  for (const [n, w, ht] of [[1, 344, 360], [4, 344, 360], [5, 700, 166], [3, 344, 166]]) {
    const { cols, rows, size } = padLayout(n, w, ht);
    assert.ok(cols * size <= w && rows * size <= ht && cols * rows >= n, [n, w, ht].join());
  }
});
// 가로 8, 세로 1 그림에 글자 두 개: 앞 네 칸, 뒤 네 칸
const two = [{ x0: 0, x1: 4, y0: 0, y1: 1 }, { x0: 4, x1: 8, y0: 0, y1: 1 }];
const word = (ink) => scoreWord({ guide: mask('01100110'), near: mask('11111111'), ink: mask(ink), wide: mask(ink) }, 8, two);
test('두 글자를 다 쓰면 통과한다', () => assert.deepStrictEqual(word('01100110'), { ok: true, strayed: false, weak: [] }));
test('덜 쓴 글자가 몇 번째인지 알려준다', () => {
  assert.deepStrictEqual(word('01100000'), { ok: false, strayed: false, weak: [1] });
  assert.deepStrictEqual(word('00000000'), { ok: false, strayed: false, weak: [0, 1] });
});
test('글씨 밖에 많이 쓰면 통과하지 못한다', () => {
  const r = scoreWord({ guide: mask('01000100'), near: mask('01000100'), ink: mask('11111111'), wide: mask('11111111') }, 8, two);
  assert.deepStrictEqual(r, { ok: false, strayed: true, weak: [] });
});

// --- 한 판 고르기 ---
const ten = Array.from({ length: 10 }, (_, n) => ({ id: `w${n}` }));
test('처음에는 앞의 다섯 개가 나온다', () => {
  assert.deepStrictEqual(ids(pickRound(ten, {})), ['w0', 'w1', 'w2', 'w3', 'w4']);
});
test('다음 판에는 안 해본 것이 나온다', () => {
  const seen = Object.fromEntries(['w0', 'w1', 'w2', 'w3', 'w4'].map((id) => [id, { at: 1, hard: false }]));
  assert.deepStrictEqual(ids(pickRound(ten, seen)), ['w5', 'w6', 'w7', 'w8', 'w9']);
});
test('어려워한 것은 두 개까지만 먼저 다시 나온다', () => {
  const seen = Object.fromEntries(['w0', 'w1', 'w2'].map((id) => [id, { at: 1, hard: true }]));
  assert.deepStrictEqual(ids(pickRound(ten, seen)), ['w0', 'w1', 'w3', 'w4', 'w5']);
});
test('다 해봤으면 오래된 것부터 나온다', () => {
  const seen = Object.fromEntries(ten.map((w, n) => [w.id, { at: 100 - n, hard: false }]));
  assert.deepStrictEqual(ids(pickRound(ten, seen)), ['w9', 'w8', 'w7', 'w6', 'w5']);
});

// --- 순서 만들기 ---
const kinds = (n) => buildSteps(level(n), level(n).items.slice(0, 2)).map((s) => s.kind);
test('1단계는 낱말마다 퍼즐이 있다', () => {
  assert.deepStrictEqual(kinds(1), ['meet', 'trace', 'puzzle', 'meet', 'trace', 'puzzle']);
});
test('4단계는 맨 끝에만 퍼즐이 있다', () => {
  assert.deepStrictEqual(kinds(4), ['choose', 'write', 'choose', 'write', 'puzzle']);
});

// --- 글자 조각과 퍼즐 ---
test('섞어도 내용은 그대로이고 원본은 바뀌지 않는다', () => {
  const src = [1, 2, 3, 4];
  assert.deepStrictEqual(shuffle(src, seeded()).sort(), [1, 2, 3, 4]);
  assert.deepStrictEqual(src, [1, 2, 3, 4]);
});
test('글자 조각에는 정답 글자가 다 있고 정답 순서로 놓이지 않는다', () => {
  for (let s = 1; s < 50; s++) {
    const tiles = makeTiles(['해', '바', '라', '기'], [], seeded(s));
    assert.deepStrictEqual([...tiles].sort(), ['기', '라', '바', '해']);
    assert.notDeepStrictEqual(tiles, ['해', '바', '라', '기']);
  }
});
test('퍼즐은 맞춰진 채로 시작하지 않는다', () => {
  for (let s = 1; s < 50; s++) assert.ok(!isSolved(shuffledPieces(4, seeded(s))));
});
test('조각이 모두 제자리면 다 맞춘 것이다', () => {
  assert.ok(isSolved([0, 1, 2, 3]));
  assert.ok(!isSolved([1, 0, 2, 3]));
});

// --- 따라쓰기 판정: guide 글씨, near 글씨 둘레, ink 쓴 선, wide 넓게 본 쓴 선 ---
test('글씨를 따라 쓰면 통과한다', () => {
  assert.ok(scoreTrace({ guide: mask('0110'), near: mask('1111'), ink: mask('0110'), wide: mask('1111') }).ok);
});
test('안 쓰면 통과하지 못한다', () => {
  assert.ok(!scoreTrace({ guide: mask('0110'), near: mask('1111'), ink: mask('0000'), wide: mask('0000') }).ok);
});
test('반만 쓰면 통과하지 못한다', () => {
  assert.ok(!scoreTrace({ guide: mask('1111'), near: mask('1111'), ink: mask('1100'), wide: mask('1100') }).ok);
});
test('획 하나쯤 빠지면 통과하지 못한다', () => {
  assert.ok(!scoreTrace({ guide: mask('1111111111'), near: mask('1111111111'), ink: mask('1111111100'), wide: mask('1111111100') }).ok);
});
test('칸을 마구 칠하면 통과하지 못한다', () => {
  assert.ok(!scoreTrace({ guide: mask('10000000'), near: mask('11000000'), ink: mask('11111111'), wide: mask('11111111') }).ok);
});

test('덜 쓴 것과 밖으로 나간 것을 구분한다', () => {
  assert.strictEqual(scoreTrace({ guide: mask('1111'), near: mask('1111'), ink: mask('1100'), wide: mask('1100') }).strayed, false);
  assert.strictEqual(scoreTrace({ guide: mask('1100'), near: mask('1100'), ink: mask('0011'), wide: mask('0011') }).strayed, true);
});

// --- 별과 스티커 ---
test('한 번에 해내면 별 두 개, 틀렸다가 해내도 별 하나를 받는다', () => {
  for (const kind of ['trace', 'build', 'order', 'choose']) {
    assert.strictEqual(starsFor(kind, { missed: false }), 2, kind);
    assert.strictEqual(starsFor(kind, { missed: true }), 1, kind);
  }
});
test('듣고 쓰기는 스스로 다시 쓰면 별을 더 받는다', () => {
  assert.strictEqual(starsFor('write', {}), 1);
  assert.strictEqual(starsFor('write', { retried: true }), 2);
});
test('말하기, 읽기, 퍼즐은 해내면 별 하나를 받는다', () => {
  for (const kind of ['meet', 'read', 'puzzle']) assert.strictEqual(starsFor(kind, {}), 1, kind);
});
test('별 15개마다 스티커가 하나 생기고 가진 수를 넘지 않는다', () => {
  assert.deepStrictEqual([0, 14, 15, 31, 9999].map((n) => stickerCount(n, 24)), [0, 0, 1, 2, 24]);
});
test('다음 스티커까지 남은 별을 알려주고, 다 모았으면 0이다', () => {
  assert.deepStrictEqual([0, 14, 15, 9999].map((n) => starsToNext(n, 24)), [15, 1, 15, 0]);
});
test('문장 단계에는 낱말마다 끝에 혼자 읽기가 있다', () => {
  for (const n of [5, 6, 7, 8]) assert.strictEqual(level(n).steps[level(n).steps.length - 1], 'read', String(n));
});

// --- 받아쓰기 낱말 직접 넣기 ---
const parsed = (text) => parseList(text).items.map((i) => i.word);
test('한 줄에 하나씩 읽고 빈 줄과 겹친 줄은 뺀다', () => {
  assert.deepStrictEqual(parsed('사과\n\n  바다 \r\n사과\n'), ['사과', '바다']);
});
test('급수표에 붙은 번호를 뗀다', () => {
  assert.deepStrictEqual(parsed('1. 맑은 하늘\n2) 넓은 바다\n(3) 푸른 산\n④ 깊은 강\n10.높은 산'),
    ['맑은 하늘', '넓은 바다', '푸른 산', '깊은 강', '높은 산']);
});
test('번호가 아닌 숫자는 떼지 않는다', () => assert.deepStrictEqual(parsed('3마리\n10살이에요.'), ['3마리', '10살이에요.']));
test('쉼표로 낱말을 세 개 이상 늘어놓으면 나누고, 문장의 쉼표는 그대로 둔다', () => {
  assert.deepStrictEqual(parsed('사과, 버스, 기차'), ['사과', '버스', '기차']);
  assert.deepStrictEqual(parsed('네, 좋아요.\n산, 들, 바다로 가요.'), ['네, 좋아요.', '산, 들, 바다로 가요.']);
});
test('문장은 띄어 쓴 낱말마다 나누어 쓰고 문장 부호는 쓰지 않는다', () => {
  const [a, b, c] = parseList("하늘이 맑습니다.\nLet's go!\n“와!” 하고 웃어요").items;
  assert.deepStrictEqual(a.parts, ['하늘이', '맑습니다']);
  assert.deepStrictEqual(b.parts, ["Let's", 'go']);
  assert.deepStrictEqual(c.parts, ['와', '하고', '웃어요']);
});
test('줄마다 한글인지 영어인지 알아낸다', () => {
  assert.deepStrictEqual(parseList('사과\napple\nTV를 봐요').items.map((i) => i.lang), ['ko', 'en', 'ko']);
});
test('쓸 글자가 없는 줄은 빼고, 너무 긴 줄은 뺐다고 알려준다', () => {
  const r = parseList(`...\n사과\n${'가'.repeat(13)}\n${'가나 '.repeat(25)}`);
  assert.deepStrictEqual(r.items.map((i) => i.word), ['사과']);
  assert.strictEqual(r.tooLong, 2);
  assert.strictEqual(parseList('My favorite food is strawberry ice cream.').items.length, 1);
});
test('30개까지만 넣고 넘친 수를 알려준다', () => {
  const r = parseList(Array.from({ length: 33 }, (_, n) => `낱말${n}`).join('\n'));
  assert.deepStrictEqual([r.items.length, r.over], [30, 3]);
});
test('아는 낱말에는 그림이 붙는다', () => {
  assert.strictEqual(parseList('사과').items[0].pic, '🍎');
  assert.strictEqual(parseList('민들레 홀씨').items[0].pic, undefined);
});
const mine = { id: 'my1', name: '1급', text: '하늘\n바다' };
test('연습은 보고 쓰고, 시험은 듣고 쓴다', () => {
  const practice = listLevel(mine, 'practice'), exam = listLevel(mine, 'exam');
  assert.deepStrictEqual(practice.steps, ['meet', 'trace']);
  assert.deepStrictEqual(exam.steps, ['write']);
  assert.notStrictEqual(practice.id, exam.id); // 연습한 것이 시험에서 뒤로 밀리지 않게 기록을 따로 둔다
  assert.deepStrictEqual(buildSteps(exam, exam.items).map((s) => s.kind), ['write', 'write']);
});
test('보낸 링크를 열면 같은 낱말이 나온다', () => {
  const code = packList({ name: '1학기 3급', text: '맑은 하늘\napple 🍎' });
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  assert.deepStrictEqual(unpackList(code), { name: '1학기 3급', text: '맑은 하늘\napple 🍎' });
});
test('잘리거나 엉뚱한 링크는 받지 않는다', () => {
  const code = packList(mine);
  for (const bad of ['', '!!!', code.slice(0, -5), btoa('{"a":1}'), btoa('["이름만"]'.replace(/[^\x00-\x7f]/g, 'x'))]) {
    assert.strictEqual(unpackList(bad), null, bad);
  }
});

// --- 메신저 안에서 열었는지 ---
test('카카오톡과 다른 앱 안의 브라우저를 구분한다', () => {
  assert.strictEqual(inAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-S911N; wv) Chrome/130 Mobile Safari/537.36;KAKAOTALK 2510'), 'kakao');
  assert.strictEqual(inAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-S911N; wv) Chrome/130 Mobile Instagram 300'), 'other');
  assert.strictEqual(inAppBrowser('Mozilla/5.0 (Linux; Android 10; K) Chrome/130.0.0.0 Mobile Safari/537.36'), null);
  assert.strictEqual(inAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-S911N) SamsungBrowser/27.0 Chrome/125 Mobile Safari/537.36'), null);
});

test('홈 화면에 넣는 방법을 브라우저에 맞게 알려준다', () => {
  assert.match(installHow('Mozilla/5.0 (Linux; Android 14; SM-S911N) SamsungBrowser/27.0 Chrome/125 Mobile Safari/537.36'), /현재 페이지 추가/);
  assert.match(installHow('Mozilla/5.0 (Linux; Android 10; K) Chrome/130.0.0.0 Mobile Safari/537.36'), /홈 화면에 추가/);
  assert.match(installHow('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1'), /공유/);
  assert.strictEqual(installHow('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36 Edg/130'), null);
  assert.strictEqual(installHow('Mozilla/5.0 (Linux; Android 14; SM-S911N; wv) Chrome/130 Mobile Safari/537.36;KAKAOTALK 2510'), null);
});

// --- 사다리와 보스 ---
const ladder = (lang) => LEVELS.filter((l) => l.lang === lang);
const everyBoss = (check) => BOSSES.forEach((boss) => {
  const levels = ladder(boss.lang).filter((l) => l.group === boss.group);
  for (let i = 0; i < 30; i++) check(boss, levels, bossPlan(levels, {}));
});
test('묶음마다 보스가 하나씩 있고, 마지막 보스가 끝판왕이다', () => {
  for (const lang of ['ko', 'en']) {
    const groups = [...new Set(ladder(lang).map((l) => l.group))];
    assert.deepStrictEqual(BOSSES.filter((b) => b.lang === lang).map((b) => b.group), groups);
    assert.deepStrictEqual(groups.map((g) => Boolean(bossOf(lang, g).final)), groups.map((_, i) => i === groups.length - 1));
  }
  assert.strictEqual(new Set(BOSSES.map((b) => b.id)).size, BOSSES.length);
});
test('보스는 여덟 문제이고, 마지막은 글씨 쓰기다', () => {
  everyBoss((boss, levels, { steps, power }) => {
    assert.strictEqual(steps.length, 8);
    assert.ok(['trace', 'write'].includes(steps[7].kind));
    assert.strictEqual(new Set(steps.map((s) => s.item)).size, 8, '같은 낱말이 두 번 나오지 않는다');
    assert.strictEqual(power, steps.reduce((sum, s) => sum + s.hit, 0), '다 맞히면 힘이 꼭 0이 된다');
    assert.ok(new Set(steps.map((s) => s.kind)).size >= 3, '문제 종류가 섞인다');
  });
});
test('한 단계만 해 본 아이에게도 보스가 세 가지 넘게 섞어 낸다', () => {
  for (const level of LEVELS) for (let i = 0; i < 60; i++) {
    const kinds = new Set(bossPlan([level], {}).steps.map((s) => s.kind));
    assert.ok(kinds.size >= 3, `${level.lang} ${level.num}단계: ${[...kinds]}`);
  }
});
test('보스는 낱말에 맞는 문제만 낸다', () => {
  everyBoss((boss, levels, { steps }) => steps.forEach(({ kind, item, level }) => {
    assert.ok(level.items.includes(item));
    if (kind === 'choose') assert.ok(item.wrong, item.id);
    if (kind === 'fill') assert.ok(item.sentence && !item.wrong, item.id);
    if (kind === 'order') assert.ok(item.sentence.split(' ').length > 1, item.id);
    if (['find', 'name', 'build'].includes(kind)) assert.ok(!item.sentence, item.id);
    if (kind === 'build') assert.ok([...item.word].length > 1, item.id);
    if (kind === 'write') assert.ok(level.steps.includes('write'), item.id);
  }));
});
test('보스는 배운 낱말을 먼저 내고, 어려워한 낱말은 꼭 낸다', () => {
  const levels = ladder('ko').filter((l) => l.group === '쉬움');
  const ids = levels[0].items.slice(0, 10).map((i) => i.id);
  const progress = { 1: Object.fromEntries(ids.map((id, i) => [id, { at: i, hard: i === 9 }])) };
  for (let i = 0; i < 30; i++) {
    const used = bossPlan(levels, progress).steps.map((s) => s.item.id);
    assert.ok(used.every((id) => ids.includes(id)));
    assert.ok(used.includes(ids[9]));
  }
});
test('배운 낱말 수는 지금 있는 낱말만 센다', () => {
  const level = ladder('ko')[0];
  assert.strictEqual(learned(level, undefined), 0);
  assert.strictEqual(learned(level, { 오리: { at: 1 }, 없는낱말: { at: 1 } }), 1);
});
test('묶음의 마지막 단계 다음은 보스, 보스 다음은 다음 묶음이다', () => {
  const ko = ladder('ko');
  assert.strictEqual(nextStop(LEVELS, ko[0]), ko[1]);
  assert.strictEqual(nextStop(LEVELS, ko[1]), bossOf('ko', '쉬움'));
  assert.strictEqual(nextStop(LEVELS, bossOf('ko', '쉬움')), ko[2]);
  assert.strictEqual(nextStop(LEVELS, bossOf('ko', '어려움')), null, '끝판왕 다음은 없다. 영어로 넘어가지 않는다');
});

test('듣고 고르기와 보고 고르기도 한 번에 맞히면 별을 더 준다', () => {
  for (const kind of ['find', 'name', 'fill']) assert.deepStrictEqual([starsFor(kind), starsFor(kind, { missed: true })], [2, 1]);
});

// --- 놀이 ---
test('놀이에는 배운 낱말이 먼저 나온다', () => {
  const progress = { 3: { 비행기: { at: 1, hard: false }, 자전거: { at: 2, hard: true } } };
  for (let i = 0; i < 20; i++) {
    const words = gameWords(ladder('ko'), progress, 3, 6).map((w) => w.word);
    assert.strictEqual(words.length, 6);
    assert.ok(words.includes('비행기') && words.includes('자전거'));
  }
});
test('놀이 낱말은 그림도 글자도 겹치지 않고, 문장은 나오지 않는다', () => {
  for (const lang of ['ko', 'en']) for (const last of [null, ...ladder(lang).map((l) => l.id), 'my1-exam']) {
    for (let i = 0; i < 10; i++) {
      const words = gameWords(ladder(lang), {}, last, 8);
      assert.strictEqual(words.length, 8);
      assert.strictEqual(new Set(words.map((w) => w.pic)).size, 8);
      assert.strictEqual(new Set(words.map((w) => w.word)).size, 8);
      assert.ok(words.every((w) => !w.sentence));
    }
  }
});
test('처음 하는 아이의 놀이는 지난번 단계의 낱말로 한다', () => {
  const level = ladder('ko')[3];
  assert.ok(gameWords(ladder('ko'), {}, level.id, 8).every((w) => level.items.includes(w)));
  assert.ok(gameWords(ladder('ko'), {}, null, 8).every((w) => ladder('ko')[0].items.includes(w)));
});
test('짝 맞추기 카드는 그림과 글자가 한 장씩이다', () => {
  const words = ladder('ko')[0].items.slice(0, 6);
  const cards = makeCards(words);
  assert.strictEqual(cards.length, 12);
  for (const item of words) assert.deepStrictEqual(cards.filter((c) => c.item === item).map((c) => c.side).sort(), ['pic', 'word']);
});
test('풍선에는 답이 꼭 하나 있고, 잘못 쓴 글자가 섞인다', () => {
  const level = ladder('ko')[3];
  for (const target of level.items) {
    const labels = balloonLabels(target, level.items, 6);
    assert.strictEqual(new Set(labels).size, 6);
    assert.strictEqual(labels.filter((l) => l === target.word).length, 1);
    assert.ok(target.wrong.every((w) => labels.includes(w)));
  }
});
test('낱말 찾기 판에는 낱말이 꼭 한 번씩 숨어 있다', () => {
  const steps = [[0, 1], [1, 0], [1, 1]];
  for (const lang of ['ko', 'en']) for (const [size, count, slanted] of [[5, 3, false], [6, 4, false], [7, 5, true]]) {
    for (let i = 0; i < 40; i++) {
      const words = gridWords(gameWords(ladder(lang), {}, ladder(lang)[i % 4].id, 40), size, count);
      assert.strictEqual(words.length, count);
      const { letters, places } = makeGrid(words.map((w) => w.word), size, slanted);
      assert.strictEqual(letters.length, size * size);
      assert.ok(letters.every((c) => c && c.trim()));
      words.forEach(({ word }, n) => {
        assert.strictEqual(places[n].map((p) => letters[p]).join(''), word);
        let seen = 0;
        for (let p = 0; p < size * size; p++) for (const [dy, dx] of steps) {
          const hit = [...word].every((c, k) => {
            const y = Math.floor(p / size) + dy * k, x = (p % size) + dx * k;
            return y < size && x < size && letters[y * size + x] === c;
          });
          if (hit) seen++;
        }
        assert.strictEqual(seen, 1, word);
      });
    }
  }
});
test('쉬운 낱말 찾기 판의 빈칸은 다른 글자로 채워서 눈에 잘 띈다', () => {
  for (let i = 0; i < 20; i++) {
    const { letters, places } = makeGrid(['포도', '기차', '토끼'], 5, false, Math.random, '나무여우바지사자고래');
    const hidden = new Set(places.flat());
    assert.ok(letters.every((c, p) => hidden.has(p) || !'포도기차토끼'.includes(c)));
  }
});
test('낱말 찾기 판은 폰이 멈추지 않게 금방 만든다', () => {
  for (let i = 0; i < 60; i++) {
    let drawn = 0;
    const words = gridWords(gameWords(ladder('ko'), {}, i % 4, 40), 7, 5).map((w) => w.word);
    makeGrid(words, 7, true, () => { drawn++; return Math.random(); });
    assert.ok(drawn < 6000, `${words.join(' ')} 에 ${drawn}번 뽑았다`);
  }
});
test('손가락이 조금 비뚤어도 곧은 줄로 고른다', () => {
  assert.deepStrictEqual(lineBetween(0, 2, 5, false), [0, 1, 2]);
  assert.deepStrictEqual(lineBetween(0, 7, 5, false), [0, 1, 2], '한 줄 아래로 벗어나도 가로로 본다');
  assert.deepStrictEqual(lineBetween(0, 11, 5, false), [0, 5, 10]);
  assert.deepStrictEqual(lineBetween(12, 10, 5, false), [12, 11, 10], '거꾸로 끌어도 된다');
  assert.deepStrictEqual(lineBetween(0, 12, 5, true), [0, 6, 12]);
  assert.deepStrictEqual(lineBetween(2, 19, 5, true), [2, 8, 14], '판 밖으로 나가지 않는다');
  assert.deepStrictEqual(lineBetween(6, 6, 5, true), [6]);
});
test('스티커판 세 장에 스티커가 겹치지 않게 있다', () => {
  assert.deepStrictEqual(BOARDS.map((b) => b.stickers.length), [24, 24, 24]);
  assert.strictEqual(new Set([...ALL_STICKERS, ...BOSSES.map((b) => b.pic)]).size, 72 + BOSSES.length);
  assert.deepStrictEqual([boardOf(0), boardOf(23), boardOf(24), boardOf(71)], [0, 0, 1, 2]);
  assert.ok(BOSSES.every((b) => BOARDS[b.board]));
});

// --- 아이 나누기 ---
test('처음에는 이름을 안 정한 아이 하나로 시작한다', () => {
  const s = readStore(null);
  assert.strictEqual(s.kids.length, 1);
  assert.deepStrictEqual([currentKid(s).name, currentKid(s).stars, currentKid(s).lang, s.sound], ['첫째', 0, 'ko', true]);
});
test('나누기 전에 쓰던 별과 기록은 첫째에게 그대로 간다', () => {
  const old = { last: 3, levels: { 3: { 비행기: { at: 1, hard: false } } }, stars: 40, board: { 0: [1, 2] }, sound: false, lang: 'en', lists: [{ id: 'my1', name: '1급', text: '하늘' }] };
  const s = readStore(JSON.stringify(old));
  const { stars, last, levels, board, lang, lists } = currentKid(s);
  assert.deepStrictEqual({ stars, last, levels, board, lang, lists, sound: s.sound }, old);
});
test('아이마다 별, 기록, 받아쓰기가 따로 남는다', () => {
  const s = readStore(null);
  const second = addKid(s, { name: '둘째', pic: '🦊' });
  second.stars = 7; second.levels[1] = {}; second.lists.push({ id: 'my1', name: '1급', text: '하늘' });
  const again = readStore(JSON.stringify(s));
  assert.deepStrictEqual(again.kids.map((k) => [k.name, k.stars, Object.keys(k.levels).length, k.lists.length]), [['첫째', 0, 0, 0], ['둘째', 7, 1, 1]]);
});
test('마지막에 고른 아이를 기억하고, 지우면 남은 아이로 바뀐다', () => {
  const s = readStore(null);
  const second = addKid(s, { name: '둘째', pic: '🦊' });
  s.now = second.id;
  assert.strictEqual(currentKid(readStore(JSON.stringify(s))).name, '둘째');
  removeKid(s, second);
  assert.deepStrictEqual([s.kids.length, currentKid(s).name], [1, '첫째']);
  removeKid(s, s.kids[0]); // 마지막 한 명은 지우지 않는다
  assert.strictEqual(s.kids.length, 1);
});
test('지운 뒤에 더한 아이가 다른 아이와 번호를 나눠 쓰지 않는다', () => {
  const s = readStore(null);
  const b = addKid(s, { name: '나', pic: '🦊' });
  addKid(s, { name: '다', pic: '🐻' });
  removeKid(s, b);
  addKid(s, { name: '라', pic: '🐯' });
  assert.strictEqual(new Set(s.kids.map((k) => k.id)).size, 3);
});
test('이름과 얼굴은 아직 안 쓴 것을 권한다', () => {
  const s = readStore(null);
  assert.strictEqual(nextName(s), '둘째');
  assert.notStrictEqual(nextFace(s), s.kids[0].pic);
});
test('홈 화면 안내를 닫은 것을 기억한다', () => {
  assert.strictEqual(readStore(null).knowsInstall, false);
  assert.strictEqual(readStore('{"knowsInstall":true}').knowsInstall, true);
});
test('보스를 이긴 기록도 아이마다 남는다', () => {
  const s = readStore('{"stars":3}');
  assert.deepStrictEqual(currentKid(s).bosses, {});
  currentKid(s).bosses['ko-1'] = 2;
  assert.deepStrictEqual(addKid(s, { name: '둘째', pic: '🦊' }).bosses, {});
  assert.deepStrictEqual(readStore(JSON.stringify(s)).kids[0].bosses, { 'ko-1': 2 });
});
test('저장된 것이 망가져 있어도 열린다', () => {
  for (const bad of ['', '{', 'null', '[]', '{"kids":[]}', '{"kids":[null]}', '{"kids":"x"}', '{"kids":[{"id":1}],"now":9}']) {
    const k = currentKid(readStore(bad));
    assert.deepStrictEqual([typeof k.name, k.stars, typeof k.levels, k.lists.length], ['string', 0, 'object', 0], bad);
  }
});

// --- 헷갈리는 글씨 만들기 ---
const alike = (word) => misspell(word).close;
test('소리 나는 대로 잘못 쓴 글씨를 만든다', () => {
  const pairs = {
    맑은: '말근', 놀아요: '노라요', 있어: '이써', 꽃이: '꼬치', 같이: '가치', 굳이: '구지', 좋아: '조아', 많아: '마나', 없어: '업써', 앉아: '안자',
    붑니다: '붐니다', 국물: '궁물', 앞문: '암문', 있는: '인는', 읽는: '잉는', 학교: '학꾜', 숙제: '숙쩨', 넓다: '넓따',
    좋다: '조타', 많다: '만타', 싫다: '실타', 어떻게: '어떠케', 축하: '추카', 입학: '이팍', 못해: '모태', 닫혀: '다쳐',
    설날: '설랄', 신라: '실라', 음료수: '음뇨수', 독립: '동닙', 꽃: '꼿', 부엌: '부억', 무릎: '무릅', 여덟: '여덜', 닭: '닥',
    베개: '배개', 시계: '시게', 희망: '히망', 의사: '으사', 가져: '가저', 돼지: '되지',
  };
  for (const [right, wrong] of Object.entries(pairs)) assert.ok(alike(right).includes(wrong), `${right} → ${alike(right)}`);
});
test('ㅇ 받침은 뒤로 넘기지 않는다', () => assert.deepStrictEqual(alike('강아지'), []));
test('소리가 같은 글씨가 없으면 비슷한 첫소리로 바꾼다', () => {
  assert.deepStrictEqual(misspell('바다').close, []);
  for (const w of ['빠다', '파다']) assert.ok(misspell('바다').near.includes(w), w);
});
test('받아쓰기에 없어도 진짜 있는 낱말은 틀린 글씨로 내지 않는다', () => {
  for (const [right, real] of [['낮', '낫'], ['빛', '빗'], ['잎', '입'], ['네가', '내가'], ['밖', '박']]) {
    const { close, near } = misspell(right);
    assert.ok(![...close, ...near].includes(real), `${right} ${real}`);
  }
});
test('잘 안 쓰는 글자는 내지 않는다. 글꼴에 없으면 모양이 달라 답이 드러난다', () => {
  for (const [word, odd] of [['꽃잎', '칲'], ['볶음밥', '폮'], ['괜찮아요', '쾐']]) {
    const { close, near } = misspell(word), all = [...close, ...near];
    assert.ok(all.length && !all.some((w) => w.includes(odd)), String(all));
  }
});
test('나쁜 말이 되는 글씨는 만들지 않는다', () => {
  for (const w of ['이십', '육십', '십구']) {
    const { close, near } = misspell(w);
    assert.ok(![...close, ...near].some((x) => x.includes('씹')), w);
  }
});
test('영어는 이웃한 글자가 바뀐 철자를 만들고 첫 글자는 그대로 둔다', () => {
  const { near } = misspell('apple', 'en');
  assert.ok(near.includes('appel') && near.includes('aplpe'), String(near));
  assert.ok(near.every((w) => w[0] === 'a'));
});
test('모든 단계의 낱말에서 바른 글씨나 겹친 글씨가 섞이지 않는다', () => {
  for (const { items, lang } of LEVELS) for (const { word } of items) {
    const { close, near } = misspell(word, lang), all = [...close, ...near];
    assert.ok(!all.includes(word), word);
    assert.strictEqual(new Set(all).size, all.length, word);
  }
});

// --- 받아쓰기 보스 ---
const school = (text, id = 'my1') => ({ id, name: '1급', text });
const week = school('맑은 하늘\n바람이 붑니다.\n친구와 함께 놀아요.\n학교\n숙제를 했어요.\n나무\n꽃이 피었습니다.\n안녕하세요?\n넓은 바다\n강아지');
const many = (list, check, marks = {}) => { for (let i = 0; i < 80; i++) check(myBossPlan(list, marks, seeded(i + 1))); };
test('받아쓰기 보스도 여덟 문제이고, 마지막은 듣고 쓰기다', () => {
  many(week, ({ steps, power }) => {
    assert.strictEqual(steps.length, 8);
    assert.strictEqual(steps[7].kind, 'write');
    assert.strictEqual(new Set(steps.map((s) => s.item.id)).size, 8);
    assert.strictEqual(power, steps.reduce((sum, s) => sum + s.hit, 0));
    assert.ok(new Set(steps.map((s) => s.kind)).size >= 3, steps.map((s) => s.kind).join());
  });
});
test('받아쓰기 보스는 듣고 쓰기를 두 번 넘게 낸다', () => {
  many(week, ({ steps }) => {
    const writes = steps.filter((s) => s.kind === 'write').length;
    assert.ok(writes >= 2 && writes <= 4, String(writes));
  });
});
test('받아쓰기 보스는 낱말에 맞는 문제만 낸다', () => {
  many(week, ({ steps }) => steps.forEach(({ kind, item, level }) => {
    assert.ok(level.items.some((i) => i.id === item.id));
    if (kind === 'choose') {
      assert.ok(item.wrong.length >= 1 && item.wrong.length <= 2 && !item.wrong.includes(item.word), item.word);
      if (item.sentence) assert.strictEqual(item.sentence.split(item.word).length, 2, '빈칸은 한 군데다');
    }
    if (kind === 'build') assert.ok(item.parts.length === 1 && item.parts[0].length > 1, item.word);
    if (kind === 'order') assert.ok(item.word.split(' ').length > 2, item.word);
    assert.ok(['choose', 'build', 'order', 'hear', 'write'].includes(kind), kind);
  }));
});
test('같은 말이 두 번 든 문장은 빈칸이 헷갈리지 않는 자리에 난다', () => {
  many(school('학교 학교 앞 꽃이'), ({ steps }) => steps.filter((s) => s.kind === 'choose').forEach(({ item }) => assert.notStrictEqual(item.word, '학교')));
});
test('낱말이 적어도 보스를 만날 수 있고, 같은 낱말은 다른 문제로 나온다', () => {
  for (const [text, least] of [['물', 1], ['학교', 2], ['학교\n숙제', 4], ['apple', 2], ['ㄱ', 1], ['가 나 다 라 마 바 사 아 자 차 카 타', 1]]) {
    many(school(text), ({ steps }) => {
      assert.ok(steps.length >= least && steps.length <= 8, `${text} ${steps.length}`);
      assert.strictEqual(steps[steps.length - 1].kind, 'write');
      const seen = steps.map((s) => s.item.id + s.kind);
      assert.strictEqual(new Set(seen).size, seen.length, seen.join());
    });
  }
});
test('긴 문장은 보스 앞에서 통째로 쓰게 하지 않는다', () => {
  const long = '우리 가족은 주말에 바다로 놀러 갔습니다.';
  many(school(`${long}\n학교\n숙제\n꽃이 피었습니다.`), ({ steps }) => steps.filter((s) => s.kind === 'write').forEach((s) => assert.notStrictEqual(s.item.word, long)));
});
test('연습이나 시험에서 어려워한 낱말은 받아쓰기 보스에 꼭 나온다', () => {
  const marks = { 'my1-exam': { 강아지: { at: 1, hard: true }, 학교: { at: 1, hard: false } }, 'my1-practice': { 나무: { at: 1, hard: true } } };
  many(week, ({ steps }) => ['강아지', '나무'].forEach((w) => assert.ok(steps.some((s) => s.item.id === w), w)), marks);
});
test('받아쓰기마다 다른 보스가 나온다', () => {
  const lists = FOES.map((_, i) => ({ id: `my${i}` }));
  for (const list of lists) list.foe = pickFoe(lists, {}).id;
  assert.strictEqual(new Set(lists.map((l) => l.foe)).size, FOES.length);
  assert.ok(FOES.includes(pickFoe(lists, {})), '다 쓰면 처음부터 다시 나온다');
});
test('아직 친구가 아닌 보스부터 나온다', () => {
  assert.strictEqual(pickFoe([], { [FOES[0].id]: 1 }), FOES[1]);
});
test('보스 번호와 그림은 다른 보스나 스티커와 겹치지 않는다', () => {
  const everyone = [...BOSSES, ...FOES];
  assert.strictEqual(new Set(everyone.map((b) => b.id)).size, everyone.length);
  assert.strictEqual(new Set([...everyone.map((b) => b.pic), ...ALL_STICKERS]).size, everyone.length + ALL_STICKERS.length);
  assert.ok(FOES.every((b) => BOARDS[b.board] && b.hello && b.bye && b.name));
});
test('낱말을 모두 바꾸면 새 받아쓰기로 보고, 조금 고치면 그대로 둔다', () => {
  assert.strictEqual(allNew('하늘\n바다', '하늘\n바다\n산'), false);
  assert.strictEqual(allNew('하늘\n바다', '1. 학교\n2. 숙제'), true);
});
test('들은 말 고르기도 한 번에 맞히면 별을 더 준다', () => assert.deepStrictEqual([starsFor('hear'), starsFor('hear', { missed: true })], [2, 1]));

// --- 더 세진 보스 ---
const strong = (stage, check) => BOSSES.forEach((boss) => {
  const levels = ladder(boss.lang).filter((l) => l.group === boss.group);
  for (let i = 0; i < 40; i++) check(bossPlan(levels, {}, stage, seeded(i + 1)), boss);
});
test('화난 보스는 그림으로 답을 알려 주는 문제를 내지 않고, 듣고 쓰기를 더 낸다', () => {
  strong(1, ({ steps, power }, boss) => {
    const kinds = steps.map((s) => s.kind);
    assert.strictEqual(steps.length, 8);
    assert.ok(!kinds.includes('find') && !kinds.includes('name') && !kinds.includes('trace'), kinds.join());
    assert.ok(kinds.filter((k) => k === 'write').length >= 2 && new Set(kinds).size >= 3, boss.id + kinds.join());
    assert.strictEqual(power, steps.reduce((sum, s) => sum + s.hit, 0));
  });
});
test('무적의 보스는 열 문제이고 절반이 듣고 쓰기다', () => {
  strong(2, ({ steps }) => {
    assert.strictEqual(steps.length, 10);
    assert.strictEqual(steps.filter((s) => s.kind === 'write').length, 5);
    assert.strictEqual(steps[9].kind, 'write');
    assert.strictEqual(new Set(steps.map((s) => s.item.id)).size, 10);
  });
});
test('더 세진 보스의 고르기에는 바른 글씨가 하나만 있다', () => {
  for (const stage of [1, 2]) strong(stage, ({ steps }) => steps.filter((s) => s.kind === 'choose').forEach(({ item }) => {
    assert.ok(item.wrong.length && !item.wrong.includes(item.word), item.word);
  }));
});
test('왕관은 세 개까지이고, 전에 이긴 보스는 하나를 가지고 시작한다', () => {
  const kid = currentKid(readStore('{"kids":[{"id":1,"bosses":{"ko-1":4}}]}'));
  assert.deepStrictEqual(kid.crowns, {});
  assert.deepStrictEqual([crownsOf(kid, 'ko-1'), crownsOf(kid, 'ko-2')], [1, 0]);
  kid.crowns['ko-1'] = 3;
  assert.strictEqual(crownsOf(kid, 'ko-1'), 3);
});
test('세질수록 이름이 달라진다', () => {
  assert.strictEqual(new Set([0, 1, 2].map((s) => stageName(BOSSES[0], s))).size, 3);
  assert.strictEqual(stageName(BOSSES[0], 0), BOSSES[0].name);
});
test('아직 배우지 않은 낱말을 알려 준다', () => {
  const [a, b] = ladder('en')[0].items, level = ladder('en')[0];
  const steps = [{ level, item: a }, { level, item: b }];
  assert.deepStrictEqual(unseen(steps, { [level.id]: { [a.id]: { at: 1 } } }), [b]);
  assert.strictEqual(unseen(steps, {}).length, 2);
});

// --- 줄 잇기와 점 잇기 ---
const plain = (lang) => ladder(lang).flatMap((l) => l.items).filter((i) => !i.sentence);
test('줄 잇기는 이을 짝이 하나뿐이다', () => {
  for (const [lang, kind] of [['ko', 'word'], ['ko', 'half'], ['en', 'word'], ['en', 'ko']]) for (let i = 0; i < 40; i++) {
    const pairs = linePairs(shuffle(plain(lang), seeded(i + 1)), kind, 10);
    assert.strictEqual(pairs.length, 10, lang + kind);
    for (const side of ['left', 'right']) {
      const seen = pairs.map((p) => (p[side].pic ?? '') + (p[side].text ?? ''));
      assert.strictEqual(new Set(seen).size, 10, seen.join());
    }
  }
});
test('반쪽을 이으면 낱말이 된다', () => {
  for (const { item, left, right } of linePairs(plain('ko'), 'half', 30)) {
    assert.strictEqual(left.text + right.text, item.word);
    assert.ok(left.text && right.text);
  }
});
test('영어는 우리말 뜻과 잇는다', () => {
  for (const { item, left, right } of linePairs(plain('en'), 'ko', 30)) assert.deepStrictEqual([left.text, right.text], [item.word, item.ko]);
});
test('점 잇기 그림은 손가락으로 누를 만큼 점이 떨어져 있다', () => {
  assert.ok(DOTS.length >= 8);
  for (const { pic, points } of DOTS) {
    assert.ok(points.length >= 8 && points.length <= 14, pic + points.length);
    points.forEach(([x, y], i) => {
      assert.ok(x >= 5 && x <= 95 && y >= 5 && y <= 95, pic + i);
      points.slice(i + 1).forEach(([a, b], k) => assert.ok(Math.hypot(a - x, b - y) >= 13.5, `${pic} ${i}-${i + 1 + k}`));
    });
  }
});
test('점에는 가나다나 ABC가 차례대로 붙는다', () => {
  assert.strictEqual(dotLabels(4, 'ko', false).join(''), '가나다라');
  assert.strictEqual(dotLabels(4, 'en', false).join(''), 'ABCD');
  for (let i = 0; i < 40; i++) for (const [lang, all] of [['ko', '가나다라마바사아자차카타파하'], ['en', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ']]) {
    const got = dotLabels(12, lang, true, seeded(i + 1)).join('');
    assert.ok(got.length === 12 && all.includes(got), got);
  }
});

// --- 인터넷 없이 열기 ---
test('담아 둘 파일에 화면을 여는 데 필요한 파일이 다 있다', () => {
  const files = appFiles();
  for (const f of ['./', 'style.css', 'icon.svg', 'manifest.webmanifest']) assert.ok(files.includes(f), f);
  for (const f of fs.readdirSync('src')) assert.ok(files.includes(`src/${f}`), f);
  assert.deepStrictEqual(readStamp().files, files, '"npm run stamp" 을 실행하세요');
});
test('파일을 고치면 도장도 새로 찍었다', () => {
  assert.strictEqual(readStamp().version, stampOf(), '"npm run stamp" 을 실행하세요');
});
test('쓰는 글자가 든 글꼴 조각만 고른다', () => {
  const face = (url, range) => `@font-face { font-family: 'A'; src: url(${url}) format('woff2'); unicode-range: ${range}; }`;
  const css = [face('https://f/a.woff2', 'U+0-7F'), face('https://f/b.woff2', 'U+ac00, U+ac04-ac07'), face('https://f/c.woff2', 'U+d55c')].join('\n');
  assert.deepStrictEqual(fontFiles(css, 'x가'), ['https://f/a.woff2', 'https://f/b.woff2']);
  assert.deepStrictEqual(fontFiles(css, '각'), []);
  assert.deepStrictEqual(fontFiles(css, '갅'), ['https://f/b.woff2']);
});

console.log(failed ? `\n${failed}개 실패` : '\n모두 통과');
process.exit(failed ? 1 : 0);
