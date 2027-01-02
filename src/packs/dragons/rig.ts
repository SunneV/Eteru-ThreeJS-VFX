import {BufferAttribute,BufferGeometry} from 'three'
import {dice,limb,merged} from '../../core/formKit/index.js'
import {flesh} from '../../core/geometry/flesh.js'
import {HEAD,JAW,headCones,headHorn} from './head.js'

// What a dragon is while nothing moves it: joints, the mass around them and
// the horn that grows out of it. It lies level and looks along +z, its wings
// are stretched out to both sides and its mouth stands open. Metres.
const TAIL=[.78,.82,.82,.80,.77,.72,.66,.58,.50]
// Bones by name, each with the place it turns about.
type Joint = [bone:string, position:number[]]
const joints:Joint[]=[['hips',[0,0,-1.3]],['loin',[0,.02,-.55]],['chest',[0,.04,.3]],
  ['neck0',[0,.10,1.15]],['neck1',[0,.11,1.70]],['neck2',[0,.10,2.25]],['neck3',[0,.08,2.78]],['neck4',[0,.06,3.28]],['head',HEAD],['jaw',JAW]]
let z=-1.3
TAIL.forEach((long,i)=>{joints.push(['tail'+i,[0,0,z]]);z-=long})
export const TIP=z
const LEGS:Record<'fore'|'hind',Joint[]>={
  fore:[['upper',[.40,-.10,.72]],['lower',[.54,-1.02,.40]],['paw',[.56,-1.86,.72]],['toes',[.56,-1.99,1.06]]],
  hind:[['thigh',[.36,-.04,-1.22]],['shin',[.60,-.92,-.74]],['foot',[.58,-1.50,-1.46]],['paw',[.58,-2.00,-1.16]],['toes',[.58,-2.08,-.84]]]
}
// The wings rule. Arm, forearm and hand are as 1 : 1.618 : 2.618 to the next, and
// from tip to tip they are 2.618 times as wide as the whole dragon is long.
const WING:Joint[]=[['upper',[.52,.40,.55]],['lower',[2.80,.40,-.02]],['wrist',[6.48,.40,1.03]]]
for(const [name,s] of [['L',-1],['R',1]] as const){
  for(const [part,list] of Object.entries(LEGS))list.slice(0,-1).forEach(([bone,[x,y,z0]])=>joints.push([part+bone+name,[x*s,y,z0]]))
  WING.slice(0,2).forEach(([bone,[x,y,z0]])=>joints.push(['wing'+bone+name,[x*s,y,z0]]))
}
export const bones=joints.map(([name])=>name),rest=joints.map(([,at])=>at),boneOf=Object.fromEntries(bones.map((name,i)=>[name,i]))
export const tailLengths=TAIL
const span=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))
export const legs={fore:LEGS.fore.map(([,p])=>p),hind:LEGS.hind.map(([,p])=>p)},wing=WING.map(([,p])=>p)
export const lengths={upper:span(wing[0],wing[1]),lower:span(wing[1],wing[2])}
// The jaw hangs this far open at rest, in radians.
export const GAPE=.44

