// 인터넷 없이 열기와 홈 화면에 넣기

/** 글꼴은 글자 묶음마다 파일이 나뉘어 있다. text 에 나오는 글자가 든 파일의 주소만 고른다. */
export function fontFiles(css, text) {
  const codes = [...new Set(text)].map((c) => c.codePointAt(0));
  return (css.match(/@font-face\s*{[^}]*}/g) ?? []).filter((face) => {
    const ranges = (/unicode-range:([^;}]*)/.exec(face)?.[1] ?? '').split(',').map((r) => {
      const [from, to] = r.trim().replace(/^U\+/i, '').split('-').map((n) => parseInt(n, 16));
      return [from, to ?? from];
    });
    return codes.some((c) => ranges.some(([from, to]) => c >= from && c <= to));
  }).map((face) => /url\(([^)]+)\)/.exec(face)[1].replace(/["']/g, ''));
}

/**
 * 앱 파일과 글꼴을 폰에 담아 둔다. onUpdate 는 새 버전이 준비되면 부른다.
 * myText 는 부모가 직접 넣은 낱말이다.
 */
export async function keepOffline({ onUpdate, myText }) {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  const first = !sw.controller;
  if (!first) sw.addEventListener('controllerchange', onUpdate, { once: true });
  const app = await sw.register('sw.js');
  // 앱을 닫지 않고 두었다가 돌아와도 새 버전을 찾아본다
  document.addEventListener('visibilitychange', () => { if (!document.hidden) app.update().catch(() => { /* 인터넷이 없다 */ }); });
  await sw.ready;
  if (first && !sw.controller) await new Promise((done) => sw.addEventListener('controllerchange', done, { once: true }));
  if (first) sw.addEventListener('controllerchange', onUpdate, { once: true });
  if (navigator.connection?.saveData) return;
  const list = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis.com"]').href;
  const [css, ...sources] = await Promise.all([list, 'src/app.js', 'src/levels.js', 'src/ladder.js', 'src/play.js', 'src/dots.js', 'src/cheer.js', 'src/coloring.js']
    .map(async (url) => (await fetch(url)).text()));
  await Promise.all(fontFiles(css, sources.join('') + myText).map((url) => fetch(url)));
}
