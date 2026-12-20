"""Guard the Workers fetch mode used by publisher and authenticated requests."""
from pathlib import Path
import tomllib
import unittest


class WorkerRedirectTests(unittest.TestCase):
    def test_worker_supports_rejecting_redirects(self):
        config = Path(__file__).resolve().parents[1] / "cloudflare" / "wrangler.toml"
        with config.open("rb") as source:
            worker = tomllib.load(source)
        flags = worker.get("compatibility_flags", [])
        self.assertNotIn("no_fetch_redirect_error", flags)
        # https://developers.cloudflare.com/changelog/post/2026-11-28-fetch-redirect-error/
        self.assertTrue(
            "fetch_redirect_error" in flags or worker["compatibility_date"] >= "2026-12-22",
            'Worker requests using redirect="error" must reach the provider.',
        )
