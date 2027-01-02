import {catalogTerm} from '../i18n/catalogText.js'
import {isBlast} from '../catalog/actions.js'
import {fold} from '../catalog/search.js'
import {contextTags} from '../catalog/contextFilters.js'
import {cards,groupKey} from '../catalog/groups.js'
import {categoryKeyOf} from '../catalog/collection.js'

// Each card has one home. Classify by the actor's action before the visual
// type so e.g. a slash-shaped spell is not presented as a sword attack.
const sections=[
  ['melee','Close combat','sword',{
    sword:'Swords',heavy:'Heavy weapons',reach:'Spears & scythes',dagger:'Daggers',
    hands:'Unarmed',duel:'Duels'
  }],
  ['ranged','Ranged attacks','focus',{
    bows:'Archery',throws:'Throws',shots:'Magic shots',volleys:'Magic volleys'
  }],
  ['spells','Spells','wand',{
    beams:'Beams',arcs:'Lightning',fire:'Fire',air:'Wind & water',
    frost:'Ice & crystals',cuts:'Magic cuts',other:'Other spells'
  }],
  ['summon','Summons & portals','portal',{
    sky:'Meteors',portals:'Portals & rifts',runes:'Runes & seals',arms:'Weapons & shots',
    rituals:'Rituals',curses:'Curses',books:'Grimoires',wings:'Celestial wings',
    shadows:'Shadow summons',myths:'Mythic summons',calls:'Other summons'
  }],
  ['defense','Defense','shield',{guard:'Physical blocks',ward:'Magic shields'}],
  ['hits','Hits & blasts','pulse',{
    hits:'Hit reactions',explosions:'Explosions',waves:'Shockwaves',ground:'Ground strikes'
  }],
  ['actor','Character','wind',{
    steps:'Footsteps',trails:'Movement & trails',weapons:'Weapon enchants',
    heals:'Healing',body:'Auras & buffs'
  }],
  ['world','Environment','drop',{
    weather:'Weather & wind',water:'Water',plants:'Growth',smoke:'Fire & smoke',
    rubble:'Debris & ice',flags:'Flags',scenery:'Other scenery'
  }],
  ['space','Space Game','star',{
    'space-fields':'Force fields','space-weapons':'Space weapons'
  }]
]

// Narrow only the summon branch. A grimoire used as a shield stays in Defense.
const summonBranches={
  ritual:'rituals',curse:'curses',grimoire:'books',celestia:'wings',umbra:'shadows',mythos:'myths',dragon:'myths'
}
function branchOf(e){
  const category=categoryKeyOf(e)
  if(['flags','space-fields','space-weapons'].includes(category))return category
  const {action,type,weapon}=contextTags(e)
  switch(action){
    case 'melee':
      if(weapon==='none')return 'hands'
      if(weapon==='dagger')return 'dagger'
      if(weapon==='spear'||weapon==='scythe')return 'reach'
      if(weapon==='hammer'||weapon==='axe'||weapon==='greatsword')return 'heavy'
      return 'sword'
    case 'duel':case 'guard':case 'ward':return action
    case 'archery':return 'bows'
    case 'throw':return 'throws'
    case 'cast':return ({
      projectile:'shots',volley:'volleys',lightning:'arcs',beam:'beams',fire:'fire',wind:'air',
      'water-flow':'air',ice:'frost',crystal:'frost',slash:'cuts'
    })[type]??'other'
    case 'summon':return isBlast(e)?'sky':({
      rift:'portals',portal:'portals',projectile:'arms',volley:'arms',slash:'arms'
    })[type]??summonBranches[e.kind]??(type==='seal'?'runes':'calls')
    case 'ground':return type==='explosion'?'explosions':type==='shockwave'?'waves':'ground'
    case 'impact':return 'hits'
    case 'movement':return type==='footstep'?'steps':'trails'
    case 'self':return weapon!=='none'?'weapons':type==='heal'?'heals':'body'
    default:return ({
      weather:'weather',wind:'weather',lightning:'weather','water-flow':'water',splash:'water',
      growth:'plants',smoke:'smoke',fire:'smoke',ice:'rubble',debris:'rubble',crystal:'rubble'
    })[type]??'scenery'
  }
}

// Exact group names complement the text index without swallowing partial names.
const aliases={
  melee:'walka wręcz',ranged:'ataki dystansowe',spells:'czary|magia',summon:'przywołania',
  defense:'obrona',hits:'trafienia',actor:'postać',world:'otoczenie',
  rituals:'rytuały',curses:'klątwy',books:'grymuary|księgi',wings:'skrzydła',
  shadows:'przywołania cienia',myths:'mityczne przywołania',runes:'runy|pieczęcie',
  hands:'bez broni|pięści',sword:'miecze|miecz',heavy:'ciężka broń',reach:'kosy i włócznie',
  bows:'łuk|łucznictwo',throws:'rzuty',shots:'pociski',volleys:'salwy',arcs:'błyskawice',
  beams:'promienie',sky:'meteory|meteor',portals:'portale',ward:'bariery',guard:'bloki',
  space:'kosmos|gra kosmiczna','space-fields':'pola siłowe|osłony statków','space-weapons':'broń kosmiczna|uzbrojenie statków',
  flags:'flagi|flaga',trails:'smugi',weapons:'zaklinanie broni',body:'aury',heals:'leczenie',dagger:'sztylety'
}
const normalized=text=>fold(text).replaceAll('ł','l').replaceAll('&',' ').replace(/\s+/g,' ').trim()

export function libraryGroups(){
  const groups=[],byKey=new Map(),home=new Map(),leaves=new Map()
  for(const [id,title,icon,parts] of sections){
    const group={key:'use~'+id,get title(){return catalogTerm(title)},source:title,icon,children:[],count:0}
    groups.push(group)
    byKey.set(group.key,group)
    for(const [part,label] of Object.entries(parts)){
      const child={key:group.key+'~'+part,get title(){return catalogTerm(label)},source:label,count:0,parent:group}
      group.children.push(child)
      byKey.set(child.key,child)
      leaves.set(part,child)
    }
  }
  for(const e of cards){
    const child=leaves.get(branchOf(e))
    home.set(groupKey(e),child)
    child.count++
    child.parent.count++
  }
  const matches=(e,scope)=>{
    const child=home.get(groupKey(e))
    return !scope||scope===child||scope===child?.parent
  }
  const terms=new Map()
  for(const entry of byKey.values()){
    const alias=aliases[entry.key.split('~').at(-1)]
    for(const text of [entry.source,...(alias?alias.split('|'):[])])terms.set(normalized(text),entry)
  }
  function groupNamed(text){
    const token=normalized(text)
    return terms.get(token)??groups.flatMap(g=>[g,...g.children]).find(g=>normalized(g.title)===token)
  }
  return {groups,byKey,matches,groupNamed,sectionOf:e=>home.get(groupKey(e))}
}
