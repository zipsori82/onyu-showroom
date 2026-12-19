// 걷기 계산 — 부딪힘(상자 목록)과 발 높이(땅·계단·2층 바닥)
export class World {
  constructor(house) {
    this.house = house;
    this.boxes = []; // {x0,x1,z0,z1,y0,y1,tag}
  }
  add(x0, x1, z0, z1, y0, y1, tag = '') {
    const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, tag, on: true };
    this.boxes.push(b); return b;
  }
  removeTag(tag) { this.boxes = this.boxes.filter(b => b.tag !== tag); }

  // 발이 닿을 높이
  groundAt(x, z, curY) {
    const H = this.house, fy = H.floorY, s = H.stair, l = H.landing, f = H.footprint;
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) {
      return Math.max(0, Math.min(fy, fy * (s.x1 - x) / (s.x1 - s.x0)));
    }
    if (x >= l.x0 && x <= l.x1 && z >= l.z0 && z <= l.z1) return fy;
    if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && curY > 1.2) return fy;
    return 0;
  }

  blocked(x, z, y, r) {
    for (const b of this.boxes) {
      if (!b.on) continue;
      if (y + 0.05 >= b.y1 || y + 1.55 <= b.y0) continue;
      if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) return true;
    }
    return false;
  }

  // 미끄러지며 움직이기(벽을 따라 스치듯)
  move(p, dx, dz, r = 0.22) {
    const tryAt = (nx, nz) => {
      const ny = this.groundAt(nx, nz, p.y);
      if (ny - p.y > 0.45) return false; // 너무 높은 턱은 못 오름
      return !this.blocked(nx, nz, Math.max(p.y, ny) , r);
    };
    let moved = false;
    if (tryAt(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; moved = true; }
    else {
      if (dx && tryAt(p.x + dx, p.z)) { p.x += dx; moved = true; }
      if (dz && tryAt(p.x, p.z + dz)) { p.z += dz; moved = true; }
    }
    const gy = this.groundAt(p.x, p.z, p.y);
    p.y += (gy - p.y) * 0.35;
    if (Math.abs(gy - p.y) < 0.005) p.y = gy;
    return moved;
  }

  // 어느 공간에 있는가
  slotAt(x, z, y) {
    if (y < 1.4) return null;
    for (const [id, s] of Object.entries(this.house.slots)) {
      if (x >= s.x && x <= s.x + s.w && z >= s.z && z <= s.z + s.d) return id;
    }
    return null;
  }
}
