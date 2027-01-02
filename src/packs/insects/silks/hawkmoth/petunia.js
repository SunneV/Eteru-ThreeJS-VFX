import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {light} from '../../cuticle.js'

// The tube, sepals, stalk and droplet are driven by one bent stem.
// Local +z runs out through the throat, +x towards the upper lip.
const flower=frame+`
uniform vec4 uFlower[2],uFeeding;
vec3 normalOf(float i){
  return normalize(vec3(-.727*uDirection,.716,.169+i*.087));
}
vec3 locate(float i){
  vec4 f=uFlower[int(i)];
  return f.xyz-.048*normalOf(i)*f.w;
}
mat3 frameOf(float i){
  vec3 d=normalOf(i);
  vec3 x=normalize(vec3(d.y*uDirection,-d.x*uDirection,0.));
  return mat3(x,normalize(cross(d,x)),d);
}
vec3 stemAt(float i,float t){
  vec3 neck=locate(i)-normalOf(i)*.611;
  vec3 base=vec3(neck.x+uDirection*(.137+.217*i),0.,neck.z-.077-.46*i);
  vec3 bow=vec3(.236*uDirection,.016,-.079);
  return mix(base,neck,t)+sin(3.141593*t)*bow;
}
`
const corolla=flower+`
vec3 surface(vec2 q){
  float i=seat.x;
  float a=q.x*turn+.386*uPattern+.438*i,t=q.y;
  float lobe=cos(5.*a),edge=smoothstep(.45,1.,t);
  float flute=.112*lobe+.035*sin(10.*a+.417)+.017*sin(35.*a);
  float r=.054+.176*t+.599*pow(t,3.54);
  float scallop=.06*lobe-.024*cos(10.*a);
  float ripple=edge*edge*(.025*sin(22.*a+1.172)+.006*sin(33.*a));
  float flutter=(.011+.031*uFeeding[int(i)+1])*sin(3.*a+11.089*uT)+.013*sin(1.7*uT+a);
  r*=1.+flute*(1.-edge)+scallop*edge;
  float y=-.724+1.048*(1.-pow(max(.0,1.-t),1.76));
  y+=.029*lobe*(1.-edge)+edge*(flute*.51+ripple+.071*lobe+flutter);
  vec3 bloom=vec3(unitAt(a)*r,y);
  return locate(i)+frameOf(i)*bloom;
}
`
const velvet=light+`
uniform vec4 uFlower[2];
vec4 paint(Hit h){
  float i=h.seat.x,t=h.uv.y,a=h.uv.x*turn+.386*uPattern+.438*i;
  vec2 p=unitAt(a);
  float fine=lattice(vec3(121.*t,p*139.)),marble=lattice(vec3(t*11.,p*19.+uPattern));
  float segment=abs(sin(a*2.5));
  float v=segment+.043*marble+.031*sin(11.*t);
  float vein=ink(v,.057)+.371*ink(v-.087,.014);
  float fork=ink(sin(29.*a-18.*t+1.14*marble),.149);
  float star=1.-smoothstep(.021,.291,v+.486*(t-.863));
  float skirt=smoothstep(.481,.912,t);
  vec3 inside=mix(vec3(.092,.007,.081),vec3(.203,.002,.081),i);
  vec3 petal=mix(vec3(.426,.061,.91),vec3(.976,.027,.184),i);
  vec3 rim=mix(vec3(.809,.494,.994),vec3(.981,.37,.474),i);
  vec3 c=mix(inside,petal,skirt*(.76+.331*marble));
  c=mix(c,rim,.393*star+.519*smoothstep(.932,1.,t));
  c=mix(c,inside,.563*vein+.339*fork);
  c=mix(c,vec3(.96,.694,.147),.921*bell((t-.496)*5.31));
  c*=.886+.212*fine;
  float diffuse=keyed(h.normal);
  float edge=fresnel(h.normal,h.view,2.1);
  c*=.39+.79*diffuse+.176*backlit(h.normal);
  c+=rim*(.092*edge+.158*gloss(h.normal,h.view,29.))+.029*star;
  return vec4(c,1.);
}
`

