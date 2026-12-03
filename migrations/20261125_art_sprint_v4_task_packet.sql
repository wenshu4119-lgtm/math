-- 艺考生文化课百日冲刺智能闭环系统 v4 升级：单日实体任务包（自定义题目/巩固题/背诵全文/老师面授讲义与批注）
ALTER TABLE art_daily_tasks ADD COLUMN task_packet_json TEXT NOT NULL DEFAULT '{}';
