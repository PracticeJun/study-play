// 부모가 직접 넣는 받아쓰기 낱말
import { LEVELS } from './levels.js';

const MOST = 30;          // 한 목록에 넣을 수 있는 줄 수
const LONGEST_LINE = 60;  // 한 줄의 글자 수
const LONGEST_WORD = 12;  // 한 번에 쓸 수 있는 글자 수
const LONGEST_NAME = 20;
const LONGEST_TEXT = 3000;

const NUMBERING = /^(?:\(\d{1,2}\)|\d{1,2}[.)](?!\d)|[①-⑳])\s*/;
const NOT_WRITTEN = /[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9'’-]/g;

const pictures = new Map(LEVELS.flatMap((l) => l.items).filter((i) => !i.sentence).map((i) => [i.word, i.pic]));

function splitLine(line) {
  const text = line.replace(/\s+/g, ' ').trim().replace(NUMBERING, '');
  const pieces = text.split(',').map((p) => p.trim()).filter(Boolean);
  // "사과, 버스, 기차"처럼 낱말만 늘어놓은 줄은 나누고, 쉼표가 든 문장은 그대로 둔다
  return pieces.length >= 3 && pieces.every((p) => !p.includes(' ')) ? pieces : [text];
}

/** 적은 글을 문제로 바꾼다. parts 는 한 번에 쓸 낱말들 */
export function parseList(text) {
  const items = [];
  const seen = new Set();
  let tooLong = 0;
  for (const word of text.split(/\r?\n/).flatMap(splitLine)) {
    const parts = word.split(' ').map((p) => p.replace(NOT_WRITTEN, '')).filter((p) => /[^'’-]/.test(p));
    if (!parts.length || seen.has(word)) continue;
    seen.add(word);
    if (word.length > LONGEST_LINE || parts.some((p) => p.length > LONGEST_WORD)) { tooLong++; continue; }
    const lang = /[a-zA-Z]/.test(word) && !/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(word) ? 'en' : 'ko';
    items.push({ id: word, word, parts, lang, pic: pictures.get(word) });
  }
  return { items: items.slice(0, MOST), tooLong, over: Math.max(0, items.length - MOST) };
}

const STEPS = { practice: ['meet', 'trace'], exam: ['write'] };
/** 목록을 단계처럼 바꾼다. 연습과 시험은 기록을 따로 둔다. */
export const listLevel = (list, mode) => ({
  id: `${list.id}-${mode}`, num: 'my', name: list.name, lang: 'ko', steps: STEPS[mode], items: parseList(list.text).items,
});

/** 고치면서 낱말을 모두 바꿨는지. 그러면 새 받아쓰기로 보고 보스도 새로 만난다. */
export function allNew(before, after) {
  const old = new Set(parseList(before).items.map((i) => i.id));
  return !parseList(after).items.some((i) => old.has(i.id));
}

/** 링크에 담을 글자로 바꾼다. 주소의 # 뒤에 붙여서 인터넷 서버로는 가지 않는다. */
export function packList({ name, text }) {
  const bytes = new TextEncoder().encode(JSON.stringify([name, text]));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function unpackList(code) {
  try {
    const raw = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    if (!Array.isArray(value) || value.length !== 2 || !value.every((v) => typeof v === 'string')) return null;
    const [name, text] = value;
    if (text.length > LONGEST_TEXT || !parseList(text).items.length) return null;
    return { name: cleanName(name), text };
  } catch { return null; }
}

export const cleanName = (name) => name.replace(/\s+/g, ' ').trim().slice(0, LONGEST_NAME);
