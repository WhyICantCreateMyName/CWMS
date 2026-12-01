@echo off
chcp 65001 >nul
title CWMS Control Panel

:: Get script directory and parent directory for relative paths
set "PROJECT_DIR=%~dp0"
for %%i in ("%PROJECT_DIR%..") do set "PARENT_DIR=%%~fi"
set "IMAGE_DIR=%PARENT_DIR%\Image"

:menu
cls
echo ======================================================
echo           CONTAINER WAREHOUSE MANAGEMENT SYSTEM
echo ======================================================
echo  1. Setup & Installation (Restore packages, Seed DB)
echo  2. Run in DEVELOPMENT Mode (watch/hot-reload)
echo  3. Run in PRODUCTION Mode (release/optimized)
echo  4. Exit
echo ======================================================
set /p opt="Enter your choice (1-4): "

if "%opt%"=="1" goto setup
if "%opt%"=="2" goto dev
if "%opt%"=="3" goto prod
if "%opt%"=="4" goto exit
goto menu

:setup
cls
echo [1/5] Checking/Creating Image folder (%IMAGE_DIR%)...
if not exist "%IMAGE_DIR%" (
    mkdir "%IMAGE_DIR%"
    echo       ✔ Created directory %IMAGE_DIR%
) else (
    echo       ✔ Directory already exists
)
echo.

echo [2/5] Starting PostgreSQL database container...
cd /d "%PROJECT_DIR%"
docker-compose up -d postgres
echo       Waiting for PostgreSQL to start up (5s)...
timeout /t 5 >nul
echo.

echo [3/5] Restoring NuGet packages for CWMS API...
cd /d "%PROJECT_DIR%CWMS API"
dotnet restore "CWMS API.csproj"
if errorlevel 1 (
    echo       ✘ NuGet restore failed. Please verify .NET SDK 8.0 installation.
    pause
    goto menu
)
echo       ✔ Restore successful
echo.

echo [4/5] Applying database migrations (EF Core Update)...
dotnet ef database update
if errorlevel 1 (
    echo       ✘ EF Core migration failed. Verify Database settings in appsettings.json.
    pause
    goto menu
)
echo       ✔ Database updated successfully
echo.

echo       Seeding database tables...
docker exec -i cwms-postgres psql -U postgres -d CWMS < "%PROJECT_DIR%DatabaseScripts\Seed\seed_roles_users.sql" >nul
docker exec -i cwms-postgres psql -U postgres -d CWMS < "%PROJECT_DIR%DatabaseScripts\Seed\seed_contracts.sql" >nul
docker exec -i cwms-postgres psql -U postgres -d CWMS < "%PROJECT_DIR%DatabaseScripts\Seed\seed_jobs.sql" >nul
docker exec -i cwms-postgres psql -U postgres -d CWMS < "%PROJECT_DIR%DatabaseScripts\Seed\seed_2000_containers.sql" >nul
echo       ✔ Seeding completed
echo.

echo [5/5] Installing NPM dependencies...
echo       Installing Admin Dashboard...
cd /d "%PROJECT_DIR%Admin dashboard WebApp"
call npm install
if errorlevel 1 (
    echo       ✘ npm install failed for Admin Dashboard.
    pause
    goto menu
)
echo       ✔ Admin Dashboard npm install successful
echo.

echo ======================================================
echo   ✔ Setup completed successfully!
echo ======================================================
echo   Tài khoản đăng nhập hệ thống (Mật khẩu: 123456):
echo   1. Admin      : admin (email: admin@cwms.com)
echo   2. Dispatcher : dispatcher (email: dispatcher@cwms.com)
echo   3. Driver     : driver (email: driver@cwms.com)
echo   4. Gatekeeper : gatekeeper (email: gatekeeper@cwms.com)
echo ======================================================
pause
goto menu

:dev
cls
echo Starting CWMS in DEVELOPMENT mode...
:: Start VietnamMap (OSRM Engine) and Mosquitto via Docker
cd /d "%PROJECT_DIR%VietnamMap"
docker-compose up -d
cd /d "%PROJECT_DIR%MQTT-Bridge"
docker-compose up -d mosquitto
cd /d "%PROJECT_DIR%"

:: Launch other services in Windows Terminal
wt ^
 new-tab --title "CWMS API" --startingDirectory "%PROJECT_DIR%CWMS API" cmd /k "dotnet watch --launch-profile http" ; ^
 new-tab --title "Admin Dashboard" --startingDirectory "%PROJECT_DIR%Admin dashboard WebApp" cmd /k "npm run dev" ; ^
 new-tab --title "Node Server" --startingDirectory "%PROJECT_DIR%MQTT-Bridge" cmd /k "npx nodemon index.js" ; ^
 new-tab --title "Driver App" --startingDirectory "%PROJECT_DIR%DriverApp_Expo" cmd /k "npx expo run:android"
goto exit

:prod
cls
echo Starting CWMS in PRODUCTION mode...
:: Start VietnamMap (OSRM Engine) and Mosquitto via Docker
cd /d "%PROJECT_DIR%VietnamMap"
docker-compose up -d
cd /d "%PROJECT_DIR%MQTT-Bridge"
docker-compose up -d mosquitto
cd /d "%PROJECT_DIR%"

:: Launch other services in Windows Terminal
wt ^
 new-tab --title "CWMS API" --startingDirectory "%PROJECT_DIR%CWMS API" cmd /k "set ASPNETCORE_ENVIRONMENT=Production&& dotnet run --configuration Release --launch-profile http" ; ^
 new-tab --title "Admin Dashboard" --startingDirectory "%PROJECT_DIR%Admin dashboard WebApp" cmd /k "npm run start -- -p 6633" ; ^
 new-tab --title "Node Server" --startingDirectory "%PROJECT_DIR%MQTT-Bridge" cmd /k "node index.js"
goto exit

:exit
cls
echo Goodbye!
exit /b 0
