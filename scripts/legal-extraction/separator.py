"""Separador determinístico de normas jurídicas (Fase D.3).

Consome registros JSON Lines (esquema d2.v1) produzidos pelo extrator,
identifica normas, limites (incluindo múltiplas normas na mesma página e
intervalos descontínuos), separa conteúdo editorial e gera catálogo,
fragmentos por norma e auditoria sem perdas silenciosas.
"""
from __future__ import annotations

import argparse
import hashlib
from itertools import groupby
import json
import re
import unicodedata
from pathlib import Path
from typing import Any

SEPARATOR_VERSION = "0.3.0-d3"
SCHEMA_VERSION = "d3.v1"
DEFAULT_INPUT = Path("data/legal-extraction/d2-runs/priority-sample/records.jsonl")
DEFAULT_OUT_DIR = Path("data/legal-extraction/d3-runs/priority-sample")

RE_SPECIES_NUM_YEAR = re.compile(
    r"^(?P<species>LEI COMPLEMENTAR|LEI|DECRETO-LEI|DECRETO|MEDIDA PROVISÓRIA|"
    r"EMENDA CONSTITUCIONAL|RESOLUÇÃO|PORTARIA(?:\s+CONJUNTA)?|INSTRUÇÃO NORMATIVA|"
    r"CONVENÇÃO|TRATADO|SÚMULA)\s+(?:N\.?[º°]?\s*)?(?P<number>[\d.]+(?:-\d+)?)(?:/(?P<year_slash>\d{2,4}))?"
    r"(?:,?\s+(?:DE\s+)?\d{1,2}(?:\.?[º°])?\s+(?:DE\s+)?[A-ZÇÃÕÉÊÍÓÚ]+\s+DE\s+(?P<year_de>\d{4}))?",
    re.IGNORECASE,
)


def _slugify(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "-", norm.lower()).strip("-")


def parse_norm_identity(heading_text: str) -> dict[str, Any]:
    cleaned = heading_text.strip()
    upper = cleaned.upper()
    if "CONSTITUIÇÃO DA REPÚBLICA" in upper:
        return {
            "norm_id": "constituicao-federal-1988",
            "species": "Constituição Federal",
            "number": None,
            "year": 1988,
            "jurisdiction": "br-federal",
            "authority": "Assembleia Nacional Constituinte",
            "title": cleaned,
            "identification_status": "confirmed_in_source",
        }
    if "ATO DAS DISPOSIÇÕES CONSTITUCIONAIS TRANSITÓRIAS" in upper:
        return {
            "norm_id": "adct-1988",
            "species": "ADCT",
            "number": None,
            "year": 1988,
            "jurisdiction": "br-federal",
            "authority": "Assembleia Nacional Constituinte",
            "title": cleaned,
            "identification_status": "confirmed_in_source",
        }

    m = RE_SPECIES_NUM_YEAR.match(cleaned)
    if m:
        species_raw = m.group("species").strip()
        num_raw = m.group("number").replace(".", "")
        year_raw = m.group("year_de") or m.group("year_slash")
        year = int(year_raw) if year_raw and len(year_raw) == 4 else None
        species_slug = _slugify(species_raw)
        norm_id = f"{species_slug}-{num_raw}-{year}" if year else f"{species_slug}-{num_raw}"
        return {
            "norm_id": norm_id,
            "species": species_raw.title(),
            "number": num_raw,
            "year": year,
            "jurisdiction": "desconhecida",
            "authority": None,
            "title": cleaned,
            "identification_status": "confirmed_in_source" if year else "candidate",
        }

    fallback_hash = hashlib.sha256(cleaned.encode("utf-8")).hexdigest()[:10]
    return {
        "norm_id": f"ato-{fallback_hash}",
        "species": "Ato normativo",
        "number": None,
        "year": None,
        "jurisdiction": "desconhecida",
        "authority": None,
        "title": cleaned,
        "identification_status": "candidate",
    }


def _write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _write_jsonl(path: Path, rows: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="\n") as fh:
        for row in rows:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")


