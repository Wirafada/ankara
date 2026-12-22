"""Run against next start -p 3188 with Playwright Chromium."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for mode,width,height in [
        ("full",360,800),("full",1440,900),("lite",320,568),
        ("reduce",768,1024),("full",844,390),("full",1920,1080),
    ]:
        page = browser.new_page(viewport={"width":width,"height":height},has_touch=width<1000,
            reduced_motion="reduce" if mode=="reduce" else "no-preference")
        page.set_default_timeout(7000)
        page.route("https://**",lambda route:route.abort())
        page.add_init_script("""localStorage.setItem('ankara.prefs.v1',JSON.stringify({render:'%s'}))""" %
                             ("lite" if mode=="lite" else "full"))
        page.goto("http://127.0.0.1:3188/",wait_until="networkidle")
        bird = page.locator("[data-bird]")
        expect(bird).to_be_hidden()
        expect(bird).to_have_css("pointer-events","none")
        page.locator("header[data-shell]:visible > button").first.click()
        held = []
        page.route("**/data?*",lambda route:held.append(route))
        page.locator('dialog[open] a[href="/data"]').click()
        expect(bird).to_be_visible()
        page.wait_for_timeout(300)
        active = bird.evaluate("el=>el.getAnimations({subtree:true}).filter(a=>a instanceof CSSAnimation).length")
        assert (active>0)==(mode=="full"), (active,mode)
        def centered():
            rect = bird.bounding_box()
            assert abs(rect["x"]+rect["width"]/2-width/2)<1
            assert abs(rect["y"]+rect["height"]/2-height/2)<1
            expect(bird).to_have_css("background-color","rgba(0, 0, 0, 0)")
            expect(bird).to_have_css("border-top-width","0px")
            assert bird.evaluate("""node => {
                const color = getComputedStyle(node).color
                return [...node.querySelectorAll("path,circle")].every(el =>
                    [getComputedStyle(el).fill,getComputedStyle(el).stroke].every(x=>x==="none"||x===color))
            }""")
        centered()
        assert held
        page.unroute("**/data?*")
        for request in held:
            request.continue_()
        page.wait_for_url("**/data")
        expect(page.locator("main:visible h1")).to_be_visible()
        if mode=="full":
            expect(bird).to_be_visible()
            centered()
        expect(bird).to_be_hidden()
        page.wait_for_function("document.querySelector('[data-bird]').getAnimations({subtree:true}).length===0")
        assert not page.evaluate("document.documentElement.scrollWidth>innerWidth")
        print(width,mode,"OK",flush=True)
        page.close()
    browser.close()
