-- 艺考生文化课百日冲刺智能闭环系统 v3 升级：分科考点掌握度定级与三类题型战略清单
ALTER TABLE art_student_profiles ADD COLUMN node_mastery_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE art_student_profiles ADD COLUMN exam_strategy_json TEXT NOT NULL DEFAULT '{}';
