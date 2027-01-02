import {stream} from '../../math.js'
import {prismGlass} from './prismGlass.js'
import {prismReactor} from './prismReactor.js'

// Prism. Loose cut stones hold their places around a burning core. Nothing
// touches: the gaps carry the outline as much as the stones do.
const night='#152434',ice='#294352',wine='#705433',frost='#748891'
const fire='#ee9543',cyan='#9dede7'
const {PI,sin,cos}=Math
const both=[-1,1]
const shaft=[1,0,0]

// All members on one axle turn as a unit without adding another draw.
function machine(d,key,small){
  const {lamps,open,lumen}=prismReactor(key,d.lights,small)
  const joints=[]
  function turn(axis,speed,stop,build,lit=false){
    const first=d.ends.length
    build()
    const joint={axis,speed,stop,lit}
    for(let i=first;i<d.ends.length;i++)joints[i]=joint
  }
  const finish=fixed=>d.finish({skin:()=>prismGlass(fixed,joints,open,lumen),lamps})
  function guide(axis,speed,stop,a,b,r){
    turn(axis,speed,stop,()=>spar(d,ice,a,b,r),true)
  }
  // A gun seat or nozzle support stays on the hull while the crystals
  // on either side peel away. It has neither a stroke nor an axle.
  function brace(build,...args){
    turn([0,0,0],0,0,()=>build(d,...args))
  }
  return {turn,guide,brace,finish}
}

const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u)
const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

// Opposing cuts form a slender tetrahedral spar. Alternate diagonals
// lock two rails together and leave clear windows through the structure.
function spar(d,color,a,b,r){
  const t=unit(b.map((v,i)=>v-a[i])),u=unit(cross(t,Math.abs(t[1])<.9?[0,1,0]:shaft)),v=cross(t,u)
  const tip=(p,n,s)=>p.map((x,i)=>x+r*s*n[i])
  d.shard(color,tip(a,u,-1),tip(a,u,1),tip(b,v,-1),tip(b,v,1))
}

function truss(d,a,b,c,e,n,r){
  let start=a
  for(let i=1;i<=n;i++){
    const end=i%2?mix(c,e,i/n):mix(a,b,i/n)
    spar(d,i%2?wine:frost,start,end,r)
    start=end
  }
}

// A clipped hexagonal edge on a support or buttress. Its two chords sit
// in the same plane, keeping the faceted sides aligned with the keel.
function rail(d,color,a,b,width,depth){
  const at=(u,k)=>a.map((v,i)=>v+(b[i]-v)*u+width[i]*k)
  d.plate(color,depth,a,at(.17,-1),at(.78,-.59),b,at(.75,.49),at(.11,.72))
}

// One plate at a time leaves deliberate holes for lines of sight to the core.
function orrery(d,at,depth,r,span,n,gap,breaks,offset=0){
  for(let i=0;i<n;i++){
    if(breaks.includes(i))continue
    const a=offset+2*PI*i/n,b=a+2*PI*(1-gap)/n
    const color=i%5===1?wine:i%3===0?night:ice
    d.plate(color,depth,at(a,r),at(b,r),at(b,r-span),at(a,r-span))
  }
}

// A stone from tail to tip: two points and two uneven rings of corners.
// `flat` presses it into a blade, `up` is the direction of its broad side.
function stone(d,random,color,from,to,r,{sides=6,flat=1,up=[0,1,0],belly=.34,neck=.74,slim=.56}={}){
  const axis=to.map((v,i)=>v-from[i]),long=Math.hypot(...axis),t=axis.map(v=>v/long)
  const side=unit(cross(t,up)),raise=cross(side,t),points=[from,to],start=random()*.5
  for(const [u,size] of [[belly,1],[neck,slim]])for(let i=0;i<sides;i++){
    const a=2*PI*(i+start)/sides,q=r*size*(.86+.28*random()),s=u+.09*(random()-.5)
    points.push(from.map((v,n)=>v+axis[n]*s+raise[n]*cos(a)*q+side[n]*sin(a)*q*flat))
  }
  d.shard(color,...points)
}

// Loose splinters in a shell between two radii around one point.
function dust(d,random,count,[x,y,z],inner,outer,size,flat=1){
  for(let i=0;i<count;i++){
    const a=random()*PI*2,r=inner+(outer-inner)*random(),q=size*(.45+random()),lean=(random()-.5)*.8
    const at=[x+(random()-.5)*2*outer*flat,y+cos(a)*r,z+sin(a)*r]
    stone(d,random,[ice,frost,wine][i%3],at.map((v,n)=>v-[q,lean*q,-lean*q*.6][n]),at.map((v,n)=>v+[q,lean*q,-lean*q*.6][n]),q*.22,{sides:4})
  }
}

