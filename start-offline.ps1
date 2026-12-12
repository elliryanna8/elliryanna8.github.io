$ErrorActionPreference = 'Stop'
$sourceDir = Join-Path $PSScriptRoot 'sources'

$python = Get-Command py.exe -ErrorAction SilentlyContinue
$pythonArgs = @('-3')
if (-not $python) {
    $python = Get-Command python.exe -ErrorAction SilentlyContinue
    $pythonArgs = @()
}
if (-not $python) {
    Write-Host 'Python 3 is required to run the offline app.' -ForegroundColor Red
    Write-Host 'Install Python from https://www.python.org/downloads/ and try again.'
    exit 1
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = ([System.Net.IPEndPoint]$listener.LocalEndpoint).Port
$listener.Stop()

$args = $pythonArgs + @('-m', 'http.server', "$port", '--bind', '127.0.0.1', '--directory', ('"' + $sourceDir + '"'))
$server = Start-Process -FilePath $python.Source -ArgumentList $args -WindowStyle Hidden -PassThru
$url = "http://127.0.0.1:$port/"

for ($attempt = 0; $attempt -lt 40; $attempt++) {
    if ($server.HasExited) {
        Write-Host 'The local server could not start. Check that Python 3 is installed.' -ForegroundColor Red
        exit 1
    }
    try {
        $response = Invoke-WebRequest -Uri $url -TimeoutSec 1 -UseBasicParsing
        if ($response.StatusCode -eq 200) { break }
    } catch { Start-Sleep -Milliseconds 250 }
}

if ($attempt -eq 40) {
    Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
    Write-Host 'The local server did not respond. Please try again.' -ForegroundColor Red
    exit 1
}

Start-Process $url
Write-Host 'Character Sheet Pro is open in your browser.' -ForegroundColor Green
Write-Host 'You can close this window. The local server will stop when Windows shuts down.'
