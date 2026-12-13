"""Extrator legislativo determinístico (Fase D.2).

Processa intervalos explícitos de páginas do PDF base em lotes configuráveis,
gerando registros estruturados em JSON Lines (UTF-8) com checkpoint e retomada.
Não executa extração integral por padrão e não utiliza IA.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import psutil
import pymupdf

EXTRACTOR_VERSION = "0.2.0-d2"
SCHEMA_VERSION = "d2.v1"
DEFAULT_SOURCE = Path("minha-pasta/vade mecum base.pdf")
DEFAULT_OUT_DIR = Path("data/legal-extraction/d2-runs/default")
EXPECTED_SHA256 = "a0b79af9ad4cb0ae09103164ffc606223524a956c48e7eb16cb56ed344a0f705"

RE_HEADING = re.compile(
    r"^(?:CONSTITUIÇÃO DA REPÚBLICA|Constituição da República|"
    r"EMENDA CONSTITUCIONAL|Emenda Constitucional|"
    r"ATO DAS DISPOSIÇÕES CONSTITUCIONAIS TRANSITÓRIAS|"
    r"LEI COMPLEMENTAR\s+N\.?|Lei Complementar\s+n\.?|"
    r"LEI\s+N\.?|Lei\s+n\.?|"
    r"DECRETO-LEI\s+N\.?|Decreto-lei\s+n\.?|"
    r"DECRETO\s+N\.?|Decreto\s+n\.?|"
    r"MEDIDA PROVISÓRIA\s+N\.?|Medida Provisória\s+n\.?|"
    r"RESOLUÇÃO\s+N\.?|Resolução\s+n\.?|"
    r"PORTARIA(?:\s+CONJUNTA)?\s+N\.?|Portaria(?:\s+Conjunta)?\s+n\.?|"
    r"INSTRUÇÃO NORMATIVA\s+N\.?|Instrução Normativa\s+n\.?|"
    r"SÚMULA\s+N\.?|Súmula\s+n\.?)",
)
RE_STRUCTURAL = re.compile(
    r"^(?:PARTE\s+[A-Z0-9]+|LIVRO\s+[IVXLCDM]+|TÍTULO\s+[IVXLCDM]+|"
    r"CAPÍTULO\s+[IVXLCDM]+|SEÇÃO\s+[IVXLCDM]+|SUBSEÇÃO\s+[IVXLCDM]+|"
    r"ANEXO\s+[IVXLCDM0-9]+)\b",
    re.IGNORECASE,
)
RE_ARTICLE = re.compile(r"^Art\.\s*[\d.]+º?(?:-[A-Z]+)?\b")
RE_PARAGRAPH = re.compile(r"^(?:§\s*\d+\.º?|Parágrafo único\.?)")
RE_INCISO = re.compile(r"^[IVXLCDM]+\s+[–-]")
RE_ALINEA = re.compile(r"^[a-z]\)\s+")
RE_INDEX_DOTS = re.compile(r"\.{4,}")
RE_SIGNALS = {
    "previous_redaction_note": re.compile(r"reda[çc][ãa]o anterior|reda[çc][ãa]o dada pela", re.IGNORECASE),
    "revocation": re.compile(r"\brevogad[oa]s?\b", re.IGNORECASE),
    "veto": re.compile(r"\bvetad[oa]s?\b", re.IGNORECASE),
    "addition": re.compile(r"\bacrescid[oa]s?\b|\binclu[íi]d[oa]s?\b", re.IGNORECASE),
    "effectiveness": re.compile(r"entra em vigor|vig[êe]ncia|produ[çc][ãa]o de efeitos", re.IGNORECASE),
}


@dataclass(frozen=True)
class RunConfig:
    source: Path
    out_dir: Path
    pages: list[int]
    batch_size: int
    resume: bool
    verify_sha: bool
    stop_after_batches: int | None = None


def compute_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def parse_pages_spec(spec: str, max_pages: int | None = None) -> list[int]:
    pages: set[int] = set()
    for part in spec.split(","):
        token = part.strip()
        if not token:
            continue
        if "-" in token:
            start_s, end_s = token.split("-", 1)
            start, end = int(start_s), int(end_s)
            if start < 1 or end < start:
                raise ValueError(f"Intervalo inválido: {token}")
            for p in range(start, end + 1):
                if max_pages is not None and p > max_pages:
                    raise ValueError(f"Página {p} excede o total ({max_pages})")
                pages.add(p)
        else:
            p = int(token)
            if p < 1 or (max_pages is not None and p > max_pages):
                raise ValueError(f"Página inválida: {p}")
            pages.add(p)
    if not pages:
        raise ValueError("Nenhuma página selecionada.")
    return sorted(pages)


def _color_hex(color_int: int) -> str:
    return f"#{color_int:06x}"


def _horizontal_rules(page: pymupdf.Page) -> list[tuple[float, float, float]]:
    rules: list[tuple[float, float, float]] = []
    for drawing in page.get_drawings():
        for item in drawing.get("items", []):
            kind = item[0]
            if kind == "l":
                p1, p2 = item[1], item[2]
                if abs(p1.y - p2.y) <= 0.8 and abs(p2.x - p1.x) >= 6.0:
                    rules.append((min(p1.x, p2.x), max(p1.x, p2.x), (p1.y + p2.y) / 2.0))
            elif kind == "re":
                rect = item[1]
                if rect.height <= 1.5 and rect.width >= 6.0:
                    rules.append((rect.x0, rect.x1, (rect.y0 + rect.y1) / 2.0))
    return rules


def _detect_signals(text: str) -> list[str]:
    return [name for name, pat in RE_SIGNALS.items() if pat.search(text)]


def classify_line(
    raw_text: str,
    bbox: list[float],
    spans: list[dict[str, Any]],
    strike_candidate: bool,
    underline_candidate: bool,
) -> tuple[str, list[str], list[str]]:
    reasons: list[str] = []
    ambiguities: list[str] = []
    stripped = raw_text.strip()
    if not stripped:
        return "empty", ["empty_text"], []

    first_span = spans[0] if spans else {}
    font = str(first_span.get("font", ""))
    size = float(first_span.get("size", 0.0))
    color = str(first_span.get("color", "#000000"))
    is_bold = "Bold" in font
    is_small_or_gray = size <= 8.2 or color in ("#666666", "#555555", "#777777", "#808080")

    if RE_INDEX_DOTS.search(stripped) or (underline_candidate and size <= 9.5):
        reasons.append("index_pattern_or_underline_link")
        return "index_entry", reasons, ambiguities

    if RE_HEADING.match(stripped) and (is_bold or size >= 10.0):
        reasons.append("heading_pattern_and_emphasis")
        return "norm_heading", reasons, ambiguities

    if RE_STRUCTURAL.match(stripped) and is_bold:
        reasons.append("structural_title_bold")
        return "structural_title", reasons, ambiguities

    if stripped.startswith("•") or is_small_or_gray:
        reasons.append("bullet_or_small_gray_editorial_style")
        if RE_ARTICLE.match(stripped):
            ambiguities.append("editorial_article_citation")
        return "editorial_note", reasons, ambiguities

    if RE_ARTICLE.match(stripped):
        if is_bold or color != "#000000":
            reasons.append("article_pattern_with_emphasis")
            return "article", reasons, ambiguities
        reasons.append("article_pattern_without_emphasis")
        ambiguities.append("possible_citation_or_plain_article")
        return "article", reasons, ambiguities

    if RE_PARAGRAPH.match(stripped):
        reasons.append("paragraph_pattern")
        return "paragraph", reasons, ambiguities

    if RE_INCISO.match(stripped):
        reasons.append("inciso_roman_pattern")
        return "inciso", reasons, ambiguities

    if RE_ALINEA.match(stripped):
        reasons.append("alinea_pattern")
        return "alinea", reasons, ambiguities

    if bbox[0] > 140.0 and len(stripped) < 40:
        reasons.append("indented_short_segment")
        ambiguities.append("possible_table_or_side_label")
        return "indeterminate", reasons, ambiguities

    reasons.append("body_text_default")
    if strike_candidate:
        ambiguities.append("strike_candidate_present")
    return "normative_text", reasons, ambiguities


def extract_page_records(
    doc: pymupdf.Document,
    page_number: int,
    source_sha256: str,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    page = doc[page_number - 1]
    page_dict = page.get_text("dict")
    rules = _horizontal_rules(page)
    has_images = len(page.get_images(full=False)) > 0

    raw_lines: list[dict[str, Any]] = []
    orig_idx = 0
    for b_idx, block in enumerate(page_dict.get("blocks", [])):
        if block.get("type", 0) != 0:
            continue
        for l_idx, line in enumerate(block.get("lines", [])):
            spans_out: list[dict[str, Any]] = []
            parts: list[str] = []
            for sp in line.get("spans", []):
                t = sp.get("text", "")
                parts.append(t)
                font = sp.get("font", "")
                spans_out.append({
                    "text": t,
                    "font": font,
                    "size": round(float(sp.get("size", 0.0)), 2),
                    "color": _color_hex(int(sp.get("color", 0))),
                    "bold": "Bold" in font,
                    "italic": "Italic" in font or "Oblique" in font,
                })
            raw_text = "".join(parts)
            bbox = [round(float(v), 2) for v in line.get("bbox", [0, 0, 0, 0])]
            x0, y0, x1, y1 = bbox
            height = max(y1 - y0, 1.0)
            width = max(x1 - x0, 1.0)
            strike = any(
                y0 + 0.34 * height <= ry <= y0 + 0.68 * height
                and (min(x1, rx1) - max(x0, rx0)) >= 0.6 * width
                for rx0, rx1, ry in rules
            )
            underline = any(
                y1 - 1.5 <= ry <= y1 + 3.0
                and (min(x1, rx1) - max(x0, rx0)) >= 0.6 * width
                for rx0, rx1, ry in rules
            )
            raw_lines.append({
                "block_index": b_idx,
                "line_index": l_idx,
                "original_order": orig_idx,
                "bbox": bbox,
                "raw_text": raw_text,
                "spans": spans_out,
                "strike_candidate": strike,
                "underline_candidate": underline,
            })
            orig_idx += 1

    # Visual reading order: sort by vertical band (3pt tolerance) then x0
    visual_sorted = sorted(raw_lines, key=lambda item: (round(item["bbox"][1] / 3.0), item["bbox"][0]))
    # Detect potential multi-column / side-by-side layout ambiguity
    has_left = any(item["bbox"][0] < 240.0 for item in raw_lines)
    has_right = any(item["bbox"][0] > 300.0 for item in raw_lines)
    multicolumn_hint = has_left and has_right

    records: list[dict[str, Any]] = []
    for v_idx, item in enumerate(visual_sorted):
        raw_text = item["raw_text"]
        if not raw_text.strip():
            continue
        kind, reasons, ambiguities = classify_line(
            raw_text=raw_text,
            bbox=item["bbox"],
            spans=item["spans"],
            strike_candidate=item["strike_candidate"],
            underline_candidate=item["underline_candidate"],
        )
        if multicolumn_hint and item["bbox"][0] > 300.0 and "possible_table_or_side_label" not in ambiguities:
            ambiguities.append("multicolumn_or_table_layout")
        rec_seed = f"{source_sha256}:{EXTRACTOR_VERSION}:p{page_number}:b{item['block_index']}:l{item['line_index']}"
        rec_id = hashlib.sha256(rec_seed.encode("utf-8")).hexdigest()[:24]
        records.append({
            "schema_version": SCHEMA_VERSION,
            "extractor_version": EXTRACTOR_VERSION,
            "id": rec_id,
            "source_sha256": source_sha256,
            "page": page_number,
            "block_index": item["block_index"],
            "line_index": item["line_index"],
            "original_order": item["original_order"],
            "visual_order": v_idx,
            "bbox": item["bbox"],
            "raw_text": raw_text,
            "hyphenated_end": raw_text.rstrip().endswith("-") and not raw_text.rstrip().endswith("–"),
            "classification": kind,
            "classification_reasons": reasons,
            "ambiguity_flags": ambiguities,
            "legislative_signals": _detect_signals(raw_text),
            "graphics_hints": {
                "strike_candidate": item["strike_candidate"],
                "underline_candidate": item["underline_candidate"],
            },
            "spans": item["spans"],
            "validation_status": "unverified_against_official_sources",
        })

    page_meta = {
        "page": page_number,
        "records_count": len(records),
        "has_images": has_images,
        "is_empty_text": len(records) == 0,
        "horizontal_rules_count": len(rules),
    }
    return records, page_meta


def _atomic_write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8", newline="\n") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
        fh.flush()
        os.fsync(fh.fileno())
    for attempt in range(6):
        try:
            os.replace(tmp, path)
            return
        except PermissionError:
            if attempt == 5:
                raise
            time.sleep(0.1 * 2**attempt)


def _append_jsonl_atomic(path: Path, new_records: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8", newline="\n") as fh:
        for rec in new_records:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
        fh.flush()
        os.fsync(fh.fileno())


def _recover_jsonl(path: Path) -> set[str]:
    """Valida records.jsonl na retomada, trunca linha parcial final e retorna IDs existentes."""
    if not path.exists():
        return set()
    existing_ids: set[str] = set()
    valid_bytes = 0
    with path.open("rb") as fh:
        while True:
            line = fh.readline()
            if not line:
                break
            try:
                rec = json.loads(line.decode("utf-8"))
                if "id" in rec:
                    existing_ids.add(rec["id"])
                valid_bytes += len(line)
            except (UnicodeDecodeError, json.JSONDecodeError):
                # Trunca qualquer escrita parcial no final do arquivo
                break
    if valid_bytes < path.stat().st_size:
        with path.open("r+b") as fh:
            fh.truncate(valid_bytes)
            fh.flush()
            os.fsync(fh.fileno())
    return existing_ids


def run_extraction(config: RunConfig) -> dict[str, Any]:
    if not config.source.exists():
        raise FileNotFoundError(f"Arquivo PDF não encontrado: {config.source}")

    t_start = time.perf_counter()
    source_sha = compute_sha256(config.source)
    if config.verify_sha and source_sha != EXPECTED_SHA256:
        raise ValueError(f"SHA-256 divergente: {source_sha} != {EXPECTED_SHA256}")

    config.out_dir.mkdir(parents=True, exist_ok=True)
    records_path = config.out_dir / "records.jsonl"
    checkpoint_path = config.out_dir / "checkpoint.json"
    manifest_path = config.out_dir / "manifest.json"
    errors_path = config.out_dir / "errors.jsonl"

    completed_pages: set[int] = set()
    batches_history: list[dict[str, Any]] = []
    existing_ids: set[str] = set()
    if config.resume and checkpoint_path.exists():
        cp = json.loads(checkpoint_path.read_text(encoding="utf-8"))
        if cp.get("source_sha256") != source_sha:
            raise ValueError("Checkpoint pertence a outro SHA-256 de origem.")
        if cp.get("extractor_version") != EXTRACTOR_VERSION or cp.get("schema_version") != SCHEMA_VERSION:
            raise ValueError("Checkpoint incompatível com a versão do extrator ou esquema.")
        completed_pages = set(cp.get("completed_pages", []))
        batches_history = list(cp.get("batches", []))
        existing_ids = _recover_jsonl(records_path)
    elif not config.resume and records_path.exists():
        records_path.unlink()

    pending_pages = [p for p in config.pages if p not in completed_pages]
    proc = psutil.Process(os.getpid())
    peak_rss_mib = proc.memory_info().rss / (1024 * 1024)
    batches_executed = 0
    interrupted = False

    with pymupdf.open(config.source) as doc:
        for i in range(0, len(pending_pages), config.batch_size):
            if config.stop_after_batches is not None and batches_executed >= config.stop_after_batches:
                interrupted = True
                break
            batch_pages = pending_pages[i : i + config.batch_size]
            batch_records: list[dict[str, Any]] = []
            page_metas: list[dict[str, Any]] = []
            for p in batch_pages:
                try:
                    recs, p_meta = extract_page_records(doc, p, source_sha)
                    for rec in recs:
                        if rec["id"] not in existing_ids:
                            batch_records.append(rec)
                            existing_ids.add(rec["id"])
                    page_metas.append(p_meta)
                    completed_pages.add(p)
                except Exception as exc:  # noqa: BLE001
                    _append_jsonl_atomic(errors_path, [{"page": p, "error": str(exc)}])
            _append_jsonl_atomic(records_path, batch_records)
            rss_mib = proc.memory_info().rss / (1024 * 1024)
            peak_rss_mib = max(peak_rss_mib, rss_mib)
            batches_executed += 1
            batches_history.append({
                "batch_index": len(batches_history) + 1,
                "pages": batch_pages,
                "records_written": len(batch_records),
                "empty_pages": [m["page"] for m in page_metas if m["is_empty_text"]],
            })
            _atomic_write_json(checkpoint_path, {
                "schema_version": SCHEMA_VERSION,
                "extractor_version": EXTRACTOR_VERSION,
                "source_sha256": source_sha,
                "completed_pages": sorted(completed_pages),
                "batches": batches_history,
            })

    elapsed_s = round(time.perf_counter() - t_start, 3)
    manifest = {
        "schema_version": SCHEMA_VERSION,
        "extractor_version": EXTRACTOR_VERSION,
        "source": str(config.source),
        "source_sha256": source_sha,
        "requested_pages_count": len(config.pages),
        "completed_pages_count": len(completed_pages),
        "interrupted": interrupted,
        "elapsed_seconds": elapsed_s,
        "peak_rss_mib": round(peak_rss_mib, 2),
        "records_file": str(records_path),
    }
    _atomic_write_json(manifest_path, manifest)
    return manifest


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Extrator legislativo determinístico (Fase D.2).")
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    parser.add_argument("--pages", type=str, required=True, help="Ex: 145-146,649,653-658")
    parser.add_argument("--batch-size", type=int, default=50)
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--no-verify-sha", action="store_true")
    parser.add_argument("--stop-after-batches", type=int, default=None)
    return parser


def main() -> None:
    args = build_parser().parse_args()
    with pymupdf.open(args.source) as doc:
        total_pages = len(doc)
    pages = parse_pages_spec(args.pages, max_pages=total_pages)
    cfg = RunConfig(
        source=args.source,
        out_dir=args.out_dir,
        pages=pages,
        batch_size=args.batch_size,
        resume=args.resume,
        verify_sha=not args.no_verify_sha,
        stop_after_batches=args.stop_after_batches,
    )
    manifest = run_extraction(cfg)
    print(json.dumps(manifest, ensure_ascii=False))


if __name__ == "__main__":
    main()
