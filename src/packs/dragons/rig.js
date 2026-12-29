import {dice,limb,merged,stone} from '../../core/formKit/index.js'
import {flesh} from '../../core/geometry/flesh.js'

// What a dragon is while nothing moves it: joints, the mass around them and
// the horn that grows out of it. It lies level and looks along +z, its wings
// are stretched out to both sides and its mouth stands open. Metres.
const TAIL=[.78,.82,.82,.80,.77,.72,.66,.58,.50]
// Bones by name, each with the place it turns about.
const joints=[['hips',[0,0,-1.3]],['loin',[0,.02,-.55]],['chest',[0,.04,.3]],
  ['neck0',[0,.10,1.15]],['neck1',[0,.11,1.70]],['neck2',[0,.10,2.25]],['neck3',[0,.08,2.78]],['neck4',[0,.06,3.28]],['head',[0,.05,3.74]],['jaw',[0,-.09,3.98]]]
let z=-1.3
TAIL.forEach((long,i)=>{joints.push(['tail'+i,[0,0,z]]);z-=long})
export const TIP=z
const LEGS={
  fore:[['upper',[.40,-.10,.72]],['lower',[.54,-1.02,.40]],['paw',[.56,-1.86,.72]],['toes',[.56,-1.99,1.06]]],
  hind:[['thigh',[.36,-.04,-1.22]],['shin',[.60,-.92,-.74]],['foot',[.58,-1.50,-1.46]],['paw',[.58,-2.00,-1.16]],['toes',[.58,-2.08,-.84]]]
}
const WING=[['upper',[.52,.40,.55]],['lower',[2.95,.40,.12]],['wrist',[6.15,.40,.72]]]
for(const [name,s] of [['L',-1],['R',1]]){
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
  const tail=i=>.37*(1-i/9)**1.18+.042
  TAIL.forEach((long,i)=>{const [x,y,at]=spine('tail'+i);put('tail'+i,[x,y,at],[x,y,at-long],tail(i),tail(i+1),{blend:.10})})
  // Trunk: a deep keeled chest that carries such wings, a waist like a hound.
  put('hips',[0,.02,-1.35],[0,.03,-.65],.40,.34,{blend:.2})
  put('loin',[0,.03,-.6],[0,.02,.2],.31,.43,{blend:.22})
  put('chest',[0,.03,.2],[0,.08,1.0],.50,.40,{blend:.24})
  put('chest',[0,-.24,.25],[0,-.16,1.0],.30,.24,{blend:.22})
  // Neck: long, it tapers and rises out of the shoulders.
  const neck=['neck0','neck1','neck2','neck3','neck4','head'],wide=[.36,.285,.245,.22,.205,.21]
  neck.slice(0,-1).forEach((name,i)=>put(name,spine(name),spine(neck[i+1]),wide[i],wide[i+1],{blend:.12}))
  // Head: a wedge. Skull, long snout, ridges that shade the eyes, cheeks.
  put('head',[0,.06,3.80],[0,.07,4.12],.215,.195,{blend:.09,wide:1.05})
  put('head',[0,.05,4.12],[0,.005,4.98],.165,.078,{blend:.08,wide:1.12})
  put('head',[0,-.02,4.85],[0,-.045,5.06],.082,.055,{blend:.05,wide:1.2})
  for(const s of [-1,1]){
    put('head',[.135*s,.165,4.02],[.075*s,.105,4.62],.062,.030,{blend:.055})
    put('head',[.055*s,.045,4.93],[.045*s,.02,5.03],.040,.026,{blend:.03})
    put('head',[.145*s,-.03,3.92],[.105*s,-.045,4.34],.115,.05,{blend:.07})
    // The jaw muscle holds both.
    put('jaw',[.10*s,-.12,3.98],[.085*s,-.24,4.24],.095,.062,{blend:.07})
  }
  const c=Math.cos(GAPE),d=Math.sin(GAPE),low=(x,y,far)=>[x,-.13+y*c-d*far,4.0+y*d+c*far]
  put('jaw',low(0,0,.05),low(0,.005,.62),.105,.062,{blend:.05,wide:1.35})
  put('jaw',low(0,.005,.62),low(0,.02,.93),.060,.036,{blend:.05,wide:1.3})
  for(const [name,s] of [['L',-1],['R',1]]){
    const side=([x,y,z0])=>[x*s,y,z0]
    // Shoulders of the wings: the thickest muscle it has.
    put('chest',[.10*s,.20,.50],[.50*s,.38,.58],.36,.27,{blend:.24})
    const [a,b,w]=wing.map(side)
    put('wingupper'+name,a,b,.235,.135,{blend:.20})
    put('winglower'+name,b,w,.135,.085,{blend:.09})
    put('winglower'+name,b.map((v,k)=>v+(k===2?-.05:0)),b,.10,.12,{blend:.08})
    put('winglower'+name,w,w.map((v,k)=>v+(k?0:.12*s)),.125,.10,{blend:.09})
    const f=legs.fore.map(side),h=legs.hind.map(side),toes=(bone,at,ahead,r)=>{for(const k of [-1,0,1])put(bone,at,[at[0]+k*.13,ahead[1]+.01,ahead[2]-.07*k*k],r,r*.52,{blend:.05})}
    put('chest',[.22*s,-.02,.62],f[0],.30,.22,{blend:.2})
    put('foreupper'+name,f[0],f[1],.25,.125,{blend:.18})
    put('forelower'+name,f[1],f[1].map((v,k)=>v+(f[2][k]-v)*.4),.13,.135,{blend:.08})
    put('forelower'+name,f[1].map((v,k)=>v+(f[2][k]-v)*.4),f[2],.135,.082,{blend:.07})
    toes('forepaw'+name,f[2],f[3],.098)
    put('hips',[.16*s,.0,-1.2],h[0],.33,.30,{blend:.2})
    put('hindthigh'+name,h[0],h[1],.34,.145,{blend:.18})
    put('hindshin'+name,h[1],h[2],.142,.078,{blend:.08})
    put('hindfoot'+name,h[2],h[3],.080,.072,{blend:.06})
    toes('hindpaw'+name,h[3],h[4],.105)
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
  const k=[1,1.7,2.9][level],list=cones(),wide=6.5
  return skins[level]=[flesh(list,{size:.052*k,box:[[-wide,-2.35,TIP-.2],[wide,.85,CUT+.06]]}),flesh(list,{size:.0195*k,box:[[-.42,-.72,CUT],[.42,.42,5.25]]})]
}

// Horn, tooth, claw and the blades of the back: rigid, each on one bone.
// kinds: 0 horn, 1 blade of the back, 2 tooth, 3 claw, 4 eye.
export const KINDS=8
export function hornOf(level){
  if(horns[level])return horns[level]
  const roll=dice(5065)
  const pick=(a,b,c)=>[a,b,c][level],parts=[],add=(bone,kind,g)=>parts.push([g,boneOf[bone]*KINDS+kind]),pair=make=>[-1,1].forEach(make)
  const thin={sides:pick(8,6,4),rows:pick(12,7,4)}
  pair(s=>{
    // Two great horns swept back, two smaller ones under them, spikes along the jaw.
    add('head',0,limb([[.115*s,.17,3.96],[.21*s,.34,3.68],[.31*s,.44,3.22],[.33*s,.40,2.72],[.27*s,.44,2.36]],{...thin,rows:pick(20,11,6),radius:v=>(.074*(1-v)**.85+.004)*(1+.07*Math.sin(v*95))}))
    add('head',0,limb([[.17*s,.07,3.92],[.29*s,.10,3.66],[.36*s,.06,3.32],[.36*s,.10,3.02]],{...thin,radius:v=>(.046*(1-v)**.9+.003)*(1+.07*Math.sin(v*60))}))
    add('head',0,limb([[.18*s,-.05,3.98],[.28*s,-.09,3.80],[.33*s,-.10,3.58]],{...thin,rows:pick(8,5,3),radius:v=>.030*(1-v)+.003}))
    add('jaw',0,limb([[.13*s,-.24,4.16],[.20*s,-.34,4.04],[.22*s,-.43,3.90]],{...thin,rows:pick(7,4,3),radius:v=>.024*(1-v)+.003}))
    add('head',0,limb([[.10*s,.17,4.42],[.13*s,.235,4.30],[.155*s,.25,4.12]],{...thin,rows:pick(7,4,3),radius:v=>.026*Math.sin(Math.PI*Math.min(1,v+.22))+.003}))
    add('head',4,stone(roll,{detail:pick(2,1,0),cuts:0,radius:.036}).translate(.132*s,.098,4.37))
    // Teeth, long ones at the front.
    const c=Math.cos(.44),d=Math.sin(.44)
    for(let i=0;i<pick(9,6,0);i++){
      const v=i/pick(8,5,1),long=.048+.055*Math.exp(-(((v-.88)/.13)**2))+.014*roll.next(),at=4.24+.78*v,x=(.152-.072*v)*s
      add('head',2,limb([[x,-.055+.02*v,at],[x*1.02,-.06-long*.6,at+.006],[x*.97,-.06-long,at-.014]],{sides:4,rows:2,radius:u=>.0155*(1-u)+.0015}))
      const far=.24+.66*v,w=(.118-.062*v)*s
      add('jaw',2,limb([[w,-.13+.045*c-d*far,4.0+.045*d+c*far],[w,-.13+(.05+long*.75)*c-d*far,4.0+(.05+long*.75)*d+c*far]],{sides:4,rows:2,radius:u=>.0145*(1-u)+.0015}))
    }
    // Claws, and the hook on the wrist of the wing.
    const claw=(bone,[x,y,at],big)=>add(bone,3,limb([[x,y+.02,at],[x*1.02,y+.035*big*8,at+.55*big],[x*1.03,y-.03,at+big]],{sides:pick(6,5,4),rows:pick(6,4,3),radius:v=>.036*(big/.2)*(1-v)**.8+.002}))
    for(const k of [-1,0,1]){
      const f=legs.fore[3],h=legs.hind[4],name=s<0?'L':'R'
      claw('forepaw'+name,[f[0]*s+k*.14,f[1],f[2]-.07*k*k+.02],.30)
      claw('hindpaw'+name,[h[0]*s+k*.14,h[1],h[2]-.07*k*k+.02],.33)
    }
    const w=wing[2]
    add('winglower'+(s<0?'L':'R'),3,limb([[w[0]*s,w[1]+.05,w[2]+.02],[(w[0]+.05)*s,w[1]+.20,w[2]+.26],[(w[0]-.06)*s,w[1]+.16,w[2]+.58]],{sides:pick(7,5,4),rows:pick(9,6,3),radius:v=>.075*(1-v)**.8+.003}))
  })
  // Blades from the nape to the tail: high over the shoulders, a comb of
  // thorns further back. In them the light climbs before it roars.
  const chain=[...Array.from({length:4},(_,i)=>['neck'+(4-i),2]),['neck0',2],['chest',2],['loin',2],['hips',2],...TAIL.map((_,i)=>['tail'+i,i<6?2:1])],back={chest:.50,loin:.36,hips:.40}
  const count=chain.reduce((n,c)=>n+c[1],0);let n=0
  for(const [bone,many] of chain){
    const [,y,from]=rest[boneOf[bone]],i=+bone.slice(4),long=bone.startsWith('tail')?-TAIL[i]:.55,thick=back[bone]??(bone.startsWith('tail')?.37*(1-i/9)**1.18+.042:[.34,.27,.235,.215,.21][i])
    for(let k=0;k<many;k++){
      const u=n++/(count-1),tall=(.13+.42*Math.exp(-(((u-.27)/.13)**2))+.20*Math.exp(-(((u-.55)/.2)**2)))*roll.range(.88,1.1)*(u>.93?.7:1),at=from+long*(k+.5)/many,foot=y+thick*.86,lean=.55+.5*u
      add(bone,1,limb([[0,foot,at+tall*.30],[0,foot+tall*.55,at-tall*.12],[0,foot+tall,at-tall*lean]],{sides:pick(8,6,4),rows:pick(8,5,3),flat:.24,radius:v=>tall*.34*(1-v)**1.05+.003}))
    }
  }
  // The tail ends in a blade.
  for(const [a,b] of [[1,.10],[.62,-.02]])add('tail8',1,limb([[0,.0,TIP+.42],[0,.05*a,TIP-.10],[0,b*.4,TIP-.95*a]],{sides:pick(8,6,4),rows:pick(12,7,4),flat:a>.8?.16:2.6,radius:v=>.30*a*(a>.8?1:.32)*Math.sin(Math.PI*Math.min(1,.14+.86*v))**1.2*(1-.55*v)+.003}))
  return horns[level]=merged(parts.map(([g])=>g),(g,i,index)=>parts[index][1])
}
