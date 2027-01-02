import {t,label} from '../i18n/runtime.js'
import {escapeHtml as esc} from './dom.js'
import {listeners} from '../engine/listeners.js'
import {effects,byId} from '../catalog/collection.js'
import {wardModes,wardShapes,wardBreaks} from '../core/wardModes.js'
import {controlsOf} from '../core/registry.js'
import {sequencePickers} from './sequence.js'
import {isArsenal,variations} from '../catalog/groups.js'
import {names} from '../i18n/lang.js'

const expanded=new Map()
export function registerSections(editor){
  const events=listeners()
  events.on(editor,'toggle',event=>{
    const section=event.target.dataset.sectionKey
    if(section)expanded.set(section,event.target.open)
  },true)
  return events.dispose
}
export function section(key,title,html,open=true){
  if(!html)return ''
  return '<details class="fold" data-section-key="'+key+'" '+((expanded.get(key)??open)?'open':'')+'><summary>'+title+'</summary><div>'+html+'</div></details>'
}
// Renders a kind's control rows (core/controls.js).
function rows(list,s,ui){
  let html=''
  for(const row of list??[]){
    if(row.when&&!row.when(s))continue
    if(row.type==='range')html+=ui.range(row.key)
    else if(row.type==='pair')html+='<div class="twinFields">'+row.keys.map(ui.range).join('')+'</div>'
    else if(row.type==='hint')html+='<p class="hint">'+esc(typeof row.text==='function'?ui.names(s)[1]:label('editorTerms',row.text))+'</p>'
    else if(row.type==='text'){
      const name=esc(label('editorTerms',row.label))
      html+='<label class="picker">'+name+'<textarea class="inp" rows="2" maxlength="'+row.longest+'" spellcheck="false" data-text="'+row.key+'" aria-label="'+name+'">'+esc(s[row.key])+'</textarea></label>'
    }else if(row.type==='select'){
      const options=typeof row.options==='function'?row.options(s,ui):
        Object.fromEntries(Object.entries(row.options).map(([id,name])=>[id,label('editorTerms',name)]))
      html+=ui.select(row.key,esc(label('editorTerms',row.label)),options,row.value?row.value(s,ui):s[row.key])
    }
  }
  return html
}
export function specific(s,{range,optionsList,volleyOptions=undefined}){
  const list=variations(s),own=controlsOf(s)
  const select=(key,label,map,value)=>'<label class="picker">'+label+'<select id="'+key+'" aria-label="'+label+'">'+optionsList(map,value)+'</select></label>'
  const ui={range,select,names,records:effects,byId}
  let html=''
  if(own.clip)html+=rows(own.clip,s,ui)
  else if(s.cine)html+=sequencePickers(s,select)
  html+=rows(own.lead,s,ui)
  if(isArsenal(s)){
    html+=select('weapon',t('library.bladeProfile'),{
      12:t('library.dawnShieldGuard'),20:t('library.royalBroad'),29:t('library.zenithLong')
    },s.variant)
  }else if(list.length>1&&!own.panel){
    const variants=Object.fromEntries(list.map(e=>[e.id,names(e)[0].split(' · ').at(-1)]))
    html+=select('variant',t('library.variant'),variants,s.id)
  }
  // A kind with its own panel (volley) renders it here and keeps no section.
  if(own.panel)html+=volleyOptions()
  const translated=choices=>Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,label('editorTerms',v)]))
  if(s.wardShape)html+=select('wardShape',t('library.variant'),translated(wardShapes),s.wardShape)
  if(s.shieldMode&&!own.shieldModes)html+=select('shieldMode',t('library.behavior'),translated(wardModes),s.shieldMode==='active'?'powered':s.shieldMode)
  html+=rows(own.fields,s,ui)
  if(s.shieldMode==='break'&&s.wardBreak){
    html+=select('wardBreak',label('editorTerms','Breach pattern'),translated(wardBreaks),s.wardBreak)
  }
  if(own.panel)return html
  const title=s.cine?t('library.sequence'):esc(label('editorTerms',own.title)??t('library.variation'))
  return section('specific-'+s.kind,title,html)
}
