# 새 편이 올라가면 방 하나 더하기

영상이 하나 올라갈 때마다 손볼 곳은 **두 곳뿐**입니다.

1. `data/episodes.json`의 `episodes`에 한 줄을 더합니다.
2. `data/rooms/`에 그 편의 방 파일을 하나 넣습니다.

홈 화면의 방 카드·이야기·물건 목록과 3D 집 안의 방이 이 두 파일로 저절로 늘어납니다. 코드는 고치지 않습니다.

## 1. episodes.json 한 줄

```json
{ "id": "EP02", "room": "rooms/ep02-desk.json", "youtube": "영상ID", "publishAt": "2026-12-26T18:00:00+09:00" }
```

- `youtube`: `https://youtu.be/` 뒤의 글자입니다.
- `publishAt`: 공개 시각입니다. 서울 시간이므로 `+09:00`을 붙입니다. 이 시각 전에는 홈에 "○월 ○일 ○시 공개 예정"이 뜹니다.
- 같은 편이 `upcoming`(다음 편)에 있었다면 그대로 두어도 됩니다. 이미 올라간 편은 3D 점선 자리와 '다음 편' 카드에서 저절로 빠집니다.

## 2. 방 파일 (`rooms/ep01-bedroom.json`을 복사해서 고치기)

| 칸 | 뜻 | 예 |
|---|---|---|
| `slot` | 집의 어느 칸인가 (`house.json`의 `slots`) | `bedroom` 작은방, `room2` 두 번째 방, `living` 거실, `entry` 2층 현관, `bath` 욕실 |
| `label`, `title`, `space`, `summary`, `thumb`, `durationSec` | 홈 카드와 3D 아래 칸에 나오는 글과 그림 | `"EP.02"` |
| `window` | 창문 자리(방 왼쪽 벽에서 잰 m) | EP01과 같은 방이면 그대로 |
| `stages` | 꾸며지는 순서. `t` = 영상의 그 장면 초(누르면 그 시각으로 감), `night: true` = 밤 장면 | `{ "name": "책상", "desc": "...", "t": 95 }` |
| `items` | 물건. `type` = 가구 종류, `x`·`z` = 방 왼쪽 벽·창문 벽에서 잰 m, `w`·`d`·`h` = 크기 m, `from` = 몇 번째 단계부터 보이나, `product` = 물건 목록 번호(주황 점) | `{ "id": "desk", "type": "desk", "x": 1.85, "z": 1.2, "w": 0.5, "d": 1.2, "h": 0.75, "from": 1, "product": 0 }` |
| `products` | 영상 속 그 물건: 이름·색·크기·가격·확인 날짜·쿠팡 파트너스 링크(`url`, 없으면 "링크 준비 중") | |
| `story` | 이야기 칸: 장면 사진·초·자막 한 줄 | `{ "t": 3, "img": "img/ep02/s_1.jpg", "act": "인트로", "sub": "..." }` |
| `wallpaper` | 벽지를 바꾸는 편이면 `{ "from": 단계, "product": 번호 }` | |

- **이미 꾸민 방을 이어서 꾸미는 편**(예: EP02 책상이 EP01 작은방에 들어감)은 `slot`을 같게 쓰면 됩니다. 벽·형광등은 앞 편 것을 쓰고, 이번 편 물건만 더해집니다. 2026-12-18에 시험용 EP02로 확인했고, 시험 파일은 지웠습니다.
- 장면 사진은 `img/<편>/`에 넣습니다. 자막 없는 원본 영상에서 뽑은 장면을 씁니다.

## 3. 새 가구 종류가 필요하면

`js/walk/furniture-later.js`의 `LATER`에 종류를 하나 더합니다. 이미 있는 종류는 다음과 같습니다.

- 첫 편: `suitcase` `tote` `bed` `nightstand` `lamp` `curtain` `book` (`furniture.js`)
- 다음 편 준비: `desk` `chair` `shelf` `rug` `sofa` `mirror` `hanger` `box` (`furniture-later.js`)

## 4. 다음 편 자리 미리 보여 주기 (선택)

`episodes.json`의 `upcoming`에 `ghost`를 적으면, 3D 집에 주황 점선 상자와 이름표가 나옵니다. 좌표는 집 전체 기준 m입니다.

```json
"ghost": { "x0": 1.85, "x1": 2.35, "z0": 1.2, "z1": 2.4, "h": 0.75, "label": "EP.02 책상 자리" }
```

## 5. 확인

`start-onyu-home.cmd`를 두 번 누른 뒤 다음 세 곳을 확인합니다.

1. http://127.0.0.1:4397/ 에서 홈 카드가 늘었는가
4. 확인이 끝나면 커밋하고, 회장님 "배포해" 뒤에만 push 합니다(push = github.io 공개)
2. `walk.html?room=EP02&go=1`에서 온유가 그 방까지 걸어가는가
3. 주황 점을 누르면 물건 카드가 뜨는가
