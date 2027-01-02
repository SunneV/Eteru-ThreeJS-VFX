import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'
import {blade} from '../../../shared/meadow/blade/leaf.js'

// A petal leaves the accelerating blade once. Retain its exact release
// point for scrubbing, then let drag slow the spin before it drops.
const shape=blade+`
vec3 surface(vec2 q){
  float dt=uT-seat.w,age=max(0.,dt);
  float away=1.-exp(-(1.41+.214*trait.z)*age);
  float peel=smoothstep(-.123,0.,dt)*(1.-smoothstep(.0,.271,dt));
  float side=sign(seat.y);
  vec3 root=leafPoint(seat.x,seat.y,min(seat.w,uT));
  float x=5.17*seat.x-2.59;
  if(age>0.){
    root.y+=(trait.x-uLeaf.x)*(1.+.274*x)+(trait.y-uLeaf.y)*.718*smoothstep(.83,2.46,x);
    root.y+=age*(trait.z-4.137*age)+.079*away*sin(age*13.4+trait.w);
    root.x+=uDirection*away*(.961*sin(trait.w)-.583+.231*sin(age*6.57+trait.w));
    root.z+=side*away*(1.617+.641*cos(trait.w)+.271*sin(age*9.41+trait.w));
    root.y=max(root.y,supportAt(root.xz));
  }
  float u=q.x,v=2.*q.y-1.;
  float curve=pow(max(0.,sin(u*2.519)),.689)*sqrt(max(0.,1.-pow(u,7.)));
  float width=curve*(.592+.461*u);
  float fold=smoothstep(.61,.974,u)*bell(v*5.19);
  vec3 p=vec3(2.*u-1.-.171*fold,.291*v*v*curve+.348*u*u,width*v);
  p.y+=.075*sin(v*8.46+trait.w)*u*u+.062;
  p.y+=peel*.337*u*u+.184*away*sin(17.1*age+trait.w+3.17*u)*curve;
  p.xy=spun(.064+away*(2.89+2.31*sin(trait.w)))*p.xy;
  p.yz=spun(.129*side+away*4.137*sin(trait.w)+.307*away*sin(age*12.01))*p.yz;
  p.xz=spun(trait.w+away*(2.97+1.746*cos(trait.w)))*p.xz;
  p*=seat.z*uLeaf.z*outAt(.84,1.31,age);
  root+=p;
  root.y=max(root.y,supportAt(root.xz)+.009);
  return root;
}
`
const paint=frame+`
vec4 paint(Hit h){
  float x=h.uv.x,y=abs(2.*h.uv.y-1.);
  float grain=lattice(vec3(h.uv*33.,h.trait.w));
  float vein=pow(.5+.5*cos(y*37.+x*6.+1.347*grain),5.);
  float hem=max(smoothstep(.771,1.,y),smoothstep(.838,.968,x));
  vec3 burgundy=vec3(.168,.002,.023),pink=vec3(.961,.113,.221);
  vec3 c=mix(burgundy,pink,clamp(.089+.764*x+.198*sin(h.trait.w),0.,1.));
  c+=vec3(.438,.174,.149)*(.64*hem+.19*vein+.176*grain);
  c*=.337+.748*keyed(h.normal);
  c+=vec3(.429,.132,.197)*fresnel(h.normal,h.view,2.17);
  if(h.seat.w>uDuration){
    float dew=gloss(h.normal,h.view,63.);
    c=c*.753+vec3(.62,.694,.781)*dew;
  }
  return vec4(c,1.);
}
`
// Position, side of the blade, delay and impulse. The nearer wing sends
// a pressure front across two patches. The far margin peels off later.
const patches=[
  [.451,1,.021,3.54],[.719,1,.162,2.52],[.668,-1,.373,3.19],
  [.267,-1,.645,2.39],[.186,1,.521,1.73]
]
const sequence=[0,2,1,3,4,0,2,3,4,0,2,1,3]
export function petalSeats({recipe,own,hit,duration},sample){
  const rng=dice(recipe.seed,817)
  const placed=[]
  const centers=patches.map(([u])=>u+rng.range(-.025,.025))
  return copiesOf(own.count,i=>{
    const angle=rng.range(0,6.28)
    if(i<2){
      const u=(i?.792:.382)+rng.range(-.026,.026)
      const v=i?rng.range(.183,.507):rng.range(.667,.738)
      const size=rng.range(.159,.212)
      placed.push([u,v,size])
      return [[u,v,size,duration+1],[0,0,0,angle]]
    }
    const patch=sequence[(i-2)%sequence.length]
    const center=centers[patch],span=patch===4?.059:.104
    const [,side,delay,impulse]=patches[patch]
    const size=rng.range(.087,.187)
    let u,v,best=-1
    // Allow a little overlap between curled rims, never stack all the
    // centres on top of each other even for the most crowded layouts.
    for(let n=0;n<9;n++){
      const x=center+rng.range(-span,span)
      const z=side*rng.range(x>.762?.437:.713,.964)
      let clearance=2
      for(const [a,b,r] of placed){
        const d=26.73*(x-a)**2+1.673*(z-b)**2
        clearance=Math.min(clearance,d/(size+r)**2)
      }
      if(clearance>best){best=clearance;u=x;v=z}
      if(best>1)break
    }
    placed.push([u,v,size])
    const lag=.457*Math.abs(u-center)+.465*(size-.094)
    const release=hit+delay+lag+rng.range(0,.086)
    const {stem,curl}=sample(release,{})
    const lift=impulse+rng.range(-.63,.69)+Math.min(.411,-stem)
    return [[u,v,size,release],[stem,curl,lift,angle]]
  })
}
export function petals(stage,sample){
  const {group,detail,uniforms}=stage,copies=petalSeats(stage,sample)
  surface(group,{name:'Rose · curled petals caught by the downstroke',detail,uniforms,shape,paint,copies,
    columns:detail.pick(15,9,6),rows:detail.pick(12,8,4)})
}
