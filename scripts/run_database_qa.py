"""Run fresh-install and pre-existing-data SQL contracts with sanitized evidence."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys


COMMAND = ["psql", "-v", "ON_ERROR_STOP=1", "-h", "localhost",
           "-U", "postgres", "-d", "postgres", "-f", "tests/database_contracts.sql"]
CASES = (("fresh", "off"), ("upgrade", "on"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    checks = []
    exit_code = 0
    for case, upgrade_fixture in CASES:
        if exit_code:
            checks.append({"case": case, "outcome": "skipped", "exitCode": None})
            continue
        try:
            result = subprocess.run(
                [*COMMAND, "-v", f"upgrade_fixture={upgrade_fixture}"],
                stderr=subprocess.PIPE, text=True, errors="replace", check=False,
            )
        except FileNotFoundError:
            exit_code = 127
            checks.append({"case": case, "outcome": "blocked", "exitCode": exit_code, "reason": "psql missing"})
            continue
        sys.stderr.write(result.stderr)
        exit_code = result.returncode
        locations = re.findall(r"(?m)^psql:.*?\b(database_contracts[.]sql|learning_cloud_contracts[.]sql):(\d+):\s+ERROR:",
                               result.stderr)
        checks.append({"case": case, "outcome": "failed" if exit_code else "passed", "exitCode": exit_code,
                       "failures": [{"source": name, "line": int(line), "kind": "SqlError"} for name, line in locations]})
    args.output.write_text(json.dumps({"schemaVersion": 1, "role": "disposable-postgres", "checks": checks},
                                     indent=2) + "\n", encoding="utf-8")
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
