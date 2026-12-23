// 홈 — episodes.json과 방 자료를 읽어 방 카드·이야기를 그린다. 새 편은 자료만 더하면 여기서 저절로 늘어난다
import { mountFilms } from './films.js';
import { mountDiary } from './diary.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 움직임: 회장님 PC처럼 '움직임 줄이기'가 켜져 있으면 끄고, 주소에 ?motion=on 이면 켬
const motionOn = new URLSearchParams(location.search).get('motion') === 'on' || !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (motionOn) {
  document.documentElement.classList.add('motion');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  queueMicrotask(() => document.querySelectorAll('.reveal').forEach(el => io.observe(el)));
}

function publishNote(when) {
  const at = when ? new Date(when) : null;
  if (!at || at <= new Date()) return { live: true, text: '' };
  const d = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric' }).format(at);
  return { live: false, text: `${d} 공개 예정` };
}

async function main() {
  const E = await fetch('data/episodes.json').then(r => r.json());
  const films = await Promise.all(E.episodes.map(async e => ({ ...e, d: await fetch('data/' + (e.room || e.story)).then(r => r.json()) })));
  const eps = films.filter(e => e.room); // 방을 꾸민 편 = 3D 집에 있는 편
  $('tagline').textContent = E.channel.tagline;
  $('ytChannel').href = E.channel.url; $('playlist').href = E.channel.playlist;
  $('cRooms').textContent = eps.length;
  const things = E.showProducts ? (await import('./things.js')).mountThings(eps, esc) : null;

  // 왼쪽: 방 카드(지금 있는 편) / 다음 편 자리
  let cur = eps.length - 1;
  $('roomCards').innerHTML = eps.map((e, i) => {
    const pn = publishNote(e.publishAt);
    return `<button class="card" data-i="${i}"><img src="${esc(e.d.thumb)}" alt="" loading="lazy"><div><small>${esc(e.d.label)} · ${esc(e.d.space.split('·')[0].trim())}</small><b>${esc(e.d.title.split('—')[0].trim())}</b><span>${esc(e.d.space)}${pn.live ? '' : ' · ' + esc(pn.text)}</span></div></button>`;
  }).join('');
  $('nextCards').innerHTML = (E.upcoming || []).filter(u => !E.episodes.some(e => e.id === u.id)).map(u => `<div class="card ghost"><div><small>${esc(u.id.replace('EP', 'EP.'))} · 다음 편</small><b>${esc(u.title)}</b><span>${esc(u.note || '')} — 3D 집에 주황 점선으로 자리가 미리 표시돼 있어요</span></div></div>`).join('');
  document.querySelector('.tabs').hidden = !$('nextCards').children.length; // 정해진 다음 편이 없으면 '다음 편' 단추를 숨긴다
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
    if (things) things(e);
  }

  show(cur, false);
  mountFilms(films, { esc, publishNote });
  mountDiary(films, { esc, publishNote });

  // 3D 안에서 방에 들어가면 알려 줌(나중에 카드 강조 등에 씀)
  addEventListener('message', ev => { if (ev.data && ev.data.type === 'onyu:roomEnter') console.log('방 입장', ev.data.room); });
}
main().catch(e => { console.error(e); $('roomCards').textContent = '자료를 불러오지 못했어요.'; });
