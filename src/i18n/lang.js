import {categories} from '../catalog/collection.js'

export const lang='en'
export function setLanguage(){
  document.documentElement.lang='en'
  document.title='Eteru-ThreeJS-VFX · 2026.12.1'
}
export const tr=(en)=>en
export const names=e=>[e.short,e.name]
export const category=i=>categories[i]
export const timecode=v=>Math.max(0,v).toFixed(2)+' s'
export function translate(){}
