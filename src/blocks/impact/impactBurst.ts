import type {RenderNode} from '../../core/renderNode.js'
import {defineBlock} from '../../core/blocks.js'
import {blockMeta} from '../shared.js'
import {FIRE,FROST,SOFT,VOLT} from '../../core/formKit/index.js'
import {floorFrame,formAccent} from '../formAccent.js'

const spots='uniform float high;vec3 spot(float k,float t){return k<.5?vec3(0.,high,0.):k<1.5?vec3(0.,.04,0.):vec3(0.,high*.5,0.);}\n'
const styles={fire:FIRE,light:FIRE,stone:FIRE,frost:FROST,volt:VOLT,wind:SOFT}
// Dust and smoke keep their own colours, a burst only lights them.
const smoke={
  fire:{dark:true,dense:.5,push:[1,.9,.62]},
  stone:{dense:.5,push:[1.1,.42,.6]},
  frost:{dense:.24,push:[1.2,.30,.62]}
}

// What each matter adds to the flash, the rings and the sparks.
const matters={
  fire(a,{R,power}){
    a.crown({spot:0,at:0,span:.95,bells:[[1.5,R*.56,.35],[1.1,R*.62,1.],[.55,R*.52,1.8]]})
  },
  light(a,{R}){
    a.crown({spot:0,at:0,span:.75,bells:[[1.55,R*.6,.2],[.9,R*.5,1.2]]})
    a.ribbons({name:'Threads',spot:0,at:0,span:1.1,count:9,wide:.1*R/5,way:'outward',coil:[R*.95,.5,.99,1.2],wire:1})
  },
  frost(a,{R}){
    a.crown({spot:0,at:0,span:.8,bells:[[1.3,R*.3,.5]]})
    a.ribbons({name:'Splinters',spot:0,at:0,span:.8,count:30,wide:.045*R,way:'outward',coil:[R*1.25,.08,.99,.5],wire:.6})
    a.dome({spot:0,at:.01,span:.5,radius:R*.8,tall:1,whole:true})
  },
  volt(a,{R}){
    a.links(Array.from({length:12},(_,i)=>{
      const turn=(i+a.roll.range(.1,.9))/12*6.2832,far=R*a.roll.range(.45,1)
      return {from:0,to:[Math.cos(turn)*far,.05,Math.sin(turn)*far],at:a.roll.range(0,.16),span:a.roll.range(.22,.5),lift:a.roll.range(.1,.9)}
    }),{wide:.36*R/5})
  },
  wind(a,{R}){
    a.ribbons({name:'Gusts',spot:0,at:0,span:1,count:12,wide:.34*R/5,way:'outward',coil:[R,1.4,.99,.4],wire:.35})
  },
  stone(a,{R}){
    a.crown({spot:1,at:0,span:.7,bells:[[1.5,R*.5,.2]]})
  }
}

// 47. blk-impact-burst
// The picture of one hit: an uneven flash, a wave in the plane of the wall and
// one along the floor, torn matter, sparks that fall and bounce, dust that
// stays for a while.
defineBlock({
  ...blockMeta('blk-impact-burst'),
  build(ctx,params){
    const {radius:R,power,matter}=params,span=ctx.duration
    const {frame,high,update}=floorFrame(ctx,params.ground)
    const normal=[params.normalX,params.normalY,params.normalZ]
    const a=formAccent(ctx,frame,{spots,style:styles[matter],axis:Math.hypot(...normal)>.01?normal:[0,1,0],colors:{high}})
    const later=x=>x/span,force=Math.min(1.5,.55+.5*power)
    a.lights([
      {kind:'flash',spot:0,at:0,span:.62,radius:R*.95,power:.95*force},
      {kind:'flash',spot:0,at:later(.05),span:.34,radius:R*.4,power:.8*force},
      {kind:'ring',spot:1,at:later(.02),span:1.05,radius:R*1.3,power:.95*force},
      {kind:'ring',spot:1,at:later(.16),span:1.1,radius:R*.86,power:.6*force,drag:.8},
      {kind:'glow',spot:1,at:0,span:1.9,radius:R*1.25,power:1.25*force}
    ])
    if(matter==='volt'||matter==='wind')a.dome({spot:0,at:0,span:.55,radius:R*.55,tall:1,whole:true})
    matters[matter]?.(a,{R,power})
    if(smoke[matter]){
      const {push,...look}=smoke[matter]
      a.puffs({spot:0,at:0,span:span*.9,count:Math.round(15*force),...look,push:push.map(x=>x*R*.62)})
    }
    a.sparks([
      {mode:'burst',spot:0,at:0,count:Math.round(120*force),span:Math.min(span*.8,1.9)},
      {mode:'rise',spot:0,at:later(.12),count:Math.round(34*force),span:span*.8}
    ],{throwOf:[R*3.1,1,7.6,.26],airOf:[R*.42,R*.62,1,R*.11],grain:[.016,.017+.009*R],stretch:8})
    return {
      update(t){
        update()
        a.tick(Math.min(t,span*.9999))
      },
      dispose(){
        a.tick.dispose()
        frame.traverse((o:RenderNode)=>{o.geometry?.dispose();o.material?.dispose()})
        frame.removeFromParent()
      }
    }
  }
})
