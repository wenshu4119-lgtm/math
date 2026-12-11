[CmdletBinding()]
param(
    [ValidateSet('Manual', 'Hook', 'Scheduled')]
    [string] $Trigger = 'Manual',
    [switch] $RefreshD1,
    [switch] $Resume
)

& (Join-Path $PSScriptRoot 'backup-all.ps1') @PSBoundParameters
exit $LASTEXITCODE
