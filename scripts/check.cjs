process.chdir(require('node:path').resolve(__dirname, '..'))
const {chromium}=require('./playwright.cjs')
;(async()=>{
const browser=await chromium.launch({headless:true})
const server=await require('./server.cjs')()
try{
const p=await browser.newPage({viewport:{width:1440,height:900}})
p.on('pageerror',e=>console.log('ERR',e.message))
p.on('console',e=>{if(e.type()==='error') console.log(e.text().slice(0,125))})
await p.goto(server.url)
await p.waitForFunction(()=>document.body.dataset.ready,null,{timeout:6000})
for(const [width,height] of [[1440,900],[390,844],[1280,800],[768,1024],[320,600],[1920,1080]]){
 await p.setViewportSize({width,height})
 await p.waitForTimeout(130)
 console.log(width,await p.evaluate(()=>[document.body.scrollWidth,document.getElementById("stage").clientHeight,document.getElementById("size").innerText,document.querySelector(".studio").getBoundingClientRect().bottom]))
 await p.screenshot({path:'previews/'+width+'.png'})
}
const full=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:.44})
await full.goto(p.url())
await full.waitForFunction(()=>document.body.dataset.ready)
await full.screenshot({path:'previews/full.png',fullPage:true})
await p.setViewportSize({width:1280,height:860})
await p.addStyleTag({content:'header{position:static}html{scroll-behavior:auto}'})
for(const id of ['scan','examples','pricing','compare','resources']){
  await p.locator('#'+id).screenshot({path:'previews/'+id+'.png'})
}
}finally{server.close();await browser.close()}
})()
