import {stream} from '../../math.js'
import {burningCore,prismGlass} from './prismGlass.js'

// Prism. Loose cut stones hold their places around a burning core. Nothing
// touches: the gaps carry the outline as much as the stones do.
const night='#1c2c4a',ice='#2f5674',wine='#4a2347',frost='#7d93b0'
const fire='#ff7ab8',gold='#ffb070',cyan='#4fd2ff'
const {PI,sin,cos}=Math
const both=[-1,1]
const finish=d=>d.finish({skin:prismGlass,lamps:burningCore})

// A stone from tail to tip: two points and two uneven rings of corners.
// `flat` presses it into a blade, `up` is the direction of its broad side.
function stone(d,random,color,from,to,r,{sides=6,flat=1,up=[0,1,0],belly=.34,neck=.74,slim=.56}={}){
  const axis=to.map((v,i)=>v-from[i]),long=Math.hypot(...axis),t=axis.map(v=>v/long)
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)}
  const side=unit(cross(t,up)),raise=cross(side,t),points=[from,to],start=random()*.5
  for(const [u,size] of [[belly,1],[neck,slim]])for(let i=0;i<sides;i++){
    const a=2*PI*(i+start)/sides,q=r*size*(.86+.28*random()),s=u+.09*(random()-.5)
    points.push(from.map((v,n)=>v+axis[n]*s+raise[n]*cos(a)*q+side[n]*sin(a)*q*flat))
  }
  d.shard(color,...points)
}

// The core is a star of crossed splinters, so its fire has edges too.
function core(d,random,x,y,z,r){
  const colors=[gold,fire,gold,fire,cyan]
  for(let i=0;i<5;i++){
    const a=random()*PI*2,b=(i-2)*.52,v=[sin(b),cos(b)*cos(a),cos(b)*sin(a)].map(q=>q*r*(1.35-.12*i))
    stone(d.lights,random,colors[i],[x-v[0],y-v[1],z-v[2]],[x+v[0],y+v[1],z+v[2]],r*.52,{sides:5,belly:.4,neck:.6,slim:.94,up:[v[1],v[2],v[0]+.01]})
  }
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
  const random=stream(41,5)
  stone(d,random,night,[-1.75,.52,0],[3.4,.1,0],.34,{belly:.3,flat:.72})
  for(const s of both){
    stone(d,random,ice,[-2.75,-.22,1.95*s],[2.25,-.12,.42*s],.5,{flat:.24,up:[.2,0,1],belly:.36})
    stone(d,random,wine,[-2.2,.42,2.75*s],[.35,.12,1.55*s],.3,{flat:.27,up:[.3,.1,1],belly:.4})
    stone(d,random,night,[-2.35,.2,.55*s],[-.55,.3,.32*s],.17)
    d.vent(cyan,-2.35,-.2,1.72*s,.11)
  }
  stone(d,random,wine,[-1.9,-1.2,0],[1.15,-.42,0],.34,{flat:.36})
  core(d,random,-.62,-.08,0,.3)
  d.vent(fire,-1.05,-.08,0,.2)
  if(!small)dust(d,random,14,[-.8,-.05,0],.45,1.05,.11)
  return finish(d)
}

// Prisma. A three-pointed star that closes into a spear: long stones aft,
// a waist of light, short stones that hold the point.
function prisma(d,small){
  const random=stream(77,5)
  const spoke=(a,x,r)=>[x,cos(a)*r,sin(a)*r]
  stone(d,random,night,[.75,0,0],[5.35,0,0],.46,{belly:.24,neck:.7,slim:.5})
  for(let i=0;i<6;i++){
    const a=PI*i/3,long=i%2===0,up=[0,cos(a),sin(a)]
    if(long){
      stone(d,random,ice,spoke(a,-4.3,3.05),spoke(a,.35,.88),.62,{up,flat:.5,belly:.42})
      stone(d,random,night,spoke(a,-2.7,1.3),spoke(a,.15,.62),.34,{up,flat:.7})
      stone(d,random,wine,spoke(a,-2.2,2.85),spoke(a,-.2,1.62),.26,{up,flat:.4})
      d.vent(cyan,-3.7,cos(a)*2.55,sin(a)*2.55,.17)
    }else stone(d,random,wine,spoke(a,-2.7,1.75),spoke(a,.45,.82),.42,{up,flat:.55})
    stone(d,random,i%2?ice:night,spoke(a+.5,.55,1.05),spoke(a+.5,3.3,.42),.32,{up,flat:.5,belly:.3})
    if(!small)stone(d,random,frost,spoke(a+.5,1.7,1.02),spoke(a+.5,2.7,.78),.1,{sides:4})
  }
  core(d,random,-.35,0,0,.56)
  d.vent(fire,-1.05,0,0,.34)
  // A broken halo of slabs around the waist.
  const slabs=small?8:15
  for(let i=0;i<slabs;i++){
    if(i%6===3)continue
    const a=2*PI*i/slabs,b=a+.8*2*PI/slabs,r=2.05+.12*sin(i*3)
    stone(d,random,i%3?ice:frost,spoke(a,-.4,r),spoke(b,-.4+.1*sin(i),r),.13,{sides:4,flat:.4,up:[1,0,0],belly:.25,neck:.75,slim:.9})
  }
  if(!small){
    dust(d,random,22,[-.6,0,0],1,1.75,.09,.5)
    dust(d,random,18,[-2.9,0,0],.5,1.9,.11,.5)
  }
  return finish(d)
}

