"""Testes automatizados do extrator legislativo (Fase D.2)."""
from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

import pymupdf

from pdf_test_source import PDF_TEST_SKIP, PDF_TEST_SOURCE
from extractor import (
    EXPECTED_SHA256,
    RunConfig,
    classify_line,
    extract_page_records,
    parse_pages_spec,
    run_extraction,
)


class TestExtractorUnit(unittest.TestCase):
    def test_parse_pages_spec(self) -> None:
        self.assertEqual(parse_pages_spec("145-146, 649, 653-655"), [145, 146, 649, 653, 654, 655])
        with self.assertRaises(ValueError):
            parse_pages_spec("10-5")
        with self.assertRaises(ValueError):
            parse_pages_spec("100", max_pages=50)

    def test_classify_editorial_article_citation(self) -> None:
        kind, _, ambiguities = classify_line(
            raw_text="Art. 8º da LC 95/1998: texto citado em nota.",
            bbox=[72.0, 300.0, 400.0, 310.0],
            spans=[{"font": "LiberationSerif", "size": 7.5, "color": "#555555"}],
            strike_candidate=False,
            underline_candidate=False,
        )
        self.assertEqual(kind, "editorial_note")
        self.assertIn("editorial_article_citation", ambiguities)

    def test_classify_norm_heading_and_article(self) -> None:
        h_kind, _, _ = classify_line(
            raw_text="DECRETO N. 9.830, DE 10 DE JUNHO DE 2019",
            bbox=[72.0, 490.0, 420.0, 502.0],
            spans=[{"font": "LiberationSerif-Bold", "size": 10.5, "color": "#000000"}],
            strike_candidate=False,
            underline_candidate=False,
        )
        self.assertEqual(h_kind, "norm_heading")

        a_kind, _, _ = classify_line(
            raw_text="Art. 10-A. Fica assegurado o direito.",
            bbox=[72.0, 520.0, 380.0, 530.0],
            spans=[{"font": "LiberationSerif-Bold", "size": 9.5, "color": "#cc0000"}],
            strike_candidate=False,
            underline_candidate=False,
        )
        self.assertEqual(a_kind, "article")


class TestExtractorIntegration(unittest.TestCase):
    def test_interrupt_and_resume_no_duplicates(self) -> None:
        if PDF_TEST_SOURCE is None:
            self.skipTest(PDF_TEST_SKIP)
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "run"
            pages = [145, 146, 649, 658]
            m1 = run_extraction(
                RunConfig(
                    source=PDF_TEST_SOURCE,
                    out_dir=out_dir,
                    pages=pages,
                    batch_size=2,
                    resume=False,
                    verify_sha=True,
                    stop_after_batches=1,
                )
            )
            self.assertTrue(m1["interrupted"])
            self.assertEqual(m1["completed_pages_count"], 2)

            m2 = run_extraction(
                RunConfig(
                    source=PDF_TEST_SOURCE,
                    out_dir=out_dir,
                    pages=pages,
                    batch_size=2,
                    resume=True,
                    verify_sha=True,
                )
            )
            self.assertFalse(m2["interrupted"])
            self.assertEqual(m2["completed_pages_count"], 4)
            self.assertEqual(m2["source_sha256"], EXPECTED_SHA256)

            lines = (out_dir / "records.jsonl").read_text(encoding="utf-8").splitlines()
            records = [json.loads(line) for line in lines]
            ids = [r["id"] for r in records]
            self.assertEqual(len(ids), len(set(ids)), "IDs duplicados após retomada.")
            self.assertEqual({r["page"] for r in records}, set(pages))

    def test_resume_recovers_partial_jsonl_and_matches_continuous(self) -> None:
        if PDF_TEST_SOURCE is None:
            self.skipTest(PDF_TEST_SKIP)
        with tempfile.TemporaryDirectory() as tmp:
            cont_dir = Path(tmp) / "cont"
            res_dir = Path(tmp) / "res"
            pages = [145, 146, 649, 658]
            run_extraction(RunConfig(source=PDF_TEST_SOURCE, out_dir=cont_dir, pages=pages, batch_size=4, resume=False, verify_sha=True))
            run_extraction(RunConfig(source=PDF_TEST_SOURCE, out_dir=res_dir, pages=pages, batch_size=2, resume=False, verify_sha=True, stop_after_batches=1))
            # Simula escrita parcial interrompida no final de records.jsonl
            with (res_dir / "records.jsonl").open("a", encoding="utf-8") as fh:
                fh.write('{"id": "partial_corrupted')
            run_extraction(RunConfig(source=PDF_TEST_SOURCE, out_dir=res_dir, pages=pages, batch_size=2, resume=True, verify_sha=True))
            cont_ids = [json.loads(l)["id"] for l in (cont_dir / "records.jsonl").read_text(encoding="utf-8").splitlines()]
            res_ids = [json.loads(l)["id"] for l in (res_dir / "records.jsonl").read_text(encoding="utf-8").splitlines()]
            self.assertEqual(cont_ids, res_ids)

    def test_incompatible_checkpoint_raises(self) -> None:
        if PDF_TEST_SOURCE is None:
            self.skipTest(PDF_TEST_SKIP)
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "bad_cp"
            out_dir.mkdir(parents=True)
            (out_dir / "checkpoint.json").write_text(
                json.dumps({"source_sha256": EXPECTED_SHA256, "extractor_version": "0.0.1-old", "schema_version": "d2.v0"}),
                encoding="utf-8",
            )
            with self.assertRaises(ValueError):
                run_extraction(RunConfig(source=PDF_TEST_SOURCE, out_dir=out_dir, pages=[145], batch_size=1, resume=True, verify_sha=True))

    def test_synthetic_pdf_strike_underline_and_divider(self) -> None:
        doc = pymupdf.open()
        page = doc.new_page(width=595, height=842)
        page.insert_text((72, 100), "Texto tachado", fontsize=11)
        page.draw_line((72, 95.5), (160, 95.5))
        page.insert_text((72, 140), "Texto sublinhado", fontsize=11)
        page.draw_line((72, 142.0), (175, 142.0))
        page.insert_text((72, 180), "Texto normal", fontsize=11)
        page.draw_line((72, 210.0), (500, 210.0))
        recs, _ = extract_page_records(doc, 1, "synthetic_sha")
        by_text = {r["raw_text"].strip(): r["graphics_hints"] for r in recs}
        self.assertTrue(by_text["Texto tachado"]["strike_candidate"])
        self.assertFalse(by_text["Texto tachado"]["underline_candidate"])
        self.assertTrue(by_text["Texto sublinhado"]["underline_candidate"])
        self.assertFalse(by_text["Texto sublinhado"]["strike_candidate"])
        self.assertFalse(by_text["Texto normal"]["strike_candidate"])
        self.assertFalse(by_text["Texto normal"]["underline_candidate"])


if __name__ == "__main__":
    unittest.main()
