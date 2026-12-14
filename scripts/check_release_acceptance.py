"""Validate a release acceptance record and evaluate its mandatory gates."""

import argparse
from datetime import datetime
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


GATES = {
    "candidate": ("implementation", "quality", "release_parity", "database_contracts"),
    "staging": ("isolation", "artifact", "owner_sessions", "public_journeys",
                "private_journeys", "provider_journeys", "accessibility"),
    "production": ("authorization", "artifact", "migration_parity", "public_journeys",
                   "private_journeys", "provider_journeys", "rollback_targets"),
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def valid_link(value):
    url = urlsplit(value)
    return (url.scheme == "https" and url.hostname and not url.username and not url.password
            and not any(character.isspace() for character in value))


def evaluate(record):
    require(record["schemaVersion"] == 1, "Unsupported acceptance record version")
    sha = record["sourceCommit"]
    require(re.fullmatch(r"[0-9a-f]{40}", sha), "Expected a full source commit SHA")
    require(set(record["environments"]) == set(GATES), "Expected candidate, staging and production")

    statuses = {}
    for environment, mandatory in GATES.items():
        observations = record["environments"][environment]
        require(set(observations) == set(mandatory), f"Incorrect mandatory gates in {environment}")
        for gate, observation in observations.items():
            key = f"{environment}.{gate}"
            status = observation["status"]
            require(status in ("passed", "failed", "blocked"), f"{key}: invalid status")
            require(observation["result"].strip(), f"{key}: missing observation")
            if status == "blocked":
                statuses[key] = status
                continue
            require(observation.get("sourceCommit") == sha, f"{key}: evidence SHA mismatch")
            require(valid_link(observation.get("evidence", "")), f"{key}: missing HTTPS evidence link")
            require(observation.get("reviewer", "").strip(), f"{key}: missing reviewer")
            timestamp = datetime.fromisoformat(observation.get("observedAt", ""))
            require(timestamp.utcoffset() is not None, f"{key}: timestamp needs a timezone")
            if status == "passed" and gate == "artifact":
                require(valid_link(observation.get("frontendOrigin", "")), f"{key}: missing frontend origin")
                require(re.fullmatch(r"[0-9a-f]{64}", observation.get("manifestSha256", "")),
                        f"{key}: missing manifest fingerprint")
                require(observation.get("buildFlags", {}).get("ICT_TERMINAL_CUTOVER") in (0, 1),
                        f"{key}: missing build flags")
            if status == "passed" and gate == "migration_parity":
                require(re.fullmatch(r"[0-9]{14}", observation.get("migrationRevision", "")),
                        f"{key}: missing migration revision")
            statuses[key] = status

    def block_unless(key, prerequisites):
        if statuses[key] == "passed" and any(statuses[item] != "passed" for item in prerequisites):
            statuses[key] = "blocked"

    for gate in GATES["staging"][1:]:
        block_unless(f"staging.{gate}", ("candidate.release_parity", "staging.isolation"))
    for gate in ("owner_sessions", "public_journeys", "private_journeys", "provider_journeys", "accessibility"):
        block_unless(f"staging.{gate}", ("staging.artifact",))
    block_unless("staging.private_journeys", ("staging.owner_sessions",))

    prerequisites = ("production.authorization", *(
        key for key in statuses if key.startswith(("candidate.", "staging."))
    ))
    for gate in GATES["production"][1:]:
        block_unless(f"production.{gate}", prerequisites)
    for gate in ("public_journeys", "private_journeys", "provider_journeys"):
        block_unless(f"production.{gate}", ("production.artifact",))
    block_unless("production.private_journeys", ("production.migration_parity",))
    if statuses["production.artifact"] == "passed":
        staging, production = (record["environments"][name]["artifact"] for name in ("staging", "production"))
        require(urlsplit(staging["frontendOrigin"]).hostname != urlsplit(production["frontendOrigin"]).hostname,
                "Staging and production must use distinct frontend hosts")
        require(staging["evidence"] != production["evidence"], "Production needs independent artifact evidence")
    return statuses


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("record", type=Path)
    parser.add_argument("--require-ready", action="store_true", help="Require all gates to pass for the built revision")
    parser.add_argument("--manifest", type=Path, default=Path("dist/route-manifest.json"),
                        help="Candidate route manifest for --require-ready (default: dist/route-manifest.json)")
    args = parser.parse_args()
    try:
        record = json.loads(args.record.read_text(encoding="utf-8"))
        statuses = evaluate(record)
        if args.require_ready:
            manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
            require(manifest.get("sourceCommit") == record["sourceCommit"],
                    "Acceptance record does not match the candidate artifact revision")
    except (AttributeError, KeyError, OSError, TypeError, ValueError) as exc:
        parser.exit(2, f"Invalid acceptance record: {exc}\n")
    ready = all(status == "passed" for status in statuses.values())
    print(json.dumps({"ready": ready, "gates": statuses}, indent=2))
    return int(args.require_ready and not ready)


if __name__ == "__main__":
    raise SystemExit(main())
