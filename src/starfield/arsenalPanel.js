import {arsenal,families,familyGuns,fitMounts} from './arsenal.js'
import {canMount,slotsFor,outfit} from './catalog.js'
import {fieldFor,fieldTypes} from './fieldTypes.js'
import {armQuote,clearedContracts,fieldQuote,spareCopies} from './locker.js'
import {button,icon,cost,label,gunArc,gunName,gunRange,effectLink,number} from './instruments.js'
import {combatRate} from './voyage.js'

const mark=rank=>rank?' II':' I'
const unlock=at=>label('unlockAt',{n:at})
const tier=gun=>'<kbd>'+gun.size+'</kbd>'
const locked=part=>icon('lock')+'<span>'+part.at+'</span>'
const total=gun=>gun.burst>1?' · ×'+gun.burst:''

function purchase(save,part,price,fitted,wrong){
  const field=!part.family
  const value=field?part.key:part.model+'/'+part.grade
  const hint=wrong?label('sizeRequired',{size:part.size}):price===null?unlock(part.at)
    :price>save.credits?label('missing',{n:price-save.credits}):''
  const spare=!field&&!price&&!wrong?spareCopies(save,part.model,part.grade):0
  const stored=spare?' · '+label('armStore')+' ×'+spare:''
  const text=fitted?label('installed')+stored:wrong?icon('lock')+part.size
    :price===null?icon('lock')+unlock(part.at):price?label('buy')+cost(price):label('fit')+stored
  return button(field?'field':'install',text,{value,hint,style:'sf-buy',off:fitted||price===null||price>save.credits})
}

function comparison(save,ship,slot,gun,sample){
  const mount=slotsFor(ship.key)[slot],rank=gun.grade
  const battery=ship.loadout.find(g=>g.slot===slot)
  const active=battery?.model===gun.model&&battery.grade===rank
  const fits=canMount(ship.key,slot,gun.model)
  const area=fits?gunArc({mounts:fitMounts(mount,gun)}):'—'
  const action=purchase(save,gun,armQuote(save,slot,gun.model,rank),active,!fits)
  const draw=gun.energy>ship.capacity
    ?'<b class="sf-warning" title="'+label('weakCore')+'">'+gun.energy+' / '+ship.capacity+'</b>':gun.energy
  const data=[['shield',gun.shield],['hull',gun.hull],['energy',draw],
    ['cycle',number(gun.delay*ship.cycle/combatRate)+' s'],['angle',area],['range',gunRange(gun)+' km']]
  const demo=label(rank?'advanced':'stock')
  return `<div class="sf-comparison ${active?'is-live':''}">
    <div>${button('demo',icon('play')+demo,{value:rank,pressed:sample===rank,hint:label('salvoTest')+' · '+demo})}${effectLink(gun.fx)}</div>
    ${data.map(([key,value])=>`<span><small>${label(key)}</small>${value}</span>`).join('')}${action}</div>`
}

const selectedKey=(model,rack,bank)=>Object.hasOwn(arsenal,bank)?bank:model.slots[rack].weapon||'rook'
export function preview(model,rack,bank,sample,defense){
  const selected=selectedKey(model,rack,bank)
  const gun=arsenal[selected][sample]
  const field=defense?fieldFor(defense):null
  const id=field?field.fx??model.standardFieldId:model.fieldId
  const name=gunName(gun)+mark(sample)+total(gun)
  const family=gun.name?label('guns.'+gun.family)+' · ':''
  const title=field?label('fields.'+field.key)+' · '+name:family+gun.size+' · '+name
  return `<div class="sf-firing-range">
    <div><small>${icon('play')}${label('salvoTest')}</small><b>${title}</b><small>#${field?id:gun.fx}</small></div>
    <div aria-label="${title}" role="img" data-range-sample data-weapon="${selected}" data-grade="${sample}" data-defense="${id}"></div>
  </div>`
}

