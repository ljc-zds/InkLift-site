'use strict'
// A PDF page stays inside the picker. Only the selected pixels enter the editor.
window.pdfPicker = (() => {
  const dialog=$('pdfDialog'), sheet=$('sheet'), canvas=$('pdfCanvas')
  const scroll=$('pageScroll'), input=$('pageNumber'), status=$('pageStatus')
  const apply=$('useArea'), box=$('pdfBox'), change=$('changePage')
  const base=new URL('../assets/pdfjs/',document.baseURI).href
  let current, pending, rendering, page=1, scale=1, generation=0
  let selection, anchor, pointer
  function discard(){
    generation++
    rendering?.cancel()
    rendering=null
    if(pending && pending!==current)pending.task?.destroy()
    pending=null
    sheet.hidden=true
    canvas.width=canvas.height=1
    selection=anchor=pointer=null
    box.hidden=true
  }
  function clear(){
    discard()
    current?.task.destroy()
    current=null
    change.hidden=true
    if(dialog.open)dialog.close()
  }
  function controls(ready){
    $('scanPages').disabled=!ready
    apply.disabled=!ready||!selection||selection.w<5||selection.h<5
    input.disabled=$('pdfPan').disabled=!ready
    $('prevPage').disabled=!ready||page<=1
    $('nextPage').disabled=!ready||page>=pending?.doc?.numPages
    $('pdfMore').disabled=!ready||scale>=4
    $('pdfLess').disabled=!ready||scale<=1
  }
  function zoom(value){
    scale=clamp(value,1,4)
    sheet.style.width=scale*100+'%'
    controls(true)
  }
  function fail(message){
    discard()
    dialog.close()
    toast(message)
  }
  async function renderPage(n){
    if(!pending?.doc)return
    const id=++generation
    page=clamp(Math.round(n)||1,1,pending.doc.numPages)
    input.value=page
    selection=anchor=pointer=null
    sheet.hidden=box.hidden=true
    canvas.classList.remove('pan')
    $('pdfPan').setAttribute('aria-pressed','false')
    status.textContent='Rendering page '+page+'…'
    controls(false)
    try{
      const pdfPage=await pending.doc.getPage(page)
      if(id!==generation)return
      const {width,height}=pdfPage.getViewport({scale:1})
      const ratio=Math.min(4096/Math.max(width,height),Math.sqrt(1e7/(width*height)))
      const viewport=pdfPage.getViewport({scale:ratio})
      canvas.width=Math.ceil(viewport.width)
      canvas.height=Math.ceil(viewport.height)
      rendering=pdfPage.render({canvas,viewport})
      await rendering.promise
      if(id!==generation)return
      rendering=null
      pdfPage.cleanup()
      sheet.hidden=false
      zoom(1)
      scroll.scrollTo(0,0)
      status.textContent='Drag a box around your signature.'
    }catch{
      if(id===generation)fail('This page could not be rendered. Try a screenshot in the image extractor.')
    }
  }
  async function open(file){
    discard()
    const id=generation
    pending=file ? {file} : current
    if(!pending)return
    controls(false)
    status.textContent='Opening PDF on this device…'
    $('pageCount').textContent='…'
    if(!dialog.open)dialog.showModal()
    try{
      if(file){
        const task=await loadPDF(file)
        if(id!==generation){task.destroy();return}
        pending.task=task
        const doc=await pending.task.promise
        if(id!==generation)return
        pending.doc=doc
      }
      input.max=$('pageCount').textContent=pending.doc.numPages
      await renderPage(pending.page||1)
    }catch(err){
      if(id!==generation)return
      fail(err.name==='PasswordException'?'Password-protected PDF. Use a screenshot in the image extractor.':
        location.protocol==='file:'?'Open this site over HTTP to load the PDF reader.':'Cannot open this PDF. Try another file or use a screenshot in the image extractor.')
    }
  }
  function paint(){
    const {x,y,w,h}=selection
    box.hidden=false
    Object.assign(box.style,{left:x/canvas.width*100+'%',top:y/canvas.height*100+'%',
      width:w/canvas.width*100+'%',height:h/canvas.height*100+'%'})
    controls(true)
    status.textContent=apply.disabled?'Select a larger area.':w+' × '+h+' px selected'
  }
  function coords(e){
    const r=canvas.getBoundingClientRect()
    return [Math.round(clamp((e.clientX-r.left)/r.width)*canvas.width),
      Math.round(clamp((e.clientY-r.top)/r.height)*canvas.height)]
  }
  $('pdfPan').onclick=()=>{
    const pan=canvas.classList.toggle('pan')
    $('pdfPan').setAttribute('aria-pressed',pan)
    status.textContent=pan?'Scroll the page. Tap the hand again to select.':'Drag a box around your signature.'
  }
  canvas.onpointerdown=e=>{
    if(canvas.classList.contains('pan'))return
    if(e.button!==0||pointer!=null)return
    pointer=e.pointerId
    canvas.setPointerCapture(pointer)
    anchor=coords(e)
    canvas.onpointermove(e)
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==pointer)return
    const [x,y]=coords(e),[a,b]=anchor
    selection={x:Math.min(x,a),y:Math.min(y,b),w:Math.abs(x-a),h:Math.abs(y-b)}
    paint()
  }
  canvas.onlostpointercapture=()=>{pointer=null}
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    const step=Math.max(1,Math.round(canvas.width/100))
    const dx=e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0
    const dy=e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0
    selection??={x:0,y:0,w:Math.round(canvas.width/3),h:Math.round(canvas.height/10)}
    const s=selection
    if(e.shiftKey){
      s.w=clamp(s.w+dx,5,canvas.width-s.x)
      s.h=clamp(s.h+dy,5,canvas.height-s.y)
    }else{
      s.x=clamp(s.x+dx,0,canvas.width-s.w)
      s.y=clamp(s.y+dy,0,canvas.height-s.h)
    }
    paint()
  }
  $('prevPage').onclick=()=>renderPage(page-1)
  $('nextPage').onclick=()=>renderPage(page+1)
  input.onchange=()=>renderPage(input.valueAsNumber)
  input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
  $('pdfMore').onclick=()=>zoom(scale+.5)
  $('pdfLess').onclick=()=>zoom(scale-.5)
  $('pdfClose').onclick=()=>dialog.close()
  dialog.onclose=()=>{if(!dialog.open)discard()}
  change.onclick=()=>open()
  apply.onclick=()=>{
    const {x,y,w,h}=selection
    const image=cropped(canvas,[x,y,w,h])
    if(current && current!==pending)current.task.destroy()
    current=pending
    current.page=page
    dialog.close()
    setImage(image,-1,current.file.name+' · Page '+page,true)
    change.hidden=false
    if($('pageSource'))$('pageSource').textContent='Page '+page+' of '+current.doc.numPages+' · Change'
    $('preview').scrollIntoView({block:'center'})
  }
  async function loadPDF(file){
    const lib=await import(base+'pdf.min.mjs')
    const data=await file.arrayBuffer()
    lib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs'
    return lib.getDocument({data, cMapUrl:base+'cmaps/',cMapPacked:true,
      standardFontDataUrl:base+'standard_fonts/', wasmUrl:base+'wasm/',iccUrl:base+'iccs/',
      isEvalSupported:false, enableXfa:false, maxImageSize:32000000})
  }
  $('scanPages').onclick=()=>window.batchEditor.open([pending.file])
  return {open,clear,loadPDF}
})()
