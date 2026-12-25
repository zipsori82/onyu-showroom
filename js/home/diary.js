// 온유의 일기장 — 편마다 책 한 권. 덮인 책을 누르면 가운데에 펼쳐지고 한 장씩 넘긴다
// 새 일기 = data/diary/<편>.json 하나 + data/episodes.json 그 편에 "diary" 한 줄
import { makeBook } from './book.js';
import { DOODLES } from './doodles.js';

const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };

export async function mountDiary(eps, { esc, publishNote }) {
  const have = eps.filter(e => e.diary); if (!have.length) return;
  const books = await Promise.all(have.map(async e => ({ e, pn: publishNote(e.publishAt), b: await fetch('data/' + e.diary).then(r => r.json()) })));
  // 손글씨 규칙: ~~지운 말~~, __밑줄__
  const ink = (t) => esc(t).replace(/~~(.+?)~~/g, '<s>$1</s>').replace(/__(.+?)__/g, '<u>$1</u>');
  const block = (x) => {
    if (x.d) return `<h4>${ink(x.d)}${x.w ? `<small>${ink(x.w)}</small>` : ''}</h4>`;
    if (x.p) return `<p>${ink(x.p)}</p>`;
    if (x.note) return `<p class="note">${ink(x.note)}</p>`;
    if (x.ol) return `<ol>${x.ol.map(i => `<li>${ink(i)}</li>`).join('')}</ol>`;
    if (x.todo) return `<ul>${x.todo.map(i => `<li>${ink(i)}</li>`).join('')}</ul>`;
    if (x.sum) return `<table>${x.sum.map(r => `<tr><td>${ink(r[0])}</td><td>${ink(r[1])}</td></tr>`).join('')}</table>`;
    if (x.photo) return `<img class="snap" src="${esc(x.photo)}" alt="" draggable="false" style="--r:${+x.rot || 0}deg">`;
    return DOODLES[x.doodle] || '';
  };
  const cover = (b, ep) => el('pg cover', `<div class="label"><small>${esc(ep)}</small><b>${esc(b.name)}</b><span>온유</span></div>`);

  const cloak = (b, live) => live ? b : { ...b, name: '아직 비밀' }; // 공개 전에는 표지 이름을 가린다(2편 결말이 새지 않게)
  const shelf = document.getElementById('shelf');
  shelf.innerHTML = books.map(({ e, b, pn }, i) => `<button class="vol${pn.live ? '' : ' shut'}" data-i="${i}" style="--c:${esc(b.color)}"${pn.live ? '' : ' disabled'}>
    <span class="vol3d"><span class="vol-back"></span><span class="vol-paper"></span><span class="vol-front">${cover(cloak(b, pn.live), e.d.label).innerHTML}</span></span>
    <span class="vol-name"><b>${esc(b.no)}. ${esc(cloak(b, pn.live).name)}</b><small>${pn.live ? '눌러서 펼치기' : esc(pn.text.replace(' 공개 예정', '에 열려요'))}</small></span></button>`).join('');

  const dlg = document.getElementById('diaryBox'), stage = dlg.querySelector('.bk-stage'), q = (s) => dlg.querySelector(s); let book = null;
  shelf.querySelectorAll('.vol:not([disabled])').forEach(v => v.onclick = () => {
    const { e, b } = books[+v.dataset.i], n = b.pages.length;
    dlg.style.setProperty('--c', b.color); q('.bk-title').textContent = `${b.no}. ${b.name}`; dlg.showModal(); document.documentElement.classList.add('reading'); // 읽는 동안 뒤의 3D 집을 멈춘다(휴대폰 버벅임 막기)
    const pages = b.pages.map((p, k) => el('pg ' + (k % 2 ? 'odd' : 'even'), `<div class="ink">${p.map(block).join('')}</div><em>${k + 1}</em>`));
    const end = (front) => el('pg endpaper' + (front ? ' front' : ''));
    book = makeBook(stage, { pages, cover: cover(b, e.d.label), end, onTurn: ({ pos, last, single }) => {
      q('.bk-prev').disabled = pos < 0; q('.bk-next').disabled = pos >= last;
      q('.bk-count').textContent = pos < 0 ? '표지' : single ? `${pos + 1} / ${n}` : `${Math.max(1, 2 * pos)}${pos > 0 && pos < last ? '–' + (2 * pos + 1) : ''} / ${n}`;
    } });
    const mine = book; (document.fonts?.load ? document.fonts.load('24px "Nanum Pen Script"', '온유') : Promise.resolve()).finally(() => setTimeout(() => { if (book === mine) mine.next(); }, 450));
  });
  q('.bk-next').onclick = () => book?.next(); q('.bk-prev').onclick = () => book?.prev(); q('.bk-close').onclick = () => dlg.close();
  dlg.onkeydown = (ev) => { if (ev.key === 'ArrowRight') book?.next(); if (ev.key === 'ArrowLeft') book?.prev(); };
  dlg.onclose = () => { book?.destroy(); book = null; document.documentElement.classList.remove('reading'); };
}
