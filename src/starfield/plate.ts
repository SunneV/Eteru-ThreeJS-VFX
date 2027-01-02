import {BackSide,Box3,DoubleSide,Quaternion,Ray,Triangle,Vector3} from 'three'
import {sectorAngle} from './tactics.js'

// Hull builders append spatially adjacent fittings. Short consecutive
// batches give tight bounds without sorting vertices or changing the
// renderer's draw ranges. Keep the index only as long as the geometry.
const hulls=new WeakMap()
const face=new Triangle(),ray=new Ray(),spot=new Vector3(),guide=new Vector3()
const normal=new Vector3(),bestPoint=new Vector3(),bestNormal=new Vector3()
const stride=36
const left=new Vector3(),right=new Vector3(),inv=new Quaternion()

// Work in the tilted hull's coordinates, but keep the opening in the
// horizontal sector the captain sees on the tactical display.
function setSector(actor,side){
  if(!Number.isInteger(side)||!Number.isFinite(actor.unit?.heading))return false
  inv.copy(actor.group.quaternion).invert()
  const a=actor.unit.heading+side*sectorAngle
  const low=a-.499*sectorAngle,high=a+.499*sectorAngle
  left.set(-Math.sin(low),0,Math.cos(low)).applyQuaternion(inv)
  right.set(Math.sin(high),0,-Math.cos(high)).applyQuaternion(inv)
  return true
}

function inside(p){
  return left.dot(p)>0&&right.dot(p)>0
}

export function fitsOpening(actor,sites,side){
  if(!setSector(actor,side))return true
  for(let i=0;i<sites.count;i++)if(!inside(sites.points[i]))return false
  return true
}

export function preparePlates(geometry){
  const pos=geometry.attributes.position,index=geometry.index
  const cached=hulls.get(geometry)
  if(cached?.pos===pos&&cached.index===index&&cached.position===pos.version&&cached.indices===index?.version)return cached
  const size=index?.count??pos.count
  function vertex(out,i){
    return out.fromBufferAttribute(pos,index?index.getX(i):i)
  }
  function triangle(i){
    vertex(face.a,i)
    vertex(face.b,i+1)
    vertex(face.c,i+2)
  }
  const blocks=[]
  for(let start=0;start<size;start+=stride){
    const bounds=new Box3(),end=Math.min(start+stride,size)
    for(let i=start;i<end;i++)bounds.expandByPoint(vertex(spot,i))
    blocks.push({bounds,start,end})
  }
  const model={blocks,triangle,pos,index,position:pos.version,indices:index?.version}
  hulls.set(geometry,model)
  return model
}

function save(){
  face.getNormal(normal)
  if(normal.lengthSq()<.5)return false
  if(normal.dot(ray.direction)>0)normal.negate()
  bestPoint.copy(spot)
  bestNormal.copy(normal)
  return true
}

// A ray through an open lattice can miss every near triangle. Place the
// scorch on a real adjoining strut of the same hemisphere, never on a
// back plate reached by passing through the ship's center.
function adjoining(model,p,limited){
  guide.copy(p).multiplyScalar(.62)
  const penalty=p.length()*2
  let distance=Infinity
  for(const block of model.blocks){
    if(block.bounds.distanceToPoint(guide)>distance)continue
    for(let i=block.start;i<block.end;i+=3){
      model.triangle(i)
      face.closestPointToPoint(guide,spot)
      const length=spot.distanceTo(guide)+(limited&&!inside(spot)?penalty:0)
      if(length<distance&&spot.dot(ray.direction)<-1e-5&&save())distance=length
    }
  }
  return distance<Infinity
}

function firstSurface(model,side,p){
  let limit=p.lengthSq()
  const back=side===BackSide,cull=side!==DoubleSide
  let hit=false
  for(const block of model.blocks){
    if(!ray.intersectsBox(block.bounds))continue
    for(let i=block.start;i<block.end;i+=3){
      model.triangle(i)
      const {a,b,c}=face
      if(!ray.intersectTriangle(back?c:a,b,back?a:c,cull,spot))continue
      const length=spot.distanceToSquared(p)
      if(length>=limit||spot.dot(ray.direction)>-1e-6)continue
      if(!save())continue
      limit=length
      hit=true
    }
  }
  return hit
}

export function plate(actor,sites,side?){
  const limited=setSector(actor,side)
  const {geometry,material}=actor.armor
  const model=preparePlates(geometry)
  for(let i=0;i<sites.count;i++){
    const p=sites.points[i]
    ray.origin.copy(p)
    ray.direction.copy(p).normalize().negate()
    if(firstSurface(model,material.side,p)||adjoining(model,p,limited)){
      p.copy(bestPoint)
      sites.normals[i].copy(bestNormal)
    }else p.multiplyScalar(.31)
  }
  return model
}
