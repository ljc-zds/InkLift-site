'use strict'
const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q))
const create=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const context=c=>c.getContext('2d',{willReadFrequently:true})
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const press=(buttons,active)=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===active)))
let source,working,displaySource,mask,output,box,example=0,filename='',mode='compare',ink='#171717',zoom=1
let pan={x:0,y:0},rect,selection,split=50,cropping=false,samples=[],loadSeq=0
let noticeTimer,frame,pdfPageImage=null
const stage=$('stage'),preview=$('preview')
const toolPage=document.body.dataset.page
const sampleButtons=all('[data-sample]')
const defaultSample=toolPage==='remover'?1:0
let group=toolPage,deskPhoto=null
function setCaptions(id){
  if(!$('sampleGroup'))return
  $('sampleGroup').value=id
  const [choices,initial=0]=JSON.parse($('sampleGroup').selectedOptions[0].dataset.set)
  for(const [i,b] of sampleButtons.entries()){
    const [label,tone='black',view='']=choices[i]
    b.dataset.tone=tone
    b.dataset.view=view
    b.setAttribute('aria-label',label+' sample')
    b.querySelector('span').textContent=label
  }
  return initial
}
setCaptions(toolPage)
function sampleInk(n){
  if(toolPage==='pdf'&&n===0)return '#182c5b'
  const tone=sampleButtons[n]?.dataset.tone||'black'
  return document.querySelector('#inks [title="'+tone+'" i]').dataset.ink
}
function sampleView(n){return sampleButtons[n]?.dataset.view}
function paperColor(view){
  return backgrounds.find(b=>b.title===view)?.dataset.bg||''
}
function freePreview(view){
  return {jpg:'#fff',copy:'#fff9e7'}[view]||''
}
function toast(t){
  $('toast').hidden=false;$('toast').textContent=t
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').hidden=true,3600)
}
function color(hex){
  ink=hex
  const swatches=all('[data-ink],.custom')
  press(swatches,swatches.find(b=>b.dataset.ink===ink)||document.querySelector('.custom'))
}
function resetZoom(){zoom=1;pan={x:0,y:0}}
function setSplit(v){
  split=clamp(v,0,100)
  if(split===0||split===100)stage.dataset.edge=split===0?'left':'right'
  else delete stage.dataset.edge
  stage.style.setProperty('--split',split+'%')
  $('split').setAttribute('aria-valuenow',Math.round(split))
}
function setMode(value){
  mode=stage.dataset.mode=value
  press(all('button[data-mode]'),document.querySelector('button[data-mode="'+mode+'"]'))
}
function setImage(img,n,name,fromPDF=false,display=img){
  if(!fromPDF)window.pdfPicker?.clear()
  ++loadSeq
  source=img;displaySource=display||img;example=n;filename=name
  $('fileName').textContent=name
  $('clear').hidden=n>=0
  press(all('[data-sample]'),all('[data-sample]')[n])
  reset()
}
function sample(n){
  const name=toolPage==='pdf'?'Studio North.pdf · Page 2':all('[data-sample]')[n].getAttribute('aria-label')
  if(samples[n])setImage(samples[n],n,name,false,toolPage==='pdf'?pdfPageImage:samples[n])
}
function reset(){
  if(!source)return
  endCrop()
  for(const el of all('[type=range]')){el.value=el.defaultValue;paintRange(el)}
  color(sampleInk(example))
  $('trim').checked=true
  setMode('compare');setSplit(50)
  changeWorking(source)
  const view=sampleView(example)
  press(all('[data-profile],[data-preset]'),null)
  if(toolPage==='pdf'&&example>=0)$('pageSource').textContent='Browse sample PDF'
  if(toolPage==='home'){
    stage.style.background=''
    for(const b of all('.export button'))b.classList.remove('suggested')
    if(group==='crop'&&example>=0)$('crop').click()
    if(group==='image'&&example>=0)chooseProfile(example)
    if(group==='free'&&view){
      stage.style.background=freePreview(view)
      $(view==='png'?'download':view).classList.add('suggested')
      setMode('result')
    }
  }
  if(toolPage==='remover'){
    $('showLine').checked=false
    stage.classList.remove('linePreview')
    press(backgrounds,backgrounds[0])
    stage.style.background=''
    if(group==='cleanup'&&example>=0)choosePreset([0,2,1][example])
    else if(group==='png'&&view)backgrounds.find(b=>b.title===view).click()
    else chooseProfile(example<0?0:[1,2,1][example])
  }
}
function changeWorking(input){
  working=input
  if($('cropSize'))$('cropSize').parentNode.hidden=!cropping&&working===source
  resetZoom()
  mask=analyze(working)
  render()
}
// Estimate local paper brightness in a small map. A maximum filter fills
// gaps under pen strokes before bilinear interpolation to source dimensions.
function analyze(image){
  const {width:w,height:h}=image
  const factor=Math.min(1,160/Math.max(w,h))
  const tw=Math.max(1,Math.round(w*factor)),th=Math.max(1,Math.round(h*factor))
  const mini=create(tw,th),ctx=context(mini)
  ctx.fillStyle='white';ctx.fillRect(0,0,tw,th);ctx.drawImage(image,0,0,tw,th)
  const pix=ctx.getImageData(0,0,tw,th).data
  const bg=new Float32Array(tw*th)
  let ceiling=0
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
    let v=0
    for(let j=Math.max(0,y-5);j<=Math.min(th-1,y+5);j++)
      for(let i=Math.max(0,x-5);i<=Math.min(tw-1,x+5);i++){
        let k=4*(j*tw+i)
        v=Math.max(v,pix[k]*.27+pix[k+1]*.6+pix[k+2]*.13)
      }
    bg[y*tw+x]=v;ceiling=Math.max(ceiling,v)
  }
  const src=context(image).getImageData(0,0,w,h).data,out=new Uint8Array(w*h)
  for(let y=0;y<h;y++){
    const fy=y*th/h,top=Math.floor(fy),bottom=Math.min(th-1,top+1),v=fy-top
    for(let x=0;x<w;x++){
      const fx=x*tw/w,l=Math.floor(fx),r=Math.min(tw-1,l+1),u=fx-l
      let white=(bg[top*tw+l]*(1-u)+bg[top*tw+r]*u)*(1-v)+(bg[bottom*tw+l]*(1-u)+bg[bottom*tw+r]*u)*v
      white=Math.max(white,ceiling*.68,64)
      const i=y*w+x,k=4*i,lum=src[k]*.27+src[k+1]*.6+src[k+2]*.13
      out[i]=Math.max(0,1-lum/white)*src[k+3]
    }
  }
  return out
}
function processMask(m,w,h,shade,cleanup=45,power=80,smooth=25){
  const result=create(w,h),ctx=context(result),data=ctx.createImageData(w,h),px=data.data
  const r=parseInt(shade.slice(1,3),16),g=parseInt(shade.slice(3,5),16),b=parseInt(shade.slice(5),16)
  const cutoff=3+cleanup*cleanup*.011,scale=(.55+power*.022)/(255-cutoff)
  const blur=smooth/145
  let x1=w,y1=h,x2=-1,y2=-1
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    let depth=m[i]
    if(blur&&x>0&&x<w-1&&y>0&&y<h-1) depth=depth*(1-blur)+(m[i-1]+m[i+1]+m[i-w]+m[i+w])*blur*.25
    if(depth<=cutoff)continue
    const a=clamp((depth-cutoff)*scale)
    const opacity=(a*a*(3-2*a)*.65+a*.35)*255
    if(opacity<4)continue
    const k=i*4;px[k]=r;px[k+1]=g;px[k+2]=b;px[k+3]=opacity
    if(opacity>32){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y)}
  }
  ctx.putImageData(data,0,0)
  const pad=Math.max(2,Math.round(Math.max(w,h)*.023))
  x1=Math.max(0,x1-pad);y1=Math.max(0,y1-pad)
  const bounds=x2<0?null:[x1,y1,Math.min(w,x2+pad+1)-x1,Math.min(h,y2+pad+1)-y1]
  return {result,bounds}
}
function bounds(){return box&&$('trim').checked?box:[0,0,working.width,working.height]}
function showSize(){
  const [,,w,h]=bounds()
  $('size').textContent=box?w+' × '+h+' px':'No ink detected'
  $('noInk').hidden=!!box||cropping||mode==='original'
  if($('cropSize')&&!cropping)$('cropSize').textContent=$('size').textContent
  for(let b of all('.export button,[data-export]'))b.disabled=!box||cropping
}
function render(){
  cancelAnimationFrame(frame);frame=null
  if(!working)return
  const {result,bounds}=processMask(mask,working.width,working.height,ink,+$('cleanup').value,+$('strength').value,+$('smooth').value)
  output=result;box=bounds
  showSize();draw()
}
function queue(){if(!frame)frame=requestAnimationFrame(render)}
function draw(){
  if(!working)return
  const w=stage.clientWidth,h=stage.clientHeight,d=Math.min(devicePixelRatio,2)
  const raw=displaySource||working
  const rawScale=Math.min(w/raw.width,h/raw.height)*zoom
  const rawW=raw.width*rawScale,rawH=raw.height*rawScale
  const scale=Math.min(w/working.width,h/working.height)*zoom
  const rw=working.width*scale,rh=working.height*scale
  pan.x=clamp(pan.x,-Math.max(0,rw-w)/2,Math.max(0,rw-w)/2)
  pan.y=clamp(pan.y,-Math.max(0,rh-h)/2,Math.max(0,rh-h)/2)
  const left=(w-rw)/2+pan.x,top=(h-rh)/2+pan.y
  const rawLeft=(w-rawW)/2+pan.x,rawTop=(h-rawH)/2+pan.y
  rect={left,top,rw,rh,scale}
  for(const [id,img] of [['raw',raw],['clean',output]]){
    const canvas=$(id); canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
    const ctx=canvas.getContext('2d')
    ctx.scale(d,d)
    ctx.imageSmoothingQuality='high'
    const x=id==='raw'?rawLeft:left,y=id==='raw'?rawTop:top,iw=id==='raw'?rawW:rw,ih=id==='raw'?rawH:rh
    if(id==='raw'&&example>=0&&displaySource===working){
      // Extend blank sample paper only outside the photo.
      const edge=['crop','image','extractor'].includes(group)?24:120
      const dy=clamp(y/rawScale,1,edge),dx=clamp(x/rawScale,1,Math.min(90,edge))
      if(y>0){
        ctx.drawImage(img,0,0,img.width,dy,x,0,iw,y+.5)
        ctx.drawImage(img,0,img.height-dy,img.width,dy,x,y+ih-.5,iw,y+1)
      }
      if(x>0){
        ctx.drawImage(img,0,0,dx,img.height,0,y,x+1,ih)
        ctx.drawImage(img,img.width-dx,0,dx,img.height,x+iw-1,y,x+2,ih)
      }
    }
    ctx.drawImage(img,x,y,iw,ih)
  }
  $('actual').textContent=Math.round(zoom*100)+'%'
  $('less').disabled=zoom<=.5;$('more').disabled=zoom>=4
  stage.style.cursor=zoom>1?'grab':'default'
  stage.style.touchAction=zoom>1?'none':'pan-y'
  if(cropping)paintSelection()
  for(const cv of all('.proof #docSign, #inkProof')){
    cv.hidden=!box
    if(box){
      const [x,y,width,height]=bounds()
      cv.width=600;cv.height=200
      const k=Math.min(600/width,200/height)
      context(cv).drawImage(output,x,y,width,height,(600-width*k)/2,(200-height*k)/2,width*k,height*k)
    }
  }
}
function paintRange(el){
  el.parentNode.querySelector('output').textContent=el.value+'%'
  el.style.setProperty('--pct',el.value+'%')
}
all('input[type=range]').forEach(el=>{
  el.oninput=()=>{for(const button of all('[data-preset],[data-profile]'))button.setAttribute('aria-pressed','false');paintRange(el);if(mode==='original'&&!cropping)setMode('result');queue()}
})
all('[data-ink]').forEach(b=>b.onclick=()=>{color(b.dataset.ink);if(!cropping)setMode('result');render()})
$('custom').oninput=e=>{color(e.target.value);if(!cropping)setMode('result');queue()}
$('trim').onchange=()=>{showSize();draw()}
$('reset').onclick=reset
all('button[data-mode]').forEach(b=>b.onclick=()=>{if(cropping)endCrop();setMode(b.dataset.mode);showSize()})
$('split').onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  setSplit(e.key==='Home'?0:e.key==='End'?100:split+(e.key==='ArrowRight'?2:-2))
}
let gesture=null
function point(e){
  const r=stage.getBoundingClientRect()
  return {x:e.clientX-r.left,y:e.clientY-r.top,width:r.width}
}
function local({x,y}){
  return [clamp((x-rect.left)/rect.rw),clamp((y-rect.top)/rect.rh)]
}
stage.onpointerdown=e=>{
  if(e.button!==0||!working||gesture||e.target.closest('#backdrops'))return
  let type=cropping?'crop':e.target.closest('#split')?'split':zoom>1?'pan':null
  if(!type)return
  stage.setPointerCapture(e.pointerId)
  gesture={type,id:e.pointerId,start:point(e),offset:{...pan}}
}
stage.onpointermove=e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  const {type,start,offset}=gesture,q=point(e)
  if(type==='split')setSplit(q.x<=1?0:q.x>=q.width-1?100:q.x*100/q.width)
  if(type==='pan'){pan={x:offset.x+q.x-start.x,y:offset.y+q.y-start.y};draw()}
  if(type==='crop'){
    const [x,y]=local(start),[x2,y2]=local(q)
    selection=[Math.min(x,x2),Math.min(y,y2),Math.abs(x-x2),Math.abs(y-y2)]
    paintSelection()
  }
}
stage.onlostpointercapture=stage.onpointerup=stage.onpointercancel=()=>{gesture=null}
function paintSelection(){
  const [x,y,w,h]=selection
  Object.assign($('cropRect').style,{left:rect.left+x*rect.rw+'px',top:rect.top+y*rect.rh+'px',width:w*rect.rw+'px',height:h*rect.rh+'px'})
  $('apply').disabled=w*working.width<5||h*working.height<5
  if($('cropSize')){
    $('cropSize').textContent=Math.round(w*working.width)+' × '+Math.round(h*working.height)+' px'
    $('cropLess').disabled=w*working.width<=6||h*working.height<=6
    $('cropMore').disabled=w>=1&&h>=1
  }
}
function switchCrop(on){
  cropping=on;stage.classList.toggle('cropping',on)
  $('cropper').hidden=document.querySelector('.cropControls').hidden=!on
  document.querySelector('.zoom').hidden=document.querySelector('.edit').hidden=on
  if($('cropSize')){
    $('cropSize').parentNode.hidden=!on&&working===source
    $('cropMore').hidden=$('cropLess').hidden=!on
    $('recrop').hidden=on
  }
  if(working)showSize()
}
function endCrop(){switchCrop(false);setMode('compare')}
$('crop').onclick=()=>{
  if(!working)return
  const crops=[[.035,.135,.93,.705],[.06,.19,.59,.49],[.115,.205,.77,.585]]
  selection=group==='crop'?((working===source&&crops[example])||[.04,.06,.92,.88]):[.1,.2,.8,.6]
  setMode('original');resetZoom();switchCrop(true);draw()
}
$('cancel').onclick=endCrop
$('apply').onclick=()=>{
  const [x,y,w,h]=selection.map((v,i)=>Math.round(v*(i%2?working.height:working.width)))
  const cv=create(w,h);context(cv).drawImage(working,-x,-y)
  endCrop();changeWorking(cv)
  if(group==='crop'){setMode('result');showSize()}
}
$('rotate').onclick=()=>{
  const cv=create(working.height,working.width),c=context(cv)
  c.translate(cv.width,0);c.rotate(Math.PI/2);c.drawImage(working,0,0)
  changeWorking(cv)
}
$('less').onclick=()=>{zoom=clamp(zoom-.25,.5,4);draw()}
$('more').onclick=()=>{zoom=clamp(zoom+.25,.5,4);draw()}
$('actual').onclick=$('fit').onclick=()=>{resetZoom();draw()}
function toggleWide(){
  const wide=preview.classList.toggle('wide')
  $('expand').title=wide?'Exit expanded view':'Expand preview'
  $('expand').setAttribute('aria-label',$('expand').title)
  all('header,main>div,main>section:not(#tool),footer,.source,.config,.subtool').forEach(el=>el.inert=wide)
  if(wide)$('expand').focus()
}
$('expand').onclick=toggleWide
window.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||$('pdfDialog')?.open||$('batchDialog')?.open)return
  if($('nav').classList.contains('open'))menu(false)
  else if(cropping)endCrop()
  else if(preview.classList.contains('wide'))toggleWide()
  else menu(false)
})
new ResizeObserver(draw).observe(stage)

