import {translatedHtml as th} from './dom.js'
import {catalogTerm} from '../i18n/catalogText.js'
import {locale,t as msg} from '../i18n/runtime.js'
import {categoryKeys,legacyCategory} from '../catalog/collection.js'
import {visualActions,visualActionsOf} from '../catalog/visualActions.js'
import {references,collectionThemes,techniques,techniqueKeys,cards,cardCount,playback,filters,sourceFor} from '../catalog/groups.js'
import {ARCHETYPE_LABELS,ARCHETYPES,ROLE_LABELS,ROLES,TYPE_LABELS,TYPES,facetsOf,legacyCategoryTaxonomy} from '../catalog/taxonomy.js'
import {category} from '../i18n/lang.js'
import {icon,engraving} from './icons.js'

const engravedSymbols=new Set(['sword','shield','drop','wand','portal','sun','bolt','fire'])
export const themeKinds=new Map(collectionThemes.map(([key,,kinds])=>[key,new Set(kinds)]))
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
  ['featured','Featured','film'],['new','New','plus'],['flags','Flags','flag'],['living-wonders','Living Wonders','star'],
  ['restored','Before & after','image'],
  ['collections','Themed series','wand'],['combined','Combinations','layers']
]
const legacyShortcuts=[
  ['bastion','Barriers','shield'],['volley','Projectiles','sword'],
  ['gates','Portals & rifts'],['blade','Blades & clashes'],
  ['fluids','Water','drop'],['fire','Fire','fire'],
  ['electric','Electricity','bolt'],['classic','Originals']
]
export const emblems=Object.fromEntries([...releases,...elementalPacks,...[['collections','','wand'],['combined','','layers'],['bastion','','shield'],['volley','','sword'],['fluids','','drop'],['fire','','fire'],['electric','','bolt']]].map(([key,,art])=>[key,art]))
const branchLabels=new Map([...quickLinks,...collectionsNav,...releases,...legacyShortcuts].map(([key,label])=>[key,label]))
const branches={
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
export const allFacetKeys=[...primaryAxes,...extraAxes]
const unique=items=>[...new Set(items)]
const byNumber=(a,b)=>a-b
const byLabel=(a,b)=>String(catalogTerm(a[1])).localeCompare(String(catalogTerm(b[1])),locale)

const archCounts=new Map()
function archetypeCount(key){
  if(!archCounts.size)for(const card of cards){
    const {archetype}=facetsOf(card)
    archCounts.set(archetype,(archCounts.get(archetype)||0)+1)
  }
  return archCounts.get(key)||0
}

export function catalogLocation(url=globalThis.location?.search){
  let search='',expanded=false
  const browse=filters()
  // Map legacy ?cat= URL parameter cleanly to orthogonal facets.
  if(url){
    const params=new URLSearchParams(url)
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
    const group=params.get('group')
    if(['responses','space','space-fields','space-weapons'].includes(group))browse.group=group
    if(params.get('q'))search=params.get('q')
  }
  return {browse,search,expanded}
}

export function setArchetype(browse,value){
  browse.archetype=value
  if(value!=='all'&&browse.type!=='all'){
    const hasMatch=sourceFor(browse.group).some(x=>{const t=facetsOf(x);return t.archetype===value&&t.type===browse.type})
    if(!hasMatch)browse.type='all'
  }
}

export function catalogLayout({btn,esc,groups,byKey,scope,rows,browse,expanded,order,viewMode,search,fav,recent,showShelves}){
  function dropdown(key,title,options){
    const value=key==='order'?order:browse[key]
    return '<select aria-label="'+esc(title)+'" data-browse="'+key+'"><option value="all">'+esc(title)+'</option>'+
      options.map(([k,label])=>'<option value="'+esc(k)+'" '+(String(value)===String(k)?'selected':'')+'>'+esc(catalogTerm(label))+'</option>').join('')+'</select>'
  }

  function navigation(fav,recent){
    const activeKey=scope?.parent?.key??scope?.key??(browse.archetype!=='all'&&browse.group==='all'?'arch~'+browse.archetype:browse.group)
    const sceneLink=btn('sceneEffects',icon('film')+`<span>${th('navigation.sceneEffects')}</span>`,msg('filters.browseEffectsFromScenes'),'sideItem')
    let menu='',selector=''
    const section=(title,rows,fold=false)=>{
      let buttons='',open=false
      selector+='<optgroup label="'+esc(title)+'">'
      for(const [key,source,symbol] of rows){
        const name=catalogTerm(source)
        const active=key===activeKey
        open||=active
        const n=byKey.get(key)?.count??(key.startsWith('arch~')?archetypeCount(key.slice(5)):cardCount(key,fav,recent))
        const marker=!symbol?'':engravedSymbols.has(symbol)?engraving(symbol):icon(symbol)
        const text=marker+'<span>'+esc(name)+'</span><small>'+n+'</small>'
        buttons+=btn('browse:'+key,text,name+' · '+msg('library.familyCount',{count:n},n),'sideItem','data-section="'+key+'" aria-pressed="'+active+'"')
        selector+='<option value="'+key+'" '+(active?'selected':'')+'>'+esc(name)+' · '+n+'</option>'
      }
      selector+='</optgroup>'
      if(fold)return '<details class="legacyNav"'+(open?' open':'')+'><summary>'+icon('chevron')+esc(title)+'</summary>'+buttons+'</details>'
      return buttons
    }
    menu+=section(msg('common.library'),quickLinks)+sceneLink
    menu+=`<p class="eyebrow">${th('filters.byUse')}</p>`+section(msg('filters.byUse'),groups.map(g=>[g.key,g.title,g.icon]))
    menu+=section(msg('filters.collections'),collectionsNav,true)
    menu+=section(msg('filters.effectPacks'),[...releases,...legacyShortcuts],true)
    menu+=section(msg('filters.byAppearance'),ARCHETYPES.map(k=>['arch~'+k,ARCHETYPE_LABELS[k],archetypeArt[k]]),true)
    return `<nav class="sections" aria-label="${th('filters.effectGroups')}">`+menu+'</nav>'+
      `<div class="familyPicker"><select aria-label="${th('filters.effectGroup')}" data-browse="group">`+selector+'</select>'+sceneLink+'</div>'
  }

  function groupTrail(){
    const parent=scope?.parent??scope
    const back=parent&&parent!==scope?parent.key:'all'
    const appearance=browse.group==='all'&&ARCHETYPE_LABELS[browse.archetype]
    const title=parent?.title??catalogTerm(appearance||branchLabels.get(browse.group)||browse.group)
    const atHome=!scope&&browse.group==='all'&&!appearance
    const trail=atHome?`<b>${th('library.allEffects')}</b>`:btn('browse:'+back,icon('left')+(back==='all'?msg('library.allEffects'):esc(parent.title)),`${msg('filters.backTo')} `+(back==='all'?msg('filters.allEffects'):parent.title),'libraryBack')+
      '<b>'+esc(scope?.title??title)+'</b>'
    const choices=parent?parent.children.filter(c=>c.count).map(c=>btn('browse:'+c.key,esc(c.title)+'<small>'+c.count+'</small>',
      c.title+' · '+msg('library.familyCount',{count:c.count},c.count),'useChoice','aria-pressed="'+(scope===c)+'"')).join(''):''
    return '<div class="libTrail">'+trail+'<span class="libInventory"></span></div>'+
      (choices?'<div class="useChoices" role="group" aria-label="'+th('library.subgroups',{group:parent.title})+'">'+choices+'</div>':'')
  }

  function searchLine(){
    const active=allFacetKeys.filter(k=>browse[k]!=='all').length+(order==='all'?0:1)
    const input='<label class="search">'+icon('search')+`<input autocomplete="off" type="search" class="inp" id="query" aria-label="${th('common.search')}" placeholder="${th('filters.searchByNameTagOrId')}" value="`+esc(search)+'"></label>'
    const isGraph=viewMode==='graph'
    return '<div class="searchrow">'+input+
      `<div class="libViews" role="group" aria-label="${th('filters.libraryView')}">`+
        btn('libView:list',msg('filters.list'),msg('filters.browseIndividualEffects'),'action','id="libListBtn" aria-pressed="'+!isGraph+'"')+
        btn('libView:graph',msg('filters.graph'),msg('filters.exploreFamiliesVariantsAndLayers'),'action','id="libViewBtn" aria-pressed="'+isGraph+'"')+
      '</div>'+
      btn('stills',icon('image')+th('library.stills'),msg('library.stills')+' (G)','action galleryOpener')+
      btn('filters',icon('grid')+`<span>${th('filters.filters')}</span><b class="facetCount">`+(active||'')+'</b>',msg('filters.filterAndSortEffects'),'action','aria-controls="libraryFilters" aria-expanded="'+expanded+'"')+
      btn('clearFilters',icon('restart'),msg('filters.clearFilters'),'action')+'</div>'
  }

  function axesBar(rows){
    const seenTypes=new Set(),seenRoles=new Set(),seenArch=new Set(),seenElems=new Set(),seenLevels=new Set(),seenScales=new Set()
    for(const e of rows){
      const t=facetsOf(e)
      if(browse.archetype==='all'||t.archetype===browse.archetype)seenTypes.add(t.type)
      seenRoles.add(t.role);seenArch.add(t.archetype);seenElems.add(t.element);seenLevels.add(t.level);seenScales.add(t.scale)
    }
    const levelOpts=[['effect',msg('common.effect')],['composition',msg('filters.composition')],['scene',msg('common.scene')]].filter(([k])=>seenLevels.has(k)||browse.level===k)
    const archOpts=ARCHETYPES.filter(k=>seenArch.has(k)||browse.archetype===k).map(k=>[k,ARCHETYPE_LABELS[k]])
    const typeOpts=TYPES.filter(k=>seenTypes.has(k)||browse.type===k).map(k=>[k,TYPE_LABELS[k]||k]).sort(byLabel)
    const roleOpts=ROLES.filter(k=>seenRoles.has(k)||browse.role===k).map(k=>[k,ROLE_LABELS[k]||k])
    const elemOpts=[...seenElems].map(k=>[k,k]).sort(byLabel)
    const scaleOpts=[['small',msg('filters.small')],['medium',msg('common.medium')],['epic',msg('filters.epic')]].filter(([k])=>seenScales.has(k)||browse.size===k)
    return `<div class="axisRow" aria-label="${th('filters.facetFilters')}">`+
      dropdown('level',msg('filters.allLevels'),levelOpts)+
      dropdown('archetype',msg('filters.allArchetypes'),archOpts)+
      dropdown('type',msg('filters.allTypes'),typeOpts)+
      dropdown('role',msg('filters.allRoles'),roleOpts)+
      dropdown('element',msg('filters.allElements'),elemOpts)+
      dropdown('size',msg('filters.allScales'),scaleOpts)+'</div>'
  }

  function facets(rows){
    const available=new Set()
    for(const e of rows)for(const tag of visualActionsOf(e))available.add(tag.action)
    const actions=visualActions.filter(([key])=>available.has(key)||key===browse.visual)
    const options=key=>unique(rows.map(e=>e[key]).filter(k=>k!=null))
    const cats=options('cat'),counts=options('count'),cols=unique(rows.map(e=>e.inspiration).filter(Boolean))
    const sorts=[['name',msg('filters.nameAZ')],['id',msg('filters.idNumber')],['short',msg('filters.shortestFirst')],['long',msg('filters.longestFirst')]]
    return '<div class="facetRow">'+
      (actions.length?dropdown('visual',msg('filters.visualAction'),actions):'')+
      (cols.length>1?dropdown('collection',msg('filters.allCollections'),cols.map(k=>[k,k]).sort(byLabel)):'')+
      (cats.length>1?dropdown('cat',msg('filters.legacyCategory'),cats.map(k=>[k,category(k)]).sort(byLabel)):'')+
      (counts.length?dropdown('count',msg('filters.missiles'),[['any',msg('filters.anyVolley')],...counts.sort(byNumber).map(n=>[n,'× '+n])]):'')+
      dropdown('cue',msg('filters.event'),cues)+
      dropdown('order',msg('filters.defaultOrder'),sorts)+'</div>'
  }

  function playbackLine(rows){
    const group=browse.group,sub=group==='collections'?references.slice().sort(byLabel):branches[group],inside=browse.series!=='all'
    const available=new Set(rows.map(playback))
    const options=modes.filter(([k])=>k==='all'?available.size>1:available.has(k))
    const tabs=options.map(([k,source])=>{
      const label=catalogTerm(source)
      if(options.length===1)return '<span class="onlyMode">'+icon(k==='loop'?'repeat':'play')+esc(label)+'</span>'
      return btn('life:'+k,esc(label),label,'seg','data-life="'+k+'"')
    }).join('')
    const family=catalogTerm(branchLabels.get(group)||group)
    const sublabel=group==='collections'?msg('filters.allSeries'):msg('library.allFamilies')
    const children=sub&&(group==='collections'?sub.map(([k,t])=>[k,t]):sub)
    return '<div class="flowRow">'+
      (inside?btn('series:all',icon('left')+esc(family),`${msg('filters.back')} `+family,'action branchBack'):'')+
      tabs+(group==='restored'?btn('stills:review',icon('image')+msg('library.beforeAndAfter'),msg('filters.compareVersions'),'action reviewOpener'):'')+(children?dropdown('series',sublabel,children):'')+
      (browse.series==='vault'?dropdown('influence',msg('filters.allSubgroups'),[['Relics & Seals',msg('filters.relicsSeals')],['Blade Arsenal',msg('filters.bladeArsenal')]]):'')+
      (browse.series==='vault'?btn('id:1209',msg('filters.arsenal124'),msg('filters.goldenArsenal'),'seg'):'')+'</div>'
  }

  function collectionControls(rows){
    if(browse.group!=='collections')return ''
    const inside=browse.series!=='all'
    const selectedKinds=themeKinds.get(browse.theme)
    const counts=new Map()
    for(const entry of rows){
      if(inside?entry.kind!==browse.series:browse.theme!=='all'&&!selectedKinds?.has(entry.kind))continue
      for(const key of techniqueKeys(entry))counts.set(key,(counts.get(key)||0)+1)
    }
    const options=techniques.filter(([key])=>counts.has(key)||key===browse.technique).map(([key,title])=>[key,catalogTerm(title)+' · '+(counts.get(key)||0)])
    const shelves=showShelves()
    return '<div class="inspirationControls">'+
      (inside?'':dropdown('theme',msg('filters.allThemes'),collectionThemes.map(([k,t])=>[k,t])))+
      dropdown('technique',msg('filters.allTechniques'),options)+
      (inside?'':btn('series:layout',icon(shelves?'layers':'grid')+(shelves?msg('common.effects'):msg('filters.series')),
        msg('filters.switchBetweenSeriesAndEffects'),'seg seriesSwitch'))+'</div>'
  }
  return '<div class="catalogWrap">'+navigation(fav,recent)+'<div class="catalogMain">'+
    searchLine()+'<div id="libraryFilters"'+(expanded?'':' hidden')+'>'+axesBar(rows)+facets(rows)+'</div>'+
    groupTrail()+playbackLine(rows)+collectionControls(rows)+
    `<div class="results" tabindex="0" aria-label="${th('common.effects')}"></div></div></div>`
}