function centre({group,detail,uniforms},pair){
  const m=model(detail)
  for(let i=0;i<5;i++){
    const a=6.283*i/5,r=.107
    const x=r*Math.cos(a),y=r*Math.sin(a),z=.111+.031*Math.sin(i*3.149)
    m.line(1,[[x*.544,y*.544,-.223],[x*.683,y*.683,-.025],[x,y,z]],s=>.013-.006*s)
    m.oval(2,[x,y,z],[.026,.024,.049],.22,.11,detail.pick(11,7,5))
  }
  m.oval(3,[0,0,0],[.103,.103,.119],0,0,detail.pick(27,16,8))
  bodies(group,{name:'Petunias · stamens and receding nectar',side:DoubleSide,detail,uniforms,
    geometry:m.finish(),copies:pair,pose:flower+`
void pose(inout vec3 p,inout vec3 n){
  float i=seat.x;
  mat3 basis=frameOf(i);
  vec4 f=uFlower[int(i)];
  n=basis*n;
  if(part>2.5){
    p=f.xyz+basis*p*(.097+.903*pow(f.w,.5));
  }else p=locate(i)+basis*p;
}
`,paint:light+`
vec4 paint(Hit h){
  vec3 c=mix(vec3(.94,.741,.351),vec3(.96,.415,.012),step(1.5,h.part));
  if(h.part>2.5){
    float bevel=fresnel(h.normal,h.view,2.);
    float glint=gloss(h.normal,h.view,133.);
    vec3 n=reflect(-h.view,h.normal);
    c=mix(vec3(.496,.133,.008),vec3(1.,.806,.151),smoothstep(-.4,.74,-n.y));
    return vec4(c+uGlow*(.72*bevel+1.62*glint+.314*sky(h.normal,h.view)),1.);
  }
  return vec4(lacquer(h,c,41.)+.136*uGlow,1.);
}
`})
}

function foliage({group,detail,uniforms,own,roll},pair){
  surface(group,{name:'Petunias · curved flexible pedicels',detail,uniforms,copies:pair,
    columns:detail.pick(14,9,6),rows:detail.pick(34,21,12),closed:true,
    shape:flower+`
vec3 surface(vec2 q){
  float t=q.y;
  vec3 p=stemAt(seat.x,t);
  float r=.062-.033*t+.021*bell((t-.993)*17.);
  p.xz+=r*unitAt(q.x*turn);
  return p;
}
`,paint:light+`
vec4 paint(Hit h){
  vec3 c=mix(vec3(.024,.068,.011),vec3(.136,.31,.033),h.uv.y);
  return vec4(lacquer(h,c,34.),1.);
}
`})
  const leaves=copiesOf(own.count+10,i=>{
    const sepal=i<10
    return [[i%2,sepal?1:.178+.603*(i-10)/own.count,2.399*i,Number(sepal)],
      [roll.range(.716,1.167),roll.range(-.16,.06),0,0]]
  })
  surface(group,{name:'Petunias · green calyces and ovate leaves',detail,uniforms,copies:leaves,
    columns:detail.pick(28,14,9),rows:detail.pick(15,9,5),shape:flower+`
vec3 surface(vec2 q){
  float i=seat.x,a=seat.z,v=2.*q.y-1.,t=q.x;
  float blade=pow(max(0.,sin(t*3.141593)),.814);
  vec3 p=stemAt(i,seat.y);
  if(seat.w>.5){
    vec3 k=vec3(spun(a)*vec2(.166*t+.027,.061*v*blade),t*.462);
    return p+frameOf(i)*k;
  }
  float curl=.266*t-.398*t*t+.227*blade+.051*sin(uT*3.821+a)*t;
  p.xz+=spun(a)*vec2(.956*t,.249*v*blade)*trait.x;
  p.y+=curl+trait.y*t+.064*v*v*blade;
  return p;
}
`,paint:light+`
vec4 paint(Hit h){
  float t=h.uv.x,v=abs(h.uv.y-.5);
  float lines=ink(v,.024)+.324*ink(sin(t*29.-v*7.),.133);
  float speck=lattice(h.pos*57.+uPattern);
  vec3 c=mix(vec3(.012,.062,.019),vec3(.147,.328,.016),.441*t+.126*speck+.51*lines);
  return vec4(lacquer(h,c,36.)+.048*uGlow*backlit(h.normal),1.);
}
`})
}

export function flowers(s){
  const pair=copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])
  surface(s.group,{name:'Petunias · two ruffled trumpets',detail:s.detail,uniforms:s.uniforms,
    copies:pair,columns:s.detail.pick(154,94,52),rows:s.detail.pick(47,32,19),
    shape:corolla,paint:velvet,closed:true})
  centre(s,pair)
  foliage(s,pair)
}
