// 홈 — episodes.json과 방 자료를 읽어 방 카드·이야기·물건을 그린다. 새 편은 자료만 더하면 여기서 저절로 늘어난다
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// 움직임: 회장님 PC처럼 '움직임 줄이기'가 켜져 있으면 끄고, 주소에 ?motion=on 이면 켬
const motionOn = new URLSearchParams(location.search).get('motion') === 'on' || !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (motionOn) {
  document.documentElement.classList.add('motion');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  queueMicrotask(() => document.querySelectorAll('.reveal').forEach(el => io.observe(el)));
}

function publishNote(ep) {
  const at = ep.publishAt ? new Date(ep.publishAt) : null;
  if (!at || at <= new Date()) return { live: true, text: '' };
  const d = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric' }).format(at);
  return { live: false, text: `${d} 공개 예정` };
}

async function main() {
  const E = await fetch('data/episodes.json').then(r => r.json());
  const eps = await Promise.all(E.episodes.map(async e => ({ ...e, d: await fetch('data/' + e.room).then(r => r.json()) })));
  $('tagline').textContent = E.channel.tagline;
  $('ytChannel').href = E.channel.url;
  $('cRooms').textContent = eps.length;
  $('cThings').textContent = eps.reduce((n, e) => n + (e.d.products || []).length, 0);

  // 왼쪽: 방 카드(지금 있는 편) / 다음 편 자리
  let cur = eps.length - 1;
  $('roomCards').innerHTML = eps.map((e, i) => {
    const pn = publishNote(e);
    return `<button class="card" data-i="${i}"><img src="${esc(e.d.thumb)}" alt="" loading="lazy"><div><small>${esc(e.d.label)} · ${esc(e.d.space.split('·')[0].trim())}</small><b>${esc(e.d.title.split('—')[0].trim())}</b><span>${esc(e.d.space)}${pn.live ? '' : ' · ' + esc(pn.text)}</span></div></button>`;
  }).join('');
  $('nextCards').innerHTML = (E.upcoming || []).filter(u => !E.episodes.some(e => e.id === u.id)).map(u => `<div class="card ghost"><div><small>${esc(u.id.replace('EP', 'EP.'))} · 다음 편</small><b>${esc(u.title)}</b><span>${esc(u.note || '')} — 3D 집에 주황 점선으로 자리가 미리 표시돼 있어요</span></div></div>`).join('');
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('roomCards').hidden = b.dataset.tab !== 'rooms'; $('nextCards').hidden = b.dataset.tab !== 'next';
  });
  document.querySelectorAll('#roomCards .card').forEach(c => c.onclick = () => show(+c.dataset.i, true));
  $('prevRoom').onclick = () => show(cur - 1, true);
  $('nextRoom').onclick = () => show(cur + 1, true);

  function show(i, load) {
    cur = Math.max(0, Math.min(eps.length - 1, i)); const e = eps[cur];
    document.querySelectorAll('#roomCards .card').forEach(c => c.classList.toggle('on', +c.dataset.i === cur));
    $('nowEp').textContent = `${e.d.label} · ${e.d.space}`; $('nowTitle').textContent = e.d.title.split('—')[0].trim();
    $('prevRoom').disabled = cur === 0; $('nextRoom').disabled = cur === eps.length - 1;
    $('bigOpen').href = `walk.html?room=${e.id}&go=1`;
    if (load) $('walk').src = `walk.html?embed=1&room=${e.id}&at=room&stage=${Math.max(0, e.d.stages.length - 2)}`;
    story(e);
  }

  // 이야기: 장면 사진 + 그 장면 시각으로 바로 가는 영상 링크
  function story(e) {
    const pn = publishNote(e);
    $('epTitle').textContent = e.d.title;
    $('epMeta').textContent = `${e.d.summary}`;
    $('timeline').innerHTML = (e.d.story || []).map(s => `<li><a href="https://youtu.be/${e.youtube}?t=${s.t}" target="_blank" rel="noopener"><img src="${esc(s.img)}" alt="" loading="lazy"><div><small>${esc(s.act)} · ${mmss(s.t)}</small><p>${esc(s.sub)}</p></div></a></li>`).join('');
    $('watchBtn').href = `https://youtu.be/${e.youtube}`;
    $('watchNote').textContent = pn.live ? `${e.d.label} · ${mmss(e.d.durationSec)}` : `${pn.text} — 공개 전에는 영상이 열리지 않을 수 있어요`;
    $('thingList').innerHTML = (e.d.products || []).map((p, k) => `<div class="thing"><span class="num">${k + 1}</span><b>${esc(p.name)}</b><span>${esc(p.color)} · ${esc(p.size)}</span><span class="price">${esc(p.price || '확인 중')}</span><span>${esc(p.checked || '')}</span><span class="go">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener sponsored">쿠팡에서 보기 ↗</a>` : '링크 준비 중'}</span></div>`).join('');
  }
  show(cur, false);

  // 3D 안에서 방에 들어가면 알려 줌(나중에 카드 강조 등에 씀)
  addEventListener('message', ev => { if (ev.data && ev.data.type === 'onyu:roomEnter') console.log('방 입장', ev.data.room); });
}
main().catch(e => { console.error(e); $('roomCards').textContent = '자료를 불러오지 못했어요.'; });
