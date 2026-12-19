// 소리 — EP01 영상의 Flow 실사 ASMR(발소리·계단·방 공기·바람·스위치)과 영상에 쓴 배경음악 두 곡
// 브라우저 규칙상 첫 누름(탭·클릭·키) 뒤에만 소리가 난다
const FILES = ['step', 'stairs', 'outdoor', 'room', 'wind', 'switch', 'lamp', 'window', 'blanket'];
const BGM = ['audio/bgm_pure_intentions.mp3', 'audio/bgm_peace.mp3'];

export class Sound {
  constructor(base = 'audio/') {
    this.base = base; this.on = false; this.ready = false; this.buf = {}; this.loops = {};
    this.bgmIdx = 0; this.bgm = null; this.bgmVol = 0.32;
  }
  async unlock() {
    if (this.ready) { if (this.ctx.state !== 'running') await this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.ready = true;
    await Promise.all(FILES.map(async n => {
      try { const r = await fetch(this.base + n + '.mp3'); this.buf[n] = await this.ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('소리 못 읽음', n); }
    }));
    for (const n of ['outdoor', 'room', 'wind']) this.startLoop(n);
    this.bgm = new Audio(BGM[0]); this.bgm.preload = 'auto';
    this.bgm.addEventListener('ended', () => { this.bgmIdx = (this.bgmIdx + 1) % BGM.length; this.bgm.src = BGM[this.bgmIdx]; this.on && this.bgm.play().catch(() => {}); });
    this.bgm.volume = this.bgmVol;
  }
  startLoop(n) {
    if (!this.buf[n] || this.loops[n]) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.buf[n]; s.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0; s.connect(g).connect(this.master); s.start();
    this.loops[n] = g;
  }
  async setOn(v) {
    this.on = v;
    if (v) { await this.unlock(); if (this.ctx) this.master.gain.setTargetAtTime(1, this.ctx.currentTime, 0.1); this.bgm && this.bgm.play().catch(() => {}); }
    else { if (this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); this.bgm && this.bgm.pause(); }
  }
  // 바깥/집 안/창가 바람의 크기를 부드럽게 바꾼다 (0~1)
  mix({ outdoor = 0, room = 0, wind = 0 }) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const set = (n, v) => this.loops[n] && this.loops[n].gain.setTargetAtTime(v, t, 0.6);
    set('outdoor', outdoor * 0.55); set('room', room * 0.5); set('wind', wind * 0.45);
  }
  // 한 번 소리. 발소리는 계단 원본(1-8)에서 정점마다 잘라 둔 한 걸음을 높낮이만 살짝 바꿔 쓴다
  play(n, { vol = 1, rate = 1, offset = 0, dur } = {}) {
    if (!this.on || !this.ctx || !this.buf[n]) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.buf[n]; s.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = vol; s.connect(g).connect(this.master);
    s.start(0, offset, dur);
  }
  step(surface) {
    const r = 0.92 + Math.random() * 0.16;
    if (surface === 'stairs') this.play('step', { vol: 0.95, rate: r * 0.95 });
    else if (surface === 'outside') this.play('step', { vol: 0.55, rate: r * 1.08 });
    else this.play('step', { vol: 0.45, rate: r * 1.15 });
  }
}
