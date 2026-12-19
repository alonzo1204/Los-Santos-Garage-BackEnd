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
  'src/server.ts'='8B54A1420CD6D63D8643C1FCEA749D9D4AD1F6CC9559351DD13C3E22C388A5F0'
  'src/routes/index.ts'='F1220D8BA16A0CA834BC1B7A05DFB2688B7D7CF516E998FF576F2972CA0CBAC6'
  'src/modules/products/public/public-product.dto.ts'='A0970980E8845D2A309778751762B87C755E2810F354B0F4CFFC457580CE4842'
  'src/modules/products/images/storage.ts'='AD10C461DD2253AC84A0F60F2B97A464E6CB8BC035FFCADA2CEA885BFBF0E1FE'
  'src/modules/products/images/product-image.service.ts'='DAF7BDACDDDB01A035DAAA7EA447A18712ADBED5CCBF382B6F0FA0F539E098C8'
  'src/modules/products/images/product-image.schema.ts'='BC6CA40A0DCA99B886EB5C843B895F3D25C3063D53BF68F755E53751C3F18065'
  'src/modules/products/images/product-image.routes.ts'='E14000626539BFBF4409DC60312293DCD4EDA446DE0145A7817620F825D19273'
  'src/modules/products/images/media.routes.ts'='42C261984BFCDF480A35BFD534D34178AEAC56851A6945B7A22FD5BD04AD2CD8'
  'src/modules/audit/audit.service.ts'='FA116A992683CC531B682A6BBEE0C99089E33EF449B61B6FF73CF6EB46C14639'
  'src/config/env.ts'='60D7C9BFF01E624C03F2153DD30DEECF10108B0CFF8FF90F3CE2F83796C6B7A7'
  'src/app.ts'='4271D52FDBE2D20A97737C32FD92FC9985DB343D662D5270D66EB3485E13B1E6'
  'package.json'='95A84CD7A12D5421053E401BA7040AF2F147C43D92A48A22112ACF60ED639271'
  'package-lock.json'='A442D03B2DFDBA6E6F38CABACF19FF296C10CEC5E660D3AD9FAB6A1059172C5D'
  'src/config/test-target.cjs'='660C432419C68500E1B11D2D197041D5F44DFB5E5B38FE492DEE1DDC3D1F36F2'
  'src/modules/products/public/public-product.service.ts'='F9D6ABBE0CD722346E80020079982D69709CED3DA607816CFB219FE5426B15E4'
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
