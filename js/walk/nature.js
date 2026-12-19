// 마당 자연 — 바람에 흔들리는 잔디(풀잎 수만 장), 제주 곰솔(소나무), 동백 같은 둥근 덤불
// 방식: 풀잎·솔잎 덩어리를 한 번에 그리는 '인스턴스'(같은 모양을 위치만 바꿔 여러 번) — 휴대폰에서도 가볍게
import * as THREE from '../../vendor/three.module.min.js';
import { leafTex } from './nature-tex.js';
import { buildPines, buildCitrus } from './trees.js';

import { rnd } from './rand.js';

// 바람: 정점 셰이더에서 높이의 제곱만큼 흔든다(뿌리는 그대로)
function windy(mat, time, amp) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(0.0);
      #ifdef USE_INSTANCING
        ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #endif
      float hh = clamp(position.y, 0.0, 1.0);
      float wv = sin(uTime * 1.6 + ip.x * 0.35 + ip.z * 0.25) * 0.6 + sin(uTime * 2.9 + ip.x * 1.3 - ip.z * 0.9) * 0.25;
      transformed.x += wv * hh * hh * ${amp.toFixed(3)};
      transformed.z += wv * hh * hh * ${(amp * 0.5).toFixed(3)};`);
  };
  return mat;
}

// 풀잎 하나: 아래는 넓고 위로 갈수록 뾰족, 살짝 휜 모양(높이 1 기준)
function bladeGeo() {
  const g = new THREE.BufferGeometry(), hs = [0, 0.35, 0.7, 1], ws = [1, 0.78, 0.45, 0];
  const pos = [], col = [], nor = [];
  hs.forEach((h, i) => {
    const bend = h * h * 0.18;
    if (ws[i] > 0) { pos.push(-ws[i] / 2, h, bend, ws[i] / 2, h, bend); col.push(...Array(6).fill(0.32 + 0.68 * h)); nor.push(0, 1, 0, 0, 1, 0); }
    else { pos.push(0, h, bend); col.push(1, 1, 1); nor.push(0, 1, 0); }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); // 위를 보는 법선 = 풀밭이 고르게 밝음
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  return g;
}

export function buildNature(parent, world, H, mobile, pots = []) {
  const g = new THREE.Group(); g.name = 'nature'; parent.add(g);
  const time = { value: 0 }, R = rnd(20261218);
  const f = H.footprint, s = H.stair;
  // 풀이 나지 않는 곳: 집·계단·시멘트 마당·돌담 줄·길
  const holes = [
    [f.x0 - 0.3, f.x1 + 0.3, f.z0 - 0.3, f.z1 + 0.3], [s.x0 - 1.4, s.x1 + 0.2, s.z0 - 0.2, s.z1 + 0.2],
    [-1.5, 12.5, 6.8, 13.8], [-6, 22, 13.6, 18], [-3.35, -2.65, -9, 14], [17.65, 18.35, -9, 14],
  ];
  // 곰솔은 담 바깥 모서리에 몇 그루만, 담 안·담 가까이는 귤나무(눈높이에서 잎과 귤이 보이게)
  const trees = [[-4.6, -4, 9.5], [-4.8, 10.6, 10.5], [20.6, 5.2, 11], [15.4, -7.2, 10.8]];
  const citrus = [[-4.3, 3.6, 3.2], [-4.6, 0.2, 2.8], [-4.4, 7.4, 3.0], [20.2, -3.2, 3.4], [20.4, 1.4, 2.9], [19.9, 11.3, 3.1], [20.3, 8.4, 2.7],
    [1.6, -7.2, 3.3], [5.2, -7.6, 2.9], [8.6, -7.5, 3.4], [11.9, -7.4, 3.0], [14.6, 1.2, 3.0], [12.4, -3.8, 3.5], [15.6, -2.4, 2.8], [-1.2, -6.2, 3.1]];
  // 담 밖 먼 숲(뒤 배경 사진 앞을 가려 깊이가 생기게)
  for (let i = 0, m = mobile ? 28 : 64; i < m; i++) {
    const a = R() * Math.PI * 2, r = 16 + R() * 9, x = 8 + Math.cos(a) * r, z = 4.6 + Math.sin(a) * r;
    if (x > -6.8 && x < 22.8 && z > -9 && z < 18.6) continue;   // 걸어 다니는 곳 안은 비움
    trees.push([x, z, 8 + R() * 7, true]);
  }
  const free = (x, z) => !holes.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) && ![...trees, ...citrus].some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 0.45);

  // ── 잔디: 포기(한 덩어리에 풀잎 10~22장)로 심고, 사람이 다니는 집 둘레일수록 촘촘하게 ──
  const N = mobile ? 110000 : 520000;
  const gm = windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), time, 0.35);
  const grass = new THREE.InstancedMesh(bladeGeo(), gm, N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  const pal = [0x56743a, 0x667f3c, 0x748a44, 0x8a8f4e, 0x4a6a31, 0x9a9258, 0x5d6f37];
  let n = 0;
  for (let tries = 0; n < N && tries < N / 3; tries++) {
    const x = -6 + R() * 28, z = -8.2 + R() * 21.8;
    if (!free(x, z)) continue;
    const near = Math.max(0, 1 - Math.hypot(x - 8, (z - 6) * 0.8) / 17);      // 집·마당·대문 가까이 = 1
    const patch = 0.45 + 0.3 * Math.sin(x * 0.7) * Math.cos(z * 0.9) + 0.2 * Math.sin(x * 1.9 + z * 1.3);
    if (R() > 0.08 + 0.92 * near * (0.6 + patch * 0.4)) continue;  // 먼 곳은 땅 무늬가 대신함
    const k = 14 + ((R() * 14) | 0), tall = 0.7 + patch * 0.6, base = pal[(R() * pal.length) | 0];
    for (let j = 0; j < k && n < N; j++) {
      const a = R() * 6.28, d = Math.sqrt(R()) * 0.13, h = (0.08 + R() * 0.15) * tall, w = 0.022 + R() * 0.02;
      e.set(Math.cos(a) * d * 6, R() * 6.28, Math.sin(a) * d * 6); q.setFromEuler(e);   // 바깥쪽으로 벌어진 포기
      m4.compose(v.set(x + Math.cos(a) * d, 0, z + Math.sin(a) * d), q, sc.set(w, h, h)); grass.setMatrixAt(n, m4);
      c.setHex(base).multiplyScalar(0.8 + R() * 0.4); grass.setColorAt(n++, c);
    }
  }
  grass.count = n; grass.frustumCulled = false; grass.receiveShadow = !mobile; g.add(grass);

  buildPines(g, trees, R, world, mobile, addCards, time);
  buildCitrus(g, citrus, R, world, mobile, addCards, time);

  // ── 덤불(돌담 안쪽·대문 옆·화분) ──
  const bush = [];
  const shrub = (x, y, z, r) => { for (let k = 0; k < 24; k++) { const a = R() * 6.28, b = R() * 1.4; bush.push([new THREE.Vector3(x + Math.cos(a) * Math.sin(b) * r * 0.75, y + Math.cos(b) * r * 0.6, z + Math.sin(a) * Math.sin(b) * r * 0.75), r * (0.5 + R() * 0.3), R() * 6.28, 0.55 + 0.45 * Math.cos(b)]); } };
  for (let x = -2.2; x < 10.2; x += 1.8 + R() * 1.6) shrub(x, 0.3, 13.3 - R() * 0.3, 0.35 + R() * 0.25);
  for (let x = 14.2; x < 17.5; x += 1.9) shrub(x, 0.3, 13.3, 0.4 + R() * 0.2);
  for (let z = -5; z < 12; z += 2.4 + R() * 2) { shrub(-2.4, 0.3, z, 0.35 + R() * 0.25); shrub(17.4, 0.3, z, 0.35 + R() * 0.25); }
  pots.forEach(([x, z]) => shrub(x, 0.48, z, 0.26));
  addCards(g, bush, leafTex(), time, 0.05, false, R);

  g.userData.tick = (t) => { time.value = t; };
  return g;
}

// 잎 덩어리 판: 하나는 서고 둘은 거의 눕힌 십자 판 3장 = 사방에서 덩어리로 보임
function addCards(g, list, tex, time, amp, flat, R) {
  const mat = windy(new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide }), time, amp);
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0, 0);
  const im = new THREE.InstancedMesh(geo, mat, list.length * 3);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), c = new THREE.Color();
  let i = 0;
  for (const [p, s, yaw, shade] of list) {
    for (let k = 0; k < 3; k++) {
      const tilt = k === 0 ? (R() - 0.5) * 0.3 : (flat ? -Math.PI / 2 + (R() - 0.5) * 0.7 : (R() - 0.5) * 1.6);
      e.set(tilt, yaw + k * 1.05, (R() - 0.5) * 0.3, 'YXZ'); q.setFromEuler(e);
      m4.compose(p, q, sc.set(s * (flat && k ? 1.15 : 1), s * (flat && k ? 0.8 : 1), 1)); im.setMatrixAt(i, m4);
      c.setRGB(shade, shade, shade * 0.95); im.setColorAt(i++, c);   // 아래·안쪽은 어둡게(그늘)
    }
  }
  im.frustumCulled = false; g.add(im);
}
