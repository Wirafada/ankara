"""Run with Playwright Chromium against next start -p 3188. Install Noto Sans Javanese locally for offline checks."""
import os
from playwright.sync_api import sync_playwright

CHECK = """async ([font, size])=>{
  const root = document.documentElement;
  root.dataset.font=font;
  root.dataset.size=String(size);
  const frame=()=>new Promise(requestAnimationFrame);
  await frame();
  await document.fonts.ready;
  await frame();
  const h=document.querySelector('main h1'), copy=h.parentElement;
  const issues=[];
  if(root.scrollWidth>innerWidth+1)issues.push('page '+root.scrollWidth);
  if(copy.scrollWidth>copy.clientWidth+1)issues.push('hero '+copy.scrollWidth);
  for(const node of [h,h.nextElementSibling,...copy.querySelectorAll('a'),...document.querySelectorAll('nav[data-shell] a')]){
    if(!node.getClientRects().length)continue;
    const c=getComputedStyle(node);
    const ratio=parseFloat(c.lineHeight)/parseFloat(c.fontSize);
    if(root.dataset.script==='aksara' && !(ratio>=2.1 && c.letterSpacing==='normal'))issues.push('spacing '+node.tagName+' '+ratio);
    if(node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1)issues.push('clipped '+node.textContent.slice(0,16));
    if(node.closest('nav[data-shell]') && node.getBoundingClientRect().bottom>innerHeight+1)issues.push('dock');
  }
  if(root.lang==='ar' && root.dir!=='rtl')issues.push('RTL');
  if(root.dataset.dual!==undefined && root.lang==='id'){
    const c=getComputedStyle(h,'::after');
    if(!h.dataset.aksara || parseFloat(c.lineHeight)/parseFloat(c.fontSize)<2.1)issues.push('dual');
  }
  return issues;
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(locale="id-ID", reduced_motion="reduce")
    page.set_default_timeout(8000)
    page.add_init_script("""localStorage.setItem('ankara.prefs.v1',JSON.stringify({dual:true,aksara:true}))""")
    page.goto("http://127.0.0.1:3188/",wait_until="networkidle")
    failures=[]
    cases=0
    for language in ("jv","ar","ja","ko","zh","de","en","nl","id"):
        page.locator("header[data-shell] select").first.evaluate("""(el,s)=>{
          el.value=s;el.dispatchEvent(new Event('change',{bubbles:true}))
        }""",language)
        page.wait_for_function("lang=>document.documentElement.lang===lang",arg=language)
        page.wait_for_timeout(120)
        for width,size in [(320,1),(360,1),(768,1),(1024,1),(1440,1),(320,3)]:
            page.set_viewport_size({"width":width,"height":850})
            for font in ("nusantara","modern","terbaca","mesin"):
                issues=page.evaluate(CHECK,[font,size])
                cases+=1
                if issues:
                    failures.append((language,width,size,font,issues))
        print(language,cases,len(failures),flush=True)
    browser.close()
    assert not failures,failures[:8]
