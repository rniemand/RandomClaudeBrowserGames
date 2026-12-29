# Builds every game into games/<slug>/dist/, then checks the site. Usage: .\build.ps1
# Needs Node.js. Works from any folder.
$ErrorActionPreference = 'Stop'

function Invoke-Npm {
    # npm.cmd rather than npm, which can be a script that Windows refuses to run.
    npm.cmd @args
    if ($LASTEXITCODE -ne 0) { throw "npm $args failed. See the messages above." }
}

Push-Location $PSScriptRoot
try {
    Invoke-Npm install --no-audit --no-fund
    Invoke-Npm run --silent publish:all
    Invoke-Npm run --silent check
}
finally {
    Pop-Location
}
