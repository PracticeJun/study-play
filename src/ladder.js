// 단계를 사다리처럼 잇고, 묶음(쉬움·보통·어려움) 끝마다 보스를 세운다
import { shuffle } from './logic.js';
import { listLevel } from './lists.js';
import { misspell } from './spell.js';

/** hello 는 만났을 때, bye 는 이겼을 때 하는 말. board 는 친구가 된 뒤에 붙는 스티커판 번호 */
export const BOSSES = [
  { id: 'ko-1', lang: 'ko', group: '쉬움', pic: '🐙', name: '먹보 문어', board: 1, hello: '냠냠! 글자를 내가 다 먹어 버렸지!', bye: '배가 아파. 글자를 돌려줄게!' },
  { id: 'ko-2', lang: 'ko', group: '보통', pic: '🦕', name: '쿵쿵 공룡', board: 0, hello: '쿵쿵! 낱말을 내가 다 밟아 버렸지!', bye: '너 정말 똑똑하구나. 낱말을 돌려줄게!' },
  { id: 'ko-3', lang: 'ko', group: '어려움', pic: '🐲', name: '받침 먹는 용', board: 0, final: true, hello: '크르릉! 어려운 받침은 모두 내 거다!', bye: '내가 졌다. 네가 한글 왕이다!' },
  { id: 'en-1', lang: 'en', group: '쉬움', pic: '👻', name: '장난 유령', board: 2, hello: '히히! 알파벳을 내가 다 숨겼지!', bye: '들켰다! 알파벳을 돌려줄게!' },
  { id: 'en-2', lang: 'en', group: '보통', pic: '🎃', name: '호박 대장', board: 0, hello: '우하하! 철자를 뒤죽박죽 섞었지!', bye: '다 맞혔잖아! 철자를 돌려줄게!' },
  { id: 'en-3', lang: 'en', group: '어려움', pic: '🧙', name: '영어 마법사', board: 2, final: true, hello: '수리수리! 영어 문장에 마법을 걸었다!', bye: '마법이 풀렸다. 네가 영어 왕이다!' },
];
export const bossOf = (lang, group) => BOSSES.find((b) => b.lang === lang && b.group === group);

/** 이긴 보스는 두 번 더 세져서 돌아온다. 왕관은 센 정도마다 하나씩, 세 개까지 */
export const MOST_CROWNS = 3;
export const crownsOf = (kid, id) => kid.crowns[id] ?? (kid.bosses[id] ? 1 : 0);
export const stageName = (boss, stage) => ['', '화난 ', '무적의 '][stage] + boss.name;
export const stageHello = (boss, stage) => [boss.hello, '이번에는 안 봐준다! 더 세져서 돌아왔다!', '크하하! 이게 내 마지막 힘이다!'][stage];

/** 직접 넣은 받아쓰기의 보스. 받아쓰기마다 다른 보스가 나온다. */
export const FOES = [
  { id: 'my-1', lang: 'ko', pic: '🦝', name: '글자 도둑 너구리', board: 0, hello: '히히! 받아쓰기 글자를 내가 바꿔 놨지!', bye: '들켰네! 글자를 돌려줄게!' },
  { id: 'my-2', lang: 'ko', pic: '⛄', name: '꽁꽁 눈사람', board: 0, hello: '꽁꽁! 받아쓰기를 내가 얼려 버렸지!', bye: '마음이 녹았어. 낱말을 돌려줄게!' },
  { id: 'my-3', lang: 'ko', pic: '🐺', name: '배고픈 늑대', board: 0, hello: '아우! 받침을 내가 꿀꺽 삼켰지!', bye: '배가 불러. 받침을 돌려줄게!' },
  { id: 'my-4', lang: 'ko', pic: '🐍', name: '칭칭 바다뱀', board: 1, hello: '스르륵! 문장을 내가 칭칭 감았지!', bye: '어지러워. 문장을 풀어 줄게!' },
  { id: 'my-5', lang: 'ko', pic: '👹', name: '뚝딱 도깨비', board: 1, hello: '뚝딱! 글자야, 뒤죽박죽이 되어라!', bye: '뚝딱! 글자야, 제자리로 돌아가라!' },
  { id: 'my-6', lang: 'ko', pic: '🌚', name: '심술 달님', board: 2, hello: '흥! 받아쓰기를 캄캄하게 가려 버렸지!', bye: '환해졌다! 이제 너랑 놀래!' },
];
/** 다른 받아쓰기에 나오지 않은 보스, 아직 친구가 아닌 보스부터 고른다 */
export function pickFoe(lists, wins) {
  const used = (foe) => lists.filter((l) => l.foe === foe.id).length;
  const rank = (foe) => used(foe) * 1000 + (wins[foe.id] ?? 0);
  return FOES.reduce((a, b) => (rank(b) < rank(a) ? b : a));
}

