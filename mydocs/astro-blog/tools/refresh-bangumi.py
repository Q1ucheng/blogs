"""Refresh the local public Bangumi snapshot used by the Anime page."""
from datetime import datetime, timezone
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parents[1]
target = root / 'src/data/bangumi-snapshot.json'
items = []
offset = 0
while True:
    query = urlencode({'subject_type': 2, 'limit': 100, 'offset': offset})
    request = Request('https://api.bgm.tv/v0/users/1312000/collections?' + query, headers={
        'User-Agent': 'Q1ucheng/blogs (https://github.com/Q1ucheng/blogs)',
        'Accept': 'application/json',
    })
    with urlopen(request, timeout=15) as response:
        page = json.load(response)
    data, total = page['data'], page['total']
    if not isinstance(data, list) or not isinstance(total, int) or total < 0:
        raise ValueError('Invalid Bangumi response')
    for entry in data:
        subject = entry['subject']
        items.append({'id': entry['subject_id'], 'status': entry['type'], 'rating': entry['rate'],
                      'name': subject['name'], 'nameCn': subject['name_cn'], 'date': subject['date'],
                      'episodes': subject['eps'], 'image': (subject.get('images') or {}).get('common')})
    offset += len(data)
    if offset >= total:
        break
    if not data or offset > 10000:
        raise ValueError('Incomplete Bangumi pagination; snapshot unchanged')

target.parent.mkdir(parents=True, exist_ok=True)
tmp = target.with_suffix('.json.tmp')
try:
    tmp.write_text(json.dumps({'updatedAt': datetime.now(timezone.utc).isoformat(), 'items': items},
                              ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    tmp.replace(target)
finally:
    tmp.unlink(missing_ok=True)
print(f'Refreshed {len(items)} public anime entries in {target}')
