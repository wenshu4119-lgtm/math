function Get-HostodoBackupSettings {
    param([Parameter(Mandatory)][string]$ProjectRoot)

    $file = Join-Path $ProjectRoot '.backup.env'
    if (-not [IO.File]::Exists($file)) { throw 'Hostodo settings are missing from .backup.env.' }

    $settings = @{}
    foreach ($line in [IO.File]::ReadLines($file)) {
        if ($line -match '^(HOSTODO_[A-Z_]+)=(.*)$') {
            if ($settings.ContainsKey($Matches[1])) { throw 'Duplicate Hostodo setting in .backup.env.' }
            $settings[$Matches[1]] = $Matches[2].Trim()
        }
    }

    if ($settings.HOSTODO_HOST -notmatch '^[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$' -or
        $settings.HOSTODO_PORT -notmatch '^[0-9]{1,5}$' -or
        [int]$settings.HOSTODO_PORT -lt 1 -or [int]$settings.HOSTODO_PORT -gt 65535 -or
        $settings.HOSTODO_USER -notmatch '^[a-z_][a-z0-9_-]*$' -or
        $settings.HOSTODO_REMOTE_ROOT -notmatch '^/(?:[A-Za-z0-9_-]+/)+[A-Za-z0-9_-]+/?$' -or
        $settings.HOSTODO_HOST_KEY -notmatch '^ssh-ed25519 [A-Za-z0-9+/=]+$' -or
        -not [IO.File]::Exists($settings.HOSTODO_KEY_PATH)) {
        throw 'Hostodo settings are incomplete or invalid in .backup.env.'
    }

    [PSCustomObject]@{
        Server = $settings.HOSTODO_HOST
        Port = [int]$settings.HOSTODO_PORT
        User = $settings.HOSTODO_USER
        RemoteRoot = $settings.HOSTODO_REMOTE_ROOT.TrimEnd('/')
        HostKey = $settings.HOSTODO_HOST_KEY
        KeyPath = $settings.HOSTODO_KEY_PATH
        PasswordFallbackConfigured = $settings.ContainsKey('HOSTODO_PASSWORD_DPAPI')
    }
}

