"""Deterministic tests of the card API without AWS credentials."""
import os
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
with patch.dict(os.environ, dict(AWS_EC2_METADATA_DISABLED='true', AWS_DEFAULT_REGION='us-east-1',
                                 ORIGIN_KEY='test', TABLE='test')):
    import app


class CardTests(unittest.TestCase):
    def setUp(self):
        self.client = app.app.test_client()
        self.client.environ_base['HTTP_X_ORIGIN_KEY'] = 'test'
        self.enterContext(patch.object(app, 'current', return_value={'version': {'S': '0'}}))
        self.enterContext(patch.object(app.db, 'put_item'))
        self.roll = self.enterContext(patch.object(app.secrets, 'randbelow', return_value=99))
        self.enterContext(patch.object(app.secrets, 'choice', side_effect=lambda pool: pool[0]))
        self.clock = self.enterContext(patch.object(app.time, 'time', return_value=86400))

    def get(self):
        return self.client.get('/api/cards').json['book']

    def change(self, status=200, **changes):
        book = self.get()
        data = dict(revision=book['revision'], day=book['day'])
        response = self.client.post('/api/cards', json={**data, **changes})
        self.assertEqual(response.status_code, status)
        if status != 200:
            self.assertEqual(self.get(), book)
        return response.json

    def test_reads_do_not_write(self):
        for path in ('/api/cards', '/api/save'):
            self.assertEqual(self.client.get(path).status_code, 200)
            self.assertEqual(self.client.head(path).status_code, 200)
        app.db.put_item.assert_not_called()

    def test_guarantees_and_rollover(self):
        for day, last in enumerate((4, 4, 7), start=1):
            self.clock.return_value = day * 86400
            self.assertEqual(self.get()['daily'], 10)
            self.change(409, day=day-1, draw=1)
            result = self.change(draw=10)
            self.assertEqual([entry['id'] for entry in result['results']], [0]*9 + [last])
            self.assertEqual(result['book']['daily'], 0)
            self.change(422, draw=10)
        book = self.get()
        self.assertEqual((book['violet'], book['gold']), (0, 0))
        self.assertEqual((book['extra'], book['shards']), (5, 2))
        book = self.change(draw=1)['book']
        self.assertEqual((book['extra'], book['shards']), (4, 3))
        self.assertEqual(len(book['history']), 30)
        self.assertFalse(book['history'][-1]['new'])

    def test_validation_and_rarities(self):
        for invalid in (dict(draw=True), dict(draw=-1), dict(draw=11), dict(draw=1, extra=100),
                        dict(equip=False), dict(equip=0), dict(draw=1, equip=None)):
            self.change(400, **invalid)
        self.roll.side_effect = [0, 4, 5, 24, 25, 99]
        for card in [7, 7, 4, 4, 0, 0]:
            self.assertEqual(self.change(draw=1)['results'][0]['id'], card)
        self.change(409, revision=0, draw=1)
        self.assertEqual(self.change(equip=0)['book']['equipped'], 0)
        self.assertIsNone(self.change(equip=None)['book']['equipped'])


if __name__ == '__main__':
    unittest.main()
