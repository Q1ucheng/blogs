from pathlib import Path
import shutil, subprocess
root = Path(subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], text=True).strip())
source = Path(__file__).resolve().parent / 'git-hooks' / 'pre-commit'
target_path = Path(subprocess.check_output(['git', 'rev-parse', '--git-path', 'hooks/pre-commit'], text=True).strip())
target = target_path if target_path.is_absolute() else Path.cwd() / target_path
target.parent.mkdir(parents=True, exist_ok=True)
if target.exists() and target.read_bytes() != source.read_bytes():
    raise SystemExit(f'Refusing to overwrite existing hook: {target}')
shutil.copy2(source, target)
print(f'Installed Git pre-commit hook: {target.resolve()}')
