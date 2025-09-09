@echo off
echo ========================================
echo    CAIXA SUPERMERCADO - BUILD SCRIPT
echo ========================================
echo.

echo Instalando dependencias...
call npm install
echo.

echo Gerando build para Windows...
call npm run build
echo.

echo ========================================
echo Build concluido!
echo Arquivo executavel em: dist/
echo ========================================
pause
