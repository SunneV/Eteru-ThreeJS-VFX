import * as T from 'three'

// Where the pieces of a barrier sit, in its own space: x across, y up, z
// towards the attacker, one unit wide. roll turns a piece in the plane, lean
// tips it forward, drift lets its seat circle around the middle.
const tau=Math.PI*2
const bowl=(x,y)=>-.13*(x*x+y*y)

export const layouts={
  // Rosette: the inner rings lie on top and are the younger, shorter ones.
  bloom(rng,k){
    const rings=k<.6?3:4+Math.floor(rng()*2),first=4+Math.floor(rng()*4),out=[],turn=rng()*tau
    for(let r=0;r<rings;r++){
      const u=(r+.4)/rings,n=first+r*(2+Math.floor(rng()*2)),long=.34+.42*u
      for(let i=0;i<n;i++){
        const a=turn+r*1.1+(i+(rng()-.5)*.25)/n*tau,d=.05+.40*u
        out.push({x:Math.cos(a)*d,y:Math.sin(a)*d,z:.20*(1-u),roll:a-Math.PI/2,lean:.95*(1-u)+.10+.15*rng(),s:long*(.9+.2*rng())})
      }
    }
    return out
  },
  // Two wings that meet in front of the chest.
  wings(rng,k){
    const rows=k<.6?2:3+Math.floor(rng()*2),out=[],rise=.2+.5*rng()
    for(let r=0;r<rows;r++){
      const u=r/Math.max(1,rows-1),n=Math.round((9+5*u)*Math.max(.7,k))
      for(let i=0;i<n;i++)for(const side of [-1,1]){
        const v=i/(n-1),a=side*(-.25+v*(2.2+.2*u))-side*rise*.4
        const x=side*(.05+.30*v),y=-.30+.62*Math.sin(v*2.2)*.9-.1*v
        out.push({x,y,z:.16*(1-u)+.01*i/n,roll:-(side*2.75-a*1.05),lean:.12+.2*(1-u),s:(.36+.42*u)*(.75+.5*Math.sin(.5+v*2.1))*(.94+.12*rng())})
      }
    }
    return out
  },
  fan(rng,k){
    const n=Math.round((13+rng()*9)*k),out=[],wide=2.2+rng()*.9
    for(let i=0;i<n;i++){
      const v=n>1?i/(n-1)*2-1:0
      out.push({x:v*.10,y:-.62+.03*Math.abs(v),z:.03*(i%2)+.10*(1-Math.abs(v)),roll:-v*wide*.5,lean:.12,s:1.42-.18*v*v+.10*rng()})
    }
    return out
  },
  // Courses of stone: no two joints above each other.
  wall(rng,k){
    const rows=k<.6?5:6+Math.floor(rng()*4),out=[],high=1.62/rows
    for(let r=0;r<rows;r++){
      const y=-.90+high*(r+.5)
      let x=-1.04-rng()*.18
      while(x<1.02){
        const w=high*(1.05+1.5*rng()),mid=x+w/2
        if(Math.abs(mid)<1.02+.1*rng())out.push({x:mid,y,z:bowl(mid,y)+.03*(rng()-.5),roll:(rng()-.5)*.03,lean:0,s:[w*.965,high*.955,.30+.12*rng()]})
        x+=w
      }
    }
    return out
  },
  // An arch of wedge stones around a filled middle.
  vault(rng,k){
    const rings=k<.6?3:4+Math.floor(rng()*2),out=[],turn=rng()
    for(let r=0;r<rings;r++){
      const mid=(r+.5)/rings*1.02,n=Math.max(1,Math.round((r*5.2+2)*(.8+.4*rng())))
      for(let i=0;i<n;i++){
        const a=turn+r*.7+i/n*tau,w=tau*mid/n
        out.push({x:Math.cos(a)*mid,y:Math.sin(a)*mid,z:bowl(mid,0)+.03*(rng()-.5),roll:a-Math.PI/2,lean:0,s:[w*.93,.98/rings,.24+.14*rng()]})
      }
    }
    return out
  },
  // Overlapping rows, the upper over the lower.
  rows(rng,k){
    const rows=k<.6?6:7+Math.floor(rng()*4),out=[],step=1.9/rows,heater=rng()<.5
    // The rows sag or rise towards the middle, and none is laid quite straight.
    const sag=(rng()-.5)*.26
    for(let r=rows-1;r>=0;r--){
      const y=-.92+step*(r+.5)+(rng()-.5)*step*.16,half=heater?.84*(y>0?1:Math.sqrt(Math.max(.03,1-(y/1.02)**2))):Math.sqrt(Math.max(.05,1-y*y)),n=Math.max(1,Math.round(half*2/(step*1.05)))
      for(let i=0;i<n;i++){
        const x=(n>1?((i+.5)/n*2-1)*half:0)
        out.push({x:x+(rng()-.5)*step*.10,y:y+sag*(x*x-.3),z:bowl(x,y)+.035*(1-r/rows)+.01*(i%2),roll:-x*.18+(rng()-.5)*.08,lean:.24,s:[step*1.2,step*1.62,step*1.1]})
      }
    }
    return out
  },
  comb(rng,k){
    const size=(k<.6?.34:.22+.09*rng()),out=[],skew=rng()*.6,high=size*.868
    for(let j=-9;j<10;j++)for(let i=-9;i<10;i++){
      const x0=(i+(j&1)*.5)*size,y0=j*high,x=x0*Math.cos(skew)-y0*Math.sin(skew),y=x0*Math.sin(skew)+y0*Math.cos(skew),r=Math.hypot(x,y)
      if(r>1.03+.10*(rng()-.5)||rng()<.05)continue
      // Some cells are small and stand back: a comb that grew, not a tile.
      const own=rng(),fit=own<.22?.52+.9*own:.94+.12*own
      out.push({x:x+(rng()-.5)*size*.10,y:y+(rng()-.5)*size*.10,z:bowl(x,y)*1.5+.10*(own-.5),roll:skew+(rng()-.5)*.16,lean:(rng()-.5)*.16,s:[size*1.12*fit,size*1.12*fit,.18+.42*rng()]})
    }
    return out
  },
  grid(rng,k){
    const out=[]
    const split=(x,y,s,depth)=>{
      if(depth<2||(depth<(k<.6?3:4)&&rng()<.52)){
        for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]])split(x+i*s/4,y+j*s/4,s/2,depth+1)
        return
      }
      if(Math.hypot(x,y)<1.02)out.push({x,y,z:bowl(x,y)+.08*(rng()-.5),roll:0,lean:0,s:[s*.90,s*.90,s*(.5+.9*rng())]})
    }
    split(0,0,2.1,0)
    return out
  },
  // Out of one root in all directions, the longest forward.
  burst(rng,k){
    const n=Math.round((38+rng()*26)*k),out=[]
    for(let i=0;i<n;i++){
      const a=i*2.39996+rng()*.5,u=Math.sqrt((i+.5)/n),d=.12+.66*u
      out.push({x:Math.cos(a)*d,y:Math.sin(a)*d,z:-.06-.1*u,roll:a-Math.PI/2+(rng()-.5)*.5,lean:1.05-.75*u+(rng()-.5)*.4,s:(.30+.36*rng()*rng()+.12*u)})
    }
    return out
  },
  crown(rng,k){
    const n=Math.round((18+Math.floor(rng()*14))*k),out=[],inner=.40+.12*rng()
    for(let i=0;i<n;i++){
      const a=i/n*tau,tall=i%2?.36:.62
      out.push({x:Math.cos(a)*inner,y:Math.sin(a)*inner,z:.05*(i%2),roll:a-Math.PI/2,lean:.10+.12*(i%2),s:[.62+.2*(i%2),tall*(.9+.2*rng()),.6]})
    }
    return out
  },
  // Pairs of ribs that close like fingers.
  ribs(rng,k){
    const n=k<.6?5:6+Math.floor(rng()*3),out=[]
    for(let i=0;i<n;i++)for(const side of [-1,1]){
      const v=i/(n-1),y=.86-1.66*v,s=1.05+.28*Math.sin(.6+v*2.1)
      out.push({x:-side*(.90+.12*Math.sin(v*3)),y,z:-.18,roll:-side*(.16-.3*v),lean:0,s:[side*s*1.18,s*(.9+.2*rng()),s*1.05]})
    }
    return out
  },
  palisade(rng,k){
    const n=Math.round((15+rng()*9)*k),out=[],cross=rng()<.5
    for(let i=0;i<n;i++){
      const v=(i+.5)/n*2-1
      out.push({x:v*1.02,y:-1.05,z:.05*(i%2)+bowl(v,0),roll:cross?(i%2?-.34:.34)*(1-Math.abs(v)*.6):-v*.24+(rng()-.5)*.08,lean:.16+.1*rng(),s:[1,1.86+.26*rng()-.22*v*v,1]})
    }
    return out
  },
  // Creepers from the ground and from both sides, over and under each other.
  bramble(rng,k){
    const n=Math.round((22+rng()*12)*k),out=[]
    for(let i=0;i<n;i++){
      const v=(i+rng()*.8)/n*2-1,side=i%3
      if(side<2)out.push({x:v*1.02,y:-1.06,z:.22*(rng()-.4),roll:-v*.25+(rng()-.5)*.9,lean:.10+.2*rng(),yaw:rng()*tau,s:[1.5,1.35+.65*rng(),1.5]})
      else out.push({x:v>0?1.05:-1.05,y:-.7+1.2*rng(),z:.20*(rng()-.3),roll:v>0?1.35+rng()*.5:-1.35-rng()*.5,lean:.12,yaw:rng()*tau,s:[1.5,1.2+.6*rng(),1.5]})
    }
    return out
  },
  // Rings that circle on their own planes.
  orbit(rng,k){
    const rings=k<.6?1:2+Math.floor(rng()*2),out=[]
    for(let r=0;r<rings;r++){
      const n=Math.round((5+Math.floor(rng()*4)+r*3)*Math.max(.7,k)),d=.42+.52*(r+.3)/rings,speed=(r%2?-1:1)*(.35+.5*rng())
      for(let i=0;i<n;i++){
        const a=i/n*tau+r
        out.push({x:Math.cos(a)*d,y:Math.sin(a)*d,z:.12*Math.sin(a*2+r)+.10*(rings-r),roll:a-Math.PI/2,lean:.06,s:(.34-.05*r)*(.9+.2*rng()),drift:speed})
      }
    }
    return out
  },
  iris(rng,k){
    const n=k<.6?8:9+Math.floor(rng()*6),out=[],d=.62+.10*rng()
    for(let i=0;i<n;i++){
      const a=i/n*tau
      out.push({x:Math.cos(a)*d,y:Math.sin(a)*d,z:.02*(i%2)+.05*i/n,roll:a+Math.PI*.60,lean:.04,s:[2.1,1.02,1.3]})
    }
    return out
  },
  helix(rng,k){
    const n=Math.round((22+rng()*10)*k),out=[],turns=1.4+rng()*.9
    for(let i=0;i<n;i++)for(const side of [0,Math.PI]){
      const v=i/(n-1)*2-1,a=v*turns*Math.PI+side
      out.push({x:Math.sin(a)*.66,y:v*1.02,z:.38*Math.cos(a),roll:Math.cos(a)*.8+Math.PI/2,lean:.2,s:.27+.05*rng(),yaw:Math.sin(a)*1.1})
    }
    return out
  },
  swarm(rng,k){
    const n=Math.round((150+rng()*90)*k),out=[]
    for(let i=0;i<n;i++){
      const a=i*2.39996,u=Math.sqrt((i+.5)/n)*(.96+.1*rng())
      out.push({x:Math.cos(a)*u,y:Math.sin(a)*u,z:.24*(rng()-.5),roll:rng()*tau,lean:rng()*3,s:.018+.050*rng()**3,drift:(rng()-.5)*.35})
    }
    return out
  }
}

export function seatsOf(name,rng,k){
  const rows=layouts[name](rng,k),n=rows.length
  const seat=new Float32Array(n*4),pose=new Float32Array(n*4),size=new Float32Array(n*3),dice=new Float32Array(n*4)
  const q=new T.Quaternion(),tip=new T.Quaternion(),x=new T.Vector3(1,0,0),y=new T.Vector3(0,1,0),z=new T.Vector3(0,0,1)
  for(const [i,row] of rows.entries()){
    seat.set([row.x,row.y,row.z,row.drift??0],i*4)
    q.setFromAxisAngle(z,row.roll)
    if(row.yaw)q.multiply(tip.setFromAxisAngle(y,row.yaw))
    q.multiply(tip.setFromAxisAngle(x,row.lean))
    pose.set(q.toArray(),i*4)
    size.set(Array.isArray(row.s)?row.s:[row.s,row.s,row.s],i*3)
    dice.set([rng(),rng(),rng(),rng()],i*4)
  }
  return {seat,pose,size,dice,count:n}
}
