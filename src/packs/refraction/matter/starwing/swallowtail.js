import {DoubleSide,SphereGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {flaps} from '../../../../core/formKit/flaps.js'
import {limb,loft,merged} from '../../../../core/formKit/solids.js'
import {colors,hours} from './escapement.js'
import {clockwork} from './clockwork.js'
import {fallingStars,stardust} from './stardust.js'

function anatomy(detail){
  const sections=[[-.88,0,.026,.043,.043],[-.64,0,.076,.085,.085],
    [-.18,0,.088,.103,.103],[.01,0,.137,.14,.14],[.19,0,.115,.139,.11],
    [.24,0,.083,.086,.093],[.36,0,.124,.091,.114],[.43,0,.061,.071,.071]]
  const pieces=[loft(sections,{sides:detail.pick(18,12,8)}).rotateX(-Math.PI*.5)]
  const finish=[0],sides=detail.pick(7,6,4)
  for(const s of [-1,1]){
    const curl=[[.043,.39,0],[.15,.66,.09],[.421,.862,.19],[.48,.943,.175],[.43,.97,.141]]
    pieces.push(limb(curl.map(([x,y,z])=>[s*x,y,z]),{
      sides,rows:detail.pick(21,15,9),radius:v=>.015+.017*Math.pow(v,9)}))
    pieces.push(new SphereGeometry(1,sides+1,sides).scale(.052,.073,.043).translate(.086*s,.37,.056))
    finish.push(1,2)
    for(let i=0;i<3;i++){
      const y=.18-i*.14
      pieces.push(limb([[s*.04,y,.08],[s*.14,.8*y,.17],[s*(.22+i*.021),2.1*y-.1,.28]],
        {sides,rows:detail.pick(6,5,3),radius:v=>.017-.014*v}))
      finish.push(3)
    }
  }
  // A coiled proboscis in front of the head, with a pair of small palps.
  const proboscis=[[0,.31,.06],[0,.31,.143]]
  for(let i=0;i<17;i++){
    const a=2.61*Math.PI*i/16,r=.061-.0026*i
    proboscis.push([0,.255+r*Math.cos(a),.189+r*Math.sin(a)])
  }
  pieces.push(limb(proboscis,{sides,rows:detail.pick(35,21,11),radius:v=>.011-.006*v}))
  finish.push(1)
  for(const s of [-1,1]){
    pieces.push(limb([[s*.04,.29,.066],[s*.049,.326,.153],[s*.061,.402,.163]],
      {sides,rows:detail.pick(8,6,4),radius:v=>.018-.006*v}))
    finish.push(1)
  }
  return merged(pieces,(g,i,index)=>finish[index])
}

const leaves=colors+hours+`
float shedAt(vec2 uv,float down,float side){
  vec3 p=vec3(uv*vec2(16.,21.),uPattern+down*7.+side);
  return 6.72+1.32*(1.-uv.x)+.29*(lattice(p)-.5)+.12*sin(uv.y*8.+uPattern);
}
`
const fold=leaves+`
float raised(float t){return smoothstep(2.87,4.41,t);}
float settle(float t){return smoothstep(7.74,8.35,t);}
vec3 tilt(vec3 p,float t,float home){
  p.xy=spun(uDirection*1.67*home*(1.-home))*p.xy;
  p.yz=spun(-.16+.08*sin(4.6*t)-1.21*home)*p.yz;
  p.xz=spun(uDirection*(.14+.24*sin((t-4.8)*1.83)+1.23*home))*p.xz;
  return p;
}
vec3 stageAt(vec3 p,float t){
  p.y-=2.6;
  float home=settle(t);
  if(home>.0)p-=home*vec3(flapAt(8,t).yx,-.12);
  p*=smoothstep(2.91,4.02,t);
  p=tilt(p,t,home);
  p.y+=mix(.23+2.86*raised(t)+.1*sin(3.*t),.23,home);
  p.x+=uDirection*(1.-home)*(.43*sin((t-5.31)*1.4)+.94*home);
  return p;
}
vec3 glassAt(vec2 uv,float k,float side,float t){
  float s=uv.x,v=uv.y;
  vec4 motion=wingFree(k,side,t);
  float span=smoothstep(.07,.38,v);
  float scallop=.5+.5*cos(turn*v*uCount);
  float a=1.24-1.51*v+uLayout*.057;
  float r=.42+3.39*span+.58*bell((v-.43)*12.);
  r-=1.64*smoothstep(.47,1.08,v)+.13*scallop;
  float tail=.0;
  if(k>.5){
    a=.26-v*1.83;
    r=.48+2.26*smoothstep(.0,.32,v)-1.81*smoothstep(.56,1.,v);
    r-=.19*scallop;
    tail=bell((v-.71)*25.)*(1.12+.2*uLayout);
    if(uLayout>1.5)tail+=.74*bell((v-.843)*34.);
    r+=tail;
  }
  float bend=s*(1.-s);
  a+=(.21-.31*v)*bend;
  vec2 p=unitAt(a)*r*s;
  p.x*=.57*uSize+.64;
  p.y*=.87;
  float depth=.33*bend+.03*scallop*s*s-.15*k;
  float loose=s*tail;
  p+=motion.xy*loose*.33;
  depth+=loose*motion.x*.28;
  p*=.31+.69*motion.z;
  return borne(vec3(hinge[int(k)].xy+p,depth),k,side,s,v,t);
}
vec3 wingAt(vec2 uv,float k,float side,float t){
  vec3 p=stageAt(glassAt(uv,k,side,t),t);
  float unroll=uv.x*outAt(3.43,4.07,t);
  p.y+=unroll*(.37+(1.-k)*(1.56-1.42*uv.y));
  p.x+=unroll*side*(.78-.24*uv.y);
  p.z-=unroll*.37;
  return p;
}
`
const wing=`
vec3 surface(vec2 q){
  if(uT<2.91||uT>8.34)return vec3(0.);
  return wingAt(q,seat.x,seat.y,uT);
}
`

const wingPaint=leaves+`
vec4 paint(Hit h){
  float k=h.seat.x,side=h.seat.y,s=h.uv.x,v=h.uv.y;
  float lifeLeft=shedAt(h.uv,k,side)-uT;
  vec3 coordinates=vec3(s*11.,v*9.,k+uPattern);
  float noise=strata(coordinates),dust=lattice(coordinates*6.);
  float key=keyed(h.normal);
  float shimmer=fresnel(h.normal,h.view,1.8);
  float ribs=ribAt(s,v);
  float cell=fract(ribs)-.5;
  float black=ink(abs(cell)-.5,.042);
  // First the hinge, then lacquer spreading out from the metal ribs.
  float seal=uT-releaseTime(s,k)-.123*(.5-abs(cell))-.062*dust;
  if(seal<0.||lifeLeft<0.)discard;
  float net=ink(cell+.42,.013)*smoothstep(.25,.68,s);
  float rim=ink(1.-s,.052);
  float inner=ink(s-.839-.116*cell*cell,.007);
  float spots=bell(cell*5.7)*bell((s-.913)*47.);
  vec2 iris=vec2((s-.659)*8.1,(v-.49-.136*k)*11.8);
  float d=length(iris),pupil=outAt(.62,.81,d);
  float ring=ink(d-.82,.084);
  float hue=.066+.48*v+.32*k+.28*noise-.18*s+.13*shimmer+.05*sin(uPattern+2.3*uT+s*11.);
  float sheen=bell((noise+.13*dust-.66)*8.);
  float scales=lattice(coordinates*vec3(3.,7.,1.));
  vec3 lacquer=spectral(hue)*(.11+.29*key+.22*dust+.26*sheen+.14*scales);
  vec3 shade=mix(uDeep*.27,lacquer,.36+.64*bell((s-.63)*2.1));
  float flight=bell((uT-5.34-s*.41)*9.);
  float clutch=bell(seal*11.);
  float flush=flight+.35*clutch;
  float branch=ink(fract(2.*ribs+.56*sin(6.7*s))-.5,.015);
  vec3 gold=mix(vec3(.81,.24,.013),uGlow,.33+.51*noise);
  vec3 c=mix(shade,vec3(.008,.003,.022),clamp(.33*branch+.94*black+rim+.13*inner,0.,1.));
  c+=gold*(.58*net+.31*inner+spots*1.72+.85*ink(1.-s,.008));
  c+=flush*(.19*uGlow+gold*1.21*black)+gold*clutch*(.37+.54*black);
  c=mix(c,uDeep*.15,pupil);
  c+=gold*ring+uBody*(.41*ink(d-.53,.056)+.17*shimmer);
  c+=spectral(.88-.24*k)*ink(d-.46,.08)*.71;
  c+=uGlow*(.71*bell(length(iris-vec2(.17,.18))*6.)+.51*gloss(h.normal,h.view,29.));
  // Stagger highlights on neighbouring rows like overlapping scales.
  vec2 grid=vec2(s*111.,v*159.);
  grid.x+=.5*mod(floor(grid.y),2.);
  float grain=cellular(vec3(floor(grid),uPattern+k));
  float sweep=bell((s-.41*sin(3.21*uT+.44*side)-.53-.15*grain)*21.);
  float glimmer=smoothstep(.86,.99,grain)*sweep;
  c+=mix(gold,spectral(hue+.17),.52)*glimmer*(.38+.79*shimmer);
  c+=gold*bell(lifeLeft*13.)*1.21;
  return vec4(c,1.);
}
`
const crawl=`
void pose(inout vec3 p,inout vec3 n){
  float t=uT;
  if(t<2.91||t>8.46){p=vec3(0.);return;}
  vec4 body=flapAt(8,t);
  if(part==3.){
    float toe=smoothstep(.11,.29,p.z);
    p.x+=sign(p.x)*.033*toe*sin(t*7.3+12.*p.y);
    p.y+=.031*toe*cos(t*6.8+9.*p.y);
  }
  if(part==1.&&p.y>.43){
    float feeler=smoothstep(.43,.92,p.y);
    p.x+=feeler*.042*sin(3.2*t+8.*p.y+uPattern);
    p.z+=feeler*.046*cos(3.71*t+4.3*p.y);
  }
  p.yz+=body.z*vec2(-p.z,p.y);
  p.xy+=body.w*vec2(-p.y,p.x);
  n.yz+=body.z*vec2(-n.z,n.y);
  n.xy+=body.w*vec2(-n.y,n.x);
  p=stageAt(p+vec3(body.y,2.6+body.x,-.12),t);
  n=tilt(n,t,settle(t));
}
`
const enamel=colors+`
vec4 paint(Hit h){
  float rim=fresnel(h.normal,h.view,2.);
  float rings=ink(fract(h.rest.y*9.)-.15,.063)*outAt(-.17,.07,h.rest.y);
  vec3 gold=mix(vec3(1.,.32,.014),uGlow,keyed(h.normal));
  vec3 c=mix(uDeep*.37,gold,rings+.42*rim);
  if(h.part==1.||h.part==3.)c=gold;
  if(h.part==2.)c=mix(uDeep*.14,uBody,1.-rim)+uGlow*gloss(h.normal,h.view,18.)*2.;
  float shine=bell((uT-5.44+.26*h.rest.y)*5.);
  float dissolve=8.38-.32*abs(h.rest.y)+.137*(lattice(h.rest*15.+uPattern)-.5)-uT;
  c+=mix(gold,uGlow,.43)*smoothstep(7.8,8.33,uT)*.63;
  if(dissolve<0.||h.pos.y<.024)discard;
  c+=gold*(.38*shine+1.68*bell(dissolve*22.));
  c+=uGlow*.82*gloss(h.normal,h.view,34.);
  return vec4(c,1.);
}
`

export function butterfly(group,scene,tracks){
  const {detail,recipe,duration}=scene
  const flight=flaps([[.071,2.73,.26,3.54],[.081,2.54,-.58,2.55]])({
    seed:recipe.seed,seconds:duration,opens:2.99,hit:5.34,leaves:7.3})
  const base={uniforms:{...scene.uniforms,...flight.uniforms},detail}
  const moving=flight.code+fold
  const body=bodies(group,{...base,name:'Star bearer',geometry:anatomy(detail),pose:moving+crawl,paint:enamel,side:DoubleSide})
  const wings=surface(group,{...base,name:'Swallowtail wings',columns:detail.pick(35,21,15),rows:detail.pick(149,85,51),
    shape:moving+wing,paint:wingPaint,copies:copiesOf(4,i=>[[i>>1,i%2?1:-1,0,0],[0,0,0,0]])})
  const sources=fallingStars(tracks,scene.own.count)
  clockwork(scene,base,moving,tracks,sources)
  const dust=stardust(scene,base,moving,tracks,sources)
  return {body,wings,dust}
}
