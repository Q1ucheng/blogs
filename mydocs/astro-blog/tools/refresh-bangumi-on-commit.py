"""Refresh a clean, indexed Bangumi snapshot during Git commits."""
from pathlib import Path
import subprocess
import sys

root = Path(subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], text=True).strip())
relative = 'mydocs/astro-blog/src/data/bangumi-snapshot.json'
target = root / relative
indexed = subprocess.run(['git', 'rev-parse', '--verify', ':' + relative], cwd=root, capture_output=True, text=True)
if indexed.returncode or not target.is_file():
    print('Bangumi: snapshot is not in this commit; skipping automatic refresh.')
    raise SystemExit(0)
working = subprocess.check_output(['git', 'hash-object', '--path=' + relative, '--', str(target)], cwd=root, text=True).strip()
if working != indexed.stdout.strip():
    print('Bangumi: snapshot has unstaged changes; skipping automatic refresh to preserve them.', file=sys.stderr)
    raise SystemExit(0)
script = root / 'mydocs/astro-blog/tools/refresh-bangumi.py'
try:
    subprocess.run([sys.executable, str(script)], cwd=root, check=True)
except (subprocess.CalledProcessError, OSError) as error:
    print(f'Bangumi: refresh failed; keeping the previous snapshot ({error}).', file=sys.stderr)
    raise SystemExit(0)
subprocess.run(['git', 'add', '--', relative], cwd=root, check=True)
print('Bangumi: refreshed snapshot included in this commit.')
