$ErrorActionPreference = "Stop"

$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
  throw "C# compiler not found at $csc"
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Resolve-Path (Join-Path $scriptDir "..\..")
$desktopAppDir = Join-Path $scriptDir "desktop-app"
$outDir = Join-Path $scriptDir "dist-exe"
$wvPkgDir = Join-Path $scriptDir "vendor\webview2\pkg"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$wvCoreDll = Join-Path $wvPkgDir "lib\net462\Microsoft.Web.WebView2.Core.dll"
$wvWinFormsDll = Join-Path $wvPkgDir "lib\net462\Microsoft.Web.WebView2.WinForms.dll"
$wvLoaderDll = Join-Path $wvPkgDir "runtimes\win-x64\native\WebView2Loader.dll"

foreach ($reqFile in @($wvCoreDll, $wvWinFormsDll, $wvLoaderDll)) {
  if (-not (Test-Path $reqFile)) {
    throw "Required WebView2 binary missing: $reqFile"
  }
}

# 1. Package apps/web/dist into web_dist.zip cleanly (excluding downloads/ to avoid recursive EXEs)
$webDistDir = Join-Path $rootDir "apps\web\dist"
if (-not (Test-Path (Join-Path $webDistDir "index.html"))) {
  throw "Web production build not found at $webDistDir. Run 'npm --workspace=apps/web run build' first."
}
$stageWebDir = Join-Path $outDir "web_stage"
if (Test-Path $stageWebDir) { Remove-Item $stageWebDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $stageWebDir | Out-Null
Get-ChildItem $webDistDir | Where-Object { $_.Name -ne "downloads" } | Copy-Item -Destination $stageWebDir -Recurse -Force

$webZip = Join-Path $outDir "web_dist.zip"
if (Test-Path $webZip) { Remove-Item $webZip -Force }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($stageWebDir, $webZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
Remove-Item $stageWebDir -Recurse -Force

# 2. Generate crisp 32x32 32-bit RGBA Windows Icon (PrintHubAgent.ico)
Add-Type -AssemblyName System.Drawing
$iconPath = Join-Path $outDir "PrintHubAgent.ico"
$bmp = New-Object System.Drawing.Bitmap 32, 32, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Point 0, 0),
  (New-Object System.Drawing.Point 32, 32),
  [System.Drawing.Color]::FromArgb(255, 79, 70, 229),
  [System.Drawing.Color]::FromArgb(255, 236, 72, 153)
)
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 7
$path.AddArc(1, 1, $r * 2, $r * 2, 180, 90)
$path.AddArc(31 - ($r * 2), 1, $r * 2, $r * 2, 270, 90)
$path.AddArc(31 - ($r * 2), 31 - ($r * 2), $r * 2, $r * 2, 0, 90)
$path.AddArc(1, 31 - ($r * 2), $r * 2, $r * 2, 90, 90)
$path.CloseFigure()
$g.FillPath($bgBrush, $path)

$whiteBrush = [System.Drawing.Brushes]::White
$navyBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 15, 23, 42))
$g.FillRectangle($whiteBrush, 10, 6, 12, 6)
$g.FillRectangle($whiteBrush, 6, 11, 20, 10)
$g.FillRectangle($navyBrush, 9, 13, 14, 2)
$g.FillRectangle($whiteBrush, 9, 18, 14, 8)
$g.FillRectangle($navyBrush, 11, 21, 10, 2)
$g.FillRectangle($navyBrush, 11, 24, 7, 1)
$g.Dispose()

