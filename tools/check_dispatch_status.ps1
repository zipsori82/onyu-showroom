param(
  [string]$StatePath = "D:\마케팅팀\온유의이사일기\EP01_5분본편\sns_pack\dispatch_state.json"
)
Write-Host "=== 온유의 이사일기 전 채널 2트랙 배포 상태 ==="
if (Test-Path $StatePath) {
  $st = Get-Content -Raw -Encoding UTF8 $StatePath | ConvertFrom-Json
  Write-Host "회차: $($st.episode) | 목표 공개 시각: $($st.publishAtKST) | 본편: $($st.youtubeUrl)"
  $st.channels.PSObject.Properties | ForEach-Object {
    Write-Host ("  - {0,-20} : {1} ({2})" -f $_.Name, $_.Value.status, $_.Value.mode)
  }
}
Write-Host "`n=== Windows 작업 스케줄러 자동 트리거 ==="
& schtasks /Query /TN "Onyu_EP01_PostYouTubeAutoUpload" /FO LIST 2>&1 | Select-String "작업 이름|다음 실행 시간|상태|TaskName|Next Run Time|Status"
