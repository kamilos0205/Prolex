@echo off
setlocal
cd /d "%~dp0"
set "PHP=C:\xampp\php\php.exe"
set "DEMO=%CD%\.work\podglad"
if not exist "%PHP%" (
 echo Brak C:\xampp\php\php.exe. Ustaw lokalna sciezke do PHP w tym skrypcie.
 pause
 exit /b 1
)
if not exist "%DEMO%\www" mkdir "%DEMO%\www"
if not exist "%DEMO%\tmp" mkdir "%DEMO%\tmp"
echo Przygotowuje lokalna kopie paczki PLX-www.zip...
tar.exe -xf "PLX-www.zip" -C "%DEMO%\www"
if errorlevel 1 (
 echo Nie udalo sie rozpakowac plikow. Sprawdz PLX-www.zip.
 pause
 exit /b 1
)
echo.
echo Otworz http://127.0.0.1:18875/index.html
echo Przytrzymaj Ctrl i Alt, kliknij logo PLX w stopce.
echo Przy pierwszym wejsciu odczytaj kod z pliku
echo "%DEMO%\plx-private\aktywacja.txt"
echo Zmiany lokalne nie trafiaja na serwer firmy.
echo Aby zatrzymac serwer nacisnij Ctrl+C.
"%PHP%" -d "session.save_path=%DEMO%\tmp" -d "upload_tmp_dir=%DEMO%\tmp" -d upload_max_filesize=100M -d post_max_size=110M -S 127.0.0.1:18875 -t "%DEMO%\www"
pause
