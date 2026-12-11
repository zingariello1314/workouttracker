@echo off
set MOMENTUM_ASSISTANT_HOME=C:\Users\zinga\Desktop\momentum\diagnostics\ma3-fig-residual-a\assistant-home
set PYTHONPATH=C:\Users\zinga\Desktop\momentum\assistant;C:\Users\zinga\Desktop\momentum\backend
cd /d C:\Users\zinga\Desktop\momentum\backend
echo HOME=%MOMENTUM_ASSISTANT_HOME%> "C:\Users\zinga\Desktop\momentum\diagnostics\ma3-fig-residual-a\assistant-home\uvicorn-env-check.txt"
C:\Users\zinga\Desktop\momentum\.venv\Scripts\python.exe -c "import os; open(r'C:\Users\zinga\Desktop\momentum\diagnostics\ma3-fig-residual-a\assistant-home\uvicorn-env-check2.txt','w').write(os.environ.get('MOMENTUM_ASSISTANT_HOME',''))"
C:\Users\zinga\Desktop\momentum\.venv\Scripts\python.exe -m uvicorn zlib_server:app --port 8000 --host 127.0.0.1
