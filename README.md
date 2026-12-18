# 온유의 이사일기 (Onyu's Moving Diary) — 전 AI 공용 정본 허브 & 3D 쇼룸

> **GitHub 정본 저장소:** `https://github.com/zipsori82/onyu-showroom`  
> **라이브 3D 쇼룸:** `https://zipsori82.github.io/onyu-showroom/`  
> **공용 대상:** Claude Code · Antigravity · OPCT · 모든 협업 AI 에이전트  
> **증분 동기화 규칙 (2026-12-18 회장님 확정):** 기획·규격·캐릭터·배포·도구가 변경될 때마다 한꺼번에 몰아 올리지 말고 즉시 `D:\마케팅팀\온유의이사일기\tools\sync_onyu_github.ps1`로 이 저장소에 증분 푸시한다.

---

## 1. 핵심 채널 & 브라우저 잠금
- **전용 브라우저:** `ELDO 온유` (`--profile acct-c7907c`) — 기본 `Main` 및 `안다` 채널(`UC3gXVtNGs_fffyzoWqNpv-A`) 절대 사용 금지
- **유료 Google API 키 금지:** 모든 이미지·영상 생성은 `ELDO 온유`의 **Google Flow 웹 크레딧**(`https://flow.google.com/project/98633f9c-69f7-48b1-9f97-fc0d53856365`)만 사용
- **정식 8개 채널:**
  - 유튜브: `@onyu_moving_diary` (`UCXroXI4S_jzjSK4z0RCZWaw`) · 매주 토요일 18:00 KST
  - 인스타그램 / 스레드 / 틱톡: `@onyu_moving_diary`
  - 티스토리: `https://onyu-moving-diary.tistory.com` (`이사일기`)
  - 네이버 블로그: `https://blog.naver.com/dongun7231` (`dongun7231`) — 티스토리와 차별화 SEO/GEO 작성 필수
  - 핀터레스트: `https://kr.pinterest.com/zipsori82onyu/` (`온유의 이사일기` / `제주 구옥 꾸미기`)
  - 3D 쇼룸: `https://zipsori82.github.io/onyu-showroom/` (`index.html`)

## 2. 온유 캐릭터 영구 스펙 (`170cm / 50kg`) & Google Flow 공식 캐릭터 3종
- **신체 스펙:** **키 `170cm` · 몸무게 `50kg`** (슬림하고 긴 팔·다리 장신 비율)
- **Google Flow `캐릭터` 탭 공식 등록 3종:**
  1. `온유` — 기본 니트 의상 3면 시트 (`refs/REF_ONYU_CHAR.png`)
  2. `온유_스판_4면턴어라운드` — 타이트 차콜 스판 정면·3/4·90도 측면·뒷모습 (`refs/REF_ONYU_SPANDEX_TURNAROUND_4VIEW.jpg`)
  3. `온유_스판_동작포즈` — 타이트 차콜 스판 걷기·앉기·팔 들기·3/4 스탠딩 (`refs/REF_ONYU_SPANDEX_ACTION_POSES_V1.jpg`)

## 3. 저장소 폴더 구조
- `index.html` — 온유방 3D 쇼룸 + EP.01 유튜브 임베드 & 리턴 링크
- `docs/` — 캐릭터·스토리 정본, 시즌 1 마스터 규격서, 클로드코드 인수인계서, 촬영 계획표, 전 채널 배포 목록
- `docs/ep01/` — EP.01 쿠팡 상품, 배포 문안, 티스토리/네이버 SEO·GEO 원고(`connect-ai-writer humanize 0.0`), `episode_manifest.json`, `dispatch_state.json`
- `refs/` — 온유 캐릭터 3종 마스터 시트, 빈 방/구옥 외관 원화, 프로필/배너/B안 썸네일
- `opct/` — OPCT 워크플로우 `v2.2` JSON (`회장님 개입 5단계 + 2트랙 자동 배포 + connect-ai-writer SEO/GEO + 비주얼 현황판`)
- `tools/` — 전 채널 2트랙 자동 배포 엔진, Windows 작업 스케줄러 등록기, 비주얼 현황 대시보드 생성기, `sync_onyu_github.ps1`
