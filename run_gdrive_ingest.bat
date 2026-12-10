@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ====================================================================
echo  许老师工作室 (mrxu.uk) - Google Drive 云碟资料全自动断点续传入库
echo  默认保护：4096 MB (5120 MB 的 80%%) 自动安全熔断，单题严控不超过 2 KB
echo ====================================================================
python scripts\gdrive_ingest_pipeline.py --balanced-sample --batch-limit 100 --max-ocr-pages 20
echo.
echo [提示] 如需继续下一批或全量无人值守跑完，请再次运行本脚本或执行：
echo        python scripts\gdrive_ingest_pipeline.py --balanced-sample --batch-limit 0 --max-ocr-pages 25
pause