async function importFile(file){
  if(!file)return
  if(file.size>20*1024*1024)return toast('Choose a smaller file. The limit is 20 MB.')
  const pdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name)
  if(!pdf&&document.body.dataset.page==='pdf')return toast('Choose a PDF. For photos, use Image extractor.')
  if(pdf&&!$('upload').accept.includes('.pdf'))return toast('Choose an image. For PDF files, use PDF extractor.')
  if(pdf){
    ++loadSeq
    return window.pdfPicker.open(file)
  }
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))return toast('Choose a JPG, PNG, WebP or PDF file.')
  const seq=++loadSeq
  try{
    const img=await createImageBitmap(file)
    if(seq!==loadSeq){img.close();return}
    const ratio=Math.min(1,4096/Math.max(img.width,img.height),Math.sqrt(1e7/(img.width*img.height)))
    const cv=create(Math.max(1,Math.round(img.width*ratio)),Math.max(1,Math.round(img.height*ratio)))
    const ctx=context(cv);ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,cv.width,cv.height);img.close()
    setImage(cv,-1,file.name||'Your image')
    if(!preview.classList.contains('wide'))$('tool').scrollIntoView()
    if(ratio<1)toast('Large photo resized to '+cv.width+' × '+cv.height+' px for editing.')
  }catch{toast('This image could not be opened. Try another JPG, PNG or WebP.')}
}
const backgrounds=all('[data-bg]')
backgrounds.forEach(b=>b.onclick=()=>{
  press(backgrounds,b)
  stage.style.background=b.dataset.bg
  const doc=document.querySelector('.proof .doc')
  if(doc)doc.style.background=b.dataset.bg
  setMode('result')
  showSize()
})
all('[data-practice]').forEach(b=>b.onclick=async()=>{
  try{
    const response=await fetch('../assets/sample.pdf')
    if(!response.ok)throw Error()
    await importFile(new File([await response.blob()],'Studio North.pdf',{type:'application/pdf'}))
  }catch{toast('The sample could not open. Try a PDF from your device.')}
})
all('#start,#drop,[data-open]').forEach(b=>b.onclick=()=>$('upload').click())
$('upload').onchange=e=>{importFile(e.target.files[0]);e.target.value=''}
$('clear').onclick=()=>switchGroup(toolPage,defaultSample)
let dragTimer
window.addEventListener('dragover',e=>{
  e.preventDefault();if(document.querySelector('dialog[open]'))return
  document.body.classList.add('dragging')
  clearTimeout(dragTimer);dragTimer=setTimeout(()=>document.body.classList.remove('dragging'),200)
})
window.addEventListener('drop',e=>{e.preventDefault();if(document.querySelector('dialog[open]'))return
  const files=e.dataTransfer.files
  if(files.length>1)window.batchEditor.open([...files]);else importFile(files[0])})
