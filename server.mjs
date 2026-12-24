// 시험용 서버. "node server.mjs" 는 이 PC에서만, "--lan" 을 붙이면 같은 와이파이의 폰에서도 열린다.
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(fileURLToPath(import.meta.url));
const lan = process.argv.includes('--lan');
const port = Number(process.env.PORT) || 5190;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

http.createServer((req, res) => {
  const name = req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0];
  // 앱에 필요한 파일만 내보낸다
  if (!/^\/(index\.html|style\.css|sw\.js|icon\.svg|icon-\d+\.png|manifest\.webmanifest|src\/[a-z]+\.js)$/.test(name)) { res.writeHead(404); return res.end(); }
  fs.readFile(path.join(root, name), (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': `${types[path.extname(name)]}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`이 PC: http://localhost:${port}`);
  if (!lan) return;
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`폰(같은 와이파이): http://${a.address}:${port}`);
  }
});
