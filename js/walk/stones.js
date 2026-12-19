// 제주 돌담 — 구멍 난 검은 현무암을 한 줄씩 엇갈려 쌓고, 돌 사이 틈으로 건너편이 비치게(시멘트 없음)
// 돌 모양 4가지를 미리 울퉁불퉁하게 만들어 두고, 크기·돌림만 바꿔 수백 개를 한 번에 그린다
import * as THREE from '../../vendor/three.module.min.js';

import { rnd } from './rand.js';

function rockGeo(seed, detail) {
  // 제주 현무암 막돌: 둥근 빵이 아니라 각이 진 불규칙한 덩어리(꼭짓점마다 크게 들쑥날쑥 + 평평하게 깨진 면 몇 개)
  const R = rnd(seed), g = new THREE.IcosahedronGeometry(0.5, detail), p = g.attributes.position, v = new THREE.Vector3();
  const cuts = [0, 1, 2, 3].map(() => new THREE.Vector3(R() - 0.5, (R() - 0.5) * 0.6, R() - 0.5).normalize());
  const lim = cuts.map(() => 0.3 + R() * 0.12);
  const k = R() * 9;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const hsh = Math.abs(Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7 + k) * 43758) % 1; // 같은 꼭짓점 = 같은 값(면이 안 갈라짐)
    v.multiplyScalar(0.8 + hsh * 0.38 + 0.08 * Math.sin(v.x * 7 + k) * Math.cos(v.z * 6));
    cuts.forEach((c, j) => { const d = v.dot(c); if (d > lim[j]) v.addScaledVector(c, lim[j] - d); });   // 깨진 평평한 면
    v.y *= 0.82; if (v.y < -0.3) v.y = -0.3 + (v.y + 0.3) * 0.25;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

// 현무암 표면: 회흑색 + 작은 숨구멍
function basaltTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = rnd(3);
  // 12/19 3차 검수 '새까만 돌' → 햇빛에 바랜 회흑색(실제 제주 돌담은 사진에서 짙은 회색, 바랜 면은 밝은 회색)
  g.fillStyle = '#74726d'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${150 + R() * 30 | 0},${148 + R() * 30 | 0},${140 + R() * 28 | 0},0.22)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 8 + R() * 26, 5 + R() * 16, R() * 3, 0, 7); g.fill(); } // 바랜 면
  for (let i = 0; i < 5000; i++) { const v = 60 + R() * 60; g.fillStyle = `rgba(${v | 0},${v + 1 | 0},${v + 2 | 0},0.5)`; g.fillRect(R() * 256, R() * 256, 2, 2); }
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(30,29,28,${0.35 + R() * 0.4})`; g.beginPath(); g.arc(R() * 256, R() * 256, 0.6 + R() * 2.2, 0, 7); g.fill(); } // 숨구멍(크기 섞어서)
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(120,128,96,0.25)'; g.beginPath(); g.arc(R() * 256, R() * 256, 2 + R() * 6, 0, 7); g.fill(); } // 이끼 얼룩
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// segs = [[x0, z0, x1, z1, 높이], ...]
export function stoneWalls(parent, segs, mobile) {
  const R = rnd(42), geos = [11, 23, 37, 51].map(sd => rockGeo(sd, mobile ? 1 : 2));
  const bt = basaltTex(); bt.repeat.set(2, 2);
  const mat = new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 2.5, roughness: 0.97, color: 0xeeebe6 });
  const list = geos.map(() => []);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  for (const [x0, z0, x1, z1, hgt] of segs) {
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, yaw = Math.atan2(dx, dz);
    // 줄을 맞추지 않는다: 아래는 큰 돌, 위로 갈수록 작은 돌, 돌마다 높이가 달라 위아래가 서로 물림
    let y = 0, row = 0;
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
        m4.compose(p, q, sc.set(0.3 + R() * 0.14, rh * 1.25, w * 1.05)); list[(R() * list.length) | 0].push(m4.clone());
        s += w * (0.86 + R() * 0.3);   // 틈이 보이게(제주 돌담은 시멘트 없이 쌓아 바람이 통함)
      }
      y += 0.2 + R() * 0.08 * (1 + big); row++;
    }
  }
  geos.forEach((geo, i) => {
    const im = new THREE.InstancedMesh(geo, mat, list[i].length);
    list[i].forEach((m, k) => im.setMatrixAt(k, m));
    im.castShadow = im.receiveShadow = !mobile; im.frustumCulled = false; parent.add(im);
  });
}
