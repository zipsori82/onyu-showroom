// 한 편의 방 — 방 자료(rooms/<편>.json)를 집의 공간 칸(slot)에 얹는다. 꾸미기 단계마다 벽지·물건이 바뀐다
import * as THREE from '../../vendor/three.module.min.js';
import * as TX from './textures.js';
import { TYPES } from './furniture.js';

// 벽 한 면을 구멍(창·문) 뚫린 판으로. u = 벽을 따라 잰 거리, v = 바닥에서 높이
function wallShape(len, h, holes) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, h); s.lineTo(0, h); s.lineTo(0, 0);
  for (const o of holes) {
    const p = new THREE.Path(); p.moveTo(o.a, o.y0 + 0.001); p.lineTo(o.a, o.y1); p.lineTo(o.b, o.y1); p.lineTo(o.b, o.y0 + 0.001); p.lineTo(o.a, o.y0 + 0.001);
    s.holes.push(p);
  }
  return new THREE.ShapeGeometry(s);
}

// shell = false: 앞 편이 이미 같은 칸에 벽·등을 만들었으면 물건만 더한다(같은 방을 이어 꾸미는 편)
export function buildRoom(scene, world, H, room, slot, shell = true) {
  const g = new THREE.Group(); g.name = 'room:' + room.id;
  g.position.set(slot.x, H.floorY, slot.z); scene.add(g);
  const W = slot.w, D = slot.d, wh = H.wallH, f = H.footprint;
  // 벽 두께 반 + 조금: 바깥벽 0.2, 안벽 0.1
  const offOf = (isExt) => (isExt ? 0.1 : 0.05) + 0.004;
  const oN = offOf(slot.z <= f.z0), oS = offOf(slot.z + D >= f.z1), oW = offOf(slot.x <= f.x0), oE = offOf(slot.x + W >= f.x1), off = oE;
  const win = room.window, dr = slot.door ? { a: slot.door.from - slot.x, b: slot.door.to - slot.x } : null;

  // 벽지 판 4장(북=창문 벽, 남=방문 벽, 서, 동). 옛 벽지 ↔ 새 크림 벽지를 단계에 따라 바꾼다
  const oldT = TX.oldWall([1, 1]).clone(), newT = TX.creamWall([1, 1]).clone();
  [oldT, newT].forEach(t => { const tl = t.userData.tile || [1, 1]; t.repeat.set(1 / tl[0], 1 / tl[1]); t.needsUpdate = true; });
  const wallMat = new THREE.MeshStandardMaterial({ map: oldT, roughness: 0.95, color: 0xfff8ee });
  const sides = [
    { len: W, holes: win ? [{ a: win.from, b: win.to, y0: win.y0, y1: win.y1 }] : [], pos: [0, 0, oN], ry: 0 },
    { len: W, holes: dr ? [{ a: W - dr.b, b: W - dr.a, y0: 0, y1: 2.05 }] : [], pos: [W, 0, D - oS], ry: Math.PI },
    { len: D, holes: [], pos: [oW, 0, D], ry: Math.PI / 2 },
    { len: D, holes: [], pos: [W - oE, 0, 0], ry: -Math.PI / 2 }
  ];
  if (shell) for (const s of sides) {
    const m = new THREE.Mesh(wallShape(s.len, wh, s.holes), wallMat);
    m.position.set(...s.pos); m.rotation.y = s.ry; m.receiveShadow = true; g.add(m);
  }
  // 걸레받이·천장 몰딩(영상 속 갈색 몰딩)
  const trim = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.7 });
  const strip = (w, d, x, y, z, hh) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), trim); m.position.set(x, y, z); g.add(m); };
  if (shell) [[W / 2, 0.06, W, 0.012], [W / 2, D - 0.06, W, 0.012]].forEach(([x, z, w, d]) => { strip(w, d, x, 0.04, z, 0.08); strip(w, 0.02, x, wh - 0.02, z, 0.04); });
  if (shell) [[0.06, D / 2], [W - 0.06, D / 2]].forEach(([x, z]) => { strip(0.012, D, x, 0.04, z, 0.08); strip(0.02, D, x, wh - 0.02, z, 0.04); });

  // 천장 사각 형광등(영상 2-1) + 실제 빛
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 1.2 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.55), panelMat); panel.position.set(W / 2, wh - 0.03, D / 2); if (shell) g.add(panel);
  const ceilLight = new THREE.PointLight(0xf2f5ff, 2.2, 7, 1.4); ceilLight.position.set(W / 2, wh - 0.25, D / 2); if (shell) g.add(ceilLight);
  // 창으로 들어오는 낮빛(영상 4-A 처럼 방이 따뜻하게 밝음) — 밤에는 끔
  const winLight = new THREE.PointLight(0xfff1dc, 1.6, 5, 1.3);
  if (win) { winLight.position.set((win.from + win.to) / 2, (win.y0 + win.y1) / 2, 0.55); if (shell) g.add(winLight); }

  // 형광등 스위치(방문 옆 흰 스위치)
  let switchMesh = null;
  if (shell && room.switch) {
    switchMesh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.08), new THREE.MeshStandardMaterial({ color: 0xfafaf6, roughness: 0.4 }));
    switchMesh.position.set(W - off - 0.01, room.switch.y, room.switch.z); switchMesh.userData.ceilSwitch = true; g.add(switchMesh);
  }

  // 물건들
  const nightstand = room.items.find(i => i.type === 'nightstand');
  const ctx = { tableH: nightstand ? nightstand.h : 0.45, rodH: (room.items.find(i => i.type === 'curtain') || {}).rodY || 2.1 };
  const things = [];
  for (const it of room.items) {
    const make = TYPES[it.type]; if (!make) { console.warn('모르는 물건 종류', it.type); continue; }
    const r = make(it, ctx);
    const holder = new THREE.Group(); holder.add(r.g);
    holder.position.set(it.x || 0, 0, it.z || 0);
    if (it.rot) { r.g.position.set(-(it.w || 0) / 2, 0, -(it.d || 0) / 2); holder.position.x += (it.w || 0) / 2; holder.position.z += (it.d || 0) / 2; holder.rotation.y = -it.rot * Math.PI / 180; }
    g.add(holder);
    let hit = null;
    if (r.hit) { const [a, b, c, d, h] = r.hit; hit = world.add(slot.x + (it.x || 0) + a, slot.x + (it.x || 0) + b, slot.z + (it.z || 0) + c, slot.z + (it.z || 0) + d, H.floorY, H.floorY + h, 'item:' + it.id); }
    let pin = null;
    if (r.pin && it.product !== undefined) {
      pin = new THREE.Vector3(...r.pin).add(holder.position).add(g.position);
    }
    things.push({ it, holder, r, hit, pin });
  }
  // 벽지 상품 핀(창문 옆 벽)
  const pins = things.filter(t => t.pin).map(t => ({ id: t.it.id, product: t.it.product, from: t.it.from, pos: t.pin }));
  if (room.wallpaper) pins.push({ id: 'wallpaper', product: room.wallpaper.product, from: room.wallpaper.from, pos: new THREE.Vector3(slot.x + W - 0.15, H.floorY + 1.6, slot.z + 0.9) });

  const lampThing = things.find(t => t.it.type === 'lamp');
  const curtain = things.find(t => t.it.type === 'curtain');
  const state = { stage: 0, night: false, lampOn: false, ceilOn: true };

  function setLights(ceilOn, lampOn) {
    state.ceilOn = ceilOn; state.lampOn = lampOn;
    ceilLight.intensity = ceilOn ? 2.2 : 0; winLight.intensity = state.night ? 0 : 1.6; panelMat.emissiveIntensity = ceilOn ? 1.2 : 0.02;
    if (lampThing && lampThing.r.g.userData.setOn) lampThing.r.g.userData.setOn(lampOn && lampThing.holder.visible);
  }
  function setStage(i) {
    i = Math.max(0, Math.min(room.stages.length - 1, i)); state.stage = i;
    const st = room.stages[i];
    for (const t of things) {
      const vis = (t.it.from || 0) <= i && (t.it.until === undefined || i < t.it.until);
      t.holder.visible = vis; if (t.hit) t.hit.on = vis;
    }
    if (room.wallpaper) { const nw = i >= room.wallpaper.from; wallMat.map = nw ? newT : oldT; wallMat.color.setRGB(...(nw ? [1.3, 1.35, 1.42] : [1, 0.97, 0.93])); wallMat.needsUpdate = true; } // 새 벽지 사진(평균 황갈색)을 영상 속 크림색으로
    state.night = !!st.night;
    setLights(!st.night, !!st.night);
    return st;
  }

  const props = things.filter(t => t.it.product !== undefined).map(t => t.holder); // 누르면 상품 카드
  const api = {
    group: g, room, slot, pins, props, switchMesh, state, setStage, setLights,
    lampSwitch: lampThing ? lampThing.r.g : null,
    hasCurtain: () => curtain && curtain.holder.visible,
    tick(t, wind) { if (curtain && curtain.holder.visible) curtain.r.g.userData.tick(t, wind); }
  };
  for (const t of things) if (t.it.product !== undefined) t.holder.userData = { product: t.it.product, room: api };
  return api;
}