/** 이 단계에서 해 본 낱말 수 */
export const learned = (level, progress = {}) => level.items.filter((i) => progress[i.id]).length;

/** 단계나 보스 다음에 갈 곳. 같은 말(한글, 영어) 안에서만 올라간다. */
export function nextStop(all, from) {
  const levels = all.filter((l) => l.lang === from.lang);
  const isBoss = BOSSES.includes(from);
  const at = isBoss ? levels.map((l) => l.group).lastIndexOf(from.group) : levels.indexOf(from);
  const next = levels[at + 1] ?? null;
  return !isBoss && next?.group !== from.group ? bossOf(from.lang, from.group) : next;
}

const QUESTIONS = 8;
export const WRITING = ['trace', 'write'];

function kindsFor({ level, item }, tough) {
  const letters = [...item.word].length > 1 && 'build', order = item.sentence?.split(' ').length > 2 && 'order';
  if (tough) return (item.sentence ? [item.wrong ? 'choose' : 'fill', order] : [item.wrong && 'choose', letters]).filter(Boolean);
  if (!item.sentence) return ['find', 'name', item.wrong && 'choose', letters].filter(Boolean);
  return [item.wrong ? 'choose' : 'fill', order, level.steps.includes('write') && 'write'].filter(Boolean);
}
/** 낱말에 틀린 보기가 없으면 헷갈리는 글씨를 만들어 붙인다 */
const withWrong = (item, random) => (item.wrong || item.sentence ? item : chooseFrom({ ...item, parts: [item.word] }, random) ?? item);

/** 배운 낱말로 문제 여덟 개를 낸다. 맞히면 1, 글씨를 쓰면 2씩 보스의 힘이 준다. stage 가 1, 2 면 더 세진 보스다. */
export function bossPlan(levels, saved, stage = 0, random = Math.random) {
  const all = shuffle(levels.flatMap((level) => level.items.map((item) => ({ level, item }))), random);
  const rank = ({ level, item }) => { const p = saved[level.id]?.[item.id]; return p ? (p.hard ? 0 : 1) : 2; };
  const pick = (many) => shuffle([0, 1, 2].flatMap((r) => all.filter((q) => rank(q) === r)).slice(0, many), random);
  if (stage) return toughPlan(pick(stage > 1 ? 10 : QUESTIONS).map((q) => ({ ...q, item: withWrong(q.item, random) })), stage, random);
  const chosen = pick(QUESTIONS), count = {};
  const steps = chosen.map((q, i) => {
    const kind = i === QUESTIONS - 1
      ? WRITING.find((k) => q.level.steps.includes(k))
      : rarest(kindsFor(q), count);
    count[kind] = (count[kind] ?? 0) + 1;
    return { ...q, kind };
  });
  return withPower(steps);
}
/** 더 세진 보스. 그림이 답을 알려 주는 문제는 빼고, 듣고 쓰기를 늘린다. 무적의 보스는 한 문제 걸러 쓴다. */
function toughPlan(chosen, stage, random) {
  const count = {};
  const other = (q, kinds) => { const kind = rarest(kinds, count); count[kind] = (count[kind] ?? 0) + 1; return { ...q, kind }; };
  if (stage === 1) return withPower(chosen.map((q, i) => other(q, i === chosen.length - 1 ? ['write'] : [...kindsFor(q, true), 'write'])));
  const only = chosen.filter((q) => !kindsFor(q, true).length); // 쓰기밖에 낼 것이 없는 낱말
  const order = [...only, ...chosen.filter((q) => !only.includes(q))], half = order.length / 2;
  const writes = shuffle(order.slice(0, half), random), rest = order.slice(half);
  return withPower(rest.flatMap((q, i) => [other(q, kindsFor(q, true).length ? kindsFor(q, true) : ['name']), { ...writes[i], kind: 'write' }]));
}
/** 문제에 나올 낱말 가운데 아직 배우지 않은 것 */
export const unseen = (steps, saved) => steps.filter(({ level, item }) => !saved[level.id]?.[item.id]).map((s) => s.item);

