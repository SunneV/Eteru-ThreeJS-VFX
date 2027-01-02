import {plates} from '../bevel.js'
import {frame} from '../scene.js'

export function armour({count,layout,size}){
  const {append,centres,geometry}=plates()
  const profile=(u,s)=>{
    const wide=layout===0?.71:layout===1?.92:.48
    const breadth=1.76*size*(.03+Math.pow(Math.max(0,1-u),wide)*(.91+.76*u))
    const y=1.33-3.27*u,rise=(.39-.21*layout)*Math.pow(1-u,1.3)+.38*Math.sin(Math.PI*u)
    return [[s*.026,y,.024],[s*breadth*.62,y+rise*.93-.088,.092],[s*breadth,y+rise,-.18]]
  }
  for(const s of [-1,1]){
    for(let r=0;r<count;r++){
      const a=profile(r/count,s),b=profile((r+1)/count,s)
      const z=.23-.055*Math.abs(a[0][1])
      append([a[0],a[1],b[1],b[0]],{finish:r%2,z,margin:.035,cut:.066})
      append([a[1],a[2],b[2],b[1]],{finish:1+r%2,z:z-.031,margin:.036,cut:.084})
      const [x,y,t]=a[2],[xx,yy,tt]=b[2]
      const tip=.09+.26*(1-r/count)+(layout===1?.14:0)
      append([[x,y,t],[x+tip*s,y+.30*(1-r/count),t-.08],[xx+s*.09,yy,tt],[xx,yy,tt]],{finish:2,z:z-.055})
    }
    append([[s*.04,.93],[s*.13,2.01],[s*.54,1.71],[s*.25,.56]],{finish:2,z:.3})
    append([[s*.025,1.82],[s*.19,1.27],[s*.036,.3]],{finish:3,z:.36})
    append([[s*.32,-.4],[s*.019,-.3],[s*.018,-2.16]],{finish:3,z:.35})
  }
  // An iris of small tapered vanes around the storm stone.
  for(let i=0;i<2*count;i++){
    const a=i*Math.PI/count
    const at=(d,r)=>[r*Math.cos(a+d/count),r*Math.sin(a+d/count)]
    append([at(-1.64,.42),at(0,i%2?.71:.95),at(1.64,.42),at(0,.27)],{finish:i%2?3:2,z:.39})
  }
  return {geometry:geometry(),centres}
}

