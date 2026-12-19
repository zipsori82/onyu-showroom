// 코드로 그리는 재질(그림 파일 없이 캔버스로) — 벽돌·옛 벽지·새 벽지·장판·콘크리트·니트·잔디
import * as THREE from '../../vendor/three.module.min.js';

const cache = new Map();
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function make(key, w, h, draw, repeat = [1, 1]) {
  const k = key + repeat.join('x');
  if (cache.has(k)) return cache.get(k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  cache.set(k, t);
  return t;
}

function noise(g, w, h, n, alpha, r) {
  for (let i = 0; i < n; i++) {
    const v = Math.floor(r() * 60);
    g.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

// 적벽돌 (영상 0-3·1-7·1-8의 붉은 벽돌 + 회색 줄눈)
const cBrick = (rep) => make('brick', 256, 256, (g, w, h) => {
  const r = rnd(7); g.fillStyle = '#b7aa9a'; g.fillRect(0, 0, w, h);
  const bh = 32, bw = 64;
  for (let y = 0; y < h; y += bh) {
    const off = (y / bh) % 2 ? bw / 2 : 0;
    for (let x = -bw; x < w + bw; x += bw) {
      const t = r();
      g.fillStyle = `rgb(${150 + t * 40 | 0},${62 + t * 22 | 0},${44 + t * 14 | 0})`;
      g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
    }
  }
  noise(g, w, h, 2500, 0.25, r);
}, rep);

// 이사 첫날 옛 벽지 (누렇고 얼룩·찢긴 자국 — 영상 2-2·2-3)
const cOldWall = (rep) => make('oldwall', 512, 512, (g, w, h) => {
  const r = rnd(11); g.fillStyle = '#e4d9c1'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, s = 10 + r() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, 'rgba(170,140,80,0.22)'); gr.addColorStop(1, 'rgba(170,140,80,0)');
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * w, y = r() * h;
    g.fillStyle = 'rgba(204,170,110,0.75)';
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) g.lineTo(x + (r() - 0.3) * 34, y + (r() - 0.3) * 40);
    g.closePath(); g.fill();
  }
  noise(g, w, h, 5000, 0.12, r);
}, rep);

// 새 60cm 광폭 크림 벽지 (은은한 천 결 + 60cm마다 아주 옅은 이음선)
const cCreamWall = (rep) => make('cream', 256, 256, (g, w, h) => {
  const r = rnd(3); g.fillStyle = '#f2ebdd'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(150,130,100,${0.025 * r()})`; g.fillRect(0, y, w, 1); }
  g.fillStyle = 'rgba(150,130,100,0.08)'; g.fillRect(0, 0, 1, h);
  noise(g, w, h, 1500, 0.05, r);
}, rep);

// 노란 장판 바닥 (영상 2-6·3-1)
const cVinyl = (rep) => make('vinyl', 256, 256, (g, w, h) => {
  const r = rnd(5); g.fillStyle = '#d7b77c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    const x = r() * w, y = r() * h, s = 20 + r() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, `rgba(${r() > 0.5 ? '235,205,150' : '185,145,85'},0.25)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  noise(g, w, h, 3000, 0.1, r);
}, rep);

export const concrete = (rep) => make('concrete', 256, 256, (g, w, h) => {
  const r = rnd(9); g.fillStyle = '#b9b4aa'; g.fillRect(0, 0, w, h);
  noise(g, w, h, 9000, 0.18, r);
}, rep);

export const grass = (rep) => make('grass', 512, 512, (g, w, h) => {
  // 멀리서 보면 잔디밭: 흙빛 바탕 위에 짧은 풀 획 수만 개(초록·누런 풀 섞임)
  const r = rnd(13); g.fillStyle = '#5d5a3c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) {
    const v = r(), x = r() * w, y = r() * h, a = -Math.PI / 2 + (r() - 0.5) * 1.2, L = 3 + r() * 7;
    g.strokeStyle = v < 0.7 ? `rgba(${70 + r() * 50 | 0},${105 + r() * 45 | 0},${45 + r() * 25 | 0},0.8)` : `rgba(${140 + r() * 30 | 0},${135 + r() * 25 | 0},${80 + r() * 20 | 0},0.7)`;
    g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
}, rep);

