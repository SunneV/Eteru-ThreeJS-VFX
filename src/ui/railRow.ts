import {catalogTerm} from '../i18n/catalogText.js'
import {formatNumber,t} from '../i18n/runtime.js'
import {presetSummary} from './presetSummary.js'
import {artOfCategory} from './categoryArt.js'
import {equipmentFor,EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {equipmentIcon} from './equipment.js'
import {actionProfile} from '../catalog/actions.js'
import {attachThumb,stillFor} from './thumbs.js'
import {engraving} from './icons.js'
import {hexColor} from './dom.js'

export const rowHeight=48

export function mountRailItem(spacer,{index:i,entry:e,isFav,state,total,weapon,icon,esc}){
  const node:HTMLDivElement & {_detachThumb?:()=>void}=document.createElement('div')
  node.className='railItem';node.id='rail-row-'+i
  node.dataset.railId=e.id
  node.dataset.favorite=isFav?'1':'0'
  node.setAttribute('role','option')
  node.setAttribute('aria-posinset',i+1)
  node.setAttribute('aria-setsize',total)
  node.style.top=(i*rowHeight)+'px'
  const current=e.id===state.id?state:e
  const {title,desc,tax,type,count,variants:n}=presetSummary(e,current)
  const name=count?title.replace(/\s*×\d+$/,'')+' ×'+current.count:title
  const label=type==='loop'?t('navigation.loop'):type==='still'?t('navigation.static'):t('navigation.oneShot')
  const duration=current.duration/((current.energy||1)*(current.rate||1))
  const timing=type==='still'?label:t('common.timeSeconds',{time:formatNumber(duration,1,1)})
  const profile=actionProfile(e),gear=equipmentFor(e,profile)
  const group=catalogTerm(profile.label)+' · '+(n>1?t('library.variantCount',{count:n},n):catalogTerm(tax.element))
  const open=esc(t('library.openCreative',{id:e.id}))
  const tryAction=(key,svg,label)=>'<button type="button" class="railQuickUse" data-act="tryFx:'+e.id+':'+esc(key)+
    '" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+svg+'</button>'
  const image=stillFor(e)
  const preview=image?'<img loading="lazy" decoding="async" alt="">':engraving(artOfCategory(e)||'gem')
  node.title='#'+e.id+' · '+name+' · '+label+'\n'+group+'\n'+desc
  node.setAttribute('aria-label','#'+e.id+' '+name+', '+label+(type==='still'?'':', '+timing))
  node.innerHTML='<span class="railPic">'+preview+'</span><span class="railCaption"><b>'+esc(name)+'</b>'+
    '<small><span>#'+e.id+'</span><span>'+esc(group)+'</span></small></span>'+
    tryAction('off',isFav?icon('star',true):icon('play'),`${t('library.justVfx')} `+timing)+
    '<button type="button" class="railQuickUse" data-act="openCreative:'+e.id+'" title="'+open+'" aria-label="'+open+'">'+icon('wand')+'</button>'+
    (profile.action==='duel'?'':tryAction((weapon||gear.recommended),equipmentIcon((weapon||gear.recommended)),catalogTerm(profile.label)+' · '+catalogTerm(EQUIPMENT_LABELS[weapon||gear.recommended])))
  if(image)node.querySelector('img').src=image
  else{
    node.style.setProperty('--railBase',hexColor(e.colors[0]))
    node.style.setProperty('--railMid',hexColor(e.colors[1]))
    node.style.setProperty('--railTip',hexColor(e.colors[2]))
  }
  spacer.appendChild(node)
  if(!image)node._detachThumb=attachThumb(node.querySelector('.railPic'),e,state)
  return node
}
