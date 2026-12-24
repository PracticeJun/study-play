import { h } from './dom.js';

const COLORS = [
  ['빨강', '#E8384F'], ['주황', '#FF8A3C'], ['노랑', '#FFD23F'], ['연두', '#9BD84B'], ['초록', '#2F9E5B'],
  ['하늘', '#6CC8FF'], ['파랑', '#2464D8'], ['보라', '#8E5BE0'], ['분홍', '#FF9EC4'], ['갈색', '#9A6237'],
];

// f 는 색칠하는 칸, x 는 색칠하지 않는 눈 같은 점
const f = (tag, attrs) => `<${tag} data-fill ${attrs}/>`;
const x = (tag, attrs) => `<${tag} class="fixed" ${attrs}/>`;
const SKY = f('rect', 'x="0" y="0" width="300" height="240"');

export const PICTURES = [
  { pic: '🐟', name: '물고기', art: SKY
    + f('path', 'd="M0 205 Q75 180 150 205 T300 205 V240 H0Z"')
    + f('path', 'd="M205 120 L275 70 L262 120 L275 170Z"')
    + f('path', 'd="M110 70 Q150 25 180 78Z"')
    + f('ellipse', 'cx="140" cy="120" rx="90" ry="55"')
    + f('path', 'd="M95 73 Q125 120 95 167 Q50 150 50 120 Q50 90 95 73Z"')
    + f('path', 'd="M150 66 Q178 120 150 174 L178 169 Q206 120 178 71Z"')
    + f('circle', 'cx="245" cy="35" r="13"') + f('circle', 'cx="272" cy="18" r="8"')
    + x('circle', 'cx="80" cy="108" r="7"') },
  { pic: '🏠', name: '집', art: SKY
    + f('circle', 'cx="255" cy="45" r="25"')
    + f('rect', 'x="0" y="195" width="300" height="45"')
    + f('rect', 'x="185" y="40" width="25" height="55"')
    + f('rect', 'x="75" y="105" width="150" height="105"')
    + f('path', 'd="M55 108 L150 35 L245 108Z"')
    + f('rect', 'x="130" y="145" width="40" height="65"')
    + f('rect', 'x="88" y="125" width="32" height="32"') + f('rect', 'x="180" y="125" width="32" height="32"')
    + f('rect', 'x="28" y="165" width="14" height="45"') + f('circle', 'cx="35" cy="145" r="28"')
    + x('circle', 'cx="162" cy="180" r="3"') },
  { pic: '🌷', name: '꽃', art: SKY
    + f('rect', 'x="0" y="200" width="300" height="40"')
    + f('rect', 'x="145" y="120" width="10" height="90"')
    + f('path', 'd="M150 185 Q105 180 95 140 Q145 140 150 185Z"')
    + f('path', 'd="M150 175 Q195 170 205 130 Q155 130 150 175Z"')
    + [0, 60, 120, 180, 240, 300].map((r) => f('ellipse', `cx="150" cy="42" rx="19" ry="28" transform="rotate(${r} 150 80)"`)).join('')
    + f('circle', 'cx="150" cy="80" r="20"')
    + f('path', 'd="M35 60 a16 16 0 0 1 30 -8 a14 14 0 0 1 22 18 h-50 a10 10 0 0 1 -2 -10Z"') },
  { pic: '🦋', name: '나비', art: SKY
    + f('path', 'd="M143 115 Q95 15 35 45 Q15 100 143 125Z"') + f('path', 'd="M157 115 Q205 15 265 45 Q285 100 157 125Z"')
    + f('path', 'd="M143 125 Q45 130 65 190 Q110 225 146 145Z"') + f('path', 'd="M157 125 Q255 130 235 190 Q190 225 154 145Z"')
    + f('circle', 'cx="78" cy="75" r="17"') + f('circle', 'cx="222" cy="75" r="17"')
    + f('circle', 'cx="96" cy="170" r="13"') + f('circle', 'cx="204" cy="170" r="13"')
    + f('ellipse', 'cx="150" cy="130" rx="11" ry="52"') + f('circle', 'cx="150" cy="70" r="16"')
    + x('circle', 'cx="144" cy="68" r="3"') + x('circle', 'cx="156" cy="68" r="3"') },
  { pic: '🚗', name: '자동차', art: SKY
    + f('rect', 'x="0" y="185" width="300" height="55"')
    + f('path', 'd="M85 115 L115 65 H195 L230 115Z"')
    + f('path', 'd="M100 112 L122 75 H150 V112Z"') + f('path', 'd="M160 112 V75 H190 L215 112Z"')
    + f('path', 'd="M35 190 V135 Q35 115 60 115 H240 Q268 118 268 145 V190Z"')
    + f('circle', 'cx="90" cy="190" r="28"') + f('circle', 'cx="215" cy="190" r="28"')
    + f('circle', 'cx="90" cy="190" r="12"') + f('circle', 'cx="215" cy="190" r="12"')
    + f('circle', 'cx="255" cy="145" r="9"') },
  { pic: '🚀', name: '로켓', art: SKY
    + f('circle', 'cx="50" cy="55" r="28"') + f('circle', 'cx="245" cy="180" r="38"')
    + f('path', 'd="M130 185 L150 232 L170 185Z"')
    + f('path', 'd="M118 125 L80 185 L122 175Z"') + f('path', 'd="M182 125 L220 185 L178 175Z"')
    + f('path', 'd="M118 80 H182 Q192 135 175 188 H125 Q108 135 118 80Z"')
    + f('path', 'd="M118 80 Q128 35 150 12 Q172 35 182 80Z"')
    + f('circle', 'cx="150" cy="112" r="18"') + f('rect', 'x="122" y="155" width="56" height="14"') },
];

export function createColoring(picture) {
  let color = COLORS[0][1];
  const paper = h('div', { class: 'paint' });
  paper.innerHTML = `<svg viewBox="0 0 300 240" role="img" aria-label="${picture.name} 색칠 그림">${picture.art}</svg>`;
  paper.addEventListener('click', (e) => {
    if (e.target.hasAttribute('data-fill')) e.target.style.fill = color;
  });
  const crayons = h('div', { class: 'crayons' }, COLORS.map(([name, value], i) => h('button', {
    class: 'crayon', style: `--c: ${value}`, 'aria-label': name, 'aria-pressed': String(i === 0),
    onclick: (e) => {
      color = value;
      for (const b of crayons.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
    },
  })));
  return {
    paper, crayons,
    clear() { paper.querySelectorAll('[data-fill]').forEach((s) => { s.style.fill = ''; }); },
  };
}
