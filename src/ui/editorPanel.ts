import {t,label as term} from '../i18n/runtime.js'
import {parameterPanel,layerPanel} from './editorParameters.js'
import {moods as skies,qualities as qualityLabels,rangeFor,styles as modes} from '../api/state.js'
import {cameraPanel,cadencePicker} from './camera.js'
import {colorPanel} from './paletteEditor.js'
import {styleOptions} from './profiles.js'
import {section} from './inspector.js'
import {infoPanel} from './infoPanel.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'
import {btn,ib,num,pressed,tick,tools} from './editorButtons.js'

const tech=()=>['gem','LOD',t('controls.performance')]

export function display(state,key){
  const v=state[key],unit=rangeFor(state,key)[4]
  return num(unit==='%'?v*100:v,key==='interval'?3:2)+unit
}
function optionsList(map,selected){
  return Object.entries<string>(map).map(([v,n])=>'<option value="'+esc(v)+'" '+(String(selected)===v?'selected':'')+'>'+esc(n)+'</option>').join('')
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
    return '<div class="field"><div class="row"><label for="f-'+key+'">'+esc(term('editorTerms',typeof custom==='string'?custom:label))+'</label><output id="o-'+key+'">'+display(state,key)+'</output></div><input id="f-'+key+'" data-key="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'" style="--pct:'+((state[key]-min)/(max-min)*100)+'%"></div>'
  }
  function choose(field,map){
    return '<div class="stack">'+Object.entries<[string,string]>(map).map(([k,[name,i]])=>btn('set:'+field+':'+k,pic(i)+esc(term('editorTerms',name))+tick(k,state[field]),term('editorTerms',name),'choice'+(k===state[field]?' selected':''),pressed(k===state[field]))).join('')+'</div>'
  }
  function segments(field,map){
    return '<div class="row" style="gap:6px">'+Object.entries(map).map(([k,v])=>btn('set:'+field+':'+k,esc(term('editorTerms',v)),term('editorTerms',v),'seg'+(state[field]===k?' active':''),pressed(state[field]===k))).join('')+'</div>'
  }
  function layer(label,i,on,act){
    return btn(act,pic(i)+'<b>'+esc(label)+'</b>'+icon(on?'eye':'off'),(on?`${t('controls.hide')} `:`${t('controls.show')} `)+label,'layer'+(on?'':' muted'),pressed(on))
  }
  function performancePanel(){
    const set={'auto':t('common.auto'),0:'0',1:'1',2:'2',3:'3'}
    return `<div class="monitor" id="statistics"></div><b>${th('controls.effectDetail')}</b>`+segments('lod',set)+
      `<p class="hint">${th('controls.autoSwitchesLodWithCameraDistanceLod')}</p>`+
      `<b>${th('controls.refreshLimit')}</b><div class="rateGrid">`+[0,15,24,30,60,90,120,144,165,240].map(v=>btn('hz:'+v,v?v+' Hz':t('common.auto'),v?v+' Hz':t('common.auto'),'seg'+(state.hz===v?' active':''))).join('')+'</div>'+
      `<p class="hint">${th('controls.thisLimitsPreviewUpdatesActualFpsDepends')}</p><b>${th('navigation.renderQuality')}</b>`+segments('quality',qualityLabels)+
      (stage.clearCache?btn('clearPool',icon('restart')+t('controls.clearPreviewCache'),t('controls.clearCache'),'action'):'')+
      btn('compareLOD',icon('grid')+t('controls.compareLod'),t('controls.compareLod'),'action')
  }
  const s=state
  editor.hidden=!panel
  document.body.classList.toggle('editing',!!panel)
  document.querySelectorAll<HTMLElement>('[data-tool]').forEach((el:HTMLElement)=>{
    el.setAttribute('aria-expanded',el.dataset.tool===panel?'true':'false')
  })
  if(!panel){editor.replaceChildren();return}
  const [image,label,title]=panel==='tech'?tech():tools()[panel]
  let body=''
  if(panel==='tech')body=performancePanel()
  if(panel==='info')body=infoPanel(s)
  if(panel==='camera')body=cameraPanel(s,{range,optionsList,btn,icon,audio})
  if(panel==='params')body=parameterPanel(context,{range,optionsList,segments})
  if(panel==='style')body=btn('linkTheme',`${t('controls.matchInterfaceToStyle')} `+(linkedTheme?t('controls.on'):t('controls.off')),t('controls.matchInterfaceToStyle2'),'action themeSwitch',pressed(linkedTheme))+
    styleOptions(s,{btn,icon,range,modes,section,pic,cadence:cadencePicker(s,optionsList)})
  if(panel==='colors')body=colorPanel(s,btn,paletteMode)
  if(panel==='wind')body=['wind','direction','gusts'].map(range).join('')+'<div class="grid">'+Object.entries({'0':t('controls.calm'),'2.4':t('controls.breeze'),'7':t('controls.gale'),'15':t('controls.storm')}).sort((a,b)=>Number(a[0])-Number(b[0])).map(([k,v])=>btn('air:'+k,v,v,'seg'+(s.wind===+k?' active':''))).join('')+'</div>'
  if(panel==='scene')body=section('sky',t('controls.backgroundAndLighting'),choose('mood',skies)+(s.mood!=='none'?layer(t('controls.groundPlatform'),'stones',s.platform,'platform'):''))+
    btn('panel:tech',icon('grid')+t('controls.performanceLodHz'),'LOD','action')+btn('hide',icon('eye')+t('controls.hideInterface'),t('controls.hideInterfaceH'),'action')
  if(panel==='layers')body=layerPanel(context,layer)
  const previous=editor.dataset.panel===panel?editor.scrollTop:0
  editor.dataset.panel=panel
  editor.innerHTML=`<header title="${th('controls.dragToMoveDoubleClickToReset')}">`+icon('grip')+pic(image)+'<h2>'+esc(title||label)+'</h2>'+(panel==='info'?'':ib('resetPanel','restart',t('controls.resetSectionSettings')))+ib('closePanel','close',t('controls.closePanel'))+'</header><div class="content">'+body+'</div>'
  editor.scrollTop=previous
}
