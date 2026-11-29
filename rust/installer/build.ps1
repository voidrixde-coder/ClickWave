param(
  [Parameter(Mandatory)][string]$Nsis,
  [Parameter(Mandatory)][string]$SdlDll,
  [Parameter(Mandatory)][string]$SdlLicense,
  [string]$OutputDirectory = (Join-Path $PSScriptRoot '../target/installer'),
  [ValidateSet('x86_64-pc-windows-msvc', 'x86_64-pc-windows-gnu', 'x86_64-pc-windows-gnullvm')]
  [string]$Target,
  [string]$CertificateThumbprint,
  [switch]$ApplicationOnly,
  [string]$SignedApplication
)

$ErrorActionPreference = 'Stop'
if ($SignedApplication -and ($ApplicationOnly -or $CertificateThumbprint)) {
  throw 'Use the existing signed application only when building a separate installer.'
}
$rustDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$source = (Resolve-Path (Join-Path $rustDir '..')).Path
$manifest = Join-Path $rustDir 'Cargo.toml'
$meta = cargo metadata --locked --filter-platform x86_64-pc-windows-gnu --format-version 1 --manifest-path $manifest | ConvertFrom-Json
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$version = ($meta.packages | Where-Object name -eq 'clickwave').version
$loaderCrate = $meta.packages | Where-Object name -eq 'webview2-com-sys'
$loader = Get-ChildItem -LiteralPath (Split-Path $loaderCrate.manifest_path) -Recurse -Filter 'WebView2Loader.dll' |
  Where-Object { $_.FullName -match '[\\/]x64[\\/]' } | Select-Object -First 1
if (!$loader) { throw 'The WebView2 SDK loader DLL is unavailable.' }
$output = New-Item -ItemType Directory -Force -Path $OutputDirectory
$build = New-Item -ItemType Directory -Force -Path (Join-Path $meta.target_directory 'windows-installer')
$exe = Join-Path $build.FullName 'ClickWave.exe'
$installer = Join-Path $output.FullName "ClickWave-$version-Windows-x64.exe"
$pendingInstaller = Join-Path $build.FullName "Pending-$version-Windows-x64.exe"

if ($SignedApplication) {
  $signed = (Resolve-Path -LiteralPath $SignedApplication).Path
  $signature = Get-AuthenticodeSignature -LiteralPath $signed
  $info = (Get-Item -LiteralPath $signed).VersionInfo
  if ($signature.Status -ne 'Valid' -or $info.ProductName -ne 'ClickWave' -or $info.ProductVersion -ne $version) {
    throw 'The signed ClickWave application has an invalid signature or does not match the release version.'
  }
  Copy-Item -LiteralPath $signed -Destination $exe -Force
} else {
  $buildArgs = @('build', '--locked', '--release', '--manifest-path', $manifest)
  $targetDir = $meta.target_directory
  if ($Target) {
    $buildArgs += @('--target', $Target)
    $targetDir = Join-Path $targetDir $Target
  }
  cargo @buildArgs
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  Copy-Item -LiteralPath (Join-Path $targetDir 'release/clickwave.exe') -Destination $exe -Force
}
Copy-Item -LiteralPath (Resolve-Path $SdlDll).Path -Destination (Join-Path $build.FullName 'SDL2.dll') -Force
Copy-Item -LiteralPath (Resolve-Path $SdlLicense).Path -Destination (Join-Path $build.FullName 'SDL-LICENSE.txt') -Force
Copy-Item -LiteralPath $loader.FullName -Destination $build.FullName -Force

function Sign-ClickWaveFile([string]$File) {
  if (!$CertificateThumbprint) { return }
  $signTool = (Get-Command signtool.exe -ErrorAction Stop).Source
  & $signTool sign /sha1 $CertificateThumbprint /fd SHA256 /tr 'http://timestamp.digicert.com' /td SHA256 $File
  if ($LASTEXITCODE -ne 0 -or (Get-AuthenticodeSignature -LiteralPath $File).Status -ne 'Valid') {
    throw "Windows could not verify the signature of $File"
  }
}

Sign-ClickWaveFile $exe
if ($ApplicationOnly) {
  $application = Join-Path $output.FullName 'ClickWave.exe'
  Copy-Item -LiteralPath $exe -Destination $application -Force
  Get-Item -LiteralPath $application
  return
}
& (Resolve-Path $Nsis).Path "/DROOT=$source" "/DBIN=$($build.FullName)" "/DOUTPUT=$pendingInstaller" "/DVERSION=$version" (Join-Path $PSScriptRoot 'windows.nsi')
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $pendingInstaller -PathType Leaf)) {
  throw 'The ClickWave installer build failed.'
}
Sign-ClickWaveFile $pendingInstaller
Move-Item -LiteralPath $pendingInstaller -Destination $installer -Force
Get-Item -LiteralPath $installer
