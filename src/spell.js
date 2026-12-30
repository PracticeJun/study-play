// 아이들이 헷갈려 하는 글씨를 만든다 (맑은 → 말근, 붑니다 → 붐니다)
const ONSET = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const VOWEL = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const CODA = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const open = (ch) => {
  const n = ch.charCodeAt(0) - 0xac00;
  return n >= 0 && n < 11172 ? [ONSET[Math.floor(n / 588)], VOWEL[Math.floor(n / 28) % 21], CODA[n % 28]] : null;
};
const close = ([o, v, c]) => String.fromCharCode(0xac00 + ONSET.indexOf(o) * 588 + VOWEL.indexOf(v) * 28 + CODA.indexOf(c));

// 받침이 뒤의 ㅇ 자리로 넘어가는 모양 [남는 받침, 넘어간 첫소리]. 없는 것은 통째로 넘어간다.
const MOVED = {
  ㄳ: ['ㄱ', 'ㅆ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['', 'ㄴ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'], ㄼ: ['ㄹ', 'ㅂ'], ㄽ: ['ㄹ', 'ㅆ'],
  ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['', 'ㄹ'], ㅄ: ['ㅂ', 'ㅆ'], ㅎ: ['', 'ㅇ'],
};
const BEFORE_I = { ㄷ: 'ㅈ', ㅌ: 'ㅊ' }; // 굳이 → 구지, 같이 → 가치
// 소리가 같거나 비슷한 받침
const PLAIN = {
  ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄳ: 'ㄱ', ㄺ: 'ㄱ', ㅍ: 'ㅂ', ㅄ: 'ㅂ', ㄿ: 'ㅂ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㅀ: 'ㄹ', ㄻ: 'ㅁ', ㄵ: 'ㄴ', ㄶ: 'ㄴ',
  ㅌ: 'ㅅ', ㅊ: 'ㅅ', ㅈ: 'ㅅ', ㅆ: 'ㅅ', ㄷ: 'ㅅ', ㅅ: 'ㄷ',
};
const K = 'ㄱㄲㅋㄳㄺ', T = 'ㄷㅅㅆㅈㅊㅌ', P = 'ㅂㅍㅄㄿ';
const BREATHY = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅈ: 'ㅊ', ㅅ: 'ㅆ' };              // 좋다 → 조타
const MEETS_H = { ㄱ: ['', 'ㅋ'], ㄷ: ['', 'ㅌ'], ㅅ: ['', 'ㅌ'], ㅈ: ['', 'ㅊ'], ㅂ: ['', 'ㅍ'], ㄵ: ['ㄴ', 'ㅊ'], ㄺ: ['ㄹ', 'ㅋ'] }; // 축하 → 추카
const TENSE = { ㄱ: 'ㄲ', ㄷ: 'ㄸ', ㅂ: 'ㅃ', ㅅ: 'ㅆ', ㅈ: 'ㅉ' };    // 학교 → 학꾜
const NEAR_ONSET = {
  ㄱ: 'ㄲㅋ', ㄷ: 'ㄸㅌ', ㅂ: 'ㅃㅍ', ㅈ: 'ㅉㅊ', ㅅ: 'ㅆ', ㄲ: 'ㄱ', ㄸ: 'ㄷ', ㅃ: 'ㅂ', ㅉ: 'ㅈ', ㅆ: 'ㅅ', ㅋ: 'ㄱ', ㅌ: 'ㄷ', ㅍ: 'ㅂ', ㅊ: 'ㅈ',
};

function vowels([o, v]) {
  if (v === 'ㅐ') return ['ㅔ'];
  if (v === 'ㅔ') return ['ㅐ'];
  if (v === 'ㅒ') return ['ㅖ'];
  if (v === 'ㅖ') return [o === 'ㅇ' ? 'ㅒ' : 'ㅔ'];
  if (v === 'ㅚ' || v === 'ㅞ') return ['ㅙ'];
  if (v === 'ㅙ') return ['ㅚ'];
  if (v === 'ㅢ') return o === 'ㅇ' ? ['ㅡ', 'ㅣ'] : ['ㅣ'];
  if (v === 'ㅕ' && 'ㅈㅉㅊ'.includes(o)) return ['ㅓ']; // 가져 → 가저
  return [];
}

