param(
  [string[]] $SiteUrls = @('https://mrxu.uk', 'https://junior.mrxu.uk', 'https://senior.mrxu.uk', 'https://art.mrxu.uk')
)

$ErrorActionPreference = 'Stop'
$mainUrl = $SiteUrls[0]
$internalPaths = @(
  '/.dev.vars',
  '/.dev.vars.example',
  '/wrangler.jsonc',
  '/Cloudflare部署指南.md',
  '/AI接入与预算运维说明.md',
  '/招生诊断与识图接口契约.md',
  '/geometry_handout/chapters/01_体系总览与训练方案.md'
)
$forbiddenWording = '兼职|许老师|高中全日制|高中脱产|初中知识补充|初中衔接'
$utf8 = [Text.UTF8Encoding]::new($false, $true)
$handler = [Net.Http.HttpClientHandler]::new()
$handler.AllowAutoRedirect = $false
$client = [Net.Http.HttpClient]::new($handler)
$client.Timeout = [TimeSpan]::FromSeconds(15)

function Test-Response([string] $Url, [int] $Status, [string] $Method = 'GET', [switch] $PublicText) {
  $request = [Net.Http.HttpRequestMessage]::new([Net.Http.HttpMethod]::new($Method), $Url)
  try {
    $response = $client.SendAsync($request, [Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    try {
      if ([int] $response.StatusCode -ne $Status) {
        throw "$Method $Url returned $([int] $response.StatusCode), expected $Status."
      }
      if ($PublicText) {
        $content = $utf8.GetString($response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult())
        if ($content -match $forbiddenWording) { throw "Unexpected wording at $Url." }
        return $content
      }
    } finally {
      $response.Dispose()
    }
  } catch {
    throw "$Method ${Url}: $($_.Exception.Message)"
  } finally {
    $request.Dispose()
  }
}

try {
  foreach ($site in $siteUrls) {
    Test-Response "$site/" 200 -PublicText | Out-Null
    foreach ($path in $internalPaths) { Test-Response "$site$path" 404 }
  }
  Test-Response "$mainUrl/login" 200 -PublicText | Out-Null
  Test-Response "$mainUrl/admin" 200 -PublicText | Out-Null
  $grant = Test-Response "$mainUrl/frontend/modules/module-admin-direct-grant.js" 200 -PublicText
  if (!$grant.Contains('确认建档并立即生效授权')) { throw 'Direct grant action is missing.' }
  $menu = Test-Response "$mainUrl/frontend/components/node-actions.js" 200 -PublicText
  if (!$menu.Contains('Escape')) { throw 'Node actions keyboard handler is missing.' }

  Test-Response "$mainUrl/api/admin/students/direct-list" 403
  Test-Response "$mainUrl/api/admin/students/direct-grant" 403 POST
  Test-Response "$mainUrl/api/admin/students/stu_00000000000000000000000000000000/append-grant" 403 POST
  "HTTP smoke passed on $($SiteUrls.Count) site(s)."
} finally {
  $client.Dispose()
}
