const {chromium}=require('./playwright.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const pages=require('./pages.cjs')
const {redirects}=require('./tasks.cjs')
;(async()=>{
 const browser=await chromium.launch()
 const root=process.argv[2]||'public'
 const server=await require('./server.cjs')(root)
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  assert.deepEqual(pages.map(t=>t.slug),['','extract-signature-from-pdf/','signature-background-remover/'])
  const origin=new URL(process.env.SITE_URL||'https://extractsignature.com').origin
  const map=fs.readFileSync('public/sitemap.xml','utf8')
  assert.deepEqual([...map.matchAll(/<loc>([^<]+)/g)].map(m=>m[1]),pages.map(t=>origin+'/'+t.slug))
  for(const page of pages){
    await p.goto(server.url+page.slug)
    await p.waitForSelector('body[data-ready]')
    assert.equal(await p.locator('h1').count(),1)
    assert.equal(await p.title(),page.title)
    assert.equal(await p.locator('nav a[aria-current="page"]').count(),1)
    if(root==='public')assert.equal(await p.getAttribute('link[rel=canonical]','href'),origin+'/'+page.slug)
    const links=await p.locator('a[href]').evaluateAll(els=>els.filter(el=>el.origin===location.origin).map(el=>el.pathname))
    for(const {from} of redirects)assert(!links.includes(from),from)
    for(const other of pages)assert(links.includes('/'+other.slug))
    if(page.id==='home'){
      assert.match(page.title,/Extract Signature from Image/i)
      assert.match(await p.innerText('h1'),/Signature Extractor/i)
      assert(await p.isVisible('#scan'))
      assert(await p.isVisible('#crop-guide'))
    }
    for(const width of [320,390,768,930,1024,1280]){
      await p.setViewportSize({width,height:820})
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.id+' '+width)
      if(width===320){
        await p.click('#menu')
        assert(await p.isVisible('nav [aria-current]'))
        await p.keyboard.press('Escape')
        assert(await p.isHidden('#nav'))
      }
    }
  }
  for(const {from,to} of redirects){
    await p.goto(server.url+from.slice(1))
    await p.waitForURL(server.url+to.slice(1))
    await p.waitForSelector('body[data-ready]')
  }
  assert.deepEqual(errors,[])
  console.log('PASS three pages, metadata, navigation, six retired URLs and sitemap')
 }finally{server.close();await browser.close()}
})()
