param(
  [string[]] $SiteUrls = @('https://mrxu.uk', 'https://junior.mrxu.uk', 'https://senior.mrxu.uk', 'https://art.mrxu.uk'),
  [switch] $FourPortalUpgrade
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

function Test-Response([string] $Url, [int[]] $Status, [string] $Method = 'GET', [switch] $PublicText, [string] $Body) {
  $request = [Net.Http.HttpRequestMessage]::new([Net.Http.HttpMethod]::new($Method), $Url)
  if ($Body) { $request.Content = [Net.Http.StringContent]::new($Body, $utf8, 'application/json') }
  try {
    $response = $client.SendAsync($request, [Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    try {
      if ([int] $response.StatusCode -notin $Status) {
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
    $landingHtml = Test-Response "$site/" 200 -PublicText
    foreach ($path in $internalPaths) { Test-Response "$site$path" 404 }
    if ($FourPortalUpgrade) {
      $subdomain = ([uri] $site).Host.Split('.')[0]
      $enrollmentHost = $subdomain -in @('junior', 'senior', 'art')
      if (!$enrollmentHost) {
        $clientScript = Test-Response "$site/public/js/wyj-home.js" 200 -PublicText
        $landingHtml = Test-Response "$site/exam-photo-diagnosis?quick=1" 200 -PublicText
        if (!$clientScript.Contains('/exam-photo-diagnosis?quick=1')) { throw "Quick assessment entry is missing at $site." }
      }
      if (!$landingHtml.Contains('3 分钟免找卷极速摸底')) { throw "Quick assessment form is missing at $site." }
      $track = if ($enrollmentHost) { $subdomain } else { 'senior' }
      $payload = @{ track = $track; subjectKey = 'en' } | ConvertTo-Json -Compress
      $quiz = Test-Response "$site/api/public/enrollment/quick-start" 200 POST -PublicText -Body $payload | ConvertFrom-Json
      if (!$quiz.ok -or !$quiz.proof -or @($quiz.questions).Count -ne 5) {
        throw "Expected five English quick assessment questions at $site."
      }
      foreach ($question in $quiz.questions) {
        if (!$question.id -or !$question.stem -or ($question.stem -match '听力|听说考试|listening comprehension')) {
          throw "Invalid English quick assessment question at $site."
        }
        if ($question.PSObject.Properties.Name -match '^(answer|answerText|correctAnswer|listeningAudioUrl|listeningScript)$') {
          throw "Private grading or listening data in a quick assessment question at $site."
        }
      }
    }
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
  if ($FourPortalUpgrade) {
    Test-Response "$mainUrl/api/teacher/lesson/close-lights" @(401, 403) POST -Body '{}'
    Test-Response "$mainUrl/api/parent/report" @(401, 403)
    Test-Response "$mainUrl/api/student/blind-practice" @(401, 403)
    Test-Response "$mainUrl/api/admin/enrollment/quick-bookings" @(401, 403)
  }
  "HTTP smoke passed on $($SiteUrls.Count) site(s)."
} finally {
  $client.Dispose()
}
