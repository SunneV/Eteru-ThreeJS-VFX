import {Object3D,Vector3} from 'three'
import {mulberry32} from '../../core/rng.js'
import {role} from './species.js'

// Leaf cards and airborne particles of one plant. Every loop draws its random
// numbers in the order of the originals, because the catalog seed has to land
// on the same cards. Extra particles use a second stream.
//
// Card: [axis x, shade | axis y, phase | centre, random | normal, role].
// Mote: [origin, kind | start, life, seed, scale].
export const CARD_FLOATS=16,DRIFT_FLOATS=8
export const drift={leaf:0,sliver:1,wisp:2,dew:3,mote:4}

const {PI,sin,cos,acos,sqrt,max,atan2,pow,floor}=Math
const TAU=PI*2,GOLDEN=PI*(1+sqrt(5))

export function layPlant(plant,surplus=0){
  const {lobes}=plant,random=mulberry32(plant.stream)
  const cards=[],motes=[]
  const dummy=new Object3D(),dir=new Vector3(),at=new Vector3(),soft=new Vector3()
  const ex=new Vector3(),ey=new Vector3(),centre=new Vector3()
  const ground=y=>max(plant.floor,y)

  // Fibonacci sphere of one lobe, with a jitter along the spiral.
  function around(i,count,jitter,belly=1){
    const phi=acos(1-2*(i+.5)/count),theta=GOLDEN*i+(random()-.5)*jitter
    const y=cos(phi)
    dir.set(sin(phi)*cos(theta),y<0?y*belly:y,sin(phi)*sin(theta)).normalize()
  }
  const inLobe=([x,y,z,rx,ry,rz],k)=>at.set(x+dir.x*rx*k,ground(y+dir.y*ry*k),z+dir.z*rz*k)
  const lean=([x,y,z])=>soft.copy(dir).add(ex.set(x,y,z)).normalize()
  function face(x,y,z,turn){
    dummy.position.copy(at)
    dummy.lookAt(x,y,z)
    dummy.rotateZ(turn)
  }
  function add(ax,ay,az,bx,by,bz,normal,shade,phase,tint,index,lift=0){
    dummy.updateMatrix()
    centre.set(0,0,0).applyMatrix4(dummy.matrix)
    ex.set(ax,ay,az).applyMatrix4(dummy.matrix).sub(centre)
    ey.set(bx,by,bz).applyMatrix4(dummy.matrix).sub(centre)
    if(lift)centre.addScaledVector(ey,lift)
    cards.push(ex.x,ex.y,ex.z,shade,ey.x,ey.y,ey.z,phase,centre.x,centre.y,centre.z,tint,normal.x,normal.y,normal.z,index)
  }
  const plane=(w,h,...rest)=>add(w,0,0,0,h,0,...rest as [import('three').Vector3,number,number,number,number])
  // Two planes at a right angle, and an optional third one that lies flat.
  // Without it an observer above the crown would see the cards edge on.
  function tuft(size,[turn,tilt,tiltFirst],flat,...rest){
    plane(size,size,...rest)
    const c=cos(turn*PI)*size,s=sin(turn*PI)*size,v=cos(tilt)*size,w=sin(tilt)*size
    if(tiltFirst)add(c,0,-s,w*sin(turn*PI),v,w*cos(turn*PI),...rest as [import('three').Vector3,number,number,number,number])
    else add(c,s*sin(tilt),-s*cos(tilt),0,v,w,...rest as [import('three').Vector3,number,number,number,number])
    if(flat)add(size*flat,0,0,0,cos(.46*PI)*size*flat,sin(.46*PI)*size*flat,...rest as [import('three').Vector3,number,number,number,number])
  }
  function scale(from,span,unit=1){
    const s=(from+random()*span)*unit
    dummy.scale.setScalar(s)
    return s
  }

  const steps={
    skirt(){
      const {count,radii}=plant.skirt
      for(let i=0;i<count;i++){
        const angle=i/count*TAU+(random()-.5)*.35,ring=sqrt(random())
        at.set(cos(angle)*radii[0]*ring,.24+(1-ring)*.24+(random()-.5)*.1,sin(angle)*radii[1]*ring)
        dir.set(cos(angle)*.85,.22+random()*.3,sin(angle)*.85).normalize()
        face(at.x+dir.x,at.y+max(dir.y,-.25),at.z+dir.z,random()*TAU)
        const s=scale(.74,.38)
        dummy.scale.y=s*.82
        tuft(.88,plant.inner.cross,0,dir,-.26,random()*6.28318,(random()-.5)*2,role.skirt)
      }
    },
    inner(){
      const a=plant.inner
      for(const lobe of lobes)for(let i=0;i<lobe[8];i++){
        around(i,lobe[8],.7)
        inLobe(lobe,a.depth[0]+sqrt(random())*a.depth[1])
        dummy.position.copy(at)
        dummy.rotation.set((random()-.5)*a.tumble,random()*TAU,(random()-.5)*a.tumble)
        const s=scale(...a.scale as [number,number],lobe[3]/a.unit)
        dummy.scale.y=s*(a.squash[0]+random()*a.squash[1])
        tuft(a.size,a.cross,0,lean(a.lean),lobe[6],lobe[7]+random()*1.4,(random()-.5)*2,role.inner)
      }
    },
    outer(){
      const a=plant.outer
      for(const lobe of lobes)for(let i=0;i<lobe[9];i++){
        around(i,lobe[9],.5,plant.belly)
        inLobe(lobe,.62+random()*.38)
        face(at.x+dir.x,at.y+max(dir.y*a.look[0]+a.look[1],a.look[2]??-Infinity),at.z+dir.z,random()*TAU)
        const s=scale(...a.scale as [number,number],lobe[3]/a.unit)
        dummy.scale.y=s*(a.squash[0]+random()*a.squash[1])
        tuft(a.size,a.cross,a.crown,lean(a.lean),lobe[6],lobe[7]+random()*1.4,(random()-.5)*2,role.outer)
      }
    },
    sunlit(){
      const {count,size,lobes:lit,from,span,shell:k,scale:s}=plant.sunlit
      for(let i=0;i<count;i++){
        const [x,y,z,rx,ry,rz]=lobes[lit[i%lit.length]]
        dir.set(from[0]+random()*span[0],from[1]+random()*span[1],from[2]+random()*span[2]).normalize()
        at.set(x+dir.x*rx*(k[0]+random()*k[1]),y+dir.y*ry*(k[2]+random()*k[3]),z+dir.z*rz*(k[4]+random()*k[5]))
        face(at.x+dir.x,at.y+dir.y,at.z+dir.z,random()*TAU)
        scale(...s as [number,number])
        plane(size,size,dir,.2,random()*6.28318,0,role.sunlit)
      }
    },
    // The first tree draws and drops these numbers between two of its layers.
    spare(){for(let i=0;i<plant.spare;i++)random()},
    sprouts(){
      const [w,h]=plant.fringe.size
      for(const [x,y,z,yaw,pitch,s] of plant.sprouts){
        dummy.position.set(x,y,z)
        dummy.rotation.set(pitch,yaw,(random()-.5)*.4)
        dummy.scale.setScalar(s)
        plane(w,h,soft.set(.35,.85,.38),.1,random()*6.28,0,role.sprout)
      }
    },
    buds(){
      const {count,size}=plant.buds
      for(let i=0;i<count;i++){
        const [x,y,z,rx,ry,rz,shade,phase]=lobes[i%lobes.length]
        const theta=i/count*TAU+(random()-.5)*.5,rise=.25+random()*.72,flat=sqrt(1-rise*rise)
        dir.set(cos(theta)*flat,rise,sin(theta)*flat).normalize()
        const nest=.82+random()*.12
        at.set(x+dir.x*rx*nest,max(.42,y+dir.y*ry*nest),z+dir.z*rz*nest)
        face(at.x+dir.x,at.y+dir.y*.7+.15,at.z+dir.z,(random()-.5)*.65)
        const s=scale(.62,.42)
        dummy.scale.y=s*(.88+random()*.24)
        plane(size,size,dir,shade,phase+random()*6.28318,0,role.bud,.12/size)
      }
    },
    moss(){
      const {count,size,lobes:mossy}=plant.moss
      for(let i=0;i<count;i++){
        const [x,y,z,rx,ry,rz]=lobes[mossy[i%mossy.length]]
        const theta=-.3+random()*3.8,rise=-.15+random()*.55,flat=sqrt(1-rise*rise)
        dir.set(cos(theta)*flat,rise,sin(theta)*flat).normalize()
        at.set(x+dir.x*rx*.88,max(.28,y+dir.y*ry*.85),z+dir.z*rz*.88)
        face(at.x+dir.x,at.y+max(dir.y,-.25),at.z+dir.z,random()*TAU)
        scale(.58,.36)
        plane(size,size,dir,0,random()*6.28318,random(),role.moss)
      }
    },
    crevice(){
      const {count,size,pockets}=plant.crevice
      for(let i=0;i<count;i++){
        const [x,y,z]=pockets[i%pockets.length]
        at.set(x+(random()-.5)*.42,ground(y+(random()-.5)*.28),z+(random()-.5)*.32)
        face(at.x*1.4,at.y+.12,at.z*1.4+.5,random()*TAU)
        scale(.68,.36)
        plane(...size as [number,number],soft.set(0,1,0),-.4,random()*6.28318,0,role.crevice)
      }
    },
    fringe(){
      const a=plant.fringe,down=plant.outer.look[2]??-Infinity
      for(let b=0;b<a.count;b++){
        const lobe=lobes[b%lobes.length],phi=acos(1-2*random()),theta=random()*TAU,rise=cos(phi)
        dir.set(sin(phi)*cos(theta),rise<0?rise*plant.belly:rise,sin(phi)*sin(theta)).normalize()
        const {x,y,z}=inLobe(lobe,a.base[0]+random()*a.base[1]),phase=lobe[7]+random()*6.28318
        for(let k=-1;k<=1;k++){
          const spread=k*a.spread,tip=k===0?a.tip:0
          at.set(x+dir.x*tip-dir.y*spread,y+dir.y*tip+dir.x*spread,z+(random()-.5)*a.jitter)
          face(at.x+dir.x,at.y+max(dir.y,down),at.z+dir.z,atan2(dir.y,dir.x)+k*.35+(random()-.5)*.25)
          scale(...a.scale as [number,number],k===0?1.12:.92)
          plane(...a.size as [number,number],lean(a.lean),lobe[6],phase,0,role.fringe)
        }
      }
    },
    leaves:()=>shed(random,0,plant.leaves.count),
    slivers:()=>splinters(random,0,plant.slivers.count),
    wisps(){
      const a=plant.wisps
      for(let i=0;i<a.count;i++){
        const [x,y,z,rx,ry,rz]=lobes[i%lobes.length]
        motes.push(x+(a.shift[0]+random()*a.shift[1])*rx,max(a.floor??-Infinity,y+(random()-a.rise[0])*ry*a.rise[1]),
          z+(random()-.5)*rz*a.depth,drift.wisp,
          a.start[0]+random()*a.start[1],a.life[0]+random()*a.life[1],random(),a.scale[0]+random()*a.scale[1])
      }
    },
    dew(){
      const a=plant.dew
      for(let i=0;i<a.count;i++){
        const [x,y,z,rx,ry,rz]=lobes[i%lobes.length]
        if(a.rim){
          const angle=a.rim[0]+random()*a.rim[1],far=a.rim[2]+random()*a.rim[3]
          motes.push(x+cos(angle)*rx*far,max(.62,y-ry*(.05+random()*.35)),z+sin(angle)*rz*far,drift.dew)
        }else motes.push(x+(random()-.5)*rx*1.3,y-ry*(.35+random()*.45),z+(random()-.5)*rz*a.depth,drift.dew)
        const start=a.early&&i<a.early[0]?a.early.slice(1):a.start
        motes.push(start[0]+random()*start[1],a.life[0]+random()*a.life[1],random(),a.scale[0]+random()*a.scale[1])
      }
    },
    motes(){
      const a=plant.motes
      for(let i=0;i<a.count;i++){
        const [x,y,z,rx,ry,rz]=lobes[i%lobes.length]
        motes.push(x+(random()-.5)*rx*a.spread[0],max(a.floor,y+(random()-a.rise)*ry*a.spread[1]),
          z+(random()-.5)*rz*a.spread[2],drift.mote,random()*6.28318,1+floor(random()*2),random(),1)
      }
    }
  }
  function shed(r,from,to){
    const a=plant.leaves
    for(let i=from;i<to;i++){
      const [x,y,z,rx,ry,rz]=lobes[i%lobes.length],angle=r()*TAU,rise=a.rise[0]+r()*a.rise[1]
      motes.push(x+cos(angle)*rx*(a.ring[0]+r()*a.ring[1]),max(a.floor??-Infinity,y+rise*ry*a.rise[2]),
        z+sin(angle)*rz*(a.ring[0]+r()*a.ring[1]),drift.leaf,
        i<a.early[0]?a.early[1]+r()*a.early[2]:i<a.calm[0]?r()*a.calm[1]:a.late[0]+pow(r(),a.late[1])*a.late[2],
        a.life[0]+r()*a.life[1],r())
      const tier=i%20,[large,base,span,middle,middleSpan]=a.tiers
      motes.push(tier<large?base+r()*span:tier<14?middle+r()*middleSpan:.56+r()*.2)
    }
  }
  function splinters(r,from,to){
    const a=plant.slivers
    for(let i=from;i<to;i++){
      const [x,y,z,rx,ry,rz]=lobes[(i-from)%lobes.length],angle=r()*TAU
      motes.push(x+cos(angle)*rx*a.ring,max(a.floor??-Infinity,y+(r()-a.rise)*ry),z+sin(angle)*rz*a.ring,drift.sliver,
        i<a.early[0]?a.early[1]+r()*a.early[2]:a.late[0]+r()*a.late[1],
        a.life[0]+r()*a.life[1],r(),(a.scale[0]+r()*a.scale[1])*a.shrink)
    }
  }
  for(const step of plant.steps)steps[step]()
  if(surplus>0){
    const extra=mulberry32(plant.stream^0x5bd1e995),{leaves,slivers}=plant
    shed(extra,leaves.count,Math.round(leaves.count*(1+surplus)))
    splinters(extra,slivers.count,Math.round(slivers.count*(1+surplus)))
  }
  return {cards:new Float32Array(cards),motes:new Float32Array(motes)}
}

// Keep an even share of the cards and let the rest grow to cover the gaps.
export function thin(cards,share){
  if(share>=1)return cards
  const grow=pow(share,-.42),out=[]
  for(let i=0;i*CARD_FLOATS<cards.length;i++){
    if((i*.6180339887)%1>=share)continue
    const from=i*CARD_FLOATS
    for(let k=0;k<CARD_FLOATS;k++)out.push(cards[from+k]*((k<8&&k%4<3)?grow:1))
  }
  return new Float32Array(out)
}
