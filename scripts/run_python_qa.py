"""Run the same unittest discovery as CI and write metadata without assertion payloads."""
import argparse
import json
from pathlib import Path
import re
import unittest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    failures = []

    class Result(unittest.TextTestResult):
        def record(self, test, err):
            frames = []
            traceback = err[2]
            while traceback:
                source = Path(traceback.tb_frame.f_code.co_filename).name
                if re.fullmatch(r"test_[a-z0-9_]+\.py", source):
                    frames.append((source, traceback.tb_lineno))
                traceback = traceback.tb_next
            source, line = frames[-1] if frames else (None, None)
            failures.append({"kind": "AssertionError" if issubclass(err[0], AssertionError) else "TestError",
                             "source": source, "line": line})

        def addFailure(self, test, err):
            self.record(test, err)
            super().addFailure(test, err)

        def addError(self, test, err):
            self.record(test, err)
            super().addError(test, err)

        def addSubTest(self, test, subtest, err):
            if err is not None:
                self.record(subtest, err)
            super().addSubTest(test, subtest, err)

    result = unittest.TextTestRunner(verbosity=2, resultclass=Result).run(unittest.defaultTestLoader.discover("tests"))
    args.output.write_text(json.dumps({"schemaVersion": 1, "suite": "python",
        "tests": result.testsRun, "failures": failures, "skipped": len(result.skipped),
        "unexpectedSuccesses": len(result.unexpectedSuccesses),
        "expectedFailures": len(result.expectedFailures)}, indent=2) + "\n", encoding="utf-8")
    return int(not result.wasSuccessful())


if __name__ == "__main__":
    raise SystemExit(main())
