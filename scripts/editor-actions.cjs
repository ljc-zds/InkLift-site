function options(key,title,names){
  return `<div class="setting"><h3>${title}</h3><div class="shortcuts" role="group" aria-label="${title}">`+
    names.map((name,i)=>`<button data-${key}="${i}" aria-pressed="false">${name}</button>`).join('')+'</div></div>'
}
function editor(id){
  const panelTitle={home:'Signature settings',pdf:'PDF selection',remover:'Paper & ink'}[id]
  const sourceAction={home:'Extract Signature',pdf:'Extract from PDF',remover:'Remove Background'}[id]
  const tweaks={
    home:`<div class="cropSize" hidden><span id="cropSize"></span>
      <button id="cropLess" aria-label="Shrink selection" class="iconbtn">@Minus</button>
      <button id="cropMore" aria-label="Expand selection" class="iconbtn">@Plus</button>
      <button id="recrop" hidden>@Crop Redraw</button></div>`+options('profile','Image source',['Photo','Scan','Screen']),
    pdf:`<button id="pickPage" class="docPick">@Files <span id="pageSource">Choose a PDF page</span> @ChevronRight</button>`,
    remover:options('profile','Paper background',['Light','Tinted','Shadow'])+
      options('preset','Ink cleanup',['Faint ink','Balanced','Speckles'])+
      '<div class="option"><label for="showLine">Preview on a line</label><input type="checkbox" class="switch" id="showLine" role="switch"></div>'
  }[id]
  const proof=id==='home'?'<div class="inkProof"><canvas id="inkProof" aria-label="Signature on a printed line"></canvas><small>Signature</small></div>':''
  return {panelTitle,sourceAction,tweaks,proof,cropAction:'Apply',saveAction:id==='remover'?'Download Transparent PNG':'Download PNG'}
}
module.exports={editor}
