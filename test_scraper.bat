@echo off
echo Testando Scraper Manualmente...

:: Carregar variaveis do .env.local (simples - apenas para confirmacao visual se quiser, mas o python vai ler direto)
:: O Python vai carregar o .env.local sozinho usando python-dotenv

:: User ID Hardcoded para teste (Encontrado nos logs anteriores)
set USER_ID=e771b4b2-8ec1-4e48-b939-61ae278b245c

echo.
set /p LINK="Cole o link do Yupoo aqui: "

echo.
set /p LANG="Escolha o idioma (pt-br, en, es, fr) [Enter para pt-br]: "
if "%LANG%"=="" set LANG=pt-br

echo.
echo Rodando Python (Idioma: %LANG%)...
python scripts/scraper.py "%LINK%" "%USER_ID%" "%LANG%"

pause
