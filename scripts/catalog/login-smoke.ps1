$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Resolve-Path (Join-Path $PSScriptRoot '..\..'))
$email = Read-Host 'Administrative email'
$secret = Read-Host 'Password' -AsSecureString
$prior = $OutputEncoding
try {
  $OutputEncoding = [Text.UTF8Encoding]::new($false)
  @{email=$email; password=[Net.NetworkCredential]::new('', $secret).Password} |
    ConvertTo-Json -Compress | node scripts/catalog/smoke.cjs login
  if ($LASTEXITCODE) {throw 'Login smoke failed'}
} finally {
  $secret.Dispose()
  $OutputEncoding = $prior
}
