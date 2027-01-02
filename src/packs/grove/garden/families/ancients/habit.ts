import {mix,out,wood} from './grove.js'

// Growth habit is expressed in the path itself. An asymmetric crown still
// has to be carried by a branch when viewed from behind or from below.
export function reach(s,i){
  if(s.wave)return [1.32,.82,1.12,.93,1.15,.96][i]
  if(s.spire)return [.84,1.23,.94,1.13,.91,1.07][i]
  if(s.storm)return [1.13,.78,.9,1.24,.92,1.08][i]
  if(s.aurora)return 1+.17*Math.sin(i*2.71)
  if(s.gate)return [1.24,.79,1.09,.92,1.17,.71][i]
  if(s.helix)return 1.21-.071*i
  return 1+.17*Math.sin(i*2.13)+.074*Math.cos(i*.91)
}

export function lift(s,i){
  if(s.wave)return [-.172,.22,-.13,.078,-.196,.036][i]
  if(s.spire)return [.023,-.235,.05,.101,-.162,-.081][i]
  if(s.storm)return [.06,-.19,.12,-.16,.206,.11][i]
  if(s.aurora)return .18*Math.cos(2.13*i)
  if(s.gate)return [-.16,.24,-.18,.011,-.132,.193][i]
  if(s.helix)return -.097+.04*Math.sin(i*3)
  return .164*Math.sin(i*1.83-.85)
}

// Split the apparent horizon of a shelf. A narrow, upward-growing inner
// shoot supports the part of the crown seen between two old boughs.
export function tier(g,s,p,a,r,shade,main?){
  const spread=s.wave?1.31:s.aurora?1.32:s.spire?.91:1.04
  const depth=s.spire?1.04:s.aurora?.44:s.wave?.52:s.draped?.62:.70
  const yaw=g.spread(.34),lean=g.spread(.27)+(main?.17:0)
  const length=r*g.between(.86,1.15)
  const height=r*depth*g.between(.76,1.18)
  const shape=[length*spread,height,r*g.between(.68,.92)]
  const rust=s.aurora&&shade<-.057
  const pigment=rust?'#bf601b':s.helix&&shade<-.05?'#9d2a12':undefined
  const crest=s.spire&&!main?.22+.19*Math.sin(3.28*a+yaw):0
  g.cloud(p,shape,{turn:-a+yaw,tilt:lean+.47*crest,density:main?1.13:.91,
    shade:shade+g.spread(.063),color:pigment,openCore:!main,flex:g.between(.29,.50)+crest})
}

// A secondary limb breaks from an elbow rather than the edge of a lobe.
// It carries two separate tufts with a fork between them in the shade.
export function elbow(g,s,pole,a,i,r){
  const sign=i%2?-1:1,angle=a+sign*(s.wave?1.31:1.04)
  const p=pole[7],span=s.wave?10.4:s.spire?6:8
  const shoulder=out(p,angle,.29*span,.3,-1.27*sign)
  const bend=out(shoulder,angle,.48*span,s.spire?2.16:-1.12,-.36*sign)
  const wrist=out(bend,a,.51*span,s.wave?-.76:.54,1.67*sign)
  const bud=out(wrist,a+.37*sign,.38*span,g.between(1.43,3.54))
  wood(g,[p,shoulder,bend,wrist,bud],[.94,.76,.53,.42,.18],{flex:.19})
  const spur=out(bend,angle,.56*span,g.between(1.42,3.97),.66)
  wood(g,[bend,out(mix(bend,spur,.49),angle,.42,-.45),spur],[.45,.31,.06],{flex:.41})
  tier(g,s,bud,a,r*.54,-.14,false)
  tier(g,s,spur,angle,r*.38,-.07,false)
}

// Split limbs retain strips of dry wood. Secondary spurs point along the
// torn fibres and follow the final turn of the surviving shoulder.
export function snag(g,p,a,h,r){
  const elbow=out(p,a,.29*h,.29*h,.64)
  const top=out(elbow,a,.30*h,.37*h,-.07*h)
  const breakAt=out(top,a,.22*h,.46*h,.08*h)
  wood(g,[p,elbow,top,breakAt],[r,r*.83,r*.65,r*.40],{bark:'dark',flex:.15})
  for(const sign of [-1,1]){
    const torn=out(top,a,.21*h,.42*h,sign*r*.34)
    const tip=out(torn,a,.063*h,g.between(.09,.24)*h,-sign*.57*r)
    wood(g,[top,torn,tip],[.28*r,.22*r,.02],{bark:sign>0?'dark':'root',flex:.17})
  }
  const split=out(elbow,a+1.23,.31*h,.16*h)
  const spur=out(split,a+1.41,.14*h,.22*h)
  wood(g,[elbow,split,spur],[.41*r,.27*r,.044],{bark:'dark',flex:.38})
}

// Flattened buttresses fork into the ridges of the trunk. As the main
// stem twists these folds slowly cross one another above the ground.
export function flute(g,s,i,pole,a,r){
  const sign=i%2?1:-1
  const [foot,base,neck,hip,collar]=pole
  const knuckle=out(neck,a,2.14*r,-1.36,.62*sign)
  const knee=out(base,a,2.03*r,.76,1.62*sign)
  const heel=out(foot,a,2.89*r,1.12,2.26*sign)
  const lip=out(heel,a,3.23,-1.36,1.78*sign)
  const swell=out(hip,a+s.twist*.76,1.81*r,.13,-.28*sign)
  wood(g,[collar,swell,knuckle,knee,heel,lip],
    [.24,.49,.59,.78,.62,.03].map(x=>r*x),{bark:'root',flex:0})
  if(i%2===0){
    const crook=out(knee,a,1.33,-1.24,2.25*sign)
    const end=out(heel,a,1.6,-1.36,3.78*sign)
    wood(g,[knee,crook,end],[.37*r,.25*r,.026],{bark:'root',flex:0})
  }
}
