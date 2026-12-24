/** h('button', { class: 'btn', onclick }, '글자', 다른요소) */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

export const emoji = (pic, cls = 'pic') => h('div', { class: `emoji ${cls}`, 'aria-hidden': 'true' }, pic);

/** 공책 칸. 글자 대신 손글씨 그림 주소를 주면 그림을 넣는다. */
export const cells = (list, cls = '') => h('div', { class: `cells ${cls}`, style: `--n:${list.length}` }, list.map((c) =>
  h('span', { class: c === ' ' ? 'cell space' : 'cell' },
    c.startsWith('data:') ? h('img', { src: c, alt: '' }) : h('span', {}, c))));

export function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth; // 같은 움직임을 다시 시작하려면 필요하다
  el.classList.add(cls);
}

export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
