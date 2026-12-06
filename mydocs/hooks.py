"""MkDocs hooks used by this blog.

* ``on_page_content`` – add ``loading``/``decoding``/``fetchpriority`` and
  intrinsic ``width``/``height`` to content images, so off-screen images are
  fetched lazily and the browser can reserve their space (no layout shift).

Pillow is optional: when it is missing the hook simply leaves images alone.
"""

from __future__ import annotations

import posixpath
import re
from pathlib import Path
from urllib.parse import unquote, urlparse

try:  # pragma: no cover - Pillow is available in the build environment
    from PIL import Image
except Exception:  # pragma: no cover
    Image = None  # type: ignore[assignment]

IMG_RE = re.compile(r"<img\b(?P<attrs>[^>]*?)(?P<slash>/?)\s*>", re.IGNORECASE)
SRC_RE = re.compile(r"""\bsrc\s*=\s*["'](?P<src>[^"']+)["']""", re.IGNORECASE)

_SIZE_CACHE: dict[str, tuple[int, int] | None] = {}


def _attr_present(attrs: str, name: str) -> bool:
    return re.search(rf"\b{name}\s*=", attrs, re.IGNORECASE) is not None


def _clean(src: str) -> str:
    return unquote(src.split("#", 1)[0].split("?", 1)[0])


def _image_size(path: Path) -> tuple[int, int] | None:
    key = str(path)
    if key in _SIZE_CACHE:
        return _SIZE_CACHE[key]
    size: tuple[int, int] | None = None
    if Image is not None:
        try:
            with Image.open(path) as im:
                size = im.size
        except Exception:
            size = None
    _SIZE_CACHE[key] = size
    return size


def _resolve(docs_dir: Path, page, src: str) -> Path | None:
    """Map an ``src`` found in the rendered HTML back to a file in ``docs``.

    MkDocs rewrites relative image URLs for directory URLs (a page at
    ``Note/CS61A/21.Scheme/`` gets ``../picture/x.webp``), so URLs are resolved
    against the *output* URL first and against the source file as a fallback.
    """
    if src.startswith(("data:", "//")) or urlparse(src).scheme:
        return None
    rel = _clean(src)
    if rel.startswith("/"):
        rel = rel.lstrip("/")
    base_url = getattr(page, "url", None) or ""
    candidates: list[Path] = []
    if base_url:
        candidates.append(docs_dir / posixpath.normpath(posixpath.join(base_url, rel)))
    src_path = getattr(getattr(page, "file", None), "abs_src_path", None)
    if src_path:
        candidates.append((Path(src_path).parent / rel).resolve())
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    return None


def on_page_content(html: str, page, config, files):  # noqa: ANN001
    docs_dir = Path(config["docs_dir"]) if config and config.get("docs_dir") else None
    if docs_dir is None:
        src_path = getattr(getattr(page, "file", None), "abs_src_path", None)
        if not src_path:
            return html
        docs_dir = Path(src_path).parent
    docs_dir = docs_dir.resolve()
    index = 0

    def repl(match: re.Match[str]) -> str:
        nonlocal index
        attrs = match.group("attrs").rstrip()
        slash = match.group("slash")
        src_match = SRC_RE.search(attrs)
        if not src_match:
            return match.group(0)
        src = src_match.group("src")
        if src.startswith(("data:", "//")) or urlparse(src).scheme:
            return match.group(0)

        extras: list[str] = []
        first = index == 0
        index += 1
        if not _attr_present(attrs, "decoding"):
            extras.append('decoding="async"')
        if not _attr_present(attrs, "loading"):
            extras.append('fetchpriority="high"' if first else 'loading="lazy"')
        if not (_attr_present(attrs, "width") and _attr_present(attrs, "height")):
            path = _resolve(docs_dir, page, src)
            size = _image_size(path) if path else None
            if size:
                extras.extend((f'width="{size[0]}"', f'height="{size[1]}"'))
        if not extras:
            return match.group(0)
        return f"<img {attrs} {' '.join(extras)}{slash}>"

    return IMG_RE.sub(repl, html)


def on_env(env, config, files):
    """Version custom assets by content so browsers fetch updates."""
    import hashlib
    docs = Path(config["docs_dir"])
    for name, relative in (("blog_css_version", "stylesheets/liquid-layout.css"),
                           ("blog_js_version", "javascripts/liquid-app.js"),
                           ("blog_liquid_version", "javascripts/liquid-init.js")):
        content = (docs / relative).read_bytes()
        if name == "blog_liquid_version":
            content += (docs / "javascripts/glass-config.js").read_bytes()
        env.globals[name] = hashlib.sha256(content).hexdigest()[:12]
    env.globals["blog_lite_version"] = hashlib.sha256((docs / "stylesheets/new-app.css").read_bytes() + (docs / "stylesheets/lite.css").read_bytes()).hexdigest()[:12]
    wallpaper_dir = docs.parent / "wallpapers"
    allowed = {".jpg", ".jpeg", ".png", ".webp", ".avif"}
    def images_in(directory):
        return sorted(p.name for p in directory.iterdir() if p.is_file() and p.suffix.lower() in allowed) if directory.is_dir() else []
    env.globals["wallpaper_files"] = {
        "dark": images_in(wallpaper_dir / "dark"),
        "light": images_in(wallpaper_dir / "light"),
        "common": images_in(wallpaper_dir),
    }
    return env
