import {rimContact} from './rockRim.js'
import {classes} from '../combat/space/classes.js'
import {moduleHit} from './damage.js'
import {damageRock,rockDistance} from './rockSdf.js'
import {clamp,facing,impact,wrap} from './tactics.js'

// Project a point onto the oriented hull. A scalar multiplier describes
// the surface normal even for the tall Monolith and the wide Eclipse.
function closest(unit,x,y,z,heading,scale){
  const [a,b,c]=classes[unit.key].radii
  const cos=Math.cos(heading),sin=Math.sin(heading)
  const h=x*cos+z*sin,k=z*cos-x*sin
  const aa=(a*scale)**2,bb=(b*scale)**2,cc=(c*scale)**2
  const shell=h*h/aa+y*y/bb+k*k/cc
  if(shell<1){
    const depth=(1-Math.sqrt(shell))*Math.min(a,b,c)*scale
    return {x,y,z,depth}
  }
  let l=Math.max(0,Math.sqrt(aa*h*h+bb*y*y+cc*k*k)-Math.max(aa,bb,cc))
  for(let i=0;i<6;i++){
    const f=aa*(h/(aa+l))**2,g=bb*(y/(bb+l))**2,j=cc*(k/(cc+l))**2
    if(f+g+j<1.00001)break
    l+=(f+g+j-1)/(2*(f/(aa+l)+g/(bb+l)+j/(cc+l)))
  }
  const forward=h*aa/(aa+l),side=k*cc/(cc+l)
  return {x:forward*cos-side*sin,y:y*bb/(bb+l),z:forward*sin+side*cos,depth:0}
}

function outward(rock,t,x,y,z,dx,dz){
  const e=.0005
  const a=rockDistance(rock,t,x+e,y,z)-rockDistance(rock,t,x-e,y,z)
  const b=rockDistance(rock,t,x,y+e,z)-rockDistance(rock,t,x,y-e,z)
  const c=rockDistance(rock,t,x,y,z+e)-rockDistance(rock,t,x,y,z-e)
  const length=Math.hypot(a,b,c)
  if(length>1e-8)return {x:a/length,y:b/length,z:c/length}
  const d=Math.hypot(dx,dz)
  return d?{x:-dx/d,y:0,z:-dz/d}:{x:-1,y:0,z:0}
}

// A sphere touching the hull is only a candidate. Project again onto the
// actual stone at a facet or cut so an opening in the rock remains clear.
function contact(unit,rock,time,heading,x,y,z,scale){
  const dx=rock.x-x,dy=(rock.y??0)-y,dz=rock.z-z
  let q=closest(unit,dx,dy,dz,heading,scale)
  if((q.x-dx)**2+(q.y-dy)**2+(q.z-dz)**2>rock.radius*rock.radius)return
  if(rock.cuts?.length){
    const [a,b,c]=classes[unit.key].radii
    const lip=rimContact(rock,time,x,y,z,heading,a*scale,b*scale,c*scale)
    if(lip||!q.depth||rockDistance(rock,time,rock.x,rock.y??0,rock.z)>0)return lip
  }
  // A recovering sector can engulf a fragment. The interior gradient
  // is ambiguous there, so find its outer lip towards the ship.
  if(q.depth>0){
    const d=Math.hypot(dx,dz)
    const normal=d>.001?{x:-dx/d,y:0,z:-dz/d}:{x:-Math.cos(heading),y:0,z:-Math.sin(heading)}
    let rim=rock.radius
    const point={x:rock.x,y:rock.y??0,z:rock.z}
    for(let i=0;i<8;i++){
      point.x=rock.x+normal.x*rim
      point.z=rock.z+normal.z*rim
      const gap=rockDistance(rock,time,point.x,point.y,point.z)
      if(gap<=.001)break
      rim-=gap
    }
    return {normal,point,depth:q.depth+Math.max(0,rim)}
  }
  for(let i=0;i<4;i++){
    const px=x+q.x,py=y+q.y,pz=z+q.z
    const gap=rockDistance(rock,time,px,py,pz)
    if(gap>0&&i===3)return
    const n=outward(rock,time,px,py,pz,dx,dz)
    const point={x:px-n.x*gap,y:py-n.y*gap,z:pz-n.z*gap}
    if(gap<=0)return {point,normal:n,depth:q.depth-gap}
    const next=closest(unit,point.x-x,point.y-y,point.z-z,heading,scale)
    if((next.x-q.x)**2+(next.y-q.y)**2+(next.z-q.z)**2<1e-8)return
    q=next
  }
}

