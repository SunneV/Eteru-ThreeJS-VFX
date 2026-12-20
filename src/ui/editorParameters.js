import {controlsOf} from '../core/registry.js'
import {layerKinds as extra} from '../api/state.js'
import {names} from '../i18n/lang.js'
import {paramsContent} from './controls.js'
import {shotControls} from './volley.js'
import {section,specific} from './inspector.js'
import {escapeHtml as esc} from './dom.js'
import {icon} from './icons.js'
import {artFor,btn,ib} from './editorButtons.js'

export function parameterPanel({state,currentDoc,actorsEnabled,stage,actorOptions,canUndo,canRedo,encounter,lengthOf},
  {range,optionsList,segments}){
  const s=state
  function volleyOptions(){
    if(!controlsOf(state).panel)return ''
    return shotControls(state,{range,btn,span:lengthOf(),encounter:actorsEnabled&&!currentDoc?encounter:'solo'})
  }
  return (!currentDoc&&actorsEnabled&&stage.getPreviewBinding?.()?
    section('choreography','Choreography',actorOptions(s,true)):'')+
    specific(s,{range,optionsList,volleyOptions})+
    paramsContent(s,{range,optionsList,btn,icon,esc,segments,undoRedo:[ib('undo','undo','Undo','flat',canUndo?'':'disabled'),ib('redo','redo','Redo','flat',canRedo?'':'disabled')]})
}

export function layerPanel({state:s,currentDoc},layer){
  if(currentDoc){
    const d=currentDoc.resolved,list=d.level==='scene'?d.actors:d.layers
    const sched=currentDoc.schedule
    const barrierName=d.outcome?.barrier
    const barrierActor=barrierName?d.actors?.find(a=>a.as===barrierName):null
    const strengthVal=barrierActor?.effect?.render?.params?.strength??barrierActor?.composition?.inputs?.strength?.value??1.0
    return '<div class="stack">'+list.map(x=>'<div class="layer"><b>'+esc(x.as)+'</b><small>'+(x.at?x.at.map(n=>n.toFixed(2)).join('–'):'0–1')+(x.spawn?' · ×'+esc(x.spawn.count):'')+'</small></div>').join('')+'</div>'+
      (sched?.outcome?.rule==='integrity'&&barrierActor?
        '<div class="field"><div class="row"><label for="docBarrierStrength">Barrier strength ('+esc(barrierName)+')</label><output id="o-barrierStrength">'+strengthVal.toFixed(2)+'</output></div>'+
        '<input id="docBarrierStrength" type="range" min="0.3" max="3.0" step="0.05" value="'+strengthVal+'"></div>'+
        '<p class="hint">Outcome: <b>'+esc(sched.outcome.result.toUpperCase())+'</b>'+(sched.outcome.breakAt!=null?' (breaks at '+sched.outcome.breakAt.toFixed(2)+' s)':' (holds · dmg '+sched.outcome.maxDamage+')')+'</p>':
        '<p class="hint">Document level: '+esc(d.level)+' · '+list.length+' entries.</p>')
  }else{
    const list=Object.entries(extra).filter(([k])=>k!==s.kind&&!s.mods.includes(k))
    return '<div class="stack">'+layer(names(s)[0],artFor(s),s.main,'main')+s.mods.map(k=>layer(extra[k][0],extra[k][1],true,'remove:'+k)).join('')+'</div>'+
    (s.mods.length<6?'<div class="row" style="gap:8px"><select id="extra" aria-label="Additional layer">'+list.map(([k,[v]])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')+'</select>'+btn('add',icon('plus')+'Add','Add layer','action green')+'</div>':'')+'<p class="hint">Combine up to six additional layers. Click an added layer to remove it.</p>'
  }
}
