"""Recortes calibrados manualmente. Não generalizar para outras páginas."""
import json
import re

from inspect_pdf import OUT, SHA, SOURCE, horizontal, lines_of, pdf, save, text, verify

# physical page, top, bottom, left limit for body, heading prefix (when present)
WINDOWS = [
    (145, 100, 711, 80, "Constituição da República"),
    (146, 70, 193, 80, None),
    (649, 165, 715, 80, "Decreto-lei n."),
    (658, 310, 450, 80, None),
    (658, 490, 712, 81, "DECRETO N."),
]
PATTERN = re.compile(r"^(?:(Art\. [\d.]+º?(?:-[A-Z]+)?)|(§ \d+\.º|Parágrafo único\.)|([IVXLCDM]+) [–-])")


def extract(doc):
    rows, excluded = [], []
    norm = article = None
    for number, top, bottom, margin, prefix in WINDOWS:
        page = doc[number-1]
        rules = list(horizontal(page))
        current = None
        for line in sorted(lines_of(page), key=lambda l: (l["bbox"][1], l["bbox"][0])):
            x, y, right, end = line["bbox"]
            if not top <= y < bottom:
                continue
            value = text(line)
            match = PATTERN.match(value)
            if prefix and value.startswith(prefix):
                kind = "heading"
                norm = f"p{number}-y{int(y)}"
                article = None
            elif x <= margin and match and "Bold" in line["spans"][0]["font"]:
                kind = ("article", "paragraph", "inciso")[match.lastindex-1]
                if kind == "article":
                    article = match.group(1)
            elif x <= margin and current and y-current["lines"][-1]["box"][1] < 18 and current["kind"] != "heading" and not value.startswith("•"):
                kind = "continuation"
            else:
                excluded.append({"page": number, "box": line["bbox"], "reason": "outside_pattern_review"})
                current = None
                continue
            if kind != "continuation":
                current = {"page":number, "source_heading":norm, "article":article,
                           "kind":kind, "lines":[]}
                rows.append(current)
            strike = any(y+.34*(end-y) <= h <= y+.68*(end-y) and
                         min(right,b)-max(x,a) >= .6*(right-x) for a,b,h in rules)
            current["lines"].append({"box":line["bbox"], "raw":value,
                                    "strike_candidate":strike})
    return {"sha256":SHA, "status":"unverified_partial", "windows":WINDOWS,
            "records":rows, "review":excluded}


def main():
    verify()
    with pdf.open(SOURCE) as doc:
        result = extract(doc)
        rows = result["records"]
        counts = [sum(r["kind"] == k for r in rows)
                  for k in ("heading", "article", "inciso", "paragraph")]
        if counts != [3, 5, 5, 9]:
            raise ValueError(counts)
        md = ["# Recortes experimentais sem validação oficial", SHA,
              "Amostras parciais. Chamadas de notas mantidas no cabeçalho."]
        for row in rows:
            md.append("## Página {} · {}".format(row["page"], {
                "heading":"Cabeçalho","article":"Artigo","inciso":"Inciso",
                "paragraph":"Parágrafo"}[row["kind"]]))
            md.append("  \n".join(l["raw"] for l in row["lines"]))
        save("sample.json", result)
        path = OUT/"sample.md"
        path.write_text("\n\n".join(md)+"\n", encoding="utf8")
        stored = json.loads((OUT/"sample.json").read_text(encoding="utf8"))
        markdown = path.read_text(encoding="utf8")
        for record in stored["records"]:
            original = lines_of(doc[record["page"]-1])
            for fragment in record["lines"]:
                if fragment["raw"] not in markdown or not any(
                    fragment["raw"] == text(l) and fragment["box"] == list(l["bbox"])
                    for l in original):
                    raise ValueError(fragment["box"])
        print(counts, len(result["review"]), "OK")
    verify()


if __name__ == "__main__":
    main()