// Splinter. One long lance above two blades that converge on its point.
function splinter(d,small){
  const random=stream(41,5),{finish,turn,guide,brace}=machine(d,'splinter',small)
  stone(d,random,night,[-2.216,.561,0],[3.287,.048,0],.389,{belly:.21,flat:.711,neck:.637})
  // The collimator spins around the fixed axial port. Keep a substantial
  // socket under the emitter while the rest of the crystals open to fire.
  turn(shaft,.876,0,()=>{
    stone(d,random,ice,[1.926,0,0],[3.918,0,0],.151,
      {sides:6,belly:.581,neck:.935,slim:.591})
    for(const s of both){
      spar(d,frost,[1.431,s*.366,.056*s],[3.574,s*.071,0],.116)
      spar(d,wine,[1.823,s*.056,.319*s],[3.32,0,s*.081],.072)
      spar(d,night,[1.532,s*.381,.047*s],[1.823,s*.056,.319*s],.066)
    }
  })
  for(const s of both){
    brace(stone,random,ice,[-2.862,-.342,1.982*s],[2.68,-.08,.54*s],.572,{flat:.39,up:[.2,0,1],belly:.264,neck:.619,slim:.696})
    turn(shaft,s*.93,.072,()=>{
      stone(d,random,wine,[-2.041,.937,2.608*s],[.82,-.06,1.32*s],.285,{sides:small?4:6,flat:.31,up:[.3,.1,1],belly:.27})
    })
    guide(shaft,s*.93,.072,[-1.85,.733,2.62*s],[.27,-.015,1.59*s],.076)
    guide(shaft,-s*.75,.049,[-2.21,-.37,2.07*s],[1.84,-.16,.923*s],.068)
    stone(d,random,night,[-2.673,.375,.748*s],[-.349,.221,.295*s],.207,{sides:small?4:5})
    rail(d,night,[-1.861,.852,2.462*s],[-.961,-.337,1.496*s],[.44,0,0],[0,.09,-.09*s])
    rail(d,ice,[-1.861,.438,.116*s],[-.64,-.18,1.46*s],[.32,0,0],[0,.13,0])
    if(!small){
      truss(d,[-1.854,.756,2.35*s],[.372,.015,1.492*s],[-2.186,-.246,1.956*s],[.524,-.197,1.112*s],4,.067)
      rail(d,ice,[.95,.28,.07*s],[1.84,-.04,.81*s],[.44,0,0],[0,.05,.058*s])
      rail(d,wine,[-1.64,.06,1.77*s],[2.07,.04,.68*s],[0,0,.074*s],[0,.08,0])
      rail(d,frost,[-1.1,-.38,1.02*s],[1.77,-.21,.32*s],[0,0,.105*s],[0,.056,0])
    }
    d.vent(cyan,-2.35,-.2,1.72*s,.11)
  }
  stone(d,random,wine,[-2.04,-1.29,0],[1.47,-.34,0],.35,{flat:.4,belly:.21})
  d.vent(fire,-1.05,-.08,0,.2)
  const fixed=d.ends.length
  if(!small)dust(d,random,5,[-.8,-.05,0],.45,1.05,.11)
  return finish(fixed)
}

