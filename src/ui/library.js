import {controlsOf} from '../core/registry.js'
import {isStudy} from '../catalog/restored.js'
import {stills} from './frames.js'
import {durationFor} from '../catalog/collection.js'
import {references,collectionThemes,techniques,techniqueKeys,variations,filters,queryCards,cards,groupKey,isNew,sourceFor,cardCount,playback} from '../catalog/groups.js'
import {category,names,timecode,version} from '../i18n/lang.js'
import {icon,engraving} from './icons.js'
import {featured} from './featured.js'
import {previews} from './previews.js'

// Both navigation layouts use the same tree. Keep the underlying reference
// order intact for serialised projects, sorting only the visible list.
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
const nav=[
  ['Browse',[
    ['all','All','grid'],
    ['restored','Before & after','image'],['new','New','plus'],['featured','Featured','film'],
    ['favorites','Favorites','star'],['recent','Recent','restart']
  ]],
  ['Collections',[
    ['collections','Themed series','wand'],['combined','Combinations','layers'],
    ...releases
  ]],
  ['Combat & Defense',[
    ['bastion','Barriers','shield'],['volley','Projectiles','sword'],
    ['blade','Blades and clashes'],['encounters','Weapons and hits'],
    ['finishers','Finishers']
  ]],
  ['Magic & Space',[
    ['gates','Portals and rifts'],['empower','Empowerment'],
    ['aura','Status and auras'],['spells','Magic and healing'],
    ['classic','Originals']
  ]],
  ['Elements & World',[
    ['fluids','Water','drop'],['fire','Fire','fire'],['electric','Electricity','bolt'],
    ['cataclysm','Cataclysms'],['elemental','Elemental control'],
    ['tracks','Footprints'],['plumes','Smoke and eruptions'],
    ['weather','Weather and wind'],['elements','Elements']
  ]]
]
const emblems=Object.fromEntries([...releases,...elementalPacks,...[['collections','','wand'],['combined','','layers'],['bastion','','shield'],['volley','','sword'],['fluids','','drop'],['fire','','fire'],['electric','','bolt']]].map(([key,,art])=>[key,art]))
const branchLabels=new Map(nav.flatMap(([,rows])=>rows.map(([key,label])=>[key,label])))
const branches={
  collections,
  new:[...elementalPacks,...releases],
  bastion:[['bastion','Reactive shields'],['aureole','Light vaults'],['shield','Wards & armour']],
  fluids:[['current','Ribbons & vortices'],['breaker','Water impacts'],['tide','Ocean'],['waterBase','Fluids & spells']],
  fire:[['plasma','Spheres & plasma'],['hearth','Windblown flames'],['fireBase','Embers & lava']],
  electric:[['electric','Discharges'],['electricBase','Bolts & fields']],
  combined:[['volley','Shots and shields'],...releases.slice(2)]
}
const modes=[['all','All'],['loop','Loop'],['once','One-shot'],['still','Static']]
const cues=[
  ['any','With contact'],['multi','Multiple impacts'],['impact','Contact'],
  ['blast','Blast'],['wave','Wave crest'],['splash','Splash'],
  ['cut','Cut'],['quake','Ground impact']
]
const facetKeys=['cat','element','size','count','cue']
const unique=items=>[...new Set(items)]
const byNumber=(a,b)=>a-b
const byName=(a,b)=>a[1].localeCompare(b[1],'en')
const preview=e=>stills[e.id]?.[1]||previews[e.id]||featured[e.id]

