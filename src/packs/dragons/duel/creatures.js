import {Group,Quaternion,Vector3} from 'three'
import {birdFigure,birdFigureOf,birdPathOf,quillsOf,wingsOf} from '../../../core/formKit/index.js'
import {gritTile} from '../../../core/matter/grit.js'
import {dragonBody} from '../body.js'
import {HZ} from '../flight.js'
import {lightUniforms} from '../light.js'
import {dragonTrail} from '../trail.js'
import {dragonWings} from '../wings.js'
import {strokeSum} from '../../../core/formKit/birdWings.js'
import {BIRD_MAPS,DRAGON_FROM,bakeBird,bakeDragon,birdAt,birdFaces,birdStrokes,dragonStrokes,poised} from './flights.js'
import {DUEL,eased,struck} from './score.js'

// The two that are called: the phoenix and the storm dragon as they are in
// their own summonings, with the flights and the acting of the duel.
const {bird,dragon,stops,cries,charges,passes,misses,above,falls,locks,parts,draws,spits,widens,bursts,climbs,folds,blacks,hits,take}=DUEL
const turned=new Quaternion()
const f=x=>x.toFixed(2),never=900,SIZE=1.2
// Moments the figure of the bird asks for. It grows its feathers while it tears
// itself out of the fire.
const marks={take,lands:.01,rises:15.55,opens:15.7,soars:never,stops:never,bursts:widens,shows:never,cries,leaves:blacks-.4,hits,reborn:never}
// The light behind it while it burns with all it has, and how it strains.
const lit=`smoothstep(${f(draws)},${f(spits)},T)*(1.-smoothstep(${f(bursts)},${f(bursts+.4)},T))`
const acts={looks:'float looksAt(float T){return bodyAt(T,3).w;}',
  strain:`float diveAt(float T){return max(smoothstep(${f(falls)},${f(falls+.3)},T)*(1.-smoothstep(${f(locks)},${f(locks+.3)},T)),max(.8*smoothstep(${f(spits)},${f(spits+.2)},T)*(1.-smoothstep(${f(bursts)},${f(bursts+.3)},T)),smoothstep(${f(blacks)},${f(blacks+.3)},T)));}`,
  sunlit:`float sunlit(float T){return .8*${lit};}`}
