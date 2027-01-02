import {translatedHtml as th} from './dom.js'
import {formatNumber,t as msg} from '../i18n/runtime.js'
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
  let offset=0,sequence=[],family='all',part=50,current=null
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
  const headline=()=>msg('library.stills')
  const description=()=>msg('library.text3dStillCinematicNight')
  const moment=id=>'#'+id+' · '+timecode(stills[id][0])
  const families=():[string,string][]=>[['all',msg('library.allFamilies')],['before',msg('library.beforeAndAfter')],...['relic-vault','electricity','light-vaults','water-choreography','living-fire','sky-judgments','meteors','sieges','elemental-clashes','dimensional-fractures'].map((k):[string,string]=>[k,category(legacyCategory(k))]),['past',msg('library.moreEffects')]]
  function gallery(back=false,review=false){
    if(!Object.keys(stills).length)loadBakedStills().then(()=>{if(dialog.classList.contains('gallery'))gallery(back,review)}).catch(()=>{})
    current=null
    if(review)family='before'
    if(!back&&!review&&family==='before')family='all'
    sequence=allIds().filter(id=>family==='all'||(family==='before'?previous[id]:family==='past'?!recentPacks.has(packKeyOf(byId.get(id))):categoryKeyOf(byId.get(id))===family))
    const picker=`<select id="galleryFamily" aria-label="${th('library.family')}">`+
      families().map(([k,name])=>'<option value="'+k+'" '+(family===k?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select>'
    const cards=sequence.map(id=>btn('still:'+id,
      '<img alt="" loading="lazy" decoding="async" data-picture="'+id+'"><b>'+esc(label(id))+'</b><small>'+esc(moment(id))+'</small>',
      label(id),'frameTile')).join('')
    const cat=msg('common.library')
    showModal('gallery',headline(),'film',
      '<div class="frameActions">'+btn('catalog',icon('left')+'<b>'+esc(cat)+'</b>',cat,'action')+picker+
      '<span>'+esc(description())+'</span></div><div class="frameGrid">'+cards+'</div>','',formatNumber(sequence.length,0))
    for(const image of dialog.querySelectorAll('img[data-picture]'))image.src=stills[image.dataset.picture][1]
    dialog.querySelector('.frameGrid').scrollTop=back?offset:0
  }
  function detailLabels(id){
    const time=timecode(stills[id][0])
    return {
      title:'#'+id+' · '+label(id),open:msg('library.openEffect'),seek:msg('extraReview.pauseAt',{time}),
      before:msg('library.before'),after:msg('library.after'),
      caption:(previous[id]?msg('library.dragToCompareNormalCameraCinematicNight'):description())+' · '+time
    }
  }
  function show(id){
    if(!stills[id]){
      if(!Object.keys(stills).length)loadBakedStills().then(()=>{if(stills[id])show(id)}).catch(()=>{})
      return
    }
    if(!sequence.length)sequence=allIds()
    const grid=dialog.querySelector('.frameGrid')
    if(grid)offset=grid.scrollTop
    current=id
    const n=sequence.length,i=sequence.indexOf(id),src=stills[id][1]
    const {open,seek,before,after,caption,title}=detailLabels(id)
    const older=previous[id]
    const reveal=older?
      '<div class="wipe" style="--divide:'+part+'%"><img alt="'+esc(after)+'" src="'+esc(src)+'"><img class="past" alt="'+esc(before)+'" src="'+esc(older)+'">'+
      '<span>'+esc(before)+' · 12.3</span><span>'+esc(after)+' · 12.4</span><i></i>'+
      '<input type="range" min="0" max="100" step="1" value="'+part+`" id="curtainPosition" aria-label="${th('library.compareTheOriginalAndRevisedFrame')}"></div>`:
      '<img alt="'+esc(label(id))+'" src="'+esc(src)+'">'
    showModal('frameDetail',title,'film',
      '<figure>'+reveal+'<figcaption>'+esc(caption)+'</figcaption></figure>'+
      '<div class="frameActions">'+btn('stills:back',icon('grid'),headline(),'action')+
      btn('still:'+sequence[(i+n-1)%n],icon('left'),msg('library.previous'),'action','data-previous')+
      btn('still:'+sequence[(i+1)%n],icon('right'),msg('library.next'),'action','data-next')+
      '<span>'+(i+1)+' / '+n+'</span>'+btn('seekStill:'+id,'<b>'+esc(seek)+'</b>',seek,'action')+
      btn('id:'+id,icon('play')+'<b>'+esc(open)+'</b>',open,'action green')+'</div>')
  }
  const find=selector=>dialog.querySelector(selector)
  function relabel(button,text){
    button.title=text
    button.setAttribute('aria-label',text)
    const caption=button.querySelector('b')
    if(caption)caption.textContent=text
  }
  function localize(){
    const heading=find('#modalName')
    const picker=find('#galleryFamily')
    if(picker){
      if(heading){
        const version=heading.querySelector('.version')
        heading.textContent=headline()
        if(version){
          version.textContent=formatNumber(sequence.length,0)
          heading.append(' ',version)
        }
      }
      relabel(find('.frameActions [data-act="catalog"]'),msg('common.library'))
      picker.setAttribute('aria-label',msg('library.family'))
      const labels=new Map(families())
      for(const option of picker.querySelectorAll('option'))option.textContent=labels.get(option.value)
      find('.frameActions > span').textContent=description()
      for(const image of dialog.querySelectorAll('img[data-picture]')){
        image.parentElement.querySelector('small').textContent=moment(image.dataset.picture)
      }
      return
    }
    if(!current||!find('.frameActions'))return
    const {open,seek,before,after,caption,title}=detailLabels(current)
    if(heading)heading.textContent=title
    find('figcaption').textContent=caption
    if(previous[current]){
      const [old,updated]=dialog.querySelectorAll('.wipe span')
      old.textContent=before+' · 12.3'
      updated.textContent=after+' · 12.4'
      find('.wipe img').alt=after
      find('.wipe img.past').alt=before
      find('#curtainPosition').setAttribute('aria-label',msg('library.compareTheOriginalAndRevisedFrame'))
    }
    relabel(find('[data-act="stills:back"]'),headline())
    relabel(find('[data-previous]'),msg('library.previous'))
    relabel(find('[data-next]'),msg('library.next'))
    relabel(find('[data-act="seekStill:'+current+'"]'),seek)
    relabel(find('[data-act="id:'+current+'"]'),open)
  }
  return {gallery,show,localize,dispose:events.dispose}
}
