# Launch both FastAPI backend (port 8000) and Next.js 3D frontend (port 3000)
Write-Host "Starting Teladoc Health / BetterHelp MarginGuard AI..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev"

Write-Host "Backend API: http://localhost:8000/docs" -ForegroundColor Green
Write-Host "3D Dashboard: http://localhost:3000" -ForegroundColor Green
