$port = if ($env:PORT) { $env:PORT } else { "8000" }
$conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($conn) {
    Write-Host "Port $port in use by PID $($conn.OwningProcess). Stopping..." -ForegroundColor Yellow
    Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}
Set-Location $PSScriptRoot
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port $port