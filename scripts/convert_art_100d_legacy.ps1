param([Parameter(Mandatory=$true)][string]$Manifest)
$ErrorActionPreference = 'Stop'
$jobs = Get-Content -LiteralPath $Manifest -Raw -Encoding UTF8 | ConvertFrom-Json
$converter = New-Object -ComObject KWPS.Application
$converter.Visible = $false
$converter.DisplayAlerts = 0
try {
    try { $converter.AutomationSecurity = 3 } catch { }
    foreach ($job in $jobs) {
        $document = $converter.Documents.Open($job.source, $false, $true)
        try { $document.SaveAs2($job.output, 16) }
        finally { $document.Close(0) }
    }
} finally {
    $converter.Quit()
}
