import {parameterPanel,layerPanel} from './editorParameters.js'
import {moods as skies,qualities as qualityLabels,rangeFor,styles as modes} from '../api/state.js'
import {cameraPanel,cadencePicker} from './camera.js'
import {colorPanel} from './paletteEditor.js'
import {styleOptions} from './profiles.js'
import {section} from './inspector.js'
import {escapeHtml as esc} from './dom.js'
import {icon} from './icons.js'
import {btn,ib,num,pressed,tick,tools} from './editorButtons.js'

const tech=['gem','LOD','Performance']

export function display(state,key){
  const v=state[key],unit=rangeFor(state,key)[4]
  return num(unit==='%'?v*100:v,key==='interval'?3:2)+unit
}
function optionsList(map,selected){
  return Object.entries(map).map(([v,n])=>'<option value="'+esc(v)+'" '+(String(selected)===v?'selected':'')+'>'+esc(n)+'</option>').join('')
}
export function renderEditorPanel(editor,panel,context){
  const {state,stage,linkedTheme,paletteMode,audio,pic}=context
  function range(key,custom){
    let [label,min,max,step]=rangeFor(state,key)
    if(key==='rate'&&state.clipSeconds){
      min=Math.min(min,state.rate)
      max=Math.max(max,state.rate)
      step='any'
    }
    return '<div class="field"><div class="row"><label for="f-'+key+'">'+esc(typeof custom==='string'?custom:label)+'</label><output id="o-'+key+'">'+display(state,key)+'</output></div><input id="f-'+key+'" data-key="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'" style="--pct:'+((state[key]-min)/(max-min)*100)+'%"></div>'
  }
  function choose(field,map){
    return '<div class="stack">'+Object.entries(map).map(([k,[name,i]])=>btn('set:'+field+':'+k,pic(i)+esc(name)+tick(k,state[field]),name,'choice'+(k===state[field]?' selected':''),pressed(k===state[field]))).join('')+'</div>'
  }
  function segments(field,map){
    return '<div class="row" style="gap:6px">'+Object.entries(map).map(([k,v])=>btn('set:'+field+':'+k,esc(v),v,'seg'+(state[field]===k?' active':''),pressed(state[field]===k))).join('')+'</div>'
  }
  function layer(label,i,on,act){
    return btn(act,pic(i)+'<b>'+esc(label)+'</b>'+icon(on?'eye':'off'),(on?'Hide · ':'Show · ')+label,'layer'+(on?'':' muted'),pressed(on))
  }
  function performancePanel(){
    const set={'auto':'Auto',0:'0',1:'1',2:'2',3:'3'}
    return '<div class="monitor" id="statistics"></div><b>Effect detail</b>'+segments('lod',set)+
      '<p class="hint">Auto switches LOD with camera distance. LOD 0 preserves full detail. LOD 3 reduces particles and sampling.</p>'+
      '<b>Refresh limit</b><div class="rateGrid">'+[0,15,24,30,60,90,120,144,165,240].map(v=>btn('hz:'+v,v?v+' Hz':'Auto',v?v+' Hz':'Auto','seg'+(state.hz===v?' active':''))).join('')+'</div>'+
      '<p class="hint">This limits preview updates. Actual FPS depends on your hardware and display.</p><b>Render quality</b>'+segments('quality',qualityLabels)+
      (stage.clearCache?btn('clearPool',icon('restart')+'Clear preview cache','Clear cache','action'):'')+
      btn('compareLOD',icon('grid')+'Compare LOD','Compare LOD','action')
  }
  const s=state
  editor.hidden=!panel
  document.body.classList.toggle('editing',!!panel)
  document.querySelectorAll('[data-tool]').forEach(el=>{
    el.setAttribute('aria-expanded',el.dataset.tool===panel?'true':'false')
  })
  if(!panel){editor.replaceChildren();return}
  const [image,label,title]=panel==='tech'?tech:tools[panel]
  let body=''
  if(panel==='tech')body=performancePanel()
  if(panel==='camera')body=cameraPanel(s,{range,optionsList,btn,icon,audio})
  if(panel==='params')body=parameterPanel(context,{range,optionsList,segments})
  if(panel==='style')body=btn('linkTheme','Match interface to style · '+(linkedTheme?'ON':'OFF'),'Match interface to style','action themeSwitch',pressed(linkedTheme))+
    styleOptions(s,{btn,icon,range,modes,section,pic,cadence:cadencePicker(s,optionsList)})
  if(panel==='colors')body=colorPanel(s,btn,paletteMode)
  if(panel==='wind')body=['wind','direction','gusts'].map(range).join('')+'<div class="grid">'+Object.entries({'0':'Calm','2.4':'Breeze','7':'Gale','15':'Storm'}).sort((a,b)=>a[0]-b[0]).map(([k,v])=>btn('air:'+k,v,v,'seg'+(s.wind===+k?' active':''))).join('')+'</div>'
  if(panel==='scene')body=section('sky','Background and lighting',choose('mood',skies)+(s.mood!=='none'?layer('Ground platform','stones',s.platform,'platform'):''))+
    btn('panel:tech',icon('grid')+'Performance · LOD · Hz','LOD','action')+btn('hide',icon('eye')+'Hide interface','Hide interface (H)','action')
  if(panel==='layers')body=layerPanel(context,layer)
  const previous=editor.dataset.panel===panel?editor.scrollTop:0
  editor.dataset.panel=panel
  editor.innerHTML='<header title="Drag to move · Double-click to reset">'+icon('grip')+pic(image)+'<h2>'+esc(title||label)+'</h2>'+ib('resetPanel','restart','Reset section settings')+ib('closePanel','close','Close panel')+'</header><div class="content">'+body+'</div>'
  editor.scrollTop=previous
}
