// 가구 공통 부품 — 재질·상자·둥근 판·오크색 (furniture.js 와 furniture-later.js 가 같이 씀)
import * as THREE from '../../vendor/three.module.min.js';

export const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
export function bx(w, h, d, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
export function rounded(w, h, d, r, mat) {
  const s = new THREE.Shape(); const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: Math.min(0.03, h / 3), bevelSize: 0.02, bevelSegments: 3 });
  geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m;
}
export const oak = () => M(0xc9a272, { roughness: 0.7 });


// 베개: 가운데는 볼록하고 네 모서리는 얇게 눌린 모양(상자 모양이 아니게)
export function pillow(w, h, d, mat) {
  const g = new THREE.BoxGeometry(1, 1, 1, 18, 4, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = (1 - Math.pow(2 * Math.abs(x), 4)) * (1 - Math.pow(2 * Math.abs(z), 4));
    p.setXYZ(i, x * w * (1 + 0.05 * (1 - 4 * y * y)), y * h * (0.18 + 0.82 * f), z * d * (1 + 0.05 * (1 - 4 * y * y)));
  }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

// 늘어진 이불: 매트 위는 살짝 부풀고 양옆·발치는 아래로 늘어짐(납작한 판이 아니게). (0,0) = 이불 머리쪽 가운데
export function drape(w, d, top, hang, mat) {
  const g = new THREE.PlaneGeometry(1, 1, 44, 30), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
    const sx = u * (w / 2 + hang), ox = Math.max(0, Math.abs(sx) - w / 2), sz = v * (d + hang), oz = Math.max(0, sz - d);
    const x = Math.sign(sx) * (Math.min(Math.abs(sx), w / 2) + 0.04 * Math.sin(Math.min(ox / hang, 1) * 1.57));
    const z = Math.min(sz, d) + 0.04 * Math.sin(Math.min(oz / hang, 1) * 1.57);
    const inside = ox === 0 && oz === 0;
    const puff = inside ? 0.045 * (1 - Math.pow(sx / (w / 2), 4)) * Math.min(1, sz / 0.15) : 0;
    // 잔주름: 규칙적인 물결이면 밤 무드등 빛에 줄무늬로 보여서, 작게·서로 안 맞는 파동 여러 개로
    const wr = 0.005 * Math.sin(x * 13 + z * 5) * Math.sin(z * 9.3 + 1) + 0.003 * Math.sin(x * 23.7 - z * 17.1 + 2) + 0.004 * Math.sin(z * 6.3 + x * 2.1);
    p.setXYZ(i, x, top + puff + wr - Math.max(ox, oz) * (0.95 + 0.05 * Math.sin(z * 20)), z);
  }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
