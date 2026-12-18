import {controlsOf} from '../core/registry.js'
import {isStudy} from '../catalog/restored.js'
import {byId,categoryKeyOf,categoryKeys,durationFor,legacyCategory} from '../catalog/collection.js'
import {breakdownOf,buildLibraryGraph} from '../catalog/breakdown.js'
import {references,collectionThemes,techniques,techniqueKeys,variations,filters,queryCards,cards,groupKey,isNew,sourceFor,cardCount,playback} from '../catalog/groups.js'
import {ARCHETYPE_LABELS,ARCHETYPES,ROLE_LABELS,ROLES,TYPE_LABELS,TYPES,legacyCategoryTaxonomy,taxonomyOf} from '../catalog/taxonomy.js'
import {category,names,timecode,version} from '../i18n/lang.js'
import {icon,engraving} from './icons.js'
import {attachThumb,stillFor} from './thumbs.js'

const ROW_HEIGHT=94,ROW_GAP=6,ROW_STRIDE=ROW_HEIGHT+ROW_GAP,OVERSCAN=3,MAX_SPACER_PX=10_000_000
const collections=references.slice().sort((a,b)=>a[1].localeCompare(b[1],'en'))
const releases=[
  ['judgment','Sky judgments','sun'],
  ['bolide','Meteors','fire'],
  ['siege','Sieges','shield'],
  ['conflux','Elemental clashes','bolt'],
  ['fracture','Dimensional fractures','portal']
]
const elementalPacks=[
  ['electric','Discharges','bolt'],
  ['aureole','Light vaults','shield'],
  ['current','Water choreography','drop'],
  ['kiln','Living fire','fire']
]
const archetypeArt={
  'slash-blade':'sword','beam-ray':'sun','projectile-volley':'sword','shield-barrier':'shield',
  'rune-seal':'wand','burst-explosion':'fire','shockwave-ground':'pulse','vortex-gravity':'portal',
  'lightning-arc':'bolt','fire-plume':'fire','water-fluid':'drop','debris-fracture':'layers',
  'aura-trail':'wand','weather-sky':'wind'
}
const nav=[
  ['Browse',[
    ['all','All','grid'],
    ['featured','Featured','film'],['new','New','plus'],['restored','Before & after','image'],
    ['favorites','Favorites','star'],['recent','Recent','restart']
  ]],
  ['Collections',[
    ['collections','Themed series','wand'],['combined','Combinations','layers'],
    ...releases
  ]],
  ['Archetypes',ARCHETYPES.map(k=>['arch~'+k,ARCHETYPE_LABELS[k],archetypeArt[k]||'grid'])]
]
const legacyShortcuts=[
  ['bastion','Barriers','shield'],['volley','Projectiles','sword'],
  ['gates','Portals & rifts'],['blade','Blades & clashes'],
  ['fluids','Water','drop'],['fire','Fire','fire'],
  ['electric','Electricity','bolt'],['classic','Originals']
]
const emblems=Object.fromEntries([...releases,...elementalPacks,...[['collections','','wand'],['combined','','layers'],['bastion','','shield'],['volley','','sword'],['fluids','','drop'],['fire','','fire'],['electric','','bolt']]].map(([key,,art])=>[key,art]))
const branchLabels=new Map([...nav.flatMap(([,rows])=>rows),...legacyShortcuts].map(([key,label])=>[key,label]))
const branches={
  collections,
  new:[...elementalPacks,...releases],
  bastion:[['bastion','Reactive shields'],['aureole','Light vaults'],['shield','Wards & armour']],
  fluids:[['current','Ribbons & vortices'],['breaker','Water impacts'],['tide','Ocean'],['waterBase','Fluids & spells']],
  fire:[['plasma','Spheres & plasma'],['hearth','Windblown flames'],['fireBase','Embers & lava']],
  electric:[['electric','Discharges'],['electricBase','Bolts & fields']],
  combined:[['volley','Shots and shields'],...releases.slice(2)]
}
const modes=[['all','All'],['once','One-shot'],['loop','Loop'],['still','Static']]
const cues=[
  ['any','With contact'],['multi','Multiple impacts'],['impact','Contact'],
  ['blast','Blast'],['wave','Wave crest'],['splash','Splash'],
  ['cut','Cut'],['quake','Ground impact']
]
const primaryAxes=['level','archetype','type','role','element','size']
const extraAxes=['collection','cat','count','cue']
const allFacetKeys=[...primaryAxes,...extraAxes]
const unique=items=>[...new Set(items)]
const byNumber=(a,b)=>a-b
const byLabel=(a,b)=>String(a[1]).localeCompare(String(b[1]),'en')

// Encapsulated thumbnail lookup powered by thumbs.js (baked featured + on-demand IDB).
const preview=stillFor

const GRAPH_AUTO_GROUPS=new Set(['bolide','judgment','siege','conflux','fracture','electric','aureole','current','kiln'])

