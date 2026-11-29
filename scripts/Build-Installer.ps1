[CmdletBinding()]
param(
    [string]$Version = '1.1.0',
    [switch]$SkipBuild,
    # 64-bit 7-Zip whose 7z.exe/7z.dll the installer uses to extract DeathRallyWin_10.exe.
    [string]$SevenZip = (Join-Path $env:ProgramFiles '7-Zip')
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if (!$SkipBuild) { & (Join-Path $PSScriptRoot 'Build.ps1') -Configuration Release }
if (!(Test-Path (Join-Path $root 'Release\DreeRally.exe'))) { throw 'Build Release first.' }
foreach ($name in @('7z.exe', '7z.dll', 'License.txt')) {
    if (!(Test-Path -LiteralPath (Join-Path $SevenZip $name))) { throw "$name not found in $SevenZip. Install 7-Zip (64-bit) or pass -SevenZip." }
}

# The installer ships the x86 vcruntime140.dll next to the game (app-local deployment).
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$vs = @(& $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath)[0]
$crt = Get-ChildItem -Path (Join-Path $vs 'VC\Redist\MSVC') -Filter vcruntime140.dll -Recurse |
    Where-Object { $_.DirectoryName -match '\\x86\\Microsoft\.VC\d+\.CRT$' } | Select-Object -First 1
if (!$crt) { throw 'x86 vcruntime140.dll not found in the Visual Studio redistributables.' }

# Official Inno Setup, installed portable in an ignored folder; no system-wide installation.
$innoDir = Join-Path $root '.local\innosetup'
$iscc = Join-Path $innoDir '6\ISCC.exe'
if (!(Test-Path -LiteralPath $iscc)) {
    New-Item -ItemType Directory -Path $innoDir -Force | Out-Null
    $page = Invoke-WebRequest 'https://jrsoftware.org/isdl.php' -UseBasicParsing
    $url = ([regex]'https://github\.com/jrsoftware/issrc/releases/download/[^"]+/innosetup-[\d.]+\.exe').Match($page.Content).Value
    if (!$url) { throw 'Inno Setup download link not found on jrsoftware.org.' }
    $setup = Join-Path $innoDir (Split-Path $url -Leaf)
    Invoke-WebRequest $url -OutFile $setup -UseBasicParsing
    $signature = Get-AuthenticodeSignature -LiteralPath $setup
    if ($signature.Status -ne 'Valid') { throw "Inno Setup download is not validly signed: $($signature.StatusMessage)" }
    $process = Start-Process -FilePath $setup -Wait -PassThru -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/CURRENTUSER', '/PORTABLE=1', "/DIR=`"$(Join-Path $innoDir '6')`""
    if ($process.ExitCode -ne 0) { throw "Inno Setup installation failed ($($process.ExitCode))." }
}

& $iscc /Q "/DAppVersion=$Version" "/DSevenZipDir=$SevenZip" "/DVcRuntimeDir=$($crt.DirectoryName)" (Join-Path $root 'installer\DreeRally.iss')
if ($LASTEXITCODE -ne 0) { throw "ISCC failed ($LASTEXITCODE)." }
Write-Host "Installer: $(Join-Path $root ".local\dist\DreeRally-$Version-setup.exe")"
