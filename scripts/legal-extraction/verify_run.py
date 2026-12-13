"""Conferência local D.5. Não certifica vigência ou exatidão jurídica."""
import argparse
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

from extractor import EXPECTED_SHA256, EXTRACTOR_VERSION
from separator import _write_json, _write_jsonl
from structurer import render_markdown

UNVERIFIED = "unverified_against_official_sources"


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def rows(path):
    with path.open(encoding="utf8") as stream:
        yield from map(json.loads, stream)


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def fingerprint(row):
    return hashlib.sha256(f"{row['page']}:{row['raw_text']}".encode()).digest()


def verify(root, first, last, directory="d3", catalog_name="catalogo.json", *, check=False):
    d2, d3 = root / "d2", root / directory
    audit = d3 / "auditoria"
    cp = read(d2 / "checkpoint.json")
    pages = list(range(first, last + 1))
    require(cp["source_sha256"] == EXPECTED_SHA256, "Origem divergente")
    require([p for b in cp["batches"] for p in b["pages"]] == pages, "Lotes divergentes")
    done = set(cp["completed_pages"])
    empty = {p for b in cp["batches"] for p in b["empty_pages"]}
    counts = Counter()
    remaining = {}
    history = set()
    tables = set()
    signals = Counter()
    last_key = (0, -1)
    for r in rows(d2 / "records.jsonl"):
        p, key = r["page"], r["id"]
        seed = f"{EXPECTED_SHA256}:{EXTRACTOR_VERSION}:p{p}:b{r['block_index']}:l{r['line_index']}"
        require(key == hashlib.sha256(seed.encode()).hexdigest()[:24] and key not in remaining, key)
        require((p, r["visual_order"]) > last_key, key)
        last_key = p, r["visual_order"]
        remaining[key] = fingerprint(r)
        counts[p] += 1
        if "previous_redaction_note" in r["legislative_signals"]:
            history.add(key)
            signals["previous_redaction_note"] += 1
        if r["graphics_hints"]["strike_candidate"]:
            signals["strike_candidate"] += 1
            history.add(key)
        if set(r["ambiguity_flags"]) & {"multicolumn_or_table_layout", "possible_table_or_side_label"}:
            tables.add(key)
    page_rows = (dict(page=p, records=counts[p], status="failed" if p not in done else
                      "empty" if p in empty else "ok") for p in pages)
    if check:
        require(list(page_rows) == list(rows(root / "pages.jsonl")), "Invent?rio de p?ginas divergente")
    else:
        _write_jsonl(root / "pages.jsonl", page_rows)
    require(done == set(pages) and empty == done - counts.keys(), "Cobertura divergente")
    for b in cp["batches"]:
        require(sum(counts[p] for p in b["pages"]) == b["records_written"], b["batch_index"])

    totals, reasons, categories, statuses = Counter(), Counter(), Counter(), Counter()
    historical, layouts = Counter(), Counter()

    def consume(r, destination):
        key = r.get("source_record_id", r.get("id"))
        require(remaining.pop(key, None) == fingerprint(r), f"ID extra, repetido ou alterado {key}")
        totals[destination] += 1
        if key in history:
            historical[destination] += 1
        if key in tables:
            layouts[destination] += 1

    for filename, dest in [("editorial", "editorial"), ("fragmentos-pendentes", "pending")]:
        for r in rows(audit / (filename + ".jsonl")):
            consume(r, dest)
            reasons.update(r.get("ambiguity_flags", []))

    catalog = read(d3 / catalog_name)
    occurrences = Counter(m["norm_id"] for m in catalog)
    unique = {}
    issues = Counter()
    seen = set()
    boundaries = {b["pages"][0] for b in cp["batches"][1:]}
    crossings = Counter()
    suspect = []
    repeated = {}
    for m in catalog:
        oid = m["occurrence_id"]
        require(oid not in seen, oid)
        seen.add(oid)
        unique[m["norm_id"]] = m["species"]
        folder = d3 / "normas" / oid
        require(read(folder / "metadata.json") == m and m["schema_version"] == "d3.v1", oid)
        obj = read(folder / "dispositivos.json")
        require(obj["occurrence_id"] == oid and obj["norm_id"] == m["norm_id"] and obj["schema_version"] == "d4.v1", oid)
        require(obj["validation_status"] == m["validation_status"] == UNVERIFIED, oid)
        require(render_markdown(obj) == (folder / "texto.md").read_text(encoding="utf8"), oid)
        raw_digest = hashlib.sha256()
        refs = {}
        crossings["norms"] += int(any(m["start_page"] < b <= m["end_page"] for b in boundaries))
        flags = Counter()
        n = 0
        for r in rows(folder / "fragments.jsonl"):
            consume(r, "associated")
            raw_digest.update((r["raw_text"] + "\n").encode("utf8"))
            n += 1
            if re.match(r"^(?:ANEXO|TABELA|QUADRO)\b", r["raw_text"].strip(), re.I):
                flags["annex_or_table_label"] += 1
            if r["id"] in history:
                flags["history_candidate"] += 1
            if r["id"] in tables:
                flags["layout_candidate"] += 1
            if r["classification"] not in ("norm_heading", "heading_continuation"):
                refs[r["id"]] = (r["page"], r["bbox"])
        require(n == m["fragments_count"], oid)
        parents = set()
        for i, dev in enumerate(obj["devices"], 1):
            require(dev["order"] == i and dev["id"] not in parents, oid)
            require(dev["parent_id"] is None or dev["parent_id"] in parents, oid)
            require(dev["validation_status"] == UNVERIFIED and dev["source_fragments"], oid)
            parents.add(dev["id"])
            categories[dev["type"]] += 1
            flags.update(dev["ambiguities"])
            if dev["type"] == "anexo":
                flags["annex_review"] += 1
            source = dev["source_fragments"]
            if source[0]["page"] != source[-1]["page"]:
                crossings["multipage_devices"] += 1
                crossings["batch_devices"] += int(any(source[0]["page"] < b <= source[-1]["page"] for b in boundaries))
            for ref in source:
                require(refs.pop(ref["fragment_id"], None) == (ref["page"], ref["bbox"]), oid)
        require(not refs and len(parents) == obj["devices_count"], oid)
        statuses[m["extraction_completeness"]] += 1
        if m["identification_status"] == "candidate":
            flags["candidate_identity"] += 1
        if occurrences[m["norm_id"]] > 1:
            flags["repeated_identity"] += 1
            repeated.setdefault(m["norm_id"], {})[oid] = raw_digest.hexdigest()
        if not any(d["type"] == "artigo" for d in obj["devices"]):
            flags["no_structured_article"] += 1
        if flags:
            suspect.append(dict(occurrence_id=oid, review=flags))
        issues.update(flags)
        m.update(devices_count=len(parents), occurrences=occurrences[m["norm_id"]], review=flags,
                 files=[(folder / name).relative_to(root).as_posix() for name in
                        ("metadata.json", "fragments.jsonl", "dispositivos.json", "texto.md")])
    require(not remaining, f"{len(remaining)} IDs sem destino")
    require(seen == {p.name for p in (d3 / "normas").iterdir() if p.is_dir()}, "Pastas divergentes")
    if check:
        require(catalog == read(root / "catalogo.json"), "Cat?logo consolidado divergente")
        require(suspect == list(rows(audit / "review.jsonl")), "Relat?rio de revis?o divergente")
        require(repeated == read(audit / "duplicidades.json"), "Ocorr?ncias repetidas divergentes")
    else:
        _write_json(root / "catalogo.json", catalog)
        _write_jsonl(audit / "review.jsonl", suspect)
        _write_json(root / "repeated.json", repeated)
    different = sum(len(set(group.values())) > 1 for group in repeated.values())
    result = dict(divergent_groups=different, crossings=crossings, pages=len(done), empty=len(empty), failed=len(pages)-len(done),
                  batches=len(cp["batches"]), records=sum(counts.values()), destinations=totals,
                  historical=len(history), signals=signals, historical_by_destination=historical,
                  layout_by_destination=layouts, pending_reasons=reasons,
                  unique_ids=len(unique), occurrences=len(catalog), repeated_ids=sum(
                      v > 1 for v in occurrences.values()), extra_occurrences=len(catalog)-len(unique),
                  species=Counter(unique.values()), completeness=statuses,
                  devices=sum(categories.values()), categories=categories, review=issues,
                  inconsistencies=Counter(r["type"] for r in rows(audit / "inconsistencias.jsonl")))
    if check:
        require(result == read(audit / "integridade.json"), "Relat?rio de integridade divergente")
    else:
        _write_json(root / "verification.json", result)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    parser.add_argument("--first", type=int, default=1)
    parser.add_argument("--last", type=int, default=30655)
    parser.add_argument("--directory", default="d3")
    parser.add_argument("--catalog-name", default="catalogo.json")
    parser.add_argument("--check-consolidated", action="store_true", help="Confer?ncia somente leitura")
    args = parser.parse_args()
    verify(args.root, args.first, args.last, args.directory, args.catalog_name, check=args.check_consolidated)
