param(
  [Parameter(Mandatory)][string]$File,
  [Parameter(Mandatory)][string]$Version
)

$ErrorActionPreference = 'Stop'
$signature = Get-AuthenticodeSignature -LiteralPath $File
if ($signature.Status -ne 'Valid' -or !$signature.TimeStamperCertificate) {
  throw "Invalid Windows signature or timestamp on $(Split-Path $File -Leaf)"
}
$signer = $signature.SignerCertificate.GetNameInfo(
  [System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false
)
if ($signer -cne 'SignPath Foundation') {
  throw "Unexpected signer: $signer"
}
$info = (Get-Item -LiteralPath $File).VersionInfo
if ($info.ProductName -cne 'ClickWave' -or $info.ProductVersion -cne $Version) {
  throw 'The signed file does not match the requested ClickWave product and version.'
}
Write-Host "Verified ClickWave $Version, signed by $signer."
