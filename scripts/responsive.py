"""Screenshot comparisons for a local production build. See RESPONSIVE.md."""
import argparse
import io
import os
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROUTES = ("/", "/peta", "/data", "/chat", "/entries", "/donasi",
          "/donasi/karhutla", "/profil", "/auth/login", "/pengaturan")
SIZES = ((360, 800), (768, 1024), (1440, 900))


def check(page, path, width, height, options):
    page.set_viewport_size({"width": width, "height": height})
    response = page.goto(options.url.rstrip("/") + path, wait_until="load")
    assert response.ok, (path, response.status)
    page.wait_for_function("document.fonts.status === 'loaded'")
    page.wait_for_timeout(350)
    name = f"{path.strip('/').replace('/', '-') or 'home'}-{width}.png"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
    dock = page.locator("nav[data-shell]")
    assert dock.is_visible() == (width < 1024), name
    if width < 1024:
        assert dock.locator("a").count() == 5
        assert not page.locator('button[class*="_fab"]').is_visible()
    if path != "/donasi/karhutla":
        rail = page.locator('nav[class*="_rail"]')
        assert rail.is_visible() == (width >= 1024), name
        assert page.locator("header[data-shell]").bounding_box()["y"] == 0, name
    if path == "/" and width == 360:
        for button in page.locator('main [class*="_hero"] a').all():
            box = button.bounding_box()
            assert box["height"] >= 44 and box["y"] + box["height"] <= dock.bounding_box()["y"]
            button.click(trial=True)
    shot = page.screenshot(animations="disabled", caret="hide")
    target = options.reference / name
    if options.update:
        target.write_bytes(shot)
        return
    if not target.exists():
        raise FileNotFoundError(f"Missing approved reference: {target}")
    with Image.open(target) as before, Image.open(io.BytesIO(shot)) as after:
        diff = ImageChops.difference(before.convert("RGB"), after.convert("RGB"))
        changed = sum(diff.convert("L").histogram()[24:])
        if changed > width * height * 0.003:
            options.output.mkdir(parents=True, exist_ok=True)
            (options.output / name).write_bytes(shot)
            diff.save(options.output / ("diff-" + name))
            raise AssertionError(f"{name} changed pixels = {changed}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:3000")
    parser.add_argument("--reference", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("visual-diffs"))
    parser.add_argument("--update", action="store_true")
    parser.add_argument("--theme", choices=["light", "dark"], default="dark")
    options = parser.parse_args()
    options.reference = options.reference / options.theme
    if options.update:
        options.reference.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for width, height in SIZES:
            page = browser.new_page(locale="id-ID", color_scheme=options.theme,
                                    reduced_motion="reduce", has_touch=width < 1024,
                                    is_mobile=width < 1024, device_scale_factor=1)
            # Local guest fixture. Avoid font and live data drift.
            page.route("https://**", lambda route: route.abort())
            for path in ROUTES:
                check(page, path, width, height, options)
                print("OK", path, width, flush=True)
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
