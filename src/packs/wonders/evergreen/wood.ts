import {surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {inked,TALL,tree,WHEN} from './tree.js'

const trunk=tree+gl`
vec3 surface(vec2 u){
  float t=now(),a=u.x*6.28318,tip=tipOf(t),y=u.y*tip;
  // Roots spread a little, the young top is thin and bends.
  float foot=exp(-y*5.),r=(.020+.120*(1.-y/${TALL})+.12*foot*(.8+.35*sin(a*5.+pattern)))*pow(clamp((tip-y)/(.35+.25*tip),0.,1.),.7)*(.30+.70*smoothstep(.3,4.2,tip));
  return (stemAt(y,t)+vec3(cos(a)*r,y-.03,sin(a)*r))*size;
}
`
const bark=inked(tree)+gl`
float key1(vec3 n){return .8*keyed(n);}
vec4 paint(Hit h){
  float t=now(),y=h.pos.y/size,n=strata(vec3(h.uv.x*9.,y*2.2,pattern)),left=leftOf(y,n,t);
  if(left<0.)discard;
  // Long plates with deep grooves between, paint dries lighter on their edges.
  float side1=h.uv.x*6.28318;vec2 c=plates(vec3(cos(side1)*2.6,y*1.15+.5*n,sin(side1)*2.6)+pattern);
  float gap=c.y-c.x,ridge=smoothstep(.03,.24,gap),lip=smoothstep(.03,.12,gap)*smoothstep(.30,.14,gap),fibre=lattice(vec3(h.uv.x*46.,y*7.,2.));
  vec3 col=mix(vec3(.012,.007,.006),mix(vec3(.085,.042,.024),vec3(.17,.092,.050),fibre),ridge*(.30+.70*keyed(h.normal)))+vec3(.10,.062,.038)*lip*keyed(h.normal);
  col=mix(col,vec3(.30,.40,.58)*(.3+.7*keyed(h.normal)),smoothstep(.46,.60,n+.35*exp(-y*3.)-.1)*smoothstep(${WHEN.grow+2.6},${WHEN.hang+1.},t)*.55*smoothstep(1.4,.2,y));
  float fresh=smoothstep(.55,.0,tipOf(t)-y)*(1.-smoothstep(${WHEN.grow+2.6},${WHEN.grow+3.4},t));
  col=mix(col,vec3(.07,.20,.045)*(.4+key1(h.normal)),smoothstep(1.3,.1,tipOf(t)-y));
  col+=mix(body,glow,.3)*(1.5*fresh*fresh+.25*fresh*n)+vec3(.02,.05,.10)*fresnel(h.normal,h.view,3.)+body*.10*lampsOn(h.pos/size,t);
  return vec4(burnt(col,left),1.);
}
`
// Tiers of boughs: fewer and shorter towards the top, each turned against the
// one below.
export function boughsOf({roll,tiers,direction}){
  const rows=[]
  for(let i=0;i<tiers;i++){
    const h=i/(tiers-1),n=Math.round(14.5-9*h**.8),first=roll.range(0,6.283)
    for(let j=0;j<n;j++)rows.push({h:Math.min(1,Math.max(0,h+roll.range(-.018,.018))),a:first+direction*(j+roll.range(-.16,.16))/n*6.283,id:roll.next()})
    // A second, shorter set fills the gap to the next tier.
    if(i<tiers-1)for(let j=0;j<Math.round(n*.7);j++)rows.push({h:h+.5/(tiers-1)+roll.range(-.01,.01),a:first+(j+.5)/Math.round(n*.7)*6.283,id:-1.15+.3*roll.next(),short:.8})
  }
  return rows
}
export function wood(group,{base,H,detail}){
  surface(group,{name:'Trunk',columns:detail.pick(18,10,6),rows:detail.pick(34,18,10),closed:true,...base,shape:H+trunk,paint:H+bark})
}