$ms = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter($ms)
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]1)
$pixelBytesLen = 32 * 32 * 4
$andMaskLen = 32 * 4
$dibSize = 40 + $pixelBytesLen + $andMaskLen
$bw.Write([Byte]32); $bw.Write([Byte]32); $bw.Write([Byte]0); $bw.Write([Byte]0)
$bw.Write([UInt16]1); $bw.Write([UInt16]32); $bw.Write([UInt32]$dibSize); $bw.Write([UInt32]22)
$bw.Write([UInt32]40); $bw.Write([Int32]32); $bw.Write([Int32]64)
$bw.Write([UInt16]1); $bw.Write([UInt16]32); $bw.Write([UInt32]0)
$bw.Write([UInt32]$pixelBytesLen); $bw.Write([Int32]0); $bw.Write([Int32]0); $bw.Write([UInt32]0); $bw.Write([UInt32]0)
for ($y = 31; $y -ge 0; $y--) {
  for ($x = 0; $x -lt 32; $x++) {
    $c = $bmp.GetPixel($x, $y)
    $bw.Write([Byte]$c.B); $bw.Write([Byte]$c.G); $bw.Write([Byte]$c.R); $bw.Write([Byte]$c.A)
  }
}
$bw.Write((New-Object Byte[] $andMaskLen))
$bw.Flush()
[System.IO.File]::WriteAllBytes($iconPath, $ms.ToArray())
$bw.Close()
$bmp.Dispose()

# 3. Compile Self-Contained WebView2 Desktop App (PrintAgent.exe)
$appCs = Join-Path $desktopAppDir "PrintAgentApp.cs"
$setupCs = Join-Path $desktopAppDir "PrintAgentInstaller.cs"
$portableExe = Join-Path $outDir "PrintAgent.exe"
$setupExe = Join-Path $outDir "PrintAgent-Setup.exe"

Write-Host "Compiling self-contained WebView2 PC Software (PrintAgent.exe)..."
& $csc /nologo /target:winexe /platform:x64 /optimize+ `
  /win32icon:$iconPath `
  /resource:"$wvCoreDll,Microsoft.Web.WebView2.Core.dll" `
  /resource:"$wvWinFormsDll,Microsoft.Web.WebView2.WinForms.dll" `
  /resource:"$wvLoaderDll,WebView2Loader.dll" `
  /resource:"$webZip,web_dist.zip" `
  /r:System.dll `
  /r:System.Core.dll `
  /r:System.Drawing.dll `
  /r:System.Windows.Forms.dll `
  /r:System.Web.Extensions.dll `
  /r:System.IO.Compression.dll `
  /r:System.IO.Compression.FileSystem.dll `
  /r:Microsoft.CSharp.dll `
  /r:$wvCoreDll `
  /r:$wvWinFormsDll `
  /out:$portableExe `
  $appCs
if ($LASTEXITCODE -ne 0) { throw "Failed compiling PrintAgentApp.cs" }

# 4. Compile Setup Wizard Installer (PrintAgent-Setup.exe) embedding PrintAgent.exe payload
Write-Host "Compiling Setup Installer (PrintAgent-Setup.exe) with embedded Desktop Software..."
& $csc /nologo /target:winexe /platform:x64 /optimize+ `
  /win32icon:$iconPath `
  /resource:"$portableExe,PrintHubAgent.exe" `
  /r:System.dll `
  /r:System.Core.dll `
  /r:System.Drawing.dll `
  /r:System.Windows.Forms.dll `
  /r:System.Web.Extensions.dll `
  /r:Microsoft.CSharp.dll `
  /out:$setupExe `
  $setupCs
if ($LASTEXITCODE -ne 0) { throw "Failed compiling PrintAgentInstaller.cs" }

# Remove temporary build intermediates so dist-exe only contains final EXEs
Remove-Item -Force -ErrorAction SilentlyContinue $webZip, $iconPath

# 5. Sync to download directories (no duplicate v3.6 copy)
$targets = @(
  (Join-Path $rootDir "apps\web\public\downloads"),
  (Join-Path $rootDir "backend\public\downloads")
)

foreach ($dir in $targets) {
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Copy-Item -Force $setupExe (Join-Path $dir "PrintAgent-Setup.exe")
  Copy-Item -Force $portableExe (Join-Path $dir "PrintAgent.exe")
  Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $dir "PrintAgent-v3.6-Setup.exe")
  Write-Host "Synced WebView2 PC Software EXEs to $dir"
}

Get-ChildItem (Join-Path $rootDir "backend\public\downloads") | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