export const joint=frame+`
// The closer a plate lies to the boss, the sooner it feels the impact.
float closes(vec3 pin,float when){
  float delay=length(pin.xy)*.29+.17*step(0.,pin.x*uDirection)+.3*pin.z;
  return smoothstep(.0,.91,when-delay*.74);
}
float leaves(vec3 pin,float when){return smoothstep(5.96,7.44,when-.08*pin.y);}
float recoil(vec3 pin,float when){
  float t=max(0.,when-uHit-.071*length(pin.xy));
  float spring=max(0.,when-5.35-.049*length(pin.xy));
  float hit=grow(t,56.)*exp(-3.41*t)*cos(14.*t);
  return hit-.31*grow(spring,47.)*exp(-4.52*spring)*cos(19.*spring);
}
float spread(vec3 pin,float when){
  float t=when-uHit-.051*length(pin.xy);
  return grow(t,8.)*outAt(.71,1.45,t);
}
vec3 jointAt(vec3 pin,float when){
  float draw=1.-closes(pin,when),pull=recoil(pin,when),open=spread(pin,when),end=leaves(pin,when);
  vec3 p=pin;
  p.xy=spun(uDirection*draw*2.35)*pin.xy*(1.-.86*draw);
  p.y+=2.25-1.37*draw;
  p.z+=draw*1.7*(pin.z-.9)-pull*.98;
  vec3 kick=cellular3(pin*13.+uPattern)-.5;
  p+=open*(vec3(pin.xy*.42,.23)+kick*vec3(.27,.42,.71));
  p.y+=.04*sin(3.*when)*outAt(3.35,4.,when);
  p.xz=spun(.21*uDirection*sin(when*1.63)*outAt(3.55,uHit,when))*p.xz;
  p.xy+=end*pin.xy*.52;
  p.y-=end*end*2.9;
  return p;
}
float closes(vec3 pin){return closes(pin,uT);}
float leaves(vec3 pin){return leaves(pin,uT);}
float spread(vec3 pin){return spread(pin,uT);}
vec3 jointAt(vec3 pin){return jointAt(pin,uT);}
`
export const pose=joint+`
attribute vec3 pivot;
void pose(inout vec3 p,inout vec3 n){
  float draw=closes(pivot),open=spread(pivot),end=leaves(pivot);
  mat2 tilt=spun((1.-draw)*2.1*sign(pivot.x)+open*(.52*pivot.y-.33)+end*3.);
  mat2 fan=spun((1.-draw)*uDirection*2.35-.31*open*pivot.x-end*pivot.y);
  p=(p-pivot)*draw*(1.-end*.48);
  p.xz=tilt*p.xz;n.xz=tilt*n.xz;
  p.xy=fan*p.xy;n.xy=fan*n.xy;
  p+=jointAt(pivot);
  p.y=max(.034,p.y);
}
`
export const temper=frame+`
vec4 paint(Hit h){
  float plate=floor(h.part),face=fract(h.part),r=length(h.rest.xy);
  vec3 q=h.rest+uPattern;
  float grain=lattice(q*vec3(73.,242.,18.));
  float pitting=strata(q*5.2);
  float fade=smoothstep(6.11,7.53,uT-.08*h.rest.y);
  float alive=(1.-fade)*1.12-pitting-smoothstep(7.31,uDuration-.065,uT);
  if(alive<0.)discard;
  vec3 n=normalize(h.normal+vec3(.016*grain,.055*(pitting-.5),0.));
  vec3 sky=reflect(-h.view,n);
  float edge=bell((face-.5)*8.);
  float rim=fresnel(n,h.view,3.);
  float key=keyed(n),band=bell((sky.y+.61*sky.x+.31)*5.5);
  float gleam=bell((sky.y-.23*sky.x-.44)*16.);
  vec3 silver=vec3(.33,.51,.73),gold=vec3(1.,.51,.13);
  vec3 metal=plate>2.5?gold:mix(vec3(.036,.103,.31),silver,plate*.29);
  vec3 c=metal*(.03+.09*key+.51*band+.14*edge+.32*rim+.79*gleam)*(.61+.38*grain);
  c+=mix(gold,silver,.51)*edge*(.095+.26*key)*(.49+.44*grain);
  float flowing=pow(.5+.5*cos(turn*(uT*.74-r*.41)),6.);
  float branches=abs(h.rest.x)-.27-.18*abs(h.rest.y);
  float seam=ink(branches,.018)+ink(abs(branches)-.08,.007);
  seam+=ink(fract(.5+h.rest.y*.49-abs(h.rest.x)*.34)-.5,.008);
  float etch=abs(h.rest.x)*(.75-.13*h.rest.y)-.24*sin(1.6*h.rest.y);
  float vane=fract(etch*3.47+.24*sin(h.rest.y*6.)+.17*h.rest.y);
  float fine=ink(vane-.5,.024)*smoothstep(.31,.44,abs(h.rest.x));
  float rose=ink(r-.38,.025)+ink(r-.60,.016);
  float sweep=pow(.5+.5*cos(atan(h.rest.y,h.rest.x)*uCount-uT*5.2),4.);
  c=mix(c,vec3(.004,.012,.055),.78*fine);
  c+=mix(uBody,uGlow,.14+sweep*.37)*(fine*.48+rose*.69)*(.48+sweep);
  float wave=bell((r-(uT-uHit)*9.)*3.);
  wave+=.89*bell((r+(uT-5.35)*6.31)*3.)+.59*bell((r-(uT-5.35)*8.71)*2.8);
  vec3 surge=mix(uBody,uGlow,.14+flowing*.24+.59*wave);
  c+=surge*(.53+1.23*flowing+wave*1.6*uPower)*(seam+.29*edge+.16*rim);
  float cut=abs(h.rest.x)*.71+abs(h.rest.y)*.45;
  float seal=ink(cut-.32,.011)+.6*ink(cut-.43,.016);
  c=mix(c,c*gold*2.9,smoothstep(.33,.56,h.rest.z));
  c+=mix(gold,uGlow,sweep*.46)*(seal+edge*smoothstep(.39,.46,h.rest.z));
  c+=uGlow*bell(alive*9.)*2.;
  return vec4(c,1.);
}
`
