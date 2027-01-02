import {formatNumber,lang} from '../i18n/runtime.js'
import {activityXP,contractXP,duty,milestones,stations,training} from './crew.js'
import {icon,label,message} from './instruments.js'

const symbols={helm:'logo',gunnery:'pulse',shields:'shield',reactor:'energy',repair:'repair'}
const views=new WeakMap()

export function watch(){
  const columns=stations.map(key=>
    '<span class="sf-post" role="img" tabindex="0" data-duty="'+key+'">'+icon(symbols[key])+
    '<b></b><small></small><i><em></em><u></u></i></span>')
  return '<div class="sf-watch" role="group" aria-label="'+label('activeCrew')+'">'+columns.join('')+'</div>'
}

function perk(key,stats){
  const info=key==='repair'?'crewRepairInfo':key+'Info'
  const percent=value=>formatNumber(value*100,1)+'%'
  const extra=key==='shields'?' · '+message('reflect')+' '+percent(stats.reflect)+
    ' · '+message('surge')+' '+percent(stats.surge):''
  return message(info)+' +'+percent(stats[key]-1)+extra
}

function bind(row){
  const posts=Array.from(row.children,(node:HTMLElement)=>({
    node,key:node.dataset.duty,level:node.querySelector('b'),gain:node.querySelector('small'),
    bank:node.querySelector('em'),pending:node.querySelector('u')
  }))
  const view={posts,points:{},lang}
  row.setAttribute('aria-label',message('activeCrew'))
  views.set(row,view)
  return view
}

function paint(post,crew,points,pay,stats){
  const {key,node}=post
  if(stats){
    post.saved=crew[key]
    post.rank=duty(crew,key)
    post.level.textContent=String(post.rank.level)
    post.bank.style.width=post.rank.progress*100+'%'
    post.perk=perk(key,stats)
  }
  post.points=points
  post.pay=pay
  const {xp,next,level}=post.rank
  const future=duty(crew,key,points+pay)
  const earned=Math.min(points,future.xp-xp)
  const award=future.xp-xp-earned
  // The number continues counting even if this level's rail fills mid-pass.
  const length=next?Math.min(next-xp,earned)/(next-milestones[level-1]):0
  post.gain.textContent=earned?'+'+earned:''
  post.pending.style.width=length*100+'%'
  node.dataset.pending=String(future.level>level)
  const unit=message('xp')
  const name=message(key==='shields'?'shield':key)
  const progress=next?xp+' / '+next+' '+unit:message('max')
  const lines=[name+' · '+message('level',{n:level})+' · '+progress,post.perk]
  if(next&&pay){
    const bonus=award?' +'+award+' '+unit+' ('+message('mission')+')':''
    const promotion=future.level>level?' · ↑ '+message('level',{n:future.level}):''
    lines.push(message('won')+' → +'+earned+' '+unit+bonus+' → '+future.xp+' '+unit+promotion)
  }
  const hint=lines.join('\n')
  node.setAttribute('title',hint)
  node.setAttribute('aria-label',hint)
}

export function updateWatch(root,{save,battle}){
  const crew=save?.crew
  if(!crew)return
  const row=root.querySelector('.sf-watch')
  if(!row)return
  let view=views.get(row)
  if(!view||view.lang!==lang)view=bind(row)
  const live=battle&&!battle.paid&&(!battle.done||battle.done==='won')
  const pay=live?contractXP(battle):0
  if(live)activityXP(battle,view.points)
  let stats
  for(const post of view.posts){
    const points=live?view.points[post.key]:0
    const changed=!post.rank||post.saved!==crew[post.key]
    if(!changed&&post.points===points&&post.pay===pay)continue
    if(changed)stats??=training(crew)
    paint(post,crew,points,pay,changed?stats:null)
  }
}
