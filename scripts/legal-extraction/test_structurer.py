"""Testes automatizados do estruturador de dispositivos legais (Fase D.4)."""
from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from pdf_test_source import PDF_TEST_SKIP, PDF_TEST_SOURCE
from extractor import RunConfig, run_extraction
from separator import separate_norms
from structurer import render_markdown, structure_d3_run, structure_norm_fragments


def _frag(fid: str, page: int, cls: str, text: str, hyph: bool = False, signals: list[str] | None = None) -> dict:
    return {
        "id": fid,
        "page": page,
        "bbox": [72.0, 100.0, 400.0, 112.0],
        "classification": cls,
        "raw_text": text,
        "hyphenated_end": hyph,
        "legislative_signals": signals or [],
        "ambiguity_flags": [],
    }


class TestStructurer(unittest.TestCase):
    def test_hierarchy_and_states(self) -> None:
        meta = {"norm_id": "lei-teste-2025", "occurrence_id": "lei-teste-2025__p1_occ1", "title": "LEI TESTE"}
        frags = [
            _frag("f1", 1, "structural_title", "CAPÍTULO I"),
            _frag("f2", 1, "article", "Art. 10-A. Texto ini-", hyph=True),
            _frag("f3", 2, "normative_text", "cial contínuo."),
            _frag("f4", 2, "paragraph", "§ 1º O disposto aplica-se:"),
            _frag("f5", 2, "inciso", "I – ao primeiro caso;"),
            _frag("f6", 2, "alinea", "a) subitem inicial;"),
            _frag("f7", 2, "item", "1. detalhe final."),
            _frag("f8", 2, "article", "Art. 11. (Revogado).", signals=["revocation"]),
            _frag("f9", 2, "article", "Art. 12. (Vetado).", signals=["veto"]),
            _frag("f10", 2, "structural_title", "ANEXO I"),
            _frag("f11", 2, "article", "Art. 1º Regra do anexo."),
        ]
        res = structure_norm_fragments(meta, frags)
        devs = {d["id"]: d for d in res["devices"]}
        self.assertEqual(devs["art-10-a"]["text"], "Art. 10-A. Texto inicial contínuo.")
        self.assertIn("dehyphenated_line_break", devs["art-10-a"]["transformations"])
        self.assertEqual(devs["art-10-a__par-1__inc-I"]["parent_id"], "art-10-a__par-1")
        self.assertEqual(devs["art-10-a__par-1__inc-I__al-a"]["parent_id"], "art-10-a__par-1__inc-I")
        self.assertEqual(devs["art-10-a__par-1__inc-I__al-a__item-1"]["parent_id"], "art-10-a__par-1__inc-I__al-a")
        self.assertEqual(devs["art-11"]["source_legal_state"], "revogado")
        self.assertEqual(devs["art-12"]["source_legal_state"], "vetado")
        self.assertIn("anexo-i__art-1", devs)
        md = render_markdown(res)
        self.assertIn("art-10-a__par-1__inc-I", md)

    def test_full_pipeline_lindb_and_decreto_9830(self) -> None:
        if PDF_TEST_SOURCE is None:
            self.skipTest(PDF_TEST_SKIP)
        with tempfile.TemporaryDirectory() as tmp:
            d2_dir = Path(tmp) / "d2"
            d3_dir = Path(tmp) / "d3"
            run_extraction(RunConfig(source=PDF_TEST_SOURCE, out_dir=d2_dir, pages=list(range(649, 668)), batch_size=20, resume=False, verify_sha=True))
            sep_m = separate_norms(d2_dir / "records.jsonl", d3_dir)
            self.assertTrue(sep_m["zero_loss_ok"])
            st_m = structure_d3_run(d3_dir)
            self.assertGreaterEqual(st_m["norms_processed"], 2)
            self.assertGreater(st_m["total_devices"], 20)


if __name__ == "__main__":
    unittest.main()