// Cathedra. Two spires, one risen and one hanging, with the fire in the gap
// between them. Pipes step down on every side, a broken ring leans across.
function cathedra(d,small){
  const random=stream(131,5)
  for(const [s,h] of [[1,8.6],[-1,6.9]]){
    stone(d,random,night,[.05,1.15*s,0],[-.55,h*s,0],1.42,{up:[1,0,0],belly:.2,neck:.66,slim:.6,flat:.86})
    const rows=small?3:5
    for(let i=1;i<=rows;i++)for(const [n,[dx,dz]] of [[1,.16],[-1,.1],[.12,1],[-.2,-1]].entries()){
      const r=1.5+.6*(i-1)*(n<2?1.05:.68),x=dx*r,z=dz*r,tall=(h-1.6)*(.84-.168*i)*(n===1?.9:1)
      const y=1.05+.16*i
      stone(d,random,[ice,night,wine][(i+n)%3],[x*.93,y*s,z*.93],[x*1.12-.2,(y+tall)*s,z*1.08],.4-.045*i,{up:[1,0,0],belly:.22,neck:.72,flat:.7})
    }
    // Buttresses lean out and keep the outline from being a plain needle.
    for(const q of both)stone(d,random,wine,[-.4,1.9*s,1.25*q],[-2.1,3.9*s,3*q],.36,{up:[1,0,0],flat:.5,belly:.35})
    stone(d,random,ice,[-1.9,1.35*s,0],[-4.9,4.1*s,0],.52,{up:[1,0,0],flat:.4,belly:.4})
  }
  // The prow: one great stone between four guards.
  stone(d,random,night,[1.35,0,0],[6.75,0,0],.72,{belly:.26,neck:.68,slim:.55})
  for(let i=0;i<4;i++){
    const a=PI*(.25+.5*i),y=cos(a),z=sin(a)
    stone(d,random,i%2?ice:wine,[1.5,1.05*y,1.05*z],[5,.55*y,.55*z],.32,{up:[0,y,z],flat:.5})
    stone(d,random,night,[-1.2,1.1*y,1.5*z],[-4.9,1.35*y,2.6*z],.42,{up:[0,y,z],flat:.5,belly:.35})
    d.vent(cyan,-4.4,1.32*y,2.44*z,.26)
  }
  core(d,random,0,0,0,1.12)
  d.vent(fire,-1.6,0,0,.6)
  const slabs=small?12:19,radius=4.75
  for(let i=0;i<slabs;i++){
    if(i%9===4||i%17===11)continue
    const at=(a,r,o=0)=>{const x=cos(a)*r,y=sin(a)*r;return [x*.8-.35-o*.6,y,x*.6+o*.8]}
    const a=2*PI*i/slabs,b=a+2*PI/slabs*.86,r=radius+.12*sin(i*2.7)
    stone(d,random,[night,ice,night,wine][i%4],at(a,r),at(b,r),.34+.12*(i%5===0),{sides:4,up:[-.6,0,.8],belly:.2,neck:.8,slim:.92,flat:.36})
    if(small)continue
    stone(d,random,frost,at(a+.03,r+.46),at(a+.09,r+.5),.05,{sides:4})
    if(i%2)stone(d,random,frost,at(a,r-.5),at(a+.1,r-.46),.07,{sides:4})
  }
  if(!small){
    dust(d,random,34,[0,0,0],1.5,2.7,.12,.6)
    dust(d,random,26,[-3,0,0],1,3.2,.13,.5)
  }
  return finish(d)
}

export const prism={splinter,prisma,cathedra}
