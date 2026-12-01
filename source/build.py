"""Inline src/core.css + src/core.js into each panel page -> dist/*.html and ../apps/*.html (the files that get published)."""
from pathlib import Path
root = Path(__file__).parent
css = (root / "src/core.css").read_text(encoding="utf-8")
js = (root / "src/core.js").read_text(encoding="utf-8")
maker = (root / "src/maker.js").read_text(encoding="utf-8")
for name in ["hiring", "roast", "gap"]:
    page = (root / f"src/{name}.html").read_text(encoding="utf-8")
    assert "/*@CORE_CSS*/" in page and "//@CORE_JS" in page, name
    out = page.replace("/*@CORE_CSS*/", css).replace("//@CORE_JS", js).replace("//@MAKER_JS", maker)
    for d in (root / "dist", root.parent / "apps"):
        d.mkdir(exist_ok=True)
        (d / f"{name}.html").write_text(out, encoding="utf-8")
    print("built", name, len(out), "bytes")
