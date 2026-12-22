// 집 뼈대 — 1층 벽돌 덩어리, 2층 벽(창문·문 구멍), 바닥·천장, 문, 방 이름표
import * as THREE from '../../vendor/three.module.min.js';
import * as TX from './textures.js';
import { pbr, worldUV } from './pbr.js';

const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o));
export function texMat(fn, w, h, tile, extra = {}) {
  const t = fn([1, 1]).clone(); t.needsUpdate = true;
  const tl = t.userData.tile || tile; // 사진 재질은 사진이 덮는 실제 크기로
  t.repeat.set(w / tl[0], h / tl[1]);
  return M(Object.assign({ map: t }, extra));
}
export function box(w, h, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; }

export function buildHouse(scene, world, H, unlocked) {
  const g = new THREE.Group(); g.name = 'house'; scene.add(g);
  const fy = H.floorY, wh = H.wallH, f = H.footprint;
  const W = f.x1 - f.x0, D = f.z1 - f.z0;
  const plaster = M({ color: 0xded3bd });
  const walls = []; // 카메라 막힘 검사용

  // 1층: 벽돌 덩어리(아래층은 다른 집이라 들어가지 않음)
  const real = pbr('brick'), con = pbr('concrete');   // 실사 벽돌·시멘트(없으면 예전 그림)
  const brickSide = (w) => real || texMat(TX.brick, w, fy, [0.8, 0.5]);
  const first = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, fy, D + 0.2),
    [brickSide(D), brickSide(D), M({ color: 0x9a948a }), M({ color: 0x9a948a }), brickSide(W), brickSide(W)]);
  first.position.set(f.x0 + W / 2, fy / 2, f.z0 + D / 2); first.receiveShadow = true; g.add(real ? worldUV(first, 'brick') : first);
  walls.push(first);
  world.add(f.x0 - 0.1, f.x1 + 0.1, f.z0 - 0.1, f.z1 + 0.1, -1, fy - 0.1, 'first');
  // 1층 앞 창문·철문·우편함(영상 0-3, 1-7)
  const dark = M({ color: 0x2c2a28, roughness: 0.5, metalness: 0.4 });
  const glass1 = M({ color: 0x5d6b70, roughness: 0.2, metalness: 0.3 });
  [[1.2, 1.5], [3.0, 1.5]].forEach(([x, y]) => { const w = box(1.2, 1.0, 0.05, glass1); w.position.set(x, y, f.z1 + 0.11); g.add(w); });
  const iron = box(0.9, 2.0, 0.06, dark); iron.position.set(4.7, 1.0, f.z1 + 0.12); g.add(iron);
  for (let i = 0; i < 3; i++) { const mb = box(0.22, 0.16, 0.12, M({ color: 0x8c8c86, metalness: 0.5, roughness: 0.4 })); mb.position.set(3.95 + i * 0.25, 1.35, f.z1 + 0.16); g.add(mb); }
  const canopy = box(1.6, 0.12, 0.9, con || texMat(TX.concrete, 1.6, 0.9, [1, 1])); canopy.position.set(4.6, 2.35, f.z1 + 0.5); g.add(con ? worldUV(canopy, 'concrete') : canopy);

  // 2층 바닥·천장
  const floor2 = new THREE.Mesh(new THREE.PlaneGeometry(W, D), texMat(TX.vinylFloor, W, D, [1.2, 1.2]));
  floor2.rotation.x = -Math.PI / 2; floor2.position.set(f.x0 + W / 2, fy + 0.002, f.z0 + D / 2); floor2.receiveShadow = true; g.add(floor2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M({ color: 0xf4f0e8 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(f.x0 + W / 2, fy + wh, f.z0 + D / 2); g.add(ceil);
  // 거실·복도 천장등 — 빛이 없으면 벽이 땅빛(갈색)만 받아 진갈색으로 보임. 밤에는 main.js 가 낮춤
  const hall = new THREE.PointLight(0xfff1e0, 1.5, 4.4, 1.4); hall.position.set(f.x0 + 2.2, fy + wh - 0.35, f.z0 + 5.0); g.add(hall);
  // 지붕(콘크리트 평지붕 + 난간벽)
  const roof = box(W + 0.4, 0.25, D + 0.4, con || texMat(TX.concrete, W, D, [2, 2])); roof.position.set(f.x0 + W / 2, fy + wh + 0.14, f.z0 + D / 2); g.add(con ? worldUV(roof, 'concrete') : roof);
  const band = box(W + 0.44, 0.14, D + 0.44, M({ color: 0xcfc9bd })); band.position.set(f.x0 + W / 2, fy - 0.08, f.z0 + D / 2); g.add(band);

  // 2층 벽 (구멍 = 창문·문)
  for (const wd of H.walls) {
    const len = Math.hypot(wd.x2 - wd.x1, wd.z2 - wd.z1);
    const horiz = wd.z1 === wd.z2;
    const t = wd.ext ? 0.2 : 0.1;
    const start = horiz ? wd.x1 : wd.z1;
    const holes = [...(wd.holes || [])].sort((a, b) => a.from - b.from);
    const pieces = []; let cur = start;
    for (const h of holes) { if (h.from > cur) pieces.push([cur, h.from, 0, wh]); if (h.y0 > 0) pieces.push([h.from, h.to, 0, h.y0]); if (h.y1 < wh) pieces.push([h.from, h.to, h.y1, wh]); cur = h.to; }
    if (cur < start + len) pieces.push([cur, start + len, 0, wh]);
    for (const [a, b, y0, y1] of pieces) {
      const L = b - a, Hh = y1 - y0;
      let mat = texMat(TX.oldWall, L, Hh, [1.3, 1.05]);
      if (wd.ext) {
        const plaster = mat;
        const br = real || texMat(TX.brick, L, Hh, [0.8, 0.5]);
        mat = horiz ? [plaster, plaster, plaster, plaster, wd.z1 === 0 ? plaster : br, wd.z1 === 0 ? br : plaster]
          : [wd.x1 === 0 ? plaster : br, wd.x1 === 0 ? br : plaster, plaster, plaster, plaster, plaster];
      }
      const m = new THREE.Mesh(horiz ? new THREE.BoxGeometry(L, Hh, t) : new THREE.BoxGeometry(t, Hh, L), mat);
      m.castShadow = m.receiveShadow = true;
      const c = (a + b) / 2, yc = fy + (y0 + y1) / 2;
      if (horiz) m.position.set(c, yc, wd.z1); else m.position.set(wd.x1, yc, c);
      if (wd.ext && real) {   // 바깥 면과 집 모서리 끝면만 벽돌(안쪽 옛 벽지는 그대로)
        const fs = [horiz ? (wd.z1 === 0 ? 5 : 4) : (wd.x1 === 0 ? 1 : 0)];
        if (a === start) fs.push(horiz ? 1 : 5);
        if (b === start + len) fs.push(horiz ? 0 : 4);
        fs.forEach(i => { mat[i] = real; }); worldUV(m, 'brick', fs);
      }
      g.add(m); walls.push(m);
      if (y0 === 0 || y1 - y0 > 0.5) { // 걷는 높이를 막는 조각만 부딪힘
        if (horiz) world.add(a, b, wd.z1 - t / 2, wd.z1 + t / 2, fy, fy + wh, 'wall');
        else world.add(wd.x1 - t / 2, wd.x1 + t / 2, a, b, fy, fy + wh, 'wall');
      }
    }
    for (const h of holes) {
      if (h.win) addWindow(g, wd, h, horiz, fy, t);
      if (h.door) addDoor(g, world, wd, h, horiz, fy, unlocked.has(h.door) || h.door === 'entrance' || h.door === 'living');
    }
  }

  // 방 이름표
  for (const [id, s] of Object.entries(H.slots)) {
    if (!s.door) continue;
    const open = unlocked.has(id);
    const txt = open ? [s.name, unlocked.label(id)] : [s.name, '다음 편에서 열려요'];
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.labelTexture(txt, open ? {} : { ink: '#6f6a62', sub: '#8a857c' }), depthTest: true, depthWrite: false, transparent: true }));
    spr.scale.set(0.6, 0.19, 1);
    const mid = (s.door.from + s.door.to) / 2;
    if (s.door.wall === 'south') spr.position.set(mid, fy + 2.16, s.z + s.d + 0.12);
    else spr.position.set(s.x - 0.12, fy + 2.16, mid);
    // 바로 앞(1m 안)에서는 흐려짐 — 화면 위 '소리 끔' 단추와 겹치지 않게
    spr.onBeforeRender = (r, sc, cam) => { spr.material.opacity = Math.max(0, Math.min(1, (cam.position.distanceTo(spr.position) - 1.0) / 0.6)); };
    spr.userData.slot = id; g.add(spr);
  }
  return { group: g, walls, hall };
}

