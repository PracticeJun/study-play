// 단계를 사다리처럼 잇고, 묶음(쉬움·보통·어려움) 끝마다 보스를 세운다
import { shuffle } from './logic.js';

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
const WRITING = ['trace', 'write'];

function kindsFor({ level, item }) {
  if (!item.sentence) return ['find', 'name', item.wrong && 'choose', [...item.word].length > 1 && 'build'].filter(Boolean);
  return [item.wrong ? 'choose' : 'fill', item.sentence.split(' ').length > 2 && 'order', level.steps.includes('write') && 'write'].filter(Boolean);
}

/** 배운 낱말로 문제 여덟 개를 낸다. 맞히면 1, 글씨를 쓰면 2씩 보스의 힘이 준다. */
export function bossPlan(levels, saved, random = Math.random) {
  const all = shuffle(levels.flatMap((level) => level.items.map((item) => ({ level, item }))), random);
  const rank = ({ level, item }) => { const p = saved[level.id]?.[item.id]; return p ? (p.hard ? 0 : 1) : 2; };
  const chosen = shuffle([0, 1, 2].flatMap((r) => all.filter((q) => rank(q) === r)).slice(0, QUESTIONS), random);
  const count = {}; // 덜 나온 종류부터 골라서 골고루 섞는다
  const steps = chosen.map((q, i) => {
    const kind = i === QUESTIONS - 1
      ? WRITING.find((k) => q.level.steps.includes(k))
      : kindsFor(q).reduce((a, b) => ((count[b] ?? 0) < (count[a] ?? 0) ? b : a));
    count[kind] = (count[kind] ?? 0) + 1;
    return { ...q, kind, hit: WRITING.includes(kind) ? 2 : 1 };
  });
  return { steps, power: steps.reduce((sum, s) => sum + s.hit, 0) };
}
