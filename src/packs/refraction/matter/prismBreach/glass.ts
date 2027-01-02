import {plates} from '../bevel.js'
import {frame} from '../scene.js'

// Retain the half of a face closer to A. The same cut on the adjacent cell
// supplies the matching edge. Polygon order never depends on time or LOD.
function closer(outline,[ax,ay],[bx,by]){
  const distance=([x,y])=>(x-.5*(ax+bx))*(bx-ax)+(y-.5*(ay+by))*(by-ay)
  const kept=[]
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length],u=distance(a),v=distance(b)
    if(u<=0)kept.push(a)
    if((u<0&&v>0)||(u>0&&v<0)){
      const f=u/(u-v)
      kept.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])
    }
  }
  return kept
}

export function prism({own,roll}){
  const {count,size,pattern,layout}=own
  const sides=[4,6,8][layout],reach=layout===0?2.05:1.75,shift=layout===0?Math.PI/4:0
  const boundary=Array.from({length:sides},(_,i)=>{
    const a=shift+i*Math.PI*2/sides
    return [Math.cos(a)*reach*size,Math.sin(a)*reach]
  })
  const seeds=[]
  for(let ring=0;ring<3;ring++){
    const n=count*(ring+1)
    for(let i=0;i<n;i++){
      const a=pattern+(i+roll.range(-.36,.36))*Math.PI*2/n
      const d=(.22+ring*.64)*roll.range(.82,1.21)
      seeds.push([Math.cos(a)*d*size,Math.sin(a)*d])
    }
  }
  const {append,geometry}=plates()
  for(const a of seeds){
    let face=boundary
    for(const b of seeds)if(a!==b&&face.length)face=closer(face,a,b)
    if(face.length<3)continue
    append(face,{finish:roll.int(0,3),depth:.79,margin:.003,cut:.074,crown:.041})
  }
  return geometry()
}

export const shatterDelay=1.26
export const train=frame+`
const vec3 focus=vec3(3.8,2.,0.);
float splitAt(){return uHit+${shatterDelay};}
float shock(float t,float span){
  return grow(t,164.)*exp(-max(0.,t)*span);
}
float forceAt(float t){
  return .73*shock(t-uHit,5.3)+1.2*shock(t-splitAt(),4.);
}
float inclination(float t){
  return .61+.35*uPath+.36*uDirection*smoothstep(uHit,splitAt(),t);
}
`

