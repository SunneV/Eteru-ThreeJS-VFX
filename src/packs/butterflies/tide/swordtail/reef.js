import {copiesOf,mark} from '../../../../core/formKit/parts.js'
import {frame} from '../../habitat.js'
import {droplets,sheet} from '../water.js'

// Branches carry offsets from a shared centreline. Child offsets start
// exactly on the parent, including while its whole fan is opening.
function fan(s){
  const {roll:r,own:{count,layout}}=s
  const rods=[]
  for(let i=0;i<count;i++){
    rods.push([[i,0,1,.119],[0,0,0,0]])
    const limbs=5+layout
    for(let j=0;j<limbs;j++){
      const side=j%2?1:-1
      const root=.15+.61*(j+r.range(-.31,.27))/limbs
      const reach=root+r.range(.16,.33)
      const x=side*r.range(.27,.58),z=r.range(-.34,.31)
      rods.push([[i,root,reach,r.range(.054,.103)],[0,0,x,z]])
      for(let k=0;k<2;k++){
        const along=r.range(.23,.36)+k*.32
        const base=root+(reach-root)*along
        const end=base+r.range(.091,.24)
        const tx=x*along+side*(k?-.055:r.range(.14,.29))
        rods.push([[i,base,end,r.range(.034,.063)],[x*along,z*along,tx,z*along+r.range(-.22,.23)]])
      }
    }
  }
  return copiesOf(rods.length,i=>rods[i])
}

const hinges=`
vec3 foot(float i){
  vec3 p=landing(i);
  p.y=.042;
  p.x*=.88;
  p.z*=.87;
  return p;
}
vec3 joint(float i,float v){
  vec3 tip=landing(i);
  float side=sign(tip.x);
  float age=uT-uBirth-.23*v+.11*sin(4.2*i+uPattern);
  float young=smoothstep(.0,.91,uT-.29*v-.19*abs(sin(i)));
  float pivot=smoothstep(-.43,.055,uT-uBirth-.085*v+.041*sin(4.2*i+uPattern));
  float beat=uT-uLaunch-.09*v;
  float retreat=pivot*outAt(.33,.9,beat);
  float flex=smoothstep(.0,.22,beat)*outAt(.22,.74,beat);
  float spring=sin(6.7*max(.0,age))*exp(-max(.0,age)*2.58);
  float time=max(.0,uT-uHit-.06*v);
  float sway=sin(8.42*time)*exp(-2.39*time);
  float retire=smoothstep(uReturn+.42,uDuration,uT+.077*sin(i));
  vec3 clasp=vec3(side*.068,uOrigin,-.014);
  tip=mix(mix(tip,clasp,i<1.5?1.:.34),tip,pivot);
  tip.x+=side*(.29*spring+.36*sway+.27*flex)*uPath;
  tip.y-=.25*retreat+.19*flex;
  tip.z-=.27*retreat;
  vec3 p=mix(foot(i),tip,(1.-retire*.49)*young*v);
  p.x+=.16*sin(v*7.+uPattern+i)*sin(v*3.14159);
  p.z+=.17*cos(v*5.31+i)*sin(v*3.14159);
  // Keep the roots planted. The returning tail passes behind the
  // opposite fan, so its branches lean forward until the turn clears.
  float wash=smoothstep(.0,.41,beat)*outAt(1.38,1.76,beat)*v*(2.-v);
  p.xz+=wash*vec2(.41*side,.63*mod(i,2.));
  p.y+=.057*(spring+sway)*v;
  return p;
}
`
const antler=hinges+`
vec3 surface(vec2 q){
  float i=seat.x,a=q.x*turn,r=seat.w;
  float f=q.y;
  float t=mix(seat.y,seat.z,f);
  vec3 centre=joint(i,t);
  float heal=smoothstep(.0,.44,uT-.34*t-.12*abs(sin(i)));
  centre.xz+=mix(trait.xy,trait.zw,f)*heal;
  float polyps=.093*sin(5.*a+f*7.+i)+.063*sin(f*16.+i*2.7);
  float radius=r*(1.21-.56*f+polyps+.21*bell((f-.93)*14.))*heal;
  radius*=outAt(.91,1.,f);
  centre.xz+=unitAt(a)*radius;
  return centre;
}
`
const stipple=frame+`
vec4 paint(Hit h){
  float i=h.seat.x,v=h.uv.y;
  float height=mix(h.seat.y,h.seat.z,v);
  float lit=keyed(h.normal);
  float grain=lattice(h.pos*12.+uPattern);
  float pore=bell((grain-.69)*17.);
  float side=.5+.5*cos(i*2.4+uPattern);
  float pulse=bell((uT-uHit-.31*(1.-height)-.14)*5.);
  float settle=bell((uT-uReturn-.56*(1.-height))*5.);
  float pearl=bell((v-.93)*15.);
  vec3 base=mix(uDeep*.61,uBody,.049+.17*height+.061*grain);
  vec3 branch=mix(base,vec3(.81,.133,.102),.59*side*side+.23*v*side);
  vec3 c=branch*(.32+.77*lit+.31*pore)*(.56+.58*height);
  c+=mix(uBody,uGlow,.34+.53*side)*(.23*pearl+.068*grain+.17*gloss(h.normal,h.view,33.));
  c+=uGlow*(pulse*.32+settle*.61)*(.23+.53*height+.28*pearl+.22*pore);
  float fade=smoothstep(uReturn+.18,uDuration-.039,uT);
  float erosion=outAt(.0,.15,fade*1.6-(.52*height+.52*grain+.31));
  return vec4(c,erosion*smoothstep(.0,.41,uT-.37*height)*outAt(uDuration-.24,uDuration-.038,uT));
}
`