function addWindow(g, wd, h, horiz, fy, t) {
  const frame = new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xdfeee8, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false });
  const L = h.to - h.from, Hh = h.y1 - h.y0, c = (h.from + h.to) / 2, yc = fy + (h.y0 + h.y1) / 2;
  const grp = new THREE.Group();
  const bar = (w, hh, x, y) => { const m = box(w, hh, t + 0.02, frame); m.position.set(x, y, 0); grp.add(m); };
  bar(L, 0.06, 0, Hh / 2 - 0.03); bar(L, 0.06, 0, -Hh / 2 + 0.03); bar(0.06, Hh, -L / 2 + 0.03, 0); bar(0.06, Hh, L / 2 - 0.03, 0);
  bar(0.05, Hh, 0, 0); // 2짝 미닫이 가운데
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.1, Hh - 0.1), glass); grp.add(pane);
  const sill = box(L + 0.1, 0.04, t + 0.1, frame); sill.position.set(0, -Hh / 2 - 0.02, 0); grp.add(sill);
  if (horiz) grp.position.set(c, yc, wd.z1); else { grp.position.set(wd.x1, yc, c); grp.rotation.y = Math.PI / 2; }
  grp.userData.window = h.win; g.add(grp);
}

function addDoor(g, world, wd, h, horiz, fy, open) {
  const L = h.to - h.from, c = (h.from + h.to) / 2, hh = h.y1 - h.y0;
  const isEntrance = h.door === 'entrance';
  const leafMat = new THREE.MeshStandardMaterial({ color: isEntrance ? 0x6b4a33 : 0xb79f80, roughness: 0.7 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 0.7 });
  const fr = new THREE.Group();
  const jamb = (w, hgt, x, y) => { const m = box(w, hgt, 0.16, frameMat); m.position.set(x, y, 0); fr.add(m); };
  jamb(0.05, hh, -L / 2, hh / 2); jamb(0.05, hh, L / 2, hh / 2); jamb(L + 0.05, 0.05, 0, hh);
  if (horiz) fr.position.set(c, fy, wd.z1); else { fr.position.set(wd.x1, fy, c); fr.rotation.y = Math.PI / 2; }
  g.add(fr);
  if (h.door === 'living') return;
  const leaf = box(L - 0.04, hh - 0.03, 0.04, leafMat);
  // 은색 레버 손잡이(둥근 받침 + 가로 손잡이) — 반사할 주변 그림이 없어 금속도는 낮춤(높으면 검게 보임)
  const steel = new THREE.MeshStandardMaterial({ color: 0xd9d6cf, metalness: 0.35, roughness: 0.35 });
  const knob = new THREE.Group(); knob.position.set(L / 2 - 0.12, -0.05, 0); leaf.add(knob);
  [1, -1].forEach(sd => {
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 20), steel); rose.rotation.x = Math.PI / 2; rose.position.z = sd * 0.026; knob.add(rose);
    const lever = box(0.11, 0.016, 0.016, steel); lever.position.set(-0.045, 0, sd * 0.06); knob.add(lever);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 10), steel); neck.rotation.x = Math.PI / 2; neck.position.z = sd * 0.042; knob.add(neck);
  });
  if (isEntrance) { const lock = box(0.07, 0.16, 0.05, new THREE.MeshStandardMaterial({ color: 0x1d1d1d })); lock.position.set(L / 2 - 0.12, 0.12, 0.03); leaf.add(lock); }
  const pivot = new THREE.Group(); leaf.position.set(L / 2 - 0.02, (hh - 0.03) / 2, 0); pivot.add(leaf);
  pivot.position.set(-L / 2, 0, 0); fr.add(pivot);
  if (open) pivot.rotation.y = isEntrance ? 1.75 : -1.6;
  else if (horiz) world.add(h.from, h.to, wd.z1 - 0.06, wd.z1 + 0.06, fy, fy + 2.4, 'door:' + h.door);
  else world.add(wd.x1 - 0.06, wd.x1 + 0.06, h.from, h.to, fy, fy + 2.4, 'door:' + h.door);
}
