import {isStudy,clipIndex} from '../catalog/restored.js'
import {effects} from '../catalog/collection.js'
import {sequencePickers} from './sequence.js'
import {isArsenal,variations} from '../catalog/groups.js'
import {names} from '../i18n/lang.js'

const expanded=new Map()
export function registerSections(editor){
  editor.addEventListener('toggle',event=>{
    const section=event.target.dataset.sectionKey
    if(section)expanded.set(section,event.target.open)
  },true)
}
export function section(key,title,html,open=true){
  if(!html)return ''
  return '<details class="fold" data-section-key="'+key+'" '+((expanded.get(key)??open)?'open':'')+'><summary>'+title+'</summary><div>'+html+'</div></details>'
}
export function specific(s,{range,optionsList,volleyOptions}){
  const list=variations(s)
  const select=(key,label,map,value)=>'<label class="picker">'+label+'<select id="'+key+'" aria-label="'+label+'">'+optionsList(map,value)+'</select></label>'
  let html=''
  if(isStudy(s)||s.kind==='breaker'){
    const row=s.kind==='breaker'?2:clipIndex(s),start=4761+(row-1)*6
    const water=s.kind==='current'||s.kind==='breaker'
    const list=(water?effects.filter(e=>e.kind==='current'||e.kind==='breaker'):effects.slice(start-1,start+5)).map(e=>[e.id,names(e)[0]])
    html+=select('studyClip','Motif',{
      4761:'Light vaults',4767:'Water ribbons',
      4773:'Fire orbs',4779:'Hearths'},water?4767:start)
    html+=select('studyClipID','Composition',Object.fromEntries(list),s.id)
    html+='<p class="hint">'+names(s)[1]+'</p>'
  }else if(s.cine)html+=sequencePickers(s,select)
  if(s.kind==='electric'){
    const variants=effects.filter(e=>e.kind==='electric').map(e=>[e.id,names(e)[0]])
    html+=select('electricID','Discharge',Object.fromEntries(variants),s.id)+
      '<p class="hint">'+names(s)[1]+'</p>'+range('voltage')+range('width')+range('branches')
  }
  if(isArsenal(s)){
    html+=select('weapon','Blade profile',{
      12:'Dawn · shield guard',20:'Royal · broad',29:'Zenith · long'
    },s.variant)
  }else if(list.length>1&&s.kind!=='volley'){
    const variants=Object.fromEntries(list.map(e=>[e.id,names(e)[0].split(' · ').at(-1)]))
    html+=select('variant','Variant',variants,s.id)
  }
  if(s.kind==='volley')html+=volleyOptions()
  if(s.shieldMode&&s.kind!=='bastion')html+=select('shieldMode','Behavior',{still:'Static',active:'Active surface'},s.shieldMode)
  if(s.kind==='bastion'){
    const labels=['Hex cells','Seals','Magnetic','Metal','Ice','Prism']
    const responses={powered:'Energy flow',still:'Static',raise:'Build and dissolve',impact:'Hit and recover',break:'Hit and break'}
    html+=select('shieldMode','Behavior',responses,s.shieldMode)+
      '<p class="hint">Tap the surface to strike it. Drag to move the view.</p>'+select('finish','Material',labels,s.finish)+range('damage')+(['break','impact'].includes(s.shieldMode)?range('force')+range('shockRadius')+range('spall')+
      '<div class="twinFields">'+range('impactX')+range('impactY')+'</div>':'')
  }
  if(s.kind==='siege')html+=range('shockRadius')+range('spall')
  if(s.kind==='rift'||s.kind==='portal'){
    const worlds=['Void','Ringed planet','Sunken city','Event horizon']
    html+=select('realm','Beyond the portal',worlds,s.realm)+(s.realm?range('depth'):'')+range('aperture')
  }
  if(s.kind==='volley')return html
  const title=s.cine?'Sequence':s.kind==='bastion'?'Barrier':s.kind==='portal'||s.kind==='rift'?'Portal':'Variation'
  return section('specific-'+s.kind,title,html)
}
