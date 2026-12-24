// 앱 파일이 바뀌면 sw.js 에 새 도장을 찍는다. 도장이 달라야 폰이 새 파일을 다시 받는다.
// 올리기 전에 "npm run stamp" 를 한 번 실행한다. 잊으면 npm test 가 알려 준다.
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (f) => path.join(root, f === './' ? 'index.html' : f);

export const appFiles = () => [
  './', 'style.css', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest',
  ...fs.readdirSync(at('src')).sort().map((f) => `src/${f}`),
];

export function stampOf() {
  const hash = crypto.createHash('sha1');
  for (const f of appFiles()) hash.update(f).update(fs.readFileSync(at(f)));
  return hash.digest('hex').slice(0, 10);
}

const LINE = /^const APP = (.*); \/\/ npm run stamp$/m;
export const readStamp = () => JSON.parse(LINE.exec(fs.readFileSync(at('sw.js'), 'utf8'))[1]);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = JSON.stringify({ version: stampOf(), files: appFiles() });
  const sw = fs.readFileSync(at('sw.js'), 'utf8');
  fs.writeFileSync(at('sw.js'), sw.replace(LINE, () => `const APP = ${app}; // npm run stamp`));
  console.log('도장을 찍었어요', readStamp().version);
}