function matches(model,selected,rack){
  const gun=arsenal[selected][0]
  const sockets=model.slots.filter(item=>canMount(model.key,item.slot,selected))
  const links=sockets.map(({slot,size})=>button('assign','<kbd>'+(slot+1)+' · '+size+'</kbd>',{value:slot+'/'+selected,
    pressed:slot===rack,hint:label('slot',{n:slot+1})+' · '+gunArc({mounts:fitMounts(slotsFor(model.key)[slot],gun)})})).join('')
  const desc=sockets.length?label('match'):label('noSeat')+' · '+gun.size
  return '<div class="sf-compatible"><small>'+desc+'</small>'+links+'</div>'
}

function category(save,model,rack,selected){
  const gun=arsenal[selected][0]
  const first=key=>familyGuns[key].find(id=>canMount(model.key,rack,id))??familyGuns[key][0]
  const nav=families.map(key=>button('family',icon(key),{value:first(key),pressed:key===gun.family,
    hint:label('guns.'+key),style:'sf-family'})).join('')
  const choices=familyGuns[gun.family].map(key=>{
    const item=arsenal[key][0],stock=save.stock[key]
    const fits=canMount(model.key,rack,key),price=armQuote(save,rack,key)
    const ready=clearedContracts(save)>=item.at||!!stock?.some(Boolean)
    const name=gunName(item)
    const badge=!ready?locked(item):price===0||fits&&armQuote(save,rack,key,1)===0?icon('check'):''
    const hint=name+' · '+(!fits?label('sizeRequired',{size:item.size}):ready?label('guns.'+item.family):unlock(item.at))
    return button('bank',tier(item)+'<span>'+name+'</span><small>'+badge+'</small>',{
      value:key,hint,pressed:selected===key,style:fits?'sf-choice':'sf-choice sf-incompatible'})
  }).join('')
  return `<nav class="sf-families" aria-label="${label('pickGun')}">${nav}</nav>
    <nav class="sf-banks" data-family="${gun.family}">${choices}</nav>`
}

export function batteries(save,model,bank,rack,sample){
  const point=model.slots[rack],selected=selectedKey(model,rack,bank)
  const detail=arsenal[selected].map(gun=>comparison(save,model,rack,gun,sample)).join('')
  const empty=button('install',label('unmount'),{value:'/0',off:!point.weapon,style:'sf-buy'})
  const current=model.loadout.find(g=>g.slot===rack)
  const name=current?gunName(current)+mark(current.grade):label('empty')
  return `<div class="sf-row sf-mount-name"><h3>${label('slot',{n:rack+1})} · ${point.size} · ${name}</h3>${empty}</div>
    ${category(save,model,rack,selected)}${matches(model,selected,rack)}<div class="sf-pair">${detail}</div>`
}

export function defenses(save,model,preview){
  const item=fieldFor(preview),active=item.key===save.fieldType
  const available=clearedContracts(save)
  const picks=fieldTypes.map(part=>{
    const owned=save.fields.includes(part.key),title=label('fields.'+part.key)
    const badge=owned?icon('check'):part.at>available?locked(part):''
    return button('previewField','<span>'+title+'</span><small>'+badge+'</small>',{
      value:part.key,pressed:item.key===part.key,hint:title+(owned?'':' · '+unlock(part.at)),style:'sf-choice'})
  }).join('')
  const capacity=outfit({...save,fieldType:item.key}).shield
  const action=purchase(save,item,fieldQuote(save,item.key),active,false)
  const numberOfSectors='6 × '+capacity
  return `<nav class="sf-banks sf-field-list" data-family="field">${picks}</nav>
    <article class="sf-option sf-field-choice ${active?'is-fitted':''}">
      <div class="sf-row"><h3>${icon('shield')}${label('fields.'+item.key)}</h3>${action}</div>
      <p>${label('fieldRules.'+item.key)}</p>
      <div class="sf-row"><span>${label('shield')} · <b>${numberOfSectors}</b></span>${effectLink(item.fx??model.standardFieldId)}</div>
    </article>`
}
