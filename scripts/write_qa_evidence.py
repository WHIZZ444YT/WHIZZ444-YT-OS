"""Write CI step outcomes and release prerequisites without exporting logs or environment values."""
import argparse
import json
import os
from pathlib import Path
import re

QUALITY = {
    "runtime": "python3 --version; node --version",
    "build": "python3 scripts/build_site.py",
    "python_tests": "python3 scripts/run_python_qa.py <qa-python.json>",
    "node_tests": "node --test tests/*.mjs (TAP and sanitized report)",
    "content_identity": "python3 scripts/check_content_identity.py <base-dist> dist <qa-content.json>",
    "version": "quality workflow inline release version check",
    "structure": "python3 scripts/validate.py",
    "links": "python3 scripts/audit_internal_links.py",
    "inventory": "python3 scripts/audit_tab_coverage.py dist <tab-inventory.json>",
    "clean": "python3 scripts/check_clean_artifact.py",
    "watch_urls": "python3 scripts/check_ict_watch_urls.py",
    "worker_bundle": "npm ci --no-audit --no-fund; npm run worker:dry-run",
    "browser": ("cutover 0: node scripts/check_public_ui.mjs <playwright-prefix> <screenshots> and "
                "node scripts/check_browser_compat.mjs <playwright-prefix> firefox <screenshots>; "
                "cutover 1: node scripts/check_browser_compat.mjs <playwright-prefix> chromium <screenshots>"),
    "parity": "python3 scripts/check_release_parity.py <standard-manifest> dist/route-manifest.json",
}
DATABASE = {"database": "psql -v ON_ERROR_STOP=1 -h localhost -U postgres -d postgres -f tests/database_contracts.sql (twice)",
            "concurrency": "python3 tests/check_learning_cloud_concurrency.py"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", choices=("quality", "database"))
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    steps = json.loads(os.environ.get("QA_STEP_RESULTS", "{}"))
    commands = QUALITY if args.profile == "quality" else DATABASE
    results = []
    for identifier, command in commands.items():
        outcome = steps.get(identifier, {}).get("outcome", "not-run")
        if outcome not in ("success", "failure", "skipped", "cancelled", "not-run"):
            outcome = "unknown"
        results.append({"id": identifier, "command": command, "outcome": outcome})
    data = {
        "schemaVersion": 2,
        "profile": args.profile,
        "commit": tag("GITHUB_SHA", r"[a-f0-9]{40}"),
        "runId": tag("GITHUB_RUN_ID", r"[0-9]+"),
        "runAttempt": tag("GITHUB_RUN_ATTEMPT", r"[0-9]+"),
        "runnerOS": tag("RUNNER_OS", r"Linux|Windows|macOS"),
        "terminalCutover": tag("ICT_TERMINAL_CUTOVER", r"[01]") if args.profile == "quality" else None,
        "checks": results,
        "prerequisitesOutsideCI": [
            {"id": "worker-deployment-and-read-only-smoke", "status": "blocked", "reason": "Reviewed Worker origin required"},
            {"id": "production-migration-state", "status": "blocked", "reason": "Disposable database only"},
            {"id": "dataset-rights-and-provider-credentials", "status": "blocked", "reason": "Hosted approvals required"},
            {"id": "deployed-browser-preview", "status": "blocked", "reason": "Reviewed frontend origin and release SHA required"},
        ],
    }
    args.output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def tag(variable, pattern):
    value = os.environ.get(variable, "")
    return value if re.fullmatch(pattern, value) else None


if __name__ == "__main__":
    main()
