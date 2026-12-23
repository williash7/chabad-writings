"""Compare every split search posting and page locator with the previous build."""
from bisect import bisect_left
from hashlib import sha256
from pathlib import Path
from collections import Counter
import argparse
import gzip
import json


def verify(before, after):
    prev, cur = (base / 'search' for base in (before, after))
    read = lambda file: json.loads(file.read_bytes())
    old, new = read(prev / 'index.json'), read(cur / 'index.json')
    assert old['pageChunkSize'] == new['pageChunkSize']
    tables = new['postingsBounds']
    assert sorted(tables) == old['shards']
    page_files = sorted(p.name for p in (prev / 'pages').glob('*.json'))
    assert page_files == sorted(p.name for p in (cur / 'pages').glob('*.json'))
    before_assets, after_assets = (read(base / 'asset-versions.json') for base in (before, after))
    external = lambda files: {name: v for name, v in files.items() if not name.startswith('search/')}
    assert external(before_assets) == external(after_assets)
    assets = [p for p in cur.rglob('*') if p.is_file()]
    assert {p.relative_to(after).as_posix() for p in assets} == {p for p in after_assets if p.startswith('search/')}
    assert all(sha256(p.read_bytes()).hexdigest()[:20] == after_assets[p.relative_to(after).as_posix()] for p in assets)
    page_count = sum(len(read(cur / 'pages' / name)) for name in page_files)
    for name in page_files:
        assert (prev / 'pages' / name).read_bytes() == (cur / 'pages' / name).read_bytes(), name
    c = Counter()
    old_sizes, raw_sizes, new_sizes = [], [], []
    for letter, ends in tables.items():
        orig = prev / f'{letter}.json'
        old_sizes.append(orig.stat().st_size)
        expected = read(orig)
        assert ends == sorted(set(ends))
        seen = set()
        for index, end in enumerate(ends):
            path = cur / 'postings' / f'{letter}-{index}.json.gz'
            data = path.read_bytes()
            plain = gzip.decompress(data)
            got = json.loads(plain)
            assert max(got) == end and not (seen & got.keys())
            assert len(plain) <= 512 * 1024
            for term, ids in got.items():
                assert ids == expected[term] and f'{ord(term[0]):x}' == letter and bisect_left(ends, term) == index
                assert ids[0] >= 0 and ids[-1] < page_count
                c['postingReferences'] += len(ids)
            seen.update(got)
            raw_sizes.append(len(plain)); new_sizes.append(len(data))
        assert seen == expected.keys()
        c['terms'] += len(seen)
    assert len(new_sizes) == len(list((cur / 'postings').glob('*.json.gz')))
    return {**c, 'destinations': page_count, 'destinationFiles': len(page_files),
            'nonSearchAssetsUnchanged': len(external(after_assets)), 'oldShards': len(old_sizes), 'newShards': len(new_sizes),
            'oldLargestPostingBytes': max(old_sizes), 'oldTotalPostingBytes': sum(old_sizes),
            'newLargestExpandedBytes': max(raw_sizes), 'newLargestGzipBytes': max(new_sizes), 'newTotalPostingBytes': sum(new_sizes),
            'manifestBytes': (cur / 'index.json').stat().st_size}


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('before', type=Path); ap.add_argument('after', type=Path); ap.add_argument('output', type=Path)
    a = ap.parse_args()
    status = verify(a.before, a.after)
    a.output.write_text(json.dumps(status, indent=2) + '\n')
    print(json.dumps(status, indent=2))