export function createLibrary({dialog,btn,showModal,getCurrent,esc,artFor}){
  const collapsed=new Set()
  const openFamilies=new Set(['__root__'])
  const openParts=new Set()
  const openVars=new Set()
  const focusedByFamily=new Map()
  let lastResults=[],layout='auto',viewMode='list',viewManual=false,graphLimit=36,pool=[],shelfDetaches=[],activeIdx=-1
  let search='',browse=filters(),expanded=false,order='all',shelfOffset=0,navOffset=0
  let paintRaf=0,boundMatching=null,boundState=null,boundFav=null,boundSpan=null
  const $=q=>dialog.querySelector(q)

  // Map legacy ?cat= URL parameter cleanly to orthogonal facets.
  if(typeof location!=='undefined'&&location.search){
    const params=new URLSearchParams(location.search)
    const rawCat=params.get('cat')
    if(rawCat){
      const key=/^\d+$/.test(rawCat)?categoryKeys[Number(rawCat)]:rawCat
      const mapped=legacyCategoryTaxonomy(key)
      if(mapped.type)browse.type=mapped.type
      if(mapped.role)browse.role=mapped.role
      if(mapped.archetype)browse.archetype=mapped.archetype
      if(mapped.element)browse.element=mapped.element
      if(mapped.scale)browse.size=mapped.scale
      if(mapped.collection)browse.collection=mapped.collection
      if(!Object.keys(mapped).length){
        const idx=legacyCategory(key)
        if(idx!==undefined)browse.cat=String(idx)
      }
    }
    for(const [param,target] of [['type','type'],['role','role'],['archetype','archetype'],['element','element'],['scale','size'],['playback','mode'],['level','level'],['collection','collection']]){
      const val=params.get(param)
      if(val)browse[target]=val
    }
    if(params.get('q'))search=params.get('q')
  }

  function dropdown(key,title,options){
    const value=key==='order'?order:browse[key]
    return '<select aria-label="'+esc(title)+'" data-browse="'+key+'"><option value="all">'+esc(title)+'</option>'+
      options.map(([k,label])=>'<option value="'+esc(k)+'" '+(String(value)===String(k)?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>'
  }

  const archCounts=new Map()
  for(const c of cards){
    const a=taxonomyOf(c).archetype
    archCounts.set(a,(archCounts.get(a)||0)+1)
  }

  function navigation(fav,recent){
    const label='Axes & Shelves'
    let menu='',selector=''
    for(const [section,rows] of nav){
      if(menu)menu+='<p class="eyebrow">'+esc(section)+'</p>'
      selector+='<optgroup label="'+esc(section)+'">'
      for(const [key,title,symbol] of rows){
        const isArch=key.startsWith('arch~')
        const archKey=isArch?key.slice(5):null
        const active=isArch?browse.archetype===archKey&&browse.group==='all':key===browse.group&&browse.archetype==='all'
        const n=isArch?(archCounts.get(archKey)||0):cardCount(key,fav,recent)
        const marker=!symbol?'':key==='collections'||key==='combined'||emblems[key]?engraving(symbol):icon(symbol)
        const text=marker+'<span>'+esc(title)+'</span><small>'+n+'</small>'
        menu+=btn('browse:'+key,text,title,'sideItem','data-section="'+key+'" aria-pressed="'+active+'"')
        selector+='<option value="'+key+'" '+(active?'selected':'')+'>'+esc(title)+' · '+n+'</option>'
      }
      selector+='</optgroup>'
    }
    const legacyMenu=legacyShortcuts.map(([key,title,symbol])=>{
      const active=key===browse.group,n=cardCount(key,fav,recent)
      const marker=!symbol?'':emblems[key]?engraving(symbol):icon(symbol)
      return btn('browse:'+key,marker+'<span>'+esc(title)+'</span><small>'+n+'</small>',title,'sideItem','data-section="'+key+'" aria-pressed="'+active+'"')
    }).join('')
    const legacyOpen=legacyShortcuts.some(([key])=>key===browse.group)?' open':''
    return '<nav class="sections" aria-label="'+label+'">'+menu+
      '<details class="legacyNav"'+legacyOpen+'><summary class="eyebrow">'+icon('chevron')+'Pack shortcuts</summary>'+legacyMenu+'</details></nav>'+
      '<label class="familyPicker">'+label+'<select data-browse="group">'+selector+'</select></label>'
  }

  function searchLine(){
    const active=allFacetKeys.filter(k=>browse[k]!=='all').length+(order==='all'?0:1)
    const input='<label class="search">'+icon('search')+'<input autocomplete="off" type="search" class="inp" id="query" aria-label="Search" placeholder="Name, facet, tag or #ID (/)" value="'+esc(search)+'"></label>'
    const isGraph=viewMode==='graph'
    return '<div class="searchrow">'+input+
      btn('libView:toggle',icon('layers')+'<span>'+(isGraph?'List':'Graph')+'</span>','Component Graph Tree view',isGraph?'action activeView':'action','id="libViewBtn" aria-pressed="'+isGraph+'"')+
      btn('stills',icon('image')+'3D stills','3D stills (G)','action galleryOpener')+
      btn('filters',icon('grid')+'<span>More</span><b class="facetCount">'+(active||'')+'</b>','More filters','action','aria-expanded="'+expanded+'"')+
      btn('clearFilters',icon('restart'),'Clear filters','action')+'</div>'
  }

  function axesBar(rows){
    const seenTypes=new Set(),seenRoles=new Set(),seenArch=new Set(),seenElems=new Set(),seenLevels=new Set(),seenScales=new Set()
    for(const e of rows){
      const t=taxonomyOf(e)
      if(browse.archetype==='all'||t.archetype===browse.archetype)seenTypes.add(t.type)
      seenRoles.add(t.role);seenArch.add(t.archetype);seenElems.add(t.element);seenLevels.add(t.level);seenScales.add(t.scale)
    }
    const levelOpts=[['effect','Effect'],['composition','Composition'],['scene','Scene']].filter(([k])=>seenLevels.has(k)||browse.level===k)
    const archOpts=ARCHETYPES.filter(k=>seenArch.has(k)||browse.archetype===k).map(k=>[k,ARCHETYPE_LABELS[k]])
    const typeOpts=TYPES.filter(k=>seenTypes.has(k)||browse.type===k).map(k=>[k,TYPE_LABELS[k]||k]).sort(byLabel)
    const roleOpts=ROLES.filter(k=>seenRoles.has(k)||browse.role===k).map(k=>[k,ROLE_LABELS[k]||k])
    const elemOpts=[...seenElems].map(k=>[k,k]).sort(byLabel)
    const scaleOpts=[['small','Small'],['medium','Medium'],['epic','Epic']].filter(([k])=>seenScales.has(k)||browse.size===k)
    return '<div class="axisRow" aria-label="Facet filters">'+
      dropdown('level','All levels',levelOpts)+
      dropdown('archetype','All archetypes',archOpts)+
      dropdown('type','All types',typeOpts)+
      dropdown('role','All roles',roleOpts)+
      dropdown('element','All elements',elemOpts)+
      dropdown('size','All scales',scaleOpts)+'</div>'
  }

  function facets(rows){
    const options=key=>unique(rows.map(e=>e[key]).filter(k=>k!=null))
    const cats=options('cat'),counts=options('count'),cols=unique(rows.map(e=>e.inspiration).filter(Boolean))
    const sorts=[['name','Name A–Z'],['id','ID number'],['short','Shortest first'],['long','Longest first']]
    return '<div class="facetRow" '+(expanded?'':'hidden')+'>'+
      (cols.length>1?dropdown('collection','All collections',cols.map(k=>[k,k]).sort(byLabel)):'')+
      (cats.length>1?dropdown('cat','Legacy category',cats.map(k=>[k,category(k)]).sort(byLabel)):'')+
      (counts.length?dropdown('count','Missiles',[['any','Any volley'],...counts.sort(byNumber).map(n=>[n,'× '+n])]):'')+
      dropdown('cue','Event',cues)+
      dropdown('order','Default order',sorts)+'</div>'
  }

  function playbackLine(rows){
    const group=browse.group,sub=branches[group],inside=browse.series!=='all'
    const available=new Set(rows.map(playback))
    const options=modes.filter(([k])=>k==='all'?available.size>1:available.has(k))
    const tabs=options.map(([k,label])=>{
      if(options.length===1)return '<span class="onlyMode">'+icon(k==='loop'?'repeat':'play')+label+'</span>'
      return btn('life:'+k,label,label,'seg','data-life="'+k+'"')
    }).join('')
    const family=branchLabels.get(group)||group
    const sublabel=group==='collections'?'All series':'All families'
    const children=sub&&(group==='collections'?sub.map(([k,t])=>[k,t]):sub)
    return '<div class="flowRow">'+
      (inside?btn('series:all',icon('left')+family,'Back · '+family,'action branchBack'):'')+
      tabs+(group==='restored'?btn('stills:review',icon('image')+'Before and after','Compare versions','action reviewOpener'):'')+(children?dropdown('series',sublabel,children):'')+
      (browse.series==='vault'?dropdown('influence','All subgroups',['Relics & Seals','Blade Arsenal'].map(s=>[s,s])):'')+
      (browse.series==='vault'?btn('id:1209','Arsenal ×1–24','Golden arsenal','seg'):'')+'</div>'
  }

  function catalog(focus=true){
    const {fav,recent}=getCurrent(),rows=sourceFor(browse.group,fav,recent)
    const body='<div class="catalogWrap">'+navigation(fav,recent)+'<div class="catalogMain">'+
      searchLine()+axesBar(rows)+facets(rows)+playbackLine(rows)+collectionControls(rows)+
      '<div class="results" tabindex="0" aria-label="Effects"></div></div></div>'
    showModal('catalog','Effect library <small class="version">'+version+'</small>','book',body)
    results()
    const menu=$('.sections')
    menu.scrollTop=navOffset
    menu.onscroll=()=>{navOffset=menu.scrollTop}
    if(innerWidth>710)$('[data-section][aria-pressed=true]')?.scrollIntoView?.({inline:'nearest',block:'nearest'})
    if(focus&&innerWidth>720){$('#query').focus();$('#query').select()}
  }

  function thumbnail(e){
    const src=preview(e)
    return src?'<img loading="lazy" decoding="async" class="thumb" src="'+src+'" alt=""/>':
      '<span class="thumb mark" style="--color0:'+e.colors[0]+';--color1:'+e.colors[1]+';--color2:'+e.colors[2]+'">'+engraving(emblems[e.kind]||artFor(e))+'</span>'
  }
  function showShelves(){
    if(browse.group!=='collections'||browse.series!=='all'||/^#?\d+$/.test(search.trim()))return false
    return layout==='series'||layout==='auto'&&!search.trim()&&browse.mode==='all'&&order==='all'&&allFacetKeys.every(k=>browse[k]==='all')
  }

  function collectionControls(rows){
    if(browse.group!=='collections')return ''
    const inside=browse.series!=='all'
    const available=rows.filter(e=>inside?e.kind===browse.series:browse.theme==='all'||collectionThemes.find(row=>row[0]===browse.theme)?.[2].includes(e.kind))
    const counts=new Map()
    for(const entry of available)for(const key of techniqueKeys(entry))counts.set(key,(counts.get(key)||0)+1)
    const options=techniques.filter(([key])=>counts.has(key)||key===browse.technique).map(([key,title])=>[key,title+' · '+(counts.get(key)||0)])
    const shelves=showShelves()
    return '<div class="inspirationControls">'+
      (inside?'':dropdown('theme','All themes',collectionThemes.map(([k,t])=>[k,t])))+
      dropdown('technique','All techniques',options)+
      (inside?'':btn('series:layout',icon(shelves?'layers':'grid')+(shelves?'Effects':'Series'),
        'Switch between series and effects','seg seriesSwitch'))+'</div>'
  }
  function collectionRows(matching){
    const bySeries=new Map()
    for(const e of matching){
      if(!bySeries.has(e.kind))bySeries.set(e.kind,[])
      bySeries.get(e.kind).push(e)
    }
    const rows=collectionThemes.map(([key,title,kinds])=>{
      let shown=0
      const children=kinds.map(kind=>{
        const set=bySeries.get(kind)
        if(!set?.length)return ''
        shown+=set.length
        const [,name,sub]=references.find(([k])=>k===kind)
        const rep=set.find(preview)||set[0]
        const info='<span class="entry"><b>'+esc(name)+'</b><small>'+esc(sub)+'</small></span>'
        return btn('series:'+kind,thumbnail(rep)+info+'<strong>'+set.length+'</strong>',name+' · '+sub+' · '+set.length,'listRow shelf','data-rep-id="'+rep.id+'"')
      }).join('')
      if(!shown)return ''
      return '<details class="seriesTheme" data-theme="'+key+'" '+(!collapsed.has(key)||browse.theme===key?'open':'')+'><summary>'+
        icon('chevron')+'<b>'+esc(title)+'</b><span>'+shown+'</span></summary><div>'+children+'</div></details>'
    })
    return rows.join('')
  }
  function cardInner(e,fav,span){
    const [title,desc]=names(e),cluster=variations(e),many=cluster.length>1
    const short=many?title.split(' · ')[0].replace(/ ×\d+$/,''):title
    const stamp=isNew(e)?'<span class="fresh">NEW</span>':''
    const t=taxonomyOf(e)
    const bd=breakdownOf(e)
    const variants=controlsOf(e).count?'1–24 shots':many?cluster.length+' var.':''
    const impact=Number.isFinite(e.cine?.hit)&&(!isStudy(e)||e.contacts?.length)?'<span class="cueAt">'+icon('focus')+'Impact '+timecode(span*e.cine.hit)+'</span>':''
    const parent=e.influence||t.collection
    const partPill='<span class="partPill" data-expand-graph="'+e.id+'" title="Expand '+bd.components.length+' sub-effects in Component Graph">⑂ '+bd.components.length+' parts</span>'
    const meta='<span class="entryKicker">#'+e.id+'<span>· '+esc(parent)+'</span>'+partPill+stamp+(fav.has(e.id)?icon('star',true):'')+'</span>'
    const hues='<span class="hues">'+e.colors.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span>'
    const time='<span class="dataLine">'+icon(e.loop?'repeat':'play')+esc(t.summary)+(variants?' · '+variants:'')+impact+hues+'</span>'
    const entry='<span class="entry">'+meta+'<b>'+esc(short)+'</b><span class="small brief">'+esc(desc)+'</span>'+time+'</span>'
    return {html:thumbnail(e)+entry,tip:title+' · '+desc+' · '+t.summary}
  }

  function renderPartNodes(presetId,components,palette){
    return '<div class="graphPartList">'+components.map(part=>{
      const partKey=presetId+':'+part.partId
      const isOpen=openParts.has(partKey)
      const leftPct=(part.timing[0]*100).toFixed(0)
      const widthPct=Math.max(8,((part.timing[1]-part.timing[0])*100)).toFixed(0)
      const paramEntries=Object.entries(part.params||{}).slice(0,8)
      const detail=!isOpen?'':
        '<div class="graphPartDetail">'+
          '<p class="graphPartDesc">'+esc(part.description)+'</p>'+
          (paramEntries.length?'<div class="graphParamChips">'+paramEntries.map(([pk,pv])=>'<span><b>'+esc(pk)+':</b> '+esc(String(pv))+'</span>').join('')+'</div>':'')+
          '<div class="graphPartFoot">'+
            '<span class="hues">'+palette.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span>'+
            btn('inspectPart:'+presetId+':'+part.partId,icon('play')+'Inspect Sub-Effect Solo in 3D','Preview only this component in 3D','action green')+
          '</div>'+
        '</div>'
      return '<div class="graphPartWrap'+(isOpen?' open':'')+'">'+
        '<div class="graphConnector"></div>'+
        '<div class="graphPartCard" data-role="'+esc(part.role)+'">'+
          '<button type="button" class="graphPartMain" data-act="libExpandPart:'+esc(partKey)+'" aria-expanded="'+isOpen+'">'+
            '<span class="graphRoleTag">'+esc(part.role)+'</span>'+
            '<span class="graphPartText"><b>'+esc(part.label)+'</b>'+(part.blockId?'<code>'+esc(part.blockId)+'</code>':'<code>layer</code>')+'</span>'+
            '<span class="graphTimingTrack" title="Active phase window '+(part.timing[0]*100).toFixed(0)+'%–'+(part.timing[1]*100).toFixed(0)+'%"><i style="left:'+leftPct+'%;width:'+widthPct+'%"></i></span>'+
            icon('chevron')+
          '</button>'+
          btn('inspectPart:'+presetId+':'+part.partId,icon('eye')+'<span>Solo</span>','Preview only '+part.label+' in 3D','seg graphSoloBtn')+
        '</div>'+detail+
      '</div>'
    }).join('')+'</div>'
  }

  function renderGraphView(matching,state,fav){
    const graph=buildLibraryGraph(matching)
    const root=graph.systemRoot
    let rootHtml=''
    if(root){
      const rootOpen=openFamilies.has('__root__')
      const repId=focusedByFamily.get('__root__')??root.rep.id
      const rep=byId.get(repId)??root.rep
      const bd=breakdownOf(rep)
      rootHtml='<section class="graphSystemRoot" aria-label="Shared System Architecture">'+
        '<div class="graphRootHead">'+
          '<div class="graphRootInfo"><span class="graphRootKicker">Unified System Architecture · '+esc(root.kind)+'</span>'+
          '<strong>'+esc(root.title)+'</strong><small>'+esc(root.summary)+'</small></div>'+
          '<div class="graphRootActions">'+
            btn('id:'+rep.id,icon('play')+'Preview #'+rep.id,'Preview representative preset in 3D','action')+
            btn('libExpandFam:__root__',icon('chevron')+(rootOpen?'Hide Anatomy':'Show '+bd.components.length+' Sub-Effects'),'Toggle system anatomy graph','seg','aria-expanded="'+rootOpen+'"')+
          '</div>'+
        '</div>'+
        (rootOpen?'<div class="graphRootBody"><p class="graphBranchHead">Shared Component Pipeline (driving #'+rep.id+' '+esc(names(rep)[0])+') — click <b>Solo</b> on any part to view alone in 3D:</p>'+renderPartNodes(rep.id,bd.components,rep.colors)+'</div>':'')+
      '</section>'
    }

    const shown=graph.families.slice(0,graphLimit)
    const famHtml=shown.map(fam=>{
      const isOpen=openFamilies.has(fam.key)
      const isCur=fam.variants.some(v=>v.id===state.id)
      const focusId=focusedByFamily.get(fam.key)
      const activePreset=(focusId&&byId.get(focusId))||fam.rep
      const activeBd=breakdownOf(activePreset)
      const varsOpen=openVars.has(fam.key)||fam.variants.length<=6
      const varCards=!isOpen?'':
        '<div class="graphBranch">'+
          '<button type="button" class="graphBranchToggle" data-act="libExpandVars:'+esc(fam.key)+'" aria-expanded="'+varsOpen+'">'+
            icon('chevron')+'<b>Variants in family ('+fam.variants.length+')</b><small>'+(varsOpen?'Collapse variants':'Show all '+fam.variants.length+' variants')+'</small>'+
          '</button>'+
          (varsOpen?'<div class="graphVarGrid">'+fam.variants.slice(0,48).map(v=>{
            const [vt]=names(v)
            const cur=v.id===activePreset.id
            return '<div class="graphVarChip'+(cur?' isFocus':'')+(v.id===state.id?' current':'')+'">'+
              '<button type="button" class="graphVarPlay" data-act="id:'+v.id+'" title="Open #'+v.id+' in 3D">'+
                '<span class="graphVarId">#'+v.id+'</span><b>'+esc(vt)+'</b>'+
                '<span class="hues">'+v.colors.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span>'+
              '</button>'+
              btn('libFocus:'+fam.key+':'+v.id,'⑂','Inspect components with #'+v.id+' palette','flat graphFocusBtn')+
            '</div>'
          }).join('')+(fam.variants.length>48?'<p class="graphTruncNote">Showing 48 of '+fam.variants.length+' variants. Search #ID to filter directly.</p>':'')+'</div>':'')+
        '</div>'

      return '<article class="graphFamily'+(isOpen?' open':'')+(isCur?' current':'')+'" data-fam-key="'+esc(fam.key)+'">'+
        '<div class="graphNodeHead">'+
          '<button type="button" class="graphNodePreview" data-act="id:'+fam.rep.id+'" title="Preview '+esc(fam.title)+' (#'+fam.rep.id+') in 3D" data-rep-id="'+fam.rep.id+'">'+
            thumbnail(fam.rep)+
            '<span class="graphNodeMeta">'+
              '<span class="entryKicker">#'+fam.rep.id+' · '+esc(activeBd.collection)+(fam.variants.some(v=>fav.has(v.id))?icon('star',true):'')+'</span>'+
              '<b>'+esc(fam.title)+'</b>'+
              '<span class="small brief">'+esc(fam.subtitle)+'</span>'+
              '<span class="graphCounts"><span class="graphPill">⑂ '+fam.componentCount+' sub-effects</span><span class="graphPill">'+fam.variants.length+' variant'+(fam.variants.length===1?'':'s')+'</span><span class="hues">'+activePreset.colors.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span></span>'+
            '</span>'+
          '</button>'+
          '<button type="button" class="graphExpandBtn" data-act="libExpandFam:'+esc(fam.key)+'" aria-expanded="'+isOpen+'">'+
            icon('chevron')+'<span>'+(isOpen?'Collapse':'Expand')+'</span>'+
          '</button>'+
        '</div>'+
        (isOpen?'<div class="graphTreeBody">'+
          '<div class="graphBranch">'+
            '<div class="graphBranchLabel"><b>Sub-Effects Used ('+activeBd.components.length+')</b><small>Recipe: #'+activePreset.id+' · '+esc(names(activePreset)[0])+' · click <b>Solo</b> to isolate in 3D</small></div>'+
            renderPartNodes(activePreset.id,activeBd.components,activePreset.colors)+
          '</div>'+varCards+
        '</div>':'')+
      '</article>'
    }).join('')

    const moreHtml=graph.families.length>graphLimit
      ?'<div class="graphMoreWrap">'+btn('libMore',icon('plus')+'Show more families ('+(graph.families.length-graphLimit)+' remaining)','Show more grouped effect families','action')+'</div>'
      :''
    return '<div class="graphTree">'+rootHtml+famHtml+moreHtml+'</div>'
  }

  // Fixed-DOM-pool virtualizer supporting 100k-1M entries without node churn.
  function paintVirtual(){
    paintRaf=0
    const view=$('.results'),space=view?.querySelector('.resultsSpace')
    if(!view||!space||!boundMatching)return
    const total=boundMatching.length
    if(!total)return
    const viewHeight=view.clientHeight||800
    const visibleCount=Math.max(1,Math.ceil(viewHeight/ROW_STRIDE))
    const rawHeight=Math.max(0,total*ROW_STRIDE-ROW_GAP)
    const scaled=rawHeight>MAX_SPACER_PX
    const scrollTop=view.scrollTop||0
    const maxScroll=Math.max(1,(scaled?MAX_SPACER_PX:rawHeight)-viewHeight)
    const first=scaled
      ?Math.min(Math.max(0,total-visibleCount),Math.floor((scrollTop/maxScroll)*Math.max(0,total-visibleCount)))
      :Math.min(Math.max(0,total-1),Math.floor(scrollTop/ROW_STRIDE))
    const poolSize=Math.min(total,visibleCount+OVERSCAN*2)
    const start=Math.max(0,Math.min(total-poolSize,first-OVERSCAN))

    while(pool.length<poolSize){
      const node=dialog.ownerDocument.createElement('button')
      node.type='button'
      node.className='listRow'
      node.style.position='absolute'
      node.style.left='0'
      node.style.right='2px'
      node.style.top='0'
      pool.push(node)
      space.appendChild(node)
    }
    const baseTop=scaled?scrollTop+(start-first)*ROW_STRIDE:start*ROW_STRIDE
    for(let s=0;s<pool.length;s++){
      const node=pool[s]
      if(s>=poolSize){node.hidden=true;continue}
      node.hidden=false
      const idx=start+s
      const e=boundMatching[idx]
      const isFav=boundFav.has(e.id)
      const isCur=groupKey(e)===groupKey(boundState)
      const y=baseTop+s*ROW_STRIDE
      node.style.transform='translateY('+y+'px)'
      if(node._boundId!==e.id||node._boundFav!==isFav||node._boundCur!==isCur){
        node._detachThumb?.();node._detachThumb=null
        const {html,tip}=cardInner(e,boundFav,boundSpan(e))
        node.dataset.act='id:'+e.id
        node.dataset.index=String(idx)
        node.title=tip
        node.setAttribute('aria-label',tip)
        node.className='listRow'+(isCur?' current':'')+(idx===activeIdx?' isFocus':'')
        node.innerHTML=html
        if(!preview(e)){
          const box=node.querySelector('.thumb.mark')
          if(box)node._detachThumb=attachThumb(box,e,boundState)
        }
        node._boundId=e.id;node._boundFav=isFav;node._boundCur=isCur
      }else{
        node.classList.toggle('isFocus',idx===activeIdx)
      }
    }
  }
  function queuePaint(){
    if(paintRaf)return
    if(!globalThis.requestAnimationFrame){paintVirtual();return}
    paintRaf=requestAnimationFrame(paintVirtual)
  }

  function results(){
    const view=$('.results'),{state,fav,recent}=getCurrent()
    dialog.querySelectorAll('[data-life]').forEach(b=>{
      const active=b.dataset.life===browse.mode
      b.classList.toggle('active',active)
      b.setAttribute('aria-pressed',String(active))
    })
    const matching=queryCards(browse,search,fav,recent,state.style)
    const n=allFacetKeys.filter(k=>browse[k]!=='all').length+(order==='all'?0:1)
    $('.facetCount').textContent=n?String(n):''
    $('.count').textContent=matching.length+' / '+cards.length
    for(const n of pool)n._detachThumb?.()
    for(const detach of shelfDetaches)detach()
    shelfDetaches=[]
    view.innerHTML='';view.scrollTop=0;view.onscroll=null
    pool=[];activeIdx=matching.length?0:-1
    lastResults=matching
    const shelves=matching.length>0&&showShelves()
    const isGraph=!shelves&&viewMode==='graph'&&matching.length>0
    const viewBtn=$('#libViewBtn')
    if(viewBtn){
      viewBtn.setAttribute('aria-pressed',String(isGraph))
      viewBtn.className='action'+(isGraph?' activeView':'')
      viewBtn.innerHTML=icon('layers')+'<span>'+(isGraph?'List':'Graph')+'</span>'
    }
    const toggle=$('.seriesSwitch')
    if(toggle){
      toggle.hidden=!matching.length||/^#?\d+$/.test(search.trim())
      toggle.innerHTML=icon(shelves?'layers':'grid')+(shelves?'Effects':'Series')
    }
    view.classList.toggle('shelves',shelves)
    view.classList.toggle('graphMode',isGraph)
    const durations=new Map()
    function span(e){
      if(!durations.has(e.id))durations.set(e.id,durationFor({...e,style:state.style})/e.energy)
      return durations.get(e.id)
    }
    if(order==='id')matching.sort((a,b)=>a.id-b.id)
    if(order==='name'){
      const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'})
      matching.sort((a,b)=>collator.compare(names(a)[0],names(b)[0]))
    }
    if(order==='short'||order==='long')matching.sort((a,b)=>(span(a)-span(b))*(order==='long'?-1:1))
    if(shelves){
      view.innerHTML=collectionRows(matching)
      for(const btnNode of view.querySelectorAll('.listRow.shelf[data-rep-id]')){
        const box=btnNode.querySelector('.thumb.mark'),rep=byId.get(Number(btnNode.dataset.repId))
        if(box&&rep)shelfDetaches.push(attachThumb(box,rep,state))
      }
      for(const row of view.querySelectorAll('details[data-theme]')){
        row.ontoggle=()=>{if(row.open)collapsed.delete(row.dataset.theme);else collapsed.add(row.dataset.theme)}
      }
      view.scrollTop=shelfOffset
      view.onscroll=()=>{shelfOffset=view.scrollTop}
      return
    }
    if(isGraph){
      view.innerHTML=renderGraphView(matching,state,fav)
      for(const btnNode of view.querySelectorAll('.graphNodePreview[data-rep-id]')){
        const box=btnNode.querySelector('.thumb.mark'),rep=byId.get(Number(btnNode.dataset.repId))
        if(box&&rep)shelfDetaches.push(attachThumb(box,rep,state))
      }
      return
    }
    if(!matching.length){
      view.innerHTML='<div class="empty"><p>No matching effects.</p><br>'+btn('clearFilters','Clear filters','Clear filters','action')+'</div>'
      return
    }
    const space=dialog.ownerDocument.createElement('div')
    space.className='resultsSpace'
    space.style.height=Math.min(MAX_SPACER_PX,Math.max(0,matching.length*ROW_STRIDE-ROW_GAP))+'px'
    view.appendChild(space)
    boundMatching=matching;boundState=state;boundFav=fav;boundSpan=span
    paintVirtual()
    view.onscroll=queuePaint
  }

  function openGraphFor(id){
    const rec=byId.get(Number(id))
    if(!rec)return catalog()
    viewMode='graph';viewManual=true;browse=filters();search='';order='all';shelfOffset=0;graphLimit=36
    if(GRAPH_AUTO_GROUPS.has(rec.kind))browse.group=rec.kind
    else search='#'+rec.id
    const graph=buildLibraryGraph(queryCards(browse,search,getCurrent().fav,getCurrent().recent,getCurrent().state.style))
    const fam=graph.families.find(f=>f.variants.some(v=>v.id===rec.id))||graph.families[0]
    if(fam){
      openFamilies.add(fam.key)
      focusedByFamily.set(fam.key,rec.id)
    }
    catalog(false)
    setTimeout(()=>dialog.querySelector('[data-fam-key]')?.scrollIntoView?.({block:'nearest'}),0)
  }

  function action(a,k,v,rest){
    const arg=rest!==undefined?rest:k
    if(a==='libView'){
      viewMode=k==='toggle'?(viewMode==='graph'?'list':'graph'):k
      viewManual=true;results();return
    }
    if(a==='libExpandFam'){
      if(openFamilies.has(arg))openFamilies.delete(arg)
      else openFamilies.add(arg)
      const view=$('.results'),top=view?.scrollTop||0
      results()
      if(view)view.scrollTop=top
      return
    }
    if(a==='libExpandPart'){
      if(openParts.has(arg))openParts.delete(arg)
      else openParts.add(arg)
      const view=$('.results'),top=view?.scrollTop||0
      results()
      if(view)view.scrollTop=top
      return
    }
    if(a==='libExpandVars'){
      if(openVars.has(arg))openVars.delete(arg)
      else openVars.add(arg)
      const view=$('.results'),top=view?.scrollTop||0
      results()
      if(view)view.scrollTop=top
      return
    }
    if(a==='libFocus'){
      const parts=arg.split(':'),vid=Number(parts.pop()),famKey=parts.join(':')
      if(famKey&&Number.isInteger(vid)){
        focusedByFamily.set(famKey,vid)
        openFamilies.add(famKey)
        const view=$('.results'),top=view?.scrollTop||0
        results()
        if(view)view.scrollTop=top
      }
      return
    }
    if(a==='libMore'){
      graphLimit+=36
      const view=$('.results'),top=view?.scrollTop||0
      results()
      if(view)view.scrollTop=top
      return
    }
    if(a==='life'){browse.mode=k;results();return}
    if(a==='filters'){expanded=!expanded;$('.facetRow').hidden=!expanded;dialog.querySelector('[data-act="filters"]').setAttribute('aria-expanded',String(expanded));return}
    if(a==='browse'||a==='clearFilters'){
      browse=filters();search='';order='all';shelfOffset=0;graphLimit=36
      layout='auto';collapsed.clear()
      if(a==='browse'){
        if(k.startsWith('arch~'))browse.archetype=k.slice(5)
        else browse.group=k
        if(!viewManual)viewMode=GRAPH_AUTO_GROUPS.has(k)?'graph':'list'
      }else{
        expanded=false;viewManual=false;viewMode='list'
      }
    }
    if(a==='series'){
      if(k==='layout'){
        layout=showShelves()?'effects':'series'
        results()
        return
      }else{
        const {group,technique,theme}=browse
        const compatible=theme==='all'||k==='all'||collectionThemes.find(t=>t[0]===theme)?.[2].includes(k)
        const keep=technique==='all'||k==='all'||sourceFor(group).some(e=>e.kind===k&&techniqueKeys(e).includes(technique))
        browse={...filters(),group,series:k,theme:compatible?theme:'all',technique:keep?technique:'all'}
        order='all';search=''
        if(!viewManual)viewMode=GRAPH_AUTO_GROUPS.has(k)?'graph':'list'
      }
    }
    catalog(false)
    if(innerWidth<=710)$('[data-browse="group"]')?.focus({preventScroll:true})
    else $('[data-section][aria-pressed=true]')?.focus({preventScroll:true})
  }

  dialog.addEventListener('input',e=>{
    if(e.target.id==='query'){search=e.target.value;layout='auto';results();return}
    const {value,dataset:{browse:key}}=e.target
    if(key==='group')action('browse',value)
    else if(key==='series')action('series',value)
    else if(key==='theme'){
      browse.theme=value;browse.technique='all';shelfOffset=0
      collapsed.clear();catalog(false);$('[data-browse=theme]')?.focus({preventScroll:true})
    }
    else if(key==='technique'){
      browse.technique=value;collapsed.clear();shelfOffset=0;results()
    }
    else if(key==='order'){order=value;layout='auto';results()}
    else if(key==='archetype'){
      browse.archetype=value
      if(value!=='all'&&browse.type!=='all'){
        const hasMatch=sourceFor(browse.group).some(x=>{const t=taxonomyOf(x);return t.archetype===value&&t.type===browse.type})
        if(!hasMatch)browse.type='all'
      }
      catalog(false);$('[data-browse=archetype]')?.focus({preventScroll:true})
    }
    else if(key){browse[key]=value;results()}
  })
  dialog.addEventListener('keydown',e=>{
    if(!$('.catalogWrap'))return
    if(e.key==='/'&&!e.target.matches('input,select,textarea')){
      e.preventDefault();const q=$('#query');q?.focus();q?.select();return
    }
    if(e.target.classList?.contains('results')&&lastResults.length&&!showShelves()){
      const view=e.target,page=Math.max(1,Math.floor((view.clientHeight||800)/ROW_STRIDE))
      const step={ArrowDown:1,ArrowUp:-1,PageDown:page,PageUp:-page,Home:-lastResults.length,End:lastResults.length}[e.key]
      if(step!==undefined){
        e.preventDefault()
        activeIdx=Math.max(0,Math.min(lastResults.length-1,(activeIdx<0?0:activeIdx)+step))
        const targetTop=activeIdx*ROW_STRIDE
        if(targetTop<view.scrollTop)view.scrollTop=targetTop
        else if(targetTop+ROW_HEIGHT>view.scrollTop+(view.clientHeight||800))view.scrollTop=targetTop+ROW_HEIGHT-(view.clientHeight||800)
        paintVirtual()
      }else if((e.key==='Enter'||e.key===' ')&&activeIdx>=0&&lastResults[activeIdx]){
        e.preventDefault()
        pool.find(n=>!n.hidden&&Number(n.dataset.index)===activeIdx)?.click()
      }
    }
  })

  function refresh(){
    const view=$('.results')
    if(!view)return
    const top=view.scrollTop
    results()
    view.scrollTop=top
    if(top&&boundMatching)paintVirtual()
  }

  return {catalog,openGraphFor,action,refresh,currentResults:()=>lastResults.slice(),getViewMode:()=>viewMode}
}
