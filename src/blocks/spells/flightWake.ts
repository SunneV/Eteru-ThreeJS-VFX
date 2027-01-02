import type {BlockFrame} from '../../core/frameTypes.js'
import {Color,Vector3} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {blockMeta,resolvePoint,smoothstep,toLocalVec} from '../shared.js'
import {FIRE,FROST,SOFT} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {release} from './places.js'

const POINTS=16
// The way of a socket over the last seconds: 0 is now, 1 the oldest place.
const track=`
uniform vec3 track[${POINTS}];
uniform vec3 wakeOf;
uniform float nowAt;
vec3 trackAt(float q){
  float x=clamp(q,0.,1.)*${(POINTS-1).toFixed(1)},f=fract(x);
  int i=int(min(x,${(POINTS-1.001).toFixed(3)}));
  vec3 b=track[i],c=track[min(i+1,${POINTS-1})],a=track[max(i-1,0)],d=track[min(i+2,${POINTS-1})];
  if(x>=${(POINTS-1).toFixed(1)})return track[${POINTS-1}];
  return b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a)));
}
vec3 spot(float k,float t){return trackAt((nowAt-t)*cycle/wakeOf.x);}
`
// wakeOf: seconds it lasts, how far its strands stand off, how alive it is.
const silk=`
vec3 wayOf(float v){
  float q=v*(.55+.45*trait.y),a=trait.x*6.2832+turn*(q*5.2*(.5+trait.z)-life*cycle*2.4);
  vec3 p=trackAt(q),go=normalize(trackAt(min(1.,q+.06))-trackAt(max(0.,q-.06))+1e-5),x,z;
  square(go,x,z);
  float r=wakeOf.y*seat.y*(.25+.95*pow(q,.7));
  return p+(x*cos(a)+z*sin(a))*r+wander(q*1.7-life*cycle*.8+trait.w*9.,seat.w*5.)*wild*wakeOf.y*.55*q;
}
float powerOf(vec4 seat,vec4 trait,float v){return wakeOf.z*smoothstep(0.,.10,v)*pow(1.-v,1.25)*seat.z;}
`
// 55. blk-flight-wake
defineBlock({
  ...blockMeta('blk-flight-wake'),
  build(ctx,params){
    const span=ctx.duration,W=params.width,way={value:Array.from({length:POINTS},()=>new Vector3())},wakeOf={value:new Vector3(params.trailSpan,W,0)},nowAt={value:0}
    const a=formAccent(ctx,ctx.group,{spots:track,style:{fire:FIRE,frost:FROST}[params.matter]??SOFT,colors:{track:way,wakeOf,nowAt}})
    const layer=(name,count,wide,off,power,wire)=>a.ribbons({name,count,wide,wire,rows:[44,26,14],way:silk,fill:(i,n)=>[[0,off,power,i+1],[(i+a.roll.next()*.7)/n,a.roll.next(),a.roll.next(),a.roll.next()]]})
    layer('Heart',3,W*1.0,.12,1,.9)
    layer('Veils',9,W*.62,.9,.75,.5)
    layer('Threads',8,W*.13,1.5,1,1)
    a.sparks([{mode:'shed',spot:0,at:[.02,.94],count:params.sparkCount,span:1.1}],{shedOf:[W*2.4,.35,.9,.5],grain:[.008,.012+W*.03],stretch:7})
    const color=new Color(ctx.palette[1]).getHex(),v=new Vector3(),first=new Vector3(),last=new Vector3()
    return {
      update(t,extra:BlockFrame={}){
        const scene=extra.tScene??t,p=t/span
        let run=0
        for(let i=0;i<POINTS;i++){
          const at=resolvePoint(ctx,params.from,Math.max(0,scene-params.trailSpan*i/(POINTS-1)),null)
            ??[Math.sin((scene-params.trailSpan*i/(POINTS-1))*2.1)*3.4,1.5+.5*Math.sin(scene*1.3-i*.05),Math.cos((scene-params.trailSpan*i/(POINTS-1))*2.1)*2.2]
          v.fromArray(at)
          if(!i)first.copy(v)
          else run+=v.distanceTo(last)
          last.copy(v)
          toLocalVec(ctx.group,v,way.value[i])
        }
        // A body that stands still draws no wake.
        const alive=smoothstep(.25,2.4,run/params.trailSpan)*smoothstep(0,.06,p)*(1-smoothstep(.9,1,p))*params.intensity
        wakeOf.value.z=alive
        nowAt.value=Math.min(t,span*.9999)/span
        a.tick(Math.min(t,span*.9999))
        if(alive<.02)return
        ctx.emitLight({color,position:first.toArray(),intensity:(1.2+W*3)*alive,distance:7})
        extra.mist?.trail(last,first,.4+W,.6*alive)
      },
      dispose:release(ctx,a)
    }
  }
})
