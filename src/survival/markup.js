import {escapeHtml as esc} from '../ui/dom.js'
import {formatNumber,t} from '../i18n/runtime.js'
import {renderIcon as icon} from './icons.js'

// Measure translated alternatives in one grid cell. Only the selected
// value is text, so selection, speech and copying all return the same label.
export function caption(list,selected,key,translate=x=>x,tag='p'){
  const entries=list.map(item=>{
    const value=esc(translate(item[key]))
    return item.id===selected?`<span>${value}</span>`:`<span aria-hidden="true" data-reserve="${value}"></span>`
  })
  return `<${tag} class="svCaption">${entries.join('')}</${tag}>`
}

export const money=n=>'<span class="svMoney">'+icon('coins')+' '+formatNumber(n)+'</span>'
export const heading=(label,title)=>`<small class="svTag">${label}</small><h2>${title}</h2>`
export const button=(id,label,style='',off=false)=>`<button data-do="${id}" class="${style}" ${off?'disabled':''}>${label}</button>`
export const stat=(key,value)=>`<span>${key} <b>${value}</b></span>`
export const unlock=(save,hero)=>button('buy/'+hero.id,t('survival.unlock',{price:money(hero.price)}),'svPrimary',save.coins<hero.price)
