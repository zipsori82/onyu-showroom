import json
import shutil

p_live = r"C:\Users\user\AppData\Local\OPCT\data\studio-config.json"
p_dl = r"C:\Users\user\Downloads\온유의-이사일기-·-스토리→Flow→3D쇼룸-자동화.opct.json"
p_bk = r"D:\마케팅팀\온유의이사일기\온유의-이사일기-·-스토리→Flow→3D쇼룸-자동화_v2.opct.json"

FULL_PUB_SPEC = r"""[⑥ 유튜브·전SNS 2트랙 자동 배포 + connect-ai-writer SEO/GEO 글쓰기 정본 (2026-12-18 회장님 확정)]

1. 채널 및 브라우저 영구 잠금
- 전용 브라우저: ELDO 온유 (--profile acct-c7907c) 만 사용 (기본 Main 및 안다 채널 UC3gXVtNGs_fffyzoWqNpv-A 절대 사용 금지)
- 정식 유튜브: 온유의 이사일기 (@onyu_moving_diary · UCXroXI4S_jzjSK4z0RCZWaw)
- 연동 5채널: 인스타그램(@onyu_moving_diary) · 스레드(@onyu_moving_diary) · 틱톡(@onyu_moving_diary) · 티스토리(onyu-moving-diary.tistory.com · 카테고리 이사일기) · 핀터레스트(zipsori82onyu · 보드 온유의 이사일기 / 제주 구옥 꾸미기)
- 브랜딩 고정: 배너 banner_v2_2_misty_jeju.png / 프로필 profile_v2_3_misty.png / 배포 주기 매주 토요일 오후 6시(18:00 KST)

2. 썸네일 제작 및 적용 규칙
- Google Flow 2K 원화(유료 API 키 금지) + 하단 2줄 고가독성 타이포(노랑 서브 + 초대형 흰색 메인, EP.01 B안 thumb_v3_B_2line.png 기준)
- 신규 채널 맞춤 썸네일은 유튜브 전화번호 인증(중급 기능) 필요 → 인증 팝업 시 회장님께 핸드오프

3. 블로그·SNS 글쓰기 필수 규칙 (ELDO 연동 connect-ai-writer + SEO/GEO + 사진 교차 배치)
- 글쓰기 스킬: 반드시 node "D:\connect-ai-runtimes\connect-ai-writer\0.3.1\bin\cli.mjs" humanize 실행 → 점수 0.5/1,000자 이하 통과 (AI 번역투·이모지·긴대시(—)·말투 혼용 금지)
- 본문 중간 사진 교차 배치 필수: 영상 임베드만 넣거나 글 끝에 사진을 몰아넣지 않고, 각 H2 소제목 사이사이에 실제 장면 캡처 사진(티스토리 /manage/post/attach.json 정식 CDN 업로드 + SEO alt 속성 + figcaption)을 순서대로 교차 배치
- SEO 필수: 핵심 키워드(제주살이 현실, 제주 2층 구옥 연세, 공간별 키워드)를 제목·도입부·H2/H3·이미지 alt·태그에 자연 배치
- GEO 필수: 글 최상단 한눈에 보는 요약(결론 먼저) + 실측 조건 구조화 표(table) + 하단 자주 묻는 질문(FAQ 3개) + 유튜브 본편 iframe 임베드 + 3D 쇼룸(https://zipsori82.github.io/onyu-showroom/) 출처 링크 + AI 제작 투명성 표기

4. 전 채널 2트랙 자동 배포 실행 규칙 (매 회차 episode_manifest.json 생성 후 실행)
- Track A (예약 발행 지원 채널 → 유튜브 확정 즉시 매주 토요일 18:00 KST 예약 발행 완료):
  1) 유튜브 본편 (16:9) — 설명란 템플릿 잔여물 제거 + 3D 쇼룸 링크 + AI 표시 ON + 예약 공개
  2) 유튜브 쇼츠 (9:16 30초) — 본편 링크 포함 + 아동용 아님 + AI 표시 ON + 예약 공개
  3) 티스토리 (이사일기) — connect-ai-writer SEO/GEO 글 + 본문 중간 사진 10장 교차 배치 + 유튜브 임베드 → 예약 발행
- Track B (예약 발행 미지원 채널 → 유튜브 공개 확인 직후 18:01 자동 업로드):
  대상: 인스타그램(릴스 + 캐러셀 8장) · 스레드(이미지 4장) · 핀터레스트(2:3 핀 6장, 개인 계정 예약 미지원) · 틱톡(30초 클립)
  실행 도구(D:\마케팅팀\온유의이사일기\tools\):
  - register_onyu_release_trigger.ps1 -ManifestPath <episode_manifest.json> → Windows 작업 스케줄러(Onyu_<EP>_PostYouTubeAutoUpload, 18:01 KST) 등록
  - onyu_post_youtube_watcher.ps1 → 유튜브 oEmbed HTTP 200 공개 실측 확인 → ELDO 온유(acct-c7907c) 확보 → onyu_auto_upload_live.mjs 자동 실행 → 전 채널 게시 및 D:\마케팅팀\온유의이사일기\배포-목록.md 기록"""

