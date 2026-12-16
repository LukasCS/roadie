"""One command that checks Roadie without a Salesforce org. Exit code 0 = every check passed.

  python tools/see_it_run.py               all checks, including the page in Chromium (needs Playwright)
  python tools/see_it_run.py --no-browser  everything except Chromium

Needs Node 20 or newer and `npm ci` first. The Apex tests themselves need an org and are not run here
(see README, "Not run yet").
"""
import functools
import hashlib
import http.server
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import threading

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
results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(f"{'ok  ' if ok else 'FAIL'} {name}" + (f"  ({detail})" if detail else ""), flush=True)
    return ok


def run(cmd, **kw):
    env = {**__import__("os").environ, "SF_DISABLE_TELEMETRY": "true", "SF_AUTOUPDATE_DISABLE": "true",
           "SFDX_DISABLE_TELEMETRY": "true", "CI": "true"}
    p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, env=env, **kw)
    return p.returncode, p.stdout + p.stderr


def offline_checks():
    code, out = run(["node", "tools/check_apex.mjs"])
    m = re.search(r"(\d+) Apex files parsed, (\d+) classes, (\d+) test classes, (\d+) test methods", out)
    check("every Apex class and trigger parses, and each class is used by a test class", code == 0 and m,
          m.group(0) if m else out[-300:])
    if m:
        check("Apex test methods written", int(m.group(4)) >= 20, f"{m.group(4)} methods")

    out_dir = pathlib.Path(tempfile.mkdtemp(prefix="roadie-mdapi-")) / "out"
    code, out = run([NPX, "sf", "project", "convert", "source", "--output-dir", str(out_dir), "--json"])
    files = sorted(p.relative_to(out_dir).as_posix() for p in out_dir.rglob("*") if p.is_file()) if out_dir.exists() else []
    package = (out_dir / "package.xml").read_text() if (out_dir / "package.xml").exists() else ""
    kinds = ["ApexClass", "ApexTrigger", "CustomObject", "CustomField", "ValidationRule", "LightningComponentBundle",
             "StaticResource", "PermissionSet", "CustomTab", "CustomApplication"]
    check("sf CLI converts the source to deployable metadata", code == 0 and len(files) >= 50,
          f"{len(files)} files")
    missing = [k for k in kinds if f"<name>{k}</name>" not in package]
    check("package.xml lists every metadata type the app needs", not missing, f"missing {missing}" if missing else
          f"{len(kinds)} types")
    shutil.rmtree(out_dir.parent, ignore_errors=True)

    code, out = run([NPX, "sfdx-lwc-jest", "--skipApiVersionCheck"])
    m = re.search(r"Tests:\s+(?:(\d+) failed, )?(\d+) passed, (\d+) total", out)
    check("Jest tests of the Lightning web components pass", code == 0 and m and m.group(1) is None,
          f"{m.group(2)} of {m.group(3)} passed" if m else out[-300:])
    check("no console warnings during the Jest run", "console.warn" not in out and "console.error" not in out)

    code, out = run(["node", "--test", "site-src/standin/standin.test.mjs"])
    m = re.search(r"(?:#|\u2139) pass (\d+)\s+(?:#|\u2139) fail (\d+)", out)
    check("JavaScript stand-in matches the shared Apex test cases", code == 0 and m and m.group(2) == "0",
          f"{m.group(1)} passed" if m else out[-300:])

    app = ROOT / "site/app.js"
    before = hashlib.sha256(app.read_bytes()).hexdigest() if app.exists() else ""
    code, out = run([NPX, "rollup", "-c", "site-src/rollup.config.mjs"])
    after = hashlib.sha256(app.read_bytes()).hexdigest() if app.exists() else ""
    check("site/app.js rebuilds from the component source", code == 0 and after, f"{app.stat().st_size} bytes")
    check("the rebuilt site/app.js is byte-identical to the one in the repo", before == after, after[:12])


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    handler = functools.partial(Quiet, directory=str(ROOT / "site"))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def browser_checks():
    from playwright.sync_api import sync_playwright

    httpd = serve()
    url = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"
    problems = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        page.on("console", lambda m: m.type in ("error", "warning") and problems.append(m.text))
        page.on("pageerror", lambda e: problems.append(str(e)))
        page.goto(url)
        page.wait_for_selector("body[data-ready=yes]")
        page.wait_for_selector("[data-tile=gross]")

        label = page.locator("#what-runs").inner_text()
        check("page says what runs and that it is not a recording",
              "not a recording" in label and "open-source LWC" in label)
        cards = page.locator("nav.tours button")
        check("three tour cards are shown", cards.count() == 3, f"{cards.count()} cards")

        def tile(key):
            return page.locator(f"[data-tile={key}] .value").inner_text().strip()

        def open_tour(tour_id, name):
            page.locator(f"nav.tours button[data-id={tour_id}]").click()
            page.locator("h2", has_text=name).wait_for()

        open_tour("a01", "Salt and Static Tour")
        want = {"gross": "$78,223.75", "payout": "$68,039.44", "expenses": "$15,150.50", "net": "$52,888.94",
                "sell": "78.6%", "days": "5 / 5"}
        got = {k: tile(k) for k in want}
        check("Salt and Static Tour tiles equal the hand-worked numbers", got == want,
              ", ".join(f"{k} {v}" for k, v in got.items()))
        check("Salt and Static Tour shows 6 rows (one cancelled)",
              page.locator("tr[data-show]").count() == 6 and page.locator("tr.cancelled").count() == 1,
              f"{page.locator('tr[data-show]').count()} rows")

        def add_show(venue, date):
            page.select_option("select[data-field=venue]", venue)
            page.fill("input[data-field=date]", date)
            page.click("form button[type=submit]")

        add_show("v04", "2027-03-02")
        page.wait_for_selector("[data-id=form-error]")
        err = page.locator("[data-id=form-error]").inner_text()
        check("adding a second show on 2 March is refused as a double booking",
              err == "This tour already has a show on that date.", err)

        add_show("v04", "2027-04-01")
        page.locator("[data-id=form-error]", has_text="outside").wait_for()
        err = page.locator("[data-id=form-error]").inner_text()
        check("adding a show after the tour ends is refused", err == "The show date is outside the tour dates.", err)

        add_show("v04", "2027-03-07")
        page.wait_for_selector("[data-id=form-ok]")
        page.locator("tr[data-show]").nth(6).wait_for()
        got = {k: tile(k) for k in ("payout", "net", "days")}
        want = {"payout": "$73,039.44", "net": "$57,888.94", "days": "6 / 4"}
        check("a show on 7 March (where the cancelled show was) is added and the totals move", got == want,
              ", ".join(f"{k} {v}" for k, v in got.items()))

        page.select_option("select[data-id=s05]", "Confirmed")
        page.wait_for_selector("[data-id=row-error]")
        err = page.locator("[data-id=row-error]").inner_text()
        check("bringing back the cancelled 7 March show is refused (date now taken)",
              err == "This tour already has a show on that date.", err)

        page.select_option("select[data-id=s03]", "Played")
        page.locator("[data-id=row-error]").wait_for(state="detached")
        check("changing a show's status saves", page.locator("select[data-id=s03]").input_value() == "Played")

        open_tour("a02", "Winter Coast Run")
        budget = page.locator("[data-id=budget]").inner_text()
        check("Winter Coast Run is shown over budget by $600",
              budget == "Over budget by $600.00 (budget $9,000.00).", budget)
        check("the add-show form starts fresh on another tour",
              page.locator("[data-id=form-ok]").count() == 0
              and page.locator("select[data-field=venue]").input_value() == ""
              and page.locator("input[data-field=guarantee]").input_value() == "5000")

        check("no console errors or warnings", not problems, "; ".join(problems[:3]))
        browser.close()
    httpd.shutdown()


if __name__ == "__main__":
    offline_checks()
    if "--no-browser" not in sys.argv:
        browser_checks()
    print(f"\n{sum(results)} of {len(results)} checks passed")
    sys.exit(0 if all(results) else 1)