/** 받침과 다음 첫소리가 만나서 소리 나는 모양들. [받침, 다음 첫소리] */
function meetings(c, o, v) {
  const i = v === 'ㅣ' || v === 'ㅕ';
  if (o === 'ㅇ') {
    if (c === 'ㅇ') return [];
    const [stay, go] = MOVED[c] ?? ['', c];
    return [[stay, (i && BEFORE_I[go]) || go]];
  }
  const out = [];
  if (o === 'ㅎ' && MEETS_H[c]) out.push(c === 'ㄷ' && i ? ['', 'ㅊ'] : MEETS_H[c]);
  if ('ㅎㄶㅀ'.includes(c) && BREATHY[o]) return [[{ ㅎ: '', ㄶ: 'ㄴ', ㅀ: 'ㄹ' }[c], BREATHY[o]]];
  if (o === 'ㄴ' || o === 'ㅁ') {
    if (K.includes(c)) out.push(['ㅇ', o]);
    if (T.includes(c) || c === 'ㅎ') out.push(['ㄴ', o]);
    if (P.includes(c)) out.push(['ㅁ', o]);
  }
  if ((c === 'ㄴ' && o === 'ㄹ') || ('ㄹㅀ'.includes(c) && o === 'ㄴ')) out.push(['ㄹ', 'ㄹ']);
  if (o === 'ㄹ') {
    if (c === 'ㅁ' || c === 'ㅇ') out.push([c, 'ㄴ']);
    if (K.includes(c)) out.push(['ㅇ', 'ㄴ']);
    if (P.includes(c)) out.push(['ㅁ', 'ㄴ']);
  }
  if (`${K}${T}${P}ㄵㄼㄾ`.includes(c) && TENSE[o]) out.push([c, TENSE[o]]);
  return out;
}

// 소리가 같으면서 진짜 있는 낱말. 들어서는 고를 수 없으니 내지 않는다.
const REAL = new Set(('내가 네가 내게 네게 내 네 개 게 새 세 배 베 때 떼 낫 빗 붓 못 벗 젓 짓 갓 곳 맛 입 집 업 덥 섭 박 목 낙 막 삭 삼 담 널 발 할'
  + ' 낮 낯 빚 빛 갖 같 있 잇').split(' '));
// 흔히 쓰는 한글 2350자. 옛 한글 부호표(KS X 1001)에 있는 글자들이다.
const COMMON = new Set(new TextDecoder('euc-kr').decode(Uint8Array.from({ length: 25 * 94 * 2 },
  (_, n) => (n % 2 ? 0xa1 + ((n - 1) / 2) % 94 : 0xb0 + Math.floor(n / 188)))));
const RUDE = /씹|[씨시]발|[좆좃]|보지|자지|존나|지랄|병신/;

function hangul(word) {
  const letters = [...word], parts = letters.map(open), alike = [], near = [];
  // 한 군데만 바꾼다. changes 는 { 글자 번호: [첫소리, 가운뎃소리, 받침] }
  const swap = (changes) => letters.map((ch, n) => (changes[n] ? close(changes[n]) : ch)).join('');
  parts.forEach((part, n) => {
    if (!part) return;
    const [o, v, c] = part, next = parts[n + 1];
    for (const other of vowels(part)) alike.push(swap({ [n]: [o, other, c] }));
    if (c && next) {
      for (const [stay, go] of meetings(c, next[0], next[1])) alike.push(swap({ [n]: [o, v, stay], [n + 1]: [go, next[1], next[2]] }));
    }
    // 뒤에 ㅇ 이 오면 받침 소리가 살아나니 비슷한 글씨로만 본다
    if (PLAIN[c]) (next?.[0] === 'ㅇ' ? near : alike).push(swap({ [n]: [o, v, PLAIN[c]] }));
    for (const other of NEAR_ONSET[o] ?? '') near.push(swap({ [n]: [other, v, c] }));
  });
  return { close: alike, near };
}

function english(word) {
  const near = [];
  for (let i = 1; i < word.length - 1; i++) {
    const [a, b] = [word[i], word[i + 1]];
    if (/[a-z]/.test(a) && /[a-z]/.test(b)) near.push(word.slice(0, i) + b + a + word.slice(i + 2));
  }
  return { close: [], near };
}

/** 한 낱말을 잘못 쓴 글씨들. close 는 소리가 거의 같은 것, near 는 비슷한 것 */
export function misspell(word, lang = 'ko') {
  const made = lang === 'en' ? english(word) : hangul(word);
  const seen = new Set([word]);
  const pick = (list) => list.filter((w) => {
    if (seen.has(w) || REAL.has(w) || [...w].some((ch) => open(ch) && !COMMON.has(ch)) || (RUDE.test(w) && !RUDE.test(word))) return false;
    seen.add(w);
    return true;
  });
  return { close: pick(made.close), near: pick(made.near) };
}
