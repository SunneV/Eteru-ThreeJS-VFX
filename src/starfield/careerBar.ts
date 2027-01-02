import {contractTotal,projectId,research} from './research.js'
import {button,icon,label,gunName} from './instruments.js'

function projectName(item){
  return item.family?item.size+' · '+gunName(item)+(item.grade?' II':' I'):label('fields.'+item.key)
}

export function careerBar(save){
  const {cleared,next,offers}=research(save)
  const progress=Math.min(100,cleared*100/contractTotal)
  const step=Math.min(contractTotal,cleared)+' / '+contractTotal
  const item=offers[0]
  const line=item?projectName(item)+(offers.length>1?' +'+(offers.length-1):''):label('allPlans')
  const description=item?label('nextPlan')+' · '+label('unlockAt',{n:next}):label('max')
  const content=`<span class="sf-road-title">${label('contractCount')}<b>${step}</b></span>
    <span class="sf-road-meter"><i style="width:${progress}%"></i></span>
    <span class="sf-road-award">${icon(item?.family??'shield')}<span>${description}<b>${line}</b></span>${icon('next')}</span>`
  return button(item?'project':'view',content,{
    value:item?projectId(item):'map',style:'sf-road',hint:description+' · '+line})
}

export function awards(save){
  if(!save)return ''
  const {recent}=research(save)
  if(!recent.length)return ''
  const names=recent.map(item=>button('project',icon(item.family??'shield')+projectName(item),{value:projectId(item)}))
  return '<div class="sf-new-parts"><small>'+label('newPlan')+'</small>'+names.join('')+'</div>'
}
