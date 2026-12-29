[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repository = 'rniemand/TimeClicker'
$workflow = 'release.yml'
$scriptPath = (Resolve-Path -LiteralPath $PSCommandPath).Path
$scriptFileName = 'Update-TimeClicker.ps1'
$destination = Split-Path -Parent $scriptPath

if ((Split-Path -Leaf $scriptPath) -ine $scriptFileName) {
    throw "This updater must be named '$scriptFileName' so cleanup can preserve it."
}

function Get-GhCommand {
    $gh = Get-Command gh -ErrorAction SilentlyContinue
    if ($gh) {
        return $gh.Source
    }

    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        throw 'GitHub CLI is not installed and winget is unavailable. Install winget or GitHub CLI, then run this script again.'
    }

    Write-Host 'GitHub CLI was not found. Installing it with winget...'
    & winget install --id GitHub.cli --exact --source winget --accept-source-agreements --accept-package-agreements
    if ($LASTEXITCODE -ne 0) {
        throw "GitHub CLI installation failed with exit code $LASTEXITCODE."
    }

    $machinePath = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = "$machinePath;$userPath"

    $gh = Get-Command gh -ErrorAction SilentlyContinue
    if (-not $gh) {
        $candidates = @(
            (Join-Path $env:LOCALAPPDATA 'Programs\GitHub CLI\gh.exe'),
            (Join-Path $env:ProgramFiles 'GitHub CLI\gh.exe')
        )
        $ghPath = $candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
        if ($ghPath) {
            $env:Path = "$(Split-Path -Parent $ghPath);$env:Path"
            $gh = Get-Command gh -ErrorAction SilentlyContinue
        }
    }

    if (-not $gh) {
        throw 'GitHub CLI was installed, but gh.exe is not available in this PowerShell session. Open a new PowerShell window and run this script again.'
    }

    return $gh.Source
}

$gh = Get-GhCommand

& $gh auth status --hostname github.com *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Please sign in to GitHub. Follow the prompts in the browser to authorize access to the private repository.'
    & $gh auth login --hostname github.com --web
    if ($LASTEXITCODE -ne 0) {
        throw 'GitHub CLI sign-in did not complete successfully.'
    }
}

& $gh auth status --hostname github.com
if ($LASTEXITCODE -ne 0) {
    throw 'GitHub CLI is not authenticated. Run gh auth login and try again.'
}

$temporaryRoot = Join-Path ([IO.Path]::GetTempPath()) ("TimeClicker-release-" + [guid]::NewGuid().ToString('N'))
$downloadDirectory = Join-Path $temporaryRoot 'download'
$extractDirectory = Join-Path $temporaryRoot 'extracted'

try {
    New-Item -ItemType Directory -Path $downloadDirectory, $extractDirectory -Force | Out-Null

    Write-Host "Finding the latest successful '$workflow' build on main..."
    $runJson = & $gh run list --repo $repository --workflow $workflow --branch main --status success --limit 1 --json databaseId,headSha,createdAt
    if ($LASTEXITCODE -ne 0) {
        throw "Could not list workflow runs for $repository. Confirm your account can read Actions in this private repository."
    }

    $runs = $runJson | ConvertFrom-Json
    $run = @($runs) | Select-Object -First 1
    if (-not $run) {
        throw "No successful '$workflow' build was found on main."
    }

    Write-Host "Downloading build from commit $($run.headSha)..."
    & $gh run download $run.databaseId --repo $repository --dir $downloadDirectory
    if ($LASTEXITCODE -ne 0) {
        throw "Could not download the artifact for workflow run $($run.databaseId)."
    }

    $archives = @(Get-ChildItem -LiteralPath $downloadDirectory -Filter '*.zip' -File -Recurse)
    if ($archives.Count -ne 1) {
        throw "Expected one release ZIP from workflow run $($run.databaseId), but found $($archives.Count)."
    }

    Expand-Archive -LiteralPath $archives[0].FullName -DestinationPath $extractDirectory
    $builtSite = Join-Path $extractDirectory 'dist'
    if (-not (Test-Path -LiteralPath $builtSite -PathType Container)) {
        throw 'The downloaded release ZIP does not contain the expected dist folder.'
    }

    $releaseFiles = @(Get-ChildItem -LiteralPath $builtSite -Force)
    if ($releaseFiles.Count -eq 0) {
        throw 'The downloaded release contains no built site files.'
    }

    # Refuse to clear a repository checkout or a filesystem root by mistake.
    $parent = Split-Path -Parent $destination
    if (-not $parent -or (Test-Path -LiteralPath (Join-Path $destination '.git'))) {
        throw "Refusing to clear '$destination': it is a filesystem root or contains a .git entry. Put this script in a dedicated deployment folder and run it there."
    }

    Write-Host "Removing existing contents from '$destination' while keeping this script..."
    foreach ($existingItem in Get-ChildItem -LiteralPath $destination -Force) {
        if ($existingItem.Name -ieq $scriptFileName) {
            continue
        }

        Remove-Item -LiteralPath $existingItem.FullName -Recurse -Force
    }

    if (-not (Test-Path -LiteralPath $scriptPath -PathType Leaf)) {
        throw "Safety check failed: '$scriptFileName' is missing after cleanup."
    }

    foreach ($item in $releaseFiles) {
        $targetPath = Join-Path $destination $item.Name
        Copy-Item -LiteralPath $item.FullName -Destination $targetPath -Recurse -Force
    }

    Write-Host "Installed the build from commit $($run.headSha) into '$destination'."
}
finally {
    Remove-Item -LiteralPath $temporaryRoot -Recurse -Force -ErrorAction SilentlyContinue
}
