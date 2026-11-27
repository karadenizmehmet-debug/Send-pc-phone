@echo off
rmdir /s /q "%LOCALAPPDATA%\Aktar"
del /q "%USERPROFILE%\Desktop\Aktar.lnk" 2>nul
del /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Aktar.lnk" 2>nul
echo Aktar kaldirildi.
pause
