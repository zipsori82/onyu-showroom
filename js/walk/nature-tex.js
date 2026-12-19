// 자연 재질 그림(캔버스로 직접 그림, 받는 파일 없음) — 솔잎 덩어리, 동백 잎 덩어리, 곰솔 껍질
import * as THREE from '../../vendor/three.module.min.js';

import { rnd } from './rand.js';
function tex(w, h, draw, wrap) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// 솔잎 덩어리: 가운데 잔가지에서 짧은 바늘잎이 사방으로 — 가장자리는 잎 끝만 남아 하늘이 비침
export const needleTex = () => tex(256, 256, (g, w, h) => {
  const r = rnd(7);
  const greens = ['#22361f', '#2c4527', '#35512c', '#3f5d31', '#4d6a38', '#5d7a42'];
  // 잔가지
  g.strokeStyle = '#4a3a2c'; g.lineWidth = 2.2;
  for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(w / 2, h * 0.92); g.quadraticCurveTo(w / 2 + (r() - 0.5) * 60, h * 0.6, w * (0.2 + r() * 0.6), h * (0.15 + r() * 0.3)); g.stroke(); }
  for (let i = 0; i < 2600; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.6) * 0.46;            // 가운데 빽빽, 바깥 성김
    const lobe = 1 + 0.18 * Math.sin(a * 5 + 1.3);
    const x = w / 2 + Math.cos(a) * d * w * lobe, y = h * 0.48 + Math.sin(a) * d * h * 0.85 * lobe;
    const len = 9 + r() * 14, da = a + (r() - 0.5) * 1.4;
    g.strokeStyle = greens[(r() * greens.length) | 0]; g.globalAlpha = 0.75 + r() * 0.25; g.lineWidth = 1 + r() * 0.9;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(da) * len, y + Math.sin(da) * len - 3); g.stroke();
  }
  g.globalAlpha = 1;
  // 위쪽 끝에 햇빛 받은 밝은 잎
  for (let i = 0; i < 260; i++) {
    const x = w * (0.15 + r() * 0.7), y = h * (0.08 + r() * 0.3), a = -Math.PI / 2 + (r() - 0.5) * 2;
    g.strokeStyle = r() < 0.5 ? '#7b9152' : '#6a8548'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.stroke();
  }
});

// 동백·사철 같은 반질한 잎 덩어리: 어두운 초록 타원 잎 + 위쪽 반사광
export const leafTex = () => tex(256, 256, (g, w, h) => {
  const r = rnd(11);
  // 12/19 3차 검수 '양배추 같은 덤불' → 잎을 더 작고 많게(잎 하나 = 판의 2% 남짓)
  for (let i = 0; i < 2600; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.55) * 0.45;
    const x = w / 2 + Math.cos(a) * d * w, y = h / 2 + Math.sin(a) * d * h * 0.9;
    const L = 3 + r() * 3.5, W = L * 0.5, rot = r() * Math.PI;
    const top = 1 - y / h;
    const v = 52 + top * 58 + r() * 24;   // 너무 어두우면 덤불 속이 검게 보임
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = `rgb(${v * 0.62 + 4 | 0},${v * 0.86 + 12 | 0},${v * 0.5 | 0})`;
    g.beginPath(); g.ellipse(0, 0, L, W, 0, 0, 7); g.fill();
    if (r() < 0.35 + top * 0.4) { g.fillStyle = 'rgba(200,215,180,0.18)'; g.beginPath(); g.ellipse(-L * 0.2, -W * 0.3, L * 0.45, W * 0.25, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(20,30,15,0.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke();
    g.restore();
  }
});

// 곰솔 껍질: 검회색 바탕에 세로로 갈라진 비늘 조각(붉은 기)
export const barkTex = () => {
  const t = tex(128, 512, (g, w, h) => {
    const r = rnd(5); g.fillStyle = '#2b2522'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = r() * w, y = r() * h, pw = 10 + r() * 18, ph = 24 + r() * 50, v = 55 + r() * 45;
      g.fillStyle = `rgb(${v + 18 | 0},${v | 0},${v - 8 | 0})`;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + pw, y + ph * 0.1); g.lineTo(x + pw * 0.9, y + ph); g.lineTo(x - pw * 0.1, y + ph * 0.92); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(10,8,6,0.8)'; g.lineWidth = 1.5; g.stroke();
    }
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.25})`; g.fillRect(r() * w, r() * h, 1, 2 + r() * 4); }
  }, true);
  t.repeat.set(1, 3); return t;
};

// 골목 아스팔트: 잔자갈 결 + 기운 자국 + 양쪽 가장자리 흙·물 얼룩(무늬 없는 회색 띠가 게임 같다는 3차 검수 지적)
export const asphaltTex = () => tex(1024, 256, (g, w, h) => {
  const r = rnd(19); g.fillStyle = '#6b6965'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { const v = 70 + r() * 70; g.fillStyle = `rgba(${v | 0},${v - 2 | 0},${v - 5 | 0},0.5)`; g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5); }
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,40,40' : '130,128,122'},0.05)`; g.fillRect(r() * w, h * (0.15 + r() * 0.6), 30 + r() * 120, 18 + r() * 50); }
  g.strokeStyle = 'rgba(30,30,30,0.45)'; g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) { let x = r() * w, y = h * (0.2 + r() * 0.6); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.3) * 22; y += (r() - 0.5) * 16; g.lineTo(x, y); } g.stroke(); }
  for (const [y0, y1] of [[0, 34], [h - 34, h]]) { const gr = g.createLinearGradient(0, y0, 0, y1); const out = y0 === 0;
    gr.addColorStop(out ? 0 : 1, 'rgba(112,98,78,0.55)'); gr.addColorStop(out ? 1 : 0, 'rgba(112,98,78,0)'); g.fillStyle = gr; g.fillRect(0, y0, w, 34); }
}, true);
