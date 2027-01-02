import {copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {pondFrame} from '../hornet/mirror.js'
import {rush,rushDye,shoots} from './reeds.js'

// Positive radii describe floating leaves. Negative radii are flower
// centres with two staggered whorls sharing the very same wake response.
const banks={
  asianhornet:{
    name:'Cattails · copper heads above a jade pool',
    leaf:'c*=vec3(.61,.936,1.33);',
    tint:'inkBlue=vec3(.001,.019,.026);sky=vec3(.026,.227,.221);',
    seats:[
      [-2.661,-.287,.423],[-2.799,.486,.297],[-2.218,.714,.346],
      [-1.826,1.187,.189],[-1.614,-1.516,.262],[-1.124,-1.726,.183],
      [2.611,.719,.418],[2.034,1.066,.256],[2.66,-.347,.324],
      [2.626,.724,-.223],[1.678,1.457,.197],[1.934,-1.297,.333]
    ]
  },
  yellowjacket:{
    name:'Arrowheads · broad leaves over amber shallows',
    leaf:'c*=vec3(1.398,1.012,.636);',
    tint:'inkBlue=vec3(.017,.022,.018);sky=vec3(.164,.26,.159);',
    seats:[
      [-2.736,-.331,.371],[-2.388,.439,.537],[-2.35,.49,-.231],
      [-1.861,.947,.306],[-1.567,1.478,.268],[-1.57,1.457,-.163],
      [2.279,-.786,.455],[2.786,-.126,.31],[2.481,.571,.224],
      [2.033,1.08,.427],[1.984,1.097,-.196],[1.629,1.385,.127]
    ]
  },
  paperwasp:{
    name:'Ribbon sedges · violet lilies along both banks',
    leaf:'c*=vec3(.548,.871,1.611);',
    tint:'inkBlue=vec3(.005,.009,.038);sky=vec3(.074,.141,.29);',
    seats:[
      [-2.378,.016,.393],[-2.734,.582,.237],[-2.101,.718,.425],
      [-2.108,.709,-.272],[-1.417,1.492,.217],[-1.076,1.627,.264],
      [2.391,-.306,.346],[2.527,.219,.227],[2.552,.856,.302],
      [2.51,.822,-.191],[1.924,1.02,.273],[1.861,-1.396,.282]
    ]
  }
}

const pads=frame+pondFrame+`
vec3 surface(vec2 q){
  float u=q.x,v=1.-abs(q.y*2.-1.),tier=trait.w;
  float angle=u*turn;
  bool flower=tier>.5;
  float radius=seat.z*v;
  float y=.051+.01*trait.x-.021*smoothstep(.488,.514,q.y);
  if(flower){
    float lobe=.5+.5*cos((tier<1.5?9.:7.)*angle);
    float curl=pow(max(0.,v),2.4);
    radius*=.565+.514*sqrt(lobe);
    y+=.041+.019*tier+curl*seat.z*(.147+.224*tier+.113*lobe);
  }else{
    angle=.212+u*(turn-.424);
    radius*=1.+.046*sin(8.*angle+trait.z)+.031*sin(19.*angle);
    y+=seat.z*pow(v,5.)*(.142+.081*cos(angle*8.+trait.y));
  }
  vec2 dir=unitAt(angle+seat.w+.037*sin(uT*1.76+trait.y));
  vec2 p=seat.xy+dir*radius*vec2(1.,.839);
  float lag=uT-uHit-.132-.683*length(p-vec2(-.837,.191));
  float wave=sin(11.869*lag)*bell((lag-.269)*2.09)*smoothstep(.0,.112,lag);
  p+=vec2(.059,.046)*wave;
  y+=.068*wave*uPower+.021*sin(4.91*p.x+2.11*p.y+uT*3.16+uPattern);
  return vec3(p.x*uPond.x*uDirection,water+y*uPond.x,p.y*uPond.x);
}
`

const wax=frame+`
uniform float uMark;
vec4 paint(Hit h){
  float v=1.-abs(2.*h.uv.y-1.),u=h.uv.x;
  float grain=lattice(vec3(24.*u,v*11.,h.trait.z));
  float rim=ink(v-1.,.044),tier=h.trait.w;
  vec3 c;
  if(tier>.5){
    vec3 tint=uMark<.5?vec3(.738,.108,.174):uMark<1.5?vec3(1.,.851,.646):vec3(.417,.164,.781);
    float line=ink(fract(u*34.+.043*grain)-.61,.062);
    c=mix(vec3(.984,.542,.047),tint,smoothstep(.297,.724,v));
    c=mix(c,vec3(.968,.862,.944),.137*v+.147*rim+.098*line);
    c*=.587+.247*grain+.181*tier;
  }else{
    float vein=ink(fract(u*17.+.116*sin(8.9*v)+grain*.166)-.51,.057);
    float fork=ink(fract(3.42*v+u*38.+.157*grain)-.52,.04);
    vec3 veinDye=uMark<.5?vec3(.397,.221,.067):uMark<1.5?vec3(.357,.487,.094):vec3(.054,.386,.267);
    c=mix(vec3(.002,.032,.039),veinDye,.077+.223*grain+.146*vein+.113*fork+.623*rim);
    c+=vec3(.029,.096,.037)*(.671+grain*.367)*v;
    if(h.uv.y>.5)c=mix(c,vec3(.287,.029,.018),.387);
  }
  c*=.456+.729*keyed(h.normal);
  c+=vec3(.14,.28,.331)*(.21*gloss(h.normal,h.view,48.)+.156*fresnel(h.normal,h.view,2.1));
  return vec4(c,1.);
}
`

function floating(seats,p,roll){
  const arrangement=[]
  for(const [x,z,r] of seats){
    const phi=roll.range(0,6.28),w=Math.abs(r)*roll.range(.89,1.017)
    const offset=.041*(p.layout-1)
    const add=(tier,scale)=>arrangement.push([[x,z+offset,scale*w,phi+.31*tier],[roll.next(),phi,roll.range(1,8),tier]])
    if(r>0)add(0,1)
    else{add(1,1);add(2,.671)}
  }
  return copiesOf(arrangement.length,i=>arrangement[i])
}
export function bankFor(form){
  const bank=banks[form]
  return {...bank,rush,rushDye,shoots,pads,wax,leaves:(p,roll)=>floating(bank.seats,p,roll)}
}
