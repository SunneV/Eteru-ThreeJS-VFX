import {copiesOf,surface} from '../../../../core/formKit/parts.js'
import {colors,hours} from './escapement.js'
import {course} from './stardust.js'

// Before impact, twelve clock springs meet the hub. Its recoil pushes
// them out of their seats. The back pair folds first, followed by the
// two shorter fans. Each ridge settles on an exact wing vein.
const springs=`
vec3 springAt(float s){
  float k=trait.x,side=trait.y,rib=seat.z;
  float slot=seat.x;
  vec2 axis=atHour(slot);
  float bow=sin(3.14159*s);
  vec2 p=spun(side*(1.-2.*k)*.18*bow)*axis*widthOfDial()*(.119+.751*s);
  vec3 rest=vec3(p.x,.056+.044*bow,p.y);
  float lag=uT-uHit-.26-.145*k-.027*seat.w-.032*side*uDirection;
  if(lag<.0)return rest;
  float peel=smoothstep(.0,.47,lag-.06*(1.-s));
  float fold=smoothstep(.21,.886,lag-.049*s);
  float lift=peel*(1.-fold);
  float reach=.018+.946*s;
  vec3 vein=wingAt(vec2(reach,veinAt(reach,rib)),k,side,uT);
  vec3 q=mix(rest,vein,fold);
  q.y+=lift*(.33+(.74+1.37*(1.-k)+.27*seat.w)*s+.64*bow);
  q.x+=lift*side*(.39+.22*seat.w)*s;
  q.z+=lift*(.4*k-.28-1.04*bow);
  q.y=max(.06,q.y);
  return q;
}
vec3 hoop(vec3 dir,float angle){
  dir=normalize(dir+vec3(1e-6));
  vec3 axis=abs(dir.y)<.96?vec3(0.,1.,0.):vec3(0.,0.,1.);
  vec3 tangent=normalize(cross(dir,axis));
  return cos(angle)*tangent+sin(angle)*cross(dir,tangent);
}
vec3 spring(float s,float a){
  float v=smoothstep(.0,.13,s)*outAt(.86,1.,s);
  float t=uT-releaseTime(s,trait.x);
  float width=(.058+.047*bell((s-.81)*9.)+.033*bell((s-.21)*34.))*v;
  width*=.61+.56*bell((uT-uHit-.62)*4.);
  vec3 centre=springAt(s);
  vec3 dir=springAt(s+.006)-centre;
  return centre+hoop(dir,a)*width*outAt(-.11,.25,t);
}
`

const wheel=`
vec3 stone(float s,float a){
  vec3 p=jewel(seat.x);
  vec2 dir=atHour(seat.x);
  vec2 side=vec2(-dir.y,dir.x);
  float facet=.91+.09*cos(4.*a);
  float rung=uT-landAt(seat.x);
  float live=grow(rung,61.);
  float strike=.083*sin(24.*rung)*live*exp(-max(.0,rung)*9.1);
  float d=2.*s-1.;
  float width=.121*(1.-abs(d))*(1.+.26*live);
  p.xz+=dir*d*.231+side*width*cos(a);
  p.y+=strike+.105*facet*sin(a)*(1.-abs(d));
  return p;
}
vec3 hand(float s,float a){
  float l=mix(-.214,.839,s);
  float width=.103+.083*bell((s-.107)*19.)+.142*bell((s-.852)*14.);
  width*=smoothstep(.0,.09,s)*outAt(.84,1.,s);
  vec2 xz=spun(uNeedle)*vec2(l*widthOfDial(),cos(a)*width);
  float depth=.147+.047*sin(a);
  return vec3(xz.x,depth,xz.y);
}
vec3 hub(float s,float a){
  float r=.206*sqrt(max(.0,1.-s*s))+.056*bell((s-.32)*13.);
  vec2 p=unitAt(a)*r;
  return vec3(p.x,.059+.179*s,p.y);
}
`

