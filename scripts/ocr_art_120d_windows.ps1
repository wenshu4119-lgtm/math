param([Parameter(Mandatory=$true)][string] $Jobs)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrResult, Windows.Media.Ocr, ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType=WindowsRuntime]
$AsTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.IsGenericMethodDefinition -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
function Await-WinRt($Operation, [Type] $Type) {
    $Task = $AsTask.MakeGenericMethod($Type).Invoke($null, @($Operation))
    $Task.GetAwaiter().GetResult()
}
$Engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('zh-Hans-CN'))
if ($null -eq $Engine) { throw 'The Windows Simplified Chinese OCR language pack is required.' }
foreach ($Line in [System.IO.File]::ReadLines($Jobs, [Text.Encoding]::UTF8)) {
    $Job = ConvertFrom-Json -InputObject $Line
    if ([System.IO.File]::Exists($Job.output)) { continue }
    if (![System.IO.File]::Exists($Job.image)) {
        $Deadline = [DateTime]::UtcNow.AddMinutes(2)
        do {
            Start-Sleep -Milliseconds 25
            if ([DateTime]::UtcNow -gt $Deadline) { throw "Missing staged OCR image $($Job.image)" }
        } until ([System.IO.File]::Exists($Job.image))
    }
    $File = Await-WinRt ([Windows.Storage.StorageFile]::GetFileFromPathAsync($Job.image)) ([Windows.Storage.StorageFile])
    $Stream = Await-WinRt ($File.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    try {
        $Decoder = Await-WinRt ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($Stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
        $Bitmap = Await-WinRt ($Decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
        try {
            $Result = Await-WinRt ($Engine.RecognizeAsync($Bitmap)) ([Windows.Media.Ocr.OcrResult])
            $Rows = foreach ($Row in $Result.Lines) {
                ,@(foreach ($Word in $Row.Words) {
                    $Rect = $Word.BoundingRect
                    ,@([Math]::Round($Rect.X / $Bitmap.PixelWidth, 5), [Math]::Round($Rect.Y / $Bitmap.PixelHeight, 5), [Math]::Round(($Rect.X + $Rect.Width) / $Bitmap.PixelWidth, 5), [Math]::Round(($Rect.Y + $Rect.Height) / $Bitmap.PixelHeight, 5), $Word.Text)
                })
            }
            $Job.PSObject.Properties.Remove('image')
            $Output = $Job.output
            $Job.PSObject.Properties.Remove('output')
            $Job | Add-Member -NotePropertyName ocr -NotePropertyValue 'windows-zh-Hans-CN'
            $Job | Add-Member -NotePropertyName angle -NotePropertyValue $Result.TextAngle
            $Job | Add-Member -NotePropertyName words -NotePropertyValue @($Rows)
            $Json = ConvertTo-Json -InputObject $Job -Depth 6 -Compress
            [System.IO.File]::WriteAllText($Output + '.tmp', $Json, [Text.UTF8Encoding]::new($false))
            [System.IO.File]::Move($Output + '.tmp', $Output)
        } finally { $Bitmap.Dispose() }
    } finally { $Stream.Dispose() }
}
