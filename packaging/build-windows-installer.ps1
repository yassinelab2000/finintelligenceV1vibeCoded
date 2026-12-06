param(
    [string]$Version = '0.1.2'
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$workRoot = Join-Path $PSScriptRoot '.work'
$imageRoot = Join-Path $workRoot 'image'
$inputRoot = Join-Path $workRoot 'input'
$distRoot = Join-Path $repoRoot 'dist'
$jarPath = Join-Path $repoRoot "backend\target\finintelligence-$Version.jar"

if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) {
    throw 'Build prerequisite missing: Maven. This is needed only on the computer that builds the installer.'
}
if (-not (Get-Command jpackage -ErrorAction SilentlyContinue)) {
    throw 'Build prerequisite missing: JDK 25 with jpackage. Friends who install the finished app do not need Java.'
}
$innoCompiler = Get-Command ISCC.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (-not $innoCompiler) {
    $candidate = Join-Path $env:LOCALAPPDATA 'Programs\Inno Setup 7\ISCC.exe'
    if (Test-Path -LiteralPath $candidate) { $innoCompiler = $candidate }
}
if (-not $innoCompiler) {
    throw 'Inno Setup 7 is needed only on the computer that builds the installer.'
}

New-Item -ItemType Directory -Force -Path $workRoot, $distRoot | Out-Null
Push-Location (Join-Path $repoRoot 'backend')
try {
    & mvn -B -DskipTests package
    if ($LASTEXITCODE -ne 0) { throw 'Maven could not build the application.' }
} finally {
    Pop-Location
}
if (-not (Test-Path -LiteralPath $jarPath)) { throw "Expected application JAR not found: $jarPath" }

foreach ($buildPath in @($imageRoot, $inputRoot)) {
    if (-not (Test-Path -LiteralPath $buildPath)) { continue }
    $resolvedWork = (Resolve-Path -LiteralPath $workRoot).Path.TrimEnd('\') + '\'
    $resolvedBuildPath = (Resolve-Path -LiteralPath $buildPath).Path
    if (-not $resolvedBuildPath.StartsWith($resolvedWork, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Refusing to remove build output outside packaging/.work: $resolvedBuildPath"
    }
    Remove-Item -LiteralPath $resolvedBuildPath -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $imageRoot, $inputRoot | Out-Null
Copy-Item -LiteralPath $jarPath -Destination $inputRoot

$jpackageArgs = @(
    '--type', 'app-image',
    '--input', $inputRoot,
    '--name', 'FinIntelligence',
    '--main-jar', "finintelligence-$Version.jar",
    '--app-version', $Version,
    '--vendor', 'FinIntelligence',
    '--description', 'Private, on-device financial report review',
    '--dest', $imageRoot
)
& jpackage @jpackageArgs
if ($LASTEXITCODE -ne 0) { throw 'jpackage could not create the self-contained Windows application image.' }

$appImage = Join-Path $imageRoot 'FinIntelligence'
if (-not (Test-Path -LiteralPath (Join-Path $appImage 'FinIntelligence.exe'))) {
    throw 'The packaged FinIntelligence launcher was not created.'
}

& $innoCompiler "/DAppVersion=$Version" (Join-Path $PSScriptRoot 'FinIntelligence.iss')
if ($LASTEXITCODE -ne 0) { throw 'Inno Setup could not create the Windows installer.' }
$installerPath = Join-Path $distRoot "FinIntelligence-Setup-$Version.exe"
if (-not (Test-Path -LiteralPath $installerPath)) { throw "Installer was not created at $installerPath" }

Write-Host "Created installer: $installerPath"
Write-Host 'Users can install it without Docker, Java, Python, Maven, or administrator access.'
