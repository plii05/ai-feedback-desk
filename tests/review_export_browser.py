"""Exercise the static demo in Chrome and inspect the downloaded briefing."""
import os
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class ReviewExportTest(unittest.TestCase):
    def test_review_and_export(self):
        dist = Path(__file__).resolve().parents[1] / "dist"
        handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch(channel="chrome", executable_path=os.getenv("CHROME_PATH"))
                    for language in ("en", "zh"):
                        with self.subTest(language=language):
                            context = browser.new_context(accept_downloads=True)
                            try:
                                self.check_briefing(context.new_page(), server.server_port, language)
                            finally:
                                context.close()
                    browser.close()
            finally:
                server.shutdown()

    def check_briefing(self, page, port, language):
        page.goto(f"http://127.0.0.1:{port}/#review")
        page.locator(f'[data-language="{language}"]').click()
        page.locator('[data-action="select"][data-id="settings"]').click()
        removed = "https://github.com/microsoft/PowerToys/issues/52364"
        retained = "https://github.com/microsoft/PowerToys/issues/52204"
        expect(page.locator(f'.evidence a[href="{removed}"]')).to_be_visible()
        page.locator('[data-action="split"][data-id="52364"]').click()
        page.locator('dialog [data-action="confirm-split"]').click()
        expect(page.locator(f'.evidence a[href="{removed}"]')).to_have_count(0)
        expect(page.locator(f'.evidence a[href="{retained}"]')).to_be_visible()
        expect(page.locator("#topic-stage")).to_have_value("pending")
        page.locator('[data-action="verify"]').click()
        expect(page.locator("#topic-stage")).to_have_value("confirmed")

        page.reload()
        page.locator('[data-action="select"][data-id="settings"]').click()
        expect(page.locator("#topic-stage")).to_have_value("confirmed")
        page.locator('[data-page="report"]').click()
        page.locator('[data-report-theme="settings"]').check()
        with page.expect_download() as event:
            page.locator('[data-action="export"]').click()
        download = event.value
        self.assertEqual(download.suggested_filename, f"feedback-briefing-{language}.md")
        with TemporaryDirectory() as folder:
            path = Path(folder) / download.suggested_filename
            download.save_as(path)
            markdown = path.read_text(encoding="utf-8")
        self.assertIn(f"](<{retained}>)", markdown)
        self.assertNotIn(removed, markdown)


if __name__ == "__main__":
    unittest.main()
