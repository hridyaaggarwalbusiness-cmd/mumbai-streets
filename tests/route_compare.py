"""Compare two route_profile.py runs. Pass their output directories."""
import json
import statistics
import sys
from pathlib import Path


def load(folder):
    data = json.loads((Path(folder) / 'performance.json').read_text())
    assert data['errors'] == []
    return data


def samples(data):
    rows = {}
    for weather, tasks in data['weather'].items():
        assert list(tasks) == ['drive', 'exit', 'walk', 'sprint', 'enter']
        rows[weather] = [frame for task in tasks.values() for frame in task['frames']]
    assert list(rows) == ['Sun', 'Fog', 'Rain']
    rows['All'] = [r for group in rows.values() for r in group]
    return rows


def stats(rows):
    times = sorted(r['ms'] for r in rows)
    # Nearest-rank p99, so 105 timed draws include one sample above p99.
    p99 = times[-1-len(times)//100]
    return dict(frames=len(times), fps=round(1000/statistics.mean(times), 3),
                low=round(1000/p99, 3), p99=p99,
                peakHeapMiB=round(max(r['heap'] for r in rows) / 2**20, 1),
                **{k: round(statistics.mean(r[k] for r in rows), 2) for k in
                   ('update', 'submit', 'wait', 'ms', 'calls', 'triangles', 'textures', 'geometries')})


if __name__ == '__main__':
    old, new = map(load, sys.argv[1:3])
    for field in ['samples', 'quality', 'browser', 'renderer']:
        assert old[field] == new[field], field
    a, b = samples(old), samples(new)
    result = {}
    for group in a:
        assert len(a[group]) == len(b[group])
        offset = max(((r['local']['x']-s['local']['x'])**2 +
                      (r['local']['z']-s['local']['z'])**2)**.5
                     for r, s in zip(a[group], b[group])) * .03
        result[group] = dict(before=stats(a[group]), after=stats(b[group]),
                             maxRouteDeltaMetres=round(offset, 3))
    print(json.dumps(result, indent=2))
