import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
SITE_URL = "https://finance-os.invalid"


class InternalLinkAuditTests(unittest.TestCase):
    def test_legacy_alias_passes_and_orphan_reports_both_ends(self):
        with tempfile.TemporaryDirectory() as directory:
            dist = Path(directory)
            academy = dist / "academy"
            academy.mkdir()
            alias = dist / "ict-lab" / "learn"
            alias.mkdir(parents=True)
            (academy / "index.html").write_text(
                '<h1 id="curriculum">Academy</h1>', encoding="utf-8"
            )
            (alias / "index.html").write_text(
                '<link rel="canonical" href="/academy/">'
                '<a href="/academy/#curriculum">Academy</a>',
                encoding="utf-8",
            )
            account = dist / "account"
            account.mkdir()
            account_page = account / "index.html"
            alias_link = '<a href="/ict-lab/learn/">ICT curriculum</a>'
            account_page.write_text(alias_link, encoding="utf-8")

            command = [sys.executable, str(ROOT / "scripts/audit_internal_links.py"),
                       "--dist", str(dist)]
            environment = dict(os.environ, SITE_URL=SITE_URL)
            valid = subprocess.run(command, env=environment, capture_output=True, text=True)
            self.assertEqual(valid.returncode, 0, valid.stdout + valid.stderr)
            self.assertIn("internal links checked: 2; issues: 0", valid.stdout)

            account_page.write_text(
                alias_link + '<a href="/academy/missing/">Missing lesson</a>',
                encoding="utf-8",
            )
            orphan = subprocess.run(command, env=environment, capture_output=True, text=True)
            self.assertEqual(orphan.returncode, 1, orphan.stdout + orphan.stderr)
            self.assertIn("internal links checked: 3; issues: 1", orphan.stdout)
            self.assertIn("account/index.html missing /academy/missing/", orphan.stdout)
