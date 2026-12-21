import {catalogTerm,description} from '../i18n/catalogText.js'
import {kindLabel} from '../i18n/kindLabel.js'
import {formatNumber,label,t as msg} from '../i18n/runtime.js'
import {byId,durationFor} from '../catalog/collection.js'
import {breakdownOf,buildLibraryGraph} from '../catalog/breakdown.js'
import {names} from '../i18n/lang.js'
import {icon} from './icons.js'
import {hexColor,translatedHtml as th} from './dom.js'

const partText=source=>label('graphParts',label('editorTerms',catalogTerm(source)))
const partLabel=source=>source.split(' · ').map(partText).join(' · ')
const spanText=seconds=>msg('common.timeSeconds',{time:formatNumber(seconds,2,2)})
function partDescription(preset,part,name){
  if(part.previewMode==='base')return msg('graphParts.coreRendererKindIsolatedWithoutSecondaryModifier',{kind:kindLabel(preset.kind)})
  if(part.descriptionKey)return msg(part.descriptionKey,{part:name,name:preset.short,description:description(preset.name)})
  return partText(part.description)
}

function renderPartNodes(presetId,components,palette,{getCurrent,openParts,btn,esc}){
  const preset=byId.get(presetId)
  const duration=durationFor({...preset,style:getCurrent().state.style})/(preset.energy||1)
  return '<div class="graphPartList">'+components.map(part=>{
    const partKey=presetId+':'+part.partId
    const isOpen=openParts.has(partKey)
    const [start,end]=part.timing.map(t=>Math.max(0,Math.min(1,t)))
    const leftPct=(start*100).toFixed(2)
    const widthPct=((end-start)*100).toFixed(2)
    const time=formatNumber(start*duration,2,2)+'–'+spanText(end*duration)
    const name=partLabel(part.label)
    const paramEntries=isOpen?Object.entries(part.params||{}):null
    const detail=!isOpen?'':
      '<div class="graphPartDetail">'+
        '<p class="graphPartDesc">'+esc(partDescription(preset,part,name))+'</p>'+
        (paramEntries.length?'<div class="graphParamChips">'+paramEntries.map(([pk,pv])=>'<span><b>'+esc(pk)+':</b> '+esc(String(pv))+'</span>').join('')+'</div>':'')+
        '<div class="graphPartFoot">'+
          '<span class="hues">'+palette.map(x=>'<i style="background:'+hexColor(x)+'"></i>').join('')+'</span>'+
          '<span>'+time+' · '+esc(part.blockId||msg('common.layer'))+'</span>'+
        '</div>'+
      '</div>'
    return '<div class="graphPartWrap'+(isOpen?' open':'')+'">'+
      '<div class="graphConnector"></div>'+
      '<div class="graphPartCard" data-role="'+esc(part.role)+'">'+
        '<button type="button" class="graphPartMain" data-act="libExpandPart:'+esc(partKey)+'" aria-expanded="'+isOpen+'">'+
          '<span class="graphRoleTag">'+esc(partText(part.role))+'</span>'+
          '<span class="graphPartText"><b>'+esc(name)+'</b></span>'+
          '<span class="graphPhase">'+time+'<span class="graphTimingTrack"><i style="left:'+leftPct+'%;width:'+widthPct+'%"></i></span></span>'+
          icon('chevron')+
        '</button>'+
        btn('inspectPart:'+presetId+':'+part.partId,icon('eye')+`<span>${th('navigation.solo')}</span>`,msg('workspace.previewOnly',{name}),'seg graphSoloBtn')+
      '</div>'+detail+
    '</div>'
  }).join('')+'</div>'
}

