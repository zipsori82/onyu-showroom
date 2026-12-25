// 홈 '온유네 집' 칸 — 3D 집은 무거우니 누를 때만 연다. 방을 꾸민 편이 늘면 방 단추가 저절로 늘어난다
export function mountRooms(eps, { esc, publishNote }) {
  document.getElementById('cRooms').textContent = eps.length;
  document.getElementById('roomCards').innerHTML = eps.map(e => { const pn = publishNote(e.publishAt); return pn.live ? `<a href="walk.html?room=${esc(e.id)}&go=1"><b>${esc(e.d.space.split('·')[0].trim())}</b><span>${esc(e.d.label)}에서 꾸민 방</span></a>` : ''; }).join('');
}