// 제주 현무암 돌담 — 검은 틈 사이로 쌓은 회갈색 구멍 돌(영상 1-8 오른쪽 돌담)
export const basalt = (rep) => make('basalt', 512, 512, (g, w, h) => {
  const r = rnd(17); g.fillStyle = '#1b1a19'; g.fillRect(0, 0, w, h);
  for (let row = 0; row < 6; row++) for (let i = 0; i < 6; i++) {
    const cx = (i + (row % 2) * 0.5 + r() * 0.3) * w / 5.5, cy = (row + 0.5 + (r() - 0.5) * 0.25) * h / 6, rx = 30 + r() * 22, ry = 28 + r() * 14;
    const v = 70 + Math.floor(r() * 45); const gr = g.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, 4, cx, cy, rx * 1.1);
    gr.addColorStop(0, `rgb(${v + 28},${v + 24},${v + 18})`); gr.addColorStop(1, `rgb(${v - 22},${v - 24},${v - 26})`);
    g.fillStyle = gr; g.beginPath();
    for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI * 2, q = 0.8 + r() * 0.3; g.lineTo(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q); }
    g.closePath(); g.fill();
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(15,15,15,${0.55 * r()})`; g.beginPath(); g.arc(cx + (r() - 0.5) * rx * 1.4, cy + (r() - 0.5) * ry * 1.4, 0.8 + r() * 2.4, 0, 7); g.fill(); }
  }
}, rep);

// 온유 가디건 — 크림 케이블 니트
export const knit = () => make('knit', 128, 128, (g, w, h) => {
  g.fillStyle = '#e7dcc6'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 16) {
    for (let y = 0; y < h; y += 8) {
      g.strokeStyle = 'rgba(150,125,90,0.35)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + 2, y); g.quadraticCurveTo(x + 8, y + 4, x + 14, y); g.stroke();
    }
  }
}, [2, 2]);

// 3D 안 글씨판 (방 이름표 등)
export function labelTexture(lines, opt = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = opt.bg || 'rgba(246,242,234,0.94)';
  const R = 40; g.beginPath(); g.roundRect(6, 6, 500, 148, R); g.fill();
  g.strokeStyle = opt.line || 'rgba(83,93,78,0.55)'; g.lineWidth = 3; g.stroke();
  g.textAlign = 'center'; g.fillStyle = opt.ink || '#26231F';
  g.font = '700 46px "Gowun Batang", "Batang", serif'; g.fillText(lines[0], 256, 74);
  if (lines[1]) { g.font = '500 30px "Malgun Gothic", sans-serif'; g.fillStyle = opt.sub || '#535D4E'; g.fillText(lines[1], 256, 122); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ── 실사 재질: EP01 원본 클립에서 잘라 낸 사진(img/tex/*.jpg). 먼저 loadPhotos()로 받아 두면 아래 이름이 사진을 돌려준다
const photos = {};
// 사진 한 장이 실제로 덮는 크기(m) — 벽돌 4.5장×2줄, 벽지·장판 한 칸
const PHOTO_TILE = { brick: [0.9, 0.17], oldwall: [2.4, 2.4], creamwall: [1.0, 0.9], floor: [0.95, 0.72] };
export async function loadPhotos(base = 'img/tex/') {
  const L = new THREE.TextureLoader();
  await Promise.all(Object.keys(PHOTO_TILE).concat(['pines', 'house', 'treeline']).map(async n => {
    try {
      const t = await L.loadAsync(base + n + (n === 'treeline' ? '.webp' : '.jpg') + '?v=4');
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      t.userData.tile = PHOTO_TILE[n]; photos[n] = t;
    } catch (e) { console.warn('사진 재질 없음', n); }
  }));
}
export const photo = (n) => photos[n];
export const brick = (r) => photos.brick || cBrick(r);
export const oldWall = (r) => photos.oldwall || cOldWall(r);
export const creamWall = (r) => photos.creamwall || cCreamWall(r);
export const vinylFloor = (r) => photos.floor || cVinyl(r);
