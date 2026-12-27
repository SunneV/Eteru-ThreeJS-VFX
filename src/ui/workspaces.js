import {t,label} from '../i18n/runtime.js'
import {unit} from './units.js'
import {manualControlEnabled} from './practice.js'
import {equipmentIcon} from './equipment.js'
import {equipmentFor,EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {actionProfile} from '../catalog/actions.js'
import {PREVIEW_MODES} from '../actors/bind.js'
import {icon} from './icons.js'
import {escapeHtml as esc} from './dom.js'
import {compatibleModes,scenariosFor,SCENARIOS,isBlast} from '../api/actions.js'

import {workspaces} from './workspaceNav.js'
import {gamesCover} from './gameChooser.js'

export function workspaceHome(){
  return '<div class="workspaceCards">'+workspaces().map(([key,title,desc,image])=>
    '<button type="button" class="workspaceCard" data-act="workspace:'+key+'">'+
      (key==='games'?gamesCover():'<img src="./assets/stills/studio/'+image+'.png" alt="">')+
      '<span><strong>'+esc(title)+'</strong>'+icon('right')+'</span><small>'+esc(desc)+'</small></button>'
  ).join('')+'</div>'
}

export {compatibleModes}

const paths={
  auto:'M5 6h14m-14 6h14m-14 6h14M8 4v4m7 2v4m-5 2v4',
  swordsman:'M2 12h20m-5-5 5 5-5 5',overhead:'M12 2v20m-5-5 5 5 5-5',
  rising:'M4 20 20 4m-7 0h7v7',thrust:'M2 14h13l5-3-5-3H9m-3 2v8',
  duel:'M4 5h16L4 19h16',actor:'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M5 21a7 6 0 0 1 14 0',
  rush:'M3 19 13 9M9 21 21 9M3 12l8-8',launch:'M4 20 19 5M8 5h11v11M4 13l9-9',
  sumi:'M4 6q12 11 17-3Q21 23 4 6Z',
  dash:'M4 6l6 6-6 6m9-12 6 6-6 6',summon:'M3 16q9-7 18 0-9 8-18 0M12 2v11m-5-6 5-5 5 5',
  aura:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0'
}
const symbol=id=>paths[id]?'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[id]+'"/></svg>':
  equipmentIcon(({guard:'shield',mage:'wand',ward:'crescent_staff',slam:'hammer'})[id]||id)

export function actionPicker(s,{mode,weapon,distance,scenario='auto',compact=false}){
  const term=text=>label('encounter',text)
  const profile=actionProfile(s)
  const gear=equipmentFor(s,profile)
  const item=(act,name,mark,selected,hint=name)=>
    '<button type="button" class="contextChoice" data-act="'+act+'" title="'+esc(hint)+'" aria-label="'+
    esc(hint)+'" aria-pressed="'+selected+'">'+mark+'<span>'+esc(name)+'</span></button>'
  const row=(label,cells)=>'<section><h3>'+label+'</h3><div class="contextRow">'+cells+'</div></section>'
  const motions=compatibleModes(s).map(k=>item('motion:'+k,term(PREVIEW_MODES[k]),symbol(k),k===mode)).join('')
  const tools=gear.compatible.map(k=>{
    const equipment=term(EQUIPMENT_LABELS[k])
    const hint=t(k===gear.recommended?'encounter.recommended':'encounter.compatible',{equipment})
    return item('equip:'+k,equipment,equipmentIcon(k),k===(weapon||gear.recommended),hint)
  }).join('')
  const targets=scenariosFor(s)
  const selected=scenario==='auto'?(isBlast(s)?'blast':profile.action==='melee'&&mode!=='actor'?'passive':'solo'):scenario
  const encounter=targets.length>1?row(esc(t('encounter.opponent')),targets.map(k=>item('encounter:'+k,term(SCENARIOS[k]),
    symbol(k==='counter'?'sword':k==='solo'?'actor':k==='crowd'?'auto':'aura'),k===selected)).join('')):''
  const distanceRow=isBlast(s)||['cast','summon','throw','archery'].includes(profile.action)?
    row(esc(t('encounter.distance')),[6,10,14,18,24].map(n=>item('distance:'+n,n+unit(' m'),icon('right'),distance===n)).join('')):''
  const equipment=gear.recommended==='none'&&gear.compatible.length===1?'':row(esc(t('encounter.equipment')),tools)
  const practice=['melee','archery','cast','summon','throw','ground','movement'].includes(profile.action)||isBlast(s)
  return '<div class="contextPicker'+(compact?' compact':'')+'">'+
    (compact?'':'<p>'+esc(s.short)+' &nbsp; / &nbsp; '+esc(term(profile.label))+'</p>')+
    encounter+(compatibleModes(s).length>1?row(esc(t('encounter.motion')),motions):'')+distanceRow+
    (compact?'':equipment)+'<div class="contextActions">'+
    (compact?'<button class="action" data-act="context">'+esc(t('encounter.equipment'))+'</button>':'<button class="action" data-act="motion:off">'+esc(t('encounter.justVfx'))+'</button>')+
    (manualControlEnabled&&practice?'<button class="action practiceStart" data-act="practice">'+esc(t('encounter.practice'))+'</button>':'')+'</div></div>'
}

const symbols={melee:'sword',archery:'bow',throw:'dagger',cast:'wand',guard:'shield',ward:'crescent_staff',
  self:'aura',ground:'hammer',impact:'thrust',movement:'dash',summon:'summon',world:'auto',duel:'duel'}
export function actionSymbol(key){return symbol(symbols[key])}
