// 온유네 집 걷기 — 집·바깥·방·온유·조작·소리를 한데 묶어 돌린다
// 주소 뒤 붙임말(room·go·at·view·stage·embed)은 README.md 에
import * as THREE from '../../vendor/three.module.min.js';
import * as TX from './textures.js';
import { World } from './physics.js';
import { buildHouse } from './house.js';
import { buildExterior } from './exterior.js';
import { buildRoom, buildGhosts } from './room.js';
import { Onyu } from './onyu.js';
import { Controls } from './controls.js';
import { placeCamera, forwardOf, yawFromDeg } from './camera.js';
import { Tour, angleDiff } from './tour.js';
import { Sound } from './audio.js';
import { makeUI, pinSprite } from './ui.js';
import { setupSky } from './sky.js';
import { setupPick } from './pick.js';

const Q = new URLSearchParams(location.search);
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
if (Q.get('embed')) document.body.classList.add('embed');

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !mobile; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(mobile ? 70 : 62, 1, 0.05, 140);

const setNight = setupSky(scene, mobile);

const ui = makeUI({ onView: (v) => setView(v), onStage: (d) => setStage(stageIdx + d), onGo: () => goRoom(), onSound: () => toggleSound(), onStart: (s) => start(s) });
const sound = new Sound();
let H, EP, room = null, stageIdx = 0, mode = Q.get('view') === 'fp' ? 'fp' : 'tp', started = false;
const p = { x: 0, z: 0, y: 0, bob: 0 }; let blockers = [], pins = [], windowViews = []; const rooms = [];
const onyu = new Onyu(scene); onyu.realShadow = !mobile; const tour = new Tour({ points: {}, links: [] });
const ctl = new Controls(canvas, document.getElementById('joy'));

async function boot() {
  [H, EP] = await Promise.all(['data/house.json', 'data/episodes.json'].map(u => fetch(u).then(r => r.json())));
  await TX.loadPhotos();
  const world = new World(H); tour.nav = H.nav;
  const eps = await Promise.all(EP.episodes.map(async e => ({ ...e, data: await fetch('data/' + e.room).then(r => r.json()) })));
  const bySlot = Object.fromEntries(eps.map(e => [e.data.slot, e]));
  const unlocked = { has: (id) => !!bySlot[id], label: (id) => bySlot[id] ? bySlot[id].data.label + ' 방' : '' };
  const house = buildHouse(scene, world, H, unlocked); blockers = house.walls.slice(); ctx.hall = house.hall;
  ctx.ext = buildExterior(scene, world, H, mobile);
  buildGhosts(scene, H, (EP.upcoming || []).filter(u => !EP.episodes.some(e => e.id === u.id)));
  // 창밖 = 영상 2-4 실제 소나무 사진
  const pines = TX.photo('pines');
  if (pines) for (const w of H.walls.flatMap(w => (w.holes || []).filter(h => h.win && w.z1 === 0).map(h => h))) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), new THREE.MeshBasicMaterial({ map: pines, fog: false }));
    m.position.set((w.from + w.to) / 2, H.floorY + 1.45, -1.3); scene.add(m); windowViews.push(m);
  }
  // 편마다 방 하나(docs/add-episode.md)
  const want = (Q.get('room') || EP.episodes[0].id).toUpperCase();
  const ep = eps.find(e => e.id.toUpperCase() === want) || eps[0];
  const built = new Set();
  for (const e of eps) {
    const r = buildRoom(scene, world, H, e.data, H.slots[e.data.slot], !built.has(e.data.slot)); built.add(e.data.slot);
    r.ep = e; rooms.push(r); if (e === ep) room = r;
    r.pins.forEach((pn, i) => { const s = pinSprite(pn.product + 1); s.position.copy(pn.pos); s.userData = { pin: pn, room: r }; scene.add(s); pins.push(s); });
    r.setStage(e === ep && Q.has('stage') ? +Q.get('stage') : r.room.stages.length - 2); // 기본 = 소품 다 채운 낮
  }
  world.house = H; ctx.world = world; window.__dbg = { p, tour, world, ctl, onyu, sound, camera, pins };
  await onyu.load();
  const at = Q.get('at') === 'room' && room ? room.slot.view : H.start;
  p.x = at.x; p.z = at.z; p.y = at === H.start ? 0 : H.floorY; ctl.yaw = yawFromDeg(at.yaw); onyu.heading = ctl.yaw + Math.PI;
  setView(mode); setStage(Q.has('stage') ? +Q.get('stage') : room.room.stages.length - 2); ui.ready();
  addEventListener('message', (e) => { if (e.data && e.data.type === 'onyu:goRoom') goRoom(); });
  requestAnimationFrame(loop);
}
const ctx = {}; const pinRay = new THREE.Raycaster(), pinDir = new THREE.Vector3();

