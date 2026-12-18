"""Regression guard for the approved Collective v1.0 shared-token contract.

Checks source declarations, not the rendered cascade. Existing browser checks and
maintainer review remain necessary. Change this contract only with an approved
design-system revision, not to accommodate an accidental visual regression.
"""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]

# Explicit, independent reference values from DESIGN.md (not derived from CSS).
DARK = {
    "--os-bg": "#10221b", "--os-surface": "#193129",
    "--os-control-surface": "#223c31", "--os-text": "#e5f0e6",
    "--os-muted": "#9db7a8", "--os-line": "#304c40",
    "--os-line-strong": "#739888", "--os-action": "#a5ebad",
    "--os-action-ink": "#15382a", "--os-card-interactive": "#244536",
    "--collective-side": "#172d26", "--collective-side-ink": "#dae8dc",
    "--collective-side-active": "#304f40", "--collective-hero": "#234637",
    "--collective-lime": "#cdf394", "--os-positive": "#a5ebad",
    "--os-warning": "#eed18a", "--os-negative": "#f1a3a0",
    "--os-info": "#b5d6ff", "--os-focus": "#7fc487",
    "--os-card-radius": "15px", "--os-card-padding": "16px",
    "--collective-motion": "180ms", "--collective-dialog-radius": "18px",
    "--collective-button-radius": "9px", "--collective-warning-fill": "#483b20",
    "--collective-positive-fill": "#244536", "--collective-negative-fill": "#502d2a",
    "--os-card-motion": "150ms", "--os-radius-sm": "8px",
    "--os-radius-md": "12px", "--os-radius-lg": "15px",
}
LIGHT = {
    **DARK,
    "--collective-warning-fill": "#fff4d9", "--collective-positive-fill": "#e6f1e9",
    "--collective-negative-fill": "#fbecec",
    "--os-bg": "#f4f6f3", "--os-surface": "#fff",
    "--os-control-surface": "#f0f4f0", "--os-text": "#172923",
    "--os-muted": "#53675d", "--os-line": "#dbe5dd",
    "--os-line-strong": "#718c7e", "--os-action": "#17624f",
    "--os-action-ink": "#fff", "--os-card-interactive": "#e6f1e9",
    "--collective-hero": "#193d32", "--collective-lime": "#cef493",
    "--os-positive": "#17624f", "--os-warning": "#8a5a15",
    "--os-negative": "#a33e3e", "--os-info": "#35679a",
    "--os-focus": "#17624f",
}
DECLARATION = re.compile(r"(--[\w-]+)\s*:\s*([^;{}]+)")
# Match only standalone shared selectors, not intentionally scoped hero/feature
# or legacy theme declarations; combine successive shared blocks in source order.
SHARED_RULE = re.compile(r"(?m)^\s*(:root|body\.os-light(?:\s*,\s*body\.os-ict-terminal:not\(\.dark\))?)\s*\{([^{}]*)\}")


def normalize(value):
    value = value.strip().lower()
    if re.fullmatch(r"#[0-9a-f]{3}", value):
        return "#" + "".join(char * 2 for char in value[1:])
    return value


def shared_tokens(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    root, light = {}, {}
    for selector, declarations in SHARED_RULE.findall(css):
        target = root if selector == ":root" else light
        target.update((name, normalize(value)) for name, value in DECLARATION.findall(declarations))
    return root, {**root, **light}


class CollectiveDesignContractTests(unittest.TestCase):
    def test_shared_palette_and_geometry(self):
        css = (ROOT / "assets/site-shell.css").read_text(encoding="utf-8")
        dark, light = shared_tokens(css)
        for theme, actual, expected in (("dark", dark, DARK), ("light", light, LIGHT)):
            for name, value in expected.items():
                with self.subTest(theme=theme, token=name):
                    self.assertEqual(actual.get(name), normalize(value),
                                     "Preserve Collective v1.0; see DESIGN.md for the owner-approved revision process.")

    def test_theme_preference_contract(self):
        js = (ROOT / "assets/site-shell.js").read_text(encoding="utf-8")
        self.assertRegex(js, r"(?m)\bconst\s+THEME_KEY\s*=\s*['\"]fios\.theme\.preference\.v1['\"]")
        self.assertRegex(js, r"(?m)\blet\s+theme\s*=\s*['\"]dark['\"]")
        self.assertIn("classList.toggle('os-light'", js)
        self.assertIn("classList.toggle('os-dark'", js)

    def test_documentation_and_agent_entrypoints(self):
        for filename in ("AGENTS.md", ".github/copilot-instructions.md", "README.md",
                         "CONTRIBUTING.md", "docs/automation/COLLECTIVE-DESIGN.md",
                         ".github/PULL_REQUEST_TEMPLATE.md"):
            with self.subTest(filename=filename):
                self.assertIn("DESIGN.md", (ROOT / filename).read_text(encoding="utf-8"))
        self.assertIn("Collective Design System v1.0",
                      (ROOT / "DESIGN.md").read_text(encoding="utf-8"))

    def test_parser_observes_later_shared_overrides(self):
        dark, light = shared_tokens(":root { --os-bg: #abc; }\n"
                                    "body.os-light { --os-bg: #fff; }\n"
                                    ":root { --os-bg: #123456; }\n"
                                    "body.os-light, body.os-ict-terminal:not(.dark) { --os-bg: #222; }\n"
                                    "body .page-hero { --os-bg: #333; }")
        self.assertEqual(dark["--os-bg"], "#123456")
        self.assertEqual(light["--os-bg"], "#222222")


if __name__ == "__main__":
    unittest.main()
