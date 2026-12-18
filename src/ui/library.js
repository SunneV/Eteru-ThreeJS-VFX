import {controlsOf} from '../core/registry.js'
import {isStudy} from '../catalog/restored.js'
import {byId,categoryKeyOf,categoryKeys,durationFor,legacyCategory} from '../catalog/collection.js'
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

export function createLibrary({dialog,btn,showModal,getCurrent,esc,artFor}){
  const collapsed=new Set()
  let lastResults=[],layout='auto',pool=[],shelfDetaches=[],activeIdx=-1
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
    return '<div class="searchrow">'+input+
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
    const variants=controlsOf(e).count?'1–24 shots':many?cluster.length+' var.':''
    const impact=Number.isFinite(e.cine?.hit)&&(!isStudy(e)||e.contacts?.length)?'<span class="cueAt">'+icon('focus')+'Impact '+timecode(span*e.cine.hit)+'</span>':''
    const parent=e.influence||t.collection
    const meta='<span class="entryKicker">#'+e.id+'<span>· '+esc(parent)+'</span>'+stamp+(fav.has(e.id)?icon('star',true):'')+'</span>'
    const hues='<span class="hues">'+e.colors.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span>'
    const time='<span class="dataLine">'+icon(e.loop?'repeat':'play')+esc(t.summary)+(variants?' · '+variants:'')+impact+hues+'</span>'
    const entry='<span class="entry">'+meta+'<b>'+esc(short)+'</b><span class="small brief">'+esc(desc)+'</span>'+time+'</span>'
    return {html:thumbnail(e)+entry,tip:title+' · '+desc+' · '+t.summary}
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
    const toggle=$('.seriesSwitch')
    if(toggle){
      toggle.hidden=!matching.length||/^#?\d+$/.test(search.trim())
      toggle.innerHTML=icon(shelves?'layers':'grid')+(shelves?'Effects':'Series')
    }
    view.classList.toggle('shelves',shelves)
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

  function action(a,k){
    if(a==='life'){browse.mode=k;results();return}
    if(a==='filters'){expanded=!expanded;$('.facetRow').hidden=!expanded;dialog.querySelector('[data-act="filters"]').setAttribute('aria-expanded',String(expanded));return}
    if(a==='browse'||a==='clearFilters'){
      browse=filters();search='';order='all';shelfOffset=0
      layout='auto';collapsed.clear()
      if(a==='browse'){
        if(k.startsWith('arch~'))browse.archetype=k.slice(5)
        else browse.group=k
      }else expanded=false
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

  return {catalog,action,refresh,currentResults:()=>lastResults.slice()}
}
