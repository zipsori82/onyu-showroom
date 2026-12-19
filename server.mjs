// 온유의 이사일기 홈페이지 — 올리기 전 내 컴퓨터에서 보는 서버 (127.0.0.1 전용, .git 같은 숨은 파일은 안 보여 줌)
// 실행: node server.mjs [포트]  (기본 4397)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url)); // 저장소 맨 위 = github.io 에 올라가는 그대로
const PORT = Number(process.argv[2] || process.env.PORT || 4397);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.md': 'text/plain; charset=utf-8'
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/__health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(ROOT) || /[\\/]\./.test(p)) { res.writeHead(403); return res.end('forbidden'); }
    const st = await stat(file).catch(() => null);
    if (!st || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('없는 주소예요'); }
    const body = await readFile(file);
    const isData = p.startsWith('/data/') || /\.(html|js|mjs|css|json)$/.test(p); // 고친 글·코드는 바로 보이게
    res.writeHead(200, {
      'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
      'cache-control': isData ? 'no-cache' : 'max-age=300'
    });
    res.end(body);
  } catch (e) {
    res.writeHead(500); res.end('server error');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`온유 홈페이지 http://127.0.0.1:${PORT}/`));
