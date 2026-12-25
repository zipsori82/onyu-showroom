# 새 편이 올라가면 방 하나 더하기

영상이 하나 올라갈 때마다 손볼 곳은 **두 곳뿐**입니다.

1. `data/episodes.json`의 `episodes`에 한 줄을 더합니다.
2. `data/rooms/`에 그 편의 방 파일을 하나 넣습니다.

홈 화면의 방 카드·이야기·물건 목록과 3D 집 안의 방이 이 두 파일로 저절로 늘어납니다. 코드는 고치지 않습니다.

## 0. 집 밖 이야기 편 (방을 새로 꾸미지 않는 편, 예: EP02)

`episodes.json`에는 `room` 대신 `story`를 적고, `data/stories/ep02.json`처럼 글과 장면 사진만 넣습니다. 3D 집에는 들어가지 않고, 홈의 영상 목록과 이야기에만 나옵니다.

```json
{ "id": "EP02", "story": "stories/ep02.json", "youtube": "영상ID", "short": "쇼츠ID", "shortAt": "2026-12-26T18:30:00+09:00", "publishAt": "2026-12-26T18:00:00+09:00" }
```

홈의 맨 위 큰 칸에는 `episodes`의 **마지막 편**이 나옵니다. `publishAt` 전에는 썸네일과 공개 시각만 보이고 이야기는 숨습니다. 시각이 지나면 저절로 영상과 이야기로 바뀝니다. 이야기 글은 확정된 자막과 설명 글에서 가져옵니다.

## 0-1. 온유의 일기장 한 권

`data/diary/<편>.json`을 하나 만들고, `episodes.json`의 그 편에 `"diary": "diary/ep03.json"`을 적습니다. 그 편의 공개 시각 전에는 책이 띠로 묶여 열리지 않습니다.

- `no` 몇째 권, `name` 표지 이름, `color` 천 표지 색, `pages` 쪽 목록입니다. **쪽 수는 짝수**여야 합니다(펼친 면이 맞음).
- 한 쪽에 넣는 것: `d` 제목(`w` 날씨·덧말), `p` 글, `note` 빨간 덧글, `ol` 번호 목록, `todo` 할 일 칸, `sum` 돈 계산, `photo` 붙인 사진(`rot` 기울기), `doodle` 끄적인 그림(`js/home/doodles.js`).
- `~~지운 말~~`은 줄을 그은 글, `__중요__`는 형광펜입니다. 한 쪽은 13줄을 넘기지 않습니다.
- 내용은 영상에 없는 준비·공부·속마음으로 쓰고, 영상 속 숫자(통장 잔고 등)와 물건은 그대로 맞춥니다.

## 0-2. 첫 화면의 '살아 있는 장소'

편마다 장소 5~6곳을 첫 화면에 더한다. 만드는 법은 [world.md](world.md). 결말은 넣지 않는다.
시작 전에 `Documents/onyu-script-bank/docs/OWNER_RULES.md` 36~40(놀라게·궁금하게·위로·버벅이지 않게)을 읽는다. 일기장 이름은 공개 전에 저절로 "아직 비밀"로 가려진다.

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
