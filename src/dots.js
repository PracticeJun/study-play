// 점 잇기 그림. points 는 가로세로 100 안에서 차례대로 이을 자리다.

const star = Array.from({ length: 10 }, (_, i) => {
  const turn = (i * 36 - 90) * (Math.PI / 180), far = i % 2 ? 19 : 44;
  return [50 + far * Math.cos(turn), 52 + far * Math.sin(turn)];
});
export const DOTS = [
  { pic: '⭐', ko: '별', en: 'star', paint: '#FFD23F', points: star },
  { pic: '🐟', ko: '물고기', en: 'fish', paint: '#6CC8FF', points: [[6, 50], [24, 28], [48, 20], [68, 34], [92, 16], [84, 50], [92, 84], [68, 66], [48, 80], [24, 72]] },
  { pic: '🏠', ko: '집', en: 'house', paint: '#FF9EC4', points: [[50, 8], [93, 44], [78, 44], [78, 92], [60, 92], [60, 66], [40, 66], [40, 92], [22, 92], [22, 44], [7, 44]] },
  { pic: '⛵', ko: '배', en: 'boat', paint: '#FF8A3C', points: [[50, 6], [78, 54], [95, 60], [78, 90], [50, 94], [22, 90], [5, 60], [22, 54]] },
  { pic: '🚀', ko: '로켓', en: 'rocket', paint: '#C9B8FF', points: [[50, 5], [64, 24], [66, 50], [84, 68], [84, 90], [64, 78], [50, 94], [36, 78], [16, 90], [16, 68], [34, 50], [36, 24]] },
  { pic: '❤️', ko: '하트', en: 'heart', paint: '#E8384F', points: [[50, 30], [64, 14], [84, 14], [95, 32], [88, 54], [70, 74], [50, 92], [30, 74], [12, 54], [5, 32], [16, 14], [36, 14]] },
  { pic: '🎄', ko: '나무', en: 'tree', paint: '#2F9E5B', points: [[50, 5], [75, 32], [60, 35], [84, 60], [66, 63], [94, 87], [50, 94], [6, 87], [34, 63], [16, 60], [40, 35], [25, 32]] },
  { pic: '🐱', ko: '고양이', en: 'cat', paint: '#FFC61A', points: [[10, 8], [34, 26], [66, 26], [90, 8], [94, 50], [80, 76], [60, 92], [40, 92], [20, 76], [6, 50]] },
  { pic: '👑', ko: '왕관', en: 'crown', paint: '#FFD23F', points: [[8, 24], [28, 50], [50, 12], [72, 50], [92, 24], [84, 86], [61, 88], [39, 88], [16, 86]] },
  { pic: '🍄', ko: '버섯', en: 'mushroom', paint: '#FF6B5E', points: [[50, 8], [80, 20], [95, 48], [64, 54], [67, 90], [33, 90], [36, 54], [5, 48], [20, 20]] },
];

const ORDER = { ko: '가나다라마바사아자차카타파하', en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' };
/** 점에 붙일 글자. middle 이면 중간 글자부터 시작해서 처음부터 외운 것만으로는 이을 수 없다. */
export function dotLabels(count, lang, middle, random = Math.random) {
  const all = [...ORDER[lang]], from = middle ? Math.floor(random() * (all.length - count + 1)) : 0;
  return all.slice(from, from + count);
}
