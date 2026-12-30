// 한 기기를 여럿이 쓸 때 아이마다 별과 기록을 나눈다
export const FACES = ['🐰', '🦊', '🐻', '🐯', '🐼', '🐸', '🦁', '🐨'];
const NAMES = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째'];
export const MOST_KIDS = NAMES.length;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const blank = (id, index) => ({
  id, name: NAMES[index] ?? NAMES[0], pic: FACES[index] ?? FACES[0],
  lang: 'ko', last: null, levels: {}, stars: 0, board: {}, lists: [], bosses: {}, crowns: {},
});

export function readStore(raw) {
  let data = null;
  try { data = JSON.parse(raw); } catch { /* 망가졌으면 새로 시작한다 */ }
  if (!isObject(data)) data = {};
  let kids = Array.isArray(data.kids) ? data.kids.filter(isObject).map((k, i) => ({ ...blank(i + 1, i), ...k })) : [];
  if (!kids.length) {
    // 아이를 나누기 전에는 기록이 한 묶음이었다. 그대로 첫째에게 준다.
    const { lang, last, levels, stars, board, lists } = { ...blank(1, 0), ...data };
    kids = [{ ...blank(1, 0), lang, last, levels, stars, board, lists }];
  }
  const now = kids.some((k) => k.id === data.now) ? data.now : kids[0].id;
  return { sound: data.sound ?? true, knowsInstall: data.knowsInstall ?? false, now, kids };
}

export const currentKid = (store) => store.kids.find((k) => k.id === store.now);

export function addKid(store, { name, pic }) {
  const kid = { ...blank(Math.max(...store.kids.map((k) => k.id)) + 1, 0), name, pic };
  store.kids.push(kid);
  return kid;
}

export function removeKid(store, kid) {
  if (store.kids.length < 2) return;
  store.kids = store.kids.filter((k) => k !== kid);
  if (store.now === kid.id) store.now = store.kids[0].id;
}

const unused = (all, used) => all.find((v) => !used.includes(v)) ?? all[0];
export const nextName = (store) => unused(NAMES, store.kids.map((k) => k.name));
export const nextFace = (store) => unused(FACES, store.kids.map((k) => k.pic));