// Each sliver emerges on the axis, fans out to its place in the prism,
// then tumbles around its own centre after the stored light gets out.
export const drift=train+`
attribute vec3 pivot;
void pose(inout vec3 p,inout vec3 n){
  float r=length(pivot.xy);
  vec3 jitter=cellular3(pivot*35.+uPattern);
  float load=forceAt(uT-.046*r);
  float age=max(0.,uT-splitAt()-.031*r-.04*jitter.y);
  float birth=uT-uHit-.029-.12*r-.076*jitter.x;
  if(birth<=0.||age>2.36){p=vec3(0.);return;}
  float formed=grow(birth,6.);
  float fly=grow(age,5.9)*(.76+.74*jitter.z);
  vec2 outDir=normalize(pivot.xy+vec2(.0001));
  p-=pivot;
  p*=formed*(1.-.33*age/(1.+age));
  mat2 tilt=spun((jitter.y-.5)*age*8.),swing=spun((1.-formed)*1.46+(jitter.x-.5)*age*9.);
  p.xy=tilt*p.xy;n.xy=tilt*n.xy;
  p.yz=swing*p.yz;n.yz=swing*n.yz;
  p+=vec3(pivot.xy*(formed+.09*load*formed),.36*formed);
  mat2 yaw=spun(inclination(uT));
  p.xz=yaw*p.xz;n.xz=yaw*n.xz;
  p.x+=.12*load*formed+fly*(1.37+jitter.x)*outAt(.49,1.81,age);
  p.zy+=outDir*fly*1.52;
  p.y+=age*(1.8+jitter.y*2.6)-3.54*age*age;
  p.z*=outAt(.68,1.68,age);
  p.y=max(-2.01,p.y);
  p+=focus;
}
`
export const glass=train+`
vec4 paint(Hit h){
  if(h.pos.y<.024)discard;
  float r=length(h.rest.xy),t=uT-.046*r;
  float n=strata(h.rest*4.3+uPattern);
  float cut=fract(h.part),rim=fresnel(h.normal,h.view,2.6);
  vec2 plane=abs(h.rest.xy/vec2(uSize,1.));
  float border=uLayout<.5?max(plane.x,plane.y):length(plane)*.9;
  float opened=smoothstep(splitAt()-.56,splitAt()+.13,t);
  float mask=max(smoothstep(1.31,1.43,border),.34+.66*opened);
  float bevel=bell((cut-.5)*9.)*mask;
  float shock1=forceAt(t),key=keyed(h.normal);
  float shine=gloss(h.normal,h.view,66.);
  vec3 sky=reflect(-h.view,h.normal);
  vec3 ray=refract(-h.view,h.normal,.64);
  float band=bell((sky.y-sky.z*.35-.2)*8.);
  float volume=strata(3.*h.rest+ray*1.85+1.6*n+uPattern);
  float split=bell((volume-.46)*18.);
  vec3 hue=mix(uDeep,uBody,n*.39+bevel*.46+floor(h.part)*.075);
  vec3 color=hue*(.14+.31*key+.75*bevel+.52*split+.42*volume);
  color+=mix(uBody,uGlow,.35)*((.081+.48*mask)*rim+.82*shine+.56*band);
  vec2 rays=plates(vec3(h.rest.xy*3.46,uPattern));
  float cracks=bell((rays.y-rays.x)*31.)*opened;
  vec3 spectrum=.51+.49*cos(ray.y*11.+14.*volume+vec3(0.,2.1,4.2));
  color+=spectrum*split*(.22+.33*band)+uBody*cracks*.34;
  float after=outAt(.08,1.42,t-splitAt());
  vec3 hot=vec3(1.,.51,.045);
  color+=hot*(.97*opened*bevel+(.19*split+.88*rim)*shock1*uPower)*after;
  color+=hot*shock1*1.9*uPower*bell(1.33*r);
  color+=vec3(1.,.34,.04)*bell((h.pos.y-.1)*5.);
  return vec4(color,1.);
}
`

export const formNeedles=train+`
void pose(inout vec3 p,inout vec3 n){
  float start=uT-uHit-seat.w;
  float age=max(0.,uT-splitAt()-trait.x*.17);
  if(start<0.||age>2.19){p=vec3(0.);return;}
  float grow1=grow(start,4.93)*seat.y;
  float fly=grow(age,3.8);
  p.xz*=trait.z;
  n.xz/=trait.z;
  p.y-=.53;
  mat2 tip=spun((trait.y-.5)*age*11.);
  p.xy=tip*p.xy;n.xy=tip*n.xy;
  p.y+=.53;
  p*=grow1;
  p.y+=fly*(.41+trait.z*.86);
  mat2 turn1=spun(seat.z);
  p.yz=turn1*p.yz;n.yz=turn1*n.yz;
  mat2 face=spun(seat.x);
  p.xy=face*p.xy;n.xy=face*n.xy;
  mat2 lean=spun(inclination(uT));
  p.xz=lean*p.xz;n.xz=lean*n.xz;
  p.x+=fly*1.83*(.53+trait.w);
  p.y+=age*(1.41+2.6*trait.y-4.17*age);
  p.z*=outAt(.42,1.56,age);
  p+=focus;
}
`
export const quartz=train+`
vec4 paint(Hit h){
  if(h.pos.y<.024)discard;
  vec3 n=normalize(h.normal),sky=reflect(-h.view,n);
  float l=clamp(h.rest.y,0.,1.);
  float bevel=h.edge;
  float stria=strata(h.rest*vec3(20.,4.,20.)+h.trait.y);
  float sheen=gloss(n,h.view,57.)+bell((sky.y-.51)*8.);
  vec3 hue=mix(uDeep,uBody,l*.61+.37*keyed(n));
  vec3 gold=vec3(1.,.46,.052);
  float surge=forceAt(uT-.16*l);
  vec3 c=hue*(.38+.52*stria+.52*keyed(n));
  c+=mix(hue,uGlow,.49)*(.42*bevel+.74*sheen+.31*fresnel(n,h.view,2.3));
  c+=gold*uPower*(surge*(.43+.58*bevel)+.29*bell((l-.95)*7.));
  return vec4(c,1.);
}
`
