import json
from pathlib import Path

def build_network():
    bank = json.loads(Path('inputs/network-course.json').read_text(encoding='utf8'))
    assert len(bank['questions']) == 80
    assert len(bank['points']) == 29
    assert [sum(i in q.get('vols', [q.get('v')]) for q in bank['questions']) for i in range(1, 5)] == [80, 40, 20, 20]
    assert all(q.get('tags') for q in bank['questions'])
    from source_answers import mark_network
    mark_network(bank)
    return bank