window.addEventListener('paste',e=>{if(!document.querySelector('dialog[open]')&&e.clipboardData.files.length)importFile(e.clipboardData.files[0])})
function cropped(img,[x,y,w,h],white=false){
  const cv=create(w,h),c=context(cv)
  if(white){c.fillStyle='#fff';c.fillRect(0,0,w,h)}
  c.drawImage(img,-x,-y)
  return cv
}
function encode(cv,jpg){return new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(new Error('Encoding failed')),jpg?'image/jpeg':'image/png',.97))}
function download(blob,file){
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download=file;document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function exportAs(type){
  if(frame)render()
  if(!box||cropping)return toast('Finish editing a visible signature before exporting.')
  const jpg=type==='jpg',blob=encode(cropped(output,bounds(),jpg),jpg)
  try{
    if(type==='copy'){
      await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
      toast('Signature copied as a transparent PNG.')
    }else{
      download(await blob,'inklift-signature.'+(jpg?'jpg':'png'))
      toast(jpg?'White background JPG downloaded.':'Transparent PNG downloaded.')
    }
  }catch{toast(type==='copy'?'Copy is unavailable here. Use Download PNG instead.':'Download failed. Try a smaller photo.')}
}
$('download').onclick=()=>exportAs('png')
$('copy').onclick=()=>exportAs('copy')
$('jpg').onclick=()=>exportAs('jpg')

all('[data-sample]').forEach((b,i)=>b.onclick=()=>sample(i))
all('[data-export]').forEach(b=>b.onclick=()=>exportAs(b.dataset.export))
all('[data-example],[data-use]').forEach(b=>b.onclick=()=>{
  switchGroup('home',Number(b.dataset.example??b.dataset.use))
  $('tool').scrollIntoView()
})
const rail=document.querySelector('.rail'),track=rail.firstElementChild
const copy=track.firstElementChild.cloneNode(true)
copy.setAttribute('aria-hidden','true')
for(const a of copy.children)a.tabIndex=-1
track.append(copy)
const pause=$('pauseRail')
function pauseLinks(paused){
  rail.classList.toggle('paused',paused)
  pause.setAttribute('aria-pressed',String(paused))
  pause.setAttribute('aria-label',paused?'Resume scrolling':'Pause scrolling')
}
pause.onclick=()=>pauseLinks(!rail.classList.contains('paused'))
const motion=matchMedia('(prefers-reduced-motion: reduce)')
pauseLinks(motion.matches)
motion.addEventListener('change',e=>pauseLinks(e.matches))
rail.addEventListener('focusin',()=>{if(rail.querySelector(':focus-visible'))rail.classList.add('manual')})
rail.addEventListener('focusout',e=>{if(!rail.contains(e.relatedTarget)){rail.classList.remove('manual');rail.scrollLeft=0}})

function put(cv,img,w=640){
  cv.width=w;cv.height=Math.round(w*img.height/img.width)
  const c=context(cv);c.imageSmoothingQuality='high';c.drawImage(img,0,0,w,cv.height)
}
function switchGroup(id,index){
  if(group!==id){
    group=id
    const initial=setCaptions(id)
    samples=sampleButtons.map((button,i)=>{
      const img=makeSample(i,group,deskPhoto)
      const cv=button.querySelector('canvas')
      const view=sampleView(i)
      cv.style.background=''
      cv.classList.remove('checker')
      if(view){
        const bg=group==='png'?paperColor(view):freePreview(view)
        if(bg)cv.style.background=bg
        else cv.classList.add('checker')
        put(cv,processMask(analyze(img),img.width,img.height,sampleInk(i)).result,280)
      }else put(cv,img,280)
      return img
    })
    index??=initial
  }
  sample(index??defaultSample)
}
async function init(){
  const fonts=toolPage==='pdf'?['Saint']:['Allison','Saint']
  await Promise.allSettled(fonts.map(font=>document.fonts.load('100px '+font)))
  deskPhoto=toolPage==='home'?await loadPaper():null
  if(toolPage==='home'){
    try{samples[0]=await loadAsset('/assets/sample-signature.jpg')}catch{samples[0]=makeSample(0,toolPage,deskPhoto)}
    sample(0)
  }
  if(toolPage==='pdf'){
    try{pdfPageImage=await loadAsset('/assets/sample-pdf-page-2.jpg')}catch{pdfPageImage=null}
  }
  const count=sampleButtons.length||1
  for(let i=samples.length;i<count;i++)samples.push(makeSample(i,toolPage,deskPhoto))
  if(!loadSeq)sample(defaultSample)
  if($('sampleGroup'))$('sampleGroup').onchange=e=>switchGroup(e.target.value)
  samples.forEach((img,i)=>{
    const cv=all('[data-sample] canvas')[i]
    if(cv)put(cv,img,280)
    if($('examples'))put(all('.beforeShot')[i],img,800)
    const {result}=processMask(analyze(img),img.width,img.height,sampleInk(i))
    if($('examples'))put(all('.afterShot')[i],result,1000)
    const use=document.querySelector('[data-use="'+i+'"] canvas')
    if(use)put(use,result)
    if($('featureInk')&&i===defaultSample){
      for(const b of [$('paper'),$('nobg')])b.onclick=()=>{
        press([$('paper'),$('nobg')],b)
        put($('featureInk'),b===$('paper')?img:result,1000)
      }
      $('paper').click()
    }
    if(i===defaultSample&&!document.querySelector('.proof'))put($('docSign'),result,640)
  })
  if($('scanPhoto'))await scanDemo(deskPhoto)
  document.body.dataset.ready='true'
}

// Use the editor pipeline for both examples so visitors can reproduce each file.
async function loadPaper(){
  const paper=new Image()
  paper.crossOrigin='anonymous'
  paper.src=(toolPage==='home'?'':'../')+'assets/paper.jpg'
  try{
    if(location.protocol==='file:')return null
    await paper.decode()
    return paper
  }catch{return null}
}
function loadAsset(path){
  return new Promise((resolve,reject)=>{
    const img=new Image()
    img.onload=()=>{
      const canvas=create(img.naturalWidth||img.width,img.naturalHeight||img.height)
      context(canvas).drawImage(img,0,0)
      resolve(canvas)
    }
    img.onerror=reject
    img.src=path
  })
}
async function scanDemo(paper){
  const buttons=all('#tryScan,#scanPng,#scanJpg')
  for(const b of buttons)b.disabled=true
  const photo=$('scanPhoto'),c=context(photo)
  if(paper)c.drawImage(paper,0,0,1800,1800)
  else{
    c.fillStyle='#eeeae1';c.fillRect(0,0,1800,1800)
    document.querySelector('#scan figcaption').textContent='Fictional signature on a plain background.'
  }
  c.save()
  c.translate(518,488)
  c.scale(.53,.53)
  c.rotate(-.073)
  signature(c,'#193476')
  c.restore()
  const area=[515,422,740,318]
  const frame=cropped(photo,area)
  const {result,bounds}=processMask(analyze(frame),frame.width,frame.height,'#194ee7',64)
  if(!bounds)return
  for(const jpg of [false,true]){
    const btn=$(jpg?'scanJpg':'scanPng')
    if(!btn)continue
    const cv=cropped(result,bounds,jpg)
    put(btn.querySelector('canvas'),cv)
    btn.onclick=async()=>download(await encode(cv,jpg),'inklift-scan.'+(jpg?'jpg':'png'))
  }
  const modes=all('.photoModes button'),layer=$('scanResult')
  for(const b of modes)b.onclick=()=>{
    press(modes,b)
    layer.hidden=b.id==='paper'
    layer.classList.toggle('checker',b.id==='nobg')
    $('scanState').textContent=b.textContent
    if(!layer.hidden)put(layer.querySelector('canvas'),cropped(result,bounds,b.id==='white'))
  }
  $('tryScan').onclick=()=>{
    setImage(photo,-1,'Shadow study.jpg')
    color('#194ee7');$('cleanup').value=64;paintRange($('cleanup'));render()
    $('crop').click()
    selection=area.map(value=>value/1800)
    paintSelection()
    preview.scrollIntoView({block:'center'})
  }
  for(const b of buttons)b.disabled=false
}
function updateSliders(values){
  for(const [i,id] of ['cleanup','strength','smooth'].entries()){
    $(id).value=values[i];paintRange($(id))
  }
  if(!cropping)setMode('compare')
  render()
}
function chooseProfile(index){
  const profiles=toolPage==='home'
    ? [[64,80,25],[40,75,15],[26,72,8]]
    : [[36,78,18],[48,82,23],[65,90,29]]
  press(all('[data-preset]'),null)
  const buttons=all('[data-profile]')
  press(buttons,buttons[index])
  updateSliders(profiles[index])
}
function choosePreset(index){
  press(all('[data-profile]'),null)
  for(const b of all('[data-preset]'))b.setAttribute('aria-pressed',String(Number(b.dataset.preset)===index))
  updateSliders([[18,98,12],[45,80,25],[72,84,35]][index])
}
function resizeCrop(direction){
  if(!cropping)return
  const [x,y,w,h]=selection
  const padding=direction>0 ? .02 : -Math.min(.02,(w-5/working.width)/2,(h-5/working.height)/2)
  const left=clamp(x-padding),top=clamp(y-padding)
  selection=[left,top,clamp(x+w+padding)-left,clamp(y+h+padding)-top]
  paintSelection()
}
if($('cropSize')){
  $('cropMore').onclick=()=>resizeCrop(1)
  $('cropLess').onclick=()=>resizeCrop(-1)
  $('recrop').onclick=()=>{changeWorking(source);$('crop').click()}
}
if($('showLine'))$('showLine').onchange=()=>{
  stage.classList.toggle('linePreview',$('showLine').checked)
  if(!cropping)setMode('result')
}
if($('pickPage'))$('pickPage').onclick=()=>{
  if($('changePage').hidden)document.querySelector('[data-practice]').click()
  else $('changePage').click()
}
for(const b of all('[data-profile]'))b.onclick=()=>chooseProfile(Number(b.dataset.profile))

for(const b of all('[data-preset]'))b.onclick=()=>choosePreset(Number(b.dataset.preset))
document.addEventListener('click',e=>{if(!e.target.closest('header'))menu(false)})
function menu(on){
  $('nav').classList.toggle('open',on)
  $('menu').setAttribute('aria-expanded',String(on))
}
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'))
$('nav').onclick=e=>{if(e.target.closest('a'))menu(false)}
$('theme').onclick=()=>{
  const dark=document.documentElement.classList.toggle('night')
  $('theme').setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode')
}
$('brief').onclick=async()=>{
  const task={
    home:'Open a JPG, PNG, WebP or PDF, crop the handwriting and compare the result.',
    pdf:'Open a PDF, choose a page and drag a box around the handwriting. Use Change page to return to the document.',
    remover:'Open a JPG, PNG or WebP, remove paper shadows and preview transparency on mint or lilac. The preview color does not change the export.'
  }[document.body.dataset.page]||document.querySelector('.intro p').textContent
  const text='Summarize the free InkLift tool "'+document.querySelector('h1').textContent+'". '+task+' Explain how to adjust the ink and save a transparent PNG or a white JPG. Files up to 20 MB stay in this tab. This is image editing only.'
  try{await navigator.clipboard.writeText(text);toast('Prompt copied. Paste it into your preferred AI assistant.')}
  catch{window.prompt('Copy this prompt for your assistant',text)}
}
init()
