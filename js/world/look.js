// 둘러보기 — 마우스, 손가락 옆으로 밀기, 휴대폰 기울이기, 화살표 단추를 하나의 눈길(x,y: -1~1)로 모은다. 세로로 밀면 화면이 그대로 내려간다
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export function mountLook(el) {
  const L = { x: 0, y: 0, tx: 0, ty: 0, drag: 0, touched: false, tilt: null };
  let px = 0, py = 0, id = null, g0 = null;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    if (e.pointerType === 'mouse' && id === null) { L.mx = (e.clientX - r.left) / r.width * 2 - 1; L.my = (e.clientY - r.top) / r.height * 2 - 1; L.mouse = true; }
    if (id === e.pointerId) { L.drag = cl(L.drag - (e.clientX - px) / r.width * 1.7, -1, 1); px = e.clientX; py = e.clientY; L.touched = true; }
  });
  el.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; id = e.pointerId; px = e.clientX; py = e.clientY; if (e.pointerType === 'mouse') el.classList.add('grab'); });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(k, e => { if (e.pointerId === id) { id = null; el.classList.remove('grab'); } });
  const tilt = e => { if (e.gamma == null) return; const turn = (screen.orientation?.angle || 0) === 0; const a = turn ? e.gamma : e.beta, b = turn ? e.beta : e.gamma; if (!g0) g0 = [a, b]; g0[0] += (a - g0[0]) * .004; g0[1] += (b - g0[1]) * .01; L.tilt = [cl((a - g0[0]) / 24, -1, 1), cl((b - g0[1]) / 24, -1, 1)]; };
  L.startTilt = async () => { const D = window.DeviceOrientationEvent; if (!D) return; if (D.requestPermission) { try { if (await D.requestPermission() !== 'granted') return; } catch { return; } } addEventListener('deviceorientation', tilt); };
  if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission && matchMedia('(pointer:coarse)').matches) addEventListener('deviceorientation', tilt);
  L.step = (dt) => { const m = L.mouse ? [L.mx * .55, L.my * .5] : [0, 0], t = L.tilt || [0, 0]; L.tx = cl(L.drag + m[0] + t[0], -1, 1); L.ty = cl(m[1] + t[1], -1, 1); const k = 1 - Math.exp(-dt * 5); L.x += (L.tx - L.x) * k; L.y += (L.ty - L.y) * k; };
  L.reset = () => { L.drag *= .0; };
  return L;
}
