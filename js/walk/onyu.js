// 실사 온유 — Flow 로 만든 온유(캐릭터 고정·EP01 옷) 초록 배경 영상을 오려 낸 연속 그림(img/onyu/*.webp)을 카메라 쪽으로 세운 판에 보여 준다
// 3판: 카메라가 보는 각도에 따라 뒤·뒤 대각선·옆·앞 대각선·앞 걷기 그림을 고르고, 서 있을 때는 뒤·옆·앞 서기 그림(앞뒤로 오가며 재생)
// 그림 만들기: tools/make_onyu_flow_sprites.py — 걷기 묶음 하나 = 두 걸음(한 주기)
import * as THREE from '../../vendor/three.module.min.js';

const BODY = 1.70, CELL = 480 / 452;    // 온유 키 170cm, 칸 높이 / 칸 안 사람 키
const HEIGHT = BODY * CELL, FOOT = BODY * 14 / 452; // 판 높이, 칸 바닥에서 발바닥까지
const CYCLE = { stairs: 0.62 };         // 한 묶음(두 걸음)이 덮는 거리(m) — 평지 걷기는 1.3
const STEP = { stairs: 0.31 };          // 한 걸음 거리(발소리)
const WALKS = ['walk', 'walk_qback', 'walk_side', 'walk_qfront', 'walk_front'];