function cones(){
  const list=[],B=boneOf,put=(bone,a,b,ra,rb,more={})=>list.push({bone:B[bone],a,b,ra,rb,...more}),spine=name=>rest[B[name]]
  // Tail: slim, long, its last third no thicker than an arm.
  const tail=i=>.45*(1-i/9)**1.22+.045
  TAIL.forEach((long,i)=>{const [x,y,at]=spine('tail'+i);put('tail'+i,[x,y,at],[x,y,at-long],tail(i),tail(i+1),{blend:.10})})
  // Trunk: a deep keeled chest that carries such wings, a waist like a hound.
  put('hips',[0,.02,-1.35],[0,.03,-.65],.47,.40,{blend:.2})
  put('loin',[0,.03,-.6],[0,.0,.2],.38,.52,{blend:.22})
  put('chest',[0,.0,.2],[0,.06,1.0],.57,.48,{blend:.24})
  put('chest',[0,-.34,.15],[0,-.24,1.0],.34,.29,{blend:.22})
  // Neck: long, it tapers and rises out of the shoulders.
  const neck=['neck0','neck1','neck2','neck3','neck4','head'],wide=[.47,.385,.335,.295,.262,.245]
  neck.slice(0,-1).forEach((name,i)=>put(name,spine(name),spine(neck[i+1]),wide[i],wide[i+1],{blend:.12}))
  headCones(put,GAPE)
  for(const [name,s] of [['L',-1],['R',1]] as const){
    const side=([x,y,z0]:readonly number[])=>[x*s,y,z0]
    // Shoulders of the wings: the thickest muscle it has.
    put('chest',[.10*s,.20,.46],[.50*s,.38,.56],.40,.32,{blend:.22})
    const [a,b,w]=wing.map(side)
    put('wingupper'+name,a,a.map((v,k)=>v+(b[k]-v)*.42),.27,.205,{blend:.20})
    put('wingupper'+name,a.map((v,k)=>v+(b[k]-v)*.42),b,.205,.150,{blend:.10})
    put('winglower'+name,b,b.map((v,k)=>v+(w[k]-v)*.35),.150,.165,{blend:.09})
    put('winglower'+name,b.map((v,k)=>v+(w[k]-v)*.35),w,.165,.115,{blend:.09})
    put('winglower'+name,b.map((v,k)=>v+(k===2?-.05:0)),b,.12,.14,{blend:.08})
    put('winglower'+name,w,w.map((v,k)=>v+(k?0:.16*s)),.170,.135,{blend:.09})
    const f=legs.fore.map(side),h=legs.hind.map(side),toes=(bone,at,ahead,r)=>{for(const k of [-1,0,1]){const tip=[at[0]+k*.19,ahead[1]+.02,ahead[2]-.08*k*k],mid=at.map((v,i)=>v+(tip[i]-v)*.62);mid[1]+=.045;put(bone,at,mid,r,r*.66,{blend:.05});put(bone,mid,tip,r*.66,r*.58,{blend:.03})}}
    put('chest',[.24*s,-.06,.60],f[0],.36,.29,{blend:.2})
    put('foreupper'+name,f[0],f[1],.31,.165,{blend:.18})
    put('forelower'+name,f[1],f[1].map((v,k)=>v+(f[2][k]-v)*.4),.165,.178,{blend:.08})
    put('forelower'+name,f[1].map((v,k)=>v+(f[2][k]-v)*.4),f[2],.178,.112,{blend:.07})
    toes('forepaw'+name,f[2],f[3],.128)
    put('hips',[.18*s,.0,-1.2],h[0],.40,.38,{blend:.2})
    put('hindthigh'+name,h[0],h[1],.42,.195,{blend:.18})
    put('hindshin'+name,h[1],h[1].map((v,k)=>v+(h[2][k]-v)*.4),.190,.175,{blend:.08})
    put('hindshin'+name,h[1].map((v,k)=>v+(h[2][k]-v)*.4),h[2],.175,.105,{blend:.06})
    put('hindfoot'+name,h[2],h[3],.108,.098,{blend:.06})
    toes('hindpaw'+name,h[3],h[4],.138)
  }
  return list
}

// There is one dragon: its body is laid out once and shared by all its takes.
// The skin. The head is laid out three times as fine as the rest, both read
// the same field and meet inside of the neck, so no seam can show.
const CUT=3.46
const skins=[],horns=[]
export const SEAM=CUT
export function skinOf(level){
  if(skins[level])return skins[level]
  const k=[1,1.7,2.9][level],list=cones(),wide=wing[2][0]+.9
  return skins[level]=[flesh(list,{size:.052*k,box:[[-wide,-2.35,TIP-.2],[wide,.85,CUT+.06]]}),flesh(list,{size:.0165*k,box:[[-.42,-.92,CUT],[.42,.46,5.25]]})]
}

// Corners that share their place, their normal and their bone are one.
function welded(source){
  const {position,normal,part}=source.attributes,known=new Map(),index=[],from=[]
  for(let i=0;i<position.count;i++){
    const key=[position.getX(i),position.getY(i),position.getZ(i),normal.getX(i),normal.getY(i),normal.getZ(i)].map((v,k)=>Math.round(v*(k<3?1e4:60))).join()+'|'+part.getX(i)
    let at=known.get(key)
    if(at===undefined){at=from.length;known.set(key,at);from.push(i)}
    index.push(at)
  }
  const out=new BufferGeometry(),take=(a,size)=>{const v=new Float32Array(from.length*size);from.forEach((i,k)=>{for(let c=0;c<size;c++)v[k*size+c]=a.array[i*size+c]});return new BufferAttribute(v,size)}
  out.setAttribute('position',take(position,3)).setAttribute('normal',take(normal,3)).setAttribute('part',take(part,1)).setIndex(index)
  source.dispose()
  return out
}

