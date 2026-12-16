"""Takes the screenshots in shots/ from the static page, at 1280x800 in Chromium.

  python tools/shots.py

These show the real Lightning components running in the browser against the JavaScript stand-in for Apex,
not a Salesforce org.
"""
import functools
import http.server
import pathlib
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "shots"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "site")))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        page.goto(f"http://127.0.0.1:{httpd.server_address[1]}/index.html")
        page.wait_for_selector("body[data-ready=yes]")

        def open_tour(tour_id, name):
            page.locator(f"nav.tours button[data-id={tour_id}]").click()
            page.locator("h2", has_text=name).wait_for()

        def add_show(venue, date):
            page.select_option("select[data-field=venue]", venue)
            page.fill("input[data-field=date]", date)
            page.click("form button[type=submit]")

        open_tour("a01", "Salt and Static Tour")
        page.screenshot(path=OUT / "roadie-1-tour-board.png")

        add_show("v04", "2027-03-02")
        page.wait_for_selector("[data-id=form-error]")
        page.locator("form").scroll_into_view_if_needed()
        page.screenshot(path=OUT / "roadie-2-double-booking-refused.png")

        add_show("v04", "2027-03-07")
        page.wait_for_selector("[data-id=form-ok]")
        page.evaluate("window.scrollTo(0, 0)")
        page.screenshot(path=OUT / "roadie-3-show-added.png")

        open_tour("a02", "Winter Coast Run")
        page.screenshot(path=OUT / "roadie-4-over-budget.png")
        browser.close()
    httpd.shutdown()
    for p in sorted(OUT.glob("*.png")):
        print(p.relative_to(ROOT))


if __name__ == "__main__":
    main()
