from pathlib import Path
import io, shutil, subprocess, tarfile, tempfile

root = Path(__file__).resolve().parent
repo = root.parent.parent
subprocess.run(['npm.cmd', 'run', 'build'], cwd=root, check=True)
subprocess.run(['git', 'fetch', 'origin', 'gh-pages'], cwd=repo, check=True)
with tempfile.TemporaryDirectory(prefix='wayne-astro-deploy-') as tmp:
    output = Path(tmp) / 'site'
    shutil.copytree(root / 'dist', output)
    old = subprocess.run(['git', 'archive', '--format=tar', 'origin/gh-pages', 'zensical'], cwd=repo, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if old.returncode == 0:
        with tarfile.open(fileobj=io.BytesIO(old.stdout)) as archive:
            archive.extractall(output, filter='data')
    elif b'did not match any files' not in old.stderr:
        raise RuntimeError('Could not preserve the existing Zensical site: ' + old.stderr.decode(errors='replace'))
    subprocess.run(['python', '-m', 'ghp_import', '-n', '-p', '-m', 'Deploy AstroPaper blog', str(output)], cwd=repo, check=True)
