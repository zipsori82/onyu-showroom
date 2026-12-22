// 제주 돌담 — 구멍 난 검은 현무암을 한 줄씩 엇갈려 쌓고, 돌 사이 틈으로 건너편이 비치게(시멘트 없음)
// 돌 모양 4가지를 자세한 것·간단한 것 두 벌 만들어, 담을 5m 토막으로 나눠 가까운 토막만 자세한 돌로 그린다(먼 것 단순화)
import * as THREE from '../../vendor/three.module.min.js';
import { rnd } from './rand.js';
import { pbr } from './pbr.js';

// 부드럽게 이어지는 3차원 잡음(같은 자리 = 같은 값 → 자세한 돌과 간단한 돌의 겉모습이 같음)
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t;
  const q = (dz) => L(L(hash(X, Y, Z + dz), hash(X + 1, Y, Z + dz), u), L(hash(X, Y + 1, Z + dz), hash(X + 1, Y + 1, Z + dz), u), v);
  return L(q(0), q(1), w) * 2 - 1;
}

function rockGeo(seed, detail) {
  // 제주 현무암 막돌: 둥근 빵이 아니라 각이 진 불규칙한 덩어리(크게 들쑥날쑥 + 평평하게 깨진 면 + 잔 울퉁불퉁)
  const R = rnd(seed), g = new THREE.IcosahedronGeometry(0.5, detail), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3(), k = seed * 1.37;
  const cuts = Array.from({ length: 7 }, () => new THREE.Vector3(R() - 0.5, (R() - 0.5) * 0.8, R() - 0.5).normalize()), lim = cuts.map(() => 0.31 + R() * 0.12);
  const sum = new Map(), key = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); key.push(`${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`);
    const big = noise(v.x * 2.6 + k, v.y * 2.6, v.z * 2.6 - k), mid = noise(v.x * 6 - k, v.y * 6 + k, v.z * 6), fine = noise(v.x * 14, v.y * 14 + k, v.z * 14);
    v.multiplyScalar(1 + big * 0.24);
    cuts.forEach((c, j) => { const d = v.dot(c); if (d > lim[j]) v.addScaledVector(c, (lim[j] - d) * 0.92); });   // 깨진 평평한 면
    v.multiplyScalar(1 + mid * 0.075 + fine * 0.03);
    v.y *= 0.82; if (v.y < -0.3) v.y = -0.3 + (v.y + 0.3) * 0.25;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // 그림 붙이기: 세모마다 가장 마주 보는 쪽에서 비춰 붙임(둥근 돌 꼭대기에서 그림이 쪼그라들지 않게)
  const n = g.attributes.normal, fn = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    fn.fromBufferAttribute(n, i); const a = [Math.abs(fn.x), Math.abs(fn.y), Math.abs(fn.z)], m = a.indexOf(Math.max(...a));
    for (let j = i; j < i + 3; j++) { v.fromBufferAttribute(p, j); uv.setXY(j, (m === 0 ? v.z : v.x) * 0.62 + seed * 0.13, (m === 1 ? v.z : v.y) * 0.62 + seed * 0.29); }
    for (let j = i; j < i + 3; j++) { const s = sum.get(key[j]); if (s) s.add(fn); else sum.set(key[j], fn.clone()); }
  }
  // 이웃한 세모의 방향을 섞어 면이 종이접기처럼 보이지 않게(70% 부드럽게, 30% 는 깨진 모서리 느낌)
  for (let i = 0; i < p.count; i++) { fn.copy(sum.get(key[i])).normalize(); v.fromBufferAttribute(n, i).lerp(fn, 0.85).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

// 예전 그림 재질(압축 그림을 못 쓰는 기기용): 회흑색 + 작은 숨구멍
function oldBasalt() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = rnd(3);
  g.fillStyle = '#74726d'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${150 + R() * 30 | 0},${148 + R() * 30 | 0},${140 + R() * 28 | 0},0.22)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 8 + R() * 26, 5 + R() * 16, R() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(30,29,28,${0.35 + R() * 0.4})`; g.beginPath(); g.arc(R() * 256, R() * 256, 0.6 + R() * 2.2, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.5, roughness: 0.97, color: 0xeeebe6 });
}

const CHUNK = 5, NEAR = 7;   // 토막 길이, 자세한 돌로 바꾸는 거리(m)

// segs = [[x0, z0, x1, z1, 높이], ...] · 돌려주는 함수를 매 장면 불러 주면(카메라 위치) 먼 토막이 간단해진다
export function stoneWalls(parent, segs, mobile) {
  const R = rnd(42), seeds = [11, 23, 37, 51], mat = pbr('basalt') || oldBasalt();
  const hi = seeds.map(sd => rockGeo(sd, mobile ? 3 : 6)), lo = seeds.map(sd => rockGeo(sd, mobile ? 1 : 2));
  const chunks = new Map();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  segs.forEach(([x0, z0, x1, z1, hgt], si) => {
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, yaw = Math.atan2(dx, dz);
    // 줄을 맞추지 않는다: 아래는 큰 돌, 위로 갈수록 작은 돌, 돌마다 높이가 달라 위아래가 서로 물림
    let y = 0;
    while (y < hgt - 0.1) {
      const big = 1 - y / hgt;
      let s = R() * 0.2;
      while (s < L) {
        const w = 0.2 + R() * (0.2 + 0.3 * big), rh = 0.15 + R() * (0.12 + 0.18 * big);
        if (s + w * 0.5 > L) break;
        const t = s + w / 2, off = (R() - 0.5) * 0.1, yy = y + rh * (0.42 + R() * 0.2) + (R() - 0.5) * 0.06;
        if (yy + rh * 0.4 > hgt + 0.08) { s += w; continue; }
        p.set(x0 + dx * t + dz * off, yy, z0 + dz * t - dx * off);
        e.set((R() - 0.5) * 0.5, yaw + (R() - 0.5) * 0.9, (R() - 0.5) * 0.5); q.setFromEuler(e);
        m4.compose(p, q, sc.set(0.33 + R() * 0.13, rh * 1.75, w * 1.08));
        const id = si + ':' + Math.floor(t / CHUNK);
        if (!chunks.has(id)) chunks.set(id, seeds.map(() => []));
        chunks.get(id)[(R() * 4) | 0].push([m4.clone(), 0.78 + R() * 0.4]);
        s += w * (0.86 + R() * 0.3);   // 틈이 보이게(제주 돌담은 시멘트 없이 쌓아 바람이 통함)
      }
      y += 0.2 + R() * 0.08 * (1 + big);
    }
  });
  const parts = [];
  for (const lists of chunks.values()) lists.forEach((list, i) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(lo[i], mat, list.length);
    list.forEach(([m, k], n) => { im.setMatrixAt(n, m); im.setColorAt(n, col.setRGB(k, k, k * 0.985)); });
    im.computeBoundingSphere(); im.castShadow = im.receiveShadow = !mobile;     // 화면 밖 토막은 아예 안 그림
    parent.add(im); parts.push({ im, i, c: im.boundingSphere.center, r: im.boundingSphere.radius });
  });
  return (cam) => { for (const o of parts) { const g = cam.distanceTo(o.c) - o.r < NEAR - 2.5 ? hi[o.i] : lo[o.i]; if (o.im.geometry !== g) o.im.geometry = g; } };
}
