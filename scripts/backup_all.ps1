[CmdletBinding()]
param(
    [ValidateSet('Manual', 'Hook', 'Scheduled')]
    [string] $Trigger = 'Manual',
    [switch] $RefreshD1,
    [switch] $Resume
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$stateDir = Join-Path $root '.backup'
$driveRoot = 'G:\我的云端硬盘\非公开数据备份'
$driveFolders = @{
    '01' = '01_密钥与环境变量'
    '02' = '02_线上D1数据库快照'
    '03' = '03_核心清洗脚本与解析报告'
    '04' = '04_代码完整压缩包'
}
$windowsTar = Join-Path $env:SystemRoot 'System32\tar.exe'
$chinaTime = [TimeZoneInfo]::FindSystemTimeZoneById('China Standard Time')
$runIdPattern = '[0-9]{8}T[0-9]{9}Z'
$credentialPattern = '(?i)(^|[/\\])(\.env($|\.)|\.dev\.vars($|\.)|\.backup\.env$|wrangler\.(jsonc?|toml)$|[^/\\]*(secret|token|credential)[^/\\]*$)|\.(pem|key|p12|pfx)$'
$keyFile = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.ssh\id_ed25519_hostodo'

function Write-BackupStatus([string] $Message) {
    $line = '[{0}] {1}' -f [DateTimeOffset]::Now.ToString('o'), $Message
    Write-Host $line
    if ($script:logFile) { Add-Content -LiteralPath $script:logFile -Value $line -Encoding UTF8 }
}

function Read-BackupJson([string] $Path) {
    if (Test-Path -LiteralPath $Path -PathType Leaf) {
        Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
    }
}

function Write-BackupJson([string] $Path, $Value) {
    $temporary = "$Path.new"
    [IO.File]::WriteAllText($temporary, ($Value | ConvertTo-Json -Depth 12), [Text.UTF8Encoding]::new($false))
    if ([IO.File]::Exists($Path)) {
        [IO.File]::Replace($temporary, $Path, "$Path.prev")
        Remove-Item -LiteralPath "$Path.prev" -ErrorAction SilentlyContinue
    } else {
        [IO.File]::Move($temporary, $Path)
    }
}

function Get-WorkspaceFingerprint {
    $hash = [Security.Cryptography.SHA256]::Create()
    $encoding = [Text.Encoding]::UTF8
    try {
        $stack = [Collections.Generic.Stack[string]]::new()
        $stack.Push($root)
        while ($stack.Count) {
            $directory = $stack.Pop()
            foreach ($entry in (Get-ChildItem -LiteralPath $directory -Force | Sort-Object Name)) {
                if ($directory -eq $root -and $entry.Name -in @('.git', '.backup', '.wrangler', 'node_modules')) { continue }
                if ($entry.Name -in @('__pycache__', '.pytest_cache', '.ruff_cache')) { continue }
                $relative = $entry.FullName.Substring($root.Length + 1)
                $link = ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0
                if ($entry.PSIsContainer -and !$link) {
                    $stack.Push($entry.FullName)
                    continue
                }
                $contentHash = ''
                if (!$entry.PSIsContainer -and !$link -and $relative -match $credentialPattern) {
                    $contentHash = (Get-FileHash -LiteralPath $entry.FullName -Algorithm SHA256).Hash
                }
                $line = '{0}|{1}|{2}|{3}|{4}' -f $relative, $entry.Attributes, $entry.LastWriteTimeUtc.Ticks, $entry.Length, $contentHash
                $bytes = $encoding.GetBytes($line + [char]0)
                [void]$hash.TransformBlock($bytes, 0, $bytes.Length, $bytes, 0)
            }
        }

        $head = & git -C $root rev-parse HEAD
        if ($LASTEXITCODE -ne 0) { throw 'Could not read workspace HEAD.' }
        $index = & git -C $root -c core.quotepath=true ls-files --stage
        if ($LASTEXITCODE -ne 0) { throw 'Could not read staged paths.' }
        $sshHash = ''
        if (Test-Path -LiteralPath $keyFile -PathType Leaf) {
            $sshHash = (Get-FileHash -LiteralPath $keyFile -Algorithm SHA256).Hash
        }
        $bytes = $encoding.GetBytes((@($head, $sshHash) + $index) -join [char]0)
        [void]$hash.TransformFinalBlock($bytes, 0, $bytes.Length)
        [BitConverter]::ToString($hash.Hash).Replace('-', '')
    } finally {
        $hash.Dispose()
    }
}

function New-BackupArchive([string] $Path, [string[]] $TarArguments, [string] $ErrorLog) {
    $temporary = "$Path.pending"
    $ErrorActionPreference = 'Continue'
    & $windowsTar -czf $temporary --options 'gzip:!timestamp' @TarArguments 2> $ErrorLog
    $createExitCode = $LASTEXITCODE
    & $windowsTar -tzf $temporary 1> $null 2>> $ErrorLog
    $readExitCode = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($createExitCode -ne 0 -or $readExitCode -ne 0) { throw ('Could not build or verify archive ' + [IO.Path]::GetFileName($Path)) }
    Move-Item -LiteralPath $temporary -Destination $Path -Force
}

function Get-D1Archive($Run) {
    $Day = $Run.D1Day
    $cache = Join-Path $stateDir ('d1\' + $Day)
    New-Item -ItemType Directory -Path $cache -Force | Out-Null
    $archive = Join-Path $cache ("02_d1-$Day-$($Run.RunId).tar.gz")
    if (!$Run.D1Refresh) {
        $existing = Get-ChildItem -LiteralPath $cache -File -Filter "02_d1-$Day-*.tar.gz" |
            Where-Object Name -Match "^02_d1-$Day-$runIdPattern\.tar\.gz$" |
            Sort-Object Name -Descending | Select-Object -First 1
        if ($existing) { return $existing.FullName }
    }
    if (!(Test-Path -LiteralPath $archive -PathType Leaf)) {
        $sqlName = 'mingshi-planning-db.sql'
        $sql = Join-Path $cache $sqlName
        if ($Run.D1Refresh -and (Test-Path -LiteralPath $sql -PathType Leaf)) { Remove-Item -LiteralPath $sql }
        if (!(Test-Path -LiteralPath $sql -PathType Leaf)) {
            Write-BackupStatus "Exporting full remote D1 snapshot [$Day]."
            $temporary = Join-Path $cache 'mingshi-planning-db.pending.sql'
            $oldCI = $env:CI
            $env:CI = 'true'
            try {
                $ErrorActionPreference = 'Continue'
                & npx.cmd --no-install wrangler d1 export mingshi-planning-db --remote --skip-confirmation --output $temporary *> (Join-Path $cache 'export.log')
                $ErrorActionPreference = 'Stop'
                if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $temporary -PathType Leaf)) {
                    throw 'Wrangler D1 export failed. Consult the local export.log.'
                }
            } finally {
                $env:CI = $oldCI
            }
            Move-Item -LiteralPath $temporary -Destination $sql -Force
        }
        if ((Get-Item -LiteralPath $sql).Length -le 0) { throw 'D1 export is empty.' }
        New-BackupArchive $archive @('-C', $cache, $sqlName) (Join-Path $cache 'tar.log')
        Remove-Item -LiteralPath $sql
    }
    $archive
}

