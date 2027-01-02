import {helmRate} from './power.js'
import {button,icon,label,number} from './instruments.js'
import {combatRate} from './voyage.js'

// Compare the target loadout with the same crew aboard. The generator
// constrains sustainable gun throughput even if every gun fires at once.
export function readiness(ship){
  let cost=0,damage=0
  for(const gun of ship.loadout){
    if(gun.energy>ship.capacity)continue
    const cycle=gun.delay*ship.cycle
    cost+=gun.energy/cycle
    damage+=(gun.shield*.47+gun.hull*.53)/cycle
  }
  const fire=damage*Math.min(1,ship.output/Math.max(.01,cost))
  const defense=ship.hp+ship.shield*3
  const support=ship.wings*1.65+ship.flak*1.8
  const mobility=Math.sqrt(ship.turn*ship.speed)
  return Math.round(100*Math.sqrt((fire+support)*defense/2000)*(1+mobility/55))
}

export function strengths(model,reference){
  const score=readiness(model),change=score-readiness(reference)
  const details=[
    ['hull',model.hp,1200],['shield',model.shield,255,'6 × '],
    ['speed',model.speed*combatRate,4,'',' km/s'],['turnRate',helmRate(model)*combatRate,45,'','°/s'],
    ['capacity',model.capacity,310],['output',model.output*combatRate,26,'+','/s']
  ]
  const stats=details.map(([key,value,cap,pre='',unit=''])=>
    '<div><small>'+label(key)+'</small><b>'+pre+number(value)+unit+'</b>'+
    '<i><em style="width:'+Math.min(100,value/cap*100)+'%"></em></i></div>').join('')
  const delta=change&&model.key!==reference.key
    ?'<b class="'+(change<0?'is-lower':'is-higher')+'">'+(change>0?'+':'')+change+'</b>':''
  return '<div class="sf-rating" title="'+label('strengthHint')+'">'+icon('powerGraph')+
    '<small>'+label('rating')+'</small><strong>'+score+'</strong>'+delta+'</div><div class="sf-specs">'+stats+'</div>'
}

export function supportSlots(ship,active){
  const wings=ship.wings?icon('wing')+' × '+ship.wings:''
  const defense=ship.flak?icon('flak')+' '+ship.flak:''
  if(!wings&&!defense)return ''
  return '<li>'+button('editSupport',wings+'<b>'+label('support')+'</b>'+defense,
    {hint:label('wings')+' '+ship.wings+' · '+label('flak')+' '+ship.flak,value:ship.key,off:!active})+'</li>'
}
