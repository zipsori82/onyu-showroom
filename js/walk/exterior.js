// 집 바깥 — 마당·골목·현무암 돌담·소나무 숲, 외부 콘크리트 계단(양쪽 철제 난간)과 2층 발판
import * as THREE from '../../vendor/three.module.min.js';
import * as TX from './textures.js';
import { texMat, box } from './house.js';
import { buildNature } from './nature.js';
import { stoneWalls } from './stones.js';
import { asphaltTex } from './nature-tex.js';
import { pbr, worldUV, yardMesh } from './pbr.js';

const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9 }, o));

export function buildExterior(scene, world, H, mobile) {
  const g = new THREE.Group(); g.name = 'exterior'; scene.add(g);
  const fy = H.floorY;

  // 땅: 풀 사이로 보이는 흙빛 땅(풀잎은 nature.js) + 골목 시멘트
  // 둥근 땅(네모 땅은 먼 숲 띠 밖으로 모서리가 칼처럼 잘려 보였음) — 숲 띠보다 넓게
  const ground = new THREE.Mesh(new THREE.CircleGeometry(64, 72), texMat(TX.grass, 128, 128, [3, 3], { color: 0xc4cca4 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(8, -0.01, 4.6); ground.receiveShadow = true; g.add(ground);
  const real = pbr('concrete'), f = H.footprint, wuv = (m) => real ? worldUV(m, 'concrete') : m;   // 실사 시멘트(없으면 예전 그림)
  if (real) g.add(yardMesh(-1.5, 12.5, 6.8, 13.8, [[f.x0, f.x1, f.z0, f.z1], [H.stair.x0, H.stair.x1, H.stair.z0, H.stair.z1], [-3, 10.6, 13.7, 14.1]]));
  else {
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), texMat(TX.concrete, 14, 7, [2, 2]));
    yard.rotation.x = -Math.PI / 2; yard.position.set(5.5, 0.005, 10.3); yard.receiveShadow = true; g.add(yard);
  }
  const at = asphaltTex(); at.repeat.set(16, 1);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(80, 4), M({ map: at, roughness: 0.95 }));
  street.rotation.x = -Math.PI / 2; street.position.set(5, 0.004, 15.6); street.receiveShadow = true; g.add(street);

  // 제주 현무암 돌담(마당 앞, 가운데 대문 자리 열림)
  const segs = [];
  const wallSeg = (x0, x1, z) => { segs.push([x0, z, x1, z, 1.1]); world.add(x0, x1, z - 0.2, z + 0.2, -1, 1.2, 'fence'); };
  wallSeg(-3, 10.6, 13.9); wallSeg(13.4, 18, 13.9);
  const sideSeg = (x, z0, z1) => { segs.push([x, z0, x, z1, 1.1]); world.add(x - 0.2, x + 0.2, z0, z1, -1, 1.2, 'fence'); };
  sideSeg(-3, -6, 13.9); sideSeg(18, -6, 13.9);
  g.userData.lod = stoneWalls(g, segs, mobile);
  world.add(-6, 22, -8.6, -8.2, -1, 9, 'edge'); world.add(-6, 22, 17.4, 17.8, -1, 9, 'edge');
  world.add(-6.4, -6, -8.6, 17.8, -1, 9, 'edge'); world.add(22, 22.4, -8.6, 17.8, -1, 9, 'edge');

  // 외부 계단: 한 줄 곧은 콘크리트 계단 + 양쪽 철제 난간 (영상 1-8)
  const s = H.stair, l = H.landing, steps = 16, run = (s.x1 - s.x0) / steps, rise = fy / steps;
  const cmat = real || texMat(TX.concrete, 1, 1, [0.8, 0.8]);
  for (let i = 0; i < steps; i++) {
    const top = fy - i * rise; // 위에서부터
    const st = box(run + 0.01, top, s.z1 - s.z0, cmat);
    st.position.set(s.x0 + run * (i + 0.5), top / 2, (s.z0 + s.z1) / 2); g.add(wuv(st));
  }
  const land = box(l.x1 - l.x0, 0.2, l.z1 - l.z0, cmat); land.position.set((l.x0 + l.x1) / 2, fy - 0.1, (l.z0 + l.z1) / 2); g.add(wuv(land));
  const post = box(0.25, fy - 0.2, 0.25, cmat); post.position.set(l.x0 + 0.15, (fy - 0.2) / 2, l.z1 - 0.15); g.add(wuv(post));
  // 계단 밑은 계단 높이 계산(groundAt)이 막으므로 따로 상자를 두지 않는다(두면 첫 칸에서 걸림)

  // 난간(진회색 쇠)
  const steel = M({ color: 0x3b3d3f, roughness: 0.45, metalness: 0.7 });
  const rail = (x0, y0, x1, y1, z) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 8), steel);
    r.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); r.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2; g.add(r);
  };
  for (const z of [s.z0 + 0.04, s.z1 - 0.04]) {
    rail(s.x1, 0.95, s.x0, fy + 0.95, z); rail(s.x1, 0.45, s.x0, fy + 0.45, z);
    for (let x = s.x0; x <= s.x1 + 0.01; x += (s.x1 - s.x0) / 6) {
      const yb = fy * (s.x1 - x) / (s.x1 - s.x0);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), steel); p.position.set(x, yb + 0.475, z); g.add(p);
    }
    world.add(s.x0, s.x1, z - 0.05, z + 0.05, -1, 9, 'rail');
  }
  // 2층 발판 난간
  rail(l.x0, fy + 0.95, s.x0, fy + 0.95, l.z1 - 0.04); rail(l.x0 + 0.03, fy + 0.95, l.x0 + 0.03, fy + 0.95, l.z1);
  const lrail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const r = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), steel); r.position.set((x0 + x1) / 2, fy + 0.95, (z0 + z1) / 2); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(r);
    for (let k = 0; k <= 4; k++) { const t = k / 4; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 6), steel); p.position.set(x0 + (x1 - x0) * t, fy + 0.475, z0 + (z1 - z0) * t); g.add(p); }
  };
  lrail(l.x0 + 0.03, l.z0, l.x0 + 0.03, l.z1 - 0.03); lrail(l.x0 + 0.03, l.z1 - 0.03, s.x0, l.z1 - 0.03);
  world.add(l.x0 - 0.05, l.x0 + 0.08, l.z0, l.z1, fy - 0.5, fy + 2, 'rail');
  world.add(l.x0, s.x0, l.z1 - 0.08, l.z1 + 0.05, fy - 0.5, fy + 2, 'rail');
  // 2층 현관 등
  const lampBox = box(0.18, 0.12, 0.12, M({ color: 0xf3efe6, emissive: 0xffe2a8, emissiveIntensity: 0.4 }));
  lampBox.position.set(5.0, fy + 2.3, H.footprint.z1 + 0.16); g.add(lampBox);

  // 먼 숲 — 곰솔 숲 실루엣을 두 겹으로 둘러 깊이를 냄(사진 띠는 이음매·반복이 보여 뺌). 안개 색으로 멀수록 흐리게
  const forest = (seed, col, top) => {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 512; const x = c.getContext('2d');
    let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.fillStyle = col;
    // 숲 덩어리: 위 가장자리만 나무 머리처럼 울퉁불퉁하고 아래는 꽉 찬 덩어리(멀리 보이는 숲은 줄기 사이가 안 보임)
    const ph = [R() * 9, R() * 9, R() * 9];
    const ridge = (px) => 512 * (1 - top * (0.62 + 0.2 * Math.sin(px / 4096 * Math.PI * 2 * 3 + ph[0]) + 0.1 * Math.sin(px / 4096 * Math.PI * 2 * 11 + ph[1])));
    x.beginPath(); x.moveTo(0, 512);
    for (let px = 0; px <= 4096; px += 8) x.lineTo(px, ridge(px));
    x.lineTo(4096, 512); x.fill();
    for (let i = 0; i < 900; i++) {                     // 가장자리 나무 머리: 둥근 곰솔 머리와 뾰족한 삼나무 머리를 섞음
      const px = R() * 4096, y = ridge(px) + R() * 30, w = 14 + R() * 34, cone = R() < 0.35;
      for (const dx of [-4096, 0, 4096]) {
        x.beginPath();
        if (cone) { x.moveTo(px + dx - w * 0.6, y + w); x.lineTo(px + dx, y - w * 1.6); x.lineTo(px + dx + w * 0.6, y + w); x.closePath(); }
        else x.ellipse(px + dx, y, w, w * (0.4 + R() * 0.3), 0, 0, 7);
        x.fill();
      }
    }
    // 잎 결: 밝고 어두운 잔점을 뿌려 종이를 오린 듯한 민짜를 없앰(이미 칠한 곳에만)
    x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 14000; i++) {
      const px = R() * 4096, py = R() * 512, l = R() < 0.5;
      x.fillStyle = l ? 'rgba(210,225,200,0.10)' : 'rgba(20,32,22,0.16)';
      x.beginPath(); x.ellipse(px, py, 3 + R() * 9, 2 + R() * 5, 0, 0, 7); x.fill();
    }
    // 아래쪽은 땅 안개로 옅게(멀리 있는 숲 밑동이 땅과 섞이게)
    const gr = x.createLinearGradient(0, 300, 0, 512); gr.addColorStop(0, 'rgba(220,222,216,0)'); gr.addColorStop(1, 'rgba(220,222,216,0.55)');
    x.fillStyle = gr; x.fillRect(0, 0, 4096, 512);
    x.globalCompositeOperation = 'source-over';
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
  };
  [[44, 10, 5, '#7d8f7c', 0.85], [34, 7, 9, '#5f735d', 0.75]].forEach(([rad, hh, sd, col, top]) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hh, 96, 1, true),
      new THREE.MeshBasicMaterial({ map: forest(sd, col, top), side: THREE.BackSide, transparent: true, alphaTest: 0.5, depthWrite: true }));
    ring.position.set(8, hh / 2 - 0.6, 4.6); g.add(ring);
  });
  {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 40, 0, 256); gr.addColorStop(0, '#a3aeb3'); gr.addColorStop(1, '#c3cac9'); x.fillStyle = gr;
    x.beginPath(); x.moveTo(0, 256);
    for (let px = 0; px <= 2048; px += 8) { const u = (px - 1024) / 1024; x.lineTo(px, 256 - 200 * Math.pow(Math.max(0, 1 - u * u), 1.6) * (1 + 0.03 * Math.sin(px * 0.05)) - 18); }
    x.lineTo(2048, 256); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const hall = new THREE.Mesh(new THREE.CylinderGeometry(58, 58, 30, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76),
      new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, alphaTest: 0.5, fog: false }));
    hall.position.set(8, 14, 4.6); hall.renderOrder = -1; g.add(hall);   // 한라산(멀리 푸르스름한 산)
  }
  // 화분(영상 0-3 대문 옆 화분)
  const potM = M({ color: 0x9a5b3c }), pots = [[6.4, 8.7], [6.85, 8.8], [3.4, 7.3]];
  pots.forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10), potM); p.position.set(x, 0.16, z); g.add(p); });
  // 잔디·곰솔·덤불(화분 잎 포함) — 바람에 흔들림
  const nat = buildNature(g, world, H, mobile, pots);
  g.userData.tick = (t) => nat.userData.tick(t);
  return g;
}
