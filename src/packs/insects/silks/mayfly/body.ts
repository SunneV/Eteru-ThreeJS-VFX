import {DoubleSide} from 'three'
import {bodies} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {bodyFrame,bonePlacement,limbs} from '../../armature.js'
import {model} from '../../model.js'
import {eyes,light} from '../../cuticle.js'
import {tergites,transform} from '../anatomy.js'
import {imaging,reflections,underWater} from './mirror.js'

function thorax(m){
  m.hull(0,[[-.327,-.035,.112,.13,.087],[-.263,-.041,.139,.161,.121],
    [-.092,-.008,.182,.193,.164],[.034,.033,.194,.217,.181],
    [.163,.014,.146,.204,.149],[.222,.017,.127,.106,.133]])
  for(const z of [-1,1]){
    m.oval(1,[-.052,.137,.129*z],[.186,.097,.066],.297,-.091*z)
    m.oval(1,[.082,.013,.158*z],[.113,.124,.057],-.411)
    m.oval(2,[-.184,.062,.141*z],[.093,.071,.052],-.229)
    m.line(2,[[.169,.067,.137*z],[.109,.162,.126*z],[.046,.204,.093*z],
      [-.102,.178,.099*z],[-.176,.111,.144*z]],u=>.011+.017*Math.sin(u*3.1))
    for(const x of [.196,-.016,-.181])m.oval(1,[x,-.089,.096*z],[.061,.069,.061],.629)
  }
  m.oval(3,[.262,.043,0],[.118,.113,.124],.271)
  m.oval(3,[.341,.069,0],[.142,.126,.168])
  m.oval(4,[.394,.006,0],[.081,.061,.079])
  for(const z of [-1,1]){
    m.oval(5,[.348,.128,.126*z],[.129,.161,.116],.237,.094*z)
    m.oval(6,[.443,.092,.067*z],[.043,.044,.036],.164)
    m.line(7,[[.401,.048,.077*z],[.489,.083,.086*z],[.632,.096,.134*z],
      [.727,.091,.18*z]],u=>.016-.012*u)
    m.line(23,[[-1.284,.003,.032*z],[-1.353,-.031,.066*z],[-1.421,-.026,.061*z],
      [-1.46,.009,.057*z]],u=>.014-.007*u)
  }
  m.oval(6,[.477,.073,0],[.028,.023,.027])
}

function abdomen(m){
  tergites(m,[[-.22,-.024,.121,.121,.123],[-.358,-.024,.113,.101,.106],
    [-.476,-.039,.109,.089,.092],[-.606,-.063,.104,.089,.09],
    [-.739,-.079,.096,.089,.087],[-.868,-.069,.093,.092,.091],
    [-1.008,-.052,.089,.089,.081],[-1.124,-.026,.082,.077,.068],
    [-1.232,.013,.072,.062,.059],[-1.326,.039,.056,.059,.053],
    [-1.394,.043,.039,.041,.046]])
}

const pose=transform+imaging+`
void pose(inout vec3 p,inout vec3 n){
  if(part>10.)abdomen(p,n,vec2(-.221,-.024),uJoints.w,.561*uTools.z);
  else if(part>2.5){
    if(part>6.5)p.y+=.076*uJoints.z*smoothstep(.424,.71,p.x);
    rotateHead(p,n,vec2(.222,.039),uJoints.x,uJoints.y,-.661*uEffort.w);
  }
  carry(p,n);
  p=mirror(p);
}
`
const coat=eyes+underWater+`
vec4 paint(Hit h){
  if(h.part>4.5&&h.part<6.5){
    float top=smoothstep(.117,.219,h.rest.y);
    float field=smoothstep(.11,.18,h.rest.y+.019*sin(14.*h.rest.x));
    vec3 c=glass(h)*(.848+.217*field)+vec3(.157,.056,.008)*top;
    c+=vec3(.119,.149,.138)*ink(h.rest.y-.142,.008);
    return reflection(h,vec4(c,1.));
  }
  float x=h.rest.x,y=h.rest.y,z=abs(h.rest.z);
  float scale=lattice(h.rest*128.+uPattern);
  vec3 dark=umber()+vec3(.042,.013,.001);
  vec3 c=mix(dark,vec3(.36,.086,.013),.48+.419*scale);
  if(h.part>10.){
    float station=floor(h.part+.5)-11.;
    float mid=.087*pow(abs(x+.733)*1.76,2.)-.071;
    float ticks[11]=float[11](.22,.358,.476,.606,.739,.868,1.008,1.124,1.232,1.326,1.394);
    int slab=min(9,int(station));
    float a=clamp((-x-ticks[slab])/(ticks[slab+1]-ticks[slab]),0.,1.);
    float taper=.068-.0036*station;
    float chevron=smoothstep(.021,.027,z)*smoothstep(.137,.171,a+.36*sin(station));
    float triangle=smoothstep(.317,.671,a)*smoothstep(.0,.023,taper*a-abs(z-.036));
    float belly=1.-smoothstep(-.068,.011,y-mid);
    float seam=ink(a-.076,.039);
    float pigment=clamp(.238*chevron+triangle+seam,0.,1.)*(1.-belly);
    c=mix(mix(uGlow,uBody,.176+.436*belly+.173*scale),dark,pigment);
    float spot=length(vec2((a-.513)*5.3,(y-mid+.021)*55.));
    c=mix(c,dark,(1.-smoothstep(.27,.64,spot))*.806);
    c+=uBody*.19*ink(a-.147,.019);
    if(h.part>22.)c=dark;
  }else if(h.part>6.5)c=honey();
  else c=mix(c,uBody,.41*ink(z-.124+.041*sin(15.*x),.019));
  return reflection(h,vec4(lacquer(h,c,52.)+.071*c,1.));
}
`

export function body({group,detail,uniforms}){
  const m=model(detail)
  thorax(m)
  abdomen(m)
  bodies(group,{name:'Mayfly · ten marked abdominal terga, ocelli and eyes',detail,uniforms,
    side:DoubleSide,geometry:m.finish(),pose,paint:coat,copies:reflections(1,()=>[0,0,0,0])})
  const poseLeg=frame+imaging+bodyFrame+bonePlacement+`
void pose(inout vec3 p,inout vec3 n){placeLimb(p,n);p=mirror(p);}
`
  bodies(group,{name:'Mayfly · elongated forelegs and four short legs',detail,uniforms,
    geometry:limbs(detail),side:DoubleSide,copies:reflections(6,i=>[i,i%2?1:-1,i<2?.236:.287,0]),
    pose:poseLeg,paint:light+underWater+`
vec4 paint(Hit h){
  float bar=ink(h.rest.y-.89,.071)+.74*ink(h.rest.y-.09,.06);
  float pad=smoothstep(1.819,3.,h.part);
  vec3 c=mix(honey(),umber(),clamp(.113+.719*bar+.34*pad,0.,1.));
  return reflection(h,vec4(lacquer(h,c,43.)+.116*uGlow,1.));
}
`})
}
