# 项目备份规则

- Codex 完成任何功能开发、数据入库或线上部署后，必须立即在项目根目录运行 `powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/backup_all.ps1`，等待 GitHub 推送和 Google Drive、Hostodo 同步完成。数据入库后在命令末尾加 `-RefreshD1`，立即导出新的线上 D1 快照。即使本阶段没有产生 Git 提交，也要运行该脚本。
- 结束工作前查看脚本输出和 `.backup/latest.json`。若备份未完成，查看 `.backup/pending.json` 获取本轮状态。在回复末尾附上实际备份回执。回执应包含 GitHub 提交、公开内容扫描结果、Google Drive 和 Hostodo 的接收状态，以及需要说明的失败或待完成项。回执里不得出现密钥、密码或连接配置。
- 公共 GitHub 备份只能由总控脚本的 Git 审计流程发布。禁止用全量暂存、强制添加或跳过内容检查的方式发布。密钥、环境文件、数据库导出、原始数据和完整工作区归档仅进入配置好的私有备份目的地。
- Windows 巡检任务使用当前 Windows 登录用户访问 Google Drive 挂载和本机授权，每 15 分钟运行一次。Git 提交后的备份也由同一总控脚本处理。
