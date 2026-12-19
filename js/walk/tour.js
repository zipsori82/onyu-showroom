// 온유가 스스로 걸어가기 — 집 자료의 길(nav) 위에서 가장 짧은 길을 찾아 한 점씩 걷는다
export function findPath(nav, from, to) {
  const adj = {}; for (const [a, b] of nav.links) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
  const prev = { [from]: null }, q = [from];
  while (q.length) { const c = q.shift(); if (c === to) break; for (const n of adj[c] || []) if (!(n in prev)) { prev[n] = c; q.push(n); } }
  if (!(to in prev)) return [];
  const path = []; for (let c = to; c; c = prev[c]) path.unshift(c); return path;
}

export function nearestPoint(nav, x, z) {
  let best = null, bd = 1e9;
  for (const [k, [px, pz]] of Object.entries(nav.points)) { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = k; } }
  return best;
}

export class Tour {
  constructor(nav) { this.nav = nav; this.queue = []; this.active = false; this.onArrive = null; }
  // 지금 자리에서 목표 점까지 (목표 = nav 점 이름)
  start(p, goal, onArrive) {
    const from = nearestPoint(this.nav, p.x, p.z);
    const names = findPath(this.nav, from, goal);
    this.queue = names.map(n => this.nav.points[n]);
    // 이미 가장 가까운 점을 지났으면(그 점이 뒤쪽이면) 건너뜀
    if (this.queue.length > 1) {
      const [a, b] = this.queue; const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), pb = Math.hypot(b[0] - p.x, b[1] - p.z);
      if (pb < ab) this.queue.shift();
    }
    this.active = this.queue.length > 0; this.onArrive = onArrive || null;
    return this.active;
  }
  stop() { this.active = false; this.queue = []; }
  // 다음 걸음 방향(단위 벡터)과 남은 거리
  steer(p) {
    if (!this.active) return null;
    while (this.queue.length) {
      const [x, z] = this.queue[0]; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d < (this.queue.length > 1 ? 0.35 : 0.12)) { this.queue.shift(); continue; }
      return { x: dx / d, z: dz / d, d };
    }
    this.active = false; const cb = this.onArrive; this.onArrive = null; cb && cb();
    return null;
  }
}

// 두 방향(라디안)의 차이를 -π~π 로
export const angleDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
