import {buildGeometry} from '../geometry/index.js'
import {blade,block,creased,joined,limb,merged,reshaped,turned} from './solids.js'

// Weapons that more than one form lets fall, fly or swing.
const outlines=[
  // A leaf blade, a straight arming sword and a flamberge.
  v=>.062*Math.pow(Math.min(1,v*3.2),.62)*(1.06-.42*Math.abs(v-.42)),
  v=>.05*Math.pow(Math.min(1,v*5),.7)*(1.02-.12*v),
  v=>.052*Math.pow(Math.min(1,v*4),.7)*(1+.16*Math.sin(v*31))
]
// Point at the origin, pommel at one along +y. Parts: 0 steel, 1 guard, 2 grip.
export function sword(shape,rows){
  const steel=blade({rows,outline:outlines[shape],ridge:.017,fuller:.32}).scale(1,.74,1)
  const reach=[.15,.19,.17][shape],sweep=[.03,0,-.035][shape]
  const guard=blade({rows:8,outline:v=>.026-.012*Math.abs(v*2-1),ridge:.024,fuller:.5}).translate(0,-.5,0).scale(1,reach*2,1).rotateZ(Math.PI/2)
  const p=guard.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+.745-sweep*(p.getX(i)/reach)**2)
  const grip=turned([[0,.75],[.017,.752],[.014,.8],[.018,.84],[.013,.9],[.03,.92],[.034,.945],[.02,.972],[0,.98]],rows>8?10:6)
  return joined([steel,guard,grip])
}

// Parts: 0 the head, 1 its bands and collar, 2 the handle, 3 the grip.
// `layout` 0 a block, 1 a turned maul, 2 a block with a beak. Handle along +y.
export function hammer(layout,round){
  const ring=(r,y,thick)=>limb(Array.from({length:9},(_,i)=>[Math.cos(i*.7854)*r,y+Math.sin(i*.7854)*r,0]),{sides:6,rows:round*2,radius:()=>thick})
  const lying=g=>g.rotateZ(Math.PI/2)
  const heads=[
    ()=>[block({size:[1.62,.84,.84],bevel:.13}),[block({size:[.2,.95,.95],bevel:.05}).translate(.56,0,0),block({size:[.2,.95,.95],bevel:.05}).translate(-.56,0,0)]],
    ()=>[lying(turned([[0,-.86],[.34,-.86],[.44,-.78],[.44,-.62],[.33,-.5],[.3,0],[.33,.5],[.44,.62],[.44,.78],[.34,.86],[0,.86]],round*2)),
      [lying(turned([[.32,-.2],[.4,-.17],[.4,.17],[.32,.2]],round*2)),lying(turned([[.43,-.74],[.49,-.72],[.49,-.68],[.43,-.66]],round*2)),lying(turned([[.43,.66],[.49,.68],[.49,.72],[.43,.74]],round*2))]],
    ()=>[merged([block({size:[1.02,.86,.86],bevel:.12}).translate(-.3,0,0),limb([[.1,.02,0],[.55,.04,0],[.95,-.05,0],[1.24,-.24,0]],{sides:4,rows:8,radius:v=>.4*(1-v)**.8+.012})]),
      [block({size:[.18,.98,.98],bevel:.05}).translate(-.68,0,0),block({size:[.16,.94,.94],bevel:.05}).translate(.12,0,0)]]
  ]
  const [head,bands]=heads[layout]()
  const collar=turned([[.1,.36],[.24,.38],[.25,.46],[.17,.52],[.19,.6],[.13,.66],[.1,.72]],round)
  const shaft=turned([[.075,.3],[.08,1.1],[.07,1.9],[.085,2.5],[0,2.52]],round)
  const grip=merged([turned([[.085,1.72],[.1,1.74],[.095,2.1],[.1,2.44],[.085,2.46]],round),turned([[.02,2.46],[.14,2.5],[.15,2.58],[.1,2.66],[0,2.68]],round),ring(.13,2.78,.03)])
  return joined([head,merged([...bands,collar]),shaft,grip])
}

