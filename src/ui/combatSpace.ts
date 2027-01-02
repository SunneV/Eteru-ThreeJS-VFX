import {classes,lineup} from '../combat/space/classes.js'
import {styles} from '../combat/space/styles.js'
import {deployments,entries,fieldOf,hasSalvo,limits,tactics,spaceConfig,spaceFields,spaceRange,spaceWeapons,weaponOf} from '../combat/space/plan.js'
import {names} from '../i18n/lang.js'
import {t} from '../i18n/runtime.js'
import {escapeHtml as esc,hexColor,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'
import {paletteMarkup} from './paletteEditor.js'

const responses={absorb:'combat.absorb',impact:'combat.recover',break:'combat.breach',raise:'combat.disperse'}
export const responseName=c=>t(responses[c.response])
export const fleetSize=spaceWeapons.length*spaceFields.length
export const spacePages=()=>[t('combat.weapon'),t('combat.shield'),t('combat.fleet'),'VFX']
export const weaponName=id=>names(weaponOf(id))[0]
export const fieldName=id=>names(fieldOf(id))[0]
export const spaceLabels=c=>[weaponName(c.weaponId),fieldName(c.fieldId),
  groupName(c),responseName(c)]

const silhouettes={
  shrike:'M30 12 3 2 9 10 2 10 2 14 9 14 3 22Z',
  caldera:'M26 3 9 4 5 7 3 7 3 17 5 17 9 20 26 21 20 16 28 14 28 10 20 8Z',
  manta:'M23 1 11 4 5 10 2 12 5 14 11 20 23 23 17 16 27 12 17 8Z',
  arbalest:'M30 5 9 6 3 3 4 10 1 12 4 14 3 21 9 18 30 19 14 12Z',
  vesper:'M31 12 17 7 28 5 4 2 7 8 2 9 2 15 7 16 4 22 28 19 17 17Z',
  rampart:'M30 9 27 9 25 6 20 6 19 4 3 4 1 8 1 16 3 20 19 20 20 18 25 18 27 15 30 15Z',
  aerie:'M30 7 28 4 7 2 3 4 3 8 21 9 2 10 2 14 21 15 3 16 3 20 7 22 28 20 30 17 20 12Z',
  kestrel:'M29 12 6 6 9 11 2 12 9 13 6 18Z',
  meridian:'M30 11 13 9 15 6 28 5 12 2 8 1 6 9 1 10 1 14 6 15 8 23 12 22 28 19 15 18 13 15 30 13Z',
  eclipse:'M26 7 19 2 11 1 5 5 3 12 5 19 11 23 19 22 26 17 26 15 18 19 12 18 9 14 12 12 9 10 12 6 18 5 26 9Z',
  heron:'M31 12 20 11 14 10 12 4 5 1 8 7 10 10 3 8 8 11 2 12 8 13 3 16 10 14 8 17 5 23 12 20 14 14 20 13Z',
  solstice:'M31 12 22 10 16 9 13 2 4 1 9 7 10 9 3 10 3 14 10 15 9 17 4 23 13 22 16 15 22 14Z',
  aureole:'M31 12 21 10 14 9 14 1 11 1 11 3 1 5 11 6 11 9 2 11 2 13 11 15 11 18 1 19 11 21 11 23 14 23 14 15 21 14Z',
  rivet:'M18 6 8 4 3 7 1 8 1 15 8 17 18 15 18 14 30 14 30 10 18 10Z',
  anvil:'M27 4 19 6 19 10 14 10 14 5 9 3 2 6 2 18 8 20 14 19 14 18 30 18 30 15 27 15Z',
  crucible:'M31 10 24 10 22 7 20 7 20 2 10 2 10 7 8 7 6 3 4 7 1 9 1 17 5 19 10 19 12 22 18 22 20 19 26 19 31 15Z',
  lamprey:'M31 10 24 8 17 9 25 1 14 4 9 10 1 7 8 12 1 17 9 14 14 20 25 23 17 15 24 16 31 14 26 12Z',
  thresher:'M31 10 24 6 17 8 11 1 12 8 7 10 1 4 4 12 1 20 7 14 12 16 11 23 17 16 24 18 31 14 25 12Z',
  leviathan:'M31 9 24 7 19 6 13 1 13 5 7 7 1 3 4 12 1 21 7 17 13 19 13 23 19 18 24 17 31 15 25 12Z',
  splinter:'M31 12 15 9 9 11 15 14ZM22 8 6 3 1 4ZM22 16 6 21 1 20ZM7 12 3 10 1 12 3 14Z',
  prisma:'M31 12 21 9 17 12 21 15ZM15 10 6 3 1 2 8 9ZM15 14 6 21 1 22 8 15ZM12 12 6 10 2 12 6 14Z',
  cathedra:'M31 12 21 9 18 12 21 15ZM15 1 12 7 15 10 18 7ZM15 23 12 17 15 14 18 17ZM12 12 7 9 1 12 7 15ZM8 3 7 7 10 9ZM8 21 7 17 10 15Z',
  monolith:'M12 1 17 2 20 7 23 10 23 14 20 17 17 22 12 23 13 16 8 14 8 10 13 8Z'
}
const shipMark=key=>'<svg class="cbShip" viewBox="0 0 32 24" fill="'+hexColor(classes[key].paint)+
  '" aria-hidden="true"><path d="'+silhouettes[key]+'"/></svg>'


const fleetText=id=>t('combat.fleet_'+id)
const lead=(key,count)=>classes[key].name+(count>1?' + '+(count-1):'')
const groupName=c=>lead(c.attacker,c.attackers+(c.tactic==='raid'?c.screen:0))+(c.returnFire?' ⇄ ':' → ')+lead(c.defender,c.defenders)
const shipLabel=k=>classes[k].name+' · '+fleetText(classes[k].style)+' · '+fleetText(classes[k].role)
function select(key,label,values,selected){
  const options=values.map(([id,text])=>'<option value="'+esc(String(id))+'"'+
    (selected===id?' selected':'')+'>'+esc(text)+'</option>').join('')
  return '<label class="cbWing"><span>'+esc(label)+'</span><select data-battle-field="'+key+
    '" aria-label="'+esc(label)+'">'+options+'</select></label>'
}

export function fleetPlans(c){
  const cards=Object.entries(deployments).map(([id,input])=>{
    const preset=spaceConfig(input)
    const active=['attacker','defender','weaponId','fieldId','tactic','entry','distance','salvos','response',
      'leftWing','rightWing','leftArms','rightArms','returnFire','counterWeaponId','counterFieldId','screen']
      .every(key=>String(preset[key])===String(c[key]))
    const arrow=preset.returnFire?' ⇄ ':' → '
    const fleet=left=>'<span>'+lineup(preset,left).map(shipMark).join('')+'</span>'
    const ships='<span class="cbFlotilla">'+fleet(true)+arrow+fleet(false)+'</span>'
    return '<button class="cbPlan" style="--plan-color:'+classes[preset.attacker].paint+
      '" data-battle="deployment:'+id+'" aria-pressed="'+active+'"><b>'+esc(fleetText(id))+'</b>'+ships+
      '<small>'+esc(groupName(preset))+'</small><span>'+esc(weaponName(preset.weaponId))+
      ' · '+esc(fieldName(preset.fieldId))+'</span></button>'
  })
  return '<section class="cbPlans"><h3>'+th('combat.choosePlan')+'</h3>'+
    '<div class="cbChoices" style="--n:1">'+cards.join('')+'</div></section>'
}

function fleetPage(c,{field,row,button,range,options}){
  const values=Object.keys(classes).map(key=>[key,shipLabel(key)])
  function vessels(left){
    const key=left?'attacker':'defender',count=key+'s',wing=left?'leftWing':'rightWing'
    const title=left?'leftFleet':'rightFleet'
    const hulls=yard=>Object.entries(classes).filter(([,{style}])=>style===yard).map(([id,{name,role}])=>button(key+':'+id,
      shipMark(id)+'<span>'+esc(name)+'<small>'+esc(fleetText(role))+'</small></span>',c[key]===id,shipLabel(id),'cbVessel'))
    const yards=Object.keys(styles).map(yard=>'<p class="cbHint">'+esc(fleetText(yard))+'</p>'+row(hulls(yard).join(''),2))
    const arms=left?'leftArms':'rightArms'
    const weapons=spaceWeapons.map(w=>[w.id,names(w)[0]])
    const arm=i=>left||c.returnFire?select(arms+'-'+i,t('combat.weapon')+' '+(i+2),weapons,c[arms][i]):''
    return range(c,count,'combat.fleet_'+title,...limits[count])+yards.join('')+
      c[wing].map((id,i)=>select(wing+'-'+i,fleetText(title)+' '+(i+2),values,id)+arm(i)).join('')
  }
  const maneuvers=Object.fromEntries(tactics.map(id=>[id,'combat.fleet_'+id]))
  const arrivals=Object.fromEntries(entries.map(id=>[id,'combat.fleet_'+(id==='none'?'skip':id)]))
  return field(th('combat.fleet_tactic'),options('tactic',maneuvers,2,t))+
    field(th('combat.fleet_entry'),options('entry',arrivals,2,t))+
    field(th('combat.fleet_returnFire'),options('returnFire',{false:'combat.fleet_oneWay',true:'combat.fleet_returnFire'},2,t))+
    range(c,'screen','combat.fleet_screen',...limits.screen)+
    range(c,'salvos','combat.fleet_salvos',...limits.salvos)+
    range(c,'tempo','combat.fleet_tempo',...limits.tempo)+
    range(c,'cameraRange','combat.fleet_cameraRange',...limits.cameraRange)+
    range(c,'distance','combat.distance',spaceRange.min,spaceRange.max)+range(c,'force','combat.force',30,180)+
    vessels(true)+vessels(false)
}

export function spacePage(c,page,mode,helpers){
  const {button,field,range,row,options}=helpers
  const weapon=weaponOf(c.weaponId),shield=fieldOf(c.fieldId)
  function loadout(title,key,selected,items){
    const [active,detail]=names(selected)
    const link='<a href="?fx='+selected.id+'" target="_blank" rel="noopener" title="'+esc(active)+'">#'+selected.id+' ↗</a>'
    const choices=items.map(item=>{
      const [short,description]=names(item)
      const swatch='<i style="background:linear-gradient(112deg,'+item.colors.map(hexColor).join(',')+')"></i>'
      return button(key+':'+item.id,swatch+esc(short),selected===item,
        short+' · '+description,'cbSwatch cbSystem')
    })
    return field(th(title)+' · '+esc(active)+' '+link,row(choices.join(''),2))+
      '<p class="cbHint">'+esc(detail)+'</p>'
  }
  function counter(key,items,side){
    return c.returnFire?select(key,fleetText(side),items.map(w=>[w.id,names(w)[0]]),c[key]):''
  }
  if(page===0){
    const arsenal=c.returnFire?[...c.leftArms,c.counterWeaponId,...c.rightArms]:c.leftArms
    const scatter=hasSalvo(weapon)||arsenal.some(id=>hasSalvo(weaponOf(id)))
    return row(button('examples',icon('plan')+th('combat.plans'),null)+
      button('page:2',icon('wind')+esc(fleetText(c.tactic)),null),2)+
      (scatter?range(c,'spread','editorTerms.spread',0,100):'')+
      counter('counterWeaponId',spaceWeapons,'rightFleet')+
      loadout(c.returnFire?'combat.fleet_leftFleet':'combat.weapon','weaponId',weapon,spaceWeapons)+
      button('page:1',th('combat.shield')+' · '+esc(fieldName(shield.id))+icon('right'),null,responseName(c),'cbSummary')
  }
  if(page===1)return field(th('combat.contact'),options('response',responses,2,t))+range(c,'veil','combat.fleet_veil',...limits.veil)+
    counter('counterFieldId',spaceFields,'leftFleet')+
    loadout(c.returnFire?'combat.fleet_rightFleet':'combat.shield','fieldId',shield,spaceFields)
  if(page===2)return fleetPage(c,helpers)
  return field(th('combat.detail'),options('compact',{false:'combatTerms.full',true:'combatTerms.compact'},null,t))+
    field(th('combat.weapon')+' · '+esc(weaponName(weapon.id))+button('resetColors',icon('undo')+' '+th('common.reset'),null,t('common.reset'),'cbReset'),
      paletteMarkup(c.colors,undefined,mode))
}
