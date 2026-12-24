#!/usr/bin/env python3
"""Stage the split build or roll back to the exact r587 Pages layout. Never deploys."""
import argparse, fnmatch, hashlib, json, re, shutil, subprocess
from pathlib import Path

R587 = '0395d3715525b6198915d9a8f4328f65b1d1f369'

def git(repo, *args):
    return subprocess.check_output(['git', '-C', str(repo), *args])

def legacy_files(repo):
    tree = {}
    for item in git(repo, 'ls-tree', '-z', R587).split(b'\0'):
        if not item:
            continue
        meta, name = item.split(b'\t', 1)
        mode, kind, oid = meta.decode().split()
        if mode == '100644' and kind == 'blob':
            tree[name.decode()] = oid
    names = sorted(tree)
    out = {}
    def collect(pattern):
        for n in names:
            if fnmatch.fnmatchcase(n, pattern):
                out[n.split('-', 1)[1]] = tree[n]
    collect('[0-9]*-release-*.html')
    assert max(out) == 'release-587.html', 'Unrecognized canonical legacy release'
    out['index.html'] = out['release-587.html']
    index = git(repo, 'cat-file', 'blob', out['index.html'])
    script, = re.findall(rb'src="[.]/(index-[A-Za-z0-9_-]+[.]js)"', index)
    css, = re.findall(rb'href="[.]/(index-[A-Za-z0-9_-]+[.]css)"', index)
    for n in (script.decode(), css.decode()):
        collect('[0-9]*-' + n)
        assert n in out
    bundle = git(repo, 'cat-file', 'blob', out[script.decode()])
    for asset in sorted(set(re.findall(rb'[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.zip', bundle))):
        collect('[0-9]*-' + asset.decode())
    collect('[0-9]*-shard-*.zip')
    collect('[0-9]*-searchmeta.zip')
    assert script.decode() == 'index-ae32fb1e.js' and css.decode() == 'index-DTIAA9ND.css'
    assert any(fnmatch.fnmatchcase(n, 'lksy10-*.zip') for n in out)
    return out

def verify_split(dist):
    manifest = json.loads((dist / 'asset-versions.json').read_bytes())
    cards = json.loads((dist / 'catalog.json').read_bytes())
    assert cards and len({c['id'] for c in cards}) == len(cards) and all(c['available'] for c in cards)
    for rel, digest in manifest.items():
        p = dist / rel
        assert p.is_relative_to(dist) and not Path(rel).is_absolute() and '..' not in Path(rel).parts
        assert not p.is_symlink() and hashlib.sha256(p.read_bytes()).hexdigest()[:20] == digest, rel
    html = (dist / 'index.html').read_bytes()
    shell = set(n.decode() for n in re.findall(rb'(?:src|href)="\./(index-[A-Za-z0-9_-]+\.(?:js|css))"', html))
    assert len(shell) == 2 and 'index-ae32fb1e.js' not in shell
    allowed = set(manifest) | shell | {'index.html', 'asset-versions.json'}
    actual = {p.relative_to(dist).as_posix() for p in dist.rglob('*') if p.is_file() or p.is_symlink()}
    assert actual == allowed, (actual - allowed, allowed - actual)
    assert all(not (dist / p).is_symlink() for p in allowed)
    index = json.loads((dist / 'search/index.json').read_bytes())
    assert sum(map(len, index['postingsBounds'].values())) == len(list((dist / 'search' / 'postings').glob('*.json.gz')))
    return allowed

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=['split', 'rollback-r587'])
    parser.add_argument('--repo', type=Path, default=Path('.'))
    parser.add_argument('--dist', type=Path, default=Path('dist'))
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    if args.output.exists():
        parser.error('Output must be a new directory; existing builds are never overwritten')
    mapping = legacy_files(args.repo)
    allowed = verify_split(args.dist) if args.mode == 'split' else set()
    assert set(mapping) & allowed == ({'index.html'} if allowed else set()), 'Legacy/split path collision'
    args.output.mkdir(parents=True)
    # Only files deployed by the winning r587 workflow are carried forward, not the old repository root.
    for rel, oid in mapping.items():
        if rel != 'index.html' or args.mode == 'rollback-r587':
            (args.output / rel).write_bytes(git(args.repo, 'cat-file', 'blob', oid))
    for rel in sorted(allowed):
        dest = args.output / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(args.dist / rel, dest)
    print(json.dumps({'mode': args.mode, 'rollbackSource': R587, 'legacyPaths': len(mapping), 'splitPaths':len(allowed), 'outputFiles': sum(1 for p in args.output.rglob('*') if p.is_file())}))

if __name__ == '__main__':
    main()