OUT_ADD = "\n- 전 채널 2트랙 배포 상태(dispatch_state.json), Windows 작업 스케줄러(Onyu_<EP>_PostYouTubeAutoUpload), connect-ai-writer humanize 점수 및 티스토리 사진 교차 배치 실측 결과를 D:\\마케팅팀\\온유의이사일기\\배포-목록.md 및 총괄비서/핸드오프.md에 기록한다."

TEAM_DESC_ADD = " | v2.2: 전 채널 2트랙 자동 배포(유튜브·쇼츠·티스토리 토요일 18:00 사전 예약 + 인스타·스레드·핀터레스트·틱톡 18:01 유튜브 공개 직후 자동 업로드) + ELDO connect-ai-writer SEO/GEO·본문 중간 사진 교차 배치 규칙 통합"


def update_wf_obj(obj):
    if "v2.1" in obj.get("name", ""):
        obj["name"] = obj["name"].replace("v2.1", "v2.2")
    elif "v2.2" not in obj.get("name", ""):
        obj["name"] = obj.get("name", "온유의 이사일기") + " v2.2"
    if "v2.2:" not in obj.get("desc", ""):
        obj["desc"] = obj.get("desc", "") + TEAM_DESC_ADD
    if "connect-ai-writer" not in obj.get("prompt", ""):
        obj["prompt"] = (obj.get("prompt", "") + "\n\n" + FULL_PUB_SPEC).strip()
    for n in obj.get("workflow", {}).get("nodes", []):
        if n.get("id") == "n_pub":
            n["label"] = "⑥ 유튜브·전SNS 2트랙 예약 + SEO/GEO 글쓰기·자동트리거"
            n.setdefault("config", {})["prompt"] = FULL_PUB_SPEC
        elif n.get("id") == "n_out":
            cfg = n.setdefault("config", {})
            if "dispatch_state.json" not in cfg.get("prompt", ""):
                cfg["prompt"] = (cfg.get("prompt", "") + OUT_ADD).strip()


with open(p_live, "r", encoding="utf-8") as f:
    cfg = json.load(f)

found_team = None
for t in cfg.get("teams", []):
    if "온유" in str(t.get("name", "")):
        update_wf_obj(t)
        found_team = t
        print("LIVE OPCT UPDATED:", t["name"])

with open(p_live, "w", encoding="utf-8") as f:
    json.dump(cfg, f, ensure_ascii=False, indent=2)

with open(p_dl, "r", encoding="utf-8") as f:
    wf = json.load(f)
update_wf_obj(wf)
with open(p_dl, "w", encoding="utf-8") as f:
    json.dump(wf, f, ensure_ascii=False, indent=2)
shutil.copy2(p_dl, p_bk)

pub_node = [n for n in found_team["workflow"]["nodes"] if n["id"] == "n_pub"][0]
out_node = [n for n in found_team["workflow"]["nodes"] if n["id"] == "n_out"][0]
print("EXPORT + BACKUP UPDATED:", wf["name"])
print("VERIFIED n_pub label:", pub_node["label"], "| prompt len:", len(pub_node["config"]["prompt"]))
print("VERIFIED n_out prompt len:", len(out_node["config"]["prompt"]))
print("VERIFIED team prompt len:", len(found_team.get("prompt", "")))
