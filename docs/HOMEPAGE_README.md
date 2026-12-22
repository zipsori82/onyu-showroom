# 온유의 이사일기 홈페이지 (onyu-showroom)

유튜브 채널 「온유의 이사일기」(@onyu_moving_diary)의 홈페이지입니다. 제주의 16평 2층 구옥을 3D로 걸어 볼 수 있고, 영상이 하나 올라갈 때마다 방이 하나씩 늘어납니다.

- 실행: `start-onyu-home.cmd`를 두 번 누릅니다. 또는 `node server.mjs`를 씁니다(포트 4397, 내 컴퓨터 127.0.0.1에서만 열림).
- 홈: http://127.0.0.1:4397/ (회장님 PC는 움직임 줄이기 설정이라, 움직임을 보려면 `?motion=on`)
- 3D 걷기: http://127.0.0.1:4397/walk.html
- 공개 주소(올린 뒤): https://zipsori82.github.io/onyu-showroom/ — 이 저장소 맨 위가 그대로 공개됩니다
- 옛 2D 쇼룸(안티그래비티 첫 공개본): `showroom.html` — 내용은 그대로 두고 이름만 바꿨습니다. 옛 `#youtube-ep01` 영상 칸은 새 홈에도 있습니다
- 새 편 방 더하기: [docs/add-episode.md](docs/add-episode.md)

## 3D 걷기 주소 뒤 붙임말

| 붙임말 | 뜻 |
|---|---|
| `room=EP01` | 그 편의 방 |
| `go=1` | 시작하자마자 온유가 그 방까지 걸어감 |
| `at=room` | 마당이 아니라 방 안에서 시작 |
| `view=fp` / `view=tp` | 1인칭 / 온유 시점 |
| `stage=0~5` | 방이 꾸며지는 몇 번째 단계부터 볼지 |
| `fx=0` | 실사 하늘·입체 구름(소도리 3D 지도와 같은 원본, `vendor/sky_fx.js`, 다시 묶기는 `tools/build_sky_fx.sh`)을 끄고 예전 그림 하늘로 |
| `embed=1` | 홈 안에 끼워 넣을 때(뒤로 단추 숨김) |

## 폴더

- 맨 위가 손님이 보는 파일 전부 (`index.html` 홈, `walk.html` 3D, `showroom.html` 2D 쇼룸, `data/` 집·편 자료, `img/` 그림, `audio/` 소리)
- `js/walk/` 3D 부품. 한 파일에 한 가지 일: 집, 바깥, 방, 가구, 온유, 조작, 카메라, 길찾기, 소리, 하늘, 화면 글
  - 바깥 자연: `nature.js`(바람 부는 잔디·덤불) · `trees.js`(제주 곰솔) · `stones.js`(현무암 돌담) · `nature-tex.js`(솔잎·잎·껍질 그림) · `rand.js`(모두가 함께 쓰는 난수 — 옛 함수는 8천 번마다 되풀이돼 풀이 겹쳐 쌓였음) · `sky.js`(흘러가는 구름·해)
  - 누르기: `pick.js` — 핀·소품 → 상품 카드, 온유 → 입은 옷 카드(`products[].url`에 쿠팡 주소를 넣으면 '쿠팡에서 보기'가 열림)
  - 온유 그림: Google Flow 에서 '온유' 캐릭터(EP01 옷)로 초록 배경 9:16 영상을 방향별로 만들고(Omni 1.2 Flash, 8초) `tools/make_onyu_flow_sprites.py <영상 폴더>`로 오림(초록 빼기·한 걸음 주기 찾기·발 높이 맞추기)
    - 걷기 5방향: walk(뒤)·walk_qback(뒤 대각선)·walk_side(옆)·walk_qfront(앞 대각선)·walk_front(앞) + stairs(계단 뒤) · 서기 3방향: idle(뒤)·idle_side·idle_front(앞뒤로 오가며 재생)
    - `face: 1` = 원본이 오른쪽을 봄 → 반대쪽은 좌우 뒤집음. 걷기 한 묶음 = 두 걸음(1.3m)
    - 그림자: 컴퓨터는 해를 마주 보는 보이지 않는 판이 진짜 그림자를 드리움, 휴대폰은 바닥에 눕힌 그림 세 겹
    - 옛 판(EP01 영상에서 오린 것)은 `tools/make_onyu_sprites.py`, 그 그림은 저장소 밖 D:/onyu-home-analysis/flow/backup_onyu_v2
  - 바깥 실사 재질: `pbr.js`(벽돌·시멘트·현무암의 색·요철·거칠기, 벽마다 벽돌 줄 잇기, 마당 얼룩). 그림은 `img/tex/pbr/` — 컴퓨터용 `.bc.gz` 1024(합 5.4MB), 휴대폰용 `.etc.gz` 512(합 1.4MB). 기기에 맞는 쪽만 받음. 못 쓰는 기기·6초 안에 못 받으면 예전 재질. 주소 뒤 `?pbr=0` = 예전 재질로 보기
    - 다시 만들기: 원본 1K jpg(색 `_diff`·요철 `_nor`(nor_gl)·`_arm`)를 한 폴더에 두고 `python -I -B tools/make_pbr_textures.py <폴더>`(압축은 `tools/gpu_blocks.py`)
    - 돌담(`stones.js`)은 5m 토막으로 나눠 가까운 토막만 자세한 돌로 그림
- `tools/` 영상에서 벽지·바닥·벽돌 사진 무늬와 온유 걷는 그림을 뽑는 파이썬 (원본 영상은 D 드라이브에서 읽기만 함)

## 쓴 것

- Three.js r170 (`vendor/three.module.min.js`, MIT)
- 집 바깥 실사 재질 3가지 = **Poly Haven, CC0**(상업 이용 가능·출처 표시 의무 없음, https://polyhaven.com/license, 2026-12-23 받음, 가입 없이 무료). 벽돌 `red_brick`(Rob Tuytel) · 시멘트 `concrete_floor_02`(Rob Tuytel) · 돌담 `rock_boulder_dry`(Dimitrios Savva, Rico Cilliers). 시멘트는 밝게, 바위는 현무암 회흑색으로 바꾸고 숨구멍을 더 찍음
- 온유 모습과 집 사진 무늬: EP01 원본 영상에서 뽑음(AI로 만든 영상)
- 배경 음악: Ollie Joseph「Pure Intentions (Alternative version)」, Sajan Nauriyal「Peace」(회장님이 받아 둔 파일). **밖에 공개하기 전에 이 곡들을 웹사이트에 써도 되는 이용 허락인지 확인이 필요합니다.**

## 공개(배포)

`git push` = github.io 공개입니다. 회장님이 "배포해"라고 하실 때만 합니다. 안티그래비티도 이 저장소를 쓰므로 올리기 전에 `git pull --rebase`로 그쪽 변경을 먼저 받습니다.
