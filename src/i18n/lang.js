import {categories} from '../catalog/collection.js'

export const lang='en'
export const version='2026.12.10'
export function setLanguage(){
  document.documentElement.lang='en'
  document.title='Eteru-ThreeJS-VFX · '+version
}
export const tr=(en)=>en
export const names=e=>[e.short,e.name]
export const category=i=>categories[i]
export const timecode=v=>Math.max(0,v).toFixed(2)+' s'
export function translate(){}
