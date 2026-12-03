"""Offline regression tests for the geography importer. All storage, models and remote writes are isolated."""

import argparse
import contextlib
import io
import sqlite3
import subprocess
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import geo_bulk_pipeline as batch


class GeographyBatchTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.work = Path(temp.name)
        self.manifest = self.work / "manifest.json"
        (self.work / "paper.docx").write_bytes(b"fixture")
        Image.new("RGB", (11, 7), "red").save(self.work / "question.png")
        Image.new("RGB", (13, 6), "blue").save(self.work / "answer.png")
        self.question = dict(
            original_number="1",
            question_type="选择题",
            question_text="材料。设问？",
            shared_material="材料。",
            options=["A. 甲", "B. 乙", "C. 丙", "D. 丁"],
            answer="AC",
            answer_ref="参考答案第1页",
            key_index=0,
            has_image=True,
            figure_files=["question.png"],
        )
        self.paper = dict(
            schema_version=1,
            verified=True,
            paper_id="unit-test",
            source="仅测试卷",
            year=2024,
            source_file="paper.docx",
            official_keys=[dict(issuer="测试机构", title="测试文件", ref="paper.docx")],
            expected_numbers=["1"],
            questions=[self.question],
            omissions=[],
        )
        # Synthetic text exercises structure and length only. No test response is imported into D1.
        self.prose = "\n\n".join(
            "【" + title + "】\n" + (
                "人教版必修第二册的工业区位因素。原料易腐时，缩短鲜果从产地到加工厂的时间有助于减少损耗；若运输对象改为成品，则应重新比较消费市场和原料产地的位置。"
                if title == batch.RELATED_KNOWLEDGE else "地理。" * 48 + ("A、B、C、D。故选A、C。" if index == 3 else "")
            )
            for index, title in enumerate(batch.HEADINGS)
        )
        self.state = self.work / "state"
        local = [
            {"id": "x", "title": "地貌", "chapter_id": "c", "chapter": "地貌", "book": "必修第一册", "sort": 1}
        ]
        self.snapshot = batch.coverage_tools.snapshot(
            [{"id": "x", "kind": "leaf", "title": "地貌", "n": 66}], local
        )
        self.addCleanup(patch.stopall)
        patch.object(batch, "live_coverage", return_value=(self.snapshot, self.work / "live.json")).start()
        patch.dict(batch.os.environ, {"GEO_COVERAGE_DIR": str(self.work / "coverage")}).start()
        self.flags = ["run", str(self.manifest), "--state", str(self.state)]

    def test_evidence_and_coverage(self):
        batch.dump(self.manifest, self.paper)
        self.assertEqual(batch.paper_manifest(self.manifest)["source"], "仅测试卷")
        for change in [
            {"verified": False},
            {"official_keys": []},
            {"expected_numbers": ["1", "2"]},
            {"questions": [{**self.question, "figure_files": []}]},
            {"questions": [{**self.question, "shared_material": "遗漏的材料"}]},
        ]:
            batch.dump(self.manifest, {**self.paper, **change})
            with self.assertRaises(batch.SourceError):
                batch.paper_manifest(self.manifest)

    def test_explanation_gate(self):
        self.assertFalse(batch.explanation_error(self.prose, self.question))
        self.assertTrue(batch.explanation_error(self.prose.replace("故选A、C", "故选B"), self.question))
        self.assertTrue(batch.explanation_error(self.prose.replace("【图文信息解码】", ""), self.question))
        self.assertTrue(batch.explanation_error(self.prose + "答案核对依据为本试卷。", self.question))

    def test_knowledge_module_is_required_for_new_generations_only(self):
        old = self.prose.split("\n\n【相关知识点】")[0]
        self.assertFalse(batch.explanation_error(old, self.question, 2))
        self.assertFalse(batch.explanation_error(old, self.question))
        self.assertTrue(batch.explanation_error(old, self.question, 3))
        self.assertFalse(batch.explanation_error(self.prose, self.question, 3))
        for bad in ("", "人教版必修第二册。", "水循环、产业区位因素、洋流。"):
            self.assertTrue(batch.explanation_error(old + "\n\n【相关知识点】\n" + bad, self.question, 3))

    def test_versioned_cache_does_not_regenerate_completed_six_section_text(self):
        old = self.prose.split("\n\n【相关知识点】")[0]
        old_q = dict(self.question, explanation_version=2)
        folder = self.state / "papers" / "paper" / "1"
        signature = batch.fingerprint([2, "原卷", batch.question_model_inputs(old_q), None, None, None])
        receipt = folder / (signature + ".json")
        batch.dump(receipt, {"text":old, "engine":"codex exec", "signature":signature})
        before = receipt.read_bytes()
        self.assertEqual(batch.generation_version(self.state, "paper", "1"), 2)
        self.assertEqual(batch.generation_version(self.state, "paper", "2"), 3)
        with patch.object(batch.subprocess, "run", side_effect=AssertionError("must reuse frozen response")):
            self.assertEqual(batch.generate(old_q,None,None,"原卷",folder,None,threading.Event()), old)
        self.assertEqual(receipt.read_bytes(), before)

    def test_supplement_only_generates_new_questions(self):
        self.state.mkdir()
        import sqlite3
        with contextlib.closing(sqlite3.connect(self.state / "progress.sqlite")) as db, db:
            db.execute("CREATE TABLE coverage(paper_id,numbers)")
            db.execute("INSERT INTO coverage VALUES (?,?)", ("unit-test",'["1"]'))
        second = dict(self.question, original_number="2")
        m = dict(self.paper, questions=[self.question,second], expected_numbers=["1","2"])
        batch.dump(self.manifest,m)
        opts = argparse.Namespace(mode="run",state=self.state,output=self.work/"output",jobs=1,model=None)
        with (patch.object(batch,"generate",return_value=self.prose) as model,
              patch.object(batch,"publish",return_value="https://image.test/verified.webp"),
              patch.object(batch,"import_paper",return_value=2) as importer):
            batch.prepare_paper(m,self.manifest,opts)
        model.assert_called_once()
        self.assertEqual(model.call_args.args[0]["original_number"], "2")
        self.assertEqual([(q["original_number"],q["explanation_version"]) for q in importer.call_args.args[1]],
                         [("2",3)])

    def test_format_retry_restates_the_required_module_count(self):
        prompts = []
        drafts = iter([self.prose.split("\n\n【相关知识点】")[0], self.prose])

        def model(cmd, **kwargs):
            prompts.append(kwargs["input"].decode("utf-8"))
            Path(cmd[cmd.index("-o") + 1]).write_text(next(drafts), encoding="utf-8")
            return subprocess.CompletedProcess(cmd, 0, b"", b"")

        with patch.object(batch.subprocess, "run", side_effect=model):
            result = batch.generate(
                self.question, None, None, self.paper["source"],
                self.state / "retry", None, threading.Event(),
            )
        self.assertEqual(result, self.prose)
        self.assertIn("完整的 7 个模块正文", prompts[1])

    def test_receipt_is_for_model_input_and_verified_output(self):
        def model(cmd, **kwargs):
            Path(cmd[cmd.index("-o") + 1]).write_text(self.prose, encoding="utf8")
            return subprocess.CompletedProcess(cmd, 0, b"", b"")

        fig = batch.figure(self.manifest, ["question.png"], self.state)
        args = (self.question, fig, None, self.paper["source"], self.state / "q", None)
        with patch.object(batch.subprocess, "run", side_effect=model) as calls:
            for _ in range(2):
                self.assertEqual(batch.generate(*args, threading.Event()), self.prose)
            self.assertEqual(calls.call_count, 1)
            self.assertIn(str(fig.with_suffix(".png")), calls.call_args.args[0])
        quota = subprocess.CompletedProcess([], 1, b"", b"usage_limit_reached")
        with patch.object(batch.subprocess, "run", return_value=quota):
            with self.assertRaises(batch.ModelUnavailable):
                batch.generate(*({**self.question, "topic_hint": "新考点"}, *args[1:]), threading.Event())

    def test_answer_figure_does_not_leak_into_stem(self):
        self.question["answer_figure_files"] = ["answer.png"]
        opts = argparse.Namespace(state=self.state, jobs=1, model=None, mode="run", output=self.work / "out")
        with (
            patch.object(batch, "generate", return_value=self.prose),
            patch.object(batch, "publish", side_effect=lambda f: "https://image.test/" + f.name),
            patch.object(batch, "import_paper", return_value=1) as importer,
        ):
            batch.prepare_paper(self.paper, self.manifest, opts)
            row = importer.call_args.args[1][0]
            self.assertEqual(row["source"], Path(self.paper["source_file"]).name)
            self.assertEqual(row["paper_title"], self.paper["source"])
            self.assertIn("![参考作图](https://image.test/", row["answer"])
            self.assertNotIn(row["image_url"], row["answer"])
            self.assertNotIn("参考作图", row["question_text"])

    def test_failure_resume_milestone_and_subset_upgrade(self):
        paths = []
        for i in range(5):
            f = self.work / f"p{i}.json"
            data = {**self.paper, "paper_id": f"p{i}", "source": f"试卷{i}"}
            if i == 4:
                data.update(
                    expected_numbers=["1", "2"], omissions=[dict(original_number="2", reason="缺少官方答案")]
                )
            batch.dump(f, data)
            paths.append(str(f))
        argv = ["run", *paths, "--state", str(self.state)]
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            with patch.object(batch, "prepare_paper", side_effect=RuntimeError("读回失败")):
                self.assertEqual(batch.main(argv), 1)
            with patch.object(batch, "prepare_paper", return_value=66) as transport:
                self.assertEqual(batch.main(argv), 0)
                self.assertEqual(batch.main(argv), 0)
                self.assertEqual(transport.call_count, 5)
                data = batch.read(Path(paths[-1]))
                data.update(omissions=[], questions=[self.question, {**self.question, "original_number": "2"}])
                batch.dump(Path(paths[-1]), data)
                self.assertEqual(batch.main(argv), 0)
                self.assertEqual(batch.main(argv), 0)
                self.assertEqual(transport.call_count, 6)
        with contextlib.closing(sqlite3.connect(self.state / "progress.sqlite")) as db:
            self.assertEqual(db.execute("SELECT count(*),sum(full) FROM papers").fetchone(), (5, 5))
            self.assertEqual(db.execute("SELECT threshold, geo_total FROM milestones").fetchall(), [(5, 66)])
            self.assertEqual(
                db.execute("SELECT count(*) FROM milestone_node_coverage WHERE threshold=5").fetchone(), (1,)
            )

    def test_worker_provider_receipt_and_existing_codex(self):
        qdir=self.state/"worker"
        fig=batch.figure(self.manifest,["question.png"],self.state)
        ans=batch.figure(self.manifest,["answer.png"],self.state)
        params=(self.question,fig,ans,"测试卷",qdir,None,threading.Event())
        result=(self.prose,{"model":"@cf/test/model","response_id":"test-response","usage":{"total_tokens":999}})
        with patch.object(batch.geo_workers_ai,"chat",return_value=result) as remote:
            self.assertEqual(batch.generate(*params,"workers-ai"),self.prose)
            self.assertEqual(batch.generate(*params,"workers-ai"),self.prose)
            self.assertEqual(remote.call_count,1)
            self.assertEqual(remote.call_args.args[-2:],(fig,ans))
            receipt=batch.read(next(qdir.glob("*.json")))
            self.assertEqual((receipt["engine"],receipt["response_id"]),("workers-ai","test-response"))
        q={**self.question,"topic_hint":"已变更题源"}
        with patch.object(batch.geo_workers_ai,"chat",side_effect=batch.geo_workers_ai.QuotaOrAccessError("quota")):
            with self.assertRaises(batch.ModelUnavailable):
                batch.generate(q,*params[1:],"workers-ai")
        def old_codex(cmd,**options):
            Path(cmd[cmd.index("-o")+1]).write_text(self.prose,encoding="utf8")
            return subprocess.CompletedProcess(cmd,0,b"",b"")
        args=(*params[:4],self.state/"legacy",None,threading.Event())
        with patch.object(batch.subprocess,"run",side_effect=old_codex),patch.object(batch.geo_workers_ai,"chat") as worker:
            self.assertEqual(batch.generate(*args),self.prose)
            self.assertEqual(batch.generate(*args,"workers-ai"),self.prose)
            worker.assert_not_called()

    def test_textbook_order_only_when_all_evidence_is_explicit(self):
        cases = [
            ("人教版选择性必修2《区域发展》第二章“城市、产业与区域发展”。", True),
            ("人教版必修第一册第三章《地球上的水》。", False),
            ("人教版必修第一册第二章《地球上的水》。", True),
            ("本题对应第二章《地球上的水》。", False),
            ("必修第一册第二章；水循环的意义。", False),
            ("选择性必修2第二章第三节“资源枯竭型城市的转型发展”。", False),
        ]
        for sentence, mismatch in cases:
            with self.subTest(sentence=sentence):
                self.assertEqual(bool(batch.coverage_tools.textbook_order_error(sentence)),mismatch)

    def test_capacity_retries_without_hard_quota(self):
        retry = batch.geo_workers_ai.TemporaryCapacityError("3040",3)
        result=(self.prose,{"response_id":"test-retry","model":"@cf/test"})
        aborted=threading.Event()
        with patch.object(batch.geo_workers_ai,"chat",side_effect=[retry,result]) as model, patch.object(batch.time,"sleep") as sleep:
            text=batch.generate(self.question,None,None,"测试卷",self.state/"capacity",None,aborted,"workers-ai")
            self.assertEqual(text,self.prose)
            self.assertEqual(model.call_count,2)
            self.assertFalse(aborted.is_set())
            sleep.assert_called_once_with(5)

    def test_coverage_and_orphans(self):
        local = []
        rows = []
        for i, n in enumerate([0, 2, 3, 31, 0]):
            k = str(i)
            group = "必修第一册" if i < 4 else "区域地理"
            local.append(
                dict(id=k, title="示例" + k, book=group, chapter_id="c" + k, chapter="章节" + k, sort=i)
            )
            rows.append(dict(kind="leaf", id=k, title="示例" + k, n=n))
        rows.append(dict(kind="unmapped", id=None, n=1))
        info = batch.coverage_tools.snapshot(rows, local)
        self.assertEqual(info["visible_total"], 37)
        self.assertEqual(
            [info["five_books"][k] for k in ("leaves", "zero", "one_two", "three_or_more", "over_thirty")],
            [4, 1, 1, 2, 1],
        )
        self.assertEqual(info["other_catalog"]["zero"], 1)
        self.assertEqual(
            batch.coverage_tools.priority(info["nodes"], ["0", "0", "1", "1", "3", "4", None]), (1, 1, -1)
        )
        report = batch.coverage_tools.save(info, self.state)
        self.assertTrue(report.exists())
        self.assertIn("示例0", (report.parent / "latest-zero.md").read_text(encoding="utf8"))

    def test_new_verified_paper_joins_queue_after_current_commit(self):
        source = self.work / "sources"
        first = source / "a" / "manifest.json"
        second = source / "b" / "manifest.json"
        for f in [first, second]:
            f.parent.mkdir(parents=True)
            for name in ["paper.docx", "question.png"]:
                (f.parent / name).write_bytes((self.work / name).read_bytes())
        batch.dump(first, self.paper)
        seen = []
        handoff = self.work / "HANDOFF_STATUS.md"

        def add(paper, path, args):
            seen.append(paper["paper_id"])
            if len(seen) == 1:
                (second.parent / "第二套原卷.docx").write_bytes(b"second")
                batch.dump(second, {**self.paper, "source": "第二套", "paper_id": "second",
                                    "source_file": "第二套原卷.docx"})
            else:
                record = handoff.read_text(encoding="utf-8")
                self.assertIn("1 套完整卷，66 道题", record)
                self.assertIn("仅测试卷", record)
                self.assertIn("第二套原卷.docx", record)
            return 66

        with patch.object(batch, "prepare_paper", side_effect=add), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(batch.main(["run", "--sources", str(source), "--state", str(self.state),
                                         "--handoff", str(handoff)]), 0)
        self.assertEqual(seen, ["unit-test", "second"])
        record = handoff.read_text(encoding="utf-8").splitlines()
        self.assertEqual(len(record), 4)
        self.assertIn("2 套完整卷，66 道题", record[0])
        self.assertIn("第二套", record[1])
        self.assertIn("暂无已核准待处理卷", record[2])
        self.assertIn("scripts/geo_bulk_pipeline.py", record[3])


if __name__ == "__main__":
    unittest.main()
