// 홈 영상 칸 — 최신 편을 크게, 그 아래 1편부터 차례로. 공개 시각 전에는 썸네일과 공개 시각만 보이고, 시각이 지나면 저절로 영상으로 바뀐다
const FIRST = 6; // 이야기 장면은 먼저 이만큼만 보이고 나머지는 '장면 더 보기'
const $ = (id) => document.getElementById(id);
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export function mountFilms(eps, { esc, publishNote, onPick }) {
  let cur = eps.length - 1;
  $('cFilms').textContent = eps.length;
  $('filmList').innerHTML = eps.map((e, i) => {
    const pn = publishNote(e.publishAt);
    return `<button class="card" data-i="${i}"><img src="${esc(e.d.thumb)}" alt="" loading="lazy"><div><small>${esc(e.d.label)}</small><b>${esc(e.d.title.replace(' — ', '. '))}</b><span>${pn.live ? mmss(e.d.durationSec) : esc(pn.text)}</span></div></button>`;
  }).join('');
  document.querySelectorAll('#filmList .card').forEach(c => c.onclick = () => { pick(+c.dataset.i); $('episodes').scrollIntoView({ block: 'start' }); });

  function pick(i) {
    cur = i; const e = eps[i], pn = publishNote(e.publishAt), url = `https://youtu.be/${e.youtube}`;
    document.querySelectorAll('#filmList .card').forEach(c => c.classList.toggle('on', +c.dataset.i === i));
    $('filmEp').textContent = i === eps.length - 1 ? `${e.d.label} · 최신 이야기` : e.d.label;
    const [head, tail] = e.d.title.split(' — ');
    $('filmTitle').innerHTML = esc(head) + (tail ? `<br>${esc(tail)}` : '');
    $('filmNote').textContent = e.d.summary;
    $('filmScreen').innerHTML = pn.live
      ? `<iframe src="https://www.youtube.com/embed/${e.youtube}?rel=0" title="온유의 이사일기 ${esc(e.d.label)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`
      : `<img src="${esc(e.d.thumb)}" alt=""><b class="soon">${esc(pn.text)}</b>`;
    const shortLive = e.short && pn.live && publishNote(e.shortAt).live;
    $('filmLinks').innerHTML = (pn.live ? `<a class="btn dark" href="${url}" target="_blank" rel="noopener">유튜브에서 보기</a>` : '')
      + (shortLive ? `<a class="btn" href="https://youtube.com/shorts/${e.short}" target="_blank" rel="noopener">30초 쇼츠 보기</a>` : '');
    story(e, pn.live); onPick?.(e);
  }

  // 이야기: 장면 사진 + 그 장면 시각으로 바로 가는 영상 링크(공개 전 편은 내용을 미리 보이지 않는다)
  function story(e, live) {
    $('story').hidden = !live; document.querySelector('.chips a[href="#story"]').hidden = !live; if (!live) return;
    $('storyEp').textContent = `${e.d.label} · STORY`;
    const li = (e.d.story || []).map((s, k) => `<li${k >= FIRST ? ' class="later"' : ''}><a href="https://youtu.be/${e.youtube}?t=${s.t}" target="_blank" rel="noopener"><img src="${esc(s.img)}" alt="" loading="lazy"><div><small>${esc(s.act)} · ${mmss(s.t)}</small><p>${esc(s.sub)}</p></div></a></li>`);
    $('timeline').classList.remove('all'); $('timeline').innerHTML = li.join('');
    const m = $('moreScenes'); m.hidden = li.length <= FIRST; m.textContent = `장면 ${li.length - FIRST}개 더 보기`;
    m.onclick = () => { $('timeline').classList.add('all'); m.hidden = true; };
  }
  pick(location.hash === '#youtube-ep01' ? 0 : cur);
}
