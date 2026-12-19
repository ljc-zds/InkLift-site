'use strict'
// Candidate detection runs on a reduced copy. Keep the original pixels for export.
window.batchEditor=(()=>{
  const dialog=$('batchDialog'), status=$('batchStatus'), list=$('batchList')
  const save=$('saveBatch'), restart=$('restartBatch'), start=$('batchStart')
  let generation=0, items=[], activeTask
  function candidates(sheet,printed){
    const k=Math.min(1,1100/Math.max(sheet.width,sheet.height))
    const w=Math.round(sheet.width*k), h=Math.round(sheet.height*k)
    if(w<20||h<10)return []
    const small=create(w,h), ctx=context(small)
    ctx.drawImage(sheet,0,0,w,h)
    ctx.fillStyle='white'
    for(const [x,y,width,height] of printed)ctx.fillRect(x*k-2,y*k-2,width*k+4,height*k+4)
    const m=analyze(small), seen=new Uint8Array(m.length), q=new Int32Array(m.length)
    const groups=[]
    // Connected strokes distinguish cursive ink from runs of separate printed letters.
    for(let i=0;i<m.length;i++){
      if(seen[i]||m[i]<38)continue
      let l=i%w,r=l,t=Math.floor(i/w),b=t,count=1
      seen[i]=1;q[0]=i
      for(let head=0;head<count;head++){
        const j=q[head],x=j%w,y=Math.floor(j/w)
        l=Math.min(l,x);r=Math.max(r,x);b=Math.max(b,y)
        for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)
          for(let u=Math.max(0,x-1);u<=Math.min(w-1,x+1);u++){
            const n=v*w+u
            if(!seen[n]&&m[n]>=38){seen[n]=1;q[count++]=n}
          }
      }
      const width=r-l+1,height=b-t+1
      if(width<4||height<4||count<10||count>width*height*.68||width>height*32)continue
      groups.push({l,r,t,b,seed:width>=Math.max(12,w*.038)&&height>=Math.max(9,w*.016)})
    }
    const areas=[]
    for(const a of groups){
      if(!a.seed||a.used)continue
      a.used=true
      let changed=true
      while(changed){
        changed=false
        for(const g of groups){
          if(g.used)continue
          const gap=Math.min(w*.11,(a.b-a.t)*.8)
          if(g.l>a.r+gap||g.r<a.l-gap||g.b<a.t-gap*.25||g.t>a.b+gap*.25)continue
          g.used=changed=true
          a.l=Math.min(a.l,g.l);a.t=Math.min(a.t,g.t)
          a.r=Math.max(a.r,g.r);a.b=Math.max(a.b,g.b)
        }
      }
      if(a.r-a.l<Math.max(w*.09,(a.b-a.t)*1.15)||a.b-a.t>h*.95)continue
      const pad=Math.ceil((a.b-a.t)*.12)
      const x=Math.max(0,Math.floor((a.l-pad)/k)),y=Math.max(0,Math.floor((a.t-pad)/k))
      areas.push([x,y,Math.min(sheet.width-x,Math.ceil((a.r+pad)/k)-x),Math.min(sheet.height-y,Math.ceil((a.b+pad)/k)-y)])
    }
    return areas
  }

  // Uncompressed ZIP entries. PNG already compresses its pixel data.
  const crcTable=Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)
    return n
  })
  function zip(files){
    const parts=[],directory=[]
    let offset=0,length=0
    const now=new Date()
    for(const {name,bytes} of files){
      const label=new TextEncoder().encode(name)
      let crc=0xffffffff
      for(const v of bytes)crc=crcTable[(crc^v)&255]^(crc>>>8)
      for(const central of [false,true]){
        const size=central?46:30, head=new Uint8Array(size+label.length), view=new DataView(head.buffer)
        const short=(p,n)=>view.setUint16(p,n,true), long=(p,n)=>view.setUint32(p,n,true)
        long(0,central?0x02014b50:0x04034b50)
        const p=central?6:4
        if(central)short(4,20)
        short(p,20)
        short(p+6,(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1))
        short(p+8,((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())
        long(p+10,~crc);long(p+14,bytes.length);long(p+18,bytes.length)
        short(p+22,label.length);head.set(label,size)
        if(central){long(42,offset);directory.push(head);length+=head.length}
        else parts.push(head,bytes)
      }
      offset+=30+label.length+bytes.length
    }
    const end=new DataView(new ArrayBuffer(22))
    end.setUint32(0,0x06054b50,true)
    for(const p of [8,10])end.setUint16(p,files.length,true)
    end.setUint32(12,length,true);end.setUint32(16,offset,true)
    return new Blob([...parts,...directory,end],{type:'application/zip'})
  }

  function resetBatch(){
    generation++
    activeTask?.destroy()
    activeTask=null
    items=[]
    list.replaceChildren()
    start.hidden=false
    restart.hidden=save.hidden=$('review').hidden=true
    status.textContent=''
    $('batchFiles').value=''
  }
  function updateCount(){
    const count=items.filter(i=>i.input.checked).length
    save.disabled=!count
    save.querySelector('span').textContent='Download ZIP ('+count+')'
  }
  async function scan(sheet,printed,fileIndex,name,page,job){
    if(job!==generation)return
    const areas=candidates(sheet,printed)
    for(const [n,area] of areas.entries()){
      if(job!==generation)return
      if(items.length>=100)throw new Error('More than 100 results. Split the batch or use manual selection.')
      const crop=cropped(sheet,area)
      const {result,bounds}=processMask(analyze(crop),crop.width,crop.height,ink)
      if(!bounds)continue
      const png=cropped(result,bounds)
      const bytes=new Uint8Array(await (await encode(png,false)).arrayBuffer())
      if(job!==generation)return
      const label=document.createElement('label'),input=document.createElement('input')
      const thumb=create(1,1)
      put(thumb,png,Math.max(1,Math.floor(Math.min(540,png.width,240*png.width/png.height))))
      input.type='checkbox';input.checked=true;input.onchange=updateCount
      label.append(thumb,input,document.createTextNode(fileIndex+'. '+name+(/\.pdf$/i.test(name)?' · Page '+page:'')+(areas.length>1?' · Crop '+(n+1):'')))
      list.append(label)
      items.push({input,bytes,name:'file-'+fileIndex+'-page-'+page+'-crop-'+(n+1)+'.png'})
    }
  }
  function checkPages(total){
    if(total>50)throw new Error('Choose a batch of up to 50 pages. You can still open any page in the free editor.')
  }
  async function run(files){
    resetBatch()
    const job=generation
    dialog.querySelector('.batchBody').scrollTop=0
    start.hidden=true
    restart.hidden=false
    let pages=0
    try{
      if(!files.length||files.length>10)throw new Error('Choose between 1 and 10 files.')
      for(const [idx,file] of files.entries()){
        if(job!==generation)return
        if(file.size>20*1024*1024)throw new Error('Choose files up to 20 MB each.')
        if(!/\.(pdf|png|jpe?g|webp)$/i.test(file.name))throw new Error('Choose PDF, JPG, PNG or WebP files.')
        status.textContent='Checking '+file.name+'…'
        if(/\.pdf$/i.test(file.name)){
          const task=await window.pdfPicker.loadPDF(file)
          if(job!==generation){task.destroy();return}
          activeTask=task
          const doc=await task.promise
          if(job!==generation)return
          checkPages(pages+doc.numPages)
          for(let n=1;n<=doc.numPages;n++){
            if(job!==generation)return
            status.textContent=file.name+' · Checking page '+n+' of '+doc.numPages+'…'
            const page=await doc.getPage(n)
            const dim=page.getViewport({scale:1})
            const viewport=page.getViewport({scale:2400/Math.max(dim.width,dim.height)})
            const canvas=create(Math.ceil(viewport.width),Math.ceil(viewport.height))
            await page.render({canvas,viewport}).promise
            const printed=[]
            for(const word of (await page.getTextContent()).items){
              if(!word.str?.trim()||word.height<=0||word.transform[0]<=0||viewport.rotation)continue
              const [x,y]=viewport.convertToViewportPoint(word.transform[4],word.transform[5])
              const height=word.height*viewport.scale
              printed.push([x,y-height,word.width*viewport.scale,height*1.25])
            }
            await scan(canvas,printed,idx+1,file.name,n,job)
            canvas.width=canvas.height=1
            page.cleanup()
            pages++
          }
          if(job!==generation)return
          activeTask=null
          await task.destroy()
        }else{
          checkPages(++pages)
          const img=await createImageBitmap(file)
          const ratio=Math.min(1,2400/Math.max(img.width,img.height))
          const cv=create(Math.max(1,Math.round(img.width*ratio)),Math.max(1,Math.round(img.height*ratio)))
          context(cv).drawImage(img,0,0,cv.width,cv.height)
          img.close()
          await scan(cv,[],idx+1,file.name,1,job)
        }
      }
      if(job!==generation)return
      const count=items.length
      status.textContent=count?count+' possible signature'+(count===1?'':'s')+' found across '+pages+' page'+(pages===1?'':'s')+'.':
        'No clear signature found. Try manual selection or a clearer photo.'
      save.hidden=$('review').hidden=!count
      updateCount()
    }catch(e){
      if(job!==generation)return
      resetBatch()
      status.textContent=/^(Choose |More than )/.test(e.message)?e.message:'Unable to scan this batch. Check for damaged or password-protected files.'
    }
  }
  function open(files){
    dialog.showModal()
    if(files)run(files)
    else resetBatch()
  }
  all('[data-batch]').forEach(b=>b.onclick=()=>open())
  $('pickBatch').onclick=()=>$('batchFiles').click()
  $('batchFiles').onchange=e=>run([...e.target.files])
  dialog.ondrop=e=>{e.preventDefault();e.stopPropagation();run([...e.dataTransfer.files])}
  $('demoBatch').onclick=async()=>{
    const job=generation
    status.textContent='Preparing sample files…'
    await document.fonts.ready
    const files=await Promise.all([0,1,2].map(async n=>new File([await encode(makeSample(n,'home'),false)],'Sample '+(n+1)+'.png',{type:'image/png'})))
    if(job===generation)run(files)
  }
  restart.onclick=resetBatch
  save.onclick=()=>download(zip(items.filter(i=>i.input.checked)),'inklift-signatures.zip')
  $('closeBatch').onclick=()=>dialog.close()
  $('backToFree').onclick=()=>{
    dialog.close()
    if(!$('pdfDialog').open)$('tool').scrollIntoView()
  }
  dialog.onclose=()=>{if(!dialog.open)resetBatch()}
  return {open}
})()
