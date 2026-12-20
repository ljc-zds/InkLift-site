process.chdir(require('node:path').resolve(__dirname, '..'))
const {chromium}=require('./playwright.cjs')
const {spawn}=require('child_process')
const {once}=require('events')
;(async()=>{
const browser=await chromium.launch({headless:true})
const server=await require('./server.cjs')()
let ff
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
 await p.goto(server.url)
 await p.waitForFunction(()=>document.body.dataset.ready)
 await p.addStyleTag({content:`
 header,.intro,.subtool,main>div,main>section:not(#tool),footer{display:none}
 #tool{padding-top:130px}.studio{min-height:535px}
 #caption{position:absolute;top:0;left:3%;right:3%;height:130px;display:flex;align-items:center;justify-content:space-between}
 #caption strong{font-size:31px;letter-spacing:-1.1px}
 #counter{font-size:17px;background:#ffc018;font-weight:750;padding:8px 16px;border-radius:10px}
 #cursor{position:fixed;z-index:9999;pointer-events:none;display:none;filter:drop-shadow(1px 2px 3px #0004)}
 #cursor.down:before{position:absolute;content:'';left:-21px;top:-21px;width:42px;height:42px;background:#ffbf2244;border:2px solid #d99c00;border-radius:50%}
 #toast{bottom:12px}
 `})
 await p.evaluate(()=>{
 const d=document.createElement('div');d.id='caption'
 d.innerHTML=document.querySelector('.brand').outerHTML+'<strong>From paper to a transparent PNG</strong><span id="counter">Quick guide</span>'
 document.body.append(d)
 const mouse=document.createElement('div');mouse.id='cursor'
 mouse.innerHTML='<svg width="29" height="36" viewBox="0 0 29 36"><path d="M2 2 L25 19 L15 20 L20 31 L14 34 L9 23 L2 30 Z" fill="#161510" stroke="white" stroke-width="2.3" stroke-linejoin="round"/></svg>'
 document.body.append(mouse)
 })
 await p.waitForTimeout(120)
 await p.screenshot({path:'public/assets/demo-cover.jpg',quality:95})
 ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','12','-i','pipe:0','-vf','fps=24,format=yuv420p','-c:v','libx264','-crf','17','-preset','veryfast','-movflags','+faststart','public/assets/inklift-demo.mp4'],{stdio:['pipe','ignore','inherit']})
 let x=530,y=650,count=0
 const capture=async(n=1)=>{
 const data=await p.screenshot({type:'jpeg',quality:94})
 count+=n
 while(n--)if(!ff.stdin.write(data))await once(ff.stdin,'drain')
 }
 const step=(i,msg)=>p.evaluate(([i,msg])=>{
 document.querySelector('#caption strong').textContent=msg
 document.querySelector('#counter').textContent='0'+i+' / 04'
 },[i,msg])
 const coords=async(sel,frac=.5)=>{
 const r=await p.locator(sel).boundingBox()
 return [r.x+r.width*frac,r.y+r.height/2]
 }
 async function move(sel,n=12,frac=.5){
 const [a,b]=await coords(sel,frac)
 const oldX=x,oldY=y
 for(let i=1;i<=n;i++){
 const t=.5-.5*Math.cos(Math.PI*i/n)
 x=oldX+(a-oldX)*t;y=oldY+(b-oldY)*t
 await p.mouse.move(x,y)
 await p.evaluate(([x,y])=>Object.assign(document.getElementById('cursor').style,{display:'block',left:x+'px',top:y+'px'}),[x,y])
 await capture()
 }
 }
 const down=async(flag)=>{
 await p.evaluate(f=>document.getElementById('cursor').classList.toggle('down',f),flag)
 if(flag){await p.mouse.down();await capture(3)}
 else{await p.mouse.up();await capture(5)}
 }
 await step(1,'Choose a photo of your signature')
 await capture(10)
 await move('#drop .gold')
 const file=Buffer.from(await p.evaluate(()=>samples[1].toDataURL().split(',')[1]),'base64')
 const choose=p.waitForEvent('filechooser')
 await down(true);await down(false)
 await (await choose).setFiles({name:'signature.png',mimeType:'image/png',buffer:file})
 await p.waitForSelector('#clear')
 await capture(12)
 await step(2,'Drag the divider to check the edges')
 await move('#split span')
 await down(true);await move('#stage',14,.91);await move('#stage',21,.08);await move('#stage',10,.5);await down(false)
 await step(3,'Adjust the cleanup and choose an ink color')
 await move('#cleanup',12,.45);await down(true);await move('#cleanup',10,.66);await down(false)
 await move('[title="Blue"]',9);await down(true);await down(false);await capture(12)
 await step(4,'Download your transparent PNG')
 await move('#download',14);const dl=p.waitForEvent('download')
 await down(true);await down(false);await dl
 await capture(23)
 ff.stdin.end()
 console.log('frames',count,'seconds',count/12,'ffmpeg',await once(ff,'exit'))
}finally{if(ff&&!ff.stdin.writableEnded)ff.stdin.end();server.close();await browser.close()}
})()
