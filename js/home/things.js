// 홈 '영상 속 그 물건' 칸 — data/episodes.json 의 showProducts 가 true 일 때만 home.js 가 불러 쓴다
const html = `<section class="block" id="things">
  <div class="head"><small id="thingEp"></small><h2>영상 속 그 물건</h2><p>3D 방 안의 주황 점을 눌러도 같은 물건이 나와요.</p></div>
  <div class="things" id="thingList"></div>
  <p class="fine">이 페이지에는 쿠팡 파트너스 활동으로 일정액의 수수료를 받을 수 있는 링크가 들어갈 수 있어요. 가격은 확인한 날 기준이라 지금과 다를 수 있어요.</p>
</section>`;

export function mountThings(eps, esc) {
  document.querySelector('footer').insertAdjacentHTML('beforebegin', html);
  const n = eps.reduce((k, e) => k + (e.d.products || []).length, 0);
  document.querySelector('.chips').insertAdjacentHTML('beforeend', `<a href="#things">물건 <em>${n}</em></a>`);
  return (e) => {
    document.getElementById('thingEp').textContent = `${e.d.label} · THINGS`;
    document.getElementById('thingList').innerHTML = (e.d.products || []).map((p, k) => `<div class="thing"><span class="num">${k + 1}</span><b>${esc(p.name)}</b><span>${esc(p.color)} · ${esc(p.size)}</span><span class="price">${esc(p.price || '확인 중')}</span><span>${esc(p.checked || '')}</span><span class="go">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener sponsored">쿠팡에서 보기 ↗</a>` : '링크 준비 중'}</span></div>`).join('');
  };
}
