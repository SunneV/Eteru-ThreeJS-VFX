import {model} from '../../model.js'
import {eyes} from '../../cuticle.js'
import {legs,shell,tergites} from '../anatomy.js'

function feeler(m,side,detail){
  const chain=[]
  const n=15
  for(let i=0;i<n;i++){
    const u=i/(n-1)
    const x=.541+.629*u
    const y=.019+.182*Math.sin(u*2.673)-.131*u
    const z=(.108+.354*u+.031*Math.sin(u*5.31))*side
    const r=.023+.007*Math.sin(u*2.333)
    chain.push([x,y,z])
    m.oval(7,[x,y,z],[r*1.173,r,r],.437-.939*u,-.441*side,detail.pick(9,7,5))
  }
  m.line(7,chain,q=>.013+.004*q,detail.pick(29,17,9),detail.pick(7,5,4))
}

function head(m,detail){
  m.hull(3,[[.254,.012,.123,.114,.139],[.319,.021,.194,.179,.172],
    [.454,.016,.218,.193,.166],[.557,.013,.191,.144,.146],[.633,-.023,.106,.086,.084]])
  m.oval(3,[.595,-.027,0],[.083,.076,.124],-.691)
  for(const z of [-1,1]){
    m.oval(4,[.472,.053,.182*z],[.088,.101,.063],-.293,.173*z,detail.pick(21,13,8))
    m.oval(5,[.53,.129,.126*z],[.033,.033,.026])
    m.oval(6,[.598,-.076,.096*z],[.076,.059,.054],-.329)
    m.line(6,[[.598,-.082,.093*z],[.668,-.091,.066*z],[.692,-.123,.042*z],[.681,-.129,.006*z]],
      u=>.038-.028*u)
    m.line(6,[[.574,-.084,.111*z],[.641,-.141,.121*z],[.696,-.177,.095*z]],u=>.019-.009*u)
    feeler(m,z,detail)
  }
}

function torso(m){
  m.hull(0,[[-.267,-.009,.143,.117,.127],[-.197,-.002,.163,.136,.153],
    [-.064,.021,.171,.143,.168],[.092,.014,.173,.153,.151],[.209,.011,.161,.141,.138],
    [.307,.014,.145,.116,.119]])
  m.oval(1,[.19,.084,0],[.133,.096,.183],-.132)
  for(const z of [-1,1]){
    for(const x of [.163,.016,-.143])m.oval(2,[x,-.084,.121*z],[.072,.081,.072],-.891)
    for(let i=0;i<2;i++){
      const x=.048-.157*i,y=.199-.042*i
      m.oval(8,[x+.032,y-.052,.101*z],[.109,.056,.073],.19)
      m.oval(9,[x-.008,y-.013,.104*z],[.067,.021,.054],-.227)
    }
  }
  tergites(m,[[-.191,-.017,.148,.118,.123],[-.283,-.036,.172,.137,.161],
    [-.379,-.048,.204,.169,.173],[-.476,-.047,.218,.188,.186],
    [-.576,-.043,.219,.186,.181],[-.676,-.036,.206,.162,.169],
    [-.766,-.039,.181,.143,.137],[-.853,-.043,.151,.117,.118],
    [-.922,-.034,.116,.089,.092],[-.971,-.036,.069,.057,.061],
    [-1.004,-.027,.023,.024,.021]])
}

const pose=`
void pose(inout vec3 p,inout vec3 n){
  if(part>10.)abdomen(p,n,vec2(-.194,-.017),uJoints.w,.563*uTools.z);
  else if(part>2.5&&part<7.5){
    if(part>6.5){
      float a=smoothstep(.546,1.161,p.x),s=sign(p.z);
      float wave=sin(uT*9.456+s*1.616+uPattern-a*3.247);
      p.y+=a*(.109*uJoints.z+.107*wave-.061*uTools.x);
      p.z+=a*a*(.206*uTools.z+.126*sin(uT*7.921+uPattern+s*1.316));
    }
    if(part>5.5&&part<6.5)p.z*=1.+.117*sin(uT*14.216+uPattern);
    rotateHead(p,n,vec2(.269,.016),uJoints.x,uJoints.y,-.661*uEffort.w);
  }
  carry(p,n);
}
`
const coat=eyes+`
vec4 paint(Hit h){
  if(h.part>3.5&&h.part<5.5)return vec4(glass(h)*.84,1.);
  vec3 p=h.rest;
  float x=p.x,y=p.y,z=abs(p.z);
  float grain=lattice(p*88.+uPattern);
  float etch=lattice(p*vec3(34.,103.,96.)+uPattern);
  float amber=smoothstep(.35,.68,grain+.24*etch);
  float pit=bell(19.*(x-.313))*ink(z-.109,.032);
  vec3 dark=umber()+vec3(.039,.011,.002);
  vec3 c=mix(dark,vec3(.153,.047,.021),.36+.19*grain-.276*pit);
  if(h.part>10.){
    float index=floor(h.part+.5)-11.;
    float ticks[11]=float[11](.191,.283,.379,.476,.576,.676,.766,.853,.922,.971,1.004);
    int i=min(9,int(index));
    float t=(-x-ticks[i])/(ticks[i+1]-ticks[i]);
    float seam=ink(t-.073,.066),belt=ink(y+.104+.061*cos(6.713*x),.023);
    float belly=1.-smoothstep(-.161,-.089,y);
    c=mix(dark,vec3(.263,.099,.034),clamp(.17+.294*belly+.174*belt+.494*seam,0.,1.));
    float rim=ink(t-.218,.044);
    float spiracle=length(vec2((t-.58)*2.89,(y+.058)*36.));
    float pores=1.-smoothstep(.154,.419,spiracle);
    float shell=ink(spiracle-.451,.109);
    c*=.636+.281*grain+.114*etch+.181*t+.203*rim+.294*shell;
    c+=uGlow*(.119*rim+.052*shell+.018*amber)*smoothstep(.01,.136,z);
    c=mix(c,umber(),pores*.941);
  }else if(h.part>8.5){
    float hinge=min(abs(x-.048),abs(x+.109));
    c=mix(umber(),honey(),.18+.23*amber+.392*ink(hinge-.039,.008));
  }else if(h.part>7.5)c=mix(umber(),uBody,.136+.17*etch);
  else if(h.part>6.5)c=mix(vec3(.151,.054,.021),honey(),.424*grain);
  else if(h.part>5.5)c=mix(umber(),uBody,.276);
  else if(h.part>2.5)c+=vec3(.06,.029,.009)*smoothstep(.461,.656,x);
  float cheek=ink(y+.01+.047*cos(x*18.),.012)*smoothstep(.473,.593,x);
  return vec4(lacquer(h,c,57.+32.*etch)+c*.229*grain+uGlow*.124*cheek,1.);
}
`
export function body(s,role){
  const m=model(s.detail)
  torso(m)
  head(m,s.detail)
  shell(s,role+' · wing scales and beaded antennae',m.finish(),pose,coat)
  const feet=legs(s,.364)
  feet.name=role+' · six articulated tarsi'
}
