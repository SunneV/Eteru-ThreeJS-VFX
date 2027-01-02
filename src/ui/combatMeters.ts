import {lang,t} from '../i18n/runtime.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {npc,term} from './combatText.js'
import {classes} from '../combat/space/classes.js'
import {damageAt,initialHP} from '../combat/damage.js'
import {equipmentIcon} from './equipment.js'

function bar(label,totals=''){
  return '<div class="cbHealth"><div><b>'+esc(label)+'</b><strong></strong>'+totals+'</div><progress></progress></div>'
}
// Damage is a share of a hull. People read whole points, and one that lives has at least one.
export const points=x=>x>0?Math.max(1,Math.round(x)):0
export function combatMeters(root){
  const host=document.createElement('div')
  host.className='cbMeters paper'
  root.append(host)
  let actors,ward,previous,language,last=-1,collapsed=false
  function mount(plan){
    const ship=plan.config.type==='space'
    const grouped=ship&&plan.enemies.length>2
    if(grouped!==(previous?.config.type==='space'&&previous.enemies.length>2))collapsed=grouped
    previous=plan;language=lang;last=-1
    const name=unit=>ship?(plan.enemies.length>1?(unit.left?'◀ ':'▶ ')+(unit.index+1)+' · ':'')+
      classes[unit.key].name:npc(unit.i+1)
    host.innerHTML='<button data-fold-health title="'+th('combat.toggleMeters')+'">'+equipmentIcon('shield')+'<span>'+th('combat.damage')+'</span></button>'+
      (plan.groupWard?bar(ship?t('combat.shield'):t('combat.domeNpc',{index:plan.groupWard.caster+1})):'')+
      '<div class="cbHPs">'+plan.enemies.map(o=>bar(name(o),'<em></em>')).join('')+'</div>'
    const elements=[...host.querySelectorAll('.cbHealth')].map(el=>({
      el,amount:el.querySelector('strong'),value:el.querySelector('progress'),last:el.querySelector('em')}))
    ward=plan.groupWard?elements.shift():null
    actors=elements
    const fold=host.querySelector('button')
    const refresh=()=>{
      fold.setAttribute('aria-expanded',String(!collapsed))
      host.querySelector<HTMLElement>('.cbHPs').hidden=collapsed
    }
    fold.onclick=()=>{collapsed=!collapsed;refresh()}
    refresh()
  }
  function paint(row,current,max,unit,flash){
    row.el.style.setProperty('--flash',flash)
    if(row.current===current&&row.max===max)return
    row.current=current;row.max=max
    row.value.max=max
    row.value.value=current
    const ratio=points(current)+' / '+points(max)
    row.amount.textContent=unit==='hits'?t('combatTimeline.hits',{count:ratio},max):ratio+' '+term(unit)
  }
  return (plan,time)=>{
    if(plan!==previous||language!==lang)mount(plan)
    if(time===last)return
    last=time
    const info=damageAt(plan,time)
    if(ward){
      const w=info.ward
      paint(ward,w.remaining,w.max,w.unit,w.flash)
      if(w.broken&&ward.broken!==w.broken)ward.amount.textContent=t('combat.broken',{unit:term(w.unit)})
      ward.broken=w.broken
    }
    for(const [i,row] of actors.entries()){
      const a=info.enemies[i]
      paint(row,a.hp,plan.enemies[i].capacity??initialHP,'HP',a.flash)
      const block=a.blocked&&a.flash>0
      if(row.total===a.total&&row.hit===a.lastHit&&row.block===block)continue
      row.total=a.total;row.hit=a.lastHit;row.block=block
      const total=points(a.total)
      row.last.textContent=block?t('combatTerms.reactionGuard'):total?'−'+total:''
      row.el.title=plan.config.type==='space'?t('combat.hull')+' · '+t('combat.damage')+' '+total:t('combat.totals',{index:i+1,last:points(a.lastHit),total})
    }
  }
}
