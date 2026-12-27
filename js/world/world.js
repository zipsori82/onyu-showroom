// 온유의 세상 — 홈의 첫 화면. 화면을 내리면 1편부터 차례로 장소 안으로 들어간다. 장면·글·메모는 data/world/*.json 만 고치면 된다
import { createGL } from './gl.js';
import { makeCamera, cl, ss, mix } from './camera.js';
import { Scene } from './scene.js';
import { mountLook } from './look.js';
import { mountNotes } from './notes.js';
import { mountSound } from './sound.js';
import { mountOutro } from './outro.js';
import { mountSettle } from './settle.js';
const STEP = 1.35, HOLD = .66; // 장면 하나 = 화면 1.35장 길이, 그 가운데 앞 66% 는 머물고 나머지에서 다음 장소로 넘어간다
const $ = (id) => document.getElementById(id);
const saved = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

export async function mountWorld(E, { esc, publishNote }) {
  const root = $('world'), pin = root.querySelector('.w-pin'), cv = $('worldCanvas'), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('preview');
  const G = createGL(cv); if (!G) { root.classList.add('flat'); return null; }
  const get = (f) => fetch('data/world/' + f).then(r => r.json());
  const open = E.episodes.filter(e => e.world && (local || publishNote(e.publishAt).live)), locked = E.episodes.find(e => e.world && !open.includes(e));
  const parts = await Promise.all([...open.map(e => get(e.world)), get('outro.json')]);
  const S = []; parts.forEach((p, k) => p.scenes.forEach((d, i) => { const s = new Scene(G, d); s.ep = open[k]; s.part = p; s.first = i === 0; S.push(s); }));
  const N = S.length; root.style.setProperty('--world-h', `${((N - 1) * STEP + 1) * 100}lvh`);

  // 글 칸: 장면마다 한 덩어리
  const cap = $('worldCaps'); cap.innerHTML = S.map((s, i) => `<article class="cap${i ? '' : ' hello'}${s.d.outro ? ' out' : ''}" data-i="${i}">${s.first && s.part.chapter ? `<p class="chap">${esc(s.part.chapter)}</p>` : ''}<${i ? 'h2' : 'h1'}>${esc(s.d.line).replace(/\n/g, '<br>')}</${i ? 'h2' : 'h1'}>${s.d.sub ? `<p class="sub">${esc(s.d.sub).replace(/\n/g, '<br>')}</p>` : ''}${s.d.links ? `<p class="go">${s.d.links.map(l => `<a class="wbtn" href="${esc(l.href)}">${esc(l.text)}</a>`).join('')}</p>` : ''}</article>`).join('');
  const caps = [...cap.children]; $('worldEnter').hidden = false; caps[0].append($('worldEnter'));
  // 아래 길잡이: 편마다 한 칸
  const rail = $('worldRail'); let at = 0; rail.innerHTML = parts.map((p, k) => { const a = at; at += p.scenes.length; return `<button data-a="${a}" data-n="${p.scenes.length}" style="flex:${p.scenes.length}"><i></i><span>${esc(p.short)}</span></button>`; }).join(''); const bars = [...rail.children];

  let calm = matchMedia('(prefers-reduced-motion: reduce)').matches && saved('onyu-motion') !== 'on' && new URLSearchParams(location.search).get('motion') !== 'on';
  const look = mountLook(pin), notes = mountNotes(S, { root: $('worldNotes'), count: $('worldCount'), esc, saved }), sound = mountSound($('worldSound')), outro = mountOutro({ root: caps[N - 1], pin, notes, locked, publishNote, esc, sound, scene: S[N - 1] });
  const lvh = () => root.offsetHeight / ((N - 1) * STEP + 1);
  const scrollOf = (i) => root.offsetTop + i * STEP * lvh() + (i && i < N - 1 ? lvh() * STEP * .12 : 0);
  let fly = null; function go(i, sec = 2.6) { i = cl(i, 0, N - 1); const a = scrollY, b = scrollOf(i); if (calm) { scrollTo({ top: b, behavior: 'instant' }); return; } fly = { a, b, t: 0, sec }; }
  for (const k of ['wheel', 'touchstart', 'keydown']) addEventListener(k, () => { fly = null; }, { passive: true });
  bars.forEach(b => b.onclick = () => go(+b.dataset.a, 1.8));
  $('worldNext').onclick = () => { const i = Math.round(P); if (i >= N - 1) $('episodes').scrollIntoView({ behavior: calm ? 'instant' : 'smooth' }); else go(Math.floor(P + .35) + 1, 3.4); };
  const start = (withSound) => { saved('onyu-motion', 'on'); calm = false; root.classList.remove('calm'); look.startTilt(); if (withSound) sound.on(); go(1, 5.2); };
  $('enterSound').onclick = () => start(true); $('enterQuiet').onclick = () => start(false); root.classList.toggle('calm', calm);
  pin.addEventListener('keydown', e => { if (e.target.closest('button,a')) return; if (e.key === 'ArrowLeft') look.drag = cl(look.drag - .25, -1, 1); if (e.key === 'ArrowRight') look.drag = cl(look.drag + .25, -1, 1); });

  // 화질: 큰 화면은 점 2배까지, 느리면 스스로 낮춘다(버벅이지 않는 것이 먼저)
  let q = 1, slow = 0, fast = 0; const fit = () => { const w = pin.clientWidth, h = pin.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), lim = Math.min(1, Math.sqrt(2.6e6 / (w * h * dpr * dpr))); G.size(Math.max(2, Math.round(w * dpr * lim * q)), Math.max(2, Math.round(h * dpr * lim * q))); };
  new ResizeObserver(fit).observe(pin); fit();
  let hinted = false, P = 0, seen = true, last = performance.now(), cur = -1; new IntersectionObserver(es => { seen = es[0].isIntersecting; if (!seen) { S.forEach((s, i) => s.need(Math.abs(i - Math.round(P)) < 2 ? 1 : 0)); sound.scene(null); } else wake(); }, { rootMargin: '10%' }).observe(root);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && seen) wake(); else sound.scene(null); });
  const cam = makeCamera({ G, pin, look, calm: () => calm }), settle = mountSettle({ hold: HOLD });
  let probe = new URLSearchParams(location.search).has('fps') ? [] : null;
  let raf = 0; const wake = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(tick); }; // 고리는 늘 하나만 돈다
  function tick(now) {
    if (!seen || document.hidden) return; const dt = cl((now - last) / 1000, 0, .1), ms = now - last; last = now;
    if (fly) { fly.t += dt / fly.sec; const t = cl(fly.t); scrollTo({ top: mix(fly.a, fly.b, t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2), behavior: 'instant' }); if (t >= 1) fly = null; }
    const goal = cl((scrollY - root.offsetTop) / (lvh() * STEP) + .002, 0, N - 1); P += (goal - P) * (calm ? 1 : 1 - Math.exp(-dt * 7)); P = cl(P, 0, N - 1); if (Math.abs(goal - P) < 1e-3) P = goal; look.step(dt);
    const gi = Math.floor(goal), rest = settle(dt, goal - gi, !!fly); if (rest) fly = { a: scrollY, b: rest.next ? scrollOf(gi + 1) : root.offsetTop + (gi + rest.f) * STEP * lvh(), t: 0, sec: 1.1 };
    const i = Math.min(N - 1, Math.floor(P)), f = P - i, out = i < N - 1 ? cl((f - HOLD) / (1 - HOLD)) : 0, A = S[i], B = S[i + 1], time = now / 1000;
    S.forEach((s, k) => s.need(k === i ? 3 : k === i + 1 ? (out > 0 ? 3 : 2) : k === i - 1 || k === i + 2 ? 1 : 0)); A.frame(); if (B && out > 0) B.frame();
    G.clear(.045, .05, .065); const oA = cam(A, Math.min(1, f / HOLD), time, out), kind = calm ? 'fade' : A.d.exit || 'fade', dim = outro.dim();
    if (A.t) {
      if (out <= 0) G.draw(A, { ...oA, dim: i === N - 1 ? dim : 1 });
      else if (kind === 'scatter') { G.draw(A, { ...oA, alpha: 1 - ss(.0, .1, out) }); G.draw(A, { ...oA, burst: Math.max(.001, out * 1.12), flow: 1 }); }
      else G.draw(A, { ...oA, alpha: 1 });
    }
    if (B?.t && out > 0) { const oB = cam(B, 0, time, 0);
      if (kind === 'scatter') { const b = 1 - ss(.22, .92, out); if (out > .22) G.draw(B, { ...oB, burst: Math.max(.001, b * 1.05), flow: -1 }); if (out > .84) G.draw(B, { ...oB, alpha: ss(.84, .98, out) }); }
      else { const a = kind === 'through' ? ss(.45, .92, out) : ss(.15, .95, out); if (kind === 'through') oB.eye[2] += (1 - ss(.45, 1, out)) * .12; G.draw(B, { ...oB, alpha: a }); } }
    if (P < N - 1.3) outro.leave();
    // 글과 메모
    caps.forEach((c, k) => { const x = k === i ? (k ? ss(0, .1, f) : 1) * (1 - ss(HOLD - .04, HOLD + .1, f)) : k === i + 1 ? ss(.93, 1, f) * .3 : 0; const v = k === N - 1 && i === N - 1 ? 1 : x; if (c._v !== v) { c._v = v; c.style.opacity = v.toFixed(3); c.style.visibility = v < .01 ? 'hidden' : 'visible'; c.style.transform = calm ? '' : `translate3d(0,${((1 - v) * (k === i && f > .3 ? -18 : 18)).toFixed(1)}px,0)`; } });
    notes.place(i, out > 0 || !A.t ? 0 : ss(i ? .1 : 0, i ? .2 : .01, f) || (i === N - 1 ? 1 : 0), oA);
    if (i === 1 && !look.touched && !hinted) { hinted = true; $('worldCount').dataset.hint = matchMedia('(pointer:coarse)').matches ? '옆으로 밀면 둘러볼 수 있어요' : '마우스를 움직이면 둘러볼 수 있어요'; } else if (hinted && (look.touched || i > 2)) delete $('worldCount').dataset.hint;
    bars.forEach(b => { const x = cl((P + (P >= N - 1 ? 1 : 0) - b.dataset.a) / b.dataset.n); b.firstChild.style.transform = `scaleX(${x})`; b.classList.toggle('on', P >= b.dataset.a - .3 && P < +b.dataset.a + +b.dataset.n - .3); });
    $('worldNext').textContent !== (P > N - 1.2 ? '영상 보기' : '다음 장소') && ($('worldNext').textContent = P > N - 1.2 ? '영상 보기' : '다음 장소'); const near = out > .5 && B ? i + 1 : i; if (near !== cur) { cur = near; look.reset(); } sound.scene(S[near].d.sound); if (A.t) root.classList.add('ready');
    // 버벅임 재기: 45장 가운데 30장 넘게 느리면 한 단계 낮추고, 오래 빠르면 다시 올린다
    if (ms < 200) { slow += ms > 24 ? 1 : -.5; fast += ms < 19 ? 1 : -4; slow = Math.max(0, slow); fast = Math.max(0, fast); if (slow > 30 && q > .5) { q *= .82; slow = fast = 0; fit(); } if (fast > 900 && q < 1) { q = Math.min(1, q * 1.15); fast = 0; fit(); } }
    if (probe) { probe.push(ms); if (probe.length >= 120) { const m = probe.sort((x, y) => x - y); document.title = $('worldCount').dataset.hint = `가운데 ${m[60].toFixed(0)} 느린 ${m[114].toFixed(0)} 화질 ${q.toFixed(2)}`; probe = []; } } // ?fps=1 점검할 때만
    world.stat = { P, i, out, q, ms, w: cv.width, h: cv.height }; raf = requestAnimationFrame(tick);
  }
  const world = { S, go, look, stat: {}, get calm() { return calm; } }; window.__world = world; S[0].need(1); S[1]?.need(1); wake(); return world;
}
