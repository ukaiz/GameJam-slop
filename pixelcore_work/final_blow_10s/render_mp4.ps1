$ErrorActionPreference = 'Stop'
Set-Location 'E:\GameProjects\RunPlatform\SnowSurprise\pixelcore_work\final_blow_10s'
$env:PX_PORT = '8667'
$env:CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
if (-not (Test-Path $env:CHROME)) {
  $env:CHROME = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
}
$env:PX_FFMPEG = 'C:\Users\nguye\AppData\Local\Programs\Python\Python312\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe'

Write-Host "CHROME=$env:CHROME"
Write-Host "Starting serve.mjs on port 8667..."
node '..\..\.agents\skills\pixelcore\scripts\serve.mjs' --port 8667 --detach

Write-Host "Capturing test frames (t=2.0, t=3.65, t=9.0)..."
node '..\..\.agents\skills\pixelcore\scripts\shot.mjs' index.html --out shots\test_impact.png --t 2.0 --gpu swiftshader --params nopasses=gi --strict
node '..\..\.agents\skills\pixelcore\scripts\shot.mjs' index.html --out shots\test_bubble.png --t 3.65 --gpu swiftshader --params nopasses=gi --strict
node '..\..\.agents\skills\pixelcore\scripts\shot.mjs' index.html --out shots\test_end.png --t 9.0 --gpu swiftshader --params nopasses=gi --strict

Write-Host "Recording 10s MP4 -> output\final_blow_10s.mp4..."
node '..\..\.agents\skills\pixelcore\scripts\record.mjs' index.html --out '..\..\output\final_blow_10s.mp4' --seconds 10 --fps 30 --upscale 2 --gpu swiftshader --params nopasses=gi

Write-Host "Stopping serve.mjs..."
node '..\..\.agents\skills\pixelcore\scripts\serve.mjs' --stop --port 8667
Write-Host "DONE!"
