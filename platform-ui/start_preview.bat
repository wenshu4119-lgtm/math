@echo off
echo Starting local preview for Junior High Learning Platform UI at http://localhost:8090
start http://localhost:8090
python -m http.server 8090
