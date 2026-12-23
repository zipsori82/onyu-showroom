// 누르기: 핀·소품 → 상품 카드, 온유 → 입은 옷 카드, 벽 스위치 → 형광등, 무드등 → 불 켜고 끄기 + 상품 카드
// 물건 카드는 data/episodes.json 의 showProducts 가 true 일 때만 나온다(불 켜고 끄기는 늘 됨)
// 상품 카드의 '쿠팡에서 보기'는 자료(data/rooms/*.json products[].url)에 주소가 들어오면 저절로 열린다
import * as THREE from '../../vendor/three.module.min.js';

export function setupPick({ ctl, canvas, camera, pins, rooms, onyu, ui, sound, getRoom, isStarted }) {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const card = (rr, idx, kind) => {
    const pr = ui.shop && rr && rr.room.products[idx]; if (!pr) { ui.hideCard(); return; }
    ui.showCard(pr, kind); sound.play('switch', { vol: 0.35, rate: 1.4 });
  };
  const within = (o, top) => { for (; o; o = o.parent) if (o === top) return true; return false; };

  ctl.onTap = (cx, cy) => {
    if (!isStarted()) return;
    const r = canvas.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
    const ph = ray.intersectObjects(pins.filter(s => s.visible), false)[0];
    if (ph) { const { pin, room: rr } = ph.object.userData; card(rr, pin.product, `${rr.room.label} 속 그 물건`); return; }
    const room = getRoom(); if (!room) return;
    const objs = rooms.flatMap(rr => rr.props.filter(h => h.visible));
    if (room.switchMesh) objs.push(room.switchMesh);
    if (onyu.card && onyu.group.visible) objs.push(onyu.card);
    // 온유 판은 네모라서 몸 밖(투명한 곳)을 누르면 뒤의 물건으로 넘긴다
    const h = ray.intersectObjects(objs, true).find(x => x.object !== onyu.card || onyu.opaqueAt(x.uv));
    if (!h || h.distance > 5) { ui.hideCard(); return; }
    if (h.object === room.switchMesh) {
      room.setLights(!room.state.ceilOn, room.state.lampOn); sound.play('switch'); ui.hint(room.state.ceilOn ? '형광등 켬' : '형광등 끔'); return;
    }
    if (h.object === onyu.card) { card(room, room.room.onyuProduct, '온유가 입은 옷'); return; }
    let o = h.object; while (o && o.userData.product === undefined) o = o.parent;
    if (!o) { ui.hideCard(); return; }
    const rr = o.userData.room;
    if (rr.lampSwitch && within(h.object, rr.lampSwitch)) {
      rr.setLights(rr.state.ceilOn, !rr.state.lampOn); sound.play('lamp'); ui.hint(rr.state.lampOn ? '무드등 켬 · 2700K' : '무드등 끔');
    }
    card(rr, o.userData.product, `${rr.room.label} 속 그 물건`);
  };
}

// 핀 보이기: 이 방 단계·7m 안에서만, 벽 뒤나 온유 몸 뒤에 있으면 숨김(핀은 맨 위에 그려져 온유 머리 위에 찍혀 보였음, 12/19 3차 검수)
const pinRay = new THREE.Raycaster(), pinDir = new THREE.Vector3();
export function updatePins(pins, camera, blockers, onyu, started) {
  const body = onyu.card && onyu.group.visible && onyu.card.visible ? [onyu.card] : [];
  pins.forEach(sp => {
    const pn = sp.userData.pin, rr = sp.userData.room, L = sp.position.distanceTo(camera.position);
    sp.visible = started && rr.state.stage >= (pn.from || 0) && L < 7;
    if (!sp.visible) return;
    pinRay.set(camera.position, pinDir.subVectors(sp.position, camera.position).normalize()); pinRay.far = L - 0.1;
    sp.visible = !pinRay.intersectObjects(blockers.concat(body), false).length;
  });
}
