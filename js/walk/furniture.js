// 가구 종류 모음 — 방 자료의 type 이름으로 만든다. 새 편에 새 물건이 나오면 여기에 종류를 하나 더한다
// 모든 좌표는 방 안 좌표(m): x = 왼쪽 벽에서, z = 창문 벽에서. (x,z) = 물건의 왼쪽-창문쪽 모서리(등·책은 가운데)
import * as THREE from '../../vendor/three.module.min.js';

import { M, bx, rounded, oak, pillow, drape } from './furniture-parts.js';
import { LATER } from './furniture-later.js';

export const TYPES = {
  // 헤드보드 없는 저상형 슈퍼싱글 + 웜 베이지 침구 + 쿠션 2개(머리 = 창문 쪽)
  bed(it) {
    const g = new THREE.Group(), w = it.w, d = it.d;
    bx(w, 0.12, d, M(0xb99a76), w / 2, 0.06, d / 2, g);
    const mat = rounded(w - 0.02, 0.2, d - 0.02, 0.05, M(0xf3ebde)); mat.position.set(w / 2, 0.12, d / 2); g.add(mat);
    // 밤에도 크림색이 회색으로 꺼지지 않게 아주 약한 자체 빛
    const cloth = (c) => M(c, { roughness: 1, side: THREE.DoubleSide, emissive: 0x2a2016, emissiveIntensity: 0.5 });
    const duvet = drape(w + 0.02, d * 0.66, 0.37, 0.22, cloth(0xe4d3b6)); duvet.position.set(w / 2, 0, d * 0.34); g.add(duvet);
    const fold = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, w - 0.02, 6, 14), cloth(0xdcc8a7)); fold.rotation.z = Math.PI / 2; fold.scale.set(1, 1, 1.6); fold.position.set(w / 2, 0.41, d * 0.36); fold.castShadow = true; g.add(fold);
    [0.27, 0.8].forEach((px, i) => { const p = pillow(0.5, 0.15, 0.34, cloth(0xfbf6ec)); p.position.set(w * px / 1.07 + 0.02, 0.41, 0.24); p.rotation.set(-0.12, (i - 0.5) * 0.12, 0); g.add(p); });
    return { g, pin: [w / 2, 0.75, d * 0.55], hit: [0, w, 0, d, 0.5] };
  },
  // 40cm 라이트 오크 협탁, 아래 열린 선반 1단
  nightstand(it) {
    const g = new THREE.Group(), w = it.w, d = it.d, h = it.h, o = oak();
    bx(w, 0.03, d, o, w / 2, h - 0.015, d / 2, g); bx(w, 0.02, d, o, w / 2, 0.12, d / 2, g);
    bx(0.02, h - 0.03, d, o, 0.01, (h - 0.03) / 2, d / 2, g); bx(0.02, h - 0.03, d, o, w - 0.01, (h - 0.03) / 2, d / 2, g);
    bx(w, h - 0.03, 0.02, o, w / 2, (h - 0.03) / 2, 0.01, g);
    // 핀은 협탁 앞쪽에(위에 두면 무드등 핀과 겹쳐 4·5번이 붙어 보였음)
    return { g, pin: [w / 2, h * 0.55, d + 0.06], hit: [0, w, 0, d, h] };
  },
  // 플리츠 무드등: 원목 바디 + 웜 베이지 주름 갓, 2700K, 코드 중간 흰 스위치
  lamp(it, ctx) {
    const g = new THREE.Group(), h = it.h, base = ctx.tableH || 0.45;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, h * 0.62, 12), oak()); body.position.y = base + h * 0.31; g.add(body);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.025, 20), oak()); foot.position.y = base + 0.012; g.add(foot);
    const shadeMat = M(0xf1e3c4, { roughness: 1, side: THREE.DoubleSide, emissive: 0xffb45e, emissiveIntensity: 0 });
    const pts = []; const N = 36; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; pts.push(a); }
    const shadeGeo = new THREE.CylinderGeometry(0.06, 0.12, 0.15, 36, 1, true);
    const pos = shadeGeo.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); const a = Math.atan2(z, x); const k = 1 + 0.06 * Math.cos(a * 18); pos.setX(i, x * k); pos.setZ(i, z * k); }
    shadeGeo.computeVertexNormals();
    const shade = new THREE.Mesh(shadeGeo, shadeMat); shade.position.y = base + h * 0.62 + 0.06; g.add(shade);
    const light = new THREE.PointLight(0xffd2a8, 0, 6, 1.5); light.position.y = base + h * 0.6; light.castShadow = false; g.add(light);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), M(0xf4f4f0)); cord.rotation.z = Math.PI / 2; cord.position.set(0.25, base + 0.01, 0.06); g.add(cord);
    const sw = bx(0.035, 0.018, 0.022, M(0xffffff), 0.3, base + 0.012, 0.06, g); sw.userData.lampSwitch = true;
    g.userData.setOn = (on) => { light.intensity = on ? 6 : 0; shadeMat.emissiveIntensity = on ? 1.2 : 0; };
    return { g, pin: [0, base + h + 0.3, 0], light };
  },
  // 창틀 바로 위 슬림 화이트 봉 + 240cm 아이보리 쉬폰(바람에 흔들림)
  curtain(it, ctx) {
    const g = new THREE.Group(), y = it.rodY, x0 = it.x0, x1 = it.x1;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, x1 - x0 + 0.1, 8), M(0xffffff)); rod.rotation.z = Math.PI / 2; rod.position.set((x0 + x1) / 2, y, 0.08); g.add(rod);
    const mat = new THREE.MeshStandardMaterial({ color: 0xfbf4e6, roughness: 1, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, emissive: 0xfff4e2, emissiveIntensity: 0.22 }); // 비치는 쉬폰
    const panels = [];
    const half = (x1 - x0) / 2;
    [[x0, x0 + half * 0.55], [x1 - half * 0.55, x1]].forEach(([a, b], k) => {
      const geo = new THREE.PlaneGeometry(b - a, y - 0.03, 60, 12);
      const base = geo.attributes.position.array.slice();
      const m = new THREE.Mesh(geo, mat); m.position.set((a + b) / 2, (y - 0.03) / 2 + 0.03, 0.1); g.add(m);
      panels.push({ m, base, k });
      // 윗단 심지 띠: 주름 물결이 위 끝에 그대로 드러나 찢긴 종이처럼 보이던 것을 가림(12/19 3차 검수)
      const head = new THREE.Mesh(new THREE.BoxGeometry(b - a + 0.02, 0.08, 0.05), M(0xf4eddf, { roughness: 1 })); head.position.set((a + b) / 2, y - 0.06, 0.1); g.add(head);
    });
    g.userData.tick = (t, wind) => {
      for (const p of panels) {
        const arr = p.m.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          const x = p.base[i], yy = p.base[i + 1];
          const down = (ctx.rodH - yy) / ctx.rodH;
          arr[i + 2] = 0.045 * Math.sin(x * 34 + p.k) + 0.012 * Math.sin(x * 97) + wind * down * 0.12 * (0.6 + 0.4 * Math.sin(t * 1.7 + x * 5 + p.k * 2));
        }
        p.m.geometry.attributes.position.needsUpdate = true; p.m.geometry.computeVertexNormals();   // 주름에 명암이 생기게
      }
    };
    return { g, pin: [(x0 + x1) / 2, y - 0.4, 0.25] };
  },
  // 24인치 베이지 하드 캐리어(가로줄, 바퀴 아래·손잡이 위)
  suitcase(it) {
    const g = new THREE.Group(), w = it.w, d = it.d, h = it.h;
    const body = rounded(w, h - 0.06, d, 0.05, M(0xe0c7a6, { roughness: 0.5 })); body.position.set(w / 2, 0.06, d / 2); g.add(body);
    for (let k = 1; k < 6; k++) bx(w + 0.005, 0.008, d + 0.005, M(0xcdb08c), w / 2, 0.06 + (h - 0.06) * k / 6, d / 2, g);
    [0.06, w - 0.06].forEach(x => [0.05, d - 0.05].forEach(z => { const wh = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), M(0x333333)); wh.position.set(x, 0.03, z); g.add(wh); }));
    bx(0.012, 0.3, 0.012, M(0x999999, { metalness: 0.6 }), w / 2 - 0.08, h + 0.15, d / 2, g); bx(0.012, 0.3, 0.012, M(0x999999, { metalness: 0.6 }), w / 2 + 0.08, h + 0.15, d / 2, g);
    bx(0.2, 0.025, 0.03, M(0x333333), w / 2, h + 0.3, d / 2, g);
    return { g, hit: [0, w, 0, d, h] };
  },
  tote(it) { const g = new THREE.Group(); bx(it.w, it.h, it.d, M(0xf2eadb, { roughness: 1 }), it.w / 2, it.h / 2, it.d / 2, g); return { g }; },
  // 회장님 실물 책 FUTURE SELF(검정 표지) — 밤 장면에 침대 위
  book(it) {
    const g = new THREE.Group();
    const cover = document.createElement('canvas'); cover.width = 256; cover.height = 340; const c = cover.getContext('2d');
    c.fillStyle = '#1d1f20'; c.fillRect(0, 0, 256, 340); c.fillStyle = '#d9d9d6'; c.font = '900 58px Arial'; c.fillText('FUTURE', 18, 160); c.fillText('SELF', 18, 220);
    const t = new THREE.CanvasTexture(cover); t.colorSpace = THREE.SRGBColorSpace;
    const mats = [M(0xf3efe6), M(0xf3efe6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), M(0x1d1f20), M(0xf3efe6), M(0xf3efe6)];
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.025, 0.21), mats); b.position.y = 0.42; b.rotation.y = 0.5; g.add(b);
    return { g };
  }
};
Object.assign(TYPES, LATER);