export class Onyu {
  constructor(scene, base = 'img/onyu/') {
    this.base = base; this.scene = scene;
    this.pos = new THREE.Vector3(); this.heading = 0; // heading = 걷는 방향(앞쪽 = (sin, cos))
    this.mode = 'idle'; this.frame = 0; this.sheets = {}; this.visible = true;
    this.moving = false; this.onStairs = false; this.flip = false;
    this.group = new THREE.Group(); this.group.name = 'onyu'; scene.add(this.group);
    // 발밑 그림자: 진한 가운데 + 넓고 옅은 둘레(바닥에 닿아 보이게)
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.46), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.012; this.group.add(this.shadow);
    // 가장자리를 부드럽게 섞는다(딱 자르는 alphaTest 0.35 를 쓰면 계단 같은 테두리 선이 생김)
    // 깊이를 남겨야 실사 하늘(skyfx)이 온유 머리 위에 하늘·구름을 덧칠하지 않음(12/19)
    this.mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, depthWrite: true, toneMapped: false });
    this.card = null;
  }

  async load() {
    const meta = await (await fetch(this.base + 'sprites.json', { cache: 'no-cache' })).json();
    const L = new THREE.TextureLoader();
    await Promise.all(Object.entries(meta).map(async ([k, m]) => {
      const t = await L.loadAsync(this.base + k + '.webp?v=5');
      t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
      t.anisotropy = 4; t.repeat.set(1 / m.cols, 1 / m.rows);
      this.sheets[k] = { t, ...m };
    }));
    const any = this.sheets.walk || Object.values(this.sheets)[0];
    const ratio = (any.t.image.width / any.cols) / (any.t.image.height / any.rows);
    const geo = new THREE.PlaneGeometry(HEIGHT * ratio, HEIGHT); geo.translate(0, HEIGHT / 2 - FOOT, 0);
    this.card = new THREE.Mesh(geo, this.mat); this.card.renderOrder = 3; this.group.add(this.card);
    // 햇빛 그림자: 같은 그림을 검게 눕혀 해 반대쪽 땅에 드리운다. 풀잎에 덮이지 않게 땅·풀 중간·풀 끝 세 겹으로 옅게 깐다
    const sx = 18, sz = -5, sl = Math.hypot(sx, sz);   // 해(-14,16,9)→과녁(4,2,4) 반대쪽, 해 높이각 약 37° = 그림자 길이 키의 1.33배
    const smat = new THREE.MeshBasicMaterial({ color: 0x1a1712, transparent: true, opacity: 0.15, depthWrite: false, alphaTest: 0.05, side: THREE.DoubleSide });
    this.sunShadow = new THREE.Group(); this.sunShadow.material = smat; this.group.add(this.sunShadow);
    [0.015, 0.07, 0.13].forEach(y => {
      const m = new THREE.Mesh(geo, smat); m.rotation.set(-Math.PI / 2, Math.atan2(-sx / sl, -sz / sl), 0, 'YXZ');
      m.scale.set(1, 1.33, 1); m.position.y = y; this.sunShadow.add(m);
    });
    // 컴퓨터(그림자 켠 화면): 해를 마주 보게 세운 보이지 않는 판이 진짜 햇빛 그림자를 드리움 → 잔디·시멘트·돌담에 나무처럼 그림자가 짐
    // (three.js 는 그림자 계산에 이 재질의 그림·alphaTest·면 방향을 그대로 씀 → 양면 + 그림 + 오려내기 기준이 꼭 있어야 함)
    this.caster = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.caster.rotation.y = Math.atan2(-sx, -sz); this.caster.castShadow = true;
    this.caster.visible = false; this.group.add(this.caster);
    this.setMode('idle');
  }

  setMode(m) {
    if (!this.sheets[m]) m = this.moving ? (m === 'walk_qfront' && this.sheets.walk_front ? 'walk_front' : 'walk') : 'idle';
    if (!this.sheets[m]) return;
    if (this.mode !== m) this.frame = this.frame * this.sheets[m].frames / (this.sheets[this.mode]?.frames || 1);
    this.mode = m; if (this.mat.map !== this.sheets[m].t) { this.mat.map = this.sheets[m].t; this.mat.needsUpdate = true; }
  }

  // 움직인 거리만큼 걸음 칸을 넘긴다. 반환 = 이번에 발을 디뎠는지(발소리)
  advance(dist, dt, onStairs) {
    this.onStairs = onStairs;
    if (dist > 0.0005) {
      this.moving = true; this.idleT = 0;
      const before = Math.floor(this.stepPhase || 0);
      this.stepPhase = (this.stepPhase || 0) + dist / (onStairs ? STEP.stairs : 0.65);
      const s = this.sheets[this.mode];
      if (s && !s.pingpong) this.frame = (this.frame + dist / (CYCLE[this.mode] || 1.3) * s.frames) % s.frames;
      return Math.floor(this.stepPhase) !== before;
    }
    this.idleT = (this.idleT || 0) + dt;
    if (this.idleT > 0.25) { this.moving = false; this.idleClock = (this.idleClock || 0) + dt; }
    return false;
  }

  // 카메라와 온유가 보는 방향을 비교해 그림을 고른다
  pickView(camera) {
    let dx = this.pos.x - camera.position.x, dz = this.pos.z - camera.position.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    const c = fx * dx + fz * dz;           // 1 = 카메라가 등 뒤, -1 = 카메라가 얼굴 앞
    const s = -fx * dz + fz * dx;          // + = 화면 오른쪽을 보고 걷는 중
    let m;
    if (this.moving) {
      if (this.onStairs && c > 0.3 && this.sheets.stairs) m = 'stairs';
      else m = WALKS[c > 0.82 ? 0 : c > 0.3 ? 1 : c > -0.3 ? 2 : c > -0.82 ? 3 : 4];
    } else m = c > 0.3 ? 'idle' : c < -0.3 ? 'idle_front' : 'idle_side';
    this.setMode(m);
    this.flip = !!(this.sheets[this.mode] && this.sheets[this.mode].face) && s < 0;
  }

  // 누른 곳이 온유 몸(불투명한 곳)인지 — 그림을 1/4로 줄인 사본에서 투명도를 읽는다
  opaqueAt(uv) {
    const s = this.sheets[this.mode]; if (!s || !uv) return true;
    if (!s.px) {
      const c = document.createElement('canvas'); c.width = s.t.image.width >> 2; c.height = s.t.image.height >> 2;
      const x = c.getContext('2d'); x.drawImage(s.t.image, 0, 0, c.width, c.height);
      s.px = { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
    }
    const u = s.t.offset.x + uv.x / s.cols, v = s.t.offset.y + uv.y / s.rows;
    const px = Math.min(s.px.w - 1, Math.floor(u * s.px.w)), py = Math.min(s.px.h - 1, Math.floor((1 - v) * s.px.h));
    return s.px.d[(py * s.px.w + px) * 4 + 3] > 40;
  }

  apply() {
    const s = this.sheets[this.mode]; if (!s) return;
    let i = Math.floor(this.frame) % s.frames;
    if (s.pingpong) { const n = s.frames, k = Math.floor((this.idleClock || 0) * s.fps) % (2 * n - 2); i = k < n ? k : 2 * n - 2 - k; } // 서기: 앞뒤로 오가며
    const col = i % s.cols, row = Math.floor(i / s.cols);
    s.t.offset.set(col / s.cols, 1 - (row + 1) / s.rows);
  }

  // 판은 늘 카메라 쪽을 본다(세로축만 돌림)
  update(camera, lightLevel = 1) {
    this.group.position.copy(this.pos);
    if (this.card) {
      this.pickView(camera); this.apply();
      const dx = camera.position.x - this.pos.x, dz = camera.position.z - this.pos.z;
      this.card.rotation.y = Math.atan2(dx, dz);
      this.card.scale.x = this.flip ? -1 : 1;
      if (this.caster) { const cm = this.caster.material; if (cm.map !== this.mat.map) { cm.map = this.mat.map; cm.needsUpdate = true; } this.caster.visible = !!this.realShadow && !!this.sun; }
      if (this.sunShadow) { const sm = this.sunShadow.material; if (sm.map !== this.mat.map) { sm.map = this.mat.map; sm.needsUpdate = true; } this.sunShadow.visible = !!this.sun && !this.realShadow; this.sunShadow.children.forEach(m => { m.scale.x = this.card.scale.x; }); }
      const k = Math.max(0.28, Math.min(1.08, lightLevel));
      if (this.sun) this.mat.color.setRGB(k * 1.02, k * 0.97, k * 0.9);   // 바깥 햇빛: 따뜻하게
      else this.mat.color.setRGB(k, k * 0.985, k * 0.96);
    }
    this.group.visible = this.visible;
  }
}
