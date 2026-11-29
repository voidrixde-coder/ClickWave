param(
  [Parameter(Mandatory)][string]$MakeAppx,
  [Parameter(Mandatory)][string]$Executable,
  [Parameter(Mandatory)][string]$SdlDll,
  [Parameter(Mandatory)][string]$SdlLicense,
  [Parameter(Mandatory)][string]$WebView2Loader,
  [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9.-]{2,49}$')][string]$PackageName,
  [Parameter(Mandatory)][ValidateNotNullOrEmpty()][string]$Publisher,
  [Parameter(Mandatory)][ValidateNotNullOrEmpty()][string]$PublisherDisplayName,
  [Parameter(Mandatory)][version]$Version,
  [string]$OutputDirectory = (Join-Path $PSScriptRoot '../target/store')
)

$ErrorActionPreference = 'Stop'
if ($Version.Major -eq 0 -or $Version.Revision -ne 0 -or
    (($Version.Major, $Version.Minor, $Version.Build) | Where-Object { $_ -ge 65536 })) {
  throw 'Use a four-part version ending in .0 with a nonzero major and components below 65536.'
}

$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$output = (New-Item -ItemType Directory -Path $OutputDirectory -Force).FullName
$staging = (New-Item -ItemType Directory -Path (Join-Path $output ('msix-stage-' + [guid]::NewGuid().ToString('N')))).FullName
$pending = Join-Path $output ((Split-Path $staging -Leaf) + '.msix')
$destination = Join-Path $output "$PackageName-$Version-x64.msix"

function Write-Logo([System.Drawing.Image]$Source, [int]$Size, [string]$Path) {
  $bitmap = [System.Drawing.Bitmap]::new($Size, $Size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  try {
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.DrawImage($Source, 0, 0, $Size, $Size)
    $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $graphics.Dispose()
    $bitmap.Dispose()
  }
}

try {
  $payload = [ordered]@{
    'ClickWave.exe' = $Executable
    'SDL2.dll' = $SdlDll
    'SDL-LICENSE.txt' = $SdlLicense
    'WebView2Loader.dll' = $WebView2Loader
  }
  foreach ($name in $payload.Keys) {
    Copy-Item -LiteralPath (Resolve-Path -LiteralPath $payload[$name]).Path -Destination (Join-Path $staging $name)
  }
  foreach ($name in 'renderer','packs','assets','LICENSE','CREDITS.md','SOUNDLISTE.md') {
    Copy-Item -LiteralPath (Join-Path $root $name) -Destination $staging -Recurse
  }

  [xml]$manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'AppxManifest.xml') -Raw
  $manifest.Package.Identity.SetAttribute('Name', $PackageName)
  $manifest.Package.Identity.SetAttribute('Publisher', $Publisher)
  $manifest.Package.Identity.SetAttribute('Version', $Version.ToString(4))
  $manifest.Package.Properties.PublisherDisplayName = $PublisherDisplayName
  $manifest.Save((Join-Path $staging 'AppxManifest.xml'))

  Add-Type -AssemblyName System.Drawing
  $storeAssets = (New-Item -ItemType Directory -Path (Join-Path $staging 'StoreAssets')).FullName
  $logo = [System.Drawing.Image]::FromFile((Join-Path $root 'assets/icon.png'))
  try {
    Write-Logo $logo 50 (Join-Path $storeAssets 'StoreLogo.png')
    Write-Logo $logo 150 (Join-Path $storeAssets 'Square150x150Logo.png')
    Write-Logo $logo 44 (Join-Path $storeAssets 'Square44x44Logo.png')
  } finally {
    $logo.Dispose()
  }

  & (Resolve-Path -LiteralPath $MakeAppx).Path pack /d $staging /p $pending
  if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $pending -PathType Leaf)) {
    throw 'MakeAppx could not build or validate the ClickWave MSIX.'
  }
  Move-Item -LiteralPath $pending -Destination $destination -Force
  Get-Item -LiteralPath $destination
} finally {
  $absolute = (Resolve-Path -LiteralPath $staging).Path
  if ($absolute.StartsWith($output.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase) -and
      (Split-Path $absolute -Leaf) -match '^msix-stage-[a-f0-9]{32}$') {
    Remove-Item -LiteralPath $absolute -Recurse -Force
  }
  if (Test-Path -LiteralPath $pending -PathType Leaf) { Remove-Item -LiteralPath $pending -Force }
}
