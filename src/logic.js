// 화면과 상관없는 규칙만 모은 파일 (tests/run.mjs 가 확인한다)
const ROUND = 5;
const HARD_FIRST = 2;

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const sameOrder = (a, b) => a.every((v, i) => v === b[i]);

/** 원래 순서와 다르게 섞는다. 모두 같은 값이면 섞을 수 없으니 그대로 둔다. */
function shuffleApart(list, random) {
  if (new Set(list).size < 2) return [...list];
  let out;
  do { out = shuffle(list, random); } while (sameOrder(out, list));
  return out;
}

/** 어려워한 것 두 개까지, 안 해본 것, 오래전에 한 것 순서로 한 판을 고른다. */
export function pickRound(items, progress) {
  const hard = items.filter((i) => progress[i.id]?.hard).slice(0, HARD_FIRST);
  const fresh = items.filter((i) => !progress[i.id]);
  const old = items
    .filter((i) => progress[i.id] && !hard.includes(i))
    .sort((a, b) => progress[a.id].at - progress[b.id].at);
  return [...hard, ...fresh, ...old].slice(0, ROUND);
}

export function buildSteps(level, items) {
  const steps = [];
  for (const item of items) {
    for (const kind of level.steps) steps.push({ kind, item });
    if (level.puzzle?.every) steps.push({ kind: 'puzzle', item });
  }
  if (level.puzzle && !level.puzzle.every) steps.push({ kind: 'puzzle', item: items[items.length - 1] });
  return steps;
}

export const makeTiles = (answer, extra, random = Math.random) => shuffleApart([...answer, ...extra], random);

export const isSolved = (order) => order.every((piece, place) => piece === place);

export const shuffledPieces = (count, random = Math.random) =>
  shuffleApart(Array.from({ length: count }, (_, i) => i), random);

/**
 * 따라쓰기 판정. 값은 모두 같은 크기의 0/1 배열이다.
 * guide 글씨, near 글씨 둘레까지, ink 쓴 선, wide 넓게 본 쓴 선
 */
export const ENOUGH = 0.88;
export function scoreTrace({ guide, near, ink, wide }) {
  let guideAll = 0, guideHit = 0, inkAll = 0, inkOut = 0;
  for (let i = 0; i < guide.length; i++) {
    if (guide[i]) { guideAll++; if (wide[i]) guideHit++; }
    if (ink[i]) { inkAll++; if (!near[i]) inkOut++; }
  }
  const covered = guideAll ? guideHit / guideAll : 0;
  const outside = inkAll ? inkOut / inkAll : 0;
  const strayed = outside > 0.4;
  return { covered, outside, strayed, ok: covered >= ENOUGH && !strayed };
}

// 별은 늘어나기만 한다. 틀려도 끝까지 하면 받고, 스스로 다시 쓰면 더 받는다.
const TRY_KINDS = ['trace', 'build', 'order', 'choose', 'find', 'name', 'fill', 'hear'];
export function starsFor(kind, { missed = false, retried = false } = {}) {
  if (TRY_KINDS.includes(kind)) return missed ? 1 : 2;
  if (kind === 'write') return retried ? 2 : 1;
  return 1;
}

const STICKER_EVERY = 15;
export const stickerCount = (stars, max) => Math.min(Math.floor(stars / STICKER_EVERY), max);
export const starsToNext = (stars, max) =>
  (stickerCount(stars, max) >= max ? 0 : STICKER_EVERY - (stars % STICKER_EVERY));

/** 메신저 앱 안의 브라우저는 소리가 안 나올 수 있어서 따로 안내한다. */
export function inAppBrowser(userAgent) {
  if (/KAKAOTALK/i.test(userAgent)) return 'kakao';
  if (/Instagram|FBAN|FBAV|NAVER\(|Line\/|; wv\)/i.test(userAgent)) return 'other';
  return null;
}

const ROOMY = 100; // 손가락으로 쓰기 편한 가장 작은 칸(px)
const BIGGEST = 260;
/** 낱말을 한 번에 쓸 칸 배치. 한 줄이 좋지만 칸이 너무 작아지면 줄을 나눈다. */
export function padLayout(count, width, maxHeight) {
  const choices = [];
  for (let rows = 1; rows <= count; rows++) {
    const cols = Math.ceil(count / rows);
    choices.push({ cols, rows, size: Math.min(width / cols, maxHeight / rows, BIGGEST) });
  }
  return choices.find((c) => c.size >= ROOMY) ?? choices.reduce((a, b) => (b.size > a.size ? b : a));
}

/** 낱말 전체를 보고 판정한다. weak 는 덜 쓴 글자의 번호, rects 는 글자마다 자리 */
export function scoreWord({ guide, near, ink, wide }, width, rects) {
  const { strayed } = scoreTrace({ guide, near, ink, wide });
  const weak = [];
  rects.forEach(({ x0, x1, y0, y1 }, n) => {
    const cut = (m) => {
      const part = [];
      for (let y = Math.floor(y0); y < Math.floor(y1); y++) {
        for (let x = Math.floor(x0); x < Math.floor(x1); x++) part.push(m[y * width + x]);
      }
      return part;
    };
    const g = cut(guide);
    if (g.some(Boolean) && scoreTrace({ guide: g, near: g, ink: g, wide: cut(wide) }).covered < ENOUGH) weak.push(n);
  });
  return { ok: !strayed && weak.length === 0, strayed, weak };
}

/** 설치 창을 띄울 수 없는 브라우저에서 홈 화면에 넣는 방법. 폰이 아니면 null */
export function installHow(userAgent) {
  if (inAppBrowser(userAgent)) return null;
  if (/SamsungBrowser/.test(userAgent)) return '오른쪽 아래 ≡ 를 누르고, "현재 페이지 추가"에서 "홈 화면"을 고르세요.';
  if (/iPhone|iPad/.test(userAgent)) return '공유 단추를 누르고, "홈 화면에 추가"를 고르세요.';
  if (/Android/.test(userAgent)) return '오른쪽 위 ⋮ 를 누르고, "홈 화면에 추가"를 고르세요.';
  return null;
}
