// Fictional pen studies. Vary the width along each curve to suggest nib pressure.
function pen(ctx, d, width) {
  const p=document.createElementNS('http://www.w3.org/2000/svg','path')
  p.setAttribute('d',d)
  const length=p.getTotalLength()
  let prev=p.getPointAtLength(0)
  ctx.lineCap='round'
  for(let i=1;i<=length+1;i+=1.4){
    const pt=p.getPointAtLength(i)
    const slope=(pt.y-prev.y)/1.4
    const tip=Math.min(1,i/27,(length+1-i)/45)
    ctx.lineWidth=Math.max(.7,width*(.38+.57*Math.max(0,slope)+.12*Math.sin(i*.019))*(.20+tip*.8))
    ctx.beginPath()
    ctx.moveTo(prev.x,prev.y)
    ctx.lineTo(pt.x,pt.y)
    ctx.stroke()
    prev=pt
  }
}
function signature(c,shade='#181818'){
  c.strokeStyle=shade
  pen(c,'M 23 330 C 84 405 352 6 344 35 C 338 78 153 448 212 408 C 252 380 280 326 329 286',12)
  pen(c,'M 26 278 C 108 222 249 231 400 201',8)
  pen(c,'M 254 345 C 384 241 519 54 459 111 C 403 159 216 450 424 248 C 380 211 325 372 486 243 C 533 196 473 229 459 303',10)
  pen(c,'M 432 226 C 460 245 468 311 532 266 C 616 206 746 67 692 74 C 658 79 506 412 491 381 C 479 354 745 106 771 112 C 783 118 632 316 667 283 C 733 229 893 58 860 107 C 813 177 692 418 875 250',12)
  pen(c,'M 895 244 C 839 204 808 349 879 267 C 917 213 841 302 923 244 C 941 225 886 313 917 277 Q 990 200 962 248 C 912 331 1009 232 1012 236 C 1017 243 986 277 987 276 C 1024 234 1032 231 1044 246 C 1052 253 1076 231 1080 231',9.7)
  pen(c,'M 1090 238 C 1044 211 1016 326 1083 257 C 1113 224 1064 272 1136 240 C 1189 208 1113 231 1115 261 C 1116 315 1241 210 1302 193',9)
  pen(c,'M 209 443 Q 516 348 1002 321 Q 1274 311 1092 328 Q 930 343 692 382',7)
}
// The practice document and PDF editor use the same white-page crop.
function pdfSample(){
  const canvas=document.createElement('canvas')
  canvas.width=1600
  canvas.height=600
  const c=canvas.getContext('2d',{willReadFrequently:true})
  c.fillStyle='#fff'
  c.fillRect(0,0,canvas.width,canvas.height)
  writeName(c,'Clara Hayes','Saint','#182c5b',1360,440)
  return canvas
}
function writeName(c,name,font,shade,width,height){
  c.save()
  c.font='400px '+font
  const m=c.measureText(name)
  const w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight
  const h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
  c.translate(c.canvas.width/2,c.canvas.height/2)
  c.scale(width/w,Math.min(height/h,width/w*1.25))
  c.fillStyle=shade
  c.fillText(name,m.actualBoundingBoxLeft-w/2,m.actualBoundingBoxAscent-h/2)
  c.restore()
}
// Keep each task's source pixels intact so the editor, thumbnail and export agree.
function drawStudy(sheet,page,n,paper){
  const c=sheet.getContext('2d')
  const sign=(text,font,color,width,height,tilt=0,y=470,x=800)=>{
    c.save()
    c.translate(x,y)
    c.rotate(tilt)
    c.translate(-800,-470)
    writeName(c,text,font,color,width,height)
    c.restore()
  }
  const navy='#172f62',blue='#183ca2',black='#242021'
  if(page==='image'){
    if(n===0){
      // A close-up from the same photograph used in the image guide.
      if(paper)c.drawImage(paper,541,425,625,367,0,0,1600,940)
      const light=c.createLinearGradient(0,480,630,125)
      light.addColorStop(0,'#27374752')
      light.addColorStop(.52,'#27374738')
      light.addColorStop(.8,'#27374700')
      c.fillStyle=light
      c.fillRect(0,0,1600,940)
      sign('Elise Parker','Allison',blue,1260,425,-.113)
    }else if(n===1){
      c.fillStyle='#fffeffed';c.fillRect(0,0,1600,940)
      sign('Owen Reed','Saint',black,1270,430)
      c.fillStyle='#20202009'
      for(let y=0;y<940;y+=6)c.fillRect(0,y,1600,1)
    }else{
      c.fillStyle='white';c.fillRect(0,0,1600,940)
      sign('S. Porter','Allison',navy,970,490)
    }
  }
  if(page==='extractor'){
    if(n===0){
      sign('Rowan Wells','Saint',navy,1270,435,-.07,450)
      c.strokeStyle=navy
      pen(c,'M234 742 Q858 594 1435 616 Q1315 636 1100 672',7)
    }else if(n===1){
      sign('J. R.','Allison','#134d3e',660,550,-.13)
    }else{
      sign('Viola','Allison',blue,780,425,-.11,428)
      c.strokeStyle=blue
      pen(c,'M100 670 C750 325 1530 460 1370 583 C1190 745 301 800 342 707 Q379 638 1150 710',9)
    }
  }
  if(page==='crop'){
    c.fillStyle=black
    c.font='bold 40px DM, sans-serif'
    if(n===0){
      c.fillText('Approved by',90,98)
      c.fillText('12 May',1350,98)
      c.fillRect(90,815,1420,3)
      c.font='34px DM, sans-serif'
      c.fillText('Dylan Miles',90,886)
      sign('Dylan Miles','Allison',black,1200,440,-.055)
    }else if(n===1){
      c.fillText('Signature',80,735)
      c.fillText('Date',1190,735)
      c.fillRect(80,662,990,3)
      c.fillRect(1190,662,320,3)
      sign('Amy Fox','Saint',navy,840,350,-.048,425,565)
      sign('24 / 07','Allison',navy,280,175,.04,548,1340)
    }else{
      c.font='bold 46px monospace'
      c.fillText('TOTAL',140,147)
      c.fillText('$128.00',1280,147)
      c.fillText('CARDHOLDER SIGNATURE',140,847)
      c.setLineDash([16,12]);c.lineWidth=4
      c.beginPath();c.moveTo(140,764);c.lineTo(1460,764);c.stroke()
      sign('M. Kelly','Allison',blue,925,402,-.08)
    }
  }
  if(page==='png'){
    sign(['Ada Bell','Willow Hart','R. Bennett'][n],n===1?'Allison':'Saint',[navy,'#134d3e',blue][n],1250,445,-.08)
  }
  if(page==='free'){
    sign(['Avery Lee','Oscar Dale','L. Quinn'][n],n===1?'Allison':'Saint',[blue,black,navy][n],1210,440,.015)
  }
  if(page==='cleanup'){
    sign(['Elliot Grey','Mara Stone','Noel Park'][n],n===0?'Allison':'Saint',[black,blue,navy][n],1250,435,-.04)
    if(n===0){
      c.fillStyle='#ffffffaa'
      c.fillRect(0,0,1600,940)
    }else if(n===1){
      c.fillStyle='#15203844'
      let seed=45
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      for(let i=0;i<1550;i++){
        const d=1+random()*5
        c.fillRect(random()*1600,random()*940,d,d)
      }
    }else{
      const shade=c.createLinearGradient(120,70,1270,510)
      shade.addColorStop(0,'#1c1b1877')
      shade.addColorStop(.48,'#1c1b1866')
      shade.addColorStop(.73,'#1c1b1800')
      c.fillStyle=shade;c.fillRect(0,0,1600,940)
    }
  }
}
function makeSample(n,page,paper) {
  if(page==='pdf')return pdfSample()
  const remover=page==='remover'
  const canvas=document.createElement('canvas')
  const w=canvas.width=1600,h=canvas.height=940
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  let seed=remover?712+n:99
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5
  const base=remover?[[216,231,224],[255,235,198],[248,221,199]][n]:[[243,239,228],[234,238,241],[245,226,199]][n]
  const pic=ctx.createImageData(w,h),px=pic.data
  // Fine fibres and the falloff of a desk light across the paper.
  const grain=Array.from({length:6},(_,i)=>{
    const step=2**i,cols=Math.ceil(w/step)+2
    return {step,cols,g:Float32Array.from({length:cols*(Math.ceil(h/step)+2)},noise)}
  })
  for(let y=0,k=0;y<h;y++){
    for(let x=0;x<w;x++){
      let v=-29*(1-x/w)**3-13*y/h+6*Math.sin(x*.003+y*.001)+noise()*18
      for(const {step,cols,g} of grain){
        const i=Math.floor(x/step),j=Math.floor(y/step),a=x/step-i,b=y/step-j,o=j*cols+i
        v+=((g[o]*(1-a)+g[o+1]*a)*(1-b)+(g[o+cols]*(1-a)+g[o+cols+1]*a)*b)*6
      }
      px[k++]=base[0]+v;px[k++]=base[1]+v;px[k++]=base[2]+v;px[k++]=255
    }
  }
  ctx.putImageData(pic,0,0)
  if(page!=='home'&&!remover){
    drawStudy(canvas,page,n,paper)
    return canvas
  }
  if(remover){
    if(n===1){
      const shadow=ctx.createLinearGradient(80,0,950,460)
      shadow.addColorStop(0,'#49372c44')
      shadow.addColorStop(.46,'#49372c44')
      shadow.addColorStop(.8,'#49372c00')
      ctx.fillStyle=shadow
      ctx.fillRect(0,0,w,h)
    }
    writeName(ctx,['Theo Lane','Nina Cole','Eva Lin'][n],n===1?'Allison':'Saint',n===1?'#183ca2':'#292321',1270,470)
    return canvas
  }
  ctx.save()
  ctx.translate(800,474)
  ctx.rotate(n===0?-.092:n===1?-.03:-.13)
  if(!n){ctx.scale(1.045,1.06);ctx.translate(-650,-243);signature(ctx)}
  else{
    ctx.textAlign='center'
    ctx.fillStyle=n===1?'#1b419b':'#292321'
    ctx.font=n===1?'420px Allison':'382px Saint'
    const name=n===1?'Jamie Blake':'Rose Wilde'
    ctx.scale(1280/ctx.measureText(name).width,1)
    ctx.fillText(name,0,90)
  }
  ctx.restore()
  return canvas
}
