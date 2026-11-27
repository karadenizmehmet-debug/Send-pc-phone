# Aktar - Windows kurulumu (Mehmet Karadeniz, 2026-2027)
# Uygulamayı %LOCALAPPDATA%\Aktar klasörüne kopyalar, masaüstüne ve Başlat menüsüne
# kendi penceresinde açılan bir kısayol ekler. Yönetici izni gerekmez.
$ErrorActionPreference = 'Stop'
$kaynak = Split-Path -Parent $MyInvocation.MyCommand.Path
$hedef  = Join-Path $env:LOCALAPPDATA 'Aktar'

# Tarayıcıyı bul: önce Edge, sonra Chrome
$tarayici = $null
foreach ($ad in 'msedge.exe', 'chrome.exe') {
  foreach ($kok in 'HKLM:', 'HKCU:') {
    $k = Get-ItemProperty "$kok\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$ad" -ErrorAction SilentlyContinue
    if ($k -and $k.'(default)' -and (Test-Path $k.'(default)')) { $tarayici = $k.'(default)'; break }
  }
  if ($tarayici) { break }
}
if (-not $tarayici) {
  $adaylar = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  )
  foreach ($a in $adaylar) { if ($a -and (Test-Path $a)) { $tarayici = $a; break } }
}
if (-not $tarayici) { Write-Host 'Edge veya Chrome bulunamadi. Once birini kurun.' -ForegroundColor Red; exit 1 }

# Dosyaları kopyala (eski sürümün üzerine yazar; tarayıcıdaki ayarlar ve kod korunur)
if (Test-Path $hedef) { Remove-Item $hedef -Recurse -Force }
New-Item -ItemType Directory -Path $hedef | Out-Null
foreach ($oge in 'index.html', 'manifest.json', 'sw.js', 'lib', 'icons') {
  Copy-Item (Join-Path $kaynak $oge) $hedef -Recurse -Force
}

$adres = 'file:///' + ((Join-Path $hedef 'index.html') -replace '\\', '/')
$kabuk = New-Object -ComObject WScript.Shell
$yerler = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))
foreach ($yer in $yerler) {
  $kisayol = $kabuk.CreateShortcut((Join-Path $yer 'Aktar.lnk'))
  $kisayol.TargetPath = $tarayici
  $kisayol.Arguments = "--app=`"$adres`" --window-size=480,860"
  $kisayol.IconLocation = (Join-Path $hedef 'icons\aktar.ico')
  $kisayol.WorkingDirectory = $hedef
  $kisayol.Description = 'Aktar - telefon ile PC arasinda dosya gonder/al'
  $kisayol.Save()
}
Write-Host 'Aktar kuruldu. Masaustundeki "Aktar" simgesiyle acabilirsiniz.' -ForegroundColor Green
Start-Process $tarayici "--app=`"$adres`" --window-size=480,860"
