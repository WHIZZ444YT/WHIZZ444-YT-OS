from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class OverviewEntryTests(unittest.TestCase):
    def test_task_order(self):
        source = (ROOT / 'index.html').read_text(encoding='utf-8')
        for marker in ('Start learning', 'Open Futures Desk', 'id="homeSearch"'):
            self.assertLess(source.index(marker), source.index('id="overviewPrimaryMarkets"'))
        self.assertIn('id="overviewNewsBadge" role="status"', source)

    def test_news_recovery(self):
        source = (ROOT / 'assets/overview-dashboard.js').read_text(encoding='utf-8')
        self.assertIn('Try Refresh snapshot', source)
        self.assertIn('href="/data-health/"', source)
        self.assertNotIn('esc(data.lastError || data.error', source)
