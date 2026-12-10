[CmdletBinding()]
param(
    [ValidateSet('Check', 'Publish')][string] $Mode = 'Check',
    [Parameter(Mandatory)][string] $StateDirectory
)

$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$root = (Get-Item -LiteralPath (Join-Path $PSScriptRoot '..')).FullName
$receipt = & $node (Join-Path $PSScriptRoot 'backup_git.mjs') $Mode $root $StateDirectory
if ($LASTEXITCODE -ne 0) {
    throw "GitHub backup checks failed (exit $LASTEXITCODE)."
}
$receipt | ConvertFrom-Json
