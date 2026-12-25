// 숨은 메모 — 장면 속 물건에 붙은 작은 불빛. 누르면 온유가 손으로 쓴 쪽지가 나온다. 찾은 것은 이 기기에만 기억한다
export function mountNotes(S, { root, count, esc, saved }) {
  let found = new Set(); try { found = new Set(JSON.parse(saved('onyu-notes') || '[]')); } catch {}
  const all = []; S.forEach((s, i) => (s.d.notes || []).forEach((n, k) => { const el = document.createElement('div'); el.className = 'note'; el.innerHTML = `<button aria-expanded="false" aria-label="${esc(n.on)}에 붙은 온유의 메모"><i></i></button><p>${esc(n.text).replace(/\n/g, '<br>')}</p>`; root.append(el); all.push({ i, n, el, key: `${s.d.id}:${k}` }); }));
  const show = () => { const f = all.filter(a => found.has(a.key)).length; count.textContent = f ? `찾은 메모 ${f} / ${all.length}` : `숨은 메모 ${all.length}장`; count.classList.toggle('full', f === all.length); };
  const close = (x) => all.forEach(a => { if (a !== x && a.open) { a.open = false; a.el.classList.remove('open'); a.el.firstChild.setAttribute('aria-expanded', 'false'); } });
  all.forEach(a => { if (found.has(a.key)) a.el.classList.add('seen'); a.el.firstChild.onclick = () => { a.open = !a.open; close(a); a.el.classList.toggle('open', a.open); a.el.firstChild.setAttribute('aria-expanded', a.open); if (a.open) { a.el.classList.add('seen'); found.add(a.key); saved('onyu-notes', JSON.stringify([...found])); show(); } }; });
  show(); let was = -1;
  return {
    done: () => found.size >= all.length && all.every(a => found.has(a.key)),
    place(i, v, o) {
      if (i !== was) { was = i; close(null); }
      const W = root.clientWidth, H = root.clientHeight;
      for (const a of all) { const p = a.i === i && v > .02 ? S[i].where(a.n.u, a.n.v, a.n.d, o) : null, ok = p && p[0] > .03 && p[0] < .97 && p[1] > .08 && p[1] < .93; if (!ok) { if (a.vis) { a.vis = false; a.el.style.visibility = 'hidden'; } continue; }
        a.vis = true; const x = p[0] * W, y = p[1] * H; a.el.style.visibility = 'visible'; a.el.style.opacity = v; a.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; if (a.open) { const b = a.el.lastChild, w = b.offsetWidth / 2 + 14; b.style.setProperty('--sx', `${Math.max(w - x, Math.min(W - w - x, 0)).toFixed(0)}px`); a.el.classList.toggle('below', y < b.offsetHeight + 110); } }
    },
  };
}
