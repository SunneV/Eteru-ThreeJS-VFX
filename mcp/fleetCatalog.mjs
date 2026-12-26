import {foldSearch} from '../src/catalog/searchText.js'
import {classes,lineup} from '../src/combat/space/classes.js'
import {deployments,fieldOf,spaceConfig,weaponOf} from '../src/combat/space/command.js'
import {languages} from '../src/i18n/languages.js'
import english from '../src/i18n/en/combat.js'

const flightTags={
  belt:['asteroid','asteroids','rocks','debris','dodge','evasion'],
  raid:['dreadnought','fighters','swarm','escort','flank','ambush'],
  pincer:['vertical','dive','overhead','flank','rear','attack'],
  eclipse:['carrier','crescent','crossfire','formation','barrage','dreadnought'],
  orbit:['circle','encircle','flank','flyby','rear']
}
const labels=keys=>keys.map(key=>classes[key].name).join(', ')
function record([key,input]){
  const config=spaceConfig(input),id='space-'+key
  const left=lineup(config,true),right=lineup(config,false)
  const weapon=weaponOf(config.weaponId),shield=fieldOf(config.fieldId)
  const roles=[...left,...right].flatMap(k=>[classes[k].role,classes[k].style])
  const systems=[weapon,shield,...config.leftArms.map(weaponOf)]
  if(config.returnFire)systems.push(weaponOf(config.counterWeaponId),fieldOf(config.counterFieldId),
    ...config.rightArms.map(weaponOf))
  const tags=[...new Set(['space',key,config.tactic,config.entry,config.response,...(flightTags[config.tactic]??[]),
    config.returnFire?'crossfire':'one-way',...roles,...systems.map(row=>row.short)])]
  const title=english['fleet_'+key],school=english.space
  const summary=labels(left)+(config.returnFire?' ⇄ ':' → ')+labels(right)+
    ' · '+weapon.short+' → '+shield.short+' · '+config.salvos+(config.salvos===1?' salvo':' salvos')
  const aliasKeys=[key,config.tactic,config.entry,...roles].map(k=>'fleet_'+k)
  const terms=[id,title,summary,school,...tags,...systems.flatMap(s=>['#'+s.id,s.name,s.element])]
  return {id,title,summary,school,tags,config,aliasKeys,terms,elements:systems.map(s=>foldSearch(s.element))}
}

// Index localized names without mutating the studio's active language.
let index
async function records(){
  const locales=await Promise.all(languages.map(async({code})=>{
    const mod=await import('../src/i18n/'+code+'/combat.js')
    return mod.combat??mod.default
  }))
  return Object.entries(deployments).map(entry=>{
    const {aliasKeys,terms,...row}=record(entry)
    const aliases=locales.flatMap(lang=>[lang.space,lang.fleet,...aliasKeys.map(key=>lang[key])])
    return {...row,search:foldSearch([...terms,...aliases].join(' '))}
  })
}

export async function fleetRecipes(query,filters){
  const words=foldSearch(query).split(/\s+/).filter(Boolean)
  const rows=await (index??=records())
  const type=foldSearch(filters.type),family=foldSearch(filters.family)
  return rows.filter(row=>(!type||['all','space',row.config.tactic].includes(type))&&
    (!family||['all','space','space combat',foldSearch(row.id.slice(6))].includes(family))&&
    (!filters.element||row.elements.includes(foldSearch(filters.element)))&&words.every(w=>row.search.includes(w)))
}