// A tooth comes back as a shooting star. The head leaves the exact sheet
// point where it was sealed. The fading tail samples its earlier positions.
const recall=`
vec3 comet(float s,float a){
  float k=trait.x,side=trait.y,slot=seat.x;
  vec2 uv=trait.zw;
  float birth=shedAt(uv,k,side);
  float arrive=landAt(slot);
  float t=uT-.207*s;
  if(uT<birth||uT>arrive+.13)return vec3(0.);
  vec3 p=wingAt(uv,k,side,birth);
  if(t<birth)return p;
  vec3 kick=momentum(uv,k,side,birth,p);
  float v=clamp((t-birth)/(arrive-birth),.0,1.);
  vec3 here=returnAt(v,slot,p,kick,.42);
  vec3 next=returnAt(v+.003,slot,p,kick,.42);
  float roundHead=bell((s-.054)*26.);
  float width=(.034+.061*roundHead)*outAt(.02,1.,s)*smoothstep(.0,.043,s);
  width*=smoothstep(.0,.17,uT-birth)*outAt(.0,.099,uT-arrive);
  return here+width*hoop(next-here,a);
}
vec3 surface(vec2 q){
  float s=q.x,a=q.y*turn;
  if(seat.y<.5){
    if(uT<4.27)return spring(s,a);
    if(uT<6.38)return vec3(0.);
    return comet(s,a);
  }
  if(seat.y<1.5)return stone(s,a);
  if(seat.y<2.5)return hand(s,a);
  return hub(s,a);
}
`

const steel=colors+hours+`
vec4 paint(Hit h){
  float slot=h.seat.x,part=h.seat.y,s=h.uv.x,a=h.uv.y*turn;
  float age=uT-uHit,lag=uT-landAt(slot);
  float grain=lattice(vec3(s*24.,cos(a)*5.,sin(a)*6.+slot));
  float loss=uT-fadeAt(grain,slot);
  if(part>1.5)loss=uT-(uDuration-.19+.096*grain-.21*s*step(part,2.));
  float dawn=bell((uT-8.98)*13.);
  float edge=fresnel(h.normal,h.view,1.31);
  float lit=gloss(h.normal,h.view,19.);
  vec3 amber=mix(vec3(.66,.121,.011),uGlow,.49+.19*grain);
  vec3 star=mix(spectral(slot/12.),uGlow,.11);
  vec3 alloy=amber*(.23+.72*keyed(h.normal)+.23*grain);
  float open=smoothstep(.0,.58,uT-.17-.27*s-.24*grain);
  float life=open*outAt(-.079,.04,loss);
  if(h.pos.y<.014||life<=.013)discard;
  if(part<.5){
    if(uT>6.38){
      if(uT>landAt(slot)+.101)discard;
      float lead=bell((s-.054)*13.);
      return vec4(mix(star,uGlow,.73*lead)*(.61+2.17*lead+edge*.51)*uPower,1.);
    }
    float pass=uT-releaseTime(s,h.trait.x);
    if(pass>.17+.074*grain)discard;
    float start=age-.27-.14*h.trait.x-.21*(1.-s);
    float ridge=ink(sin(a),.21);
    float pin=ink(s-.21,.029)+ink(s-.81,.047);
    float temp=bell(start*6.)+.78*bell(pass*9.);
    alloy+=uGlow*(.29*ridge+.19*pin+.46*temp);
    alloy+=star*(.71*temp+.63*pin+.32*edge)*uPower;
    alloy*=.44+.56*smoothstep(.22,.38,age);
  }else if(part<1.5){
    float onset=smoothstep(-.037,.034,lag);
    float fire=bell(lag*16.);
    float empty=smoothstep(.31,.77,age)*(1.-onset);
    alloy=mix(alloy,uDeep*.21,empty*.92);
    alloy+=star*(.15+.92*onset+1.87*fire)*uPower;
    alloy+=uGlow*ink(abs(s-.5)-.28,.047)*(.74-.63*empty);
  }else if(part<2.5){
    float tip=bell((s-.86)*12.);
    float inlay=ink(cos(a),.56)*smoothstep(.18,.34,s);
    float line=smoothstep(.56,.85,abs(cos(a)));
    alloy=mix(uDeep*.22,uBody*(1.96+tip*1.17),inlay);
    alloy+=uGlow*(.36*line+.42*tip*inlay+.26*edge);
  }else{
    alloy=mix(alloy,uDeep*.39,smoothstep(.38,.57,s));
    float catchLight=bell((uT-8.34)*16.);
    alloy+=uBody*(1.+dawn+3.*catchLight)*smoothstep(.72,.89,s)+uGlow*ink(s-.38,.04);
  }
  alloy+=uGlow*(.54*lit+.23*edge+.25*dawn+.62*bell(loss*22.));
  return vec4(alloy*life,1.);
}
`

export function clockwork(scene,base,moving,tracks,sources){
  const {group,detail}=scene
  const copies=copiesOf(26,i=>{
    if(i>=24)return [[0,i-22,0,0],[0,0,0,0]]
    const j=i%12,{slot,rib,station}=tracks[j]
    return [[slot,i<12?0:1,rib,station],sources[j]]
  })
  surface(group,{...base,name:'Escapement of the swallowtail',copies,
    columns:detail.pick(74,49,26),rows:detail.pick(9,7,5),
    shape:moving+course+springs+wheel+recall,paint:steel})
}