// Prisma. A three-pointed star that closes into a spear: long stones aft,
// a waist of light, short stones that hold the point.
function prisma(d,small){
  const random=stream(77,5),{turn,finish,guide,brace}=machine(d,'prisma',small)
  const spoke=(a,x,r)=>[x,cos(a)*r,sin(a)*r]
  brace(stone,random,night,[.75,0,0],[5.35,0,0],.46,{belly:.24,neck:.7,slim:.5})
  for(let i=0;i<6;i++){
    const a=PI*i/3,long=i%2===0,up=[0,cos(a),sin(a)]
    if(long){
      const cross=[0,-.19*sin(a),.19*cos(a)]
      // Three thin, flying arches bridge the engine horns and the barrel.
      // Their springers and alternating diagonals leave the core visible.
      const tail=spoke(a,-4.3,3.05),elbow=spoke(a,-1.14,3.85),heel=spoke(a,.35,.88)
      const foot=spoke(a,3.61,.39),ridge=spoke(a,.96,2.18)
      brace(stone,random,ice,tail,heel,.5,{up,flat:.54,belly:.19,neck:.55,slim:.64})
      brace(rail,night,tail,ridge,up.map(v=>.23*v),cross)
      brace(rail,wine,spoke(a,-1.03,2.64),foot,up.map(v=>.124*v),cross)
      brace(rail,ice,tail,elbow,up.map(v=>.133*v),cross)
      guide(shaft,.42,.048,spoke(a+.04,-3.85,3.16),spoke(a+.04,-1.23,3.95),.088)
      brace(rail,frost,elbow,ridge,up.map(v=>.112*v),cross)
      brace(truss,mix(tail,elbow,.2),elbow,mix(tail,ridge,.16),mix(tail,ridge,.54),small?2:8,.058)
      brace(truss,elbow,mix(elbow,ridge,.86),mix(tail,ridge,.53),ridge,small?2:6,.052)
      if(!small){
        brace(truss,spoke(a,-1.02,2.64),foot,spoke(a,-1.02,1.53),spoke(a,3.2,.3),9,.051)
        brace(spar,wine,spoke(a+.04,-3.85,3.21),spoke(a+.04,-1.14,3.96),.053)
        stone(d,random,wine,spoke(a,-2.2,2.85),spoke(a,-.2,1.62),.2,{up,flat:.37})
      }
      if(!small)stone(d,random,night,spoke(a,-2.7,1.3),spoke(a,.15,.62),.25,{up,flat:.51})
      d.vent(cyan,-3.7,cos(a)*2.55,sin(a)*2.55,.17)
    }else stone(d,random,wine,spoke(a,-2.7,1.75),spoke(a,.45,.82),.42,{up,flat:.55})
    turn(shaft,long?.64:-.76,.084,()=>{
      stone(d,random,i%2?ice:night,spoke(a+.5,.55,1.05),spoke(a+.5,3.3,.42),.32,{up,flat:.5,belly:.3})
    })
    if(!small&&long)stone(d,random,frost,spoke(a+.5,1.7,1.02),spoke(a+.5,2.7,.78),.1,{sides:4})
  }
  d.vent(fire,-1.05,0,0,.34)
  // Dials in the waist counter-rotate. On the outside three rows of
  // polished marks expose the movement even when seen from the bow.
  turn(shaft,.35,0,()=>{
    orrery(d,(a,r)=>spoke(a,-.52,r),[.24,0,0],2.42,.297,small?12:24,.11,small?[3,7,11]:[6,7,14,15,22,23])
  })
  turn(shaft,-.54,0,()=>{
    if(!small)orrery(d,(a,r)=>spoke(a,-.24,r),[.055,0,0],2.55,.069,24,.11,[4,5,12,13,20,21])
    orrery(d,(a,r)=>spoke(a,.55,r),[.12,0,0],1.53,.145,small?9:18,.18,small?[2,5,8]:[2,8,14])
  })

  const fixed=d.ends.length
  if(!small)dust(d,random,5,[-.6,0,0],1,1.75,.09,.5)
  return finish(fixed)
}

