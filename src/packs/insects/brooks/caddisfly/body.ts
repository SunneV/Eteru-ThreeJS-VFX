import {DoubleSide} from 'three'
import {bodies} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {bodyFrame} from '../../armature.js'
import {eyes} from '../../cuticle.js'
import {legs} from '../limbs.js'

function thorax(m,d){
  m.hull(1,[[-.58,.018,.13,.099,.094],[-.42,.009,.167,.138,.136],
    [-.265,-.002,.177,.155,.139],[-.113,.004,.161,.148,.156],
    [.07,.017,.169,.138,.147],[.192,.02,.146,.114,.132],[.243,.025,.089,.092,.084]])
  for(let i=0;i<3;i++){
    const x=-.177+.157*i,w=[.119,.174,.179][i]
    m.hull(2+i*.1,[[x-.073,.047,w*.836,.092,.018],[x-.048,.033,w,.133,.036],
      [x+.037,.026,w*1.049,.143,.042],[x+.09,.047,w*.855,.107,.017]])
    for(const s of [-1,1]){
      const z=s*w
      m.line(2.4,[[x-.067,.062,z*.804],[x-.019,.072,z*.956],[x+.038,.066,z*.987],
        [x+.063,.058,z*.928]],q=>.011-.006*q,6)
      m.oval(2.7,[x+.029,-.067,z*.714],[.079,.077,.064],.11,.079*s,d.pick(16,11,7))
      m.oval(2.87,[x+.021,.124,z*.723],[.024,.018,.019],0,0,d.pick(11,7,5))
    }
  }
}

function head(m,d){
  m.hull(3,[[.169,.019,.099,.092,.114],[.218,.023,.163,.157,.128],
    [.328,.032,.198,.188,.19],[.418,.007,.177,.178,.176],
    [.513,-.023,.116,.097,.119],[.541,-.041,.083,.061,.071]])
  m.oval(3.2,[.486,.019,0],[.091,.084,.11],-.714)
  m.oval(5,[.496,-.091,0],[.089,.066,.094],-.23)
  for(const s of [-1,1]){
    const at=(x,y,z)=>[x,y,z*s]
    m.line(3.44,[at(.225,.143,.041),at(.293,.188,.06),at(.386,.166,.089),
      at(.469,.083,.105)],q=>.009+.003*Math.sin(6.7*q),12)
    m.oval(3.74,at(.384,.069,.154),[.076,.071,.047],-.118,-.154*s,d.pick(17,11,7))
    // Larval stemmata form a cluster of simple lenses, not a compound eye.
    for(let i=0;i<6;i++){
      const a=i*2.39,r=i===0?0:.036
      const x=.401+r*Math.sin(a),y=.071+r*Math.cos(a),z=.196-.41*(x-.393)
      m.oval(4,at(x,y,z),[.022,.023,.016],-.129,.281*s,d.pick(14,9,5))
    }
    m.line(5, [at(.488,-.041,.074),at(.555,-.117,.089),at(.618,-.137,.052),at(.625,-.121,.009)],
      q=>.051-.046*q,11)
    m.line(6,[at(.482,-.126,.081),at(.527,-.168,.117),at(.588,-.194,.126),
      at(.617,-.19,.114)],q=>.024-.016*q,9)
    m.line(6,[at(.498,.043,.081),at(.532,.047,.124),at(.567,.05,.13)],q=>.013-.012*q,6)
    for(let i=0;i<d.pick(13,8,4);i++){
      const a=i*.717
      m.line(6.51,[at(.427,.076*Math.cos(a),.143),at(.47,.087*Math.cos(a),.174),
        at(.51,.092*Math.cos(a)-.011,.204)],q=>.0028-.0026*q,3,3)
    }
  }
}

export const casePose=frame+bodyFrame+`
uniform mat3 uWhorl;
uniform vec4 uCase;
void face(inout vec3 p,inout vec3 n){
  p.x-=.206;
  p.xy=spun(uJoints.y)*p.xy;n.xy=spun(uJoints.y)*n.xy;
  p.xz=spun(uJoints.x)*p.xz;n.xz=spun(uJoints.x)*n.xz;
  p.x+=.206;
}
`
const pose=casePose+`
void pose(inout vec3 p,inout vec3 n){
  if(part>2.9){
    float bite=uTools.w;
    float tip=smoothstep(.484,.62,p.x);
    if(abs(part-5.)<.037){
      p.z*=1.+tip*(.65*uJoints.z-.47*bite);
      p.y-=.03*tip*(uJoints.z-.57*bite);
    }
    if(abs(part-6.)<.034){
      p.y+=tip*(.016*sin(uT*9.17+sign(p.z)*1.64)-.039*bite);
      p.z+=tip*.019*sin(uT*8.46+uPattern);
    }
    face(p,n);
  }
  float rear=smoothstep(.156,.568,-p.x);
  carry(p,n);
  if(rear>.0){
    vec3 inside=uCase.xyz+uWhorl*vec3(.039,-.641,0.)*uCase.w;
    inside.x*=uDirection;
    p=mix(p,inside+(uAttitude*vec3(0.,position.y,position.z))*uChest.w,rear);
  }
}
`

const coat=eyes+`
vec4 paint(Hit h){
  vec3 p=h.rest;
  float grain=strata(72.*p+uPattern);
  float spot=smoothstep(.681,.813,lattice(p*27.+uPattern));
  float tag=h.part;
  float pale=smoothstep(-.19,.33,p.x+.26*p.y);
  vec3 dye=mix(vec3(.096,.028,.007),vec3(.732,.28,.047),.731*grain+.39*pale);
  if(tag>2.91&&tag<3.41){
    float stripe=abs(p.z)-.051-.193*(p.x-.311);
    float cheek=smoothstep(.008,.127,p.y);
    float soot=bell(stripe*49.)*cheek+.61*spot;
    dye=mix(dye,vec3(.107,.036,.009),clamp(soot,0.,.84));
    dye+=vec3(.174,.132,.052)*cheek*bell(p.z*29.);
  }
  if(tag<1.53)dye=vec3(.742,.643,.396)*(.719+.432*grain);
  if(abs(tag-2.4)<.035||abs(tag-3.44)<.04)dye=vec3(.822,.521,.183);
  if(abs(tag-2.87)<.046||abs(tag-3.74)<.026||abs(tag-5.)<.046)dye=umber();
  if(abs(tag-6.)<.054)dye=vec3(.363,.141,.032);
  if(abs(tag-4.)<.011){
    float shine=gloss(h.normal,h.view,87.);
    float rim=fresnel(h.normal,h.view,2.77);
    return vec4(vec3(.009,.013,.017)+shine*vec3(.652,.873,.927)+rim*vec3(.027,.079,.084),1.);
  }
  vec3 c=lacquer(h,mix(dye,umber(),.473*spot),71.);
  return vec4(c+vec3(.011,.044,.069)*sky(h.normal,h.view),1.);
}
`
export function body(s){
  const {group,detail,uniforms}=s,m=model(detail)
  thorax(m,detail)
  head(m,detail)
  bodies(group,{name:'Caddisfly · shield plates and clusters of six stemmata',detail,uniforms,
    side:DoubleSide,geometry:m.finish(),paint:coat,pose})
  legs(s,[1.049,1.016,1.092],1.195,.296,false)
}
