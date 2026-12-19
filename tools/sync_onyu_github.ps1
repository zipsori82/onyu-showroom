param(
  [string]$Message = "Sync Onyu planning docs, master refs, OPCT v2.2, and tools"
)

$ErrorActionPreference = "Continue"
$repo = "D:\마케팅팀\온유의이사일기\onyu-showroom"
$root = "D:\마케팅팀\온유의이사일기"
$ep01 = "$root\EP01_5분본편"

New-Item -ItemType Directory -Force -Path "$repo\docs", "$repo\docs\ep01", "$repo\refs", "$repo\opct", "$repo\tools" | Out-Null

# 1. Core Planning & Master Spec Docs
$coreDocs = @(
  "$root\온유_캐릭터_스토리정본.md",
  "$root\SEASON1_ROOM_MASTER_SPEC.md",
  "$root\EP02_제주외출_하이브리드_제작공식_정본.md",
  "$root\클로드코드_온유의이사일기_전면인수인계_프롬프트.md",
  "$root\EP01_5분롱폼_상세촬영계획표.md",
  "$root\배포-목록.md"
)
foreach ($f in $coreDocs) {
  if (Test-Path $f) { Copy-Item $f "$repo\docs\" -Force }
}

# 2. EP01 Docs, Manifests, SEO/GEO Articles, Dispatch State
$ep01Docs = @(
  "$ep01\EP01_쿠팡실물상품_확정목록.md",
  "$ep01\sns_pack\EP01_토요일18시_배포문안.md",
  "$ep01\sns_pack\tistory_ep01_seo_geo.md",
  "$ep01\sns_pack\naver_ep01_seo_geo.md",
  "$ep01\sns_pack\episode_manifest.json",
  "$ep01\sns_pack\dispatch_state.json"
)
foreach ($f in $ep01Docs) {
  if (Test-Path $f) { Copy-Item $f "$repo\docs\ep01\" -Force }
}

# 3. Master Character, Body/Pose, Room & Branding Reference Sheets (lightweight PNG/JPG only, no heavy videos)
$refFiles = @(
  "$ep01\refs\REF_ONYU_CHAR.png",
  "$ep01\refs\REF_ONYU_SPANDEX_TURNAROUND_4VIEW.jpg",
  "$ep01\refs\REF_ONYU_SPANDEX_ACTION_POSES_V1.jpg",
  "$ep01\refs\REF_ROOM_EMPTY.png",
  "$ep01\refs\REF_HOUSE_EXTERIOR.jpg",
  "$ep01\banners\v2\profile_v2_3_misty.png",
  "$ep01\banners\v2\profile_v2_3_misty_web.jpg",
  "$ep01\banners\v2\banner_v2_2_misty_jeju.png",
  "$ep01\sns_pack\thumbnails\thumb_v3_B_2line.png"
)
foreach ($f in $refFiles) {
  if (Test-Path $f) { Copy-Item $f "$repo\refs\" -Force }
}

# 4. OPCT Workflow v2.2 JSON
$opctSrc = "$root\온유의-이사일기-·-스토리→Flow→3D쇼룸-자동화_v2.opct.json"
if (Test-Path $opctSrc) { Copy-Item $opctSrc "$repo\opct\" -Force }

# 5. Core Reusable Automation Tools (exclude temporary debug scripts)
$toolFiles = @(
  "$root\tools\sync_onyu_github.ps1",
  "$root\tools\onyu_post_youtube_watcher.ps1",
  "$root\tools\onyu_auto_upload_live.mjs",
  "$root\tools\register_onyu_release_trigger.ps1",
  "$root\tools\check_dispatch_status.ps1",
  "$root\tools\generate_release_dashboard.py",
  "$root\tools\sync_opct_v22.py",
  "$root\tools\audit_all_8_channels.mjs",
  "$root\tools\build_winter_jeju_test_clip.py"
)
foreach ($f in $toolFiles) {
  if (Test-Path $f) { Copy-Item $f "$repo\tools\" -Force }
}

# 6. Incremental Git commit & rebase-safe push
& git -C $repo add -A
$status = & git -C $repo status --porcelain
if ($status) {
  & git -C $repo commit -m $Message
  & git -C $repo pull --rebase origin main 2>&1
  & git -C $repo push origin main 2>&1
  Write-Host "GITHUB_SYNC_PUSHED_OK"
} else {
  Write-Host "GITHUB_SYNC_NO_CHANGES"
}
