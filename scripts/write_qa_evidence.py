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
    "screenshots": "Upload public UI screenshot evidence",
    "parity": "python3 scripts/check_release_parity.py <standard-manifest> dist/route-manifest.json",
}
DATABASE = {"database": "psql -v ON_ERROR_STOP=1 -h localhost -U postgres -d postgres -f tests/database_contracts.sql (twice)",
            "concurrency": "python3 tests/check_learning_cloud_concurrency.py"}


def valid_report(name, report, expected):
    if not isinstance(report, dict) or any(key not in report or type(report[key]) is not type(value) or report[key] != value
                                            for key, value in expected.items()):
        return False
    if name == "qa-route-manifest.json":
        return isinstance(report.get("routes"), dict) and bool(report["routes"])
    if name == "qa-python.json":
        count, skipped = report.get("tests"), report.get("skipped")
        return type(count) is int and type(skipped) is int and 0 <= skipped < count
    if name == "qa-node.json":
        counts = report.get("counts")
        return isinstance(counts, dict) and type(counts.get("passed")) is int and counts["passed"] > 0
    return True


def quality_gate(data, directory, pull_request):
    commit = data["commit"]
    mode = data["terminalCutover"]
    cutover = mode == "1"
    required = set(QUALITY) - ({"content_identity"} if not pull_request else set())
    if cutover:
        required -= {"worker_bundle", "parity"}
    failed_steps = [check["id"] for check in data["checks"] if check["outcome"] == "failure"]
    incomplete_steps = [check["id"] for check in data["checks"]
                        if check["id"] in required and check["outcome"] not in ("success", "failure")]

    identity = {"commit": commit, "cutover": cutover}
    browsers = {"qa-browser-compat.json": "chromium" if cutover else "firefox"}
    reports = {
        "qa-route-manifest.json": {"sourceCommit": commit, "terminalCutover": cutover},
        "qa-python.json": {"suite": "python"},
        "qa-node.json": {"suite": "node"},
        "tab-inventory.json": {"sourceCommit": commit, "cutover": cutover},
    }
    if not cutover:
        browsers.update({"qa-chromium.json": "chromium", "qa-browser-compat-chromium.json": "chromium",
                         "qa-browser-compat-webkit.json": "webkit"})
        reports["qa-cutover-content.json"] = {"commit": commit, "cutover": True}
    if pull_request:
        reports["qa-content.json"] = identity
    reports.update({name: {**identity, "suite": suite, "outcome": "passed"} for name, suite in browsers.items()})

    missing, invalid = [], []
    for name, expected in reports.items():
        try:
            report = json.loads((directory / name).read_text(encoding="utf-8"))
        except FileNotFoundError:
            missing.append(name)
        except (OSError, ValueError):
            invalid.append(name)
        else:
            if not valid_report(name, report, expected):
                invalid.append(name)
    if not any(path.is_file() and path.stat().st_size > 0
               for path in (directory / "public-ui-screenshots").rglob("*.png")):
        missing.append("public-ui-screenshots/*.png")

    valid_identity = bool(commit and data["sourceHead"] and mode in ("0", "1"))
    incomplete = incomplete_steps or missing or invalid or not valid_identity
    status = "failed" if failed_steps else "incomplete" if incomplete else "passed"
    return {"status": status, "identityValid": valid_identity, "failedSteps": failed_steps,
            "incompleteSteps": incomplete_steps, "missingArtifacts": missing, "invalidArtifacts": invalid}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", choices=("quality", "database"))
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        steps = json.loads(os.environ.get("QA_STEP_RESULTS", "{}"))
    except ValueError:
        steps = {}
    if not isinstance(steps, dict):
        steps = {}
    commands = QUALITY if args.profile == "quality" else DATABASE
    results = []
    for identifier, command in commands.items():
        step = steps.get(identifier)
        outcome = step.get("outcome", "not-run") if isinstance(step, dict) else "not-run"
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
    if args.profile == "quality":
        pull_request = os.environ.get("GITHUB_EVENT_NAME") == "pull_request"
        source_head = tag("QA_SOURCE_HEAD", r"[a-f0-9]{40}")
        data["sourceHead"] = source_head if pull_request else data["commit"]
        data["gate"] = quality_gate(data, args.output.parent, pull_request)
    args.output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    if args.profile == "quality":
        print(json.dumps({key: data[key] for key in ("commit", "sourceHead", "terminalCutover", "gate")}))
        return int(data["gate"]["status"] != "passed")
    return 0


def tag(variable, pattern):
    value = os.environ.get(variable, "")
    return value if re.fullmatch(pattern, value) else None


if __name__ == "__main__":
    raise SystemExit(main())