function strike(battle,unit,rock,contact,speed,mass){
  const {point,normal}=contact
  const stone=.2+.52*rock.radius**3
  const energy=mass*stone/(mass+stone)*speed*speed
  // Reduced mass alone quickly saturates for a fighter hitting bedrock.
  // A larger face deforms less than a chip. Keep a quadratic response
  // at cruising speed and soften lethal peaks without a flat damage cap.
  const load=energy*(3.25+1.22*rock.radius)
  const knee=unit.spec.hp*.52,tail=unit.spec.hp*.3
  const pressure=load<=knee?load:knee-tail*Math.expm1((knee-load)/tail)
  const gun={key:'rock',family:'rail',shield:pressure,hull:pressure*.84}
  const hit=impact(unit,point,gun,1,contact.side)
  const serial=++battle.serial
  const fault=moduleHit(unit,hit,serial)
  const magnitude=clamp(Math.sqrt(energy)*.37,.15,1.5)
  rock.struck=battle.time
  if(energy>(rock.radius<1.3?.06:.12+.3*rock.radius)){
    rock.hp=Math.max(0,rock.hp-1)
    const cut=Math.min(rock.radius*.32,.48*magnitude)
    if(rock.hp)damageRock(rock,battle.time,point,{x:-normal.x,y:-normal.y,z:-normal.z},cut,cut*1.35)
  }
  battle.events.push({...hit,type:'collision',source:unit.id,target:unit.id,time:battle.time,serial,
    rock:rock.id,point,normal,breach:hit.broken,broken:!rock.hp,radius:rock.radius,speed,
    magnitude,power:magnitude,fault,destroyed:!unit.hp})
  return rock.hp?1:stone/(stone+mass)
}

// Remove only the inward velocity in the moving obstacle's frame.
// The remaining lateral motion decays under thruster control in helm().
function resolve(battle,unit,rock,hit,dx,dz,rest){
  let n=hit.normal
  // The wide hull rides over the lip of its own crater. A point normal
  // inside the fresh cut would drag a glancing pass back into the hole.
  if(unit.contacts?.[rock.id]&&rock.cuts?.length){
    const x=unit.x-rock.x,y=unit.y-(rock.y??0),z=unit.z-rock.z
    const d=Math.hypot(x,y,z)
    if(d>.001&&x*n.x+y*n.y+z*n.z<d*.96)n={x:x/d,y:y/d,z:z/d}
  }
  const planar=Math.hypot(n.x,n.z)
  const x=planar>1e-5?n.x/planar:-Math.cos(unit.heading)
  const z=planar>1e-5?n.z/planar:-Math.sin(unit.heading)
  const f=Math.cos(unit.heading),s=Math.sin(unit.heading)
  const vx=f*unit.velocity+unit.slideX,vz=s*unit.velocity+unit.slideZ
  const {mass,radii:[a,,c]}=classes[unit.key]
  const inertia=(a*a+c*c)/5
  const lever=hit.balanced?0:(hit.point.z-unit.z)*x-(hit.point.x-unit.x)*z
  const ratio=1/(1+lever*lever/inertia)
  const inward=((rock.vx??0)-vx)*x+((rock.vz??0)-vz)*z+unit.turn*lever
  let speed=inward*planar-unit.climb*n.y
  let loss=1
  if(rock.spin&&!unit.contacts?.[rock.id]){
    const p=hit.point,t=battle.time
    const a=rockDistance(rock,t-.005,p.x,p.y,p.z),b=rockDistance(rock,t,p.x,p.y,p.z)
    speed+=(a-b)/.005
  }
  if(!unit.contacts?.[rock.id]&&speed>.12){
    const contacts=unit.contacts??={}
    contacts[rock.id]=true
    loss=strike(battle,unit,rock,hit,speed,mass*ratio)
  }
  if(rock.hp){
    if(!unit.id&&inward>.001&&x*f+z*s<-.43){
      unit.blockedBy=rock.id
      unit.blockedUntil=battle.time+.24
    }
    const shift=Math.max(0,(hit.depth+.001)/Math.max(.25,planar)-(dx*x+dz*z)*rest)
    unit.x+=x*shift
    unit.z+=z*shift
  }
  if(inward<=0)return
  const impulse=inward*loss*ratio
  const ax=vx+x*impulse,az=vz+z*impulse
  unit.turn-=lever*impulse/inertia
  unit.velocity=Math.max(0,ax*f+az*s)
  unit.slideX=ax-f*unit.velocity
  unit.slideZ=az-s*unit.velocity
}

