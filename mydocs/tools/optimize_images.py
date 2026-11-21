"""Optimize raster images used by the blog.

* Downscales PNG/JPG images wider than MAX_WIDTH (keeps aspect ratio).
* Re-encodes them as WebP when that produces a smaller file.
* Rewrites every Markdown/HTML reference in ``docs`` to the new file name.

Usage:
    python tools/optimize_images.py --dry-run   # show what would change
    python tools/optimize_images.py --apply     # actually rewrite files
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path

from PIL import Image

DOCS = Path(__file__).resolve().parent.parent / "docs"
MAX_WIDTH = 1600
QUALITY = 85
RASTER = {".png", ".jpg", ".jpeg"}


def iter_images() -> list[Path]:
    out = []
    for path in DOCS.rglob("*"):
        if path.suffix.lower() in RASTER and path.is_file():
            out.append(path)
    return sorted(out)


def convert(path: Path, apply: bool) -> tuple[int, int, Path] | None:
    """Return (old_size, new_size, new_path) or None when nothing is gained."""
    target = path.with_suffix(".webp")
    old = path.stat().st_size
    with Image.open(path) as im:
        im.load()
        width, height = im.size
        if width > MAX_WIDTH:
            im = im.resize((MAX_WIDTH, round(height * MAX_WIDTH / width)), Image.LANCZOS)
        has_alpha = im.mode in ("RGBA", "LA", "P") and (
            "transparency" in im.info or im.mode in ("RGBA", "LA")
        )
        if has_alpha:
            im = im.convert("RGBA")
        else:
            im = im.convert("RGB")
        tmp = target.with_suffix(".webp.tmp")
        im.save(tmp, "WEBP", quality=QUALITY, method=5)
    new = tmp.stat().st_size
    if new >= old:
        tmp.unlink()
        return None
    if apply:
        os.replace(tmp, target)
        path.unlink()
    else:
        tmp.unlink()
    return old, new, target


def rewrite_references(mapping: dict[Path, Path], apply: bool) -> int:
    changed = 0
    pattern = re.compile(
        r"""(?P<prefix>!\[[^\]]*\]\(\s*|(?:\bsrc|href)\s*=\s*["'])"""
        r"""(?P<url>[^"')\s]+\.(?:png|jpe?g))(?P<suffix>)""",
        re.IGNORECASE,
    )
    for md in sorted(DOCS.rglob("*.md")):
        text = md.read_text(encoding="utf-8")
        lines = text.splitlines(keepends=True)
        dirty = False
        for i, line in enumerate(lines):
            def repl(m: re.Match) -> str:
                url = m.group("url")
                if url.startswith(("http://", "https://", "data:")) or url.startswith("/"):
                    return m.group(0)
                resolved = (md.parent / url).resolve()
                new_path = mapping.get(resolved)
                if new_path is None:
                    return m.group(0)
                nonlocal dirty
                dirty = True
                new_url = url[: -len(Path(url).suffix)] + new_path.suffix
                return m.group("prefix") + new_url + m.group("suffix")

            lines[i] = pattern.sub(repl, line)
        if dirty:
            changed += 1
            if apply:
                md.write_text("".join(lines), encoding="utf-8")
            print(f"  refs updated: {md.relative_to(DOCS.parent)}")
    return changed


def main() -> int:
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--dry-run", action="store_true")
    group.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    apply = args.apply

    mapping: dict[Path, Path] = {}
    before = after = 0
    converted = 0
    for path in iter_images():
        result = convert(path, apply)
        if result is None:
            continue
        old, new, target = result
        mapping[path.resolve()] = target
        before += old
        after += new
        converted += 1
        print(
            f"  {old / 1024:7.0f} KB -> {new / 1024:6.0f} KB  "
            f"{path.relative_to(DOCS.parent)}"
        )

    refs = rewrite_references(mapping, apply)
    mode = "APPLIED" if apply else "DRY RUN"
    print(
        f"\n[{mode}] {converted} images, {before / 1048576:.1f} MB -> "
        f"{after / 1048576:.1f} MB ({100 * (1 - after / max(before, 1)):.0f}% smaller), "
        f"{refs} markdown files touched"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
