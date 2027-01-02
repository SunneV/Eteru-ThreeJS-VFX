import {model} from '../../model.js'
import {carapace} from '../carapace.js'
import {legs} from '../limbs.js'

function abdomen(m,p,d){
  const length=.724*p.length
  for(let i=0;i<8;i++){
    const u=i/8,x=-.184-u*length,l=.131*length
    const w=(.14+.068*Math.sin(3.53*u)-.062*u*u)*p.girth,y=-.023+.113*u*u
    m.hull(10+u,[[x-l,y+.017,w*.843,w*.875,w*.824],[x-l*.913,y+.016,w,.961*w,.914*w],
      [x-l*.368,y+.01,w*1.038,w,.998*w],[x,y,w*.943,.882*w,.868*w]])
    for(const s of [-1,1]){
      m.oval(9,[x-.56*l,y,w*.956*s],[l*.482,.027,.014],-.119,0,d.pick(12,7,5))
      m.oval(9.4,[x-.58*l,y,w*.999*s],[l*.176,.012,.007],-.121,0,d.pick(8,6,4))
    }
  }
  // Female Boreus has a curved, tapering ovipositor and two minute wing scales.
  const x=-.168-length
  for(const s of [-1,1]){
    m.line(11,[[x+.054,.073,.03*s],[x-.089,.086,.029*s],[x-.214,.068,.017*s],
      [x-.334,.014,.003*s]],q=>.047*(1-q*q)+.004,d.pick(18,12,6))
    m.line(11.25,[[x+.026,.091,.042*s],[x-.124,.151,.02*s],[x-.246,.084,.014*s]],
      q=>.027-.023*q,9)
  }
}

function shoulders(m,d){
  m.hull(1,[[-.229,.016,.143,.119,.161],[-.194,.017,.189,.169,.164],
    [-.123,.041,.201,.19,.217],[.021,.067,.201,.161,.218],
    [.122,.061,.17,.13,.17],[.181,.038,.151,.131,.163]])
  m.hull(2,[[.114,.062,.157,.129,.117],[.163,.071,.172,.143,.158],
    [.23,.091,.161,.131,.143],[.337,.103,.119,.098,.12]])
  for(const s of [-1,1]){
    const at=(x,y,z)=>[x,y,s*z]
    m.line(2.42,[at(-.203,.107,.153),at(-.138,.173,.133),at(-.078,.201,.116),
      at(.047,.208,.105)],q=>.021-.012*q,13)
    m.oval(2.14,at(-.116,.185,.126),[.126,.031,.071],.121,-.153*s,d.pick(18,11,7))
    m.line(2.39,[at(-.215,.181,.122),at(-.163,.211,.119),at(-.075,.22,.11)],
      q=>.008-.004*q,8)
    for(const [x,z,r] of [[-.172,.138,.093],[.031,.15,.086],[.234,.096,.061]]){
      m.oval(2.34,at(x,-.041,z),[r*1.02,r*1.147,r*.842],.209,-.279*s,d.pick(17,12,7))
      m.line(2.47,[at(x,-.021,z+.38*r),at(x+.023,.043,z+.379*r),at(x-.019,.11,z+.221*r)],
        q=>.021-.009*q,8)
      if(x<.11)m.oval(2.6,at(x-.015,.089,z+.527*r),[.035,.035,.02],-.137,0,d.pick(12,8,6))
    }
  }
}

