import os
from playwright.sync_api import sync_playwright

contrast = """() => {
const lum = c=>c.match(/[0-9.]+/g).slice(0,3).map(x=>x/255).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
return Math.min(...[...document.querySelectorAll('.sketch *')].filter(el=>el.offsetWidth&&el.offsetHeight&&!el.closest('.cover')&&[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(el=>{
let bg=el;
while(getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;
let a=lum(getComputedStyle(el).color),b=lum(getComputedStyle(bg).backgroundColor);
return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}))
}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
 for width in [320,360,390,768,1280]:
  page=b.new_page(viewport={"width":width,"height":850},color_scheme="light",reduced_motion="reduce" if width==320 else "no-preference")
  errors=[]
  page.on("pageerror",lambda e: errors.append(str(e)))
  page.route("https://**",lambda r:r.abort())
  page.set_default_timeout(3500)
  page.goto(os.getenv("DEMO","http://127.0.0.1:3188/donasi/karhutla"),wait_until="networkidle")
  l=page.locator
  def click(label): page.get_by_text(label,exact=True).first.click()
  def check():
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   ratio=page.evaluate(contrast)
   assert ratio>=4.5,ratio
   return round(ratio,2)
  light=check()
  l(".sketch header button").click()
  dark=check()
  page.wait_for_timeout(95)
  check()
  click("Pustaka aksara Jawa · ꦗꦮ")
  click("ꦩꦸꦒ ꦱ꧀ꦭꦩꦼꦠ꧀")
  assert l("textarea").input_value()=="ꦩꦸꦒ ꦱ꧀ꦭꦩꦼꦠ꧀"
  assert page.evaluate("document.fonts.check('22px Jawa','ꦗꦮ')")
  click("Kirim di demo")
  assert l("article").count()==2
  click("Edit")
  l("textarea").fill("Semoga aman")
  l("input[type=checkbox]").uncheck()
  l("form input:not([type=checkbox])").fill("Nia")
  l("form button").first.click()
  assert l("article").first.inner_text().startswith("Nia")
  l("article button").first.click()
  assert l("article button").first.get_attribute("aria-pressed")=="true"
  click("Hapus")
  click("Batal")
  click("Hapus")
  l('[role=alert] button').first.click()
  assert l("article").count()==1
  for i in range(4):
   l(".actions button").first.click()
   l("dialog input").fill("0")
   assert l(".methods button").nth(i).is_disabled()
   l("dialog input").fill("25000")
   check()
   l(".methods button").nth(i).click()
   assert "Ups" in l("dialog").inner_text()
   click("Tutup")
  l(".actions button").last.click()
  if width!=320:click("Lewati")
  page.get_by_text("Ups,",exact=False).wait_for(timeout=6500)
  click("Tutup")
  for locale in ["en","ja","id"]:
   l(".sketch select").first.select_option(locale)
   l(".sketch select").last.select_option("1")
   check()
  assert not errors,errors
  print(width,light,dark,"pass",flush=True)
  page.close()
 b.close()
