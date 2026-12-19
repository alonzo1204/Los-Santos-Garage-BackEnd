param([Parameter(Mandatory=$true)][ValidateSet('Local','Inspect','Permissions','Tests')][string]$Stage)
$ErrorActionPreference='Stop'
$root=Join-Path $env:LOCALAPPDATA 'LSG-Integration-Tests'
$data=Join-Path $env:LOCALAPPDATA 'LSG-Integration-PG18'
$bin=Join-Path $env:ProgramFiles 'PostgreSQL\18\bin'
Set-Location -LiteralPath $root
$id=[Security.Principal.WindowsIdentity]::GetCurrent()
if ($env:USERDOMAIN -ne $env:COMPUTERNAME -or ([Security.Principal.WindowsPrincipal]$id).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Use non-elevated local account' }
if (Get-ChildItem Env: | Where-Object Name -Match '^(PG|DB_|LSG_|DATABASE_URL|NODE_OPTIONS|NODE_PATH|JWT|AWS_|.*PASSWORD|.*SECRET|.*TOKEN|API_PREFIX|VITEST|NODE_ENV)') { throw 'Use clean process' }
if ((Test-Path "$env:APPDATA\postgresql\pgpass.conf") -or (Test-Path '.npmrc') -or (Test-Path '.lsg-runs\active.jsonl')) { throw 'Private file or interrupted run' }
if (Get-ChildItem -Force -File -Recurse | Where-Object { $_.Name -match '^\.env($|\.)' -and $_.Name -ne '.env.example' }) { throw 'Private environment' }
foreach($path in $root,$data,"$root\.lsg-runs","$root\docs\integration"){
  if ((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected link' }
}
$acl=Get-Acl -LiteralPath $data
$allowed=@($id.User.Value,'S-1-5-18','S-1-5-32-544')
if (!$acl.AreAccessRulesProtected -or $acl.Access.Count -ne 3) {throw 'Unexpected data ACL'}
foreach($rule in $acl.Access){
  $who=$rule.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value
  if ($who -notin $allowed -or $rule.AccessControlType -ne 'Allow' -or $rule.FileSystemRights -ne 'FullControl' -or [int]$rule.InheritanceFlags -ne 3 -or [int]$rule.PropagationFlags -ne 0) {throw 'Unexpected data rights'}
  $allowed=@($allowed|Where-Object {$_ -ne $who})
}
$head=git rev-parse HEAD
if ($LASTEXITCODE -or $head -ne 'f3592c2e834fdfc755619a52752d4c20a9a7bc35') {throw 'Wrong checkout'}
$expected=@{
  'src/config/test-target.cjs'='B93C4802FD537DCD33A940826EE85D1069E4AF72B283073036C1BBF8206383F4'
  'src/modules/products/public/public-product.service.ts'='6ED80BD996E12AD0394D281A221E5B222172FF6E4A97C89FDD47D53711E54EA3'
  'src/middlewares/error.middleware.ts'='A658AC4BB59B76D22CA322B42D48B6B86BD2B6D67E0B0671042612DAE779C8AF'
  'tests/integration/products.postgres.test.ts'='1DB4E7D3C063EFFAAC7446CC9C36D09CFE29D78892F4810C896D3770E5D2665B'
  'tests/public-candidates.test.ts'='289483CED889AE4415289CED589A1445A92E9E4E6CB29DEF60ADC1530123C7FF'
  'tests/public-products.test.ts'='C7049F389247124E370C8EB9B83EFB5652B9CC85768C5BFC47EA3FD3C3DCFF4D'
  'docs/integration/permissions.sql'='1D04F73965C2F2BC4222C148727F798953AB84A754863FF99462E52C0128D7C1'
  'docs/integration/check.sql'='179FBFE4C97F9FE4C83310AD365F5A794E6AF4893A3EDE0AAC6DF72947012F64'
  'docs/integration/snapshot.cjs'='BE2AE1A1FCF1B4031267786F98008A00878B5044D81D7B8544CB5133BA4F08A6'
}
$changes=git status --porcelain --untracked-files=all
if ($LASTEXITCODE) {throw 'Cannot inspect checkout'}
foreach($line in $changes) {
  $file=$line.Substring(3)
  if ($line.Substring(0,2) -notin ' M','??' -or (!$expected.ContainsKey($file) -and $file -ne 'docs/integration/run.ps1')) {throw 'Unexpected local change'}
}
foreach($file in $expected.Keys) {
  if ((Get-FileHash -LiteralPath $file).Hash -ne $expected[$file]) {throw "Review $file"}
}
$rules=@(Get-Content "$data\pg_hba.conf" | Where-Object {$_ -notmatch '^\s*(#|$)'} | ForEach-Object { $_.Trim() -replace '\s+',' ' })
$approved=@('host postgres,lsg_integration_test lsg_it_admin 127.0.0.1/32 scram-sha-256',
'host lsg_integration_test lsg_it_migrator,lsg_it_runner 127.0.0.1/32 scram-sha-256',
'host all all 0.0.0.0/0 reject','host all all ::/0 reject')
if (($rules -join '|') -ne ($approved -join '|')) { throw 'HBA mismatch' }
function Confirm-LsgInstance {
  $pidfile=Get-Content "$data\postmaster.pid" -First 6
  $listeners=@(Get-NetTCPConnection -LocalPort 55432 -State Listen)
  if ($listeners.Count -ne 1 -or $listeners[0].LocalAddress -ne '127.0.0.1' -or $listeners[0].OwningProcess -ne [int]$pidfile[0] -or $pidfile[1].Replace('/','\') -ne $data -or $pidfile[3] -ne '55432' -or $pidfile[5] -ne '127.0.0.1') {throw 'Unexpected listener'}
  $process=Get-CimInstance Win32_Process -Filter "ProcessId=$($listeners[0].OwningProcess)"
  if ($process.ExecutablePath -ne "$bin\postgres.exe" -or !$process.CommandLine.Replace('/','\').Contains($data)) {throw 'Unexpected process'}
  return ($pidfile -join '|')
}
$identity=Confirm-LsgInstance
$version=& "$bin\postgres.exe" --version
if ($LASTEXITCODE -or $version -notmatch ' 18\.4$') {throw 'Unexpected binary'}
Write-Host 'PASS_LOCAL_PREFLIGHT'
if ($Stage -eq 'Local') {return}
if ($Stage -ne 'Tests') {
  $mode=if ($Stage -eq 'Permissions') {'on'} else {'off'}
  $dir=$data.Replace('\','/')
  & "$bin\psql.exe" -X -W -h 127.0.0.1 -p 55432 -d lsg_integration_test -U lsg_it_admin -v "apply=$mode" -v "data_dir=$dir" -f docs/integration/permissions.sql
  if ($LASTEXITCODE) {throw 'Admin checks failed. Stop and inspect before retry.'}
  return
}
if ((Read-Host 'Type TEST-31 to authorize synthetic writes and selective cleanup') -cne 'TEST-31') {throw 'Cancelled'}
$env:NODE_ENV='test'
$env:DB_HOST='127.0.0.1'
$env:DB_PORT='55432'
$env:DB_NAME='lsg_disabled'
$env:DB_TEST_NAME='lsg_integration_test'
$env:LSG_ALLOW_TEST_DB='lsg_integration_test'
$env:DB_SSL='false'
$env:DB_USER='lsg_it_runner'
$env:LOG_LEVEL='silent'
$env:NO_COLOR='1'
try {
  $env:LSG_IT_PASSWORD=[Net.NetworkCredential]::new('',(Read-Host 'Runner' -AsSecureString)).Password
  $before=node docs/integration/snapshot.cjs
  if ($LASTEXITCODE -or $before -notmatch '^[a-f0-9]{64}$') {throw 'Snapshot failed'}
  Write-Host 'PASS_PRE_SCHEMA_HISTORY_ACL_EMPTY'
  $old=@(Get-ChildItem .lsg-runs -Filter '*.jsonl' -File | ForEach-Object Name)
  $bytes=New-Object byte[] 64
  $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
  try {$rng.GetBytes($bytes); $env:JWT_SECRET=[Convert]::ToBase64String($bytes)}
  finally {$rng.Dispose(); [Array]::Clear($bytes,0,$bytes.Length)}
  if ($identity -ne (Confirm-LsgInstance)) {throw 'Server changed'}
  $ErrorActionPreference='Continue'
  $summary=@(npm.cmd run test:postgres 2>&1 | ForEach-Object {
    $line=[string]$_
    if ($line -match '^\s*(Tests|Test Files)\s+\d+ passed \(\d+\)\s*$') {$line}
  })
  $exitCode=$LASTEXITCODE
  $ErrorActionPreference='Stop'
  $env:JWT_SECRET=$null
  $summary
  if ($exitCode -ne 0 -or !($summary -match 'Tests\s+31 passed \(31\)')) {throw 'Stop. Preserve manifest and review failed or omitted tests.'}
  if ($identity -ne (Confirm-LsgInstance)) {throw 'Server changed'}
  $after=node docs/integration/snapshot.cjs
  if ($LASTEXITCODE -or $before -ne $after) {throw 'Metadata or cleanup mismatch'}
  $new=@(Get-ChildItem .lsg-runs -Filter '*.jsonl' -File | Where-Object {$_.Name -notin $old})
  if ($new.Count -ne 1 -or (Test-Path '.lsg-runs\active.jsonl')) {throw 'Unexpected manifest'}
  $last=Get-Content $new[0].FullName -Tail 1 | ConvertFrom-Json
  if ($last.event -ne 'clean' -or $last.runId -ne $new[0].BaseName) {throw 'Missing clean marker'}
  Write-Host 'PASS_31_CLEAN_19_HISTORY_8_SCHEMA_ACL_UNCHANGED'
} finally {
  $env:JWT_SECRET=$null
  $env:LSG_IT_PASSWORD=$null
  $env:LSG_ALLOW_TEST_DB=$null
}