// For grazing impacts, the rock's centre and its touching facet can sit
// in different sectors. Sample the live field first and only test armour
// behind a gap. Keep the sector at the instant of contact through resolve.
function surface(unit,rock,time,heading,x,y,z){
  const field=unit.shields
  let hit:ReturnType<typeof contact> & {side?:number}=contact(unit,rock,time,heading,x,y,z,field?1:.81)
  if(!hit)return
  const pose={x,z,heading}
  hit.side=facing(pose,hit.point)
  if(field&&unit.sectors[hit.side]<=0){
    hit=contact(unit,rock,time,heading,x,y,z,.81)
    if(!hit)return
    hit.side=facing(pose,hit.point)
  }
  return hit
}

function sweep(battle,unit,rock,dt,dx,dy,dz){
  const [a,b,c]=classes[unit.key].radii
  const turn=wrap(unit.heading-(unit.fromHeading??unit.heading))
  const path=Math.hypot(dx,dy,dz)+Math.max(a,b,c)*Math.abs(turn)
  const steps=clamp(Math.ceil(path/(.5*Math.min(a,b,c))),1,24)
  const sample=rest=>surface(unit,rock,battle.time-dt*rest,unit.heading-turn*rest,
    unit.x-dx*rest,unit.y-dy*rest,unit.z-dz*rest)
  for(let i=1;i<=steps;i++){
    let rest=1-i/steps,hit=sample(rest)
    if(!hit)continue
    // Locate the first touch, not the normal at the end of the frame.
    // Ongoing pairs only need separation and never pay for refinement.
    if(!unit.contacts?.[rock.id]){
      let earlier=rest+1/steps
      for(let j=0;j<7&&(earlier-rest)*path>.001;j++){
        const mid=(rest+earlier)*.5,probe=sample(mid)
        if(probe){hit=probe;rest=mid}
        else earlier=mid
      }
    }
    resolve(battle,unit,rock,hit,dx,dz,rest)
    return
  }
}

export function collideRocks(battle,dt){
  if(!battle.rocks?.length)return
  for(const unit of battle.units){
    if(!unit.hp)continue
    const [a,b,c]=classes[unit.key].radii
    const radius=Math.max(a,b,c)
    const startX=unit.fromX??unit.x,startZ=unit.fromZ??unit.z
    const step2=Math.max((unit.x-startX)**2+(unit.z-startZ)**2,(3.8*dt)**2)
    for(const rock of battle.rocks){
      if(!rock.hp||!unit.hp)continue
      const rx=rock.x-unit.x,ry=(rock.y??0)-unit.y,rz=rock.z-unit.z
      const range=radius+rock.radius
      const dx=unit.x-startX-(rock.vx??0)*dt
      const dy=unit.y-(unit.fromY??unit.y)
      const dz=unit.z-startZ-(rock.vz??0)*dt
      const d2=rx*rx+ry*ry+rz*rz
      if(unit.contacts?.[rock.id]){
        const q=closest(unit,rx,ry,rz,unit.heading,1)
        if((q.x-rx)**2+(q.y-ry)**2+(q.z-rz)**2>(rock.radius+.25)**2)delete unit.contacts[rock.id]
      }
      if(d2>(range+Math.abs(dx)+Math.abs(dy)+Math.abs(dz))**2)continue
      sweep(battle,unit,rock,dt,dx,dy,dz)
      // Vertical passes and returning shields can enlarge a contact in
      // one tick. Resolve any excess overlap over the following steps.
      const x=unit.x-startX,z=unit.z-startZ,d=x*x+z*z
      if(d>step2){
        const k=Math.sqrt(step2/d)
        unit.x=startX+x*k
        unit.z=startZ+z*k
      }
    }
  }
}
