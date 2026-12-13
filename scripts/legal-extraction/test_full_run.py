"""Regressões da execução D.5."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from pdf_test_source import PDF_TEST_SKIP, PDF_TEST_SOURCE
from extractor import RunConfig, run_extraction, _atomic_write_json
from separator import separate_norms
from structurer import structure_d3_run, structure_norm_fragments
from test_structurer import _frag
from verify_run import read, verify


class FullRunTests(unittest.TestCase):
    def test_retry_checkpoint(self):
        with tempfile.TemporaryDirectory() as tmp:
            with patch("extractor.os.replace", side_effect=[PermissionError(), None]) as replace:
                _atomic_write_json(Path(tmp) / "test.json", {})
                self.assertEqual(replace.call_count, 2)

    def test_sibling_chapters(self):
        meta = dict(norm_id="test", occurrence_id="test1", title="Teste")
        fragments = [_frag(str(i), 1, "structural_title", text) for i, text in
                     enumerate(["TÍTULO I", "CAPÍTULO I", "SEÇÃO I", "CAPÍTULO II"])]
        devices = structure_norm_fragments(meta, fragments)["devices"]
        self.assertEqual(devices[3]["parent_id"], devices[0]["id"])

    @unittest.skipUnless(PDF_TEST_SOURCE is not None, PDF_TEST_SKIP)
    def test_additional_laws_across_batches(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            run_extraction(RunConfig(source=PDF_TEST_SOURCE, out_dir=root / "d2",
                                     pages=list(range(19024, 19030)), batch_size=1,
                                     resume=False, verify_sha=True))
            d3 = root / "d3"
            separate_norms(root / "d2/records.jsonl", d3, base_pdf=True)
            structure_d3_run(d3)
            verify(root, 19024, 19029)
            first, second, third = read(root / "catalogo.json")
            self.assertEqual(first["norm_id"], "lei-4410-1964")
            self.assertEqual(second["norm_id"], "lei-4511-1964")
            self.assertEqual(third["extraction_completeness"], "partial_extraction")
            devices = read(root / first["files"][2])["devices"]
            self.assertEqual([d["parent_id"] for d in devices[2:4]], ["art-1", "art-1"])
            self.assertNotIn("Brasília", devices[5]["text"])
            self.assertFalse(any("(*) Publicada" in d["text"] for d in devices))
            article = next(d for d in read(root / second["files"][2])["devices"] if d["id"] == "art-11")
            self.assertEqual({r["page"] for r in article["source_fragments"]}, {19026, 19027})
            path = d3 / "auditoria/editorial.jsonl"
            lines = path.read_text(encoding="utf8").splitlines()
            lines[1] = lines[0]
            path.write_text("\n".join(lines), encoding="utf8")
            with self.assertRaisesRegex(ValueError, "ID extra"):
                verify(root, 19024, 19029)