// Fluted colonies curl upwards around the base of each fan.
const cups=hinges+`
vec3 surface(vec2 q){
  float a=q.x*turn,v=q.y,i=seat.x;
  vec3 p=foot(i);
  p.xz+=unitAt(seat.y*turn)*(.18+.43*trait.z);
  float wave=.12*sin(7.*a+uPattern)+.067*cos(13.*a+seat.z*6.);
  float spread=smoothstep(.0,.72,uT-.23*seat.w);
  float r=(.13+.73*v*v)*(.37+.39*seat.z)*spread;
  p.xz+=unitAt(a)*(r*(1.+wave));
  p.y+=spread*(.117+v*(.13+.28*trait.y)+r*wave);
  p.y+=r*.067*sin(a*4.+uPattern)+.09*bell((uT-uHit-.29)*5.);
  return p;
}
`
const scales=frame+`
vec4 paint(Hit h){
  float v=h.uv.y;
  float n=lattice(vec3(h.pos*5.8+uPattern));
  float whisker=.5+.5*cos(h.uv.x*turn*32.+v*4.);
  float vein=ink(fract(v*5.+.44*n)-.54,.032);
  float glow=bell((uT-uReturn-.36)*4.);
  vec3 c=mix(uDeep*.41,uBody,.044+.18*n*v+.048*whisker+.061*vein);
  c*=.43+.75*keyed(h.normal);
  c+=mix(uBody,uGlow,.34)*smoothstep(.76,1.,v+.048*n)*(.27+.61*glow);
  float fade=outAt(.28,1.08,uT-uReturn+.35*(n-.5));
  return vec4(c,.87*fade*smoothstep(.0,.45,uT)*outAt(uDuration-.22,uDuration-.037,uT));
}
`
const shelf=frame+`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(1.41*p,uPattern+uT*.33));
  float lens=bell((lattice(vec3(p*3.+1.97*n,uT))-.48)*17.);
  float ray=bell((abs(p.x)-2.11-.35*sin(2.*p.y))*1.76);
  float rush=bell((r-3.72*grow(uT-uHit,2.4))*2.8)*outAt(.6,1.7,uT-uHit);
  float sun=bell((p.x+.41*sin(3.*p.y+uPattern))*1.81);
  float sand=lattice(vec3(15.*p,uPattern));
  float pulse=bell((r-2.67*grow(uT-uBirth,2.1))*4.3)*outAt(.61,1.39,uT-uBirth);
  vec3 c=uDeep*.44+uBody*(.013+.019*ray+.081*lens*n+.086*rush+.041*sun*n);
  c+=uGlow*(.086*pulse+.054*sun*lens+.017*sand*n);
  float ease=outAt(2.51,4.27,r+.71*(n-.5)+.22*p.y);
  return vec4(c,ease*smoothstep(.0,.75,uT)*outAt(uDuration-.93,uDuration-.04,uT));
}
`
const stones=`
vec3 surface(vec2 q){
  float a=q.x*turn,r=q.y;
  vec3 p=landing(seat.x);
  p.xz*=.86;
  vec2 offset=unitAt(turn*seat.y)*(.73*trait.x);
  float width=.35+.44*seat.z;
  float variation=.064*sin(7.*a+trait.y*5.)+.093*cos(3.*a+uPattern);
  float layer=smoothstep(.0,.56,uT-.043*seat.w);
  p.xz+=offset+unitAt(a)*r*(width+variation);
  float dome=.12+.21*trait.z;
  p.y=.031+layer*dome*(1.-r*r)+r*variation*.38;
  return p;
}
`
const rock=frame+`
vec4 paint(Hit h){
  vec3 p=h.pos*7.7+uPattern;
  float n=strata(p);
  float shell=lattice(p*3.+n);
  float spot=bell((shell-.65)*17.)*smoothstep(.42,.82,n);
  float light=keyed(h.normal);
  float edge=smoothstep(.16,.88,h.uv.y);
  vec3 c=mix(uDeep*.31,uBody,(.022+.077*n*n+.073*spot)*(.43+.61*light));
  c+=uGlow*n*edge*(.014+.076*spot);
  float fade=outAt(uReturn+.04,uDuration-.041,uT+.47*(n-.38));
  return vec4(c,fade*smoothstep(.0,.33,uT)*outAt(.67,1.,h.uv.y)*outAt(uDuration-.24,uDuration-.039,uT));
}
`

export function reef(s,landing){
  const {group,detail,uniforms}=s
  const roots=mark(group,{name:'Caustic light between the colonies',radius:4.63,uniforms,detail,paint:shelf})
  const ramp=sheet(s,'Submerged limestone under the staghorns',[23,16,10],[9,6,4],frame+landing+stones,rock,
    {closed:true,order:1,copies:droplets(s,s.own.count*5,844)})
  const base=sheet(s,'Fluted brackets of the reef',[46,29,18],[10,7,4],frame+landing+cups,scales,
    {closed:true,order:2,copies:droplets(s,s.own.count*3,840)})
  const branches=sheet(s,'Branching staghorn fans',[9,7,5],[16,11,7],frame+landing+antler,stipple,
    {closed:true,order:3,copies:fan(s)})
  branches.material.depthWrite=true
  return [[roots],[ramp],[base],[branches]]
}