function setView(v) { mode = v; ui.setView(v); onyu.visible = v === 'tp'; if (v === 'fp') ctl.pitch = Math.max(-0.5, Math.min(0.4, ctl.pitch)); }
function setStage(i) {
  if (!room) return; const n = room.room.stages.length; stageIdx = Math.max(0, Math.min(n - 1, i));
  const st = room.setStage(stageIdx); ui.setStage(room.room, stageIdx, room.ep.youtube);
  if (started) { if (st.night) sound.play('switch', { vol: 0.8 }); else if (stageIdx === 1) sound.play('window', { vol: 0.6 }); else if (stageIdx === 2) sound.play('blanket', { vol: 0.7 }); }
}
async function start(withSound) {
  started = true; ui.closeIntro();
  if (withSound) { await sound.setOn(true); ui.setSound(true); }
  if (Q.get('go')) goRoom();
  else if (p.y > 1.4) ui.hint('‹ › 로 방이 꾸며지는 순서를 넘겨 보세요', 3200);
  else ui.hint(mode === 'tp' ? '온유와 함께 계단을 올라가 보세요' : '앞으로 걸어 계단을 올라가 보세요', 3200);
}
async function toggleSound() { await sound.setOn(!sound.on); ui.setSound(sound.on); }
function goRoom() {
  if (!room) return;
  const goal = Object.entries(H.nav.points).reduce((b, [k, [x, z]]) => { const v = room.slot.view, d = Math.hypot(x - v.x, z - v.z); return d < b.d ? { k, d } : b; }, { k: null, d: 1e9 }).k;
  if (tour.start(p, goal, () => { ui.setGo('온유랑 방까지 걷기'); ui.hint(`${room.room.label} · ${room.room.space}`); turnTo = yawFromDeg(room.slot.view.yaw); })) {
    ui.setGo('걷는 중 · 누르면 멈춤'); ui.hint('온유가 방까지 걸어가요');
  }
  if (tour.active) $go.onclick = () => { tour.stop(); ui.setGo('온유랑 방까지 걷기'); $go.onclick = goRoom; };
}
const $go = document.getElementById('goRoom'); let turnTo = null;
ctl.onUserMove = () => { if (tour.active) { tour.stop(); ui.setGo('온유랑 방까지 걷기'); $go.onclick = goRoom; } turnTo = null; };

setupPick({ ctl, canvas, camera, pins, rooms, onyu, ui, sound, getRoom: () => room, isStarted: () => started });

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let last = performance.now(), stepAcc = 0;
const fwd = new THREE.Vector3();
function loop(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  const world = ctx.world;
  const ii = started ? ctl.intent() : { f: 0, s: 0 };
  const ox = p.x, oz = p.z; let speed = 0;
  // 느린 기계에서도 같은 빠르기로(잘게 나눠 움직임)
  const n = Math.max(1, Math.ceil(dt / 0.034)), sub = dt / n;
  for (let k = 0; k < n; k++) {
    let mx = 0, mz = 0; speed = 0;
    const st = tour.steer(p);
    if (st) { mx = st.x; mz = st.z; speed = 1.25; const want = Math.atan2(-st.x, -st.z); ctl.yaw += angleDiff(want, ctl.yaw) * Math.min(1, sub * 2.6); }
    else if (ii.f || ii.s) {
      const [fx, fz] = forwardOf(ctl.yaw); mx = fx * ii.f - fz * ii.s; mz = fz * ii.f + fx * ii.s;
      const l = Math.hypot(mx, mz); mx /= l; mz /= l; speed = (ii.run ? 2.3 : 1.35) * Math.min(1, Math.hypot(ii.f, ii.s));
    }
    if (turnTo !== null) { const d = angleDiff(turnTo, ctl.yaw); ctl.yaw += d * Math.min(1, sub * 3); if (Math.abs(d) < 0.01) turnTo = null; }
    world.move(p, mx * speed * sub, mz * speed * sub);
  }
  const dist = Math.hypot(p.x - ox, p.z - oz);
  const s = H.stair, onStairs = p.x >= s.x0 && p.x <= s.x1 && p.z >= s.z0 && p.z <= s.z1;
  if (dist > 0.0005) onyu.heading = Math.atan2(p.x - ox, p.z - oz);
  onyu.pos.set(p.x, p.y, p.z);
  const stepped = onyu.advance(dist, dt, onStairs);
  if (stepped) sound.step(onStairs ? 'stairs' : p.y < 1.4 ? 'outside' : 'inside');
  stepAcc += dist * 9; p.bob = mode === 'fp' ? Math.sin(stepAcc) * 0.018 * Math.min(1, speed) : 0;

  const slot = world.slotAt(p.x, p.z, p.y), inside = p.y > 1.4 && p.x > -0.1 && p.x < 5.7 && p.z > -0.1 && p.z < 6.9;
  ui.setWhere(slot ? H.slots[slot].name : onStairs ? '바깥 계단' : p.y > 1.4 ? '2층 계단참' : p.z > 13.6 ? '제주 골목' : '마당');
  const inRoom = room && slot === room.room.slot;
  sound.mix({ outdoor: inside ? 0.18 : 1, room: inside ? 1 : 0, wind: inRoom ? (room.hasCurtain() ? 0.8 : 0.35) : 0 });
  if (room) room.tick(now / 1000, inRoom ? 1 : 0.3);
  if (ctx.ext) ctx.ext.userData.tick(now / 1000);
  const night = room && room.state.night;
  setNight(night, inside); if (setNight.tick) setNight.tick(now / 1000); if (ctx.hall) ctx.hall.intensity = night ? 0.3 : 1.5;
  windowViews.forEach(m => { m.visible = inside; m.material.color.set(night ? 0x1e2430 : 0xffffff); });
  const lightLevel = night ? (room.state.lampOn && inRoom ? 0.62 : 0.35) : inside ? 0.96 : 1.04;
  pins.forEach(sp => {
    const pn = sp.userData.pin, rr = sp.userData.room, L = sp.position.distanceTo(camera.position);
    sp.visible = started && rr.state.stage >= (pn.from || 0) && L < 7;
    if (sp.visible) { pinRay.set(camera.position, pinDir.subVectors(sp.position, camera.position).normalize()); pinRay.far = L - 0.1; sp.visible = !pinRay.intersectObjects(blockers, false).length; } // 벽 뒤 핀은 숨김
  });

  placeCamera(camera, p, ctl, mode, blockers, dt);
  onyu.sun = !night && !inside; onyu.update(camera, lightLevel);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

boot().catch(e => { console.error(e); document.getElementById('loading').textContent = '집을 불러오지 못했어요: ' + e.message; });
