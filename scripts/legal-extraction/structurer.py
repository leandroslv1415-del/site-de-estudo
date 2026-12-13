"""Estruturador hierárquico de dispositivos legais (Fase D.4).

Consome os arquivos produzidos pela D.3 (catalogo.json e normas/*/fragments.jsonl),
sem acesso ao PDF, e gera dispositivos.json (esquema d4.v1) e texto.md derivado.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

STRUCTURER_VERSION = "0.4.0-d4"
SCHEMA_VERSION = "d4.v1"
DEFAULT_D3_DIR = Path("data/legal-extraction/d3-runs/priority-sample")

RE_STRUCT_MAP = [
    ("parte", re.compile(r"^PARTE\s+([A-Z0-9]+)\b", re.IGNORECASE)),
    ("livro", re.compile(r"^LIVRO\s+([IVXLCDM]+)\b", re.IGNORECASE)),
    ("titulo", re.compile(r"^TÍTULO\s+([IVXLCDM]+)\b", re.IGNORECASE)),
    ("capitulo", re.compile(r"^CAPÍTULO\s+([IVXLCDM]+)\b", re.IGNORECASE)),
    ("secao", re.compile(r"^SEÇÃO\s+([IVXLCDM]+)\b", re.IGNORECASE)),
    ("subsecao", re.compile(r"^SUBSEÇÃO\s+([IVXLCDM]+)\b", re.IGNORECASE)),
    ("anexo", re.compile(r"^ANEXO\s+([IVXLCDM0-9]+)\b", re.IGNORECASE)),
]
RE_ARTICLE = re.compile(r"^(Art\.\s*([\d.]+º?(?:-[A-Z]+)?))\.?\s*(.*)$")
RE_PARAGRAPH = re.compile(r"^(§\s*(\d+\.?º?(?:-[A-Z]+)?)|Parágrafo único\.?)\s*(.*)$")
RE_INCISO = re.compile(r"^([IVXLCDM]+)\s+[–-]\s*(.*)$")
RE_ALINEA = re.compile(r"^([a-z]\))\s*(.*)$")
RE_ITEM = re.compile(r"^(\d+\.)\s*(.*)$")


def _detect_legal_state(text: str, signals: list[str]) -> str:
    lower = text.lower()
    if "(revogad" in lower or "revogado" in lower or "revocation" in signals:
        return "revogado"
    if "(vetad" in lower or "veto" in signals:
        return "vetado"
    if "(incluíd" in lower or "(acrescid" in lower or "addition" in signals:
        return "acrescido"
    if "(redação dada" in lower or "previous_redaction_note" in signals:
        return "alterado"
    return "nao_indicado"


def _join_text(prev: str, nxt: str, hyphenated_prev: bool) -> tuple[str, str | None]:
    if hyphenated_prev:
        return prev.rstrip()[:-1] + nxt.lstrip(), "dehyphenated_line_break"
    return prev.rstrip() + " " + nxt.lstrip(), None


def structure_norm_fragments(norm_meta: dict[str, Any], fragments: list[dict[str, Any]]) -> dict[str, Any]:
    devices: list[dict[str, Any]] = []
    seen_ids: dict[str, int] = {}

    current_struct: dict[str, str | None] = {
        "anexo": None,
        "parte": None,
        "livro": None,
        "titulo": None,
        "capitulo": None,
        "secao": None,
        "subsecao": None,
    }
    current_article: str | None = None
    current_paragraph: str | None = None
    current_inciso: str | None = None
    current_alinea: str | None = None
    last_device: dict[str, Any] | None = None
    last_hyphenated = False

    def make_id(base: str) -> tuple[str, list[str]]:
        prefix = f"{current_struct['anexo']}__" if current_struct["anexo"] and not base.startswith("anexo-") else ""
        full = prefix + base
        seen_ids[full] = seen_ids.get(full, 0) + 1
        if seen_ids[full] > 1:
            return f"{full}__occ{seen_ids[full]}", ["duplicate_device_id"]
        return full, []

    def nearest_struct_parent() -> str | None:
        for key in ("subsecao", "secao", "capitulo", "titulo", "livro", "parte", "anexo"):
            if current_struct[key]:
                return current_struct[key]
        return None

    def add_device(
        dtype: str,
        label: str,
        base_id: str,
        parent_id: str | None,
        text: str,
        frag: dict[str, Any],
        extra_amb: list[str] | None = None,
    ) -> dict[str, Any]:
        nonlocal last_device, last_hyphenated
        did, dup_amb = make_id(base_id)
        signals = list(frag.get("legislative_signals", []))
        ambs = list(frag.get("ambiguity_flags", [])) + dup_amb + (extra_amb or [])
        dev = {
            "id": did,
            "type": dtype,
            "label": label,
            "parent_id": parent_id,
            "order": len(devices) + 1,
            "text": text,
            "source_legal_state": _detect_legal_state(text, signals),
            "validation_status": "unverified_against_official_sources",
            "source_fragments": [
                {"fragment_id": frag["id"], "page": frag["page"], "bbox": frag["bbox"]}
            ],
            "history": {
                "available_previous_redactions": [],
                "legislative_signals": signals,
            },
            "transformations": [],
            "ambiguities": ambs,
        }
        devices.append(dev)
        last_device = dev
        last_hyphenated = bool(frag.get("hyphenated_end"))
        return dev

    for frag in fragments:
        cls = frag["classification"]
        raw = frag["raw_text"].strip()
        if not raw or cls in ("norm_heading", "heading_continuation"):
            continue

        if cls == "structural_title":
            matched = False
            for stype, pat in RE_STRUCT_MAP:
                m = pat.match(raw)
                if m:
                    num = m.group(1).lower()
                    levels = list(current_struct)
                    for level in levels[levels.index(stype):]:
                        current_struct[level] = None
                    parent = nearest_struct_parent() if stype != "anexo" else None
                    dev = add_device(stype, raw, f"{stype}-{num}", parent, raw, frag)
                    current_struct[stype] = dev["id"]
                    current_article = current_paragraph = current_inciso = current_alinea = None
                    matched = True
                    break
            if matched:
                continue

        m_art = RE_ARTICLE.match(raw)
        if cls == "article" or (m_art and cls != "editorial_note"):
            if m_art:
                label = m_art.group(1).strip()
                num_slug = re.sub(r"[^a-z0-9-]+", "", m_art.group(2).lower().replace("º", ""))
                dev = add_device("artigo", label, f"art-{num_slug}", nearest_struct_parent(), raw, frag)
                current_article = dev["id"]
                current_paragraph = current_inciso = current_alinea = None
                continue

        m_par = RE_PARAGRAPH.match(raw)
        if cls == "paragraph" or (m_par and current_article is not None):
            if m_par:
                label = m_par.group(1).strip()
                is_unico = "único" in label.lower()
                dtype = "paragrafo_unico" if is_unico else "paragrafo"
                slug = "par-unico" if is_unico else f"par-{re.sub(r'[^a-z0-9-]+', '', (m_par.group(2) or '').lower().replace('º', ''))}"
                parent = current_article or nearest_struct_parent()
                base_id = f"{current_article}__{slug}" if current_article else slug
                dev = add_device(dtype, label, base_id, parent, raw, frag)
                current_paragraph = dev["id"]
                current_inciso = current_alinea = None
                continue

        m_inc = RE_INCISO.match(raw)
        if cls == "inciso" or (m_inc and (current_paragraph or current_article)):
            if m_inc:
                roman = m_inc.group(1)
                parent = current_paragraph or current_article or nearest_struct_parent()
                base_id = f"{parent}__inc-{roman}" if parent else f"inc-{roman}"
                dev = add_device("inciso", roman, base_id, parent, raw, frag)
                current_inciso = dev["id"]
                current_alinea = None
                continue

        m_al = RE_ALINEA.match(raw)
        if cls == "alinea" or (m_al and (current_inciso or current_paragraph or current_article)):
            if m_al:
                letter = m_al.group(1).rstrip(")")
                parent = current_inciso or current_paragraph or current_article or nearest_struct_parent()
                base_id = f"{parent}__al-{letter}" if parent else f"al-{letter}"
                dev = add_device("alinea", m_al.group(1), base_id, parent, raw, frag)
                current_alinea = dev["id"]
                continue

        m_item = RE_ITEM.match(raw)
        if m_item and current_alinea:
            num = m_item.group(1).rstrip(".")
            dev = add_device("item", m_item.group(1), f"{current_alinea}__item-{num}", current_alinea, raw, frag)
            continue

        if re.match(r"^Brasília, \d{1,2}(?:\.?º)? de .+ de \d{4}", raw):
            last_device = None
            current_article = current_paragraph = current_inciso = current_alinea = None
        if last_device is not None and cls == "normative_text":
            joined, transf = _join_text(last_device["text"], raw, last_hyphenated)
            last_device["text"] = joined
            if transf:
                last_device["transformations"].append(transf)
            last_device["source_fragments"].append(
                {"fragment_id": frag["id"], "page": frag["page"], "bbox": frag["bbox"]}
            )
            last_hyphenated = bool(frag.get("hyphenated_end"))
        else:
            add_device(
                "texto_solto",
                "Texto",
                f"solto-p{frag['page']}-{len(devices) + 1}",
                nearest_struct_parent(),
                raw,
                frag,
                extra_amb=["orphan_or_unclassified_normative_fragment"],
            )

    return {
        "schema_version": SCHEMA_VERSION,
        "structurer_version": STRUCTURER_VERSION,
        "norm_id": norm_meta["norm_id"],
        "occurrence_id": norm_meta["occurrence_id"],
        "title": norm_meta["title"],
        "validation_status": "unverified_against_official_sources",
        "devices_count": len(devices),
        "devices": devices,
    }


def render_markdown(structured: dict[str, Any]) -> str:
    lines = [
        f"# {structured['title']}",
        "",
        f"- **Norma:** `{structured['norm_id']}` (`{structured['occurrence_id']}`)",
        f"- **Dispositivos:** {structured['devices_count']}",
        f"- **Validação:** `{structured['validation_status']}`",
        "",
    ]
    for dev in structured["devices"]:
        indent = "  " if dev["type"] in ("paragrafo", "paragrafo_unico", "inciso") else ("    " if dev["type"] in ("alinea", "item") else "")
        state_tag = f" `[{dev['source_legal_state']}]`" if dev["source_legal_state"] != "nao_indicado" else ""
        lines.append(f"{indent}- **{dev['id']}** ({dev['type']}){state_tag}: {dev['text']}")
    return "\n".join(lines) + "\n"


def structure_d3_run(d3_dir: Path) -> dict[str, Any]:
    catalogo = json.loads((d3_dir / "catalogo.json").read_text(encoding="utf-8"))
    summary_norms: list[dict[str, Any]] = []
    total_devices = 0

    for norm_meta in catalogo:
        norm_dir = d3_dir / "normas" / norm_meta["norm_id"]
        if not norm_dir.exists():
            norm_dir = d3_dir / "normas" / norm_meta["occurrence_id"]
        frags = [
            json.loads(l)
            for l in (norm_dir / "fragments.jsonl").read_text(encoding="utf-8").splitlines()
            if l.strip()
        ]
        structured = structure_norm_fragments(norm_meta, frags)
        (norm_dir / "dispositivos.json").write_text(
            json.dumps(structured, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        (norm_dir / "texto.md").write_text(render_markdown(structured), encoding="utf-8")
        total_devices += structured["devices_count"]
        summary_norms.append({
            "norm_id": norm_meta["norm_id"],
            "occurrence_id": norm_meta["occurrence_id"],
            "devices_count": structured["devices_count"],
        })

    manifest = {
        "schema_version": SCHEMA_VERSION,
        "structurer_version": STRUCTURER_VERSION,
        "d3_dir": str(d3_dir),
        "norms_processed": len(summary_norms),
        "total_devices": total_devices,
        "norms": summary_norms,
    }
    (d3_dir / "structurer-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description="Estruturador hierárquico de dispositivos legais (Fase D.4).")
    parser.add_argument("--d3-dir", type=Path, default=DEFAULT_D3_DIR)
    args = parser.parse_args()
    manifest = structure_d3_run(args.d3_dir)
    print(json.dumps(manifest, ensure_ascii=False))


if __name__ == "__main__":
    main()
