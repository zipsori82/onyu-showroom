param(
  [string]$ManifestPath = "D:\마케팅팀\온유의이사일기\EP01_5분본편\sns_pack\episode_manifest.json",
  [switch]$SkipWait
)

$ErrorActionPreference = "Continue"
$logDir = "D:\마케팅팀\온유의이사일기\tools\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$manifest = Get-Content -Raw -Encoding UTF8 $ManifestPath | ConvertFrom-Json
$ep = $manifest.episode
$videoId = $manifest.youtube.videoId
$profileId = $manifest.eldoProfile
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$logFile = Join-Path $logDir "watcher_${ep}_${stamp}.log"

function Log($msg) {
  $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $msg"
  $line | Tee-Object -FilePath $logFile -Append | Out-Null
}

Log "=== Onyu Post-YouTube Auto-Upload Watcher START ($ep / videoId=$videoId / profile=$profileId) ==="

# 1. Save active manifest pointer for cab nodejs script
Set-Content -Path "D:\마케팅팀\온유의이사일기\tools\active_manifest.txt" -Value $ManifestPath -Encoding UTF8

# 2. Wait until YouTube video is actually PUBLIC via oEmbed HTTP 200
if (-not $SkipWait) {
  $oembedUrl = "https://www.youtube.com/oembed?url=https://youtu.be/$videoId&format=json"
  $isPublic = $false
  for ($i = 1; $i -le 45; $i++) {
    try {
      $resp = Invoke-WebRequest -Uri $oembedUrl -UseBasicParsing -TimeoutSec 10
      if ($resp.StatusCode -eq 200) {
        Log "YouTube PUBLIC confirmed on attempt $i (HTTP 200): https://youtu.be/$videoId"
        $isPublic = $true
        break
      }
    } catch {
      Log "Attempt $i/45: YouTube not public yet ($($_.Exception.Message)). Waiting 20s..."
    }
    Start-Sleep -Seconds 20
  }
  if (-not $isPublic) {
    Log "ABORT: YouTube video https://youtu.be/$videoId did not become public within 15 minutes. Skipping SNS auto-upload."
    exit 1
  }
} else {
  Log "SkipWait enabled - proceeding immediately."
}

# 3. Ensure ELDO profile is online
$cab = "C:\Users\user\.connect-ai\connect-ai-browser\0.8.8\bin\cab.mjs"
$profilesOut = & node $cab profiles list 2>&1 | Out-String
if ($profilesOut -notmatch "$profileId.*online") {
  Log "ELDO profile $profileId is offline. Launching via open-profile.ps1..."
  & powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\user\tools\eldo-profile\open-profile.ps1" -ProfileId $profileId
  Start-Sleep -Seconds 10
}

# 4. Run auto-uploader for all channels marked pending_post_youtube
Log "Launching onyu_auto_upload_live.mjs via ELDO profile $profileId..."
$runOut = & node $cab nodejs -f "D:\마케팅팀\온유의이사일기\tools\onyu_auto_upload_live.mjs" --profile $profileId 2>&1 | Out-String
Log $runOut
Log "=== Watcher DONE ($ep) ==="