function Get-RunArchives($Run, [string] $RunDir) {
    $id = $Run.RunId
    $tarLog = Join-Path $RunDir 'tar.log'
    $secrets = Join-Path $RunDir ("01_credentials-$id.tar.gz")
    $reports = Join-Path $RunDir ("03_reports-$id.tar.gz")
    $workspace = Join-Path $RunDir ("04_workspace-$id.tar.gz")

    if (!(Test-Path -LiteralPath $secrets -PathType Leaf)) {
        Write-BackupStatus 'Archiving local configuration and the dedicated SSH key.'
        $secretFiles = @(Get-ChildItem -LiteralPath $root -Force -File | Where-Object Name -Match '^(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.backup\.env|wrangler\.(?:jsonc?|toml))$' | Select-Object -ExpandProperty Name)
        if (!(Test-Path -LiteralPath $keyFile -PathType Leaf) -or '.backup.env' -notin $secretFiles) {
            throw 'The dedicated SSH key or .backup.env is missing.'
        }
        $tarArguments = @('-C', $root) + $secretFiles
        $tarArguments += @('-C', (Split-Path -Parent $keyFile), (Split-Path -Leaf $keyFile))
        if (Test-Path -LiteralPath "$keyFile.pub" -PathType Leaf) { $tarArguments += (Split-Path -Leaf "$keyFile.pub") }
        New-BackupArchive $secrets $tarArguments $tarLog
    }

    if (!(Test-Path -LiteralPath $reports -PathType Leaf)) {
        Write-BackupStatus 'Archiving scripts, parsed data and validation outputs.'
        $reportPaths = @('scripts', 'parsed_output', 'outputs') | Where-Object {
            Test-Path -LiteralPath (Join-Path $root $_) -PathType Container
        }
        if ('outputs' -notin $reportPaths) { Write-BackupStatus 'No project outputs directory exists in this workspace.' }
        New-BackupArchive $reports (@('-C', $root) + $reportPaths) $tarLog
    }

    if (!(Test-Path -LiteralPath $workspace -PathType Leaf)) {
        Write-BackupStatus 'Archiving the complete workspace, including .git and uncommitted files.'
        New-BackupArchive $workspace @('--exclude=./.backup', '-C', $root, '.') $tarLog
    }

    $database = Get-D1Archive $Run
    foreach ($path in $secrets, $database, $reports, $workspace) {
        $file = Get-Item -LiteralPath $path
        [pscustomobject]@{ Path = $path; Name = $file.Name; Bytes = $file.Length; Sha256 = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash }
    }
}

