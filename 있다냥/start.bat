@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo [1/2] 필요한 라이브러리를 확인하고 설치합니다...
if not exist node_modules (
  call npm install
  if errorlevel 1 (
    echo 설치에 실패했습니다. Node.js 설치와 인터넷 연결을 확인해 주세요.
    pause
    exit /b 1
  )
)
echo [2/2] 멀티플레이 서버를 실행합니다...
call npm start
pause
