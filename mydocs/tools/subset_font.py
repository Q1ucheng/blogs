"""Build a project-wide subset of the LXGW WenKai webfont.

The blog only uses ~1,400 distinct characters, while the CDN webfont is split
into 97 chunks of ~58 KB each; a single page easily pulls 1 MB of them. This
script downloads the upstream font once (into the system temp directory, not
into the repository), extracts every character that actually appears in
``docs`` and writes one small ``woff2`` per weight to ``docs/fonts``.

Re-run it after adding notes that contain new characters:

    python tools/subset_font.py
"""

from __future__ import annotations

import sys
import tempfile
import urllib.request
from pathlib import Path

from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
OUT = DOCS / "fonts"
CACHE = Path(tempfile.gettempdir()) / "lxgw-wenkai-cache"

VERSION = "v1.530"
# Newer releases ship Light / Regular / Medium instead of a true Bold; Medium is
# used as the 700 face, which keeps headings crisp without a third file.
FONTS = {
    "regular": f"https://github.com/lxgw/LxgwWenKai/releases/download/{VERSION}/LXGWWenKai-Regular.ttf",
    "bold": f"https://github.com/lxgw/LxgwWenKai/releases/download/{VERSION}/LXGWWenKai-Medium.ttf",
}
LICENSE_URL = "https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/OFL.txt"

# Always keep the full printable ASCII range plus the punctuation that shows up
# in Chinese prose, so a missing character never breaks a line.
EXTRA_CHARS = "".join(chr(c) for c in range(0x20, 0x7F))
EXTRA_CHARS += "　、。〈〉《》「」『』【】〔〕・ー–—…‘’“”·×÷±≈≠≤≥→∞√∑∏∫°′″←↑→↓↔⇒⇔∈∉⊂⊃∪∩∀∃¬∧∨"
EXTRA_CHARS += "①②③④⑤⑥⑦⑧⑨⑩❶❷❸❹❺❻❼❽❾❿"


def collect_chars() -> str:
    chars: set[str] = set(EXTRA_CHARS)
    for pattern in ("**/*.md", "**/*.html", "**/*.yml"):
        base = DOCS if pattern != "**/*.yml" else ROOT
        for path in base.glob(pattern):
            try:
                chars.update(path.read_text(encoding="utf-8"))
            except (UnicodeDecodeError, OSError):
                continue
    for name in ("mkdocs.yml",):
        try:
            chars.update((ROOT / name).read_text(encoding="utf-8"))
        except OSError:
            pass
    chars.update(
        "Wayne's blogs Notebook CS61A CS106B STM32 Research Home Blog Note "
        "MkDocs Material GitHub Python scheme".split(" ")
    )
    chars = {c for c in chars if c.strip() or c == " "}
    return "".join(sorted(chars))


def download(name: str, url: str) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    target = CACHE / f"{VERSION}-{name}-{url.rsplit('/', 1)[-1]}"
    if target.exists() and target.stat().st_size > 1_000_000:
        return target
    print(f"downloading {name} -> {target}")
    with urllib.request.urlopen(url, timeout=180) as response, open(target, "wb") as fh:
        fh.write(response.read())
    return target


def build(weight: str, source: Path, text: str) -> Path:
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / f"lxgw-wenkai-{weight}.woff2"
    options = subset.Options()
    options.flavor = "woff2"
    options.desubroutinize = True
    options.hinting = False
    options.layout_features = ["kern", "liga", "vert", "vrt2"]
    options.name_IDs = ["*"]
    font = subset.load_font(str(source), options)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    subset.save_font(font, str(target), options)
    font.close()
    return target


def main() -> int:
    text = collect_chars()
    print(f"{len(text)} distinct characters")
    for weight, url in FONTS.items():
        source = download(weight, url)
        target = build(weight, source, text)
        print(f"  {target.relative_to(ROOT)}: {target.stat().st_size / 1024:.0f} KB")

    # The font is licensed under the SIL Open Font License; keep the notice next
    # to the subset so the license travels with the site.
    licence = OUT / "OFL.txt"
    if not licence.exists():
        try:
            with urllib.request.urlopen(LICENSE_URL, timeout=60) as response:
                licence.write_bytes(response.read())
            print(f"  {licence.relative_to(ROOT)}")
        except Exception as exc:  # pragma: no cover
            print(f"  could not download the OFL license: {exc}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
