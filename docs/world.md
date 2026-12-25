# 첫 화면 '살아 있는 세상'에 새 편 더하기

첫 화면은 영상 속 장소를 입체로 바꿔 둔 것이다. 손님이 화면을 내리면 1편부터 차례로 들어간다.
공개 시각(`data/episodes.json` 의 publishAt) 전에는 그 편 장면이 저절로 잠긴다.

## 차례
1. 편마다 장면 5~6개를 고른다. 카메라가 거의 멈춘 장면, 글자가 박히지 않은 원본 영상을 쓴다. 결말(감출 답)이 보이는 장면은 넣지 않고 '문 앞에서 멈춘 순간'으로 끝낸다.
2. `Documents/onyu-world-work/plan.py` 에 이름·영상·시작·길이·카메라 멈추기(`still`: mid/last/none)를 적는다.
3. `python -X utf8 bake.py <이름>` → 깊이를 재서 한 영상으로 굽는다(장면 하나 약 1분, 공짜).
4. `data/world/ep03.json` 을 ep02.json 처럼 쓴다.
   - `line` 큰 글, `sub` 작은 글, `sound` 소리 이름(world/sound)
   - `exit` 다음으로 넘어가는 모양: through(그 자리로 들어감, `to`=[가로,세로,깊이]) · scatter(바람에 흩어짐) · fade
   - `fx` 휴대폰에서 처음 보이는 가로 자리(0~1), `wx` PC에서의 자리
   - `notes` 숨은 메모: 물건 이름 `on`, 자리 `u`,`v`(0~1), 글 `text`
5. `python -X utf8 ship.py <이름…>` → 손님용 크기로 줄여 `world/<이름>/` 에 넣고, 메모와 들어갈 자리의 깊이를 적는다.
6. `data/episodes.json` 그 편에 `"world": "ep03.json"` 한 줄.
7. 미리보기: `node server.mjs` → `http://localhost:4397/?preview=1&motion=on` (preview 는 내 컴퓨터에서만 되고 잠긴 편도 보인다)

## 지킬 것
- 온유 얼굴·방·물건은 영상 그대로. 새로 그리지 않는다.
- 글은 온유의 짧은 1인칭 일기 말투. 마케팅 연구소를 거친다. 사실을 새로 만들지 않는다.
- 함덕처럼 회장님이 직접 찍은 곳만 "직접 담은"이라고 쓴다.
- 장면 하나 영상은 2.5MB 아래. 휴대폰에서 느리면 화질이 저절로 낮아진다(js/world/world.js).
