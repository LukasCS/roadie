"""Checks every number stated in README.md against a fresh run. Exit code 0 = all match.

  python tools/prove.py

Needs Node 20 or newer and `npm ci` first. No browser and no Salesforce org needed.
"""
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

# Windows: npm and npx are .cmd files that subprocess finds only by full path, and program
# output is UTF-8 while Python reads it as the Windows code page by default.
if sys.platform == "win32":
    import shutil as _shutil
    _subprocess_run = subprocess.run
    _subprocess_popen = subprocess.Popen

    def _win_args(cmd, kw):
        if isinstance(cmd, (list, tuple)) and cmd and not kw.get("shell"):
            found = _shutil.which(str(cmd[0]))
            if found:
                cmd = [found, *cmd[1:]]
        if kw.get("text") or kw.get("universal_newlines"):
            kw.setdefault("encoding", "utf-8")
            kw.setdefault("errors", "replace")
        return cmd, kw

    def _run(cmd, *args, **kw):
        cmd, kw = _win_args(cmd, kw)
        return _subprocess_run(cmd, *args, **kw)

    class _Popen(_subprocess_popen):
        def __init__(self, cmd, *args, **kw):
            cmd, kw = _win_args(cmd, kw)
            super().__init__(cmd, *args, **kw)

    subprocess.run = _run
    subprocess.Popen = _Popen


ROOT = pathlib.Path(__file__).resolve().parent.parent
NPX = shutil.which("npx") or "npx"
ENV = {**os.environ, "SF_DISABLE_TELEMETRY": "true", "SF_AUTOUPDATE_DISABLE": "true", "CI": "true"}

# Reads the invented demo tours through the JavaScript stand-in for TourController.getTourDetail.
SUMMARY_JS = """
import { methods } from './site-src/standin/apex.mjs';
const out = {};
for (const id of ['a01', 'a02']) out[id] = (await methods['TourController.getTourDetail']({ tourId: id })).summary;
console.log(JSON.stringify(out));
"""


def run(cmd):
    p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, env=ENV)
    return p.returncode, p.stdout + p.stderr


def money(x):
    return f"${x:,.2f}"


def measure():
    m = {}
    _, out = run(["node", "tools/check_apex.mjs"])
    r = re.search(r"(\d+) Apex files parsed, (\d+) classes, (\d+) test classes, (\d+) test methods", out)
    m["apex_files"], m["apex_classes"], m["apex_test_methods"] = r.group(1), r.group(2), r.group(4)

    out_dir = pathlib.Path(tempfile.mkdtemp(prefix="roadie-prove-")) / "out"
    run([NPX, "sf", "project", "convert", "source", "--output-dir", str(out_dir), "--json"])
    m["metadata_files"] = str(sum(1 for p in out_dir.rglob("*") if p.is_file()))
    shutil.rmtree(out_dir.parent, ignore_errors=True)

    _, out = run([NPX, "sfdx-lwc-jest", "--skipApiVersionCheck"])
    r = re.search(r"Tests:\s+(\d+) passed, (\d+) total", out)
    m["jest_passed"], m["jest_total"] = r.group(1), r.group(2)

    _, out = run(["node", "--test", "site-src/standin/standin.test.mjs"])
    m["standin_passed"] = re.search(r"(?:#|\u2139) pass (\d+)", out).group(1)

    _, out = run(["node", "--input-type=module", "-e", SUMMARY_JS])
    s = json.loads(out.strip().splitlines()[-1])
    a, b = s["a01"], s["a02"]
    m.update(gross=money(a["gross"]), payout=money(a["artistPayout"]), expenses=money(a["expenses"]),
             net=money(a["net"]), sell=f"{a['sellThroughPercent']}%", days_off=str(a["daysOff"]),
             shows=str(a["showCount"]), over_budget=money(-b["budgetLeft"]))
    return m


# (text that must appear in README.md, key of the measured value it states)
CLAIMS = [
    ("{} Apex files", "apex_files"),
    ("{} Apex test methods", "apex_test_methods"),
    ("{} metadata files", "metadata_files"),
    ("{} Jest tests", "jest_passed"),
    ("{} stand-in tests", "standin_passed"),
    ("ticket revenue {}", "gross"),
    ("band's payout {}", "payout"),
    ("expenses {}", "expenses"),
    ("net {}", "net"),
    ("sell-through {}", "sell"),
    ("{} shows", "shows"),
    ("{} days off", "days_off"),
    ("over budget by {}", "over_budget"),
]


def main():
    m = measure()
    readme = (ROOT / "README.md").read_text()
    bad = 0
    for template, key in CLAIMS:
        text = template.format(m[key])
        ok = text in readme
        bad += not ok
        print(f"{'ok  ' if ok else 'FAIL'} README states '{text}'")
    print(f"\n{len(CLAIMS) - bad} of {len(CLAIMS)} README numbers match a fresh run")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
