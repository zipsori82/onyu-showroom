// 장면 하나의 자료(사진·깊이·영상)를 알맞은 때에 받고, 멀어지면 놓아준다. 사진이 먼저 와서 바로 입체로 보이고, 영상은 뒤따라 와서 살아 움직인다
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = src; });
export class Scene {
  constructor(G, d) { this.G = G; this.d = d; this.near = d.near ?? 1; this.far = d.far ?? 5; this.gamma = d.gamma ?? 1; this.warm = d.warm ?? 0; this.t = null; this.v = null; this.on = false; this.want = 0; }
  // level 0 = 놓기, 1 = 사진만, 2 = 영상까지 받아 두기, 3 = 재생
  need(level) {
    if (level > 1 && navigator.connection?.saveData && !this.d.wait) level = 1; // 데이터 아끼기를 켠 손님에게는 사진만
    if (level >= 1 && !this.t && !this.loading && !(this.failed > 2)) { this.loading = img(`world/${this.d.id}/world.jpg`).then(a => { if (this.want < 1) { this.loading = null; return; } this.t = this.G.tex(a); this.loading = null; }).catch(() => { this.loading = null; this.failed = (this.failed || 0) + 1; }); }
    this.want = level;
    if (level >= 2 && !this.v && this.t && !this.d.still) { const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.loop = !this.d.wait; v.preload = 'auto'; const url = `world/${this.d.id}/world.mp4`; if (this.d.wait) fetch(url).then(r => r.blob()).then(b => { if (this.v === v) { v.src = this.blob = URL.createObjectURL(b); if (this.want >= 3) v.play().catch(() => {}); } }).catch(() => { v.src = url; }); else v.src = url; this.v = v; this.fresh = false; if (v.requestVideoFrameCallback) { const f = () => { this.fresh = true; if (this.v === v) v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); } }
    if (this.v) { if (level >= 3 && this.v.paused && !this.v.ended) this.v.play().catch(() => {}); if (level < 3 && !this.v.paused) this.v.pause(); }
    if (level < 2 && this.v) { this.v.removeAttribute('src'); this.v.load(); this.v = null; if (this.blob) { URL.revokeObjectURL(this.blob); this.blob = null; } }
    if (level < 1 && this.t) { this.G.free(this.t); this.t = null; }
  }
  // wait 가 있는 장면: 앞쪽 wait 초만 되풀이하다가 let(true) 하면 이어서 끝까지 간다(무드등 끄기)
  let(on) { this.gone = on; const v = this.v; if (!v) return; v.currentTime = on ? this.d.wait : 0; v.play().catch(() => {}); }
  frame() { const v = this.v; if (!v || !this.t || v.readyState < 2) return; if (this.d.wait && !this.gone && v.currentTime > this.d.wait - .06) v.currentTime = 0; if (v.paused && !v.ended) return; if (v.requestVideoFrameCallback) { if (!this.fresh) return; this.fresh = false; } else if (v.currentTime === this.last) return; this.last = v.currentTime; this.G.put(this.t, v); }
  // 사진 속 한 점(u,v, 깊이 d)이 지금 화면 어디에 있는지(0~1). 메모 점을 물건에 붙여 두는 데 쓴다
  where(u, v, d, o) { const G = this.G, z = 1 / (1 / this.far + (1 / this.near - 1 / this.far) * Math.pow(d, this.gamma)), x = (u - .5) * G.FX * z - o.eye[0], y = (.5 - v) * G.FY * z - o.eye[1], w = z + o.eye[2]; return w < .05 ? null : [.5 + (x / w - o.pan[0]) * o.S[0] / 2, .5 - (y / w - o.pan[1]) * o.S[1] / 2]; }
}
