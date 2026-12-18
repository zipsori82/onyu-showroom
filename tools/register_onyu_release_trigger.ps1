param(
  [string]$ManifestPath = "D:\마케팅팀\온유의이사일기\EP01_5분본편\sns_pack\episode_manifest.json"
)

$manifest = Get-Content -Raw -Encoding UTF8 $ManifestPath | ConvertFrom-Json
$ep = $manifest.episode
$dt = [datetime]::ParseExact("$($manifest.publishDate) $($manifest.publishTime)", "yyyy-MM-dd HH:mm", $null).AddMinutes(1)
$sd = $dt.ToString("yyyy/MM/dd")
$st = $dt.ToString("HH:mm")
$taskName = "Onyu_${ep}_PostYouTubeAutoUpload"

$psCmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"D:\마케팅팀\온유의이사일기\tools\onyu_post_youtube_watcher.ps1`" -ManifestPath `"$ManifestPath`""

Write-Host "Registering Windows Scheduled Task: $taskName at $sd $st KST"
& schtasks /Create /F /SC ONCE /SD $sd /ST $st /TN $taskName /TR $psCmd
if ($LASTEXITCODE -eq 0) {
  Write-Host "REGISTERED_OK: $taskName ($sd $st)"
  & schtasks /Query /TN $taskName /FO LIST | Select-String "작업 이름|다음 실행 시간|상태|TaskName|Next Run Time|Status"
} else {
  Write-Error "Failed to register task $taskName (exit $LASTEXITCODE)"
  exit $LASTEXITCODE
}
