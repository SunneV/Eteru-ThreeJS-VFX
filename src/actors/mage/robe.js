import * as T from 'three'
import {sheet} from './cloth.js'

const {clamp,smoothstep,lerp}=T.MathUtils,TAU=Math.PI*2
// Height above the soles, half width, half depth of the closed robe.
const cut=[[0,.375,.375],[.10,.335,.335],[.22,.285,.28],[.36,.232,.222],[.50,.190,.172],[.60,.158,.136],[.68,.134,.104],[.74,.130,.098],[.80,.140,.102],[.88,.158,.112],[.95,.172,.110],[1.0,.158,.096],[1.03,.108,.078],[1.055,.066,.062]]
function widthAt(y,out){
  let i=1
  while(i<cut.length-1&&cut[i][0]<y)i++
  const a=cut[i-1],b=cut[i],f=clamp((y-a[0])/(b[0]-a[0]),0,1),s=f*f*(3-2*f)
  out[0]=lerp(a[1],b[1],s)
  out[1]=lerp(a[2],b[2],s)
  return out
}

// How the body moves for its cloth: speed now and some moments ago, in the
// space of the actor. The lower a hem hangs the later it answers.
export function dragOf(air,share,out){
  const x=clamp(share,0,.999)*(air.length-1),i=Math.floor(x),a=air[i],b=air[Math.min(air.length-1,i+1)]
  return out.copy(a).lerp(b,x-i)
}

// The sines round a closed sheet never change. With them the sine of a sum
// costs two products at every corner.
const round=(columns,k,shift=0)=>Array.from({length:columns+1},(_,i)=>i/columns*TAU*k+shift)
const sines=list=>[Float64Array.from(list,Math.sin),Float64Array.from(list,Math.cos)]

const tilted=new T.Euler(),turned=new T.Quaternion(),spot=new T.Vector3(),drag=new T.Vector3(),size=[0,0]
// The closed robe and the open coat above it. gap: half the slit in front at
// the hem, in radians.
export function robe({columns=44,rows=22,grow=1,low=0,high=1.055,gap=0,folds=11,deep=.085,shift=0}){
  const grid=sheet(columns,rows,{closed:!gap}),angles=new Float64Array(columns+1)
  function update({frame,air,legs,floor,time,seed}){
    const {base,tilt}=frame,stretch=frame.stretch
    for(let j=0;j<=rows;j++){
      const y=lerp(low,high,1-j/rows),hang=clamp((.70-y)/.70,0,1),late=hang**1.4
      dragOf(air,hang*.9,drag)
      // The chest leans with the body, the hem hangs down and trails.
      tilted.set(tilt.x*(1-.45*late),tilt.y*(1-.25*late),tilt.z*(1-.45*late))
      const cx=clamp(-drag.x*.062,-.5,.5)*late,cy=clamp(-drag.y*.045,-.10,.42)*late,cz=clamp(-drag.z*.062,-.5,.5)*late
      const speed=drag.length(),flare=1+late*clamp(.035*speed-.06*clamp(drag.y,0,4),-.2,.42)
      widthAt(y,size)
      const slit=gap*smoothstep(.70-y,0,.66),ring=ringAt(slit),swing=time*(2.1+.4*speed)+seed
      const fold=deep*hang**.8*(1+.35*clamp(speed*.2,0,1)),tall=clamp(y/.56,0,1),floorY=floor+.012
      const s1=Math.sin(y*3.2-swing*.35),c1=Math.cos(y*3.2-swing*.35),s2=Math.sin(y*7-swing*.6),c2=Math.cos(y*7-swing*.6),s3=Math.sin(swing),c3=Math.cos(swing)
      turned.setFromEuler(tilted)
      for(let i=0;i<=columns;i++){
        const a=angles[i],s=ring[0][i],c=ring[1][i]
        const wave=(ring[2][i]*c1+ring[3][i]*s1)*.65+(ring[4][i]*c2+ring[5][i]*s2)*.35
        const r=(1+fold*wave+.02*(ring[6][i]*c3+ring[7][i]*s3)*late)*grow*flare
        let x=s*size[0]*r,z=c*size[1]*r
        // Legs that stride push it out.
        if(y<.58)for(const leg of legs){
          const lx=lerp(leg.low.x,leg.high.x,tall)-base.x-cx,lz=lerp(leg.low.z,leg.high.z,tall)-base.z-cz,l=Math.sqrt(x*x+z*z)||1,need=(lx*x+lz*z)/l+.078*grow
          if(need>l){x*=need/l;z*=need/l}
        }
        spot.set(x,y*stretch,z).applyQuaternion(turned)
        const px=spot.x+base.x+cx,py=Math.max(floorY,spot.y+base.y+cy),pz=spot.z+base.z+cz
        const side=gap?Math.min(a-slit,TAU-slit-a)*size[1]*grow:9,foot=(y-low)*1.02
        grid.set(i,j,px,py,pz,clamp(.55+.5*wave,0,1)*hang+(1-hang)*.9,gap?Math.min(side,foot):foot,side<foot?y:a*size[0]*2)
      }
    }
    grid.finish()
  }
  // The slit of a row stays as it is, so its ring is worked out once.
  const rings=new Map()
  function ringAt(slit){
    for(let i=0;i<=columns;i++)angles[i]=slit+i/columns*(TAU-2*slit)
    let ring=rings.get(slit)
    if(!ring){
      ring=[angles,angles.map(a=>a*folds+shift+1.3*Math.sin(a*3+shift)),angles.map(a=>a*(folds*2+1)),angles.map(a=>a*3)].flatMap(list=>sines(list))
      rings.set(slit,ring)
    }
    return ring
  }
  return {geo:grid.geo,update}
}