/** 덜 나온 종류부터 골라서 골고루 섞는다 */
const rarest = (kinds, count) => kinds.reduce((a, b) => ((count[b] ?? 0) < (count[a] ?? 0) ? b : a));
function withPower(list) {
  const steps = list.map((s) => ({ ...s, hit: WRITING.includes(s.kind) ? 2 : 1 }));
  return { steps, power: steps.reduce((sum, s) => sum + s.hit, 0) };
}

export const LONGEST_HEARD = 12; // 보기로 놓을 수 있는 글자 수
const MOST_TILES = 8;
const MOST_WRITTEN = 3;   // 보스 앞에서 한 번에 쓰는 낱말 수

/** 받아쓰기 낱말에서 헷갈리는 글씨 고르기를 만든다. 문장이면 한 낱말만 빈칸으로 둔다. */
function chooseFrom(item, random) {
  const spots = shuffle(item.parts, random)
    .filter((part) => item.word.split(part).length === 2)
    .map((part) => ({ part, ...misspell(part, item.lang) }));
  const spot = spots.find((s) => s.close.length) ?? spots.find((s) => s.near.length);
  if (!spot) return null;
  const wrong = [...shuffle(spot.close, random), ...shuffle(spot.near, random)].slice(0, 2);
  return { ...item, word: spot.part, sentence: spot.part === item.word ? undefined : item.word, wrong };
}

/** 받아쓰기 보스. 그림이 없는 낱말이라 고르기, 맞추기, 듣고 쓰기로 낸다. */
export function myBossPlan(list, saved, random = Math.random) {
  const level = listLevel(list, 'exam'), { items } = level;
  const isHard = (i) => ['exam', 'practice'].some((mode) => saved[listLevel(list, mode).id]?.[i.id]?.hard);
  const mixed = shuffle(items, random);
  const chosen = shuffle([...mixed.filter(isHard), ...mixed.filter((i) => !isHard(i))].slice(0, QUESTIONS), random);
  const heard = items.filter((i) => i.word.length <= LONGEST_HEARD);
  const kindsOf = (item) => [
    chooseFrom(item, random) && 'choose',
    item.parts.length === 1 && item.parts[0].length > 1 && item.parts[0].length <= MOST_TILES && 'build',
    item.word.split(' ').length > 2 && item.word.split(' ').length < MOST_TILES && 'order',
    heard.includes(item) && heard.filter((i) => i.lang === item.lang).length > 2 && 'hear',
    item.parts.length <= MOST_WRITTEN && 'write',
  ].filter(Boolean);

  // 마지막은 가장 짧은 것을 쓴다. 낱말이 적으면 한 번 더 돌면서 다른 문제로 낸다.
  const last = chosen.reduce((a, b) => (b.parts.length < a.parts.length ? b : a));
  const order = [...chosen.filter((i) => i !== last), last];
  const turns = [...(order.length < QUESTIONS ? order : []), ...order].slice(-QUESTIONS);
  const count = {}, used = new Set([`${last.id} write`]), steps = [];
  for (const item of turns.slice(0, -1)) {
    const kinds = kindsOf(item).filter((kind) => !used.has(`${item.id} ${kind}`));
    if (!kinds.length) continue;
    const kind = rarest(kinds, count);
    count[kind] = (count[kind] ?? 0) + 1;
    used.add(`${item.id} ${kind}`);
    steps.push({ level, kind, item: kind === 'choose' ? chooseFrom(item, random) : item });
  }
  return withPower([...steps, { level, kind: 'write', item: last }]);
}