// 다음 편 자리 — 점선처럼 보이는 옅은 상자 + 이름표 (집 전체 좌표)
export function buildGhosts(scene, H, upcoming) {
  const g = new THREE.Group(); g.name = 'ghosts'; scene.add(g);
  for (const u of upcoming || []) {
    const q = u.ghost; if (!q) continue;
    const w = q.x1 - q.x0, d = q.z1 - q.z0, h = Math.max(0.02, q.h);
    const geo = new THREE.BoxGeometry(w, h, d);
    const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe0703a, transparent: true, opacity: 0.04, depthWrite: false }));
    // 점선은 옅게(방을 사진처럼 볼 때 눈에 덜 띄게)
    const line = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineDashedMaterial({ color: 0xe0703a, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.35, depthWrite: false }));
    line.computeLineDistances();
    [fill, line].forEach(m => { m.position.set(q.x0 + w / 2, H.floorY + h / 2 + 0.005, q.z0 + d / 2); g.add(m); });
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.labelTexture([q.label, '다음 편에서 채워져요'], { ink: '#a8532b', sub: '#7a6f62' }), transparent: true, depthWrite: false }));
    spr.scale.set(0.5, 0.16, 1); spr.position.set(q.x0 + w / 2, H.floorY + h + 0.25, q.z0 + d / 2); g.add(spr);
    // 바로 옆(1.6m 안)에서는 흐려져 사라짐 — 1인칭 시작 화면에 큰 안내판이 떠 있지 않게
    spr.onBeforeRender = (r, s, cam) => { spr.material.opacity = Math.max(0, Math.min(1, (cam.position.distanceTo(spr.position) - 1.6) / 0.8)); };
  }
  return g;
}
