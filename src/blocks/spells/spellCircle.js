import {AdditiveBlending,Color,Group,Vector2,Vector3} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {DEG,blockMeta,smoothstep} from '../shared.js'
import {SOFT,copiesOf,sealInk,surface} from '../../effects/formKit/index.js'
import {floorFrame,formAccent} from '../formAccent.js'
import {release} from './places.js'

const shape=`
uniform vec4 disc;
vec3 surface(vec2 u){
  vec2 q=(u-.5)*2.5*disc.x*seat.y*(.86+.14*disc.z)*(1.+.30*disc.w*disc.w);
  return vec3(q.x,.04+seat.x*disc.y*(disc.z+1.6*disc.w),q.y);
}
`
// disc: radius, distance of the stacked ones, how far it is up, how far it has
// come loose. pace: seconds it takes to write, turns a second.
const paint=sealInk+`
uniform float life,second,pattern,signs;
uniform vec2 star,pace;
uniform float dim;
uniform vec4 disc;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  vec2 p=(h.uv-.5)*2.5;
  float r=length(p),T=life*second,id=h.seat.x;
  if(r>1.22)discard;
  float written=clamp((T-id*.10*pace.x)/pace.x,0.,1.),hand=h.trait.y;
  vec2 q=spun(hand*(T*pace.y+id*.7))*p,inner=spun(-1.6*hand*T*pace.y+id)*p/.50;
  float about=floor(signs*.5)+2.,mark=floor(pattern)+id*7.;
  vec4 a=sealAt(q,signs,star,mark),b=r<.60?sealAt(inner,about,star.yx+vec2(2.,0.)*step(star.y,2.5),mark+31.):vec4(0.);
  // A pen runs round the circle, the signs behind it catch fire one by one.
  float at=fract(atan(q.y,q.x)/6.2832+.5),pen=written*1.12,front=smoothstep(pen,pen-.05,at),point=exp(-pow((at-pen)*26.,2.))*step(written,.999);
  float turn=clamp(written*1.7-.7,0.,1.),later=smoothstep(turn*1.1,turn*1.1-.06,fract(atan(inner.y,inner.x)/6.2832+.5));
  float mine=fract(a.z/signs+.5),lit=smoothstep(0.,.05,written-.1-.85*mine),fresh=exp(-9.*max(0.,(written-.1-.85*mine)*pace.x))*lit;
  float n=strata(vec3(p*3.3,T*.7+pattern)),flick=.72+.5*lattice(vec3(p*7.,T*5.+pattern));
  // Charges run along the rims.
  float charge=pow(.5+.5*cos(6.2832*(at*3.-T*.9*hand)),9.)*exp(-pow((r-1.)/.05,2.))+pow(.5+.5*cos(6.2832*(at*2.+T*.7*hand)),9.)*exp(-pow((r-.74)/.05,2.));
  float line=(a.x+.75*b.x*later)*front,sign=a.y*lit+b.y*later,halo=a.w*front+.7*b.w*later;
  vec3 col=mix(body,glow,.55)*line*(1.05+.8*charge)*flick+mix(glow,vec3(1.),.35)*sign*(1.1+2.4*fresh)+body*halo*(.42+.35*n)+glow*point*(1.6*exp(-pow((r-1.)/.05,2.))+1.2*exp(-pow((r-.74)/.05,2.)))+mix(body,glow,.5)*charge*.8*front;
  // A film of light hangs between the lines.
  float film=smoothstep(1.02,.99,r)*(.030+.055*n*n)*front;
  col+=body*film;
  // Let go, it burns away from its holes.
  float left=smoothstep(disc.w*1.25-.16,disc.w*1.25+.02,n*.7+.3*lattice(vec3(p*9.,pattern))),burnt=left*(1.-left)*4.*step(.001,disc.w);
  col=col*(1.+1.2*burnt)*left*dim;
  float all=max(col.r,max(col.g,col.b));
  return vec4(col/max(all,.001)*min(all,2.4),min(1.,all)*disc.z);
}
`
const spots=`uniform vec3 hubAt,rimX,rimZ;
vec3 spot(float k,float t){
  if(k<.5)return hubAt;
  float a=k*2.39996+t*7.;
  return hubAt+rimX*cos(a)+rimZ*sin(a);
}
`
// 50. blk-spell-circle
defineBlock({
  ...blockMeta('blk-spell-circle'),
  build(ctx,params){
    const span=ctx.duration,{frame,high,update}=floorFrame(ctx,params.ground),R=params.radius
    const holder=new Group(),hub={value:new Vector3()},rimX={value:new Vector3()},rimZ={value:new Vector3()}
    holder.rotation.set(params.tiltX*DEG,params.tiltY*DEG,params.tiltZ*DEG,'YXZ')
    ctx.group.add(holder)
    const normal=new Vector3(0,1,0).applyQuaternion(holder.quaternion)
    rimX.value.set(R,0,0).applyQuaternion(holder.quaternion)
    rimZ.value.set(0,0,R).applyQuaternion(holder.quaternion)
    const a=formAccent(ctx,frame,{spots,style:SOFT,axis:normal.toArray(),colors:{hubAt:hub,rimX,rimZ}})
    const star=a.roll.int(5,8),disc={value:[R,params.stackSpacing,0,0]}
    const uniforms={...a.uniforms,signs:{value:Math.max(8,Math.min(24,Math.round(params.glyphDensity)))},star:{value:new Vector2(star,star>6?3:2)},
      pace:{value:new Vector2(Math.min(params.writeTime,span*.6),params.spinSpeed*.16)},disc,
      // Circles behind each other add up, so each of them burns lower.
      dim:{value:Math.min(1.2,params.intensity)/(1+.26*(params.stackCount-1))}}
    surface(holder,{name:'spell-circle',columns:1,rows:1,copies:copiesOf(params.stackCount,i=>[[i,1-i*.15,0,0],[a.roll.next(),i%2?-1:1,0,0]]),
      uniforms,detail:a.detail,shape,paint,transparent:true,blending:AdditiveBlending,order:3})
    a.sparks([
      {mode:'gather',spot:0,at:Math.min(.5,params.writeTime/span),count:26,span:params.writeTime},
      ...[1,2,3,4,5].map(spot=>({mode:'shed',spot,at:[.02,.9],count:13,span:.9})),
      ...(params.breaks?[1,2,3,4,5].map(spot=>({mode:'burst',spot,at:.86,count:14,span:Math.min(.8,.14*span)})):[])
    ],{throwOf:[R*2.2,1,2.5,.2],shedOf:[.5,.35,.3,.25],pullOf:[R*1.6,.4,.7,0],grain:[.007,.024],stretch:5})
    const color=new Color(ctx.palette[1]).getHex(),at=new Vector3()
    return {
      update(t,extra={}){
        const p=t/span,up=smoothstep(0,.05,p)*(1-smoothstep(.95,1,p)),loose=params.breaks?smoothstep(.84,1,p):0
        update()
        hub.value.set(0,high.value,0)
        disc.value=[R,params.stackSpacing,up*(params.breaks?1:1-smoothstep(.8,1,p)),loose]
        a.tick(Math.min(t,span*.9999))
        const power=up*smoothstep(0,.3,p)*params.intensity
        if(power<.02)return
        ctx.group.getWorldPosition(at)
        ctx.emitLight({color,position:at.addScaledVector(normal,.3).toArray(),intensity:(1.2+R*1.2)*power,distance:5+R*2})
      },
      dispose:release(ctx,a)
    }
  }
})
