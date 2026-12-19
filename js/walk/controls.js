// 조작 — 키보드(WASD·화살표), 끌어서 둘러보기, 휴대폰 왼쪽 아래 조이스틱, 바퀴/두 손가락으로 거리
export class Controls {
  constructor(el, joyEl) {
    this.el = el; this.keys = new Set();
    this.yaw = 0; this.pitch = -0.08; this.dist = 2.7;
    this.joy = { x: 0, y: 0, id: null }; this.onTap = null; this.onUserMove = null;
    this.drag = null; this.pinch = null;
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      this.keys.add(e.code); if (this.moveKey(e.code)) { this.onUserMove && this.onUserMove(); e.preventDefault(); }
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    el.addEventListener('pointerdown', e => this.down(e));
    addEventListener('pointermove', e => this.moveP(e));
    addEventListener('pointerup', e => this.up(e)); addEventListener('pointercancel', e => this.up(e));
    el.addEventListener('wheel', e => { this.dist = Math.max(1.2, Math.min(4.5, this.dist + e.deltaY * 0.002)); e.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', e => e.preventDefault());
    if (joyEl) this.bindJoy(joyEl);
  }
  moveKey(c) { return /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(c); }

  down(e) {
    if (e.pointerType === 'touch' && this.drag && this.drag.id !== e.pointerId) {
      // 두 번째 손가락 = 거리 조절
      this.pinch = { a: this.drag, b: { id: e.pointerId, x: e.clientX, y: e.clientY }, d0: 0, dist0: this.dist };
      this.pinch.d0 = Math.hypot(this.pinch.a.x - e.clientX, this.pinch.a.y - e.clientY); return;
    }
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
    try { this.el.setPointerCapture(e.pointerId); } catch (_) {}
  }
  moveP(e) {
    if (this.pinch) {
      const p = this.pinch, q = p.a.id === e.pointerId ? p.a : p.b.id === e.pointerId ? p.b : null; if (!q) return;
      q.x = e.clientX; q.y = e.clientY; const d = Math.hypot(p.a.x - p.b.x, p.a.y - p.b.y);
      this.dist = Math.max(1.2, Math.min(4.5, p.dist0 * p.d0 / Math.max(20, d))); return;
    }
    const d = this.drag; if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    const k = e.pointerType === 'touch' ? 0.0055 : 0.0038;
    this.yaw -= dx * k; this.pitch = Math.max(-1.1, Math.min(0.9, this.pitch - dy * k));
  }
  up(e) {
    if (this.pinch) { if (e.pointerId === this.pinch.a.id || e.pointerId === this.pinch.b.id) { this.pinch = null; this.drag = null; } return; }
    const d = this.drag; if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    const moved = Math.hypot(e.clientX - d.sx, e.clientY - d.sy), dt = performance.now() - d.t;
    if (moved < 8 && dt < 400 && this.onTap) this.onTap(e.clientX, e.clientY);
  }

  bindJoy(el) {
    const knob = el.querySelector('.knob'), R = 46;
    const set = (e) => {
      const r = el.getBoundingClientRect(); let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      const l = Math.hypot(x, y); if (l > R) { x *= R / l; y *= R / l; }
      knob.style.transform = `translate(${x}px,${y}px)`; this.joy.x = x / R; this.joy.y = -y / R;
    };
    el.addEventListener('pointerdown', e => { e.stopPropagation(); this.joy.id = e.pointerId; el.setPointerCapture(e.pointerId); set(e); this.onUserMove && this.onUserMove(); });
    el.addEventListener('pointermove', e => { if (this.joy.id === e.pointerId) { e.stopPropagation(); set(e); } });
    const end = e => { if (this.joy.id !== e.pointerId) return; this.joy.id = null; this.joy.x = this.joy.y = 0; knob.style.transform = ''; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  // 이번 순간 가고 싶은 방향(앞 +1, 오른쪽 +1)
  intent() {
    const k = this.keys; let f = 0, s = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) f += 1; if (k.has('KeyS') || k.has('ArrowDown')) f -= 1;
    if (k.has('KeyD')) s += 1; if (k.has('KeyA')) s -= 1;
    if (k.has('ArrowLeft')) this.yaw += 0.035; if (k.has('ArrowRight')) this.yaw -= 0.035;
    f += this.joy.y; s += this.joy.x;
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    return { f, s, run: k.has('ShiftLeft') || k.has('ShiftRight') };
  }
}
