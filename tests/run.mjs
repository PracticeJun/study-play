import assert from 'assert';
import { LEVELS } from '../src/levels.js';
import {
  shuffle, pickRound, buildSteps, makeTiles, isSolved, shuffledPieces, scoreTrace,
  starsFor, stickerCount, starsToNext, inAppBrowser, padLayout, scoreWord,
} from '../src/logic.js';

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
test('단계마다 문제가 10개이고 겹치지 않는다', () => {
  for (const l of LEVELS) {
    assert.strictEqual(l.items.length, 10, `${l.id}단계`);
    assert.strictEqual(new Set(ids(l.items)).size, 10, `${l.id}단계`);
  }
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

// --- 메신저 안에서 열었는지 ---
test('카카오톡과 다른 앱 안의 브라우저를 구분한다', () => {
  assert.strictEqual(inAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-S911N; wv) Chrome/130 Mobile Safari/537.36;KAKAOTALK 2510'), 'kakao');
  assert.strictEqual(inAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-S911N; wv) Chrome/130 Mobile Instagram 300'), 'other');
  assert.strictEqual(inAppBrowser('Mozilla/5.0 (Linux; Android 10; K) Chrome/130.0.0.0 Mobile Safari/537.36'), null);
  assert.strictEqual(inAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-S911N) SamsungBrowser/27.0 Chrome/125 Mobile Safari/537.36'), null);
});

console.log(failed ? `\n${failed}개 실패` : '\n모두 통과');
process.exit(failed ? 1 : 0);
