import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 url='http://127.0.0.1:3188'
 for width in [360,1280,320,390,768]:
  page=b.new_page(viewport={'width':width,'height':850},has_touch=True,is_mobile=width<768)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('https://**',lambda r:r.abort())
  page.set_default_timeout(4000)
  l=page.locator
  page.on('dialog',lambda d:d.accept())
  def check():
   assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth'),page.url
  def go(path):
   page.goto(url+path,wait_until='networkidle')
   check()
  def btn(text):
   page.get_by_role('button',name=text,exact=True).click()
  def state():return page.evaluate("JSON.parse(sessionStorage.getItem('ankara.guest.v1'))")
  go('/entries/air')
  assert not state()
  btn('Simpan bacaan')
  go('/profil')
  assert len(state()['saved'])==1
  l('input[type=checkbox]').check()
  l('input[maxlength="36"]').fill('Tamu Satu')
  go('/entries/udara')
  assert state()['events'][0]['article']=='udara'
  go('/chat')
  l('input').fill("query_sensitive")
  l('input').press('Enter')
  assert 'query_sensitive' not in str(state()) and state()['events'][0]['kind']=='ask'
  go('/profil')
  btn('Riwayat baca')
  assert l('ol li').count()==1
  btn('Hapus')
  assert len(state()['events'])==1
  l('input[type=checkbox]').uncheck()
  go('/entries/karhutla')
  assert len(state()['events'])==1
  go('/tulis')
  l('textarea').fill('Catatan tamu')
  l('input[type=file]').set_input_files({'name':'test.png','mimeType':'image/png','buffer':page.screenshot()})
  l('article img, section img').first.wait_for()
  btn('Simpan draf')
  go('/tulis')
  assert l('textarea').input_value()=='Catatan tamu'
  btn('Pratinjau')
  check()
  go('/donasi')
  assert page.get_by_text('Pembayaran belum aktif').is_disabled()
  assert page.get_by_role("button",name="Bagikan",exact=True).bounding_box()["height"] < 60
  btn('DKI Jakarta')
  btn('Simpan')
  assert state()['campaigns']==['udara']
  page.get_by_text('Donasi saya',exact=True).click()
  assert page.get_by_role('button',name='Membaca udara kota').is_visible()
  btn('Jawa Barat')
  page.get_by_text('Cerita kampanye',exact=True).click()
  assert l('a[href="/entries/air"]').is_visible()
  check()
  page.evaluate("Object.defineProperty(navigator,'share',{value:async o=>window.shared=o.url})")
  btn('Bagikan')
  assert page.evaluate('window.shared')==url+'/donasi#sungai'
  l('input').last.fill('150000')
  assert 'melebihi' in l('section output').inner_text()
  go('/donasi/admin')
  assert page.request.post(url+'/api/dana',data={}).status==401
  assert page.request.get(url+'/api/dana').status==503
  go('/profil')
  btn('Hapus riwayat')
  assert not state()['events'] and len(state()['saved'])==1
  btn('Akhiri sesi')
  page.wait_for_url(url+'/')
  assert not state()
  assert not errors,errors
  go('/chat')
  btn('Dana Jakarta')
  page.get_by_text('Data dana belum terhubung',exact=False).wait_for()
  page.route('**/api/dana',lambda r:r.fulfill(json={'rows':[
   {'id':'a','region':'DKI Jakarta','category':0,'amount':75000},
   {'id':'b','region':'DKI Jakarta','category':2,'amount':20000},
   {'id':'c','region':'Jawa Barat','category':0,'amount':90000}]}))
  l('input').fill('saldo Jakarta?')
  l('input').press('Enter')
  page.get_by_text('55.000',exact=False).wait_for()
  assert l('a[href="/donasi#d-a"]').count()==1
  assert not errors,errors
  page.route('**/api/dana',lambda r:r.fulfill(json={'partner':{'name':'Uji','region':'DKI Jakarta','host':'example.org','href':'https://example.org/campaign/test'},'rows':[
   {'id':'z','region':'DKI Jakarta','category':0,'amount':70000,'occurred':'2026-12-10','description':'Contoh penerimaan','decided_at':'2026-12-11','media':'image/jpeg'}]}))
  go('/donasi#udara')
  assert l('a[href="https://example.org/campaign/test"]').is_visible()
  page.get_by_text('Kabar terbaru · 1').click()
  l('a[href="#d-z"]').first.click()
  assert l('#d-z').is_visible()
  btn('Kalimantan Tengah')
  assert not l('a[href="https://example.org/campaign/test"]').count()
  check()
  assert not errors,errors
  print(width,'pass')
  page.close()
 b.close()