def base_records(path: Path):
    """Perfil exclusivo do PDF identificado pelo hash de D.2."""
    from extractor import EXPECTED_SHA256

    with path.open(encoding="utf8") as stream:
        previous = 0
        note = False
        for page, group in groupby(map(json.loads, stream), key=lambda r: r["page"]):
            if page <= previous:
                raise ValueError("Páginas fora de ordem")
            previous = page
            rows = sorted(group, key=lambda r: r["visual_order"])
            continuation = 0
            for i, row in enumerate(rows):
                if row["source_sha256"] != EXPECTED_SHA256 or row["schema_version"] != "d2.v1":
                    raise ValueError("Origem incompatível")
                span = row["spans"][0]
                size, color = span["size"], span["color"]
                text = row["raw_text"].strip()
                cls = row["classification"]
                note = page < 9626 and (text.startswith("•") or
                                        (note and abs(row["bbox"][0] - 97.24) < 0.5))
                if page < 145 or 9297 <= page <= 9337 or 9585 <= page <= 9662:
                    cls = "index_entry"
                elif (9338 <= page <= 9584 or 17924 <= page < 18310 or
                      18787 <= page < 18826 or page >= 30471):
                    cls = "indeterminate"
                    row["ambiguity_flags"].append("supplementary_material")
                elif note or (color == "#ffffff" and size >= 20 and page not in (145, 375)):
                    cls = "editorial_note"
                elif i < continuation:
                    cls = "heading_continuation"
                elif span["bold"] and (
                    (i == 0 and page in (145, 375))
                    or (page in (9108, 9186) and text.startswith("REGIMENTO INTERNO DO"))
                    or (page < 9297 and color == "#ffffff" and RE_SPECIES_NUM_YEAR.match(text))
                    or (size >= 20 and i == 0 and page >= 9664 and (color == "#0000ee" or (color == "#ff0000" and RE_SPECIES_NUM_YEAR.match(text))))
                    or (RE_SPECIES_NUM_YEAR.match(text) and
                        (size >= 16 or color == "#ab555e") and page < 9626)
                ):
                    cls = "norm_heading"
                    continuation = i + 1
                    for other in rows[i+1:i+7]:
                        style = other["spans"][0]
                        if (size < 16 and color != "#ffffff") or not style["bold"] or style["size"] != size or style["color"] != color:
                            break
                        continuation += 1
                    row["heading_text"] = " ".join(x["raw_text"].strip() for x in rows[i:continuation])
                elif color == "#6a6a6a" or text.startswith(("(*) Publicad", "•")):
                    cls = "editorial_note"
                elif cls == "norm_heading":
                    cls = "normative_text"
                elif cls == "indeterminate" and color == "#000000" and size == 15 and text and (
                    span["italic"] or re.fullmatch(r"[A-ZÀ-Ü][.] [A-ZÀ-Ü ]+", text) or text[0].islower()
                ):
                    cls = "normative_text"
                row["classification"] = cls
                yield row


