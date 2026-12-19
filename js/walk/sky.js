// 하늘·빛 — 안개 낀 제주 오후(천천히 흘러가는 구름) / 밤(무드등 장면)
import * as THREE from '../../vendor/three.module.min.js';

function skyTex(top, mid, bot) { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// 뭉게구름: 부드러운 원 수백 개를 겹쳐 그린다(아래쪽은 살짝 회색) — 좌우를 감싸 그려 이음매가 없음
function cloudTex() {
  const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 26; k++) {
    const cx = R() * W, cy = H * (0.25 + R() * 0.5), w = 120 + R() * 260, h = w * (0.22 + R() * 0.12);
    for (let i = 0; i < 70; i++) {
      const x = cx + (R() - 0.5) * w, y = cy + (R() - 0.7) * h, r = h * (0.25 + R() * 0.45), v = y > cy ? 226 : 252;
      for (const dx of [-W, 0, W]) {
        const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        gr.addColorStop(0, `rgba(${v},${v},${v + 3},0.16)`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}

export function setupSky(scene, mobile) {
  const SKY = { day: skyTex('#9fb6c4', '#d3dcdd', '#e4e1d9'), night: skyTex('#141a24', '#2a2f38', '#3a3833') };
  scene.background = SKY.day; scene.fog = new THREE.Fog(0xdcded8, 18, 70);
  const hemi = new THREE.HemisphereLight(0xeef1f2, 0x8d7d64, 0.92); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0da, 2.9); sun.position.set(-14, 16, 9); sun.target.position.set(4, 2, 4); scene.add(sun, sun.target);
  if (!mobile) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const s = sun.shadow.camera; s.left = -16; s.right = 16; s.top = 16; s.bottom = -16; s.near = 1; s.far = 60; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; }
  // 구름 지붕(안개에 안 묻히게) — 시간 따라 천천히 흘러감
  const ct = cloudTex();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.47),
    new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide }));
  dome.position.set(8, -8, 4.6); dome.renderOrder = -1; scene.add(dome);
  let night = false;
  // 밤이면 하늘·안개·빛을 낮추고 구름을 숨긴다
  const set = (n, inside) => {
    night = n;
    // 실사 하늘(skyfx.js)이 켜져 있으면 하늘 바탕·안개·그림 구름은 그쪽이 맡는다
    if (!set.fxOn) { dome.visible = !n; scene.background = n ? SKY.night : SKY.day; if (scene.fog) scene.fog.color.set(n ? 0x2a2c31 : 0xdcded8); }
    // 밤에는 하늘빛을 푸르스름하게·땅빛을 회갈색으로(방 전체가 주황으로 덮이던 것, 12/19 3차 검수)
    hemi.color.set(n ? 0xaab4c8 : 0xeef1f2); hemi.groundColor.set(n ? 0x5a554e : 0x8d7d64);
    hemi.intensity = n ? (inside ? 0.34 : 0.22) : 0.92; sun.intensity = n ? 0 : 2.9;
  };
  set.tick = (t) => { if (!night) ct.offset.x = t * 0.002; };
  set.dome = dome; set.sunLight = sun; set.fxOn = false;
  return set;
}
