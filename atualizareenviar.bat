@echo off
echo ===============================================
echo  EduBot Angola - Atualizar e enviar para GitHub
echo ===============================================
echo.
echo Este script tem de estar dentro da pasta edubot-final
echo (a mesma onde correste "git clone" e "git checkout").
echo.
pause

if not exist ".git" (
  echo ERRO: nao encontrei uma pasta .git aqui.
  echo Certifica-te que colocaste este ficheiro DENTRO da pasta edubot-final.
  pause
  exit /b 1
)

if exist "src\services\twilioService.js" (
  echo A remover ficheiro antigo (twilioService.js)...
  del "src\services\twilioService.js"
)

echo.
echo A guardar as alteracoes no Git...
git add -A
git commit -m "Migra WhatsApp de Twilio para Meta Cloud API"
git push

echo.
echo ===============================================
echo  Concluido! Verifica as mensagens acima.
echo ===============================================
pause
