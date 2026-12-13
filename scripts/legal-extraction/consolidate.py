"""Consolida a D.5 em NTFS sem reextrair ou editar dados de origem."""
import argparse
import json
import os
import re
import shutil
from collections import Counter
from pathlib import Path

from extractor import EXPECTED_SHA256, compute_sha256
from separator import _write_json, _write_jsonl
from verify_run import read, require, rows, verify

SCHEMA = "d6-d7.v1"
SUFFIX = re.compile(r"__occ\d+(?=__|$)")
RAW_SHA256 = "0bedc0a58926f30e24c3cf1b0ba917e1297ed7143b23d14ce256625310c79530"


def collision_evidence(devices):
    """Evidências que podem coexistir. Igualdade textual não prova identidade."""
    by_id = {}
    by_base = {}
    for device in devices:
        key = device["id"]
        prior = by_base.get(re.sub(r"__occ\d+$", "", key))
        if "duplicate_device_id" in device["ambiguities"]:
            parent = device["parent_id"]
            evidence = []
            if prior and prior["parent_id"] != parent:
                evidence.append("different_parent")
            if parent and SUFFIX.search(parent):
                evidence.append("repeated_ancestor")
            ancestor = parent
            while ancestor:
                preceding = by_id[ancestor]
                if preceding["type"] == "anexo":
                    evidence.append("annex")
                    break
                ancestor = preceding["parent_id"]
            if prior and " ".join(prior["text"].split()) == " ".join(device["text"].split()):
                evidence.append("same_text_as_first")
            if "possible_citation_or_plain_article" in device["ambiguities"]:
                evidence.append("possible_citation")
            if "previous_redaction_note" in device["history"]["legislative_signals"]:
                evidence.append("redaction_note")
            yield {
                "device_id": key,
                "base_device_id": re.sub(r"__occ\d+$", "", key),
                "first_device_id": prior["id"] if prior else None,
                "parent_id": parent,
                "type": device["type"],
                "source": device["source_fragments"][0],
                "evidence": evidence or ["undetermined"],
            }
        by_id[key] = device
        by_base.setdefault(key, device)


def link_snapshot(source, target):
    # Estes nomes são consumidos como arquivos imutáveis. Relatórios e checkpoints
    # de execução são escritos separadamente, sem alterar os arquivos vinculados.
    target.parent.mkdir(parents=True, exist_ok=True)
    os.link(source, target)


def build(origin, target):
    source = origin / "d3-final"
    baseline = read(origin / "verification.json")
    expected = read(origin / "catalogo.json")
    require(compute_sha256(origin / "d2/records.jsonl") == RAW_SHA256, "SHA-256 do bruto divergente")
    target.mkdir()
    linked_bytes = 0
    for name in ("d2/records.jsonl",):
        link_snapshot(origin / name, target / name)
        linked_bytes += (target / name).stat().st_size
    for name in ("checkpoint.json", "manifest.json"):
        shutil.copyfile(origin / "d2" / name, target / "d2" / name)
    shutil.copyfile(source / "catalogo.json", target / "catalogo-base.json")
    for name in ("editorial.jsonl", "fragmentos-pendentes.jsonl", "inconsistencias.jsonl"):
        link_snapshot(source / "auditoria" / name, target / "auditoria" / name)
        linked_bytes += (target / "auditoria" / name).stat().st_size
    for item in expected:
        folder = Path("normas", item["occurrence_id"])
        for name in ("metadata.json", "fragments.jsonl", "dispositivos.json", "texto.md"):
            link_snapshot(source / folder / name, target / folder / name)
            linked_bytes += (target / folder / name).stat().st_size

    verify(target, 1, baseline["pages"], ".", "catalogo-base.json")
    actual = read(target / "verification.json")
    require(actual == baseline, "Métricas divergentes da D.5")
    require(read(target / "repeated.json") == read(origin / "repeated.json"), "Repetições divergentes")
    require((target / "pages.jsonl").read_bytes() == (origin / "pages.jsonl").read_bytes(), "Páginas divergentes")
    catalog = read(target / "catalogo.json")
    for original, item in zip(expected, catalog, strict=True):
        normalized = dict(original, files=[p.removeprefix("d3-final/") for p in original["files"]])
        require(item == normalized, item["occurrence_id"])
        require(all((target / p).is_file() for p in item["files"]), item["occurrence_id"])

    audit = target / "auditoria"
    counts, types = Counter(), Counter()

    def conflicts():
        for item in catalog:
            obj = read(target / item["files"][2])
            for row in collision_evidence(obj["devices"]):
                counts.update(row["evidence"])
                types[row["type"]] += 1
                yield dict(occurrence_id=item["occurrence_id"], **row)

    _write_jsonl(audit / "conflitos-dispositivos.jsonl", conflicts())
    require(sum(types.values()) == actual["review"]["duplicate_device_id"], "Contagem de conflitos divergente")
    _write_json(audit / "pendencias.json", {
        "fragment_destinations": actual["destinations"],
        "pending_reasons": actual["pending_reasons"],
        "occurrence_completeness": actual["completeness"],
        "historical_candidates": actual["historical"],
        "occurrence_review": actual["review"],
        "device_conflicts_by_evidence": counts,
        "device_conflicts_by_type": types,
    })
    (target / "repeated.json").rename(audit / "duplicidades.json")
    (target / "verification.json").rename(audit / "integridade.json")
    _write_json(target / "manifest.json", {
        "schema_version": SCHEMA,
        "origin": "data/legal-extraction/d5-rerun/d3-final/",
        "source_sha256": EXPECTED_SHA256,
        "raw_jsonl_sha256": RAW_SHA256,
        "source_schemas": ["d2.v1", "d3.v1", "d4.v1"],
        "extractor_version": read(target / "d2/manifest.json")["extractor_version"],
        "separator_version": catalog[0]["separator_version"],
        "structurer_version": read(source / "structurer-manifest.json")["structurer_version"],
        "validation_status": "unverified_against_official_sources",
        "canonical_device_files": "normas/<occurrence_id>/dispositivos.json",
        "keys": {"norm": ["norm_id"], "occurrence": ["occurrence_id"],
                 "device": ["occurrence_id", "id"], "official_identity": None},
        "counts": {key: actual[key] for key in ("pages", "records", "unique_ids", "occurrences", "devices")},
        "linked_bytes": linked_bytes,
    })


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("origin", type=Path)
    cli.add_argument("target", type=Path)
    opts = cli.parse_args()
    build(opts.origin, opts.target)