// Horn, tooth, claw and the blades of the back: rigid, each on one bone.
// kinds: 0 horn, 1 blade of the back, 2 tooth, 3 claw, 4 eye,
// 5 tongue.
export const KINDS=8
export function hornOf(level){
  if(horns[level])return horns[level]
  const roll=dice(5065)
  const pick=(a,b,c)=>[a,b,c][level],parts=[],add=(bone,kind,g)=>parts.push([g,boneOf[bone]*KINDS+kind]),pair=make=>[-1,1].forEach(make)
  headHorn(add,{gape:GAPE,roll,pick})
  pair(s=>{
    // Claws, and the hook on the wrist of the wing.
    const claw=(bone,[x,y,at],big)=>add(bone,3,limb([[x,y+.02,at],[x*1.02,y+.035*big*8,at+.55*big],[x*1.03,y-.03,at+big]],{sides:pick(6,5,4),rows:pick(6,4,3),radius:v=>.040*(big/.2)*(1-v)**.75+.002}))
    for(const k of [-1,0,1]){
      const f=legs.fore[3],h=legs.hind[4],name=s<0?'L':'R'
      claw('forepaw'+name,[f[0]*s+k*.19,f[1]+.03,f[2]-.08*k*k+.02],.36)
      claw('hindpaw'+name,[h[0]*s+k*.19,h[1]+.03,h[2]-.08*k*k+.02],.40)
    }
    const w=wing[2]
    add('winglower'+(s<0?'L':'R'),3,limb([[w[0]*s,w[1]+.03,w[2]+.02],[(w[0]+.02)*s,w[1]+.20,w[2]+.36],[(w[0]-.10)*s,w[1]+.16,w[2]+.78],[(w[0]-.30)*s,w[1]-.02,w[2]+1.02]],{sides:pick(10,6,4),rows:pick(14,8,4),radius:v=>.125*(1-v)**.72+.003}))
  })
  // Blades from the nape to the tail: high over the shoulders, a comb of
  // thorns further back. In them the light climbs before it roars.
  const chain=[...Array.from({length:4},(_,i):[string,number]=>['neck'+(4-i),3]),['neck0',3],['chest',4],['loin',3],['hips',3],...TAIL.map((_,i):[string,number]=>['tail'+i,3])] as const,back={chest:.54,loin:.44,hips:.46}
  const count=chain.reduce((n,c)=>n+c[1],0);let n=0
  for(const [bone,many] of chain){
    const [,y,from]=rest[boneOf[bone]],i=+bone.slice(4),long=bone.startsWith('tail')?-TAIL[i]:.55,thick=back[bone]??(bone.startsWith('tail')?.45*(1-i/9)**1.22+.045:[.44,.36,.31,.28,.255][i])
    for(let k=0;k<many;k++){
      const u=n++/(count-1),tall=(.15+.24*Math.exp(-(((u-.26)/.14)**2))+.10*Math.exp(-(((u-.52)/.2)**2)))*roll.range(.82,1.14)*(n%2?1:.72)*(1-.45*u),at=from+long*(k+.5)/many,foot=y+thick*.86,lean=.55+.5*u
      add(bone,1,limb([[0,foot,at+tall*.30],[0,foot+tall*.55,at-tall*.12],[0,foot+tall,at-tall*lean]],{sides:pick(8,6,4),rows:pick(8,5,3),flat:.42,radius:v=>tall*.36*(1-v)**.95+.003}))
    }
  }
  // The tail ends in a blade.
  const fin=(points,flat,radius)=>add('tail8',1,limb(points,{sides:pick(8,6,4),rows:pick(14,8,4),flat,radius}))
  fin([[0,.0,TIP+.52],[0,.06,TIP-.10],[0,.02,TIP-1.25]],.14,v=>.36*Math.sin(Math.PI*Math.min(1,.12+.88*v))**1.15*(1-.6*v)+.003)
  for(const s of [-1,1])for(const [from,long,out] of [[.30,.62,.42],[-.05,.58,.30],[-.42,.46,.20]])fin([[0,.01,TIP+from],[out*.55*s,.03,TIP+from-long*.35],[out*s,.02,TIP+from-long]],.5,v=>.085*(1-v)**.8+.002)
  return horns[level]=welded(merged(parts.map(([g])=>g),(g,i,index)=>parts[index][1]))
}
