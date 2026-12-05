from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parent
with tempfile.TemporaryDirectory(prefix="wayne-blog-") as tmp:
    old = Path(tmp) / "old"
    new = Path(tmp) / "new"
    for config, dest in (("mkdocs.yml", old), ("mkdocs-new.yml", new)):
        subprocess.run([sys.executable, "-m", "mkdocs", "build", "-f", str(root / config), "-d", str(dest)], check=True)
    wallpapers = root / "wallpapers"
    if wallpapers.is_dir():
        allowed = {".jpg", ".jpeg", ".png", ".webp", ".avif"}
        destination = new / "wallpapers"
        destination.mkdir(exist_ok=True)
        for image in wallpapers.rglob("*"):
            if image.is_file() and image.suffix.lower() in allowed:
                relative = image.relative_to(wallpapers)
                target = destination / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(image, target)
    shutil.copytree(old, new / "old")
    output = root / "_preview"
    if output.exists():
        shutil.rmtree(output)
    shutil.copytree(new, output)
print("Built both versions in", output)