// A wide sleeve from the shoulder over the elbow to the wrist. Its lower
// border hangs down and lags behind the arm.
export function sleeve({columns=18,rows=15,wide=.135,tight=.050,long=1}){
  const grid=sheet(columns,rows,{closed:true,flip:true}),p=new T.Vector3(),along=new T.Vector3(),x=new T.Vector3(),z=new T.Vector3(),q=new T.Vector3(),down=new T.Vector3(0,-1,0)
  const [s1,c1]=sines(round(columns,1)),[s6,c6]=sines(round(columns,6)),[s3,c3]=sines(round(columns,3))
  function update({shoulder,elbow,wrist},air,time){
    for(let j=0;j<=rows;j++){
      const v=j/rows*long,k=v*2
      // Quadratic way over the elbow with a soft bend.
      const a=(1-v)**2,b=2*v*(1-v),c=v*v
      p.copy(shoulder).multiplyScalar(a).addScaledVector(elbow,b).addScaledVector(wrist,c)
      p.lerp(k<1?q.lerpVectors(shoulder,elbow,k):q.lerpVectors(elbow,wrist,k-1),.55)
      along.subVectors(wrist,elbow).lerp(q.subVectors(elbow,shoulder),1-smoothstep(v,.25,.75)).normalize()
      x.crossVectors(along,down)
      if(x.lengthSq()<.02)x.set(1,0,0)
      x.normalize()
      z.crossVectors(x,along).normalize()
      const open=smoothstep(v,.42,1),r=lerp(lerp(.068,tight,smoothstep(v,0,.4)),wide,open**1.5)
      dragOf(air,.25+.5*v,drag)
      const sa=Math.sin(v*7+time*1.6),ca=Math.cos(v*7+time*1.6),sb=Math.sin(time-v*5),cb=Math.cos(time-v*5)
      for(let i=0;i<=columns;i++){
        const t=i/columns*TAU,s=s1[i],d=c1[i],wave=(s6[i]*ca+c6[i]*sa+s3[i]*cb+c3[i]*sb)*.5
        // What lies under the arm hangs.
        const low=clamp((z.y>0?-d:d),0,1),sag=open*open*wide*(.9*low*low)
        const rr=r*(1+(.05+.09*open)*wave)
        spot.copy(p).addScaledVector(x,s*rr).addScaledVector(z,d*rr)
        spot.y-=sag+.10*open*r
        spot.addScaledVector(drag,-.016*open*(.4+low))
        grid.set(i,j,spot.x,spot.y,spot.z,clamp(.55+.45*wave,0,1),(1-j/rows)*.56*long,t*wide)
      }
    }
    grid.finish()
  }
  return {geo:grid.geo,update}
}

