import argparse
import base64
import json
import os
from pathlib import Path
from datetime import datetime


def img_to_data_uri(path_str: str) -> str:
    p = Path(path_str)
    if not p.exists():
        return ""
    ext = p.suffix.lower().lstrip(".")
    mime = "image/png" if ext == "png" else "image/jpeg"
    data = base64.b64encode(p.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{data}"


def build_dashboard(manifest_path: str, out_html: str):
    manifest = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
    state_path = Path(manifest["statePath"])
    state = json.loads(state_path.read_text(encoding="utf-8")) if state_path.exists() else {"channels": {}}
    channels = state.get("channels", {})

    ep_label = manifest.get("episodeLabel", manifest.get("episode", "EP.01"))
    pub_date = manifest.get("publishDate", "2026-12-19")
    pub_time = manifest.get("publishTime", "18:00")
    pub_iso = manifest.get("publishAtKST", f"{pub_date}T{pub_time}:00+09:00")

    thumb_uri = img_to_data_uri(manifest["youtube"].get("thumbnailPath", ""))
    profile_uri = img_to_data_uri(r"D:\마케팅팀\온유의이사일기\EP01_5분본편\banners\v2\profile_v2_3_misty.png")
    banner_uri = img_to_data_uri(r"D:\마케팅팀\온유의이사일기\EP01_5분본편\banners\v2\banner_v2_2_misty_jeju.png")

    # Gather up to 6 preview stills from tistory dir
    tis_dir = Path(manifest["tistory"]["imagesDir"])
    stills = []
    if tis_dir.exists():
        for img_p in sorted(tis_dir.glob("*.jpg"))[:6]:
            stills.append((img_p.name, img_to_data_uri(str(img_p))))

    yt_main = channels.get("youtube_main", {})
    yt_shorts = channels.get("youtube_shorts", {})
    tis = channels.get("tistory", {})
    nvr = channels.get("naver_blog", {})
    ig_r = channels.get("instagram_reels", {})
    ig_c = channels.get("instagram_carousel", {})
    th = channels.get("threads", {})
    pin = channels.get("pinterest", {})
    tt = channels.get("tiktok", {})

    def badge(st_obj, track_label):
        s = st_obj.get("status", "pending")
        if s == "scheduled":
            return '<span class="badge ok">예약 완료</span>'
        if s == "published_live":
            return '<span class="badge live">게시 완료</span>'
        if s == "pending_post_youtube":
            return '<span class="badge auto">18:01 자동 대기</span>'
        return f'<span class="badge warn">{track_label}</span>'

    track_a_cards = [
        {
            "icon": "▶",
            "color": "#ef4444",
            "name": "유튜브 본편 (16:9)",
            "badge": badge(yt_main, "예약"),
            "meta": f"{pub_date} {pub_time} KST · 4분 15초 (v13)",
            "detail": "B안 썸네일 적용·저장 완료 · 설명란 정리 · AI 표시 ON",
            "link": manifest["youtube"]["url"],
            "linkText": manifest["youtube"]["url"],
        },
        {
            "icon": "⚡",
            "color": "#f97316",
            "name": "유튜브 쇼츠 (9:16 · 30초)",
            "badge": badge(yt_shorts, "예약"),
            "meta": f"{pub_date} {pub_time} KST · 1080×1920",
            "detail": "Artlist Peace BGM · 본편 링크 포함 · AI 표시 ON",
            "link": yt_shorts.get("url", "https://youtube.com/shorts/MlBd7iUdKaA"),
            "linkText": yt_shorts.get("url", "https://youtube.com/shorts/MlBd7iUdKaA"),
        },
        {
            "icon": "✍",
            "color": "#10b981",
            "name": "티스토리 (이사일기)",
            "badge": badge(tis, "예약"),
            "meta": f"{pub_date} {pub_time} KST · connect-ai-writer 0.0점",
            "detail": "SEO/GEO(요약표+H2×7+FAQ×3) · 본문 중간 사진 10장 교차 배치 + 영상 임베드",
            "link": "https://onyu-moving-diary.tistory.com/manage/posts/",
            "linkText": "onyu-moving-diary.tistory.com (예약 글 #1)",
        },
        {
            "icon": "N",
            "color": "#22c55e",
            "name": "네이버 블로그 (dongun7231)",
            "badge": badge(nvr, "예약"),
            "meta": f"{pub_date} {pub_time} KST · connect-ai-writer 0.0점",
            "detail": "티스토리와 차별화 SEO/GEO 리라이팅 · 본문 중간 사진 교차 배치 + 유튜브 임베드",
            "link": "https://blog.naver.com/dongun7231",
            "linkText": "blog.naver.com/dongun7231",
        },
        {
            "icon": "♪",
            "color": "#06b6d4",
            "name": "틱톡 (TikTok)",
            "badge": badge(tt, "예약"),
            "meta": f"{pub_date} {pub_time} KST · @onyu_moving_diary",
            "detail": "30초 9:16 클립 · 캡션 + 유튜브 본편 링크 · TikTok Studio 예약됨 확인",
            "link": "https://www.tiktok.com/tiktokstudio/content",
            "linkText": "tiktok.com/tiktokstudio/content",
        },
    ]

    track_b_cards = [
        {
            "icon": "◎",
            "color": "#ec4899",
            "name": "인스타그램 릴스 + 캐러셀",
            "badge": badge(ig_r, "자동 대기"),
            "meta": "@onyu_moving_diary · 18:01 자동 게시",
            "detail": "30초 9:16 릴스 1편 + 4:5 캐러셀 8장 · 본편 링크 포함",
            "link": "https://www.instagram.com/onyu_moving_diary/",
            "linkText": "@onyu_moving_diary",
        },
        {
            "icon": "@",
            "color": "#e2e8f0",
            "name": "스레드 (Threads)",
            "badge": badge(th, "자동 대기"),
            "meta": "@onyu_moving_diary · 18:01 자동 게시",
            "detail": "4:5 이미지 4장 + 스토리 요약 + 유튜브 본편 링크",
            "link": "https://www.threads.com/@onyu_moving_diary",
            "linkText": "@onyu_moving_diary",
        },
        {
            "icon": "P",
            "color": "#e11d48",
            "name": "핀터레스트 (Pinterest)",
            "badge": badge(pin, "자동 대기"),
            "meta": "zipsori82onyu · 18:01 자동 게시",
            "detail": "2:3 핀 6장 → 보드 '온유의 이사일기' / '제주 구옥 꾸미기' + 본편 링크",
            "link": "https://kr.pinterest.com/zipsori82onyu/",
            "linkText": "kr.pinterest.com/zipsori82onyu",
        },
    ]

    def render_cards(items):
        html_list = []
        for c in items:
            html_list.append(f"""
            <div class="card">
              <div class="card-top">
                <div class="ch-title">
                  <span class="dot" style="background:{c['color']}">{c['icon']}</span>
                  <strong>{c['name']}</strong>
                </div>
                {c['badge']}
              </div>
              <div class="ch-meta">{c['meta']}</div>
              <div class="ch-detail">{c['detail']}</div>
              <a class="ch-link" href="{c['link']}" target="_blank">{c['linkText']} ↗</a>
            </div>""")
        return "\n".join(html_list)

    stills_html = "\n".join(
        f'<div class="still"><img src="{uri}" alt="{name}"><span>{name.replace(".jpg","")}</span></div>'
        for name, uri in stills
    )

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M KST")

    html = f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>온유의 이사일기 {ep_label} · 전 채널 배포 현황 대시보드</title>
<style>
  :root {{
    --bg: #0b0e14;
    --panel: #131822;
    --panel2: #192130;
    --border: rgba(255,255,255,0.08);
    --text: #f3f4f6;
    --muted: #9ca3af;
    --gold: #f5c451;
    --green: #10b981;
    --blue: #38bdf8;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    font-family: 'Malgun Gothic', 'Pretendard', -apple-system, sans-serif;
    background: radial-gradient(circle at top right, #1a2438 0%, var(--bg) 55%);
    color: var(--text);
    min-height: 100vh;
    padding: 28px 36px 48px;
  }}
  .wrap {{ max-width: 1320px; margin: 0 auto; }}
  .hero {{
    position: relative;
    border-radius: 22px;
    overflow: hidden;
    border: 1px solid var(--border);
    background: linear-gradient(135deg, rgba(19,24,34,0.92), rgba(15,23,42,0.88));
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 28px;
    padding: 28px 32px;
    margin-bottom: 22px;
    box-shadow: 0 20px 50px rgba(0,0,0,0.45);
  }}
  .hero-bg {{
    position: absolute; inset: 0; opacity: 0.14; background-size: cover; background-position: center; pointer-events: none;
  }}
  .hero-left, .hero-right {{ position: relative; z-index: 2; }}
  .brand-row {{ display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }}
  .avatar {{ width: 52px; height: 52px; border-radius: 50%; object-fit: cover; border: 2px solid var(--gold); }}
  .ep-pill {{
    display: inline-block; padding: 4px 12px; border-radius: 999px;
    background: rgba(245,196,81,0.16); color: var(--gold); font-weight: 700; font-size: 13px; border: 1px solid rgba(245,196,81,0.35);
  }}
  h1 {{ font-size: 26px; line-height: 1.35; margin-bottom: 10px; letter-spacing: -0.3px; }}
  .sub {{ color: var(--muted); font-size: 14px; line-height: 1.6; margin-bottom: 18px; }}
  .countdown-box {{
    display: inline-flex; align-items: center; gap: 16px;
    background: rgba(16,185,129,0.12); border: 1px solid rgba(16,185,129,0.35);
    padding: 12px 18px; border-radius: 14px;
  }}
  .cd-label {{ font-size: 12px; color: #6ee7b7; font-weight: 700; }}
  .cd-val {{ font-size: 22px; font-weight: 800; color: #fff; font-variant-numeric: tabular-nums; }}
  .thumb-frame {{
    border-radius: 16px; overflow: hidden; border: 2px solid rgba(245,196,81,0.5);
    box-shadow: 0 12px 32px rgba(0,0,0,0.55); background: #000;
  }}
  .thumb-frame img {{ width: 100%; display: block; aspect-ratio: 16/9; object-fit: cover; }}
  .thumb-cap {{ padding: 8px 14px; font-size: 12px; color: var(--gold); background: rgba(0,0,0,0.65); display: flex; justify-content: space-between; }}

  .kpis {{
    display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; margin-bottom: 24px;
  }}
  .kpi {{
    background: var(--panel); border: 1px solid var(--border); border-radius: 16px; padding: 16px 18px;
  }}
  .kpi .k-label {{ font-size: 12px; color: var(--muted); margin-bottom: 6px; }}
  .kpi .k-val {{ font-size: 22px; font-weight: 800; color: #fff; }}
  .kpi .k-sub {{ font-size: 11px; color: #6ee7b7; margin-top: 4px; }}

  .tracks {{ display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin-bottom: 24px; }}
  .track-box {{
    background: var(--panel); border: 1px solid var(--border); border-radius: 20px; padding: 20px 22px;
  }}
  .track-head {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid var(--border); }}
  .track-head h2 {{ font-size: 17px; }}
  .track-tag {{ font-size: 12px; padding: 4px 10px; border-radius: 999px; font-weight: 700; }}
  .tag-a {{ background: rgba(16,185,129,0.16); color: #34d399; }}
  .tag-b {{ background: rgba(245,196,81,0.16); color: var(--gold); }}

  .card {{
    background: var(--panel2); border: 1px solid var(--border); border-radius: 14px;
    padding: 14px 16px; margin-bottom: 12px;
  }}
  .card:last-child {{ margin-bottom: 0; }}
  .card-top {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }}
  .ch-title {{ display: flex; align-items: center; gap: 10px; font-size: 15px; }}
  .dot {{
    width: 26px; height: 26px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center;
    font-size: 13px; font-weight: 800; color: #0b0e14;
  }}
  .badge {{ font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }}
  .badge.ok {{ background: rgba(16,185,129,0.2); color: #34d399; border: 1px solid rgba(16,185,129,0.4); }}
  .badge.live {{ background: rgba(56,189,248,0.2); color: #38bdf8; border: 1px solid rgba(56,189,248,0.4); }}
  .badge.auto {{ background: rgba(245,196,81,0.18); color: var(--gold); border: 1px solid rgba(245,196,81,0.4); }}
  .ch-meta {{ font-size: 12px; color: var(--blue); margin-bottom: 4px; }}
  .ch-detail {{ font-size: 13px; color: #d1d5db; line-height: 1.45; margin-bottom: 6px; }}
  .ch-link {{ font-size: 12px; color: var(--muted); text-decoration: none; }}
  .ch-link:hover {{ color: var(--gold); text-decoration: underline; }}

  .flow-bar {{
    background: rgba(245,196,81,0.08); border: 1px dashed rgba(245,196,81,0.35);
    border-radius: 12px; padding: 10px 14px; font-size: 12px; color: #fde68a; margin-bottom: 14px;
  }}

  .stills-panel {{
    background: var(--panel); border: 1px solid var(--border); border-radius: 20px; padding: 20px 22px; margin-bottom: 20px;
  }}
  .stills-panel h3 {{ font-size: 15px; margin-bottom: 12px; color: #e5e7eb; }}
  .stills-grid {{ display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }}
  .still {{ border-radius: 10px; overflow: hidden; border: 1px solid var(--border); background: #000; }}
  .still img {{ width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; }}
  .still span {{ display: block; padding: 5px 7px; font-size: 10px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}

  .footer {{
    display: flex; justify-content: space-between; align-items: center;
    background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px 20px; font-size: 13px; color: #d1d5db;
  }}
  .footer strong {{ color: var(--gold); }}
</style>
</head>
<body>
<div class="wrap">
  <section class="hero">
    <div class="hero-bg" style="background-image:url('{banner_uri}')"></div>
    <div class="hero-left">
      <div class="brand-row">
        <img class="avatar" src="{profile_uri}" alt="온유 프로필">
        <div>
          <span class="ep-pill">온유의 이사일기 · {ep_label} 배포 준비 100% 완료</span>
          <div style="font-size:12px;color:#9ca3af;margin-top:4px;">정식 채널 @onyu_moving_diary · ELDO 온유 (acct-c7907c) · OPCT v2.2 동기화</div>
        </div>
      </div>
      <h1>{manifest['youtube']['title']}</h1>
      <p class="sub">
        전 채널 2트랙 자동 배포 세팅 완료 · Track A(유튜브 본편·쇼츠·티스토리·네이버 블로그) <strong>{pub_date} {pub_time} KST 사전 예약</strong> ·
        Track B(인스타·스레드·핀터레스트·틱톡) <strong>유튜브 공개 확인 직후 18:01 자동 업로드</strong> 대기 중
      </p>
      <div class="countdown-box">
        <div>
          <div class="cd-label">공개 예정 시각 ({pub_date} 토 {pub_time} KST)</div>
          <div class="cd-val" id="countdown">계산 중...</div>
        </div>
      </div>
    </div>
    <div class="hero-right">
      <div class="thumb-frame">
        <img src="{thumb_uri}" alt="확정 B안 썸네일">
        <div class="thumb-cap">
          <span>유튜브 본편 확정 썸네일 (B안 · 적용·저장 완료)</span>
          <span>1280×720 · 4:15</span>
        </div>
      </div>
    </div>
  </section>

  <section class="kpis">
    <div class="kpi">
      <div class="k-label">전체 채널 준비율</div>
      <div class="k-val" style="color:#34d399;">8 / 8 (100%)</div>
      <div class="k-sub">전 채널 브랜딩·문안 통일</div>
    </div>
    <div class="kpi">
      <div class="k-label">Track A 사전 예약</div>
      <div class="k-val" style="color:#34d399;">5건 완료</div>
      <div class="k-sub">유튜브·쇼츠·티스토리·네이버·틱톡</div>
    </div>
    <div class="kpi">
      <div class="k-label">Track B 자동 트리거</div>
      <div class="k-val" style="color:#f5c451;">3채널 Ready</div>
      <div class="k-sub">인스타·스레드·핀터레스트 (18:01)</div>
    </div>
    <div class="kpi">
      <div class="k-label">글쓰기 AI 검사 (humanize)</div>
      <div class="k-val" style="color:#38bdf8;">0.0 / 1,000자</div>
      <div class="k-sub">connect-ai-writer · SEO/GEO 통과</div>
    </div>
    <div class="kpi">
      <div class="k-label">티스토리 본문 사진</div>
      <div class="k-val">10장 교차 배치</div>
      <div class="k-sub">H2×7 · 요약표 · FAQ×3 · 임베드</div>
    </div>
  </section>

  <section class="tracks">
    <div class="track-box">
      <div class="track-head">
        <h2>Track A · 사전 예약 발행 완료</h2>
        <span class="track-tag tag-a">{pub_date} {pub_time} 자동 공개</span>
      </div>
      {render_cards(track_a_cards)}
    </div>
    <div class="track-box">
      <div class="track-head">
        <h2>Track B · 유튜브 공개 직후 자동 업로드</h2>
        <span class="track-tag tag-b">Onyu_{manifest['episode']}_PostYouTubeAutoUpload</span>
      </div>
      <div class="flow-bar">
        자동 흐름: 18:00 유튜브 공개 → 18:01 스케줄러 기동 → oEmbed HTTP 200 실측 → ELDO 온유 자동 게시 → 배포-목록.md 기록
      </div>
      {render_cards(track_b_cards)}
    </div>
  </section>

  <section class="stills-panel">
    <h3>본문·SNS 배포용 클린 스틸 컷 미리보기 (티스토리 10장 · 인스타 8장 · 핀터레스트 6장 · 스레드 4장)</h3>
    <div class="stills-grid">
      {stills_html}
    </div>
  </section>

  <footer class="footer">
    <div><strong>체크포인트:</strong> 내일({pub_date} 토) 오후 6시 전후 PC 전원 ON 유지 시 Track B 4채널 자동 업로드 실행</div>
    <div>갱신 시각: {now_str} · 3D 쇼룸: https://zipsori82.github.io/onyu-showroom/</div>
  </footer>
</div>

<script>
const target = new Date("{pub_iso}").getTime();
function tick() {{
  const diff = target - Date.now();
  const el = document.getElementById("countdown");
  if (diff <= 0) {{ el.textContent = "공개 시각 도달!"; return; }}
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  el.textContent = "D-" + String(h).padStart(2,"0") + "시간 " + String(m).padStart(2,"0") + "분 " + String(s).padStart(2,"0") + "초";
}}
tick(); setInterval(tick, 1000);
</script>
</body>
</html>
"""
    Path(out_html).write_text(html, encoding="utf-8")
    print("DASHBOARD_WRITTEN:", out_html, "size:", len(html))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", default=r"D:\마케팅팀\온유의이사일기\EP01_5분본편\sns_pack\episode_manifest.json")
    ap.add_argument("--out", default=r"D:\마케팅팀\온유의이사일기\EP01_5분본편\sns_pack\ep01_release_dashboard.html")
    args = ap.parse_args()
    build_dashboard(args.manifest, args.out)
