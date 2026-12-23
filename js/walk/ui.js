// 화면 위 단추·안내·상품 카드 — 3D와 따로 두어 화면 글자만 고칠 때 여기만 본다
import * as THREE from '../../vendor/three.module.min.js';

const $ = (id) => document.getElementById(id);

export function makeUI(handlers) {
  const ui = { view: 'tp' };
  document.querySelectorAll('.views button').forEach(b => b.addEventListener('click', () => { ui.setView(b.dataset.v); handlers.onView(b.dataset.v); }));
  $('prevSt').onclick = () => handlers.onStage(-1);
  $('nextSt').onclick = () => handlers.onStage(1);
  $('goRoom').onclick = () => handlers.onGo();
  $('snd').onclick = () => handlers.onSound();
  $('cardX').onclick = () => ui.hideCard();
  $('startSound').onclick = () => handlers.onStart(true);
  $('startMute').onclick = () => handlers.onStart(false);
  const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  if (touch) document.body.classList.add('touch');
  const how = touch ? '왼쪽 아래 동그라미로 걷고, 화면을 끌어 둘러봐요.' : 'W·A·S·D(또는 화살표)로 걷고, 끌어서 둘러봐요. 바퀴로 거리 조절.';
  ui.shop = false; $('how').textContent = how;
  ui.setShop = (on) => { ui.shop = on; $('how').textContent = how + (on ? ' 주황 점을 누르면 그 물건이 나와요.' : ''); };

  ui.setView = (v) => { ui.view = v; document.querySelectorAll('.views button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); };
  ui.setWhere = (t) => { if ($('where').textContent !== t) $('where').textContent = t; };
  ui.setSound = (on) => { $('snd').textContent = on ? '소리 켬' : '소리 끔'; $('snd').setAttribute('aria-pressed', on); };
  ui.setStage = (room, i, yt) => {
    const st = room.stages[i];
    $('stEp').textContent = `${room.label} · ${room.space.split('·')[0].trim()} · ${i + 1}/${room.stages.length}`;
    $('stName').textContent = st.name; $('stDesc').textContent = st.desc || '';
    $('prevSt').disabled = i === 0; $('nextSt').disabled = i === room.stages.length - 1;
    const a = $('ytLink'); a.href = `https://youtu.be/${yt}?t=${st.t}`; a.textContent = '이 장면 영상으로 ↗';
  };
  ui.setGo = (t) => { $('goRoom').textContent = t; };
  let hintT = 0;
  ui.hint = (t, ms = 2600) => { const h = $('hint'); h.textContent = t; h.classList.add('show'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('show'), ms); };
  ui.showCard = (p, kind) => {
    $('cardKind').textContent = kind || '영상 속 그 물건'; $('cardName').textContent = p.name;
    $('cardColor').textContent = p.color || '-'; $('cardSize').textContent = p.size || '-';
    $('cardPrice').textContent = p.price ? `${p.price}${p.checked ? ` (${p.checked})` : ''}` : '확인 중';
    $('cardTip').textContent = p.tip || '';
    const b = $('cardBuy');
    if (p.url) { b.href = p.url; b.textContent = '쿠팡에서 보기'; b.classList.remove('off'); }
    else { b.removeAttribute('href'); b.textContent = '링크 준비 중'; b.classList.add('off'); }
    $('card').hidden = false;
  };
  ui.hideCard = () => { $('card').hidden = true; };
  ui.ready = () => { $('loading').classList.add('done'); };
  ui.closeIntro = () => $('intro').classList.add('gone');
  return ui;
}

// 주황 핀(눌러서 상품 보기) — 영상 속 쇼룸 핀과 같은 색
export function pinSprite(n) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  g.fillStyle = 'rgba(224,112,58,.25)'; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill();
  g.fillStyle = '#e0703a'; g.beginPath(); g.arc(48, 48, 28, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 48, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(0.16, 0.16, 1); s.renderOrder = 10; return s;
}
