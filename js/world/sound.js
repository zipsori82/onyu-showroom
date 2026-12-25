// 장소의 소리 — 누르기 전에는 나지 않는다. 장소가 바뀌면 앞 소리가 잦아들고 다음 소리가 스며든다(파도는 회장님이 함덕에서 담은 진짜 소리)
const LOUD = { city: 2.5, dusk: 2.8, lane: 2.3, morning: 4, room: 2, sea: 1.2 }; // 녹음 크기가 달라 휴대폰 스피커에서도 비슷하게 들리게 맞춘다
export function mountSound(btn) {
  let bus = null;
  let ctx = null, on = false, want = null, now = null; const B = {}, load = (k) => B[k] ||= fetch(`world/sound/${k}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).catch(() => null);
  async function swap() {
    if (!ctx || (on ? want : null) === (now?.k ?? null)) return; const k = on ? want : null, old = now, t = ctx.currentTime; now = k ? { k } : null; if (old?.g) { old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, .5); old.s.stop(t + 3); } if (!k) return;
    const me = now, buf = await load(k); if (!buf || now !== me) return; me.s = ctx.createBufferSource(); me.s.buffer = buf; me.s.loop = true; me.g = ctx.createGain(); me.g.gain.value = 0; me.s.connect(me.g).connect(bus); me.s.start(0, Math.random() * buf.duration); me.g.gain.setTargetAtTime(LOUD[k] || 1, ctx.currentTime, .9);
  }
  const face = () => { btn.setAttribute('aria-pressed', on); btn.lastElementChild.textContent = on ? '소리 끄기' : '소리 켜기'; btn.setAttribute('aria-label', btn.lastElementChild.textContent); };
  const set = (v) => { on = v; if (on) { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (!bus) { bus = ctx.createDynamicsCompressor(); bus.threshold.value = -12; bus.ratio.value = 12; bus.connect(ctx.destination); } ctx.resume(); } face(); swap(); };
  btn.onclick = () => set(!on); face();
  return { on: () => set(true), scene(k) { k ||= null; if (k === want) return; want = k; if (k === null && now && ctx) { const o = now; now = null; o.g?.gain.setTargetAtTime(0, ctx.currentTime, .3); o.s?.stop(ctx.currentTime + 2); return; } swap(); }, click() { if (on) load('switch').then(b => { if (!b) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(); }); } };
}
