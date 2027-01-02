import type {BlockFrame} from '../../core/frameTypes.js'
import {Color,Vector3} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {blockMeta,smoothstep} from '../shared.js'
import {FIRE,FROST,VOLT} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {endsOf,layBetween,release} from './places.js'
import {strandBeam} from './strandBeam.js'

const spots=`uniform vec3 startAt,endAt;
vec3 spot(float k,float t){return k<.5?startAt:k<1.5?endAt:mix(startAt,endAt,(k-1.5)/6.);}
`
// 49. blk-force-beam
// The front leaves the hand between 8% and 24% of the time, the beam holds,
// then runs dry from the inside and falls apart in sparks.
defineBlock({
  ...blockMeta('blk-force-beam'),
  build(ctx,params){
    const span=ctx.duration,ends=endsOf(ctx,params)
    const startAt={value:new Vector3()},endAt={value:new Vector3()}
    const a=formAccent(ctx,ctx.group,{spots,style:{fire:FIRE,frost:FROST,volt:VOLT}[params.matter]??FIRE,colors:{startAt,endAt}})
    const beam=strandBeam(ctx.group,{name:'beam-core',uniforms:a.uniforms,detail:a.detail,roll:a.roll})
    const R=params.radius
    a.lights([
      {kind:'gather',spot:0,at:.10,span:.1*span+.12,radius:R*9,power:.9},
      {kind:'flash',spot:0,at:.085,span:.34,radius:R*11,power:.85},
      {kind:'wheel',spot:0,at:.09,span:.5,radius:R*9,power:.55}
    ])
    a.sparks([
      {mode:'burst',spot:0,at:.09,count:26,span:.5},
      ...[2,3,4,5,6,7].map((spot,i)=>({mode:'shed',spot,at:[.14+.02*i,.92],count:16,span:.7})),
      ...(params.splash?[.24,.36,.48,.6,.72].map(at=>({mode:'burst',spot:1,at,count:34,span:.6})):[])
    ],{throwOf:[R*34,1,5,.2],shedOf:[R*9,.4,.6,.3],grain:[.008,.009+R*.12],stretch:9})
    const color=new Color(ctx.palette[1]).lerp(new Color(ctx.palette[2]),.35).getHex(),tip=new Vector3(),mid=new Vector3()
    return {
      update(t,extra:BlockFrame={}){
        const p=t/span,front=smoothstep(.08,.24,p),dry=smoothstep(.80,1,p)
        ends.read(extra.tScene??t)
        startAt.value.copy(ends.start)
        endAt.value.copy(ends.end)
        beam.uniforms.uSpan.value=layBetween(beam.mesh,ends.start,ends.end)
        const power=smoothstep(.06,.10,p)*(1-smoothstep(.93,1,p))*params.intensity
        beam.set(R*(1+.25*Math.exp(-(((p-.25)/.05)**2))),front,1-dry,power)
        a.tick(Math.min(t,span*.9999))
        if(power*front<.02)return
        tip.lerpVectors(ends.from,ends.to,front)
        mid.lerpVectors(ends.from,ends.to,front*.45)
        const glow=Math.min(9,2+R*42)*power*(1-dry)
        extra.mist?.trail(ends.from,tip,.5+R*1.4,.9*power*front)
        ctx.emitLight({color,position:tip.toArray(),intensity:glow,distance:13})
        ctx.emitLight({color,position:mid.toArray(),intensity:glow*.6,distance:11})
      },
      dispose:release(ctx,a)
    }
  }
})
