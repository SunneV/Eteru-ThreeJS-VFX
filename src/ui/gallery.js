import {listeners} from '../engine/listeners.js'
import {previous} from './reviewFrames.js'
import {byId,categoryKeyOf,idOfKey,legacyCategory,packKeyOf} from '../catalog/collection.js'
import {category,names,timecode} from '../i18n/lang.js'
import {icon} from './icons.js'
import {stills,loadBakedStills} from './frames.js'

// Stills are references, independent of the current lighting, seed and camera.
const leadKeys=[
  'electric:summit-thunderstorm','electric:vertical-lightning','siege:pike-wall','electric:conductor-chain',
  'current:heart-of-the-tide','aureole:golden-firmament','kiln:cinder-sphere','kiln:windblown-flame',
  'classic:demon-stride','classic:arrow-in-flight','elemental:moonlit-pool-source','rift:spatial-rift-andromeda',
  'classic:party-dome','blade:rock-splitter-iron','judgment:judgment-from-heaven','bolide:heart-of-the-asteroid',
  'siege:aegis-reversal','conflux:clash-of-tides','fracture:firmament-cleaver','bolide:vacuum-collapse',
  'judgment:aurora-splinters','conflux:well-of-two-suns','siege:golden-umbrella','conflux:volcanic-bloom',
  'siege:rose-pulsar','fracture:abyssal-gaze','vault:kings-prism','combinations:falcon-downpour',
  'tide:breaking-swell','spirit:seal-of-seven-shores','combinations:cliff-hail','vault:moon-of-dusk',
  'tide:throat-of-the-ocean','grimoire:shelter-in-the-snow','celestia:zenith-wings','combinations:siege-wedge',
  'bastion:vernal-lotus','bastion:broken-sky','volley:golden-arsenal-x9','classic:town-portal',
  'breath:rising-breaker','umbra:shadows-first-breath'
]
const recentPacks=new Set(['judgment','bolide','siege','conflux','fracture','aureole','current','kiln','electric','breaker'])
const allIds=()=>[...new Set([...leadKeys.map(idOfKey),...Object.keys(stills).map(Number)])].filter(id=>stills[id])
export function createGallery({dialog,btn,showModal,esc}){
  const events=listeners()
  let offset=0,sequence=[],family='all',part=50
  events.on(dialog,'input',e=>{
    if(e.target.id!=='curtainPosition')return
    part=Number(e.target.value)
    dialog.querySelector('.wipe')?.style.setProperty('--divide',part+'%')
  })
  events.on(dialog,'change',e=>{
    if(e.target.id!=='galleryFamily')return
    family=e.target.value
    gallery(false,family==='before')
    dialog.querySelector('#galleryFamily')?.focus()
  })
  const label=id=>names(byId.get(id))[0]
  const headline=()=>'3D stills'
  const description=()=>'3D still · Cinematic · Night'
  function gallery(back=false,review=false){
    if(!Object.keys(stills).length)loadBakedStills().then(()=>{if(dialog.classList.contains('gallery'))gallery(back,review)}).catch(()=>{})
    if(review)family='before'
    if(!back&&!review&&family==='before')family='all'
    sequence=allIds().filter(id=>family==='all'||(family==='before'?previous[id]:family==='past'?!recentPacks.has(packKeyOf(byId.get(id))):categoryKeyOf(byId.get(id))===family))
    const options=[['all','All families'],['before','Before and after'],...['relic-vault','electricity','light-vaults','water-choreography','living-fire','sky-judgments','meteors','sieges','elemental-clashes','dimensional-fractures'].map(k=>[k,category(legacyCategory(k))]),['past','More effects']]
    const picker='<select id="galleryFamily" aria-label="Family">'+options.map(([k,label])=>'<option value="'+k+'" '+(family===k?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>'
    const cards=sequence.map(id=>{
      const [t]=stills[id]
      return btn('still:'+id,'<img alt="" loading="lazy" decoding="async" data-picture="'+id+'"><b>'+esc(label(id))+'</b><small>#'+id+' · '+timecode(t)+'</small>',label(id),'frameTile')
    }).join('')
    const cat='Library'
    showModal('gallery',headline(),'film',
      '<div class="frameActions">'+btn('catalog',icon('left')+cat,cat,'action')+picker+'<span>'+description()+'</span></div><div class="frameGrid">'+cards+'</div>','',sequence.length)
    for(const image of dialog.querySelectorAll('img[data-picture]'))image.src=stills[image.dataset.picture][1]
    dialog.querySelector('.frameGrid').scrollTop=back?offset:0
  }
  function show(id){
    if(!stills[id]){
      if(!Object.keys(stills).length)loadBakedStills().then(()=>{if(stills[id])show(id)}).catch(()=>{})
      return
    }
    if(!sequence.length)sequence=allIds()
    const grid=dialog.querySelector('.frameGrid')
    if(grid)offset=grid.scrollTop
    const n=sequence.length,i=sequence.indexOf(id),[t,src]=stills[id]
    const open='Open effect',seek='Pause at '+timecode(t)
    const older=previous[id]
    const before='Before',after='After'
    const reveal=older?
      '<div class="wipe" style="--divide:'+part+'%"><img alt="'+after+'" src="'+src+'"><img class="past" alt="'+before+'" src="'+older+'">'+
      '<span>'+before+' · 12.3</span><span>'+after+' · 12.4</span><i></i>'+
      '<input type="range" min="0" max="100" step="1" value="'+part+'" id="curtainPosition" aria-label="Compare the original and revised frame"></div>':
      '<img alt="'+esc(label(id))+'" src="'+src+'">'
    const caption=older?'Drag to compare · Normal camera · Cinematic · Night':description()
    showModal('frameDetail','#'+id+' · '+label(id),'film',
      '<figure>'+reveal+'<figcaption>'+caption+' · '+timecode(t)+'</figcaption></figure>'+
      '<div class="frameActions">'+btn('stills:back',icon('grid'),headline(),'action')+
      btn('still:'+sequence[(i+n-1)%n],icon('left'),'Previous','action')+
      btn('still:'+sequence[(i+1)%n],icon('right'),'Next','action')+
      '<span>'+(i+1)+' / '+n+'</span>'+btn('seekStill:'+id,seek,seek,'action')+btn('id:'+id,icon('play')+open,open,'action green')+'</div>')
  }
  return {gallery,show,dispose:events.dispose}
}
