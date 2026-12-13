"""Renderiza somente páginas que a D.5 registrou sem texto."""
import argparse
import hashlib
from collections import defaultdict
from pathlib import Path

import pymupdf

from extractor import EXPECTED_SHA256, compute_sha256
from separator import _write_json
from verify_run import require, rows


def inspect(source, inventory, output):
    require(compute_sha256(source) == EXPECTED_SHA256, "PDF de origem divergente")
    pages = [row["page"] for row in rows(inventory) if row["status"] == "empty"]
    require(pages and len(pages) == len(set(pages)), "Inventário inválido")
    renders = output / "miniaturas"
    renders.mkdir(parents=True, exist_ok=False)
    groups = defaultdict(list)
    with pymupdf.open(source) as doc:
        for number in pages:
            page = doc[number - 1]
            # 300 px de largura bastam para distinguir os padrões no mosaico.
            scale = 300 / page.rect.width
            pix = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale),
                                  colorspace=pymupdf.csGRAY, alpha=False)
            pixels = pix.samples
            signature = hashlib.sha256(f"{pix.width}:{pix.height}:".encode() + pixels).hexdigest()
            white = all(value == 255 for value in pixels)
            group = groups[signature]
            group.append(dict(page=number, white_raster=white,
                              image_objects=len(page.get_image_info()),
                              text_chars=len(page.get_text().strip())))
            if len(group) == 1 and not white:
                pix.save(renders / f"{number}.png")
    _write_json(output / "pagina-grupos.json", [
        dict(representative=group[0]["page"], render_sha256=key, pages=group)
        for key, group in groups.items()
    ])
    print(f"{len(pages)} páginas, {len(groups)} rasters distintos")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("inventory", type=Path)
    cli.add_argument("output", type=Path)
    opts = cli.parse_args()
    inspect(opts.source, opts.inventory, opts.output)

