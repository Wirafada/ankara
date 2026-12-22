"""Smoke tests for a local next start on port 3188. No live Gemini calls."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:3188"

def check(page, width):
    page.set_default_timeout(5000)
    page.route("https://**", lambda r: r.abort())
    if width==1440:
        page.goto(BASE+"/",wait_until="networkidle")
        fab = page.locator('button[aria-controls="tanya-ankara"]')
        fab.click()
        panel = page.locator("#tanya-ankara")
        expect(panel).to_be_visible()
        panel.locator("header button").click()
        fab.press("Enter")
        with page.expect_response("**/api/agent/ask"):
            panel.locator("form input").fill("IKU Jakarta 2024")
            panel.locator("form button").click()
        expect(panel.locator("li").first).to_be_visible()
        panel.locator("form input").fill("IKU Jatim 2023")
        panel.locator("header a").click()
        page.wait_for_url("**/chat")
        expect(page.locator("#question")).to_have_value("IKU Jatim 2023")
    page.goto(BASE+"/chat", wait_until="networkidle")
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    fits()
    main = page.locator("main:visible")
    new = main.locator("aside > button")
    box = main.locator("#question")
    chips = main.locator("form button")
    box.fill("x")
    expect(chips.last).to_be_disabled()
    chips.first.click()
    expect(chips.first).to_have_attribute("aria-pressed","true")
    box.fill("Bandingkan IKU Jakarta dan Jabar 2024")
    with page.expect_response("**/api/tanya") as response:
        chips.last.click()
    assert response.value.request.post_data_json["deep"]
    assert len(response.value.json()["sources"]) == 2
    expect(main.locator('a[target="_blank"]').first).to_be_visible()
    fits()
    new.click()
    main.locator("aside summary").click()
    with page.expect_response("**/api/tanya"):
        main.locator("aside li button").first.click()
    new.click()
    page.route("**/api/tanya", lambda r:r.fulfill(status=503,body="{}"))
    box.fill("IKU Jakarta 2024")
    box.press("Enter")
    retry = main.get_by_role('button', name='Coba lagi')
    expect(retry).to_be_visible()
    page.unroute("**/api/tanya")
    with page.expect_response("**/api/tanya"):
        retry.click()
    new.click()
    for i, url in enumerate(["tanya","agent/ask","tanya"]):
        with page.expect_response("**/api/"+url) as res:
            main.locator('[class*="suggest"] button').nth(i).click()
        assert res.value.ok, (i,res.value.status)
        new.click()
    if width==360:
        for i,url in enumerate(["tanya","tanya","dana?*","agent/ask","tanya","tanya"]):
            with page.expect_response("**/api/"+url):
                main.locator('[class*="askScroll"] [class*="chips"] button').nth(i).click()
            new.click()
        pending=[]
        page.route("**/api/tanya",lambda route:pending.append(route))
        box.fill("IKU Jabar 2024")
        chips.last.click()
        main.get_by_role("button",name="Hentikan").click()
        expect(retry).to_be_visible()
        page.unroute("**/api/tanya")
        for route in pending:
            route.abort()
        new.click()
        box.fill("IKU Jakarta 1990")
        chips.last.click()
        expect(main.get_by_text("Satu Data Indonesia",exact=False)).to_be_visible()
        new.click()
        main.locator("aside summary").click()
        main.locator('aside a[href="/kurasi"]').click()
        page.wait_for_url("**/kurasi")
        page.goto(BASE+"/chat",wait_until="networkidle")
    main.locator("form a").click()
    page.wait_for_url("**/baca")
    page.goto(BASE+"/tulis",wait_until="networkidle")
    fits()
    body = main.locator("textarea")
    buttons = main.locator('aside [class*="helperBtns"] button')
    expect(buttons.first).to_be_disabled()
    body.fill("Jakarta  memiliki 20 taman. Apakah itu cukup?")
    out = main.locator('[class*="helperOut"]')
    for i in range(4):
        buttons.nth(i).click()
        expect(out).to_be_visible()
        assert out.inner_text()
        fits()
    page.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.saved=s}})")
    main.get_by_role("button",name="Salin",exact=True).click()
    assert page.evaluate("window.saved")==out.inner_text()
    buttons.first.click()
    main.locator("aside button").last.click()
    assert main.locator('input[maxlength="140"]').input_value()
    buttons.nth(1).click()
    main.locator("aside button").last.click()
    expect(body).to_have_value("Jakarta memiliki 20 taman. Apakah itu cukup?")
    page.route("**/api/tulis",lambda r:r.fulfill(status=503,body="{}"))
    main.locator("aside input[type=checkbox]").check()
    buttons.nth(3).click()
    expect(out).to_be_visible()
    body.fill("Revisi baru")
    expect(out).to_have_count(0)
    print(width,"OK",flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width in map(int,os.getenv("WIDTHS","320 360 768 1440").split()):
        page=browser.new_page(viewport={"width":width,"height":800},locale="id-ID",has_touch=width<1000)
        check(page,width)
        page.close()
    browser.close()