// The cloak: a sheet that hangs from both shoulders, streams behind a flying
// body and settles in folds behind a standing one.
export function cloak({columns=26,rows=22,length=1.06,torn=0}){
  const grid=sheet(columns,rows,{flip:true}),way=new T.Vector3(),at=new T.Vector3(),back=new T.Vector3(),matrix=new T.Matrix4(),dirs=Array.from({length:rows+1},()=>new T.Vector3())
  const rush=new Float64Array(rows+1),swell=new Float64Array(rows+1),flat=new Float64Array(rows+1),rib=new Float64Array(rows+1),phases=new Float64Array(rows+1)
  function update({frame,air,floor,time,seed,wind}){
    const {base,tilt}=frame,step=length/rows,stretch=frame.stretch
    matrix.makeRotationFromEuler(tilt)
    back.set(0,0,-1).applyEuler(tilt)
    way.set(0,0,0)
    for(let j=0;j<=rows;j++){
      const v=j/rows
      dragOf(air,v*.95,drag)
      const speed=drag.length(),gust=(.10+.16*wind)*Math.sin(time*2.3-v*3.1+seed)
      dirs[j].set(-drag.x*.34+gust*.6,-1.15-clamp(drag.y,-6,6)*.30,-drag.z*.34).addScaledVector(back,.16+.25*Math.exp(-v*6)+gust*.5+.02*speed).normalize()
      const s=rush[j]=Math.min(9,speed)
      phases[j]=time*(3.4+.55*s)-v*(5.2+.4*s)+seed
      swell[j]=(.035+.030*s)*v
      flat[j]=.030*(1-Math.min(.7,s*.08))*smoothstep(v,.02,.5)
      rib[j]=Math.sin(v*3+seed)*.8
    }
    const sideX=Math.cos(tilt.y),sideZ=Math.sin(tilt.y)
    for(let i=0;i<=columns;i++){
      const u=i/columns*2-1
      at.set(Math.sin(u*1.32)*.182,(.995-.055*u*u)*stretch,-Math.cos(u*1.32)*.118-.008).applyMatrix4(matrix).add(base)
      for(let j=0;j<=rows;j++){
        const v=j/rows,speed=rush[j]
        if(j){
          const phase=phases[j],wave=(Math.sin(phase+u*2.3)*.55+Math.sin(phase*1.6-u*4.1+2)*.30)*swell[j],pleat=Math.cos(u*13+rib[j])*flat[j]
          at.addScaledVector(dirs[j],step)
          at.x+=u*step*(.30+.055*speed)*sideX
          at.z+=-u*step*(.30+.055*speed)*sideZ
          spot.copy(at).addScaledVector(back,pleat+wave)
          // It lies on the robe, not in it.
          const h=clamp((spot.y-base.y)/stretch,0,1.05)
          widthAt(h,size)
          const dx=spot.x-base.x,dz=spot.z-base.z,l=Math.sqrt(dx*dx+dz*dz)||1,need=Math.max(size[0],size[1])*(h<.7?1.10:.86)+.02
          if(l<need&&speed<4){spot.x=base.x+dx/l*need;spot.z=base.z+dz/l*need}
          if(spot.y<floor+.02){spot.y=floor+.02+.012*Math.sin(u*9+j);}
          const side=(1-Math.abs(u))*(.19+.26*v),foot=(1-v)*length,rip=torn?torn*Math.max(0,Math.sin(u*17+seed)*.5+Math.sin(u*31)*.5)*smoothstep(v,.8,1):0
          spot.y+=rip
          grid.set(i,j,spot.x,spot.y,spot.z,clamp(.55+pleat*16+wave*3,0,1),Math.min(side,foot),side<foot?v*length:(u+1)*.45)
        }else grid.set(i,0,at.x,at.y,at.z,.8,9,0)
      }
    }
    grid.finish()
  }
  return {geo:grid.geo,update}
}

