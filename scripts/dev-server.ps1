param(
    [int]$Port = $(if ($env:PORT) { [int]$env:PORT } else { 4173 }),
    [switch]$Open
)

$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$url = "http://127.0.0.1:$Port"

function Resolve-PythonCommand {
    if (Get-Command py -ErrorAction SilentlyContinue) {
        return @{ File = "py"; PrefixArgs = @("-3") }
    }
    if (Get-Command python -ErrorAction SilentlyContinue) {
        return @{ File = "python"; PrefixArgs = @() }
    }
    if (Get-Command python3 -ErrorAction SilentlyContinue) {
        return @{ File = "python3"; PrefixArgs = @() }
    }
    throw "No se encontro Python instalado (py, python o python3). Instalalo para levantar el servidor local."
}

$python = Resolve-PythonCommand

Write-Host "Levantando frontend de la Plataforma PSA en $url" -ForegroundColor Green
Write-Host "Directorio raiz: $repoRoot" -ForegroundColor DarkGray
Write-Host "Presiona Ctrl+C para detener el servidor." -ForegroundColor DarkGray

if ($Open) {
    Start-Process $url
}

Push-Location $repoRoot
try {
    $argsList = @($python.PrefixArgs) + @("-m", "http.server", "$Port", "--bind", "127.0.0.1")
    & $python.File @argsList
}
finally {
    Pop-Location
}
