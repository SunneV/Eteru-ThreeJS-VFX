import {renderIcon as icon} from './icons.js'

// Reserve the tallest description at the current width and font size.
export function caption(list,selected,key){
  return '<p class="svCaption">'+list.map(item=>
    `<span aria-hidden="${item.id!==selected}">${item[key]}</span>`).join('')+'</p>'
}

export const money=n=>'<span class="svMoney">'+icon('coins')+' '+n.toLocaleString('en-US')+'</span>'
export const heading=(label,title)=>`<small class="svTag">${label}</small><h2>${title}</h2>`
export const button=(id,label,style='',off=false)=>`<button data-do="${id}" class="${style}" ${off?'disabled':''}>${label}</button>`
export const stat=(key,value)=>`<span>${key} <b>${value}</b></span>`
export const unlock=(save,hero)=>button('buy/'+hero.id,'Unlock '+money(hero.price),'svPrimary',save.coins<hero.price)
