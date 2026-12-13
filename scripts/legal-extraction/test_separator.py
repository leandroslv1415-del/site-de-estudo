"""Testes automatizados do separador de normas jurídicas (Fase D.3)."""
from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from separator import parse_norm_identity, separate_norms


def _rec(rid: str, page: int, v_order: int, cls: str, text: str, flags: list[str] | None = None) -> dict:
    return {
        "schema_version": "d2.v1",
        "extractor_version": "0.2.0-d2",
        "id": rid,
        "source_sha256": "test_sha",
        "page": page,
        "block_index": 0,
        "line_index": v_order,
        "original_order": v_order,
        "visual_order": v_order,
        "bbox": [72.0, 100.0 + v_order * 15, 400.0, 112.0 + v_order * 15],
        "raw_text": text,
        "hyphenated_end": False,
        "classification": cls,
        "classification_reasons": ["test"],
        "ambiguity_flags": flags or [],
        "legislative_signals": [],
        "graphics_hints": {"strike_candidate": False, "underline_candidate": False},
        "spans": [],
        "validation_status": "unverified_against_official_sources",
    }


class TestSeparator(unittest.TestCase):
    def test_parse_norm_identity(self) -> None:
        cf = parse_norm_identity("CONSTITUIÇÃO DA REPÚBLICA FEDERATIVA DO BRASIL DE 1988")
        self.assertEqual(cf["norm_id"], "constituicao-federal-1988")
        dec = parse_norm_identity("DECRETO N. 9.830, DE 10 DE JUNHO DE 2019")
        self.assertEqual(dec["norm_id"], "decreto-9830-2019")
        self.assertEqual(dec["number"], "9830")
        self.assertEqual(dec["year"], 2019)

    def test_same_page_transition_lindb_to_decreto_9830(self) -> None:
        rows = [
            _rec("r1", 657, 0, "norm_heading", "DECRETO-LEI N. 4.657, DE 4 DE SETEMBRO DE 1942"),
            _rec("r2", 658, 0, "article", "Art. 30. As autoridades públicas devem atuar..."),
            _rec("r3", 658, 1, "editorial_note", "Art. 8º da LC 95 citado em nota", ["editorial_article_citation"]),
            _rec("r4", 658, 2, "norm_heading", "DECRETO N. 9.830, DE 10 DE JUNHO DE 2019"),
            _rec("r5", 658, 3, "article", "Art. 1º Este Decreto regulamenta..."),
        ]
        with tempfile.TemporaryDirectory() as tmp:
            inp = Path(tmp) / "records.jsonl"
            out = Path(tmp) / "d3"
            inp.write_text("\n".join(json.dumps(r) for r in rows) + "\n", encoding="utf-8")
            manifest = separate_norms(inp, out)
            self.assertTrue(manifest["zero_loss_ok"])
            self.assertEqual(manifest["norms_count"], 2)
            self.assertEqual(manifest["editorial_records"], 1)
            cat = json.loads((out / "catalogo.json").read_text(encoding="utf-8"))
            self.assertEqual(cat[0]["norm_id"], "decreto-lei-4657-1942")
            self.assertEqual(cat[0]["extraction_completeness"], "complete_in_interval")
            self.assertEqual(cat[1]["norm_id"], "decreto-9830-2019")

    def test_discontinuous_interval_and_duplicates(self) -> None:
        rows = [
            _rec("d1", 10, 0, "norm_heading", "LEI N. 10.406, DE 10 DE JANEIRO DE 2002"),
            _rec("d2", 10, 1, "article", "Art. 1º Toda pessoa é capaz..."),
            _rec("d3", 25, 0, "article", "Art. 50. Em caso de abuso..."),
            _rec("d4", 26, 0, "norm_heading", "LEI N. 10.406, DE 10 DE JANEIRO DE 2002"),
        ]
        with tempfile.TemporaryDirectory() as tmp:
            inp = Path(tmp) / "records.jsonl"
            out = Path(tmp) / "d3"
            inp.write_text("\n".join(json.dumps(r) for r in rows) + "\n", encoding="utf-8")
            manifest = separate_norms(inp, out)
            self.assertTrue(manifest["zero_loss_ok"])
            self.assertEqual(manifest["pending_records"], 1)
            self.assertEqual(manifest["inconsistencies_count"], 2)


if __name__ == "__main__":
    unittest.main()
