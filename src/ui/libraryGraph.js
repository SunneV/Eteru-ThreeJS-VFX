import {byId,durationFor} from '../catalog/collection.js'
import {breakdownOf,buildLibraryGraph} from '../catalog/breakdown.js'
import {names} from '../i18n/lang.js'
import {icon} from './icons.js'
import {hexColor} from './dom.js'

function renderPartNodes(presetId,components,palette,{getCurrent,openParts,btn,esc}){
  const preset=byId.get(presetId)
  const duration=durationFor({...preset,style:getCurrent().state.style})/(preset.energy||1)
  return '<div class="graphPartList">'+components.map(part=>{
    const partKey=presetId+':'+part.partId
    const isOpen=openParts.has(partKey)
    const [start,end]=part.timing.map(t=>Math.max(0,Math.min(1,t)))
    const leftPct=(start*100).toFixed(2)
    const widthPct=((end-start)*100).toFixed(2)
    const time=(start*duration).toFixed(2)+'–'+(end*duration).toFixed(2)+'s'
    const paramEntries=isOpen?Object.entries(part.params||{}):null
    const detail=!isOpen?'':
      '<div class="graphPartDetail">'+
        '<p class="graphPartDesc">'+esc(part.description)+'</p>'+
        (paramEntries.length?'<div class="graphParamChips">'+paramEntries.map(([pk,pv])=>'<span><b>'+esc(pk)+':</b> '+esc(String(pv))+'</span>').join('')+'</div>':'')+
        '<div class="graphPartFoot">'+
          '<span class="hues">'+palette.map(x=>'<i style="background:'+hexColor(x)+'"></i>').join('')+'</span>'+
          '<span>'+time+' · '+esc(part.blockId||'Layer')+'</span>'+
        '</div>'+
      '</div>'
    return '<div class="graphPartWrap'+(isOpen?' open':'')+'">'+
      '<div class="graphConnector"></div>'+
      '<div class="graphPartCard" data-role="'+esc(part.role)+'">'+
        '<button type="button" class="graphPartMain" data-act="libExpandPart:'+esc(partKey)+'" aria-expanded="'+isOpen+'">'+
          '<span class="graphRoleTag">'+esc(part.role)+'</span>'+
          '<span class="graphPartText"><b>'+esc(part.label)+'</b></span>'+
          '<span class="graphPhase">'+time+'<span class="graphTimingTrack"><i style="left:'+leftPct+'%;width:'+widthPct+'%"></i></span></span>'+
          icon('chevron')+
        '</button>'+
        btn('inspectPart:'+presetId+':'+part.partId,icon('eye')+'<span>Solo</span>','Preview only '+part.label+' in 3D','seg graphSoloBtn','aria-label="Solo '+esc(part.label)+'"')+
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
      '<strong>'+esc(graph.systemRoot?.title||'Results by family')+'</strong>'+
      '<span>'+total+' '+(total===1?'group':'groups')+'</span>'+
      '<small>Family '+icon('right')+' Variant '+icon('right')+' Layers</small></div>'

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
            icon('chevron')+'<b>Variants ('+fam.variants.length+')</b><small>#'+activePreset.id+'</small>'+
          '</button>'+
          (varsOpen?'<div class="graphVarGrid">'+visible.map(v=>{
            const [vt]=names(v)
            const cur=v.id===activePreset.id
            return '<div class="graphVarChip'+(cur?' isFocus':'')+(v.id===state.id?' current':'')+'">'+
              '<button type="button" class="graphVarSelect" aria-pressed="'+cur+'" data-act="libFocus:'+esc(fam.key)+':'+v.id+'" title="Inspect #'+v.id+' · '+esc(vt)+'">'+
                '<span class="graphVarId">#'+v.id+'</span><b>'+esc(vt)+'</b>'+
                '<span class="hues">'+v.colors.map(x=>'<i style="background:'+hexColor(x)+'"></i>').join('')+'</span>'+
              '</button>'+
              btn('id:'+v.id,icon('play'),'Play #'+v.id+' in 3D','flat graphVarPlay','aria-label="Play #'+v.id+' in 3D"')+
              btn('openCreative:'+v.id,icon('wand'),'Open #'+v.id+' in Creative Studio','flat graphVarCreative','aria-label="Open #'+v.id+' in Creative Studio"')+
            '</div>'
          }).join('')+(fam.variants.length>limit?btn('libMore:'+fam.key,icon('plus')+'More variants ('+(fam.variants.length-limit)+')','Load more variants','seg graphTruncNote'):'')+'</div>':'')+
        '</div>'

      return '<article class="graphFamily'+(isOpen?' open':'')+(isCur?' current':'')+'" data-fam-key="'+esc(fam.key)+'">'+
        '<div class="graphNodeHead">'+
          '<button type="button" class="graphExpandBtn" data-act="libExpandFam:'+esc(fam.key)+'" aria-expanded="'+isOpen+'">'+
            icon('chevron')+
            '<span class="graphNodeMeta">'+
              '<b>'+esc(fam.title)+'</b>'+
              '<span class="graphCounts">'+(fam.variants.length>1?fam.variants.length+' variants · ':'')+activeBd.components.length+' layers'+
                (fav.has(activePreset.id)?icon('star',true):'')+'</span>'+
              (isOpen?'<span class="graphDescription">'+esc(activeBd.desc)+'</span>':'')+
            '</span>'+
          '</button>'+
          '<button type="button" class="graphNodePreview" data-act="id:'+activePreset.id+'" title="Play '+esc(activeBd.title)+' in 3D" data-rep-id="'+activePreset.id+'">'+
            thumbnail(activePreset)+'<span>'+icon('play')+'Play #'+activePreset.id+'</span>'+
          '</button>'+
          btn('openCreative:'+activePreset.id,icon('wand')+'<span>Open in Creative</span>','Open #'+activePreset.id+' in Creative Studio','seg graphCreativeBtn')+
        '</div>'+
        (isOpen?'<div class="graphTreeBody'+(varCards?' hasVariants':'')+'">'+varCards+
          '<div class="graphBranch graphLayers">'+
            '<div class="graphBranchLabel"><b>#'+activePreset.id+' · '+esc(activeBd.title)+'</b><small>Layers · '+(durationFor({...activePreset,style:state.style})/(activePreset.energy||1)).toFixed(2)+'s</small></div>'+
            renderPartNodes(activePreset.id,activeBd.components,activePreset.colors,partContext)+
          '</div>'+
        '</div>':'')+
      '</article>'
    }).join('')

    const moreHtml=graph.families.length>graphLimit
      ?'<div class="graphMoreWrap">'+btn('libMore',icon('plus')+'Show more families ('+(graph.families.length-graphLimit)+' remaining)','Show more grouped effect families','action')+'</div>'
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