function Publish-DriveBackup($Archives) {
    if (!(Test-Path -LiteralPath $driveRoot -PathType Container)) {
        throw 'The private folder in the mounted My Drive is unavailable.'
    }
    $previous = Read-BackupJson (Join-Path $stateDir 'drive-last.json')
    foreach ($archive in $Archives) {
        $category = $archive.Name.Substring(0, 2)
        $folder = Join-Path $driveRoot $driveFolders[$category]
        if (!(Test-Path -LiteralPath $folder -PathType Container)) { throw 'A private Drive backup subfolder is missing.' }
        $target = Join-Path $folder $archive.Name
        if ($category -in '01', '03' -and $previous) {
            $prior = $previous | Where-Object {
                $_.Name -match "^${category}_(?:credentials|reports)-$runIdPattern\.tar\.gz$" -and $_.Sha256 -eq $archive.Sha256
            } | Select-Object -First 1
            if ($prior) {
                $priorPath = Join-Path $folder $prior.Name
                if ((Test-Path -LiteralPath $priorPath -PathType Leaf) -and
                    (Get-FileHash -LiteralPath $priorPath -Algorithm SHA256).Hash -eq $archive.Sha256) { $target = $priorPath }
            }
        }
        if (!(Test-Path -LiteralPath $target -PathType Leaf) -or
            (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ne $archive.Sha256) {
            $temporary = "$target.pending"
            Copy-Item -LiteralPath $archive.Path -Destination $temporary -Force
            if ((Get-FileHash -LiteralPath $temporary -Algorithm SHA256).Hash -ne $archive.Sha256) {
                throw ('Drive write verification failed for ' + $archive.Name)
            }
            Move-Item -LiteralPath $temporary -Destination $target -Force
        }
        if ((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ne $archive.Sha256) {
            throw ('Drive readback verification failed for ' + $archive.Name)
        }
        [pscustomobject]@{ Name = [IO.Path]::GetFileName($target); Path = $target; Bytes = $archive.Bytes; Sha256 = $archive.Sha256 }
    }
    Get-ChildItem -LiteralPath (Join-Path $driveRoot $driveFolders['04']) -File |
        Where-Object Name -Match "^04_workspace-$runIdPattern\.tar\.gz$" |
        Sort-Object Name -Descending | Select-Object -Skip 10 |
        ForEach-Object { Remove-Item -LiteralPath $_.FullName }
}

function Remove-BackupCache([string] $Directory, [string] $Keep, [string] $Pattern, [int] $MinimumAgeMinutes = 0) {
    $absolute = [IO.Path]::GetFullPath($Directory)
    $expected = [IO.Path]::GetFullPath($stateDir).TrimEnd('\') + '\'
    if (!$absolute.StartsWith($expected, [StringComparison]::OrdinalIgnoreCase)) { throw 'Unexpected cache root.' }
    $cutoff = [DateTime]::UtcNow.AddMinutes(-$MinimumAgeMinutes)
    Get-ChildItem -LiteralPath $absolute -Directory | Where-Object {
        $_.Name -ne $Keep -and $_.Name -match $Pattern -and $_.CreationTimeUtc -lt $cutoff -and
        ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) -eq 0
    } | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force }
}

$script:logFile = $null
$runLock = $null
$workspaceLocation = $false
$oldGuard = $env:MATH_BACKUP_RUNNING
try {
    & git -C $root check-ignore --quiet --no-index -- .backup/
    if ($LASTEXITCODE -ne 0) { throw 'The backup runtime must be Git-ignored.' }
    & git -C $root check-ignore --quiet --no-index -- .backup.env
    if ($LASTEXITCODE -ne 0) { throw 'The backup connection settings must be Git-ignored.' }
    $trackedState = & git -C $root ls-files -- .backup/ .backup.env
    if ($LASTEXITCODE -ne 0 -or $trackedState) { throw 'Backup runtime or connection settings are tracked in Git.' }

    $runtime = New-Item -ItemType Directory -Path $stateDir -Force
    if ($runtime.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'The backup runtime directory is a reparse point.' }
    $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    & icacls.exe $stateDir '/inheritance:r' '/grant:r' ('*' + $sid + ':(OI)(CI)F') '*S-1-5-18:(OI)(CI)F' | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not restrict the local backup runtime permissions.' }
    $lockPath = Join-Path $stateDir 'run.lock'
    try {
        $runLock = [IO.File]::Open($lockPath, 'OpenOrCreate', 'ReadWrite', 'None')
    } catch [IO.IOException] {
        if ($Trigger -eq 'Manual') { throw 'Another backup is already running. See .backup\latest.json and .backup\backup.log.' }
        Write-Host 'Another backup is running. The scheduled check will pick up later changes.'
        exit 0
    }
    $env:MATH_BACKUP_RUNNING = '1'
    Push-Location -LiteralPath $root
    $workspaceLocation = $true
    $script:logFile = Join-Path $stateDir 'backup.log'
    if ((Test-Path -LiteralPath $script:logFile) -and (Get-Item -LiteralPath $script:logFile).Length -gt 2MB) {
        Move-Item -LiteralPath $script:logFile -Destination (Join-Path $stateDir 'backup.previous.log') -Force
    }

    $latestPath = Join-Path $stateDir 'latest.json'
    $pendingPath = Join-Path $stateDir 'pending.json'
    $latest = Read-BackupJson $latestPath
    $pending = Read-BackupJson $pendingPath
    $now = [DateTimeOffset]::UtcNow
    $day = [TimeZoneInfo]::ConvertTime($now, $chinaTime).ToString('yyyy-MM-dd')
    if ($Trigger -eq 'Scheduled' -and !$RefreshD1 -and $latest -and ($now - [DateTimeOffset]$latest.FinishedAt).TotalMinutes -lt 15 -and !$pending) {
        exit 0
    }
    $fingerprint = Get-WorkspaceFingerprint
    if (!$RefreshD1 -and !$Resume -and $latest -and !$pending -and $latest.Fingerprint -eq $fingerprint -and $latest.D1Day -eq $day) {
        if ($Trigger -ne 'Scheduled') {
            Write-BackupStatus "The current state is already backed up. Receipt: $latestPath"
            Write-Host ($latest | Select-Object RunId, GitHub, Drive, Hostodo | ConvertTo-Json -Depth 8)
        }
        exit 0
    }

    if ($Resume -and (!$pending -or $pending.RunId -notmatch "^$runIdPattern$")) { throw 'There is no pending run to resume.' }
    if ($pending -and $pending.RunId -match "^$runIdPattern$" -and
        ($Resume -or ($Trigger -eq 'Scheduled' -and !$RefreshD1 -and $pending.D1Day -eq $day -and
            ($now - [DateTimeOffset]$pending.StartedAt).TotalMinutes -lt 30) -or ($pending.Fingerprint -eq $fingerprint -and $pending.D1Day -eq $day -and (!$RefreshD1 -or $pending.D1Refresh)))) {
        $run = $pending
    } else {
        $run = [pscustomobject]@{
            RunId = $now.ToString("yyyyMMdd'T'HHmmssfff'Z'"); D1Day = $day; D1Refresh = [bool]$RefreshD1; Fingerprint = $fingerprint
            Trigger = $Trigger; StartedAt = $now.ToString('o'); FinishedAt = $null
            Archives = @(); GitHub = $null; Drive = @(); Hostodo = $null; Errors = @()
        }
    }
    $run.Errors = @()
    $runDir = Join-Path (Join-Path $stateDir 'runs') $run.RunId
    New-Item -ItemType Directory -Path $runDir -Force | Out-Null
    Write-BackupJson $pendingPath $run
    Write-BackupStatus "Backup [$($run.RunId)] started ($Trigger)."

    if (@($run.Archives).Count -ne 4) {
        try {
            $run.Archives = @(Get-RunArchives $run $runDir)
            Write-BackupJson $pendingPath $run
            try { Remove-BackupCache (Join-Path $stateDir 'runs') $run.RunId "^$runIdPattern$" 60 }
            catch { Write-BackupStatus 'Older local staging directories could not be cleaned.' }
        } catch {
            $run.Errors += 'Archives'
            Write-BackupStatus ('Archive preparation failed. Review protected runtime logs. ' + $_.Exception.Message)
        }
    }

    if (@($run.Drive).Count -ne 4 -and @($run.Archives).Count -eq 4) {
        try {
            $run.Drive = @(Publish-DriveBackup $run.Archives)
            Write-BackupJson (Join-Path $stateDir 'drive-last.json') $run.Drive
            Write-BackupJson $pendingPath $run
        } catch {
            $run.Errors += 'Google Drive'
            Write-BackupStatus ('Google Drive copy failed. ' + $_.Exception.Message)
        }
    }
    if (@($run.Drive).Count -eq 4) {
        foreach ($file in $run.Drive) { Write-BackupStatus "Google Drive mounted readback: $($file.Path) | $($file.Bytes) bytes | SHA256 $($file.Sha256)" }
    }

    if (!$run.GitHub) {
        try {
            $run.GitHub = & (Join-Path $PSScriptRoot 'backup_git.ps1') -Mode Publish -StateDirectory $stateDir
            if (!$run.GitHub) { throw 'Git publisher returned no receipt.' }
            Write-BackupJson $pendingPath $run
        } catch {
            $run.Errors += 'GitHub'
            Write-BackupStatus ('GitHub publication failed. ' + $_.Exception.Message)
        }
    }
    if ($run.GitHub) { Write-BackupStatus ('GitHub: ' + ($run.GitHub | ConvertTo-Json -Compress -Depth 5)) }

    if (!$run.Hostodo -and @($run.Archives).Count -eq 4) {
        try {
            . (Join-Path $PSScriptRoot 'backup_hostodo.ps1')
            $run.Hostodo = Publish-HostodoBackup -ProjectRoot $root -RunId $run.RunId -ArchivePaths @($run.Archives | Select-Object -ExpandProperty Path)
            if (!$run.Hostodo) { throw 'SSH publisher returned no receipt.' }
            Write-BackupJson $pendingPath $run
        } catch {
            $run.Errors += 'Hostodo'
            Write-BackupStatus ('Hostodo sync failed. ' + $_.Exception.Message)
        }
    }
    if ($run.Hostodo) {
        foreach ($file in $run.Hostodo.Files) { Write-BackupStatus "Hostodo readback: $($run.Hostodo.RemotePath)/$($file.Name) | $($file.Bytes) bytes | SHA256 $($file.Sha256)" }
    }

    $run.FinishedAt = [DateTimeOffset]::UtcNow.ToString('o')
    if ($run.Errors.Count -or !$run.GitHub -or !$run.Hostodo -or @($run.Drive).Count -ne 4) {
        Write-BackupJson $pendingPath $run
        Write-BackupStatus ('Backup incomplete. Check pending.json. Failed steps: ' + ($run.Errors -join ', '))
        exit 1
    }
    Write-BackupJson $latestPath $run
    Remove-Item -LiteralPath $pendingPath
    try {
        Remove-BackupCache (Join-Path $stateDir 'runs') '' "^$runIdPattern$"
        Remove-BackupCache (Join-Path $stateDir 'd1') $run.D1Day '^\d{4}-\d{2}-\d{2}$'
    } catch {
        Write-BackupStatus 'Backup verified. Local cache cleanup needs a retry.'
    }
    Write-BackupStatus "Backup [$($run.RunId)] completed. Receipt: $latestPath"
} catch {
    Write-BackupStatus ('Backup could not run. ' + $_.Exception.Message)
    exit 1
} finally {
    $env:MATH_BACKUP_RUNNING = $oldGuard
    if ($workspaceLocation) { Pop-Location }
    if ($runLock) { $runLock.Dispose() }
}
