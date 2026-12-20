import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    base=os.getenv("ANKARA_URL","http://127.0.0.1:3188")
    for width in [360,320,390,768,1280]:
        page=browser.new_page(viewport={"width":width,"height":800},color_scheme="light")
        c=page.context.new_cdp_session(page)
        c.send("Network.enable")
        c.send("Network.setBlockedURLs",{"urls":["https://*"]})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.set_default_timeout(15000)
        def go(path):
            page.goto(base+path,wait_until="domcontentloaded")
            page.locator("main").first.wait_for()
            page.wait_for_timeout(450)
        def check():
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),page.url
        def button(name):
            page.get_by_role("button",name=name,exact=True).first.click()
        def see(text):
            page.get_by_text(text,exact=False).first.wait_for()
        go("/")
        if width==360:
            page.wait_for_timeout(550)
            print("first datum",page.locator("dd").first.bounding_box()["y"],page.evaluate("""() => {
              const ar=[...performance.getEntriesByType("navigation"),...performance.getEntriesByType("resource")].filter(x=>x.name.startsWith(location.origin));
              return [ar.length,Math.round(ar.reduce((sum,r)=>sum+r.transferSize,0)/1024),ar.filter(r=>r.name.includes("?_rsc")).length]}"""),flush=True)
        page.locator("select").last.select_option(label="Papua Tengah")
        see("Panel utama tetap menampilkan Kalimantan Tengah")
        check()
        go("/chat")
        button("Pantau Kalteng 7 hari")
        see("Tidak ada data harian")
        assert not page.get_by_text("213,71",exact=False).count()
        check()
        button("Periksa arsip 2024")
        see("213,71")
        see("93,09")
        check()
        page.locator("input").first.fill("Periksa karhutla Jakarta 2024")
        page.locator("input").first.press("Enter")
        see("Seri pembanding belum lengkap")
        check()
        go("/kurasi")
        see("Layanan petugas belum dikonfigurasi")
        check()
        go("/entries")
        see("Laporan kurasi belum terhubung")
        go("/donasi")
        page.locator("header select").select_option("gelap")
        page.locator('a[href="/donasi/karhutla"]').click()
        page.locator('main.sketch[data-mode="gelap"]').wait_for()
        check()
        assert not errors,errors
        print(width,"pass",flush=True)
        page.close()
    browser.close()
