const pages=require('./pages.cjs')
const sets=require('./sample-sets.cjs')
const {groups}=require('./tasks.cjs')
const {editor}=require('./editor-actions.cjs')
const read=name=>require('node:fs').readFileSync('scripts/pages/'+name+'.html','utf8')

function samplePicker(id){
  if(!groups[id])return ''
  const options=Object.entries(groups[id]).map(([group,label])=>
    `<option value="${group}" data-set='${JSON.stringify(sets[group].slice(1))}'>${label}</option>`).join('')
  const buttons=sets[id][1].map((row,i)=>
    `<button data-sample="${i}" aria-label="${row[0]} sample" aria-pressed="${i===(sets[id][2]||0)}"><canvas></canvas><span>${row[0]}</span></button>`).join('')
  return `<div class="try"><label for="sampleGroup">Examples<select id="sampleGroup">${options}</select></label>
    <div class="samples" role="group" aria-label="Sample signatures">${buttons}</div></div>`
}
module.exports=function layout(page){
  const tools=pages.map(other=>{
    const current=page.id===other.id
    const href=current?'#tool':(page.slug?'../':'')+other.slug
    return `<a href="${href}"${current?' aria-current="page"':''}>${other.nav}</a>`
  }).join('')
  const nav=tools+'<a href="#how-it-works">How it works</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a>'
  return {nav,tools,content:read(page.id),samplePicker:samplePicker(page.id),...editor(page.id)}
}
