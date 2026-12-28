from pathlib import Path
import shutil, subprocess
root = Path(subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], text=True).strip())
source = Path(__file__).resolve().parent / 'git-hooks' / 'pre-commit'
target_path = Path(subprocess.check_output(['git', 'rev-parse', '--git-path', 'hooks/pre-commit'], text=True).strip())
target = target_path if target_path.is_absolute() else Path.cwd() / target_path
target.parent.mkdir(parents=True, exist_ok=True)
previous_hook = b'#!/bin/sh\nset -e\nrepo_root=$(git rev-parse --show-toplevel)\nnode "$repo_root/mydocs/astro-blog/tools/date-new-posts.mjs"\n'
if target.exists():
    existing = target.read_bytes().replace(b'\r\n', b'\n')
    if existing.rstrip(b'\n') not in (source.read_bytes().replace(b'\r\n', b'\n').rstrip(b'\n'), previous_hook.rstrip(b'\n')):
        raise SystemExit(f'Refusing to overwrite existing hook: {target}')
shutil.copy2(source, target)
print(f'Installed Git pre-commit hook: {target.resolve()}')
