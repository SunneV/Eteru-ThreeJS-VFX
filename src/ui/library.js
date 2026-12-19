import {libraryGroups} from './libraryGroups.js'
import {visualActions,visualActionsOf} from '../catalog/visualActions.js'
import {controlsOf} from '../core/registry.js'
import {reactions} from '../core/reactionSettings.js'
import {isStudy} from '../catalog/restored.js'
import {contextTags} from '../catalog/contextFilters.js'
import {EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {equipmentIcon} from './equipment.js'
import {byId,categoryKeys,durationFor,legacyCategory} from '../catalog/collection.js'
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
const quickLinks=[['all','All effects','grid'],['responses','Surface reactions','pulse'],['favorites','Favorites','star'],['recent','Recent','restart']]
const collectionsNav=[
  ['featured','Featured','film'],['new','New','plus'],['restored','Before & after','image'],
  ['collections','Themed series','wand'],['combined','Combinations','layers']
]
const legacyShortcuts=[
  ['bastion','Barriers','shield'],['volley','Projectiles','sword'],
  ['gates','Portals & rifts'],['blade','Blades & clashes'],
  ['fluids','Water','drop'],['fire','Fire','fire'],
  ['electric','Electricity','bolt'],['classic','Originals']
]
const emblems=Object.fromEntries([...releases,...elementalPacks,...[['collections','','wand'],['combined','','layers'],['bastion','','shield'],['volley','','sword'],['fluids','','drop'],['fire','','fire'],['electric','','bolt']]].map(([key,,art])=>[key,art]))
const branchLabels=new Map([...quickLinks,...collectionsNav,...releases,...legacyShortcuts].map(([key,label])=>[key,label]))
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
const extraAxes=['visual','collection','cat','count','cue']
const allFacetKeys=[...primaryAxes,...extraAxes]
const unique=items=>[...new Set(items)]
const byNumber=(a,b)=>a-b
const byLabel=(a,b)=>String(a[1]).localeCompare(String(b[1]),'en')

// Encapsulated thumbnail lookup powered by thumbs.js (baked featured + on-demand IDB).
const preview=stillFor

const GRAPH_PACKS=new Set(['bolide','judgment','siege','conflux','fracture','electric','aureole','current','kiln'])

export function createLibrary({dialog,btn,showModal,getCurrent,esc,artFor}){
  const collapsed=new Set()
  const {groups,byKey,matches,groupNamed,sectionOf}=libraryGroups()
  const presetCount=sourceFor('all').length
  let scope=null
  const exactId=()=>/^#?\d+$/.test(search.trim())
  const scoped=rows=>scope&&!exactId()?rows.filter(e=>matches(e,scope)):rows
  function findResults({fav,recent,state}){
    const hits=scoped(queryCards(browse,search,fav,recent,state.style))
    const named=search.trim()&&groupNamed(search)
    if(!named)return hits
    const seen=new Set(hits.map(groupKey))
    for(const e of scoped(queryCards(browse,'',fav,recent,state.style))){
      if(matches(e,named)&&!seen.has(groupKey(e)))hits.push(e)
    }
    return hits
  }
  const openFamilies=new Set()
  const openParts=new Set()
  const openVars=new Map()
  const variantLimits=new Map()
  const focusedByFamily=new Map()
  let pinnedFamily=null,activeSearch=null
  let lastResults=[],layout='auto',viewMode='list',graphLimit=36,pool=[],shelfDetaches=[],activeIdx=-1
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
    const visual=params.get('visual')
    if(visualActions.some(([key])=>key===visual)){browse.visual=visual;expanded=true}
    if(params.get('group')==='responses')browse.group='responses'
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
    const activeKey=scope?.parent?.key??scope?.key??(browse.archetype!=='all'&&browse.group==='all'?'arch~'+browse.archetype:browse.group)
    const sceneLink=btn('sceneEffects',icon('film')+'<span>Scene effects</span>','Browse effects from scenes','sideItem')
    let menu='',selector=''
    const section=(title,rows,fold=false)=>{
      let buttons='',open=false
      selector+='<optgroup label="'+esc(title)+'">'
      for(const [key,name,symbol] of rows){
        const active=key===activeKey
        open||=active
        const n=byKey.get(key)?.count??(key.startsWith('arch~')?archCounts.get(key.slice(5))||0:cardCount(key,fav,recent))
        const marker=!symbol?'':['sword','shield','drop','wand','portal','sun','bolt','fire'].includes(symbol)?engraving(symbol):icon(symbol)
        const text=marker+'<span>'+esc(name)+'</span><small>'+n+'</small>'
        buttons+=btn('browse:'+key,text,name+' · '+n+' families','sideItem','data-section="'+key+'" aria-pressed="'+active+'"')
        selector+='<option value="'+key+'" '+(active?'selected':'')+'>'+esc(name)+' · '+n+'</option>'
      }
      selector+='</optgroup>'
      if(fold)return '<details class="legacyNav"'+(open?' open':'')+'><summary>'+icon('chevron')+esc(title)+'</summary>'+buttons+'</details>'
      return buttons
    }
    menu+=section('Library',quickLinks)+sceneLink
    menu+='<p class="eyebrow">By use</p>'+section('By use',groups.map(g=>[g.key,g.title,g.icon]))
    menu+=section('Collections',collectionsNav,true)
    menu+=section('Effect packs',[...releases,...legacyShortcuts],true)
    menu+=section('By appearance',ARCHETYPES.map(k=>['arch~'+k,ARCHETYPE_LABELS[k],archetypeArt[k]]),true)
    return '<nav class="sections" aria-label="Effect groups">'+menu+'</nav>'+
      '<div class="familyPicker"><select aria-label="Effect group" data-browse="group">'+selector+'</select>'+sceneLink+'</div>'
  }

  function groupTrail(){
    const parent=scope?.parent??scope
    const back=parent&&parent!==scope?parent.key:'all'
    const appearance=browse.group==='all'&&ARCHETYPE_LABELS[browse.archetype]
    const title=parent?.title??(appearance||branchLabels.get(browse.group)||browse.group)
    const atHome=!scope&&browse.group==='all'&&!appearance
    const trail=atHome?'<b>All effects</b>':btn('browse:'+back,icon('left')+(back==='all'?'All effects':esc(parent.title)),'Back to '+(back==='all'?'all effects':parent.title),'libraryBack')+
      '<b>'+esc(scope?.title??title)+'</b>'
    const choices=parent?parent.children.filter(c=>c.count).map(c=>btn('browse:'+c.key,esc(c.title)+'<small>'+c.count+'</small>',
      c.title+' · '+c.count+' families','useChoice','aria-pressed="'+(scope===c)+'"')).join(''):''
    return '<div class="libTrail">'+trail+'<span class="libInventory"></span></div>'+
      (choices?'<div class="useChoices" role="group" aria-label="'+esc(parent.title)+' subgroups">'+choices+'</div>':'')
  }

  function searchLine(){
    const active=allFacetKeys.filter(k=>browse[k]!=='all').length+(order==='all'?0:1)
    const input='<label class="search">'+icon('search')+'<input autocomplete="off" type="search" class="inp" id="query" aria-label="Search" placeholder="Search by name, tag or #ID (/)" value="'+esc(search)+'"></label>'
    const isGraph=viewMode==='graph'
    return '<div class="searchrow">'+input+
      '<div class="libViews" role="group" aria-label="Library view">'+
        btn('libView:list','List','Browse individual effects','action','id="libListBtn" aria-pressed="'+!isGraph+'"')+
        btn('libView:graph','Graph','Explore families, variants and layers','action','id="libViewBtn" aria-pressed="'+isGraph+'"')+
      '</div>'+
      btn('stills',icon('image')+'3D stills','3D stills (G)','action galleryOpener')+
      btn('filters',icon('grid')+'<span>Filters</span><b class="facetCount">'+(active||'')+'</b>','Filter and sort effects','action','aria-controls="libraryFilters" aria-expanded="'+expanded+'"')+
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
    const available=new Set()
    for(const e of rows)for(const tag of visualActionsOf(e))available.add(tag.action)
    const actions=visualActions.filter(([key])=>available.has(key)||key===browse.visual)
    const options=key=>unique(rows.map(e=>e[key]).filter(k=>k!=null))
    const cats=options('cat'),counts=options('count'),cols=unique(rows.map(e=>e.inspiration).filter(Boolean))
    const sorts=[['name','Name A–Z'],['id','ID number'],['short','Shortest first'],['long','Longest first']]
    return '<div class="facetRow">'+
      (actions.length?dropdown('visual','Visual action',actions):'')+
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
    const {fav,recent}=getCurrent(),raw=sourceFor(browse.group,fav,recent)
    const rows=scope?raw.filter(e=>matches(e,scope)):raw
    const body='<div class="catalogWrap">'+navigation(fav,recent)+'<div class="catalogMain">'+
      searchLine()+'<div id="libraryFilters"'+(expanded?'':' hidden')+'>'+axesBar(rows)+facets(rows)+'</div>'+
      groupTrail()+playbackLine(rows)+collectionControls(rows)+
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
    if(src)return '<img loading="lazy" decoding="async" class="thumb" src="'+src+'" alt=""/>'
    const tags=contextTags(e)
    const gear=['melee','archery','guard','throw'].includes(tags.action)
    const fallback=gear?equipmentIcon(tags.weapon):engraving(emblems[e.kind]||artFor(e))
    return '<span class="thumb mark" style="--color0:'+e.colors[0]+';--color1:'+e.colors[1]+';--color2:'+e.colors[2]+'">'+fallback+'</span>'
  }
  function showShelves(){
    if(viewMode==='graph'||browse.group!=='collections'||browse.series!=='all'||/^#?\d+$/.test(search.trim()))return false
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
    const [title,original]=names(e),cluster=variations(e),many=cluster.length>1
    const desc=reactions[e.surfaceResponse]?.brief??original
    const short=many&&!exactId()?title.split(' · ')[0].replace(/ ×\d+$/,''):title
    const stamp=isNew(e)?'<span class="fresh">NEW</span>':''
    const t=taxonomyOf(e)
    const bd=breakdownOf(e)
    const variants=controlsOf(e).count?'1–24 shots':''
    const impact=Number.isFinite(e.cine?.hit)&&(!isStudy(e)||e.contacts?.length)?'<span class="cueAt">'+icon('focus')+'Impact '+timecode(span*e.cine.hit)+'</span>':''
    const part=sectionOf(e)
    const parent=part?.title??e.influence??t.collection
    const partPill='<span class="partPill" data-expand-graph="'+e.id+'" title="Expand '+bd.components.length+' sub-effects in Component Graph">'+icon('layers')+(many?cluster.length+' variants · ':'')+bd.components.length+' layers</span>'
    const creativePill='<span class="creativePill" data-open-creative="'+e.id+'" title="Open #'+e.id+' in Creative Studio">'+icon('wand')+'Creative</span>'
    const meta='<span class="entryKicker">#'+e.id+'<span>· '+esc(parent)+'</span>'+partPill+creativePill+stamp+(fav.has(e.id)?icon('star',true):'')+'</span>'
    const hues='<span class="hues">'+e.colors.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span>'
    const tags=contextTags(e)
    const tool=tags.weapon!=='none'?EQUIPMENT_LABELS[tags.weapon]:null
    const line=[tool,t.element,playback(e)==='still'?'Static':span.toFixed(1)+'s',e.loop?'Loop':'',variants]
    const time='<span class="dataLine">'+icon(e.loop?'repeat':'play')+esc(line.filter(Boolean).join(' · '))+impact+hues+'</span>'
    const entry='<span class="entry">'+meta+'<b>'+esc(short)+'</b><span class="small brief">'+esc(desc)+'</span>'+time+'</span>'
    return {html:thumbnail(e)+entry,tip:title+' · '+desc+' · '+(e.influence||t.collection)+' · '+t.summary}
  }

  function renderPartNodes(presetId,components,palette){
    const preset=byId.get(presetId)
    const duration=durationFor({...preset,style:getCurrent().state.style})/(preset.energy||1)
    return '<div class="graphPartList">'+components.map(part=>{
      const partKey=presetId+':'+part.partId
      const isOpen=openParts.has(partKey)
      const [start,end]=part.timing.map(t=>Math.max(0,Math.min(1,t)))
      const leftPct=(start*100).toFixed(2)
      const widthPct=((end-start)*100).toFixed(2)
      const time=(start*duration).toFixed(2)+'–'+(end*duration).toFixed(2)+'s'
      const paramEntries=Object.entries(part.params||{})
      const detail=!isOpen?'':
        '<div class="graphPartDetail">'+
          '<p class="graphPartDesc">'+esc(part.description)+'</p>'+
          (paramEntries.length?'<div class="graphParamChips">'+paramEntries.map(([pk,pv])=>'<span><b>'+esc(pk)+':</b> '+esc(String(pv))+'</span>').join('')+'</div>':'')+
          '<div class="graphPartFoot">'+
            '<span class="hues">'+palette.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span>'+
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

  function renderGraphView(matching,state,fav){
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
                '<span class="hues">'+v.colors.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span>'+
              '</button>'+
              btn('id:'+v.id,icon('play'),'Play #'+v.id+' in 3D','flat graphVarPlay','aria-label="Play #'+v.id+' in 3D"')+
              btn('openCreative:'+v.id,icon('wand'),'Open #'+v.id+' in Creative Studio','flat graphVarCreative','aria-label="Open #'+v.id+' in Creative Studio"')+
            '</div>'
          }).join('')+(fam.variants.length>limit?btn('libMore:'+esc(fam.key),icon('plus')+'More variants ('+(fam.variants.length-limit)+')','Load more variants','seg graphTruncNote'):'')+'</div>':'')+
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
            renderPartNodes(activePreset.id,activeBd.components,activePreset.colors)+
          '</div>'+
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
    const matching=findResults({fav,recent,state})
    const n=allFacetKeys.filter(k=>browse[k]!=='all').length+(order==='all'?0:1)
    $('.facetCount').textContent=n?String(n):''
    $('.count').textContent=matching.length+' '+(matching.length===1?'result':'results')
    const inventory=$('.libInventory')
    inventory.setAttribute('aria-live','polite')
    const showTotal=!search.trim()&&!n&&browse.mode==='all'&&browse.group==='all'
    const total=showTotal?(scope?matching.reduce((n,e)=>n+variations(e).length,0):presetCount):0
    inventory.textContent=exactId()?(matching.length?'Exact ID · all groups':'ID not found'):
      total>matching.length?matching.length+' families · '+total+' presets':''
    for(const n of pool)n._detachThumb?.()
    for(const detach of shelfDetaches)detach()
    shelfDetaches=[]
    view.innerHTML='';view.scrollTop=0;view.onscroll=null
    pool=[];activeIdx=matching.length?0:-1
    lastResults=matching
    const shelves=matching.length>0&&showShelves()
    const isGraph=viewMode==='graph'
    $('#libListBtn')?.setAttribute('aria-pressed',String(!isGraph&&!shelves))
    $('#libViewBtn')?.setAttribute('aria-pressed',String(isGraph))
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
    if(isGraph&&matching.length){
      view.innerHTML=renderGraphView(matching,state,fav)
      for(const btnNode of view.querySelectorAll('.graphNodePreview[data-rep-id]')){
        const box=btnNode.querySelector('.thumb.mark'),rep=byId.get(Number(btnNode.dataset.repId))
        if(box&&rep)shelfDetaches.push(attachThumb(box,rep,state))
      }
      return
    }
    if(!matching.length){
      const outside=search.trim()&&(scope||browse.group!=='all'||n||browse.mode!=='all')&&!exactId()
      view.innerHTML='<div class="empty"><p>No matching effects.</p><br>'+
        (outside?btn('browse:everywhere','Search all effects','Keep the query and search all groups','action'):
          btn('clearFilters','Clear search and filters','Clear filters','action'))+'</div>'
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
    const inResults=lastResults.some(e=>e.id===rec.id)&&$('.results')
    viewMode='graph';graphLimit=36
    layout='effects'
    if(!inResults){
      scope=null
      browse=filters();search='';order='all';shelfOffset=0
      if(GRAPH_PACKS.has(rec.kind))browse.group=rec.kind
      else search='#'+rec.id
    }
    const graph=buildLibraryGraph(findResults(getCurrent()))
    const fam=graph.families.find(f=>f.variants.some(v=>v.id===rec.id))
    if(fam){
      openFamilies.add(fam.key)
      focusedByFamily.set(fam.key,rec.id)
      pinnedFamily=graph.families.indexOf(fam)>=graphLimit?fam.key:null
      openVars.set(fam.key,true)
    }
    catalog(false)
    const target=[...dialog.querySelectorAll('[data-fam-key]')].find(el=>el.dataset.famKey===fam?.key)
    target?.scrollIntoView?.({block:'start'})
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

  function action(a,k,v,rest){
    const arg=rest!==undefined?rest:k
    if(a==='libView'){
      viewMode=k==='toggle'?(viewMode==='graph'?'list':'graph'):k
      layout='effects'
      pinnedFamily=null
      results();return
    }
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
    if(a==='life'){browse.mode=k;results();return}
    if(a==='filters'){
      expanded=!expanded
      $('#libraryFilters').hidden=!expanded
      dialog.querySelector('[data-act="filters"]').setAttribute('aria-expanded',String(expanded))
      return
    }
    if(a==='browse'||a==='clearFilters'){
      const next=a==='browse'?byKey.get(k):null
      const keepQuery=k==='everywhere'||(!exactId()&&next&&scope&&(next.parent??next)===(scope.parent??scope))
      if(!keepQuery)search=''
      browse=filters();order='all';shelfOffset=0;graphLimit=36
      layout='auto';collapsed.clear();pinnedFamily=null;scope=next
      if(a==='browse'&&!scope&&k!=='everywhere'){
        if(k.startsWith('arch~'))browse.archetype=k.slice(5)
        else browse.group=k
      }
      expanded=false
    }
    if(a==='series'){
      if(k==='layout'){
        layout=showShelves()?'effects':'series'
        viewMode='list'
        results()
        return
      }else{
        const {group,technique,theme}=browse
        const compatible=theme==='all'||k==='all'||collectionThemes.find(t=>t[0]===theme)?.[2].includes(k)
        const keep=technique==='all'||k==='all'||sourceFor(group).some(e=>e.kind===k&&techniqueKeys(e).includes(technique))
        browse={...filters(),group,series:k,theme:compatible?theme:'all',technique:keep?technique:'all'}
        order='all';search=''
      }
    }
    catalog(false)
    if(scope?.parent)$('.useChoice[aria-pressed=true]')?.focus({preventScroll:true})
    else if(innerWidth<=710)$('[data-browse="group"]')?.focus({preventScroll:true})
    else $('[data-section][aria-pressed=true]')?.focus({preventScroll:true})
  }

  dialog.addEventListener('input',e=>{
    pinnedFamily=null
    if(e.target.id==='query'){search=e.target.value;activeSearch=null;layout='auto';results();return}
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
    if(e.target.classList?.contains('results')&&lastResults.length&&!showShelves()&&viewMode!=='graph'){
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
