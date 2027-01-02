import {Vector3} from 'three'

// Leaf colours of the graveyard, as [shadow, body, light] on screen. They
// follow the meadow (jade sedge, silvery rushes) and the crimson of capes,
// seals and the evening sky.
const inks={
  jade:['#071519','#1a4640','#4f8263'],
  moss:['#0a1716','#294a33','#77894a'],
  teal:['#06141d','#17404c','#4a827f'],
  crimson:['#180b13','#4f1d29','#8b3f31'],
  plum:['#130e1d','#38243c','#6d4560']
}
export const names=Object.keys(inks)
const rgb=hex=>new Vector3(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255))
export const palettes=[0,1,2].map(k=>names.map(name=>rgb(inks[name][k])))
export const bark=rgb('#1d1a22'),lichen=rgb('#4b5757'),core=rgb('#c39a63')
// Colours of the fragments when a meteor breaks a tree.
export const flakes=names.map(name=>[1,2].map(k=>parseInt(inks[name][k].slice(1),16)))
