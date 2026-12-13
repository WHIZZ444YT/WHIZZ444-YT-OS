import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest


WRITER = Path(__file__).resolve().parents[1] / 'scripts' / 'write_qa_evidence.py'
COMMIT = 'a' * 40
HEAD = 'b' * 40
COMMON_STEPS = (
    'runtime', 'build', 'python_tests', 'node_tests', 'version', 'structure', 'links',
    'inventory', 'clean', 'watch_urls', 'browser', 'screenshots',
)


def write_json(directory, name, body):
    (directory / name).write_text(json.dumps(body), encoding='utf-8')


def fixture(directory, mode, event):
    cutover = mode == '1'
    identity = {'commit': COMMIT, 'cutover': cutover}
    write_json(directory, 'qa-route-manifest.json', {
        'sourceCommit': COMMIT, 'terminalCutover': cutover, 'routes': {'/': {}},
    })
    write_json(directory, 'qa-python.json', {'suite': 'python', 'tests': 3, 'skipped': 1})
    write_json(directory, 'qa-node.json', {'suite': 'node', 'counts': {'passed': 3}})
    write_json(directory, 'tab-inventory.json', {'sourceCommit': COMMIT, 'cutover': cutover})
    engines = {'qa-browser-compat.json': 'chromium' if cutover else 'firefox'}
    if not cutover:
        engines.update({'qa-chromium.json': 'chromium', 'qa-browser-compat-chromium.json': 'chromium',
                        'qa-browser-compat-webkit.json': 'webkit'})
        write_json(directory, 'qa-cutover-content.json', {'commit': COMMIT, 'cutover': True})
    for name, suite in engines.items():
        write_json(directory, name, {**identity, 'suite': suite, 'outcome': 'passed'})
    if event == 'pull_request':
        write_json(directory, 'qa-content.json', identity)
    screens = directory / 'public-ui-screenshots'
    screens.mkdir()
    (screens / 'fixture.png').write_bytes(b'fixture image evidence')


def run_writer(directory, mode='0', event='pull_request', overrides=None):
    steps = dict.fromkeys(COMMON_STEPS, 'success')
    if mode == '0':
        steps.update(worker_bundle='success', parity='success')
    if event == 'pull_request':
        steps['content_identity'] = 'success'
    steps.update(overrides or {})
    env = {**os.environ, 'GITHUB_SHA': COMMIT, 'QA_SOURCE_HEAD': HEAD,
           'ICT_TERMINAL_CUTOVER': mode, 'GITHUB_EVENT_NAME': event,
           'QA_STEP_RESULTS': json.dumps({key: {'outcome': value, 'outputs': {'private': 'fixture secret'}}
                                         for key, value in steps.items()})}
    output = directory / 'qa-evidence.json'
    result = subprocess.run([sys.executable, str(WRITER), 'quality', str(output)], env=env,
                            capture_output=True, text=True, check=False)
    raw = output.read_text(encoding='utf-8')
    return result, json.loads(raw), raw


class QaEvidenceTests(unittest.TestCase):
    def test_each_cutover_job_accepts_its_required_evidence(self):
        for mode, event in [('0', 'pull_request'), ('1', 'push')]:
            with self.subTest(mode=mode), TemporaryDirectory() as temp:
                directory = Path(temp)
                fixture(directory, mode, event)
                result, data, raw = run_writer(directory, mode, event)
                self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
                self.assertEqual(data['gate']['status'], 'passed')
                self.assertEqual(data['commit'], COMMIT)
                self.assertEqual(data['sourceHead'], HEAD if event == 'pull_request' else COMMIT)
                self.assertEqual(data['terminalCutover'], mode)
                self.assertNotIn('fixture secret', raw + result.stdout)

    def test_missing_report_keeps_successful_steps_incomplete(self):
        with TemporaryDirectory() as temp:
            directory = Path(temp)
            fixture(directory, '0', 'pull_request')
            (directory / 'qa-node.json').unlink()
            result, data, _ = run_writer(directory)
            self.assertEqual(result.returncode, 1)
            self.assertEqual(data['gate']['status'], 'incomplete')
            self.assertEqual(data['gate']['missingArtifacts'], ['qa-node.json'])

    def test_failure_and_skipped_required_step_are_distinguished(self):
        with TemporaryDirectory() as temp:
            directory = Path(temp)
            fixture(directory, '0', 'pull_request')
            for outcome, status in [('failure', 'failed'), ('skipped', 'incomplete')]:
                with self.subTest(outcome=outcome):
                    result, data, _ = run_writer(directory, overrides={'browser': outcome})
                    self.assertEqual(result.returncode, 1)
                    self.assertEqual(data['gate']['status'], status)
                    self.assertEqual(next(check['outcome'] for check in data['checks'] if check['id'] == 'browser'), outcome)

    def test_wrong_revision_or_mode_and_empty_test_summary_block_gate(self):
        with TemporaryDirectory() as temp:
            directory = Path(temp)
            fixture(directory, '1', 'push')
            write_json(directory, 'qa-route-manifest.json', {
                'sourceCommit': HEAD, 'terminalCutover': False, 'routes': {'/': {}},
            })
            write_json(directory, 'qa-node.json', {'suite': 'node', 'counts': {'passed': 0}})
            result, data, _ = run_writer(directory, '1', 'push')
            self.assertEqual(result.returncode, 1)
            self.assertEqual(data['gate']['status'], 'incomplete')
            self.assertCountEqual(data['gate']['invalidArtifacts'], ['qa-route-manifest.json', 'qa-node.json'])
