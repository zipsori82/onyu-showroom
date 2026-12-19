// 다음 편(EP02~)에 나올 가구 종류 — 책상·의자·선반·러그·소파·전신거울·행거·상자. 새 종류는 여기에 더한다
import * as THREE from '../../vendor/three.module.min.js';
import { M, bx, rounded, oak } from './furniture-parts.js';

export const LATER = {
  desk(it) { const g = new THREE.Group(), o = oak(); bx(it.w, 0.03, it.d, o, it.w / 2, it.h - 0.015, it.d / 2, g); [[0.03, 0.03], [it.w - 0.03, 0.03], [0.03, it.d - 0.03], [it.w - 0.03, it.d - 0.03]].forEach(([x, z]) => bx(0.035, it.h - 0.03, 0.035, o, x, (it.h - 0.03) / 2, z, g)); return { g, pin: [it.w / 2, it.h + 0.3, it.d / 2], hit: [0, it.w, 0, it.d, it.h] }; },
  chair(it) { const g = new THREE.Group(), o = oak(); bx(0.42, 0.03, 0.42, o, 0.21, 0.45, 0.21, g); bx(0.42, 0.4, 0.03, o, 0.21, 0.66, 0.4, g); [[0.03, 0.03], [0.39, 0.03], [0.03, 0.39], [0.39, 0.39]].forEach(([x, z]) => bx(0.03, 0.45, 0.03, o, x, 0.225, z, g)); return { g, hit: [0, 0.42, 0, 0.42, 0.9] }; },
  shelf(it) { const g = new THREE.Group(), o = oak(); const n = it.levels || 3; for (let k = 0; k <= n; k++) bx(it.w, 0.025, it.d, o, it.w / 2, k * it.h / n, it.d / 2, g); bx(0.02, it.h, it.d, o, 0.01, it.h / 2, it.d / 2, g); bx(0.02, it.h, it.d, o, it.w - 0.01, it.h / 2, it.d / 2, g); return { g, pin: [it.w / 2, it.h + 0.25, it.d / 2], hit: [0, it.w, 0, it.d, it.h] }; },
  rug(it) { const g = new THREE.Group(); const r = rounded(it.w, 0.012, it.d, 0.08, M(it.color ? parseInt(it.color.slice(1), 16) : 0xe8dcc6, { roughness: 1 })); r.position.set(it.w / 2, 0.003, it.d / 2); g.add(r); return { g, pin: [it.w / 2, 0.3, it.d / 2] }; },
  sofa(it) { const g = new THREE.Group(), m = M(0xd9c8ab, { roughness: 1 }); const s = rounded(it.w, 0.42, it.d, 0.08, m); g.add(s); s.position.set(it.w / 2, 0, it.d / 2); const back = rounded(it.w, 0.4, 0.2, 0.06, m); back.position.set(it.w / 2, 0.42, it.d - 0.1); g.add(back); return { g, pin: [it.w / 2, 1.1, it.d / 2], hit: [0, it.w, 0, it.d, 0.8] }; },
  mirror(it) { const g = new THREE.Group(); bx(it.w, it.h, 0.03, oak(), it.w / 2, it.h / 2, 0.015, g); bx(it.w - 0.06, it.h - 0.06, 0.01, M(0xdfe8ea, { metalness: 0.9, roughness: 0.05 }), it.w / 2, it.h / 2, 0.035, g); return { g, pin: [it.w / 2, it.h + 0.2, 0.1] }; },
  hanger(it) { const g = new THREE.Group(), o = oak(); bx(0.03, it.h, 0.03, o, 0.02, it.h / 2, it.d / 2, g); bx(0.03, it.h, 0.03, o, it.w - 0.02, it.h / 2, it.d / 2, g); bx(it.w, 0.03, 0.03, o, it.w / 2, it.h - 0.05, it.d / 2, g); return { g, pin: [it.w / 2, it.h + 0.2, it.d / 2], hit: [0, it.w, 0, it.d, it.h] }; },
  box(it) { const g = new THREE.Group(); bx(it.w || 0.4, it.h || 0.4, it.d || 0.4, M(0xd8c7aa), (it.w || 0.4) / 2, (it.h || 0.4) / 2, (it.d || 0.4) / 2, g); return { g, pin: [(it.w || 0.4) / 2, (it.h || 0.4) + 0.3, (it.d || 0.4) / 2] }; }
};