// A scythe in the plane of its swing: the shaft runs out along +x from the
// hands at the origin to `long`, the blade bows ahead along +y. Parts: 0 the
// blade, 1 its collar, 2 the shaft with two grips. `bow` curls the blade.
export function scythe({long=2.2,edge=1.5,bow=1,rows=16}={}){
  const steel=blade({rows,ridge:.05,fuller:.2,outline:v=>.17*(1-v)**.62*(1+.5*Math.exp(-v*9))+.004}).scale(1,1,.7)
  reshaped(steel,(x,y,z)=>{
    const a=.12+bow*1.05*y,r=edge/(bow*1.05)
    return [long-.06-r*(Math.cos(.12)-Math.cos(a))*.92-x*Math.cos(a)*1.05,r*(Math.sin(a)-Math.sin(.12))-x*Math.sin(a)*.6,z]
  })
  const collar=merged([block({size:[.2,.3,.16],bevel:.03}).translate(long-.05,.02,0),limb([[long-.2,-.2,0],[long,-.24,0],[long+.12,-.38,0]],{sides:5,rows:6,radius:v=>.05*(1-v)+.006})])
  const shaft=limb([[-.55,-.1,0],[0,.03,0],[long*.35,-.07,0],[long*.7,.05,0],[long+.05,0,0]],{sides:6,rows,radius:v=>.045+.012*Math.sin(v*26)**2})
  const grip=x=>limb([[x,0,0],[x+.05,.16,.02],[x+.02,.3,.03]],{sides:5,rows:5,radius:()=>.03})
  return joined([steel,collar,merged([shaft,grip(.15),grip(long*.42)])])
}

// The ring of a throwing disc in the plane z=0, its teeth reach 1. `style` 0
// are saw teeth that lean the way it turns (+), 1 broad leaves, 2 long and
// short spikes in turn. It is thin at both edges and thick on the ridge.
export function chakram({teeth=10,style=0,level=0}={}){
  const steps=[6,4,3][level],n=teeth*steps,out=[],ring=[]
  for(let i=0;i<n;i++){
    const k=Math.floor(i/steps),f=(i%steps)/steps,a=i/n*Math.PI*2,long=style===2&&k%2?.16:.30
    const reach=style===0?long*(1-f)**1.4:style===1?long*.9*Math.sin(Math.PI*f)**.8:long*Math.max(0,1-Math.abs(f*2-1)*1.15),lean=style===0?-.10*(1-f):0
    ring.push([[.52,0],[.61,.05],[.70+reach*.30,.022],[.70+reach,0]].map(([r,z],j)=>[Math.cos(a+lean*(j/3))*r,Math.sin(a+lean*(j/3))*r,z]))
  }
  const tri=(a,b,c)=>out.push(...a,...b,...c),low=([x,y,z])=>[x,y,-z]
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const a=ring[i],b=ring[(i+1)%n]
    tri(a[j],a[j+1],b[j+1]);tri(a[j],b[j+1],b[j]);tri(low(a[j]),low(b[j+1]),low(a[j+1]));tri(low(a[j]),low(b[j]),low(b[j+1]))
  }
  const g=buildGeometry({position:[out,3]});g.computeVertexNormals();return creased(g)
}

