import {model} from '../../model.js'
import {eyes} from '../../cuticle.js'
import {legs,shell,tergites} from '../anatomy.js'

function thorax(m){
  m.hull(0,[[-.223,-.021,.067,.093,.069],[-.186,-.014,.117,.127,.097],
    [-.073,.003,.138,.152,.124],[.037,.008,.159,.128,.139],
    [.153,.008,.127,.121,.121],[.219,.004,.094,.088,.109]])
  m.oval(1,[.19,-.014,0],[.143,.101,.109],.071)
  for(const z of [-1,1]){
    m.oval(1,[-.061,.083,.069*z],[.126,.065,.057],-.009,.109*z)
    m.oval(2,[.057,.059,.119*z],[.097,.064,.043],.328,.115*z)
    m.oval(2,[-.134,.063,.092*z],[.066,.046,.039],-.327)
    m.line(2,[[.228,.032,.077*z],[.141,.089,.108*z],[.093,.138,.074*z]],s=>.009+.013*s)
    for(const x of [.164,.016,-.116])m.oval(2,[x,-.078,.075*z],[.064,.061,.053],-.41)
  }
  tergites(m,[[-.169,-.013,.092,.093,.096],[-.301,-.018,.083,.076,.084],
    [-.41,-.027,.073,.068,.071],[-.543,-.024,.071,.074,.067],[-.675,-.013,.068,.063,.069],
    [-.814,-.006,.06,.062,.059],[-.938,.017,.056,.053,.058],[-1.058,.044,.048,.045,.054],
    [-1.135,.069,.043,.041,.039],[-1.186,.071,.022,.03,.021]])
}

function head(m,detail){
  m.oval(3,[.359,.026,0],[.151,.136,.136],.127)
  m.hull(3,[[.364,-.027,.101,.123,.066],[.458,-.039,.094,.083,.078],
    [.525,-.096,.059,.058,.063],[.577,-.168,.041,.038,.061],[.592,-.207,.034,.028,.051]])
  for(const side of [-1,1]){
    m.oval(4,[.388,.054,.107*side],[.102,.098,.077],-.06,.24*side)
    m.oval(5,[.46,.102,.049*side],[.048,.043,.029],.21)
    m.line(6,[[.448,.095,.044*side],[.53,.168,.111*side],[.799,.29,.198*side],
      [1.052,.286,.381*side],[1.274,.201,.449*side],[1.42,.073,.48*side]],
    s=>.008+.009*(1-s)+.0041*Math.pow(s,11),detail.pick(45,28,11))
    m.line(7,[[.522,-.147,.04*side],[.564,-.212,.049*side],[.566,-.265,.032*side],
      [.586,-.301,.014*side]],s=>.021-.012*s)
    m.oval(7,[.607,-.218,.026*side],[.058,.032,.021],-.806)
    m.line(20,[[-1.131,.063,.024*side],[-1.209,.057,.032*side],[-1.231,.082,.017*side]],
      s=>.022-.016*s)
  }
}

const pose=`
void pose(inout vec3 p,inout vec3 n){
  if(part>10.)abdomen(p,n,vec2(-.18,-.013),uJoints.w,.58*uTools.z);
  else if(part>2.5){
    if(part>5.5&&part<6.5){
      float a=smoothstep(.477,1.411,p.x);
      p.y+=a*(.278*uJoints.z+.106*sin(uT*6.93+sign(p.z)*1.3-a*1.52));
      p.y+=a*a*(.049*uTools.x-.137*uEffort.z-.059*uEffort.w*sign(p.z));
      p.z+=a*a*(.19*uTools.z+.115*sin(uT*5.61+uPattern-sign(p.z)*1.63));
    }else if(part>6.5){
      float feed=uTools.x*smoothstep(.148,.293,-uJoints.x);
      float tip=feed*smoothstep(.139,.281,-p.y);
      p.z*=1.+.281*tip*sin(uT*20.78);
      p.y-=.036*tip;
    }
    rotateHead(p,n,vec2(.269,.016),uJoints.x,uJoints.y,-.661*uEffort.w);
  }
  carry(p,n);
}
`
const coat=eyes+`
vec4 paint(Hit h){
  if(abs(h.part-4.)<.1)return vec4(glass(h)+vec3(.046,.032,.004),1.);
  vec3 p=h.rest;
  float x=p.x,y=p.y,z=abs(p.z),tag=h.part;
  float line=ink(z-.036-.014*sin(31.*x),.015);
  float mask=step(.024,y)*(1.-smoothstep(.041,.067,z));
  float spots=bell(33.*(x-.054))*ink(z-.092,.031);
  float marks=max(line,spots)+.51*mask;
  if(tag>10.){
    float angle=sin(49.*x+.389);
    marks=.61*(1.-smoothstep(.029,.053,y))+.65*smoothstep(-.421,.19,angle)*step(.024,z);
    marks*=1.-.6*ink(y+.007,.011);
  }else if(tag>5.5)marks=.112+.417*ink(sin(p.x*155.),.188);
  else if(tag>2.5)marks=.854-.51*ink(z-.054,.019)*smoothstep(-.04,.047,y);
  vec3 c=mix(umber(),honey(),clamp(marks,0.,1.));
  float hair=lattice(p*vec3(196.,97.,152.)+uPattern);
  c*=.849+.307*hair;
  c+=vec3(.19,.109,.024)*smoothstep(.549,.872,hair)*fresnel(h.normal,h.view,1.91);
  return vec4(lacquer(h,c,53.),1.);
}
`
export function body(s){
  const m=model(s.detail)
  thorax(m)
  head(m,s.detail)
  shell(s,'Spoonwing · nine tergites, compound eyes and rostrum',m.finish(),pose,coat)
  legs(s,.277)
}
