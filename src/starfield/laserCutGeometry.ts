import * as T from 'three'
import {dyingLights,frozenRings} from './laserCutFittings.js'

// Slice each original closed component separately. Two sides of a ring,
// forked bows and the negative space between wings must stay disconnected.
function contours(frame,add,index){
  const {normal,along,across}=frame
  const nodes=new Map(),sample=[],directions=[],bounds=new T.Box2()
  let open=0
  function endpoint(p,face){
    const u=p.dot(along),v=p.dot(across)
    // An edge and its reverse interpolate to the same point to float precision.
    const key=Math.round(u*1e5)*4194304+Math.round(v*1e5)
    let vertex=nodes.get(key)
    if(!vertex){
      vertex=Object.assign(new T.Vector2(u,v),{point:p.clone(),adjacent:[],visited:false})
      nodes.set(key,vertex)
      open++
      sample.push(p.x,p.y,p.z)
      directions.push(face.x,face.y,face.z)
      bounds.expandByPoint(vertex)
    }
    return vertex
  }
  function link(a,b,side){
    if(a===b)return
    // Face winding varies on mirrored lofts. Preserve the directed edge
    // opposite the positive half for a consistently wound cap.
    if(side>0)b.next=a
    else a.next=b
    if(a.adjacent.push(b)===2)open--
    if(b.adjacent.push(a)===2)open--
    // Neighboring drive teeth share corners in the baked ring, so
    // finish a closed contour before reading the next tooth.
    if(!open)seal()
  }
  const dark=new T.Vector3(),out=normal.clone().negate()
  function seal(){
    for(const start of nodes.values()){
      if(start.visited)continue
      const loop=[]
      let current=start
      while(current&&!current.visited){
        current.visited=true
        loop.push(current)
        current=current.adjacent.find(v=>!v.visited)
      }
      if(loop.length<3||!loop.at(-1).adjacent.includes(start))continue
      const follows=start.next===loop[1]
      const faces=T.ShapeUtils.triangulateShape(loop,[])
      let reverse=T.ShapeUtils.isClockWise(loop)===follows
      // An almost collinear lip can be dropped by ear clipping. Retain
      // every original edge rather than opening a slit in the cut.
      if(faces.length!==loop.length-2){
        reverse=!follows
        faces.length=0
        for(let i=1;i<loop.length-1;i++)faces.push([0,i,i+1])
      }
      for(const node of loop){
        node.id=add(node.point,out,dark,2)
        add(node.point,normal,dark,-2)
      }
      for(const [a,b,c] of faces){
        const i=loop[a].id,j=loop[b].id,k=loop[c].id
        if(reverse)index.push(i,k,j,i+1,j+1,k+1)
        else index.push(i,j,k,i+1,k+1,j+1)
      }
    }
    nodes.clear()
    open=0
  }
  return {endpoint,link,seal,sample,directions,bounds}
}

function cutFrame(source){
  if(!source.boundingBox)source.computeBoundingBox()
  const box=source.boundingBox,size=box.getSize(new T.Vector3())
  const tall=size.y>size.z*1.12
  const rake=T.MathUtils.clamp(.235*Math.max(size.y,size.z)/size.x+.065,.12,.42)
  const normal=new T.Vector3(rake,tall?.94:.49,tall?.43:.94).normalize()
  const across=new T.Vector3(0,normal.z,-normal.y).normalize()
  const along=new T.Vector3().crossVectors(across,normal)
  const center=box.getCenter(new T.Vector3()).multiplyScalar(.21)
  const offset=center.dot(normal)+.0132
  return {normal,along,across,offset,size}
}

function joined(data,extra,components){
  const n=data.reduce((sum,a)=>sum+a.length,0)
  const out=new Float32Array(n+extra.length)
  let offset=0
  for(const a of data){out.set(a,offset);offset+=a.length}
  out.set(extra,offset)
  return new T.BufferAttribute(out,components)
}

// The sign of cutPart selects a rigid transform. Magnitude one is plating,
// two an exposed cross section, three a fading light and four a drive ring.
export function splitHull(actor){
  const source=actor.armor.geometry,frame=cutFrame(source)
  const {normal,offset}=frame
  const lamps=dyingLights(actor),rings=frozenRings(actor)
  const sources=[source,lamps,rings].filter(Boolean)
  const count=sources.reduce((sum,o)=>sum+o.attributes.position.count,0)
  const parts=new Float32Array(count),indices=[]
  const extra={position:[],normal:[],color:[],part:[]}
  function add(p,n,c,tag){
    extra.position.push(p.x,p.y,p.z)
    extra.normal.push(n.x,n.y,n.z)
    extra.color.push(c.x,c.y,c.z)
    return count+extra.part.push(tag)-1
  }
  const section=contours(frame,add,indices)
  const p=new T.Vector3(),n=new T.Vector3(),c=new T.Vector3(),v=new T.Vector3()
  let begin=0
  function split(geometry,ends,kind){
    const {position,normal:face,color}=geometry.attributes
    const signed=i=>normal.x*position.getX(i)+normal.y*position.getY(i)+normal.z*position.getZ(i)-offset
    function edge(i,j,t,tag){
      p.fromBufferAttribute(position,i).lerp(v.fromBufferAttribute(position,j),t)
      n.fromBufferAttribute(face,i).lerp(v.fromBufferAttribute(face,j),t)
      if(kind!==3)n.normalize()
      c.fromBufferAttribute(color,i).lerp(v.fromBufferAttribute(color,j),t)
      const id=add(p,n,c,tag)
      add(p,n,c,-tag)
      return {id,node:kind!==3?section.endpoint(p,n):null}
    }
    let i=0
    for(const end of ends){
      for(;i<end;i+=3){
        const a=signed(i),b=signed(i+1),c=signed(i+2),base=begin+i
        parts[base]=a>=0?kind:-kind
        parts[base+1]=b>=0?kind:-kind
        parts[base+2]=c>=0?kind:-kind
        if(parts[base]===parts[base+1]&&parts[base]===parts[base+2]){
          indices.push(base,base+1,base+2)
          continue
        }
        // Rotate the winding until vertex A is the only one on its side.
        const k=parts[base+1]===parts[base+2]?0:parts[base]===parts[base+2]?1:2
        const A=i+k,B=i+(k+1)%3,C=i+(k+2)%3
        const d=signed(A),tag=parts[begin+A]
        const left=edge(A,B,d/(d-signed(B)),tag)
        const right=edge(A,C,d/(d-signed(C)),tag)
        indices.push(begin+A,left.id,right.id,left.id+1,begin+B,begin+C,left.id+1,begin+C,right.id+1)
        if(kind!==3)section.link(left.node,right.node,tag)
      }
      section.seal()
    }
    begin+=position.count
  }
  split(source,actor.ends,1)
  if(lamps)split(lamps,[lamps.attributes.position.count],3)
  if(rings)split(rings,rings.ends,4)
  const geometry=new T.BufferGeometry().setIndex(indices)
  for(const key of ['position','normal','color'])
    geometry.setAttribute(key,joined(sources.map(o=>o.attributes[key].array),extra[key],3))
  geometry.setAttribute('cutPart',joined([parts],extra.part,1))
  const position=new T.Float32BufferAttribute(section.sample,3)
  const ejection=new T.Float32BufferAttribute(section.directions,3)
  const debris={attributes:{position,hub:position,normal:ejection,burst:ejection}}
  return {...frame,geometry,debris,bounds:section.bounds}
}
