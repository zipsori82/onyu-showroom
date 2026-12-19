// 제주 곰솔(검은 소나무) — 휜 줄기·비늘 껍질·층층이 눕은 솔잎 덩어리. 줄기·가지는 한 덩어리로 합쳐 한 번에 그린다
import * as THREE from '../../vendor/three.module.min.js';
import { needleTex, barkTex, leafTex } from './nature-tex.js';

const UP = new THREE.Vector3(0, 1, 0);

// 여러 원기둥을 한 도형으로 합침(그리기 횟수를 줄여 휴대폰에서도 가볍게)
function merge(parts) {
  const pos = [], nor = [], uv = [];
  for (const g of parts) {
    const n = g.toNonIndexed();
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); uv.push(...n.attributes.uv.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// 휘어진 관 하나로 줄기·가지를 만들고 위로 갈수록 가늘게(원기둥 이어 붙이기의 흰 이음매가 없음)
function tubeInto(parts, pts, r0, r1, sides) {
  const v = new THREE.Vector3(), cv = new THREE.CatmullRomCurve3(pts), ts = 12, tg = new THREE.TubeGeometry(cv, ts, 1, sides, false), P = tg.attributes.position;
  for (let i = 0; i <= ts; i++) {
    const c = cv.getPointAt(i / ts), r = r0 + (r1 - r0) * (i / ts) + (i === 0 ? r0 * 0.35 : 0); // 밑동은 조금 굵게
    for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; v.fromBufferAttribute(P, k).sub(c).multiplyScalar(r).add(c); P.setXYZ(k, v.x, v.y, v.z); }
  }
  tg.computeVertexNormals(); parts.push(tg);
}

// trees = [[x, z, 키, 먼나무]] — 먼 나무는 귤밭 둘레 삼나무 방풍림(아래부터 잎이 덮인 원뿔) / R = 난수 / world 가 있으면 담 안 나무에 부딪힘 상자
export function buildPines(g, trees, R, world, mobile, addCards, time) {
  const parts = [], cards = [], v = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const seg = (a, b, r0, r1, sides) => {
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const c = new THREE.CylinderGeometry(r1, r0, L, sides, 1, true);
    q.setFromUnitVectors(UP, d.clone().normalize());
    c.applyMatrix4(m4.compose(a.clone().addScaledVector(d, 0.5), q, v.set(1, 1, 1)));
    parts.push(c);
  };
  const tube = (pts, r0, r1, sides) => tubeInto(parts, pts, r0, r1, sides);
  for (const [tx, tz, ht, far] of trees) {
    const lean = R() * Math.PI * 2, la = 0.05 + R() * 0.12, pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6, wob = Math.sin(t * 5 + tx) * 0.18;
      pts.push(new THREE.Vector3(tx + Math.sin(lean) * la * ht * t * t + wob, ht * t, tz + Math.cos(lean) * la * ht * t * t + Math.cos(t * 4 + tz) * 0.18));
    }
    const r0 = 0.14 + ht * 0.016, sides = far ? 5 : 8;
    tube(pts, r0, r0 * 0.12, sides);
    if (world && tx > -3 && tx < 18 && tz < 13.6) world.add(tx - 0.25, tx + 0.25, tz - 0.25, tz + 0.25, -1, 9, 'tree');
    if (far) {   // 삼나무: 밑동 조금만 보이고 위로 갈수록 좁아지는 잎 원뿔(전봇대처럼 줄기만 보이지 않게)
      for (let j = 0, nc = 26; j < nc; j++) {
        const t = 0.1 + 0.9 * (j / nc), k = Math.min(5, (t * 6) | 0), p = pts[k].clone().lerp(pts[k + 1], t * 6 - k);
        const rad = (1 - t) * ht * 0.2 + 0.25, a = R() * 6.28;
        p.add(v.set(Math.cos(a) * rad * 0.45, 0, Math.sin(a) * rad * 0.45));
        cards.push([p, rad * 1.9 + 0.5, R() * 6.28, 0.42 + 0.5 * t]);
      }
      continue;
    }
    const nb = 15 + ((R() * 6) | 0);
    for (let b = 0; b < nb; b++) {
      const t = 0.3 + 0.67 * (b / nb) + R() * 0.03, k = Math.min(5, (t * 6) | 0);
      const base = pts[k].clone().lerp(pts[k + 1], t * 6 - k);
      const ang = b * 2.4 + R() * 0.8, up = 0.12 + R() * 0.45, len = (1.12 - t) * ht * 0.36 + 0.5 + R() * 0.5;
      const dir = new THREE.Vector3(Math.cos(ang), up, Math.sin(ang)).normalize(), tip = base.clone().addScaledVector(dir, len);
      { const mid = base.clone().lerp(tip, 0.5).add(v.set(0, 0.15 + R() * 0.2, 0)); tube([base, mid, tip], 0.05 * (1.2 - t) + 0.025, 0.012, 5); }
      // 솔잎 덩어리: 가지 바깥 절반에 뭉게뭉게(위는 밝고 아래·안쪽은 어둡게)
      const nc = 5;
      for (let j = 0; j < nc; j++) {
        const p = base.clone().lerp(tip, 0.4 + 0.6 * (j / nc) + R() * 0.1).add(v.set((R() - 0.5) * 0.45, 0.05 + R() * 0.3, (R() - 0.5) * 0.45));
        cards.push([p, 0.75 + R() * 0.55 + (1 - t) * 0.4, R() * 6.28, 0.45 + 0.55 * t * (0.7 + R() * 0.3)]);
      }
    }
    const top = pts[6];
    for (let j = 0; j < 6; j++) cards.push([top.clone().add(v.set((R() - 0.5) * 1.2, R() * 0.5 - 0.2, (R() - 0.5) * 1.2)), 1.0 + R() * 0.6, R() * 6.28, 0.95]);
  }
  const bark = new THREE.MeshStandardMaterial({ map: barkTex(), roughness: 1, color: 0xa39486 });
  const trunk = new THREE.Mesh(merge(parts), bark); trunk.castShadow = !mobile; trunk.receiveShadow = !mobile; g.add(trunk);
  addCards(g, cards, needleTex(), time, 0.1, false, R);
}

