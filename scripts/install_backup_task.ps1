[CmdletBinding(SupportsShouldProcess)]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$taskName = 'MathProjectBackup'
$hookSource = Join-Path $repository '.githooks/post-commit'
$backupScript = Join-Path $PSScriptRoot 'backup_all.ps1'
$taskLauncher = Join-Path $PSScriptRoot 'backup_task.vbs'
$wscript = Join-Path $env:SystemRoot 'System32/wscript.exe'

foreach ($file in @($hookSource, $backupScript, $taskLauncher, $wscript)) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
        throw "Required file is missing: $file"
    }
}

$hookDestination = & git -C $repository rev-parse --path-format=absolute --git-path hooks/post-commit
if ($LASTEXITCODE -ne 0 -or -not $hookDestination) {
    throw 'Cannot locate the active Git post-commit hook.'
}

$hookDestination = [IO.Path]::GetFullPath($hookDestination)
$repositoryPrefix = [IO.Path]::GetFullPath($repository).TrimEnd('\') + '\'
if (-not $hookDestination.StartsWith($repositoryPrefix, [StringComparison]::OrdinalIgnoreCase)) {
    throw "The active Git hooks directory is outside this project: $hookDestination"
}

$hookExists = Test-Path -LiteralPath $hookDestination -PathType Leaf
if ($hookExists -and (Get-FileHash -LiteralPath $hookSource).Hash -ne (Get-FileHash -LiteralPath $hookDestination).Hash) {
    throw "Preserving the existing post-commit hook: $hookDestination"
}

$arguments = '//B //Nologo "{0}"' -f $taskLauncher
$account = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction -Execute $wscript -Argument $arguments -WorkingDirectory $repository
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(15) -RepetitionInterval (New-TimeSpan -Minutes 15)
$principal = New-ScheduledTaskPrincipal -UserId $account -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -Hidden -StartWhenAvailable -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$description = 'Runs project backup checks every 15 minutes in the signed-in Windows session.'
$definition = New-ScheduledTask -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description $description
$currentTask = Get-ScheduledTask -TaskPath '\' -TaskName $taskName -ErrorAction SilentlyContinue
if ($currentTask -and (-not $currentTask.Actions -or $currentTask.Actions[0].Arguments -ne $arguments)) {
    throw "Preserving an unrelated Scheduled Task: $taskName"
}

if (-not $hookExists -and $PSCmdlet.ShouldProcess($hookDestination, 'Install post-commit hook')) {
    New-Item -Path (Split-Path -Parent $hookDestination) -ItemType Directory -Force | Out-Null
    Copy-Item -LiteralPath $hookSource -Destination $hookDestination
}

if ($PSCmdlet.ShouldProcess($taskName, 'Register 15-minute background backup task')) {
    Register-ScheduledTask -TaskPath '\' -TaskName $taskName -InputObject $definition -Force | Out-Null
    $registered = Get-ScheduledTask -TaskPath '\' -TaskName $taskName
    $info = Get-ScheduledTaskInfo -TaskPath '\' -TaskName $taskName
    [pscustomobject]@{
        Hook = $hookDestination
        Task = $registered.TaskName
        Interval = $registered.Triggers[0].Repetition.Interval
        LogonType = $registered.Principal.LogonType
        NextRun = $info.NextRunTime
    }
}
