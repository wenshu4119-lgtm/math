[CmdletBinding()]
param(
    [ValidateSet('Manual', 'Hook', 'Scheduled')]
    [string] $Trigger = 'Manual',
    [switch] $RefreshD1,
    [switch] $Resume
)

$ErrorActionPreference = 'Stop'
if ($RefreshD1 -and $Resume) { throw 'Specify either -RefreshD1 or -Resume.' }
$root = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $root '.backup'
$envFile = Join-Path $root '.env'
foreach ($target in '.backup/', '.env') {
    & git -C $root check-ignore --quiet --no-index -- $target
    if ($LASTEXITCODE -ne 0) { throw 'The backup runtime and key must be Git-ignored.' }
}
$tracked = & git -C $root ls-files -- '.backup/' '.env'
if ($LASTEXITCODE -ne 0 -or $tracked) { throw 'The backup runtime or key is tracked in Git.' }
$directory = New-Item -ItemType Directory -Path $runtime -Force
if ($directory.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected backup runtime directory.' }

# Git may inherit PowerShell 7 module search paths when invoking Windows PowerShell.
# Load the ACL cmdlets that match this executable, keeping all existing file protections.
Import-Module (Join-Path $PSHOME 'Modules\Microsoft.PowerShell.Security\Microsoft.PowerShell.Security.psd1') -ErrorAction Stop
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().User
$system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
foreach ($target in @($runtime, $envFile)) {
    if (!(Test-Path -LiteralPath $target)) { continue }
    $item = Get-Item -LiteralPath $target -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected local settings or runtime path.' }
    $acl = Get-Acl -LiteralPath $target
    $acl.SetAccessRuleProtection($true, $false)
    foreach ($rule in @($acl.Access)) { $acl.RemoveAccessRuleSpecific($rule) }
    $inheritance = [Security.AccessControl.InheritanceFlags]::None
    if ($item.PSIsContainer) {
        $inheritance = [Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'
    }
    foreach ($sid in $identity, $system) {
        $rule = [Security.AccessControl.FileSystemAccessRule]::new(
            $sid, 'FullControl', $inheritance, 'None', 'Allow')
        $acl.AddAccessRule($rule)
    }
    Set-Acl -LiteralPath $target -AclObject $acl
}

$legacyLock = $null
$oldGuard = $env:MATH_BACKUP_RUNNING
try {
    try {
        $legacyLock = [IO.File]::Open((Join-Path $runtime 'run.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
    } catch [IO.IOException] {
        if ($Trigger -eq 'Manual') { throw 'Another project backup holds the run lock.' }
        exit 0
    }
    $env:MATH_BACKUP_RUNNING = '1'
    $arguments = @((Join-Path $PSScriptRoot 'backup-all.mjs'), $Trigger)
    if ($RefreshD1) { $arguments += 'Fresh' }
    if ($Resume) { $arguments += 'Resume' }
    & node @arguments
    exit $LASTEXITCODE
} finally {
    if ($legacyLock) { $legacyLock.Dispose() }
    $env:MATH_BACKUP_RUNNING = $oldGuard
}