export function createLibrary({dialog,btn,showModal,getCurrent,esc,artFor}){
  const collapsed=new Set()
  let lastResults=[],layout='auto'
  let search='',browse=filters(),expanded=false,order='all',shelfOffset=0,navOffset=0
  const $=q=>dialog.querySelector(q)

  function dropdown(key,title,options){
    const value=key==='order'?order:browse[key]
    return '<select aria-label="'+esc(title)+'" data-browse="'+key+'"><option value="all">'+esc(title)+'</option>'+
      options.map(([k,label])=>'<option value="'+esc(k)+'" '+(String(value)===String(k)?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>'
  }

  function navigation(fav,recent){
    const label='Families'
    let menu='',selector=''
    for(const [section,rows] of nav){
      if(menu)menu+='<p class="eyebrow">'+esc(section)+'</p>'
      selector+='<optgroup label="'+esc(section)+'">'
      for(const [key,title,symbol] of rows){
        const active=key===browse.group,n=cardCount(key,fav,recent)
        const marker=!symbol?'':key==='collections'||key==='combined'||emblems[key]?engraving(symbol):icon(symbol)
        const text=marker+'<span>'+esc(title)+'</span><small>'+n+'</small>'
        menu+=btn('browse:'+key,text,title,'sideItem','data-section="'+key+'" aria-pressed="'+active+'"')
        selector+='<option value="'+key+'" '+(active?'selected':'')+'>'+esc(title)+' · '+n+'</option>'
      }
      selector+='</optgroup>'
    }
    return '<nav class="sections" aria-label="'+label+'">'+menu+'</nav>'+
      '<label class="familyPicker">'+label+'<select data-browse="group">'+selector+'</select></label>'
  }

  function searchLine(){
    const active=facetKeys.filter(k=>browse[k]!=='all').length+(order==='all'?0:1)
    const input='<label class="search">'+icon('search')+'<input autocomplete="off" type="search" class="inp" id="query" aria-label="Search" placeholder="Name, theme or #ID" value="'+esc(search)+'"></label>'
    return '<div class="searchrow">'+input+
      btn('stills',icon('image')+'3D stills','3D stills (G)','action galleryOpener')+
      btn('filters',icon('grid')+'<span>Filters</span><b class="facetCount">'+(active||'')+'</b>','Filters','action','aria-expanded="'+expanded+'"')+
      btn('clearFilters',icon('restart'),'Clear filters','action')+'</div>'
  }

  function facets(rows){
    // Filter options reflect the current family. A group of 40 shots should
    // not ask for a category from another collection or a projectile count.
    const options=key=>unique(rows.map(e=>e[key]).filter(k=>k!=null))
    const cats=options('cat'),elements=options('element'),sizes=options('scaleTag'),counts=options('count')
    const sorts=[['name','Name A–Z'],['id','ID number'],['short','Shortest first'],['long','Longest first']]
    return '<div class="facetRow" '+(expanded?'':'hidden')+'>'+
      (cats.length>1?dropdown('cat','Category',cats.map(k=>[k,category(k)]).sort(byName)):'')+
      (elements.length>1?dropdown('element','Element',elements.map(k=>[k,k]).sort(byName)):'')+
      (sizes.length>1?dropdown('size','Scale',['small','medium','epic'].filter(k=>sizes.includes(k)).map(k=>[k,k])):'')+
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
      searchLine()+facets(rows)+playbackLine(rows)+collectionControls(rows)+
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
    return layout==='series'||layout==='auto'&&!search.trim()&&browse.mode==='all'&&order==='all'&&facetKeys.every(k=>browse[k]==='all')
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
        const info='<span class="entry"><b>'+esc(name)+'</b><small>'+esc(sub)+'</small></span>'
        return btn('series:'+kind,thumbnail(set.find(preview)||set[0])+info+'<strong>'+set.length+'</strong>',name+' · '+sub+' · '+set.length,'listRow shelf')
      }).join('')
      if(!shown)return ''
      return '<details class="seriesTheme" data-theme="'+key+'" '+(!collapsed.has(key)||browse.theme===key?'open':'')+'><summary>'+
        icon('chevron')+'<b>'+esc(title)+'</b><span>'+shown+'</span></summary><div>'+children+'</div></details>'
    })
    return rows.join('')
  }
  function card(e,state,fav,span){
    const [title,desc]=names(e),cluster=variations(e),many=cluster.length>1
    const short=many?title.split(' · ')[0].replace(/ ×\d+$/,''):title
    const stamp=isNew(e)?'<span class="fresh">NEW</span>':''
    const sub=e.shieldMode==='still'?'Static':e.loop?'Loop':'One-shot'
    const variants=controlsOf(e).count?'1–24 shots':many?cluster.length+' var.':''
    const impact=Number.isFinite(e.cine?.hit)&&(!isStudy(e)||e.contacts?.length)?'<span class="cueAt">'+icon('focus')+'Impact '+timecode(span*e.cine.hit)+'</span>':''
    const parent=e.influence||category(e.cat)
    const meta='<span class="entryKicker">#'+e.id+'<span>· '+esc(parent)+'</span>'+stamp+(fav.has(e.id)?icon('star',true):'')+'</span>'
    const hues='<span class="hues">'+e.colors.map(x=>'<i style="background:'+x+'"></i>').join('')+'</span>'
    const time='<span class="dataLine">'+icon(e.loop?'repeat':'play')+sub+' · '+timecode(span)+(variants?' · '+variants:'')+impact+hues+'</span>'
    const entry='<span class="entry">'+meta+'<b>'+esc(short)+'</b><span class="small brief">'+esc(desc)+'</span>'+time+'</span>'
    return btn('id:'+e.id,thumbnail(e)+entry,title+' · '+desc,'listRow'+(groupKey(e)===groupKey(state)?' current':''))
  }
  function results(){
    const view=$('.results'),{state,fav,recent}=getCurrent()
    dialog.querySelectorAll('[data-life]').forEach(b=>{
      const active=b.dataset.life===browse.mode
      b.classList.toggle('active',active)
      b.setAttribute('aria-pressed',String(active))
    })
    const matching=queryCards(browse,search,fav,recent,state.style)
    const n=facetKeys.filter(k=>browse[k]!=='all').length+(order==='all'?0:1)
    $('.facetCount').textContent=n?String(n):''
    $('.count').textContent=matching.length+' / '+cards.length
    view.innerHTML='';view.scrollTop=0;view.onscroll=null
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
      for(const row of view.querySelectorAll('details[data-theme]')){
        row.ontoggle=()=>{if(row.open)collapsed.delete(row.dataset.theme);else collapsed.add(row.dataset.theme)}
      }
      view.scrollTop=shelfOffset
      view.onscroll=()=>{shelfOffset=view.scrollTop}
      return
    }
    let next=0
    function page(){
      const batch=matching.slice(next,next+32)
      view.insertAdjacentHTML('beforeend',batch.map(e=>card(e,state,fav,span(e))).join(''))
      next+=batch.length
    }
    page()
    view.onscroll=()=>{if(next<matching.length&&view.scrollHeight-view.scrollTop-view.clientHeight<280)page()}
    if(!next)view.innerHTML='<div class="empty"><p>No matching effects.</p><br>'+btn('clearFilters','Clear filters','Clear filters','action')+'</div>'
  }
  function action(a,k){
    if(a==='life'){browse.mode=k;results();return}
    if(a==='filters'){expanded=!expanded;$('.facetRow').hidden=!expanded;dialog.querySelector('[data-act="filters"]').setAttribute('aria-expanded',String(expanded));return}
    if(a==='browse'||a==='clearFilters'){
      browse=filters();search='';order='all';shelfOffset=0
      layout='auto';collapsed.clear()
      if(a==='browse')browse.group=k
      else expanded=false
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
    else if(key){browse[key]=value;results()}
  })
  return {catalog,action,currentResults:()=>lastResults.slice()}
}
