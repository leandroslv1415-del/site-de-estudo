"""Regressões da auditoria de identificadores, com dados sintéticos."""
import unittest

from consolidate import collision_evidence


def device(key, parent=None, kind="artigo", text="Texto", flags=(), signals=()):
    return dict(id=key, parent_id=parent, type=kind, text=text, ambiguities=flags,
                history={"legislative_signals": signals},
                source_fragments=[{"fragment_id": key, "page": 1}])


class ConsolidationTests(unittest.TestCase):
    def test_collision_keeps_occurrence_identity_and_evidence(self):
        rows = list(collision_evidence([
            device("anexo-a", kind="anexo"),
            device("anexo-a__art-1", "anexo-a"),
            device("anexo-a__art-1__occ2", "anexo-a", text="Texto  ",
                   flags=("duplicate_device_id", "possible_citation_or_plain_article")),
            device("anexo-a__art-1__occ2__par-1", "anexo-a__art-1__occ2", kind="paragrafo"),
            device("anexo-a__art-1__occ2__par-1__occ2", "anexo-a__art-1__occ2",
                   kind="paragrafo", text="Texto alternativo",
                   flags=("duplicate_device_id",), signals=("previous_redaction_note",)),
        ]))
        self.assertEqual(rows[0]["first_device_id"], "anexo-a__art-1")
        self.assertEqual(set(rows[0]["evidence"]), {"annex", "same_text_as_first", "possible_citation"})
        self.assertEqual(rows[1]["base_device_id"], "anexo-a__art-1__occ2__par-1")
        self.assertEqual(set(rows[1]["evidence"]), {"annex", "repeated_ancestor", "redaction_note"})

