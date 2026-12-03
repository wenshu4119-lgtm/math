param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]] $WranglerArgs
)

$ErrorActionPreference = 'Stop'
$releaseRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
if ((Get-Location).Path -ne $releaseRoot -or [IO.Path]::GetPathRoot($releaseRoot) -ne 'D:\') {
  throw '请从 D 盘生产发布工作目录运行 Wrangler。'
}
if (!$WranglerArgs) { $WranglerArgs = @('deploy', '--keep-vars') }

$runtime = Join-Path (Split-Path -Parent $releaseRoot) 'wrangler-runtime'
$scratch = Join-Path $runtime 'tmp'
$npmCache = Join-Path $runtime 'npm-cache'
New-Item -ItemType Directory -Path $scratch, $npmCache -Force | Out-Null
$env:TEMP = $scratch
$env:TMP = $scratch
$env:npm_config_cache = $npmCache
$env:WRANGLER_LOG_PATH = Join-Path $runtime ('wrangler-' + [guid]::NewGuid().ToString('N') + '.log')

$launcher = Get-Command npx.cmd -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (!$launcher) {
  $candidate = Join-Path $env:USERPROFILE '.workbuddy-ai/binaries/node/versions/22.22.2-6/npx.cmd'
  if (Test-Path -LiteralPath $candidate) { $launcher = $candidate }
}
if (!$launcher) { throw '未找到 npx，请将 Node.js 的 npx.cmd 加入 PATH。' }

& $launcher --yes wrangler@4.169.1 @WranglerArgs
exit $LASTEXITCODE