const figure=birdFigureOf(marks,{way:birdPathOf(marks,BIRD_MAPS,true),beats:birdStrokes.length,acts})
export function duelBird(group,{plan,uniforms,detail}){
  const {roll}=plan,form={roll,count:3,layout:plan.seed%3,shape:roll.int(0,2),tails:roll.int(6,9),size:1},wings=wingsOf(form),{vane,slims,pairs,reach}=wings
  const flight=bakeBird({pairs,reach,size:SIZE}),at=s=>s/take,root=new Group()
  root.name='Phoenix of the duel';group.add(root)
  const own={...uniforms,uGrit:{value:gritTile()},lively:{value:.6},pace:{value:4},slender:{value:slims[0]},second:{value:take},torn:{value:vane.torn*.8},point:{value:vane.point},heading:{value:1},prey:{value:new Vector3()},tall:{value:SIZE},grow:{value:0},
    strokes:{value:birdStrokes.map(([a,b,c])=>new Vector3(at(a),at(b),c))},bodyMap:{value:flight.bodyMap},wingMap:{value:flight.wingMap}}
  birdFigure(root,{figure,roll,uniforms:own,detail,quills:quillsOf(form,wings,detail.level).filter(([seat])=>seat[2]<7.5),tails:form.tails})
  const q=new Vector3()
  return {group:root,
    tick(T){root.visible=T>bird-.3&&T<hits+.3},
    // Where its beak is: the flame comes out of it.
    beak(T,out){
      const a=looks(T),x=-.10+.46*Math.cos(a),y=3.37+.18,z=.12+.46*Math.sin(a)
      out.set(x*1.75,(y-2.3)*1.75-.05,z*1.75).multiplyScalar(SIZE).applyQuaternion(flight.turn(T,turned))
      return out.add(birdAt(T,q))
    },
    dispose(){flight.bodyMap.dispose();flight.wingMap.dispose()}}
}
// It keeps its head on the other one, however its body stands.
export const looks=T=>poised(T)*birdFaces(T)
export function duelDragon(group,{plan,uniforms,detail}){
  const flight=bakeDragon(),root=new Group(),{roll}=plan,at=t=>f(t-DRAGON_FROM)
  root.name='Dragon of the duel';group.add(root)
  const own={...uniforms,...lightUniforms(),uPose:{value:flight.map},uSkin:{value:flight.skin},uFrame:{value:0},uSpark:{value:0}},HEAD=new Vector3(),mouth=new Vector3(0,-.14,4.72)
  dragonBody(root,{uniforms:own,detail})
  dragonWings(root,{roll,uniforms:own,detail})
  // It drags the cloud of its gate along, flings it on when it stops, and tears
  // vapour out of the air wherever it is fast.
  dragonTrail(root,{roll,uniforms:own,detail,story:{shade:.5,born:[.1,.2],stops:stops-DRAGON_FROM,
    flung:`smoothstep(${at(stops-1.1)},${at(stops-.3)},t)*(1.-smoothstep(${at(stops-.10)},${at(stops+.06)},t))*.45*exp(-max(0.,${at(stops)}-t)*2.6)`,
    gives:`float out1=smoothstep(${at(dragon-.1)},${at(dragon+.1)},t)*(1.-smoothstep(${at(stops-.75)},${at(stops-.2)},t)),race=smoothstep(${at(charges)},${at(charges+.3)},t)*(1.-smoothstep(${at(misses-.5)},${at(misses)},t)),spin=smoothstep(${at(locks)},${at(locks+.3)},t)*(1.-smoothstep(${at(parts)},${at(parts+.5)},t)),up=smoothstep(${at(climbs-.4)},${at(climbs)},t)*(1.-smoothstep(${at(folds)},${at(folds+.4)},t));
  return seat.x<1.5?.20*out1+.26*race+.22*spin+.26*up:.40*out1+.36*race+.25*spin+.60*up;`}})
  const burnt=t=>eased(draws+.1,spits-.1,t)
  return {group:root,flight,uniforms:own,
    head(T,out){return flight.point('head',mouth,T-DRAGON_FROM,out)},
    tick(T,flash){
      const t=T-DRAGON_FROM
      root.visible=t>.25&&T<hits+.12
      own.uT.value=t;own.uFrame.value=Math.min(flight.count-1.001,Math.max(0,t)*HZ)
      own.uFlash.value.splice(0,4,flash.x,flash.y,flash.z,flash.w)
      // Its seams fill with light from the tail to the head before it breathes.
      own.uCharge.value=T<draws?1:burnt(T)
      own.uBurn.value=Math.max(.34*eased(dragon,stops,T)*(1-eased(charges,charges+.4,T)),.75*eased(cries-.4,cries,T)*(1-eased(cries+.9,cries+1.4,T)),.9*eased(misses-.4,misses,T)*(1-eased(above-.1,above+.4,T)),(.3+.9*burnt(T)+.5*eased(widens-.05,widens+.1,T))*eased(draws,draws+.3,T)*(1-eased(bursts,bursts+.7,T)),.7*eased(climbs,climbs+.6,T))
      const beat=t>0?Math.max(0,strokeSum(dragonStrokes,T)[2]):0
      own.uSpark.value=Math.min(1,.18+beat*.8+flash.w*.03+.6*struck(dragon,.6,T)+.8*burnt(T)*(T<bursts?1:0)*(T>draws?1:0)+.7*struck(cries,.6,T)+.9*struck(passes,.3,T))
      this.head(T,HEAD);own.uLamp.value.splice(0,4,HEAD.x,HEAD.y,HEAD.z,own.uBurn.value*own.uCharge.value*(1.2+3*eased(spits-.02,spits+.05,T)*(T<bursts?1:0)))
    },
    dispose(){flight.map.dispose();flight.skin.dispose()}}
}
