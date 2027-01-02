import {formatNumber,t} from '../i18n/runtime.js'
import {icon} from './icons.js'
import {escapeHtml as esc} from './dom.js'
import {categoryKeyOf} from '../catalog/collection.js'
import {artOfCategory} from './categoryArt.js'

// The combinations shelf keeps the generic gem on the summary card.
export const artFor=e=>categoryKeyOf(e)==='combinations'?'gem':artOfCategory(e)||'gem'
export const tools=()=>({info:['book',t('common.info'),t('navigation.effectInfo')],params:['sliders',t('common.tune'),t('common.parameters')],style:['wand',t('common.style')],colors:['palette',t('common.colors')],wind:['wind',t('common.wind')],camera:['camera',t('common.camera')],scene:['island',t('common.scene')],layers:['layers',t('common.layers')]})
export const btn=(a,html,tip,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+esc(a)+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" '+attrs+'>'+html+'</button>'
export const ib=(a,i,tip,cls='flat',attrs='')=>btn(a,icon(i),tip,cls,attrs)
export const split='<span class="line"></span>'
export const num=(n,d=2)=>formatNumber(Number(n),d)
export const pad=id=>String(id).padStart(3,'0')
export const tick=(key,val)=>key===val?icon('check'):''
export const pressed=x=>'aria-pressed="'+x+'"'
