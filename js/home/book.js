// 넘어가는 3D 책 — 책장 한 장을 세로로 9조각 내어 조각마다 조금씩 더 돌려 종이가 휘게 한다(무거운 3D 엔진 없이 화면 기본 기능만 씀)
// 넘기는 동안에만 조각을 만들고, 끝나면 평평한 종이 한 장으로 되돌려 휴대폰에서도 가볍다
const N = 9, LEAD = 0.34; // LEAD = 종이 바깥쪽이 안쪽보다 먼저 들리는 정도
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

// pages: 쪽 요소 배열(짝수) · cover: 앞표지 · end: 면지(표지 안쪽·맨 뒤)를 만드는 함수
export function makeBook(root, { pages, cover, end, onTurn }) {
  root.innerHTML = '<div class="bk"><div class="bk-left"></div><div class="bk-right"></div><div class="bk-cast"></div><div class="bk-leaf"></div></div>';
  const bk = root.firstChild, L = bk.children[0], R = bk.children[1], cast = bk.children[2], leafBox = bk.children[3];
  // 값은 그 요소에 바로 적는다(책 전체에 변수로 적으면 장면마다 모든 쪽을 다시 계산해 느린 휴대폰에서 버벅였음)
  const slide = (o) => { bk.style.transform = single || o === 1 ? '' : `translateX(${(o - 1) * W / 2}px)`; };
  let single = false, pos = -1, W = 0, busy = false, drag = null, raf = 0; // pos -1 = 덮인 책
  const last = () => single ? pages.length - 1 : pages.length / 2;
  const at = (i) => i < 0 || i >= pages.length ? end(i < 0) : pages[i].cloneNode(true);
  const rightOf = (p) => p < 0 ? cover.cloneNode(true) : at(single ? p : 2 * p);
  const blank = () => { const d = document.createElement('div'); d.className = 'pg'; return d; }; // 휴대폰은 한 쪽씩 보이므로 종이 뒷면은 빈 줄 종이
  const leftOf = (p) => p < 0 ? null : single ? (p ? blank() : end(true)) : at(2 * p - 1);

  function size() {
    const b = root.getBoundingClientRect(); single = b.width < 720;
    const w = Math.min(single ? b.width - 28 : (b.width - 90) / 2, b.height / 1.42);
    W = Math.floor(w / N) * N; bk.style.setProperty('--w', W + 'px'); bk.classList.toggle('single', single);
  }
  function rest() {
    leafBox.replaceChildren(); L.replaceChildren(); R.replaceChildren();
    const l = leftOf(pos); if (l && !single) L.append(l);
    R.append(rightOf(pos)); bk.classList.toggle('closed', pos < 0); bk.classList.toggle('atend', pos === last());
    slide(pos < 0 ? 0 : 1); cast.style.opacity = 0;
    onTurn?.({ pos, last: last(), single, pages: pages.length });
  }
  // 넘어갈 한 장을 만든다(from → from+1 사이의 장). 표지는 휘지 않는 한 판
  function leaf(from) {
    const hard = from < 0, n = hard ? 1 : N, w = W / n, bars = [];
    const front = rightOf(from), back = leftOf(from + 1); let parent = leafBox; leafBox.replaceChildren();
    for (let k = 0; k < n; k++) {
      const s = document.createElement('div'); s.className = 'strip'; s.shade = []; s.style.cssText = `width:${w}px;left:${k ? w : 0}px`;
      for (const [cls, src, off] of [['f', front, -k * w], ['b', back, -(W - (k + 1) * w)]]) {
        const face = document.createElement('div'), inner = src.cloneNode(true); face.className = 'face ' + cls; face.style.width = w + (hard ? 0 : 0.7) + 'px';
        inner.style.marginLeft = off + 'px'; const a = document.createElement('i'), b = document.createElement('i'); b.className = 'r'; s.shade.push([a, b]); face.append(inner, a, b); s.append(face);
      }
      parent.append(s); parent = s; bars.push(s);
    }
    leafBox.className = 'bk-leaf' + (hard ? ' hard' : '');
    return (p) => { // p 0 = 오른쪽에 평평, 1 = 왼쪽에 평평
      let prev = 0; const dim = [];
      for (let k = 0; k < n; k++) {
        const lead = hard ? 0 : LEAD, a = 180 * ease(clamp(p * (1 + lead) - lead * (1 - (k + 0.5) / n), 0, 1));
        bars[k].style.transform = `rotateY(${-(a - prev)}deg)`; prev = a;
        dim.push(Math.sin(a * Math.PI / 180) * 0.32);
      }
      // 조각 사이 음영이 이어지게 양 끝 값을 이웃과 맞춘다
      for (let k = 0; k < n; k++) { const l = ((dim[k] + (dim[k - 1] ?? dim[k])) / 2).toFixed(3), r = ((dim[k] + (dim[k + 1] ?? dim[k])) / 2).toFixed(3), [f, b] = bars[k].shade; f[0].style.opacity = b[1].style.opacity = l; f[1].style.opacity = b[0].style.opacity = r; }
      cast.style.opacity = (Math.sin(p * Math.PI) * 0.7).toFixed(3); if (hard) slide(p);
    };
  }
  function start(dir) { // 넘기기 준비: 아래에 깔릴 쪽을 먼저 놓는다
    const from = dir > 0 ? pos : pos - 1; if (from < -1 || from >= last()) return null;
    const set = leaf(from), l = leftOf(from), under = rightOf(from + 1);
    L.replaceChildren(); if (l && !single && from >= 0) L.append(l);
    R.replaceChildren(under); bk.classList.toggle('closed', from < 0); slide(from < 0 && dir > 0 ? 0 : 1);
    return { from, set, dir };
  }
  function run(t, p0, p1, done) {
    busy = true; cancelAnimationFrame(raf); const t0 = performance.now(), ms = Math.max(240, (t.from < 0 ? 1100 : 820) * Math.abs(p1 - p0));
    const tick = (now) => { const k = clamp((now - t0) / ms, 0, 1); t.set(p0 + (p1 - p0) * (t.from < 0 ? k : 1 - (1 - k) ** 1.6)); if (k < 1) raf = requestAnimationFrame(tick); else { busy = false; done(); } };
    raf = requestAnimationFrame(tick);
  }
  const settle = (t, p1) => { pos = p1 ? t.from + 1 : t.from; rest(); };
  function turn(dir) { if (busy || drag?.t) return; const t = start(dir); if (!t) return; const a = dir > 0 ? 0 : 1; t.set(a); run(t, a, 1 - a, () => settle(t, 1 - a)); }

  // 손가락으로 끌면 종이가 따라오고, 놓으면 넘어가거나 되돌아간다. 살짝 누르면 한 장 넘긴다
  root.onpointerdown = (e) => { if (busy || e.button) return; drag = { x: e.clientX, id: e.pointerId, t: null, p: 0, at: performance.now() }; };
  root.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x;
    if (!drag.t) { if (Math.abs(dx) < 8) return; drag.t = start(dx < 0 ? 1 : -1); if (!drag.t) { drag = null; return; } root.setPointerCapture(e.pointerId); }
    const q = clamp((drag.t.dir > 0 ? -dx : dx) / (W * (single ? 0.95 : 1.5)), 0, 1); drag.p = drag.t.dir > 0 ? q : 1 - q; drag.q = q; drag.t.set(drag.p);
  };
  const up = (e) => {
    if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null;
    if (!d.t) { if (e.type === 'pointerup') { const b = bk.getBoundingClientRect(); turn(pos < 0 || e.clientX > b.left + b.width * (single ? 0.3 : 0.5) ? 1 : -1); } return; }
    const quick = performance.now() - d.at < 280, go = d.q > (quick ? 0.06 : 0.3), p1 = go === (d.t.dir > 0) ? 1 : 0; run(d.t, d.p, p1, () => settle(d.t, p1));
  };
  root.onpointerup = up; root.onpointercancel = up;
  const ro = new ResizeObserver(() => { if (busy) return; const was = single, cur = pos; size(); if (was !== single && cur > 0) pos = single ? Math.max(0, 2 * cur - 1) : Math.ceil(cur / 2); rest(); });
  size(); rest(); ro.observe(root);
  return { next: () => turn(1), prev: () => turn(-1), destroy: () => { ro.disconnect(); cancelAnimationFrame(raf); root.replaceChildren(); } };
}