export function createLibraryGraph({dialog,btn,esc,thumbnail,exactId,getCurrent,results}){
  let graphLimit=36
  const $=q=>dialog.querySelector(q)
  const openFamilies=new Set()
  const openParts=new Set()
  const openVars=new Map()
  const variantLimits=new Map()
  const focusedByFamily=new Map()
  let pinnedFamily=null,activeSearch=null
  const partContext={getCurrent,openParts,btn,esc}
  function renderGraphView(matching,state,fav,search){
    const graph=buildLibraryGraph(matching)
    const total=graph.families.length
    if(exactId()&&search!==activeSearch&&total===1)focusedByFamily.set(graph.families[0].key,matching[0].id)
    activeSearch=search
    const rootHtml='<div class="graphSystemRoot">'+
      '<strong>'+esc(catalogTerm(graph.systemRoot?.title)||msg('library.resultsByFamily'))+'</strong>'+
      '<span>'+th('library.familyCount',{count:total},total)+'</span>'+
      `<small>${th('library.family')} `+icon('right')+` ${msg('library.variant')} `+icon('right')+` ${th('common.layers')}</small></div>`

    // Opening a deep search result should not mount thousands of preceding cards.
    const pin=graph.families.findIndex(f=>f.key===pinnedFamily)
    if(pin>0)graph.families.unshift(...graph.families.splice(pin,1))
    const shown=graph.families.slice(0,graphLimit)
    const famHtml=shown.map(fam=>{
      const isOpen=openFamilies.has(fam.key)
      const isCur=fam.variants.some(v=>v.id===state.id)
      const focusId=focusedByFamily.get(fam.key)
      const activePreset=fam.variants.find(v=>v.id===focusId)??fam.variants.find(v=>v.id===state.id)??fam.rep
      const activeBd=breakdownOf(activePreset)
      const varsOpen=openVars.get(fam.key)??true
      const limit=variantLimits.get(fam.key)??12
      const visible=fam.variants.slice(0,limit)
      if(!visible.includes(activePreset))visible[visible.length-1]=activePreset
      const varCards=!isOpen||fam.variants.length<2?'':
        '<div class="graphBranch">'+
          '<button type="button" class="graphBranchToggle" data-act="libExpandVars:'+esc(fam.key)+'" aria-expanded="'+varsOpen+'">'+
            icon('chevron')+'<b>'+th('library.variantList',{count:fam.variants.length})+'</b><small>#'+activePreset.id+'</small>'+
          '</button>'+
          (varsOpen?'<div class="graphVarGrid">'+visible.map(v=>{
            const [vt]=names(v)
            const cur=v.id===activePreset.id
            return '<div class="graphVarChip'+(cur?' isFocus':'')+(v.id===state.id?' current':'')+'">'+
              '<button type="button" class="graphVarSelect" aria-pressed="'+cur+'" data-act="libFocus:'+esc(fam.key)+':'+v.id+'" title="'+th('graphParts.inspectId',{id:v.id})+' · '+esc(vt)+'">'+
                '<span class="graphVarId">#'+v.id+'</span><b>'+esc(vt)+'</b>'+
                '<span class="hues">'+v.colors.map(x=>'<i style="background:'+hexColor(x)+'"></i>').join('')+'</span>'+
              '</button>'+
              btn('id:'+v.id,icon('play'),msg('graphParts.playIdIn3d',{id:v.id}),'flat graphVarPlay')+
              btn('openCreative:'+v.id,icon('wand'),msg('library.openCreative',{id:v.id}),'flat graphVarCreative')+
            '</div>'
          }).join('')+(fam.variants.length>limit?btn('libMore:'+fam.key,icon('plus')+th('library.moreVariantCount',{count:fam.variants.length-limit}),msg('library.loadMoreVariants'),'seg graphTruncNote'):'')+'</div>':'')+
        '</div>'

      return '<article class="graphFamily'+(isOpen?' open':'')+(isCur?' current':'')+'" data-fam-key="'+esc(fam.key)+'">'+
        '<div class="graphNodeHead">'+
          '<button type="button" class="graphExpandBtn" data-act="libExpandFam:'+esc(fam.key)+'" aria-expanded="'+isOpen+'">'+
            icon('chevron')+
            '<span class="graphNodeMeta">'+
              '<b>'+esc(partLabel(fam.title))+'</b>'+
              '<span class="graphCounts">'+(fam.variants.length>1?th('library.variantCount',{count:fam.variants.length},fam.variants.length)+' · ':'')+th('library.layerCount',{count:activeBd.components.length},activeBd.components.length)+
                (fav.has(activePreset.id)?icon('star',true):'')+'</span>'+
              (isOpen?'<span class="graphDescription">'+esc(description(activeBd.desc))+'</span>':'')+
            '</span>'+
          '</button>'+
          '<button type="button" class="graphNodePreview" data-act="id:'+activePreset.id+'" title="'+th('graphParts.playNameIn3d',{name:activeBd.title})+'" data-rep-id="'+activePreset.id+'">'+
            thumbnail(activePreset)+'<span>'+icon('play')+th('library.playEffect',{id:activePreset.id})+'</span>'+
          '</button>'+
          btn('openCreative:'+activePreset.id,icon('wand')+`<span>${th('library.openInCreative')}</span>`,msg('library.openCreative',{id:activePreset.id}),'seg graphCreativeBtn')+
        '</div>'+
        (isOpen?'<div class="graphTreeBody'+(varCards?' hasVariants':'')+'">'+varCards+
          '<div class="graphBranch graphLayers">'+
            '<div class="graphBranchLabel"><b>#'+activePreset.id+' · '+esc(activeBd.title)+`</b><small>${th('library.layers2')} `+spanText(durationFor({...activePreset,style:state.style})/(activePreset.energy||1))+'</small></div>'+
            renderPartNodes(activePreset.id,activeBd.components,activePreset.colors,partContext)+
          '</div>'+
        '</div>':'')+
      '</article>'
    }).join('')

    const moreHtml=graph.families.length>graphLimit
      ?'<div class="graphMoreWrap">'+btn('libMore',icon('plus')+th('library.moreFamilyCount',{count:graph.families.length-graphLimit}),msg('library.showMoreGroupedEffectFamilies'),'action')+'</div>'
      :''
    return '<div class="graphTree">'+rootHtml+famHtml+moreHtml+'</div>'
  }

  function focus(rec,matching){
    graphLimit=36
    const graph=buildLibraryGraph(matching)
    const fam=graph.families.find(f=>f.variants.some(v=>v.id===rec.id))
    if(fam){
      openFamilies.add(fam.key)
      focusedByFamily.set(fam.key,rec.id)
      pinnedFamily=graph.families.indexOf(fam)>=graphLimit?fam.key:null
      openVars.set(fam.key,true)
    }
    return fam?.key
  }

  function refreshGraph(){
    const view=$('.results'),top=view?.scrollTop||0
    const active=dialog.ownerDocument.activeElement?.dataset?.act
    const offsets=new Map()
    for(const grid of view?.querySelectorAll('.graphVarGrid')||[]){
      offsets.set(grid.closest('[data-fam-key]').dataset.famKey,grid.scrollTop)
    }
    results()
    if(!view)return
    view.scrollTop=top
    for(const grid of view.querySelectorAll('.graphVarGrid')){
      grid.scrollTop=offsets.get(grid.closest('[data-fam-key]').dataset.famKey)||0
    }
    if(active)[...view.querySelectorAll('[data-act]')].find(b=>b.dataset.act===active)?.focus?.({preventScroll:true})
  }

  function action(a,arg){
    if(a==='libExpandFam'){
      if(openFamilies.has(arg))openFamilies.delete(arg)
      else openFamilies.add(arg)
      refreshGraph()
      return
    }
    if(a==='libExpandPart'){
      if(openParts.has(arg))openParts.delete(arg)
      else openParts.add(arg)
      refreshGraph()
      return
    }
    if(a==='libExpandVars'){
      const button=[...dialog.querySelectorAll('.graphBranchToggle')].find(el=>el.dataset.act==='libExpandVars:'+arg)
      openVars.set(arg,button?.getAttribute('aria-expanded')!=='true')
      refreshGraph()
      return
    }
    if(a==='libFocus'){
      const parts=arg.split(':'),vid=Number(parts.pop()),famKey=parts.join(':')
      if(famKey&&Number.isInteger(vid)){
        focusedByFamily.set(famKey,vid)
        openFamilies.add(famKey)
        refreshGraph()
      }
      return
    }
    if(a==='libMore'){
      if(arg)variantLimits.set(arg,(variantLimits.get(arg)??12)+12)
      else graphLimit+=36
      refreshGraph()
      return
    }
  }
  return {
    renderGraphView,focus,action,
    reset(){graphLimit=36;pinnedFamily=null},
    unpin(){pinnedFamily=null},
    clearSearch(){activeSearch=null}
  }
}
