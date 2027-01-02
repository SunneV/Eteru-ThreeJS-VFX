import type {BlockFrame} from '../../core/frameTypes.js'
import {AdditiveBlending,Color,Group,Vector3,Vector4} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {contactPattern,planeRotation} from '../contactPlane.js'
import {blockMeta,smoothstep} from '../shared.js'
import {SOFT,copiesOf,surface} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {release} from './places.js'

const HITS=10
// Hexagons that stand on a corner, circumradius 1, one of them in the middle.
// xy: place inside the tile, zw: its middle.
const lattice=`
vec4 tileAt(vec2 g){
  const vec2 r=vec2(1.7320508,3.);
  vec2 a=mod(g+r*.5,r)-r*.5,b=mod(g,r)-r*.5,q=dot(a,a)<dot(b,b)?a:b;
  return vec4(q,g-q);
}
float rimAt(vec2 q){q=abs(q);return .8660254-max(q.x,dot(q,vec2(.5,.8660254)));}
`
const shape=`
uniform vec4 ward;
vec3 surface(vec2 u){return vec3((u-.5)*2.*ward.x*1.12,0.);}
`
// ward: half its size, size of one tile, how far it is up, how far it is gone.
const paint=lattice+`
uniform float life,second,pattern,single,stress;
uniform vec4 ward,hits[${HITS}];
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  vec2 p=(h.uv-.5)*2.*ward.x*1.12;
  vec4 tile=tileAt(p/ward.y);
  float out1=length(tile.zw);
  if(out1>(single>.5?.1:3.01))discard;
  float rim=rimAt(tile.xy)*ward.y,T=life*second,mine=cellular(vec3(tile.zw*3.1,pattern));
  float up=smoothstep(0.,.35,ward.z*1.75-out1*.24-.18*mine);
  if(up<=.003||rim<=0.)discard;
  // What hits it runs through the glass as a wave and leaves its warmth.
  float wave=0.,heat=0.,scar=0.;
  for(int i=0;i<${HITS};i++){
    vec4 k=hits[i];
    if(k.z<0.)continue;
    float d=length(p-k.xy),front=k.z*(2.6+ward.x);
    wave+=k.w*exp(-pow((d-front)/(.07+.10*front),2.))*exp(-3.1*k.z);
    wave+=.5*k.w*exp(-pow((d-front*.55)/(.05+.07*front),2.))*exp(-4.*k.z);
    heat+=k.w*exp(-d*d/(.05+.35*min(1.,k.z*3.)))*exp(-2.6*k.z);
    scar=max(scar,k.w*smoothstep(.95*stress*ward.x*min(1.,.25+k.z*5.),0.,d));
  }
  vec3 n=normalize(h.normal+h.view*.001),ray=reflect(-h.view,n);
  float slope=smoothstep(.11*ward.y,.0,rim),fres=pow(1.-abs(dot(n,h.view)),2.2);
  // The room mirrors in every tile at its own angle.
  float room=strata(vec3(ray.xy*2.6+tile.xy*.55+mine*7.,ray.z*2.+T*.12)),shine=smoothstep(.56,.82,room);
  float sweep=exp(-pow((dot(p,vec2(.78,.62))/ward.x-mod(T*1.15,3.4)+1.4)*5.5,2.));
  float px=fwidth(rim)+.0006,edge=smoothstep(.018*ward.y+px,.018*ward.y-px*.4,abs(rim-.030*ward.y)),bevel=exp(-pow((rim-.115*ward.y)/(.018*ward.y),2.));
  vec4 cell=tileAt(p/(ward.y*(single>.5?.125:.30))+vec2(.0,.0));
  float web=rimAt(cell.xy),mesh1=smoothstep(.10,.02,web),own=cellular(vec3(cell.zw*5.3,pattern+2.));
  float awake=clamp(wave*1.3+heat*.9,0.,1.6);
  // Cracks split the pane into plates, light stands in them.
  vec2 v=plates(vec3(p/ward.y*(single>.5?3.4:2.1),pattern));
  float gap=v.y-v.x,crack=smoothstep(.055,.0,gap)*scar,glare=exp(-gap*9.)*scar;
  float ink=edge*(.85+.9*awake)+bevel*(.22+.5*awake)+mesh1*(.05+1.1*awake)*(.5+.7*own);
  vec3 col=mix(body,glow,.45)*ink+body*(.035+.16*fres+.13*shine+.10*slope+.34*sweep*(.3+shine))+mix(body,glow,.7)*(wave*.62+own*step(.72,own)*awake*.5)+mix(glow,vec3(1.),.4)*(heat*.9+crack*1.35)+body*glare*.35;
  float gone=ward.w<=0.?1.:smoothstep(ward.w*1.5-.35,ward.w*1.5-.15,mine*.45+.55*min(1.,gap*2.));
  float all=max(col.r,max(col.g,col.b));
  return vec4(col/max(all,.001)*min(all,2.2),min(1.,all)*up*gone);
}
`
// A pane that gives way leaves as splinters: they turn, flash and fall.
const splinter=`
uniform vec4 ward,burst;
vec3 surface(vec2 u){
  float s=burst.x-.12*trait.w*length(seat.xy)/ward.x;
  if(s<=0.||s>burst.y)return vec3(0.);
  vec3 q=vec3((u-.5)*vec2(.5+.7*trait.x,.6+1.3*trait.y)*seat.z*(1.-smoothstep(burst.y*.6,burst.y,s)),0.);
  float a=s*(5.+13.*trait.z)*(trait.x>.5?1.:-1.),b=s*(4.+9.*trait.y);
  q.xz*=spun(a);q.yz*=spun(b);q.xy*=spun(trait.w*6.3+s*2.);
  float drag=(1.-exp(-2.2*s))/2.2;
  vec3 go=vec3(normalize(seat.xy+1e-4)*(1.2+3.6*trait.x),burst.z*(.35+.9*trait.z));
  return vec3(seat.xy,0.)+go*drag+q+vec3(0.,-2.6*s*s*(.5+.5*trait.y),0.);
}
`
const splinterPaint=`
uniform vec4 burst;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  vec2 q=h.uv*2.-1.;
  float cut=min(q.y+.9-.5*h.trait.x,min(.95-abs(q.x)*1.1-q.y*(.4+.5*h.trait.y),q.x*(.6*h.trait.z-.3)+1.-abs(q.x)));
  if(cut<0.)discard;
  float line=smoothstep(.16,.02,cut),flash=pow(abs(dot(h.normal,normalize(h.view+vec3(.3,.8,.2)))),18.),old=burst.x/burst.y;
  vec3 col=mix(body,glow,.5)*(.22+1.1*line)+mix(glow,vec3(1.),.5)*flash*1.8;
  return vec4(col*(1.3-.7*old),min(1.,.22+line+flash));
}
`
const spots='uniform vec3 across,upward;uniform vec4 marks[10];vec3 spot(float k,float t){vec4 m=marks[int(k)];return across*m.x+upward*m.y;}\n'
// 52. blk-ward-glass
defineBlock({
  ...blockMeta('blk-ward-glass'),
  build(ctx,params){
    const span=ctx.duration,single=params.shape==='single',R=params.radius,cell=R*(single?1:.25),holder=new Group()
    holder.quaternion.copy(planeRotation(ctx.T,params.yaw,params.pitch))
    ctx.group.add(holder)
    const normal=new Vector3(0,0,1).applyQuaternion(holder.quaternion),across=new Vector3(1,0,0).applyQuaternion(holder.quaternion),upward=new Vector3(0,1,0).applyQuaternion(holder.quaternion)
    const pattern=contactPattern(params).slice(0,HITS),marks={value:Array.from({length:HITS},(_,i)=>new Vector4(pattern[i]?.x??0,pattern[i]?.y??0,0,0))}
    const a=formAccent(ctx,ctx.group,{spots,style:SOFT,axis:normal.toArray(),colors:{across:{value:across},upward:{value:upward},marks}})
    const hits={value:Array.from({length:HITS},()=>new Vector4(0,0,-1,0))},ward={value:[R,cell,0,0]},burst={value:[-1,Math.max(.5,(1-params.breachAt)*span),4.2,0]}
    const uniforms={...a.uniforms,hits,ward,burst,single:{value:+single},stress:{value:params.stress}}
    surface(holder,{name:'ward-glass',columns:1,rows:1,uniforms,detail:a.detail,shape,paint,transparent:true,blending:AdditiveBlending,order:4})
    if(params.breach)surface(holder,{name:'ward-splinters',columns:1,rows:1,copies:copiesOf(a.detail.copies(110,30),()=>{
      const turn=a.roll.range(0,6.2832),far=Math.sqrt(a.roll.next())*R*.95
      return [[Math.cos(turn)*far,Math.sin(turn)*far,R*a.roll.range(.05,.21),0],[a.roll.next(),a.roll.next(),a.roll.next(),a.roll.next()]]
    }),uniforms,detail:a.detail,shape:splinter,paint:splinterPaint,transparent:true,blending:AdditiveBlending,order:6})
    const force=single?1:.5
    a.lights(pattern.flatMap(({at},spot)=>[{kind:'flash',spot,at,span:.3,radius:R*(single?1:.55),power:.8},{kind:'ring',spot,at,span:.42,radius:R*(single?1.2:.6),power:.5}]))
    a.sparks([...pattern.map(({at},spot)=>({mode:'burst',spot,at,count:64*force,span:.8})),
      ...(params.breach?[{mode:'burst',spot:0,at:params.breachAt,count:90,span:1}]:[])],{throwOf:[R*4.2,.75,5,.2],grain:[.008,.03],stretch:8})
    const color=new Color(ctx.palette[1]).getHex(),place=new Vector3()
    return {
      update(t,extra:BlockFrame={}){
        const p=t/span,up=smoothstep(0,Math.min(.2,.28/span),p)*(1-smoothstep(.93,1,p)),gone=params.breach?smoothstep(params.breachAt,params.breachAt+.06,p):0
        ward.value=[R,cell,up,gone]
        burst.value[0]=params.breach?(p-params.breachAt)*span:-1
        let hot=0
        pattern.forEach(({x,y,at},i)=>{
          const age=(p-at)*span
          hits.value[i].set(x,y,age,force*(single?1.25:1.1))
          if(age>=0)hot=Math.max(hot,Math.exp(-5*age))
        })
        a.tick(Math.min(t,span*.9999))
        extra.mist?.shield(holder,R,true,up*(1-gone))
        ctx.group.getWorldPosition(place)
        ctx.emitLight({color,position:place.toArray(),intensity:up*(1-gone)*(.8+3.4*hot),distance:7})
      },
      dispose:release(ctx,a)
    }
  }
})
