import {damageAt,initialHP} from '../combat/damage.js'
import {equipmentIcon} from './equipment.js'

function bar(label,totals=''){
  return '<div class="cbHealth"><div><b>'+label+'</b><strong></strong>'+totals+'</div><progress></progress></div>'
}
export function combatMeters(root){
  const host=document.createElement('div')
  host.className='cbMeters paper'
  root.append(host)
  let actors,ward,previous,last=-1,collapsed=false
  function mount(plan){
    previous=plan;last=-1
    host.innerHTML='<button data-fold-health title="Expand or collapse damage meters">'+equipmentIcon('shield')+'<span>Damage</span></button>'+
      (plan.groupWard?bar('Dome · NPC '+(plan.groupWard.caster+1)):'')+
      '<div class="cbHPs">'+plan.enemies.map(o=>bar('NPC '+(o.i+1),'<em></em>')).join('')+'</div>'
    const elements=[...host.querySelectorAll('.cbHealth')].map(el=>({
      el,amount:el.querySelector('strong'),value:el.querySelector('progress'),last:el.querySelector('em')}))
    ward=plan.groupWard?elements.shift():null
    actors=elements
    const fold=host.querySelector('button')
    const refresh=()=>{
      fold.setAttribute('aria-expanded',String(!collapsed))
      host.querySelector('.cbHPs').hidden=collapsed
    }
    fold.onclick=()=>{collapsed=!collapsed;refresh()}
    refresh()
  }
  function paint(row,current,max,unit,flash){
    row.value.max=max
    row.value.value=current
    row.el.style.setProperty('--flash',flash)
    row.amount.textContent=current+' / '+max+' '+unit
  }
  return (plan,t)=>{
    if(plan!==previous)mount(plan)
    if(t===last)return
    last=t
    const info=damageAt(plan,t)
    if(ward){
      const w=info.ward
      paint(ward,w.remaining,w.max,w.unit,w.flash)
      if(w.broken)ward.amount.textContent='Broken · 0 '+w.unit
    }
    for(const [i,row] of actors.entries()){
      const a=info.enemies[i]
      paint(row,a.hp,initialHP,'HP',a.flash)
      row.last.textContent=a.blocked&&a.flash>0?'Block':a.total?'−'+a.total:''
      row.el.title='NPC '+(i+1)+' · Last hit '+a.lastHit+' · Total damage '+a.total
    }
  }
}