// 귤나무(12월 제주 = 귤 따는 철): 짧은 줄기가 3~4갈래로 갈라지고 둥근 잎 덩어리가 땅 가까이까지, 겉에 주황 귤
// list = [[x, z, 키], ...]
export function buildCitrus(g, list, R, world, mobile, addCards, time) {
  const parts = [], cards = [], fruit = [], v = new THREE.Vector3(), u = new THREE.Vector3();
  const sphere = () => { const z = R() * 2 - 1, a = R() * 6.28, s = Math.sqrt(1 - z * z); return u.set(Math.cos(a) * s, z, Math.sin(a) * s); };
  for (const [tx, tz, ht] of list) {
    const cr = ht * 0.5, cy = ht * 0.55, ry = ht * 0.42, r0 = 0.07 + ht * 0.012;
    const fork = new THREE.Vector3(tx + (R() - 0.5) * 0.15, ht * 0.2, tz + (R() - 0.5) * 0.15);
    tubeInto(parts, [new THREE.Vector3(tx, 0, tz), new THREE.Vector3(tx + (R() - 0.5) * 0.06, ht * 0.1, tz + (R() - 0.5) * 0.06), fork], r0, r0 * 0.85, 7);
    for (let l = 0, nl = 3 + ((R() * 2) | 0); l < nl; l++) {
      const a = l * 6.28 / nl + R() * 0.6, tip = new THREE.Vector3(tx + Math.cos(a) * cr * 0.55, cy + R() * ht * 0.2, tz + Math.sin(a) * cr * 0.55);
      tubeInto(parts, [fork, fork.clone().lerp(tip, 0.5).add(v.set(0, 0.1, 0)), tip], r0 * 0.65, r0 * 0.2, 6);
    }
    for (let j = 0, nc = mobile ? 80 : 170; j < nc; j++) {
      const d = sphere(), rr = Math.pow(R(), 0.3);           // 대부분 겉껍질 가까이
      const p = new THREE.Vector3(tx + d.x * cr * rr, Math.max(0.4 + R() * 0.15, cy + d.y * ry * rr), tz + d.z * cr * rr);
      const top = (p.y - (cy - ry)) / (2 * ry);
      cards.push([p, 0.34 + R() * 0.24, R() * 6.28, (0.5 + 0.5 * top) * (0.7 + 0.3 * rr)]);
    }
    for (let k = 0, nf = mobile ? 16 : 34; k < nf; k++) {
      const d = sphere(); if (d.y > 0.85) continue;
      fruit.push(new THREE.Vector3(tx + d.x * cr * 0.93, Math.max(0.45, cy + d.y * ry * 0.93), tz + d.z * cr * 0.93));
    }
    if (world) world.add(tx - 0.3, tx + 0.3, tz - 0.3, tz + 0.3, -1, 4, 'tree');
  }
  const bark = new THREE.MeshStandardMaterial({ map: barkTex(), roughness: 1, color: 0xc2b8aa });
  const trunk = new THREE.Mesh(merge(parts), bark); trunk.castShadow = !mobile; trunk.receiveShadow = !mobile; g.add(trunk);
  addCards(g, cards, leafTex(), time, 0.06, false, R);
  const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf08a1e, roughness: 0.45 }), fruit.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  fruit.forEach((p, i) => fm.setMatrixAt(i, m4.compose(p, q, v.set(1, 0.9 + R() * 0.15, 1))));
  fm.castShadow = !mobile; g.add(fm);
}
