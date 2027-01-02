import {DoubleSide,SphereGeometry} from 'three'
import {joinParts} from '../../../core/geometry/joinParts.js'
import {bodies} from '../../../core/formKit/parts.js'
import {limb,loft} from '../../../core/formKit/solids.js'
import {frame} from '../habitat.js'

// The thorax is wider than the two hinges. The fore- and hindwing roots
// remain inside it even on the first beat and with the slenderest abdomen.
function anatomy({detail,own},outline){
  const pieces=[],ids=[],round=detail.pick(9,7,5)
  function add(id,g){pieces.push(g);ids.push(id)}
  function oval(id,c,r){
    add(id,new SphereGeometry(1,round,round-1).scale(...r as [number,number,number]).translate(...c as [number,number,number]))
  }
  function stem(id,path,radius,rows){
    add(id,limb(path,{radius,rows,sides:detail.pick(7,6,4)}))
  }
  const b=outline.build,depth=.17*b
  const body=[[-.99,0,.026,.029,.03],[-.86,0,.061,.061,.067],[-.66,0,.085,.081,.087],
    [-.4,0,.089,.092,.084],[-.2,0,.071,.072,.077],[-.105,0,.132,.122,.103],[.04,0,.153,.143,.147],
    [.214,0,.128,.122,.13],[.258,0,.096,.088,.093],[.354,0,.122,.104,.116],[.443,0,.058,.068,.071]]
  add(0,loft(body,{sides:detail.pick(22,16,10)}).scale(b,b,1).rotateX(-Math.PI/2))
  for(let i=0;i<5;i++){
    const y=-.248-i*.13
    oval(4,[0,y,.031*b],[(.096-.009*i)*b,.079,.081*b])
  }
  for(const s of [-1,1]){
    const across=points=>points.map(([x,y,z])=>[x*s,y,z])
    const wide=.45*(1+.11*own.layout)*own.size
    const comb=outline.plume
    const arc=x=>[s*(.047+wide*x*(1+.11*Math.sin(5.2*x))),.384+.62*x-.106*x*x,.041+.13*Math.sin(2.6*x)]
    const curved=Array.from({length:9},(_,i)=>arc(i/8))
    stem(1,curved,v=>.014+.022*Math.pow(v,12),detail.pick(18,13,9))
    if(comb){
      const branches=detail.pick(14,10,6)
      for(let i=0;i<branches;i++){
        const f=.13+.79*i/branches,[x,y,z]=arc(f)
        const r=.108*Math.sin(f*3.14)
        stem(5,[[x,y,z],[x-s*r*.35,y+r*.7,z+.023],[x-s*r*.14,y+r*1.17,z+.034]],v=>.013-.009*v,4)
      }
    }
    oval(2,[.094*s*b,.364,.061*b],[.067*b,.072,.067*b])
    stem(1,across([[.045,.289,.069],[.052,.319,depth],[.081,.397,depth+.045]]),v=>.019-.013*v,6)
    for(let i=0;i<3;i++){
      const y=.18-i*.117
      stem(3,across([[.048*b,y,.071*b],[.163,y*1.47-.08,.208],[.225+i*.046,1.67*y-.16,.139],
        [.26+i*.055,2.1*y-.216,.274]]),v=>.017-.011*v,detail.pick(10,8,4))
    }
    stem(4,across([[.099*b,-.076,.05],[.121*b,.089,.092],[.082*b,.255,.06]]),v=>.039-.031*v,7)
  }
  const tube=[[0,.349,.071],[0,.326,.164]]
  for(let i=0;i<=19;i++){
    const a=2.93*Math.PI*i/19,r=.082-.003*i
    tube.push([0,.239+r*Math.cos(a),.228+r*Math.sin(a)])
  }
  stem(1,tube,v=>.012-.007*v,detail.pick(38,23,11))
  return joinParts(pieces,ids)
}

const posture=`
void pose(inout vec3 p,inout vec3 n){
  float t=uT;
  if(t<uBirth-.03||t>uShed+1.31){p=vec3(0.);return;}
  float fresh=1.-smoothstep(uBirth+.14,uLaunch-.21,t);
  if(part==3.){
    p.xz*=1.-.54*fresh;
    float toe=smoothstep(.094,.23,p.z);
    p.x+=sign(p.x)*.049*toe*sin(7.*t+p.y*9.);
    p.y+=.047*toe*cos(8.*t+7.*p.y);
  }
  if(part==1.||part==5.){
    float reach=smoothstep(.38,.93,p.y);
    p.x*=1.-fresh*reach*.86;
    p.y-=.271*fresh*reach;
    p.z+=.084*reach*cos(4.4*t+4.1*p.y);
    p.x+=sign(p.x)*.077*reach*sin(uPattern+3.4*t+4.7*p.y);
  }
  float curl=smoothstep(.17,.95,-p.y);
  p.xz*=1.+.21*fresh*curl;
  p.z+=curl*(.11+.074*sin(t*5.2+p.y));
  n=attitude(n,t);
  p=flightAt(p,t);
}
`
const lacquer=frame+`
vec4 paint(Hit h){
  float id=floor(h.part+.5);
  float relief=lattice(h.rest*48.+uPattern);
  float band=ink(fract(h.rest.y*7.7)-.13,.052);
  float rim=fresnel(h.normal,h.view,2.4);
  vec3 dark=mix(vec3(.008,.003,.012),uDeep,.23);
  vec3 shell=mix(dark,uBody,.14+.14*relief);
  if(id==1.||id==5.)shell=mix(uBody,uGlow,.43);
  if(id==2.)shell=dark+uBody*(.19+.23*relief);
  if(id==3.)shell=mix(dark,uGlow,.37);
  if(id==4.)shell=mix(dark,uBody,.3)+uGlow*band*.47;
  float life=outAt(uShed+.89,uShed+1.26,uT);
  if(h.pos.y<.014||life<.03+.87*relief)discard;
  vec3 c=shell*(.58+.74*keyed(h.normal));
  c+=uGlow*(.36*rim+gloss(h.normal,h.view,32.)+1.24*bell((life-relief)*9.)+.52*bell((uT-uBirth-.12)*6.));
  return vec4(c,1.);
}
`
export function body(s,rig,outline){
  return bodies(s.group,{name:'Thorax and articulated limbs',geometry:anatomy(s,outline),
    detail:s.detail,uniforms:rig.uniforms,pose:rig.code+posture,paint:lacquer,side:DoubleSide})
}