function Protect-HostodoBackupDiagnostic {
    param([PSCustomObject]$Config, [string]$Text)

    $values = @(
        "$($Config.User)@$($Config.Server)",
        $Config.Server,
        $Config.KeyPath,
        $Config.KeyPath.Replace('\','/'),
        $Config.HostKey,
        $Config.HostKey.Split(' ', 2)[1]
    )
    foreach ($value in $values) {
        if ($value) { $Text = $Text.Replace($value, '[redacted]') }
    }
    $Text
}

function Invoke-HostodoBackupProcess {
    param([string]$Executable, [string[]]$ProcessArguments)

    # Windows PowerShell 5.1 treats native stderr as a command error and
    # strips embedded quotes when it passes arguments to a native executable.
    $startInfo = [Diagnostics.ProcessStartInfo]::new($Executable)
    if ($startInfo.PSObject.Properties['ArgumentList']) {
        foreach ($argument in $ProcessArguments) { $startInfo.ArgumentList.Add($argument) }
    } else {
        $escaped = foreach ($argument in $ProcessArguments) {
            $escapedQuotes = [regex]::Replace($argument, '(\\*)"', '$1$1\"')
            '"' + ([regex]::Replace($escapedQuotes, '(\\+)$', '$1$1')) + '"'
        }
        $startInfo.Arguments = $escaped -join ' '
    }
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardInput = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $process = [Diagnostics.Process]::Start($startInfo)
    try {
        $process.StandardInput.Close()
        $stdout = $process.StandardOutput.ReadToEndAsync()
        $stderr = $process.StandardError.ReadToEndAsync()
        $process.WaitForExit()
        [PSCustomObject]@{
            ExitCode = $process.ExitCode
            Output = $stdout.GetAwaiter().GetResult()
            ErrorOutput = $stderr.GetAwaiter().GetResult()
        }
    } finally {
        $process.Dispose()
    }
}

function Publish-HostodoPasswordBackup {
    param([string]$ProjectRoot, [string]$RunId, [string[]]$ArchivePaths)

    $python = (Get-Command python.exe -CommandType Application).Source
    $helper = Join-Path $PSScriptRoot 'backup_hostodo_password.py'
    $receipt = [IO.Path]::GetTempFileName()
    try {
        $arguments = @('-B', $helper, '--project-root', $ProjectRoot, '--run-id', $RunId, '--receipt', $receipt) + $ArchivePaths
        $result = Invoke-HostodoBackupProcess -Executable $python -ProcessArguments $arguments
        if ($result.ExitCode -ne 0) {
            $lastDiagnostics = ($result.ErrorOutput.Trim() -split '\r?\n' | Select-Object -Last 4) -join ' '
            throw "Hostodo password upload failed (exit $($result.ExitCode)). $lastDiagnostics"
        }
        Get-Content -LiteralPath $receipt -Raw | ConvertFrom-Json
    } finally {
        [IO.File]::Delete($receipt)
    }
}

function Publish-HostodoBackup {
    param(
        [Parameter(Mandatory)][string]$ProjectRoot,
        [Parameter(Mandatory)][ValidatePattern('^[0-9]{8}T[0-9]{9}Z$')][string]$RunId,
        [Parameter(Mandatory)][ValidateCount(4, 4)][string[]]$ArchivePaths
    )

    $ErrorActionPreference = 'Stop'
    $config = Get-HostodoBackupSettings -ProjectRoot $ProjectRoot
    $ssh = (Get-Command ssh.exe -CommandType Application).Source
    $scp = (Get-Command scp.exe -CommandType Application).Source
    $target = "$($config.User)@$($config.Server)"
    $root = $config.RemoteRoot
    $destination = "$root/$RunId"
    $upload = "$root/.upload-$RunId-$([Guid]::NewGuid().ToString('N'))"
    $knownHosts = [IO.Path]::GetTempFileName()

    try {
        $hostLabel = $config.Server
        if ($config.Port -ne 22) { $hostLabel = "[$hostLabel]:$($config.Port)" }
        [IO.File]::WriteAllText($knownHosts, "$hostLabel $($config.HostKey)`n")
        $connection = @(
            '-F', 'none', '-i', $config.KeyPath,
            '-o', ('UserKnownHostsFile="' + $knownHosts.Replace('\','/') + '"'),
            '-o', 'GlobalKnownHostsFile=none',
            '-o', 'StrictHostKeyChecking=yes',
            '-o', 'HostKeyAlgorithms=ssh-ed25519',
            '-o', 'BatchMode=yes',
            '-o', 'IdentitiesOnly=yes',
            '-o', 'IdentityAgent=none',
            '-o', 'PasswordAuthentication=no',
            '-o', 'KbdInteractiveAuthentication=no',
            '-o', 'ConnectTimeout=15',
            '-o', 'ServerAliveInterval=20',
            '-o', 'ServerAliveCountMax=3'
        )

        $authCheck = Invoke-HostodoBackupProcess -Executable $ssh -ProcessArguments ($connection + @('-p', $config.Port, $target, 'true'))
        $sshExit = $authCheck.ExitCode
        if ($sshExit -ne 0) {
            if ($sshExit -eq 255 -and $config.PasswordFallbackConfigured -and
                $authCheck.ErrorOutput -match 'Permission denied \([^)]*\bpublickey\b[^)]*\)') {
                return (Publish-HostodoPasswordBackup -ProjectRoot $ProjectRoot -RunId $RunId -ArchivePaths $ArchivePaths)
            }
            $diagnostic = Protect-HostodoBackupDiagnostic -Config $config -Text $authCheck.ErrorOutput.Trim()
            throw "Hostodo key authentication check failed (exit $sshExit). $diagnostic"
        }

        function Invoke-HostodoBackupSsh {
            param([string]$Command, [string]$Description)
            $result = Invoke-HostodoBackupProcess -Executable $ssh -ProcessArguments ($connection + @('-p', $config.Port, $target, $Command))
            if ($result.ExitCode -ne 0) {
                $diagnostic = Protect-HostodoBackupDiagnostic -Config $config -Text $result.ErrorOutput.Trim()
                throw "Hostodo $Description failed (exit $($result.ExitCode)). $diagnostic"
            }
            $result.Output -split '\r?\n' | Where-Object { $_ }
        }

        $files = foreach ($path in $ArchivePaths) {
            $item = Get-Item -LiteralPath $path
            if ($item -isnot [IO.FileInfo] -or $item.Name -notmatch '^[A-Za-z0-9][A-Za-z0-9._-]+$') {
                throw 'Hostodo requires ordinary archive files with safe ASCII names.'
            }
            [PSCustomObject]@{
                Path = $item.FullName
                Name = $item.Name
                Bytes = $item.Length
                Sha256 = (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
            }
        }
        if (@($files.Name | Sort-Object -Unique).Count -ne $files.Count) {
            throw 'Hostodo archive names must be unique.'
        }

        $remoteFiles = ($files.Name | ForEach-Object { "'$_'" }) -join ' '
        $listTemplate = 'set -eu; cd ''{0}''; for f in {1}; do test -f "$f"; test ! -L "$f"; size=$(stat -c %s -- "$f"); sha=$(sha256sum -- "$f"); printf "%s\t%s\t%s\n" "$f" "$size" "${{sha%% *}}"; done'
        function Confirm-HostodoBackupFiles {
            param([string]$RemoteDirectory)
            $rows = @(Invoke-HostodoBackupSsh -Command ($listTemplate -f $RemoteDirectory, $remoteFiles) -Description 'archive checksum verification')
            $expected = @($files | ForEach-Object { ($_.Name, $_.Bytes, $_.Sha256) -join [char]9 })
            if ($rows.Count -ne $expected.Count -or (Compare-Object -ReferenceObject $expected -DifferenceObject $rows -CaseSensitive)) {
                throw 'Hostodo archive names, lengths, or SHA-256 checksums differ from local output.'
            }
        }

        $setup = 'set -eu; umask 077; test ! -L ''{0}''; mkdir -p -- ''{0}''; chmod 700 -- ''{0}''; if test -d ''{1}'' && test ! -L ''{1}'' && test -f ''{1}/.hostodo-backup-run''; then printf "%s\n" existing; else test ! -e ''{1}''; test ! -L ''{1}''; mkdir -- ''{2}''; printf "%s\n" staged; fi'
        $status = @(Invoke-HostodoBackupSsh -Command ($setup -f $root, $destination, $upload) -Description 'private directory setup')
        if ($status.Count -ne 1 -or $status[0] -notin 'existing', 'staged') {
            throw 'Hostodo did not confirm a private upload location.'
        }

        if ($status[0] -eq 'existing') {
            Confirm-HostodoBackupFiles -RemoteDirectory $destination
        } else {
            try {
                $uploadTarget = "${target}:$upload/"
                $localPaths = @($files.Path)
                $arguments = $connection + @('-P', $config.Port, '-q') + $localPaths + @($uploadTarget)
                $transfer = Invoke-HostodoBackupProcess -Executable $scp -ProcessArguments $arguments
                if ($transfer.ExitCode -ne 0) {
                    $diagnostic = Protect-HostodoBackupDiagnostic -Config $config -Text $transfer.ErrorOutput.Trim()
                    throw "Hostodo SCP transfer failed (exit $($transfer.ExitCode)). $diagnostic"
                }

                Confirm-HostodoBackupFiles -RemoteDirectory $upload
                $publish = 'set -eu; umask 077; cd ''{0}''; chmod 600 -- {1}; touch .hostodo-backup-run; mv -nT -- ''{0}'' ''{2}''; test ! -e ''{0}''; test -f ''{2}/.hostodo-backup-run'''
                Invoke-HostodoBackupSsh -Command ($publish -f $upload, $remoteFiles, $destination) -Description 'verified archive publication' | Out-Null
            } catch {
                try {
                    Invoke-HostodoBackupSsh -Command ('rm -rf -- ''{0}''' -f $upload) -Description 'partial upload cleanup' | Out-Null
                } catch {
                    Write-Warning 'Hostodo could not remove the incomplete staging directory.'
                }
                throw
            }
        }

        $retention = 'set -eu; find ''{0}'' -regextype posix-extended -mindepth 1 -maxdepth 1 -type d -regex ''.*/[0-9]{{8}}T[0-9]{{9}}Z'' -mmin +20160 -execdir sh -c ''for d do if test -f "$d/.hostodo-backup-run"; then rm -rf -- "$d" || exit; fi; done'' sh {{}} +'
        Invoke-HostodoBackupSsh -Command ($retention -f $root) -Description '14-day managed history retention' | Out-Null

        [PSCustomObject]@{
            RemotePath = $destination
            Files = @($files | Select-Object Name, Bytes, Sha256)
        }
    } finally {
        [IO.File]::Delete($knownHosts)
    }
}
