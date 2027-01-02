import {arsenal,families,familyGuns,sizes} from './arsenal.js'
import {gridNeed,gridReading,hardpointShop} from './hardpointShop.js'
import {powerCheck} from './campaign.js'
import {canMount,outfit,slotsFor} from './catalog.js'
import {fieldFor,fieldTypes} from './fieldTypes.js'
import {armQuote,clearedContracts,fieldQuote,spareCopies} from './locker.js'
import {button,icon,cost,label,gunName,effectLink} from './instruments.js'
import {aperture,armComparison,mark,mountingIssue} from './armComparison.js'

const unlock=at=>label('unlockAt',{n:at})
const tier=gun=>'<kbd>'+gun.size+'</kbd>'
const locked=part=>icon('lock')+'<span>'+part.at+'</span>'
const total=gun=>gun.burst>1?' · ×'+gun.burst:''

function purchase(save,part,price,fitted,wrong,check?){
  const field=!part.family
  const value=field?part.key:part.model+'/'+part.grade
  const blocked=check&&!check.ok&&!fitted&&!wrong&&price!==null
  const hint=wrong||(blocked?gridNeed(check):price===null?unlock(part.at)
    :price>save.credits?label('missing',{n:price-save.credits}):'')
  const spare=!field&&!price&&!wrong?spareCopies(save,part.model,part.grade):0
  const stored=spare?' · '+label('armStore')+' ×'+spare:''
  const text=fitted?label('installed')+stored:wrong?icon('lock')+wrong
    :price===null?icon('lock')+unlock(part.at):price?label('buy')+cost(price):label('fit')+stored
  const badge=field?'':'<kbd>'+mark(part.grade)+'</kbd>'
  return button(field?'field':'install',badge+text,{value,hint,style:'sf-buy',off:!!blocked||fitted||price===null||price>save.credits})
}

function offer(save,ship,seat,gun,current){
  const {model,grade}=gun
  const active=current?.model===model&&current.grade===grade
  const issue=mountingIssue(ship,seat,gun)
  const check=issue?null:powerCheck(save,'install',model,seat.slot,grade)
  const price=armQuote(save,seat.slot,model,grade)
  const action=purchase(save,gun,price,active,issue,check)
  const note=check?gridReading(check):''
  return '<div class="sf-comparison'+(active?' is-live':'')+'">'+
    '<div>'+note+effectLink(gun.fx)+'</div>'+action+'</div>'
}

const selectedKey=(model,rack,bank)=>Object.hasOwn(arsenal,bank)?bank:model.slots[rack].weapon||'rook'
export function preview(model,rack,bank,sample,defense){
  const selected=selectedKey(model,rack,bank)
  const gun=arsenal[selected][sample]
  const field=defense?fieldFor(defense):null
  const id=field?field.fx??model.standardFieldId:model.fieldId
  const name=gunName(gun)+' '+mark(sample)+total(gun)
  const title=field?label('fields.'+field.key)+' · '+name:gun.size+' · '+name+(gun.name?' · '+label('guns.'+gun.family):'')
  return `<div class="sf-firing-range">
    <div><small>${icon('play')}${label('salvoTest')}</small><b>${title}</b><small>#${field?id:gun.fx}</small></div>
    <div aria-label="${title}" role="img" data-range-sample data-weapon="${selected}" data-grade="${sample}" data-defense="${id}"></div>
  </div>`
}

function matches(model,seats,selected,rack){
  const gun=arsenal[selected][0]
  const sockets=seats.filter(item=>canMount(model.key,item.slot,selected))
  const links=sockets.map(seat=>button('assign','<kbd>'+(seat.slot+1)+' · '+seat.size+'</kbd>',{value:seat.slot+'/'+selected,
    pressed:seat.slot===rack,hint:label('slot',{n:seat.slot+1})+' · '+aperture(seat,gun)})).join('')
  const desc=sockets.length?label('match'):label('noSeat')+' · '+gun.size
  return '<div class="sf-compatible"><small>'+desc+'</small>'+links+'</div>'
}

function category(save,model,rack,selected,caliber){
  const gun=arsenal[selected][0]
  const fits=key=>canMount(model.key,rack,key)
  const bySize=(family,size)=>familyGuns[family].filter(key=>!size||arsenal[key][0].size===size)
  function first(family){
    const choices=bySize(family,caliber)
    const available=choices.length?choices:familyGuns[family]
    return available.find(fits)??available[0]
  }
  const nav=families.map(key=>button('family',icon(key),{value:first(key),pressed:key===gun.family,
    hint:label('guns.'+key),style:'sf-family'})).join('')
  const filters=['',...sizes].map(size=>{
    const candidates=bySize(gun.family,size)
    const pick=candidates.includes(selected)?selected:candidates.find(fits)??candidates[0]
    return button('caliber',size||label('allSizes'),{value:size+'/'+(pick??''),pressed:size===caliber,off:!pick})
  }).join('')
  const choices=bySize(gun.family,caliber).map(key=>{
    const item=arsenal[key][0],stock=save.stock[key]
    const issue=mountingIssue(model,model.slots[rack],item)
    const ready=clearedContracts(save)>=item.at||!!stock?.some(Boolean)
    const name=gunName(item)
    const owned=!issue&&(armQuote(save,rack,key)===0||armQuote(save,rack,key,1)===0)
    const badge=!ready?locked(item):owned?icon('check'):''
    const hint=name+' · '+(issue||(ready?label('guns.'+item.family):unlock(item.at)))
    const style='sf-choice'+(issue?' sf-incompatible':'')+(item.trait?' sf-special':'')
    return button('bank',tier(item)+'<span>'+name+'</span><small>'+badge+'</small>',{
      value:key,hint,pressed:selected===key,style})
  }).join('')
  return '<nav class="sf-families" aria-label="'+label('pickGun')+'">'+nav+'</nav>'+
    '<nav class="sf-calibers"><b>'+label('guns.'+gun.family)+'</b>'+filters+'</nav>'+
    '<nav class="sf-banks" data-family="'+gun.family+caliber+'">'+choices+'</nav>'
}

export function batteries(save,model,bank,rack,sample,{caliber='',showStat}:{caliber?:string,showStat?:string}={}){
  const seats=slotsFor(model.key,save.sockets),seat=seats[rack]
  const selected=selectedKey(model,rack,bank),pair=arsenal[selected],gun=pair[sample]
  const current=model.loadout.find(g=>g.slot===rack)
  const empty=button('install',label('unmount'),{value:'/0',off:!current,style:'sf-buy'})
  const name=current?gunName(current)+' '+mark(current.grade):label('empty')
  const active=gun.size===caliber?caliber:''
  const title='<b>'+tier(gun)+gunName(gun)+total(gun)+'</b>'
  const trait=gun.trait?'<span>'+label(gun.trait)+'</span>':''
  const jump=button('compareGun','<span>'+label('compareGun')+'</span>'+icon('next'),{hint:label('compareGun')})
  const back=button('compareGun',icon('prev'),{value:'back',hint:label('pickGun')})
  const offers=pair.map(part=>offer(save,model,seat,part,current)).join('')
  return '<div class="sf-row sf-mount-name"><h3>'+label('slot',{n:rack+1})+' · '+seat.size+' · '+name+'</h3>'+jump+empty+'</div>'+
    category(save,model,rack,selected,active)+'<div class="sf-weapon-head">'+title+trait+back+'</div>'+
    '<div class="sf-pair">'+armComparison(model,seat,current,pair,sample,showStat)+offers+'</div>'+
    matches(model,seats,selected,rack)+hardpointShop(save,model,rack)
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
