// 홈 — 첫 화면(살아 있는 세상)·영상·일기장·집을 차례로 그린다. 새 편은 data/ 자료만 더하면 여기서 저절로 늘어난다
import { mountFilms } from './films.js';
import { mountDiary } from './diary.js';
import { mountRooms } from './rooms.js';
import { mountWorld } from '../world/world.js';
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
  mountWorld(E, { esc, publishNote }).catch(e => { console.error(e); $('world').classList.add('flat'); });
  // 머리줄 색: 세상 위에서는 투명, 밤 구역에서는 어둡게, 아침에는 밝게
  const over = (el, cls) => new IntersectionObserver(es => document.querySelector('.bar').classList.toggle(cls, es[0].isIntersecting), { rootMargin: '-32px 0px -94% 0px' }).observe(el);
  over($('world'), 'over'); over(document.querySelector('.nightfall'), 'dusk');
  const films = await Promise.all(E.episodes.map(async e => ({ ...e, d: await fetch('data/' + (e.room || e.story)).then(r => r.json()) })));
  const eps = films.filter(e => e.room); // 방을 꾸민 편 = 3D 집에 있는 편
  $('ytChannel').href = E.channel.url; $('playlist').href = E.channel.playlist;
  mountRooms(eps, { esc, publishNote });
  if (E.showProducts) (await import('./things.js')).mountThings(eps, esc)(eps.at(-1));
  mountFilms(films, { esc, publishNote });
  mountDiary(films, { esc, publishNote });
}
main().catch(e => { console.error(e); $('roomCards').textContent = '자료를 불러오지 못했어요.'; });