def separate_norms(input_jsonl: Path, out_dir: Path, *, base_pdf=False) -> dict[str, Any]:
    if base_pdf:
        records = base_records(input_jsonl)
    else:
        records = sorted(map(json.loads, input_jsonl.read_text(encoding="utf8").splitlines()),
                         key=lambda r: (r["page"], r["visual_order"]))
    total = 0
    norms: list[dict[str, Any]] = []
    editorial_records: list[dict[str, Any]] = []
    pending_records: list[dict[str, Any]] = []
    inconsistencies: list[dict[str, Any]] = []

    current_norm: dict[str, Any] | None = None
    prev_page: int | None = None
    seen_norm_ids: dict[str, int] = {}

    def close_current(complete_in_interval: bool) -> None:
        nonlocal current_norm
        if current_norm is not None:
            current_norm["extraction_completeness"] = (
                "complete_in_interval" if complete_in_interval else "partial_extraction"
            )
            if base_pdf:
                parts = current_norm.pop("fragments")
                if not any(f["classification"] == "article" for f in parts):
                    current_norm["extraction_completeness"] = "partial_extraction"
                elif complete_in_interval:
                    current_norm["extraction_completeness"] = "unconfirmed"
                current_norm["fragments_count"] = len(parts)
                _write_jsonl(out_dir / "normas" / current_norm["occurrence_id"] / "fragments.jsonl", parts)
            norms.append(current_norm)
            current_norm = None

    for rec in records:
        total += 1
        page = int(rec["page"])
        if prev_page is not None and page > prev_page + 1:
            # Intervalo descontínuo: não unir automaticamente com a norma anterior
            if current_norm is not None:
                inconsistencies.append({
                    "type": "discontinuous_interval",
                    "norm_id": current_norm["norm_id"],
                    "from_page": prev_page,
                    "to_page": page,
                })
                close_current(complete_in_interval=False)
        prev_page = page

        cls = rec["classification"]
        flags = set(rec.get("ambiguity_flags", []))

        if cls in ("editorial_note", "index_entry") or ("editorial_article_citation" in flags and cls not in ("norm_heading", "heading_continuation")):
            editorial_records.append({
                "source_record_id": rec["id"],
                "page": page,
                "classification": cls,
                "legislative_signals": rec.get("legislative_signals", []),
                "raw_text": rec["raw_text"],
                "destination": "editorial",
            })
            continue

        if cls == "indeterminate" or ("multicolumn_or_table_layout" in flags and cls not in ("norm_heading", "heading_continuation")):
            pending_records.append({
                "source_record_id": rec["id"],
                "page": page,
                "classification": cls,
                "ambiguity_flags": list(flags),
                "raw_text": rec["raw_text"],
                "destination": "pending_review",
            })
            continue

        if cls == "norm_heading":
            close_current(complete_in_interval=True)
            ident = parse_norm_identity(rec.get("heading_text", rec["raw_text"]))
            nid = ident["norm_id"]
            seen_norm_ids[nid] = seen_norm_ids.get(nid, 0) + 1
            if seen_norm_ids[nid] > 1:
                inconsistencies.append({
                    "type": "duplicate_norm_id",
                    "norm_id": nid,
                    "occurrence": seen_norm_ids[nid],
                    "page": page,
                })
            occ_id = f"{nid}__p{page}_occ{seen_norm_ids[nid]}"
            current_norm = {
                **ident,
                "occurrence_id": occ_id,
                "start_page": page,
                "end_page": page,
                "source_sha256": rec["source_sha256"],
                "validation_status": "unverified_against_official_sources",
                "fragments": [rec],
            }
            continue

        if current_norm is None:
            pending_records.append({
                "source_record_id": rec["id"],
                "page": page,
                "classification": cls,
                "ambiguity_flags": ["orphan_before_heading_or_after_gap"],
                "raw_text": rec["raw_text"],
                "destination": "pending_review",
            })
            continue

        current_norm["end_page"] = page
        current_norm["fragments"].append(rec)

    close_current(complete_in_interval=False)

    out_dir.mkdir(parents=True, exist_ok=True)
    catalogo: list[dict[str, Any]] = []
    associated_count = 0

    for norm in norms:
        if base_pdf:
            associated_count += norm["fragments_count"]
            meta = dict(norm, schema_version=SCHEMA_VERSION, separator_version=SEPARATOR_VERSION)
            _write_json(out_dir / "normas" / norm["occurrence_id"] / "metadata.json", meta)
            catalogo.append(meta)
            continue
        frags = norm.pop("fragments")
        associated_count += len(frags)
        folder_name = norm["norm_id"] if seen_norm_ids.get(norm["norm_id"], 1) == 1 else norm["occurrence_id"]
        norm_dir = out_dir / "normas" / folder_name
        meta = {
            "schema_version": SCHEMA_VERSION,
            "separator_version": SEPARATOR_VERSION,
            **norm,
            "fragments_count": len(frags),
        }
        _write_json(norm_dir / "metadata.json", meta)
        _write_jsonl(norm_dir / "fragments.jsonl", frags)
        md_lines = [
            f"# {norm['title']}",
            "",
            f"- **ID:** `{norm['norm_id']}` (`{norm['occurrence_id']}`)",
            f"- **Páginas:** {norm['start_page']}–{norm['end_page']}",
            f"- **Estado:** `{norm['identification_status']}` · `{norm['extraction_completeness']}` · `{norm['validation_status']}`",
            "",
        ]
        for f in frags:
            md_lines.append(f"- `[p.{f['page']} · {f['classification']}]` {f['raw_text']}")
        (norm_dir / "texto.md").write_text("\n".join(md_lines) + "\n", encoding="utf-8")
        catalogo.append(meta)

    _write_json(out_dir / "catalogo.json", catalogo)
    _write_jsonl(out_dir / "auditoria" / "editorial.jsonl", editorial_records)
    _write_jsonl(out_dir / "auditoria" / "fragmentos-pendentes.jsonl", pending_records)
    _write_jsonl(out_dir / "auditoria" / "inconsistencias.jsonl", inconsistencies)

    manifest = {
        "schema_version": SCHEMA_VERSION,
        "separator_version": SEPARATOR_VERSION,
        "input_file": str(input_jsonl),
        "total_input_records": total,
        "associated_records": associated_count,
        "editorial_records": len(editorial_records),
        "pending_records": len(pending_records),
        "zero_loss_ok": (associated_count + len(editorial_records) + len(pending_records)) == total,
        "norms_count": len(catalogo),
        "inconsistencies_count": len(inconsistencies),
    }
    _write_json(out_dir / "manifest.json", manifest)
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description="Separador determinístico de normas jurídicas (Fase D.3).")
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    parser.add_argument("--base-pdf", action="store_true")
    args = parser.parse_args()
    manifest = separate_norms(args.input, args.out_dir, base_pdf=args.base_pdf)
    print(json.dumps(manifest, ensure_ascii=False))


if __name__ == "__main__":
    main()