function rostrum(m,d){
  m.hull(3,[[.278,.093,.119,.103,.118],[.342,.116,.153,.143,.168],
    [.447,.121,.189,.171,.171],[.543,.106,.157,.133,.154],[.604,.026,.067,.091,.112]])
  m.line(3,[[.476,.081,0],[.563,-.029,0],[.644,-.187,0],[.674,-.291,0]],
    q=>.054+.068*(1-q)**2+.013*q**9,d.pick(21,13,8),d.pick(24,16,10))
  for(const s of [-1,1]){
    const at=(x,y,z)=>[x,y,z*s]
    m.oval(3,at(.437,.125,.141),[.121,.126,.107],.11,.063*s)
    m.oval(4,at(.46,.131,.177),[.115,.126,.083],.134,.14*s,d.pick(33,21,12))
    m.oval(5,at(.531,.204,.088),[.054,.051,.041],.36,-.16*s)
    m.line(6,[at(.521,.045,.086),at(.587,-.075,.066),at(.652,-.201,.049),at(.674,-.288,.057)],
      q=>.017-.011*q,12)
    m.line(5, [at(.667,-.27,.036),at(.661,-.316,.029),at(.698,-.347,.007)],q=>.028-.023*q,8)
    m.line(6,[at(.628,-.209,.057),at(.615,-.259,.091),at(.639,-.302,.104),at(.661,-.337,.082)],
      q=>.014-.008*q,9)
    const feelers=[at(.53,.216,.091),at(.66,.331,.17),at(.922,.483,.35),
      at(1.156,.503,.447),at(1.489,.481,.532)]
    m.line(7,feelers,q=>(.019-.011*q)*(.958+.112*Math.cos(39*Math.PI*q)),d.pick(89,52,24))
    m.oval(7,feelers[1],[.032,.024,.021],.503,-.41*s,d.pick(13,9,6))
  }
}

const finish=`
uniform vec4 uSpring;
vec3 coat(Hit h){
  vec3 p=h.rest,n=h.normal;
  float grain=strata(91.*p+uPattern);
  float fuzz=smoothstep(.636,.915,lattice(p*vec3(73.,171.,107.)+uPattern));
  float amber=.31+.292*grain;
  float plate=h.part;
  float bronze=.63+.31*sin(11.*dot(n,h.view)+4.*grain);
  vec3 dye=mix(umber(),uBody,amber);
  if(plate>9.9){
    dye=mix(vec3(.096,.023,.004),vec3(.517,.174,.029),.641*grain);
    float arch=sin((plate-10.)*3.53);
    float seam=sin(68.1*p.x+arch*1.17);
    float band=p.y-.045*arch+.017*seam;
    dye=mix(dye,umber(),.867*smoothstep(.013,.113,band)*smoothstep(.064,.239,-p.x));
    float lip=smoothstep(.36,1.,seam)*smoothstep(.019,.084,band);
    dye+=vec3(.132,.059,.013)*lip*grain;
    dye+=vec3(.107,.058,.018)*bell((band+.016)*97.)*(.323+grain);
  }
  if(plate>2.91&&plate<8.)dye=mix(umber(),vec3(.073,.029,.009),grain);
  if(abs(plate-2.14)<.017||abs(plate-2.42)<.024)dye=honey()*.449;
  if(abs(plate-2.6)<.027)dye=mix(vec3(.238,.099,.039),uGlow,.173+.529*uSpring.x);
  if(abs(plate-9.)<.08||abs(plate-6.)<.061)dye=vec3(.375,.174,.029);
  if(abs(plate-9.4)<.014||plate>10.9)dye=umber();
  vec3 c=lacquer(h,dye,94.);
  c+=.092*honey()*fuzz*pow(1.-abs(dot(n,h.view)),3.);
  c+=mix(vec3(.061,.144,.174),vec3(.198,.128,.021),bronze)*(.278+.31*fuzz)*keyed(n);
  return c+.123*honey()*sky(n,h.view);
}
`
export function body(s){
  const m=model(s.detail)
  abdomen(m,s.own,s.detail)
  shoulders(m,s.detail)
  rostrum(m,s.detail)
  carapace(s,m,{name:'Snow scorpionfly · rostrum, reduced wing scales and ovipositor',wet:false,
    neck:.308,base:-.191,whisker:[.593,1.477],roll:.613,finish})
  legs(s,[.93,1.221,1.406],1.062,.137,false)
}
