import {buildGeometry} from '../../../../core/geometry/attributes.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {model} from '../../model.js'
import {eyes} from '../../cuticle.js'
import {legs,shell,tergites} from '../anatomy.js'

// Each hair starts under the skin and points towards the rear. The longest
// ones form a ruff, with shorter scales over the crown and lateral panels.
function down(s){
  const n=s.detail.pick(3280,1150,172),roll=dice(s.recipe.seed,183),position=[],normal=[]
  for(let i=0;i<n;i++){
    const u=roll.range(-1,1),theta=roll.range(-.46,3.69)
    const r=Math.sqrt(1-u*u),c=Math.cos(theta),d=Math.sin(theta)
    const x=.416*u-.008,y=.346*d*r+.041,z=.358*c*r
    const l=roll.range(.023,.081)*(1+.334*r)
    const w=roll.range(.003,.012)
    position.push(x,y-w*c,z+w*d,x,y+w*c,z-w*d,x-l*r+.46*l*u,y+l*d*.744,z+l*c*.744)
    for(let k=0;k<3;k++)normal.push(.546*u,d*r,c*r)
  }
  return buildGeometry({position:[position,3],normal:[normal,3]})
}

function head(m,d){
  m.oval(3,[.429,.026,0],[.231,.236,.241])
  for(const z of [-1,1]){
    m.oval(4,[.537,.084,.173*z],[.138,.147,.122],.041,.291*z,d.pick(29,18,10))
    m.oval(5,[.558,-.107,.11*z],[.207,.128,.096],-.127,.219*z)
    m.oval(6,[.642,-.148,.033*z],[.093,.052,.044],-.573)
    m.line(7,[[.549,.179,.061*z],[.647,.231,.098*z],[.861,.353,.176*z],
      [1.046,.379,.298*z],[1.121,.346,.349*z],[1.116,.31,.351*z]],
      u=>.016+.015*Math.sin(u*2.761)+.011*Math.pow(u,4)-.034*Math.pow(u,13),d.pick(31,18,9))
    m.oval(7,[.552,.179,.062*z],[.049,.043,.039])
  }
}

function torso(m,s){
  m.oval(0,[-.008,.041,0],[.424,.347,.36],0,0,s.detail.pick(31,21,11))
  m.oval(1,[.106,-.144,0],[.32,.161,.218])
  m.add(2,down(s))
  for(const side of [-1,1]){
    for(const x of [.157,.013,-.156])
      m.oval(1,[x,-.21,.112*side],[.097,.094,.087],-.706)
    m.oval(8,[.017,.143,.283*side],[.294,.134,.093],-.104,-.098*side)
    m.oval(8,[-.117,.053,.281*side],[.166,.083,.086],.144)
    m.line(1,[[.241,.214,.097*side],[.134,.312,.13*side],[-.103,.333,.128*side],
      [-.244,.253,.138*side]],x=>.063*Math.sin(.11+x*2.78))
  }
  tergites(m,[[-.223,.012,.233,.237,.213],[-.361,-.011,.293,.276,.266],
    [-.502,-.049,.303,.276,.275],[-.649,-.084,.281,.264,.249],[-.792,-.114,.246,.226,.237],
    [-.922,-.134,.208,.184,.198],[-1.056,-.144,.172,.143,.174],[-1.171,-.141,.129,.117,.127],
    [-1.273,-.13,.098,.089,.092]])
  // The divided black brush of scales acts as a movable rudder.
  for(let j=-9;j<=9;j++){
    const u=j/9
    const length=.259+.037*Math.cos(17.314*j)-.035*u*u
    m.oval(24,[-1.254,-.117+.041*Math.cos(j*2.913),.168*u],
      [length,.058-.014*Math.abs(u),.062],.029*Math.sin(j),.429*u,s.detail.pick(12,9,6))
    if(j%2)m.oval(25,[-1.112,-.029,.146*u],[.156,.064,.043],-.159,.388*u,s.detail.pick(11,8,5))
  }
}

const pose=`
uniform vec4 uFeeding;
void pose(inout vec3 p,inout vec3 n){
  if(part>10.){
    float s=smoothstep(.924,1.376,-p.x);
    if(part>23.){
      p.z*=1.+uFeeding.w*s;
      p.y+=s*(.121*uTools.z+.014*sin(31.*p.z+uT*12.39));
    }
    abdomen(p,n,vec2(-.221,.019),uJoints.w,.693*uTools.z);
  }else if(part>2.5&&part<7.5){
    if(part>6.5){
      float a=smoothstep(.552,1.114,p.x);
      p.y+=a*(.128*uJoints.z+.022*sin(18.53*uT+sign(p.z)*1.31));
      p.z+=a*.068*uTools.z;
    }
    rotateHead(p,n,vec2(.296,.014),uJoints.x,uJoints.y,-.63*uEffort.w);
  }
  carry(p,n);
}
`

const coat=eyes+`
vec4 paint(Hit h){
  if(abs(h.part-4.)<.1)return vec4(glass(h)*.83+.123*vec3(.09,.036,.023),1.);
  vec3 p=h.rest;
  float x=p.x,y=p.y,z=abs(p.z);
  vec3 q=vec3(x,y,z);
  float scale=lattice(q*vec3(39.,166.,184.)+uPattern);
  float shade=lattice(q*vec3(19.,23.,26.));
  float nap=.096*scale+.047*shade;
  float dark=ink(z-.167-.091*x-.039*shade,.043);
  vec3 c=mix(vec3(.091,.059,.046),vec3(.479,.367,.246),.423+.391*shade-.397*dark);
  if(h.part>10.){
    float lateral=smoothstep(.113,.206,z-.076*(x+.47));
    float grey=1.-smoothstep(-.831,-.407,x);
    float mark=step(.024,cos((x+.391)*44.+3.03*y+1.47*scale));
    float panel=ink(y+.103-.093*shade,.081)*mark*lateral;
    c=mix(c,vec3(.028,.021,.029),.632*grey+.316*lateral);
    c=mix(c,vec3(.978,.935,.821),panel);
    c=mix(c,vec3(.441,.329,.189),smoothstep(.221,.237,-y)*.87);
    if(h.part>23.)c=mix(vec3(.013,.009,.017),vec3(.092,.066,.059),.47*scale);
    if(h.part>24.5)c=mix(c,vec3(.863,.793,.616),smoothstep(.102,.161,z));
  }else if(h.part>4.5&&h.part<6.5)c=vec3(.77,.661,.489)*(.861+.152*shade);
  else if(abs(h.part-7.)<.1)c=mix(umber(),vec3(.393,.273,.129),.423*ink(sin(211.*x),.354));
  c*=.623+.611*scale+.286*shade;
  vec3 light=lacquer(h,c,17.);
  float rim=fresnel(h.normal,h.view,3.);
  vec3 fuzz=(.218+.41*rim)*nap*uGlow;
  if(abs(h.part-2.)<.1)fuzz+=uGlow*.097*backlit(h.normal);
  return vec4(.66*light+.34*c*(.59+.66*keyed(h.normal))+fuzz,1.);
}
`
export function body(s){
  const m=model(s.detail)
  torso(m,s)
  head(m,s.detail)
  shell(s,'Hawk-moth · scaled thorax, palps and black tail brush',m.finish(),pose,coat)
  legs(s,.341)
}