// Cathedra. Two spires, one risen and one hanging, with the fire in the gap
// between them. Pipes step down on every side, a broken ring leans across.
function cathedra(d,small){
  const random=stream(131,5),{turn,finish,guide,brace}=machine(d,'cathedra',small)
  for(const [s,h] of [[1,9.08],[-1,7.77]]){
    brace(stone,random,night,[.05,1.15*s,0],[-.55,h*s,0],.84,{up:[1,0,0],belly:.24,neck:.66,slim:.41,flat:.79})
    guide([0,1,0],s*.71,.33,[.81,1.55*s,.12],[-.37,(h-.44)*s,.16],.14)
    const rows=small?2:3
    for(let i=1;i<=rows;i++)for(const [n,[dx,dz]] of [[1,.16],[-1,.1],[.12,1],[-.2,-1]].entries()){
      const r=1.5+.6*(i-1)*(n<2?1.05:.68),x=dx*r,z=dz*r,tall=(h-1.6)*(.84-.168*i)*(n===1?.9:1)
      const y=1.05+.16*i
      turn([0,1,0],s*(i%2?.46:-.53),.09,()=>{
        stone(d,random,[ice,night,wine][(i+n)%3],[x*.93,y*s,z*.93],[x*1.12-.2,(y+tall)*s,z*1.08],.34-.045*i,{up:[1,0,0],belly:.22,neck:.72,flat:.62})
      })
    }
    for(const q of both){
      const a=[.11,1.6*s,1.87*q],b=[-.64,(h-.8)*s,.91*q]
      const c=[-.16,1.68*s,3.66*q],e=[-.64,(h-1.6)*s,1.53*q]
      rail(d,ice,a,b,[0,0,.26*q],[.24,0,0])
      rail(d,wine,c,e,[0,0,.15*q],[.156,0,0])
      truss(d,a,b,c,e,small?5:13,.092)
      brace(spar,wine,e,[-.47,(h-.27)*s,.12*q],.093)
      if(!small){
        truss(d,a,b,[-.1,2.4*s,.43*q],[-.53,(h-.32)*s,.13*q],12,.059)
        spar(d,frost,[-.2,1.4*s,3.82*q],[-.7,(h-1.8)*s,1.93*q],.112)
        // A pipe organ along each buttress. Neighboring blades counter-swing.
        for(let j=0;j<7;j++){
          const r=1.27+.32*j,top=h-.85-j*.66
          const base=[.28,1.4*s,r*q],tip=[-.35,top*s,(r-.31)*q]
          if(j%2===0)guide([0,1,0],q*s*.52,.082,base,tip,.091)
          else spar(d,night,base,tip,.172)
        }
      }
      if(!small)for(let j=0;j<4;j++){
        const k=1.32+.37*j
        rail(d,j%2?night:ice,[-.58,1.31*s,k*q],[-1.05,(h-1.94-.73*j)*s,(k+.15)*q],[0,0,.16*q],[.22,0,0])
      }
    }
    // Buttresses lean out and keep the outline from being a plain needle.
    for(const q of both)stone(d,random,wine,[-.4,1.9*s,1.25*q],[-2.1,3.9*s,3*q],.36,{up:[1,0,0],flat:.5,belly:.35})
    stone(d,random,ice,[-1.9,1.35*s,0],[-4.9,4.1*s,0],.52,{up:[1,0,0],flat:.4,belly:.4})
  }
  // The prow: one great stone between four guards.
  brace(stone,random,night,[1.35,0,0],[6.75,0,0],.72,{belly:.26,neck:.68,slim:.55})
  for(let i=0;i<4;i++){
    const a=PI*(.25+.5*i),y=cos(a),z=sin(a)
    brace(stone,random,i%2?ice:wine,[1.5,1.05*y,1.05*z],[5,.55*y,.55*z],.32,{up:[0,y,z],flat:.5})
    brace(stone,random,night,[-1.2,1.1*y,1.5*z],[-4.9,1.35*y,2.6*z],.42,{up:[0,y,z],flat:.5,belly:.35})
    d.vent(cyan,-4.4,1.32*y,2.44*z,.26)
  }
  d.vent(fire,-1.6,0,0,.6)
  // A tilted astronomical dial encloses the hollow between the spires.
  // Three scales mounted to a common spindle keep different time.
  const at=(a,r)=>[cos(a)*r*.78,sin(a)*r,-cos(a)*r*.625]
  const depth=[.23,0,.287],axis=[.625,0,.78]
  turn(axis,.2,0,()=>{
    orrery(d,at,depth,5.06,.39,small?20:36,.073,small?[4,5,13,14]:[7,8,9,24,25,26])
  })
  turn(axis,-.34,0,()=>{
    if(small)return
    orrery(d,at,[.08,0,.1],5.39,.103,42,.083,[7,8,9,10,11,26,27,28,29,30])
    // The bright meridian brackets describe the true scale of the dial.
    for(let i=0;i<24;i++){
      if(i%12===5||i%12===6)continue
      const a=i*PI/12,l=i%3?.03:.053
      d.plate(wine,[.08,0,.1],at(a-l,4.32),at(a+l,4.32),at(a+l,5.48),at(a-l,5.48))
    }
  })
  if(!small)turn(axis,.42,0,()=>orrery(d,at,depth,4.27,.166,24,.19,[4,5,6,16,17,18]))
  turn([-.39,0,.92],-.69,0,()=>{
    const inner=(a,r)=>[.92*cos(a)*r,sin(a)*r,.39*cos(a)*r]
    orrery(d,inner,[-.078,0,.184],1.73,.19,small?8:20,.14,small?[2,6]:[4,5,14,15])
  })
  const fixed=d.ends.length
  if(!small)dust(d,random,19,[0,0,0],1.45,3.8,.12,.58)
  return finish(fixed)
}

export const prism={splinter,prisma,cathedra}
