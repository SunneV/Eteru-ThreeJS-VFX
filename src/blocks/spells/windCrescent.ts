import type {BlockFrame} from '../../core/frameTypes.js'
import {AdditiveBlending,Color,Vector3} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {DEG,blockMeta,smoothstep} from '../shared.js'
import {SOFT,copiesOf,surface} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {endsOf,release} from './places.js'

const spots=`uniform vec3 bladeAt,goX,goY,goZ;uniform vec4 blade;
vec3 spot(float k,float t){
  float a=(k-3.)*.34;
  return bladeAt+(goX*(cos(a)-.75)+goY*sin(a))*blade.x;
}
`
// blade: radius, thickness, how far it is drawn, brightness.
const shape=`
uniform vec3 bladeAt,goX,goY,goZ;
uniform vec4 blade;
uniform float life,second;
vec3 surface(vec2 u){
  float a=(u.x*2.-1.)*1.34,tip=pow(max(0.,cos(a*1.14)),.62),lag=seat.x*.34;
  float back=u.y*(blade.y*(2.6+3.2*seat.x)*tip+.04),r=blade.x*(1.-.07*seat.x);
  float flap=.10*sin(a*5.+life*second*11.+seat.x*2.)*u.y*u.y;
  return bladeAt+goX*(cos(a)*r-.75*blade.x-back-lag*blade.y)+goY*sin(a)*r*(1.-.10*u.y)+goZ*(flap+.05*seat.x*blade.x*sin(a*2.));
}
`
const paint=`
uniform vec4 blade;
uniform float life,second,pattern;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float x=h.uv.x*2.-1.,v=h.uv.y,T=life*second,layer=h.seat.x;
  float drawn=smoothstep(blade.z*1.1,blade.z*1.1-.12,abs(x));
  // Air torn off the edge streams backwards in threads.
  float n=strata(vec3(x*5.5+pattern,v*1.4-T*3.4,layer*5.)),fine=lattice(vec3(x*21.+n*3.,v*2.6-T*7.5,layer*9.+pattern)),thread=pow(1.-abs(2.*fine-1.),4.);
  float edge=exp(-pow(v/.028,2.))*(1.-.6*layer),inner=exp(-v*7.),left=smoothstep(.0,.55,1.05-v-.75*(1.-n)*v*1.5);
  float ends=smoothstep(1.,.72,abs(x)),light=edge*1.9+inner*.55+thread*.55*(1.-v)*(1.-v)+.14*n*(1.-v);
  vec3 col=mix(deep,body,smoothstep(.04,.42,light));
  col=mix(col,mix(glow,vec3(1.),.35),smoothstep(.55,1.5,light));
  return vec4(col*(.65+light*.8),min(1.,light)*left*ends*drawn*blade.w*(1.-.45*layer));
}
`
// 54. blk-wind-crescent
defineBlock({
  ...blockMeta('blk-wind-crescent'),
  build(ctx,params){
    const span=ctx.duration,ends=endsOf(ctx,params),vector=()=>({value:new Vector3()}),bladeAt=vector(),goX=vector(),goY=vector(),goZ=vector(),blade={value:[params.radius,params.thickness,0,0]}
    const a=formAccent(ctx,ctx.group,{spots,style:SOFT,colors:{bladeAt,goX,goY,goZ,blade}}),R=params.radius
    surface(ctx.group,{name:'crescent-blade',columns:a.detail.pick(48,30,18),rows:a.detail.pick(8,5,3),copies:copiesOf(3,i=>[[i*.5,0,0,0],[a.roll.next(),0,0,0]]),
      uniforms:{...a.uniforms},detail:a.detail,shape,paint,transparent:true,blending:AdditiveBlending,order:6})
    a.ribbons({name:'Slipstream',count:16,wide:.16*R,wire:.6,rows:[30,18,10],extra:{reachOf:{value:params.trail}},way:`uniform float reachOf;
vec3 wayOf(float v){
  vec3 p=spot(seat.x,life),w=wander(v*1.3+trait.x*9.-life*cycle*1.4,seat.w*5.);
  return p-goX*v*reachOf*(.5+trait.y)+(goY*w.y+goZ*w.z)*blade.x*.30*v;
}
float powerOf(vec4 seat,vec4 trait,float v){return blade.w*blade.z*(1.-v)*smoothstep(0.,.1,v)*.85;}
`,fill:(i,n)=>[[a.roll.range(0,6),0,0,i+1],[(i+a.roll.next())/n,a.roll.next(),a.roll.next(),a.roll.next()]]})
    a.sparks([0,1.5,3,4.5,6].map(spot=>({mode:'shed',spot,at:[.1,.86],count:14,span:.8})),{shedOf:[1.5,.2,.5,.4],grain:[.007,.026],stretch:7})
    const color=new Color(ctx.palette[1]).getHex(),at=new Vector3(),up=new Vector3(),before=new Vector3()
    return {
      update(t,extra:BlockFrame={}){
        const p=t/span,go=smoothstep(params.launchAt,.9,p),q=go*(.55+.45*go)
        ends.read(extra.tScene??t)
        goX.value.copy(ends.along).normalize()
        up.set(0,1,0)
        goY.value.copy(up).addScaledVector(goX.value,-goX.value.y).normalize().applyAxisAngle(goX.value,(params.tilt+params.roll*(1-q))*DEG)
        goZ.value.crossVectors(goX.value,goY.value)
        bladeAt.value.lerpVectors(ends.start,ends.end,q)
        blade.value=[R*(.72+.28*smoothstep(0,.4,p)),params.thickness,smoothstep(0,params.launchAt+.06,p),smoothstep(0,.06,p)*(1-smoothstep(.88,1,p))*params.intensity]
        a.tick(Math.min(t,span*.9999))
        at.lerpVectors(ends.from,ends.to,q)
        before.lerpVectors(ends.from,ends.to,Math.max(0,q-.2))
        extra.mist?.trail(before,at,.6+R*.4,.9*blade.value[3])
        ctx.emitLight({color,position:at.toArray(),intensity:3.6*blade.value[3],distance:8})
      },
      dispose:release(ctx,a)
    }
  }
})