// Arms left on a field, one draw for all: part 0..2 a sword as above, 10 the
// steel of a spear, 11 its shaft, 12 its pennant, 20 the planks of a round
// shield, 21 its iron. Swords and spears stand on their point or butt at the
// origin and are about 1 and 1.5 long, the shield (radius .4) lies in z=0.
// `relicOnly` drops the two kinds a copy does not show.
export function relics(roll,{level=0}={}){
  const rows=[11,8,5][level],few=[6,5,4][level],round=[18,13,7][level],tail=roll.range(.7,1.1)
  const tip=blade({rows:Math.ceil(rows*.7),ridge:.018,fuller:.2,outline:v=>.055*Math.min(1,v*2.2)*(1.15-.75*v)}).scale(1,.34,1).rotateZ(Math.PI).translate(0,1.52,0)
  const shaft=limb([[0,0,0],[.008,.5,0],[-.006,1,0],[0,1.25,0]],{sides:few,rows:4,radius:()=>.017}),socket=turned([[.018,1.12],[.030,1.13],[.024,1.22],[0,1.26]],few+2)
  // A torn flag: two long tongues that a pose can wave along x.
  const flag=[],cut=v=>.17*(1-.45*v)+.02*Math.sin(v*23),at=(i,s)=>{const v=i/rows;return [.02+v*.52*tail,1.02+(s?cut(v):-.02-.10*v+.05*Math.sin(v*17)),0]}
  for(let i=0;i<rows;i++)flag.push(...at(i,0),...at(i+1,0),...at(i+1,1),...at(i,0),...at(i+1,1),...at(i,1))
  const cloth=buildGeometry({position:[flag,3]});cloth.computeVertexNormals()
  const planks=turned([[0,-.03],[.30,-.03],[.385,-.005],[.385,.02],[.30,.045],[.14,.075],[0,.085]],round).rotateX(Math.PI/2)
  const iron=merged([turned([[.375,-.02],[.41,-.02],[.41,.035],[.375,.035]],round).rotateX(Math.PI/2),turned([[.13,.07],[.115,.10],[.075,.15],[0,.175]],round).rotateX(Math.PI/2),...(level>1?[]:Array.from({length:6},(_,i)=>turned([[.024,.03],[0,.058]],5).rotateX(Math.PI/2).translate(Math.cos(i*1.047)*.33,Math.sin(i*1.047)*.33,0)))])
  const blades=sword(roll.int(0,2),rows),list:[number,import('three').BufferGeometry][]=[[-1,blades],[10,merged([tip,socket])],[11,shaft],[12,cloth],[20,planks],[21,iron]]
  return merged(list.map(l=>l[1]),(g,i,index)=>index?list[index][0]:g.attributes.part.array[i])
}
export const relicOnly='bool relicOnly(float part,float kind){return abs(floor(part/10.+.01)-kind)<.5;}\n'
// Needs `metalSkin`. `tone` dyes the cloth and the planks.
export const relicSkin=`
vec3 relicSkin(Hit h,float id,vec3 tone){
  vec3 q=h.rest;float lit=keyed(h.normal),n=strata(q*5.+id*9.),piece=mod(h.part,10.);
  if(h.part>11.5&&h.part<12.5){float weave=.7+.3*sin(q.x*240.)*sin(q.y*240.);return tone*(.10+.75*lit)*weave*(.45+.8*n);}
  if(h.part>19.5&&h.part<20.5){
    float plank=q.x*9.+.15*n,gap=smoothstep(.5,.42,abs(fract(plank)-.5)),a=atan(q.y,q.x),split1=step(0.,sin(a*3.+id*6.));
    vec3 wood=mix(vec3(.035,.022,.014),vec3(.20,.13,.075),lattice(vec3(q.x*60.,q.y*6.,floor(plank)+id)))*(.2+.9*lit);
    return mix(wood,tone*(.10+.75*lit),(split1*.85+.1)*smoothstep(.30,.55,n+.1))*(.35+.65*gap);
  }
  if(abs(h.part-11.)<.5||abs(h.part-2.)<.5)return mix(vec3(.030,.018,.012),vec3(.18,.11,.065),lattice(q*vec3(70.,8.,70.)+id))*(.18+.95*lit)*(h.part<5.?.6+.4*step(.3,fract(q.y*46.+q.x*9.)):1.);
  vec3 col=metalSkin(h,q*1.5,id,abs(h.part-1.)<.5?vec3(.42,.33,.20):vec3(.42,.44,.48),0.);
  return mix(col,vec3(.10,.045,.022)*(.2+lit),smoothstep(.58,.78,n)*.8);
}
`
