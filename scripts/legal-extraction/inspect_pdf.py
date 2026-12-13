"""Diagnóstico D.1. Páginas físicas a partir de 1. Sem OCR ou reconhecimento por IA."""
from collections import Counter
from pathlib import Path
import hashlib
import json
import re
import time

import psutil
import pymupdf as pdf

SOURCE = Path("minha-pasta/vade mecum base.pdf")
OUT = Path("data/legal-extraction")
SHA = "a0b79af9ad4cb0ae09103164ffc606223524a956c48e7eb16cb56ed344a0f705"


def verify():
    with SOURCE.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != SHA:
            raise ValueError("Fonte diferente da edição examinada")


def save(name, data):
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf8")


def lines_of(page):
    return [line for block in page.get_text("dict", flags=pdf.TEXTFLAGS_TEXT)["blocks"]
            for line in block.get("lines", [])]


def text(line):
    return "".join(span["text"] for span in line["spans"])


def horizontal(page):
    for drawing in page.get_drawings():
        for op in drawing["items"]:
            if op[0] == "l":
                a, b = op[1:3]
                if abs(a.y-b.y) < 0.6 and abs(a.x-b.x) > 6:
                    yield min(a.x,b.x), max(a.x,b.x), (a.y+b.y)/2
            elif op[0] == "re" and op[1].height < 2 and op[1].width > 6:
                r = op[1]
                yield r.x0, r.x1, (r.y0+r.y1)/2


def examine(page):
    lines = lines_of(page)
    raw = "\n".join(map(text, lines))
    spans = [s for line in lines for s in line["spans"] if s["text"].strip()]
    strokes = list(horizontal(page))
    hits = Counter()
    for s in spans:
        x, y, right, bottom = s["bbox"]
        for left, end, height in strokes:
            if min(right, end) - max(x, left) < 0.6 * (right-x):
                continue
            position = (height-y)/max(bottom-y, 0.01)
            if 0.34 <= position <= 0.68:
                hits["middle"] += 1
            if 0.78 <= position <= 1.1:
                hits["base"] += 1
    images = page.get_image_info()
    return dict(chars=len(raw), images=len(images),
                full_image=any((pdf.Rect(i["bbox"]) & page.rect).get_area() > page.rect.get_area()*.7 for i in images),
                links=Counter(link["kind"] for link in page.get_links()),
                annotations=Counter(a.type[1] for a in page.annots()),
                fonts=sorted(set(s["font"] for s in spans)),
                colors=sorted(set(s["color"] for s in spans)),
                sizes=sorted(set(round(s["size"],2) for s in spans)),
                flags=Counter(s["char_flags"] for s in spans),
                horizontal=len(strokes), hits=hits,
                inverted=sum(b["bbox"][1]<a["bbox"][1]-12 for a,b in zip(lines,lines[1:])),
                repeated=len(spans)-len(set((s["text"],s["bbox"]) for s in spans)),
                vertical=sum(l["dir"][0]<.9 for l in lines),
                signals=[key for key, pattern in PATTERNS.items() if re.search(pattern,raw,re.I)])


PATTERNS = {
    "replacement": r"\ufffd", "ligature": r"[\ufb00-\ufb06]", "soft": r"\xad",
    "split": r"\w-\s*\n\w", "spacing": r"\w {2,}\w", "section": "§",
    "article": r"(?m)^Art\. \d", "suffix": r"Art\. [\d.]+[º°]?-[A-Z]",
    "roman": r"(?m)^[IVXLCDM]+ [–-]", "letter": r"(?m)^[a-z]\)",
    "item": r"(?m)^\d+\.\s", "single": "parágrafo único", "annex": "anexo",
    "repeal": "revogad", "veto": "vetad", "added": "acrescid|incluído",
    "previous": "redação anterior", "future": "passará a vigorar|entrará em vigor",
    "effect": "produ[çz].{0,10}efeitos", "change": "redação determinada",
    "entry": "entra em vigor", "line": "riscad|tachad", "table":"tabela",
}


def main():
    verify()
    proc = psutil.Process()
    with pdf.open(SOURCE) as doc:
        toc = doc.get_toc()
        total = len(doc)
        save("bookmarks.json", toc)
        fixed = set(range(1,24)) | {40,58,89,100,127,141,144,145,146,147,148,149,
                374,375,438,439,500,577,634,648,649,650,651,652,653,654,670,684,685,686,
                9625,9626,9627,9663,9664,9668,9689,30404,30470,30471,30472,30507,
                total-2,total-1,total}
        grid = list(range(100,total+1,100))
        sample = sorted(fixed | set(grid) | {p+i for _,_,p in toc[::10] for i in (-1,0,1)
                                            if 1<=p+i<=total})
        report = dict(sha256=SHA, size=SOURCE.stat().st_size, pages=total,
                      metadata=doc.metadata, repaired=doc.is_repaired, password=doc.needs_pass,
                      permissions=doc.permissions, bookmarks=len(toc), sample=sample, errors={})
        start = time.perf_counter()
        chars = volume = 0
        for n in grid:
            raw = doc[n-1].get_text()
            chars += len(raw)
            volume += len(raw.encode())
        report["benchmark"] = dict(pages=len(grid),seconds=time.perf_counter()-start,
                                   chars=chars,utf8=volume,rss=proc.memory_info().rss)
        start = time.perf_counter()
        rows = {}
        for n in sample:
            try:
                rows[n] = examine(doc[n-1])
            except Exception as exc:
                report["errors"][n] = repr(exc)
        report["detail_seconds"] = time.perf_counter()-start
        report["peak_bytes"] = getattr(proc.memory_info(),"peak_wset",None)
        report["warnings"] = pdf.TOOLS.mupdf_warnings()
        save("metrics.json",rows)
        save("report.json",report)
        print(len(rows),report["benchmark"],report["detail_seconds"],report["peak_bytes"],
              len(report["errors"]),len(report["warnings"]))
    verify()


if __name__ == "__main__":
    main()
