import {smooth} from '../../src/shared/meadow/motion.js'
import {wingView} from './wing-view.js'
import {pages} from './orders.js'

// Each arc is relative to the tracked macro target. No extra scene or
// simulation. The same transform frames both loads and survives a seek.
// Signed azimuth at approach and release, distance at closest approach.
const arcs={
  mantis:[-.201,.189,.841],leafinsect:[.317,-.271,.759],
  webspinner:[.283,-.346,.761],glowworm:[-.193,.157,.858],
  termite:[.288,-.229,.849],mayfly:[-.221,.155,.926],
  hawkmoth:[.184,-.251,.748],spoonwing:[.179,-.329,.83],
  earwig:[.178,-.253,.941],leafcutter:[-.269,.183,.842],
  scarab:[.336,-.222,.826],molecricket:[-.171,.122,.809],
  strider:[.228,-.293,.945],snowflea:[-.153,.224,.892],
  caddisfly:[-.306,.222,.741],stonefly:[.178,-.249,.84]
}

export function detailView(record,plan,loads,cinema,closeUp){
  const focus=pages[record.form]?.focus
  if(!focus)return wingView(record,plan,loads)
  const {at}=focus,[from,to,scale]=arcs[record.form]
  function frame(t){
    const base=cinema(t)
    closeUp(t,base)
    const {eye,aim}=base
    const u=t-at
    const strength=smooth(-1.06,0,u)*(1-smooth(1.51,2.88,u))
    const turn=from+(to-from)*smooth(-.384,2.007,u)
    const angle=plan.direction*strength*turn
    const k=1+(scale-1)*strength
    const c=Math.cos(angle)*k,s=Math.sin(angle)*k
    const x=eye[0]-aim[0],z=eye[2]-aim[2]
    eye[0]=aim[0]+c*x+s*z
    eye[1]=aim[1]+(eye[1]-aim[1])*k
    eye[2]=aim[2]+c*z-s*x
    return base
  }
  return {at,frame}
}
