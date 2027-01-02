import {phaseScore} from '../catalog/score.js'
import {contextTags} from '../catalog/contextFilters.js'
import {versionOf,versionsOf} from '../catalog/versions.js'
import {byId} from '../catalog/collection.js'
import {taxonomyOf} from '../catalog/taxonomy.js'
import {catalogTerm,localizedPhases} from '../i18n/catalogText.js'
import {category,names} from '../i18n/lang.js'
import {lang,t} from '../i18n/runtime.js'
import {btn,num,pad,pressed} from './editorButtons.js'
import {engraving,icon} from './icons.js'
import {escapeHtml as esc,hexColor,translatedHtml as th} from './dom.js'
import {LIVE_NS,localLiveHost} from './liveProtocol.js'

const scores=[1,2,3,4,5]
// The phases in order with their times. A sentence that several phases share,
// or that the description already holds, is not repeated.
function phaseList(phases,description,duration){
  const told=[description]
  return '<ol class="phaseTimes">'+phases.map(({start,end,title,detail})=>{
    const text=detail&&!told.some(line=>line.includes(detail))?detail:''
    if(text)told.push(text)
    return `<li><b>${esc(title)}</b><time>${num(start*duration,1)}–${num(end*duration,1)} s</time>${text?`<p>${esc(text)}</p>`:''}</li>`
  }).join('')+'</ol>'
}
const isLocal=()=>localLiveHost(globalThis.location,document)

function tagsOf(entry){
  const {type,role,element,scale,playback,tags}=taxonomyOf(entry),{action,delivery}=contextTags(entry)
  return [...new Set([element,type,role,action,delivery,scale,playback,...tags].map(catalogTerm))].filter(Boolean)
}
// Name, course, tags. The local editor adds a rating and a comment.
export function infoPanel(state){
  const entry=byId.get(state.id)??state,[name,description]=names(entry),many=versionsOf(state.id).length>1
  const [low,middle,high]=entry.colors.map(hexColor),phases=localizedPhases(phaseScore(state,lang))
  return `<div class="effectInfo"><div class="infoHead"><span class="thumb mark infoThumb" style="--color0:${low};--color1:${middle};--color2:${high}">${engraving('spark')}</span>`+
    `<div><h3>${esc(name)}</h3><p class="small">#${pad(state.id)} · ${esc(category(entry.cat))}${many?' · V'+versionOf(state):''}</p></div></div>`+
    '<div class="copyRow">'+btn('copyName',icon('copy')+th('navigation.copyName'),t('navigation.copyName'),'seg')+
    btn('variationLink',icon('link')+th('navigation.copyLink'),t('controls.copyALinkToThisPresetAnd'),'seg')+'</div>'+
    `<p>${esc(description)}</p>`+(phases.length>1?`<h4>${th('navigation.whatHappens')}</h4>`+phaseList(phases,description,state.duration):'')+
    `<h4>${th('navigation.tags')}</h4><ul class="tagList">${tagsOf(entry).map(tag=>`<li>${esc(tag)}</li>`).join('')}</ul>`+
    (isLocal()?`<h4>${th('navigation.rateVersion')}</h4><div class="rateRow" role="group" aria-label="${th('navigation.rateVersion')}">`+
      scores.map(n=>btn('rateVersion:'+n,String(n),t('navigation.rateScore',{score:n}),'seg',pressed(false))).join('')+'</div>'+
      `<label for="versionNote">${th('navigation.versionNote')}</label>`+
      `<textarea id="versionNote" rows="4" maxlength="4000" placeholder="${th('navigation.versionNoteHint')}"></textarea>`:'')+'</div>'
}

// Keeps the rating controls of the open panel in step with the ratings the dev
// server stores. Every version of an effect has its own score and comment.
export function createRatings({events,editor,session,toast}){
  const local=isLocal()
  let ratings={effects:{}},loadedFor,draft,timer
  const current=()=>({id:session.state.id,version:versionOf(session.state)})
  const ratingOf=({id,version})=>ratings.effects[id]?.[version]??{}

  async function call(change?,keepalive=false){
    const response=await fetch(LIVE_NS+'/ratings',{method:change?'POST':'GET',mode:'same-origin',redirect:'error',cache:'no-store',keepalive,
      headers:{'X-Eteru-Studio':'ratings',...(change?{'Content-Type':'application/json'}:{})},body:change&&JSON.stringify(change)})
    if(!response.ok)throw Error(await response.text())
    ratings=await response.json()
  }
  const save=(change,keepalive?)=>call(change,keepalive).then(sync,()=>toast(t('navigation.ratingNotSaved')))
  function flush(keepalive=false){
    clearTimeout(timer)
    const change=draft
    draft=null
    if(change)save(change,keepalive)
  }
  function sync(){
    if(!local)return
    const now=current(),field=editor.querySelector('#versionNote')
    if(draft&&(draft.id!==now.id||draft.version!==now.version))flush()
    if(!field)return
    // A score given on the dashboard shows up when an effect opens.
    if(loadedFor!==now.id){loadedFor=now.id;call().then(sync,()=>{})}
    const {score,note=''}=ratingOf(now)
    editor.querySelectorAll('.rateRow button').forEach((button,i)=>button.setAttribute('aria-pressed',scores[i]===score))
    const text=draft?.note??note
    if(document.activeElement!==field&&field.value!==text)field.value=text
  }

  if(local){
    events.on(editor,'input',e=>{
      if(e.target.id!=='versionNote')return
      draft={...current(),note:e.target.value}
      clearTimeout(timer)
      timer=setTimeout(flush,600)
    })
    events.on(editor,'focusout',e=>{if(e.target.id==='versionNote')flush()})
    events.on(globalThis,'pagehide',()=>flush(true))
  }
  return {
    sync,
    actions:{
      rateVersion({key}){
        const now=current(),score=Number(key)
        save({...now,score:ratingOf(now).score===score?null:score})
      }
    }
  }
}