// Long narrow cloth or hair: a chain from a root that bends to where the air
// takes it. roots: {at, out, length, wide, stiff}, in the space of `frame`.
export function strands(roots,{rows=9,flat=.35}={}){
  const across=4,count=roots.length,position=new Float32Array(count*(rows+1)*across*3),normal=new Float32Array(position.length),along=new Float32Array(count*(rows+1)*across*2),index=[]
  for(let n=0;n<count;n++)for(let j=0;j<=rows;j++)for(let i=0;i<across;i++){
    const k=(n*(rows+1)+j)*across+i
    along[k*2]=n/count
    along[k*2+1]=j/rows
    if(j<rows){
      const m=(n*(rows+1)+j)*across+(i+1)%across
      index.push(k,k+across,m,m,k+across,m+across)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(position,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('normal',new T.BufferAttribute(normal,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('uv',new T.BufferAttribute(along,2))
  geo.setIndex(index)
  const p=new T.Vector3(),d=new T.Vector3(),out=new T.Vector3(),side=new T.Vector3(),face=new T.Vector3(),pull=new T.Vector3()
  function update(matrix,air,{floor,time,seed,wind,centre}){
    let k=0
    roots.forEach((root,n)=>{
      p.copy(root.at).applyMatrix4(matrix)
      out.copy(root.out).transformDirection(matrix)
      d.copy(out)
      const step=root.length/rows
      for(let j=0;j<=rows;j++){
        const v=j/rows
        dragOf(air,v*.9,drag)
        const flow=time*(3.1+drag.length()*.5)-v*4.4+n*1.7+seed
        pull.set(-drag.x*.42+Math.sin(flow)*(.10+.20*wind),-1-clamp(drag.y,-5,5)*.34,-drag.z*.42+Math.cos(flow*.8)*(.10+.20*wind)).normalize()
        const give=(1-root.stiff)*(.18+.82*v)
        d.lerp(pull,clamp(give*.55,0,1)).normalize()
        if(j)p.addScaledVector(d,step)
        // Keep clear of the body.
        const dx=p.x-centre.x,dz=p.z-centre.z,l=Math.sqrt(dx*dx+dz*dz)||1,clear=root.clear??0
        if(p.y<centre.y&&l<clear&&j){p.x=centre.x+dx/l*clear;p.z=centre.z+dz/l*clear}
        p.y=Math.max(p.y,floor+.02)
        face.set(p.x-centre.x,0,p.z-centre.z).normalize()
        side.crossVectors(d,face).normalize()
        face.crossVectors(side,d).normalize()
        const w=root.wide*(1-v)**.65*(.55+.9*Math.sin(Math.min(1,v*1.6+.25)*2.2)*.6)
        for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){
          position[k]=p.x+side.x*w*a+face.x*w*flat*b
          normal[k++]=side.x*a*.7+face.x*(b||.7)
          position[k]=p.y+side.y*w*a+face.y*w*flat*b
          normal[k++]=side.y*a*.7+face.y*(b||.7)
          position[k]=p.z+side.z*w*a+face.z*w*flat*b
          normal[k++]=side.z*a*.7+face.z*(b||.7)
        }
      }
    })
    geo.attributes.position.needsUpdate=true
    geo.attributes.normal.needsUpdate=true
  }
  return {geo,update}
}
