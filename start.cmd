@echo off
rem Start de wandelapp op http://localhost:8765 (sluit dit venster om te stoppen)
start "" http://localhost:8765
python -m http.server 8765 --bind 127.0.0.1 --directory "%~dp0."
