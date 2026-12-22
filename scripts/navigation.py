"""Run against next start on port 3188 with Playwright Chromium."""
import os
from playwright.sync_api import sync_playwright


def check(browser, mode):
    page = browser.new_page(locale="id-ID", viewport={"width": 1366, "height": 768},
                            reduced_motion="reduce")
    page.route("https://**", lambda route: route.abort())
    page.set_default_timeout(8000)
    page.add_init_script("""
        Object.defineProperty(navigator.connection, 'effectiveType', {value: '%s'});
        Object.defineProperty(navigator.connection, 'saveData', {value: %s});
        localStorage.setItem('ankara.prefs.v1', JSON.stringify({render: '%s'}));
        window.sawProgress = false;
        new MutationObserver(() => {
            if (document.querySelector('[data-nav-progress]')) window.sawProgress = true;
        }).observe(document, {childList:true, subtree:true});
    """ % ("3g" if mode == "slow" else "4g", "true" if mode == "save" else "false",
           "lite" if mode == "lite" else "full"))
    page.goto("http://127.0.0.1:3188/", wait_until="networkidle")
    cdp = page.context.new_cdp_session(page)
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", dict(
        offline=False, latency=150, downloadThroughput=200000, uploadThroughput=90000))
    menu = page.locator("header[data-shell]:visible > button").first
    menu.click()
    link = page.locator('dialog[open] a[href="/data"]')
    requests = []
    page.on("request", lambda req: requests.append(req.url) if "/data?" in req.url else None)
    link.hover()
    page.wait_for_timeout(1050)
    assert bool(requests) == (mode == "full"), (mode, requests)
    link.click()
    page.wait_for_url("**/data")
    page.locator("main:visible h1").wait_for()
    page.locator("[data-nav-progress]").first.wait_for(state="detached")
    if mode != "full":
        assert page.evaluate("window.sawProgress"), mode
    page.go_back()
    menu.click()
    page.keyboard.press("Escape")
    page.locator("dialog[open]").wait_for(state="hidden")
    assert menu.evaluate("el => document.activeElement === el")
    page.close()
    print(mode, "OK")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for profile in ("lite", "full", "save", "slow"):
            check(chromium, profile)
        chromium.close()
