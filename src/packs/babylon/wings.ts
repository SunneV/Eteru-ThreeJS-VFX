import {gateContact} from '../../engine/events/flames.js'
import {mulberry32} from '../../core/rng.js'
import {bodyAt,wingAt,wingFlight} from '../../shared/wings/index.js'

const {sin:S,cos:C,PI:pi,min,max,exp,round}=Math
const J=7,from=.395,chest=.78,reach=3.35
const held=x=>min(1,max(0,x)),ease=(a,b,x)=>{const f=held((x-a)/(b-a));return f*f*(3-2*f)}

// The wings of an impact. They rise folded while the discharge comes down, slam
// open under its blow and beat on, hung on a chest that every stroke lifts.
// A feather keeps the place it always had and is carried from there.
export function bindWings(ctx){
  const {frame,detail,add,both,path,line,flare,portal,down,shard,r}=ctx
  const lod=r.lod|0,seconds=(1-from)*r.duration,seed=(r.seed??r.id??1)|0,roll=mulberry32(seed*31+977)
  const flight=wingFlight({name:'gate',seed,seconds,opens:.01,hits:[(gateContact-from)*r.duration],leaves:(.83-from)*r.duration,
    size:4.3,lead:.95,trail:-.3,fold:-1.05,swing:.7,loose:.9,low:-.12,high:1.42})
  const {strokes}=flight.plan
  // Nine long feathers, a row of short ones over their quills and three that
  // hang below. `v`: 0 at the front edge, 1 at the last feather.
  const feathers=[]
  for(let j=0;j<9;j++){
    const x=1.29*(1.31+j*.15)-.12,y=2.63-.23*j-.31
    feathers.push({angle:Math.atan2(y,x),long:Math.hypot(x,y),z:.34*C(j),wide:.098,bow:.10-.012*j,power:1})
  }
  for(let j=0;j<3;j++)feathers.push({angle:.03-.15*j,long:2.35-.42*j,z:.1*j,wide:.085,bow:.01-.03*j,power:.8})
  if(lod<2)for(let j=0;j<6;j++)feathers.push({angle:.86-.17*j,long:1.42-.07*j,z:.42,wide:.115,bow:.08,power:.5})
  for(const f of feathers)f.v=held((.95-f.angle)/1.25)
  const N=[11,9,6,4][min(3,lod)],rest=[0,0,0],body=[0,0,0,0]

  // Row by row the state of both wings now. The feather tips are read a little
  // earlier, so what lies further back comes later.
  const rows=[-1,1].map(()=>[0,1].map(()=>Array(J)))
  function read(t){
    for(const side of [0,1])for(const tip of [0,1])for(let j=0;j<J;j++)rows[side][tip][j]=wingAt(flight,side*2-1,(j+1)/J,tip,t-.05*tip)
    bodyAt(flight,t).forEach((x,k)=>body[k]=x)
  }
  const state=[0,0,0,0]
  function stateAt(side,s,v){
    const x=min(J-1,max(0,s*J-1)),i=min(J-2,x|0),u=x-i,[arm,tips]=rows[side<0?0:1]
    for(let k=0;k<4;k++)state[k]=(arm[i][k]*(1-u)+arm[i+1][k]*u)*(1-v)+(tips[i][k]*(1-u)+tips[i+1][k]*u)*v
    return state
  }
  // A point of a resting feather and where its flight has taken it, both
  // measured from the ground under the chest.
  function place({angle,long,z,bow},s,off,[turn,sweep,stretch]:readonly number[],[height,,,tilt]:readonly number[],side,grown){
    const a=angle+turn,l=s*long*grown*(1+stretch),up=bow*long*S(pi*s)+off
    const x=.12+C(a)*l-S(a)*up,y=S(a)*l+C(a)*up
    rest[0]=side*x-tilt*y;rest[1]=max(.03-chest,y+side*tilt*x+height*reach)
    rest[2]=z*s+.62*sweep*l
    return rest
  }
  // Feathers that a stroke tears off. They keep the speed of the wing, the air
  // stops them, then they rock down.
  const loose=[]
  for(const [land,,power] of strokes)if(land>.2)for(let i=0;i<round([9,6,3,2][min(3,lod)]*power);i++){
    const side=roll()<.5?-1:1,f=feathers[(roll()*9)|0],s=.55+.45*roll(),born=land+.04+.12*roll()
    const at=t=>[...place(f,s,0,wingAt(flight,side,s,f.v,t),bodyAt(flight,t),side,1)],now=at(born),was=at(born-.04)
    loose.push({born,at:now,go:now.map((x,k)=>(x-was[k])/.04),life:.9+.8*roll(),turn:roll()*6.3,rocks:3+2.4*roll(),long:.17+.2*roll()})
  }

  return function wings(p){
    const {h,wx,wz}=frame,t=(h-from)*r.duration
    if(t<=0)return
    read(t)
    const grown=(.36*ease(from,from+.05,h)+.64*ease(from+.02,gateContact-.012,h))*(1+.17*ease(.64,.84,h)),bright=.42+.58*ease(gateContact-.05,gateContact+.01,h),lift=chest*ease(from,gateContact,h)
    const root=add(p,0,.071+lift),push=max(0,body[2]),hot=min(1.25,push)
    flare(p,1.64*ease(.47,.63,h),.91)
    // The chest takes the pull of both wings.
    const heart=add(root,0,body[0]*reach)
    shard(add(p,0,.05),add(heart,-body[3]*.5,.62*grown),.13*grown)
    flare(heart,(.62+.5*hot)*grown*bright,.9)
    both(side=>{
      for(const f of feathers){
        const air=stateAt(side,.8,f.v)[3],heat=bright*f.power*(.84+.42*held(air))
        // The air presses a feather wide open and closes it on the way up.
        const wide=f.wide*grown*(1+.34*held(air)-.3*held(-3*air))
        const bent=off=>s=>add(root,...place(f,s,off*wide*S(pi*min(1,s*1.15)),stateAt(side,s,f.v),body,side,grown))
        path(N,wide*1.72,.52*heat,bent(0),.86)
        if(lod<3)for(const edge of lod<2?[-1,1]:[1])path(N,.043,.92*heat,bent(edge),.35)
        if(detail&&hot>.12){
          // Heat of a stroke runs out along the quill and leaves over the tip.
          const s=held(1.25-hot);path(3,.075*hot,1.3,q=>bent(0)(held(s+.22*q)),.6)
        }
      }
    })
    for(const f of loose){
      const age=t-f.born
      if(age<=0||age>=f.life)continue
      const stop=(1-exp(-3.2*age))/3.2,rock=S(f.rocks*age+f.turn),a=f.turn+1.1*rock,fade=1-ease(.55,1,age/f.life)
      const x=f.at[0]+f.go[0]*stop+.34*rock*min(1,age*2)+.05*wx*age*age,y=max(.1-chest,f.at[1]+f.go[1]*stop+.09*(1-rock*rock)-.62*age*age/(1+.5*age)),z=f.at[2]+f.go[2]*stop+.05*wz*age*age
      const q=add(root,x,y,z),l=f.long*fade
      path(3,.05*fade+.006,.95*fade,s=>add(q,(s-.5)*2*l*C(a),(s-.5)*2*l*S(a)+.3*l*S(pi*s)),.7)
    }
    // Every stroke drives a ring of air over the ground.
    if(lod<3)for(const [land,,power] of strokes){
      const age=(t-land)/.95
      if(age<=0||age>=1||land<.2)continue
      const wide=(1.4+2.7*power)*(1-(1-age)**3)
      portal(add(p,0,.066),wide,wide,{type:5,spin:.17*t,tilt:down,opacity:.62*power*ease(0,.08,age)*(1-ease(.1,.95,age))})
    }
    line(add(root,-.12*grown),add(root,.12*grown),.09*grown,.8*bright)
  }
}
