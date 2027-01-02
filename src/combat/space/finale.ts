import {classes} from './classes.js'
import {sat} from '../math.js'

// Every style of ship dies in its own way: the colour of its fire, the
// light of its core, how much soot it leaves and into how many pieces.
const manners={
  steel:{fire:'#ff6a1a',hot:'#ffd9a0',core:'#cfe4ff',ring:'#ffb27a',ash:'#3a3432',soot:.85,pieces:3},
  solar:{fire:'#ffb03a',hot:'#fff0c8',core:'#fff3d2',ring:'#ffdf94',ash:'#6e6252',soot:.45,pieces:3},
  forge:{fire:'#ff4a08',hot:'#ffb45c',core:'#ffd0a0',ring:'#ff7a2c',ash:'#1b1513',soot:1.25,pieces:2},
  living:{fire:'#d92cc0',hot:'#c8ff9a',core:'#d8ffb8',ring:'#b04cff',ash:'#2a1236',soot:.7,pieces:3},
  prism:{fire:'#46b8ff',hot:'#ffd6f6',core:'#f2e6ff',ring:'#ff8ae0',ash:'#26344e',soot:.12,pieces:3}
}
export const mannerOf=key=>manners[classes[key].style]??manners.steel

// A fighter is gone in a blink. A capital ship first burns from the wound
// to the stern, holds its breath and only then releases the reactor.
export const isCapital=key=>classes[key].mass>1.05
export const breath=.36
export const collapse=key=>{
  const {mass}=classes[key]
  return isCapital(key)?1.06+.2*Math.min(4.2,mass):.2+.13*mass
}
export const aftermath=key=>isCapital(key)?3.25+.22*classes[key].mass:0
export const girth=key=>Math.max(...classes[key].radii)

// Longest axis of the hull. A tower breaks across its height.
export function spineOf(key){
  const r=classes[key].radii,long=r.indexOf(Math.max(...r))
  return [0,1,2].map(i=>i===long?1:0)
}

export const hush=age=>age<-breath||age>=0?0:sat((age+breath)/.13)
export const release=age=>age<0?0:Math.exp(-7.4*age)
