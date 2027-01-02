import * as T from 'three'
import {indicators,laminate,plateDetail} from './fittings.js'
import {crystal,sleeve} from './forms.js'

// Cross sections are [axial position, height, lateral offset, half-height,
// half-width]. Keep the lit facets and the hot seams in separate draw calls.
const rim=[[-.62,1],[.62,1],[1,.48],[1,-.48],[.62,-1],[-.62,-1],[-1,-.48],[-1,.48]]
function batch(scale){
  const coords=[],tints=[],ends=[],curves=[],grown=[]
  const tint=new T.Color()
  function tri(a,b,c,shade){
    coords.push(...a,...b,...c)
    for(let i=0;i<3;i++)tints.push(tint.r*shade,tint.g*shade,tint.b*shade)
  }
  function loft(color,...sections){
    tint.set(color)
    let previous
    const n=rim.length
    for(const [x,y,z,h,w] of sections){
      const ring=rim.map(([u,v])=>[x,y+h*v,z+w*u])
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        if(!previous){tri([x,y,z],ring[j],ring[i],1);continue}
        const shade=[1.03,.96,.78,.62,.65,.62,.78,.96][i]
        tri(previous[i],previous[j],ring[i],shade)
        tri(ring[i],previous[j],ring[j],shade)
      }
      previous=ring
    }
    const [x,y,z]=sections.at(-1)
    for(let i=0;i<n;i++)tri([x,y,z],previous[i],previous[(i+1)%n],1)
    // Each loft is one closed component, even after batching for the GPU.
    ends.push(coords.length/3)
  }
  // Extrude a convex, planar outline. Mirrored plates may use either
  // winding. Both caps and the side walls form one closed wreck piece.
  function plate(color,offset,...points){
    const [dx,dy,dz]=offset,[a,b,c]=points
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
    const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2]
    if(dx*(v*z-w*y)+dy*(w*x-u*z)+dz*(u*y-v*x)<0)points.reverse()
    tint.set(color)
    const cap=points.map(([x,y,z])=>[x+dx,y+dy,z+dz])
    for(let i=1;i<points.length-1;i++){
      tri(points[0],points[i+1],points[i],.73)
      tri(cap[0],cap[i],cap[i+1],1.03)
    }
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length
      tri(points[i],points[j],cap[i],.81)
      tri(cap[i],points[j],cap[j],.81)
    }
    ends.push(coords.length/3)
  }
  // A curved piece brings its own corners and the normals of its surface.
  function facets(color,corners,normals){
    tint.set(color)
    if(normals)curves.push([coords.length,normals])
    corners.forEach((p,i)=>{
      const shade=normals?.87+.14*normals[3*i+1]:1
      coords.push(...p)
      tints.push(tint.r*shade,tint.g*shade,tint.b*shade)
    })
    ends.push(coords.length/3)
  }
  // A smooth sleeve along a curved spine. Its normals, sway and weave live
  // in vertex attributes next to those of the flat plates.
  function tube(color,options,...sections){
    tint.set(color)
    const {faces,...soft}=sleeve(options,sections)
    grown.push({at:coords.length/3,scale,...soft})
    for(const [a,b,c,shade] of faces)tri(a,b,c,shade)
    ends.push(coords.length/3)
  }
  // The convex hull of a few points: one cut stone, flat on every side.
  function shard(color,...points){
    tint.set(color)
    for(const [a,b,c,shade] of crystal(points))tri(a,b,c,shade)
    ends.push(coords.length/3)
  }
  function panel(color,x,y,z,l,h,w){
    loft(color,[x-l*.5,y,z,h*.5,w*.5],[x+l*.5,y,z,h*.5,w*.5])
  }
  function shape(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
    geometry.scale(scale,scale,scale)
    geometry.computeVertexNormals()
    for(const [start,list] of curves)geometry.attributes.normal.array.set(list,start)
    if(grown.length)weave(geometry,grown)
    return geometry
  }
  function mount(group,name,mat){
    const mesh=new T.Mesh(shape(),mat)
    mesh.name=name
    group.add(mesh)
    return mesh
  }
  const result={loft,panel,plate,facets,tube,shard,mount,ends,shape}
  return result as typeof result & {drive?:number}
}

// limb: sway at this vertex, inner light, a number of its own, jaw travel.
// grain: distance around and along the sleeve, for veins and growth rings.
function weave(geometry,grown){
  const {normal,position}=geometry.attributes
  const limb=new T.BufferAttribute(new Float32Array(4*position.count),4)
  const grain=new T.BufferAttribute(new Float32Array(2*position.count),2)
  for(const {at,scale,normals,limbs,grains} of grown){
    normal.array.set(normals,at*3)
    limb.array.set(limbs,at*4)
    grain.array.set(grains,at*2)
    for(let i=at;i<at+normals.length/3;i++){
      limb.setX(i,limb.getX(i)*scale)
      limb.setW(i,limb.getW(i)*scale)
    }
  }
  geometry.setAttribute('limb',limb).setAttribute('grain',grain)
}

export const machine=()=>batch(1)

export function drydock(group,name,tint,scale=1,style='steel',rig?){
  const hull=batch(scale),lights=batch(scale),jets=[],ranges=[]
  function housing(x,y,z,r){
    hull.loft('#192437',[x,y,z,r,r],[x+r*.5,y,z,r*1.14,r*1.14],[x+r*2,y,z,r*1.2,r*1.2])
    for(let i=0;i<3;i++)hull.panel(i===1?'#253341':'#56616b',x+r*(.27+i*.66),y,z,r*(i===1?.36:.215),r*2.39,r*2.39)
  }
  // `bell` builds the housing of a style that does not use the plain one.
  function nozzle(x,y,z,r,bell=housing){
    bell(x,y,z,r)
    const start=lights.ends.at(-1)??0
    lights.panel(tint,x-.008,y,z,.025,r*1.65,r*1.65)
    ranges.push([start,lights.ends.at(-1),y*scale,z*scale,r*scale])
    jets.push([x*scale,y*scale,z*scale,r*scale])
  }
  // A grown or crystalline drive has no machined housing around it.
  function vent(color,x,y,z,r,depth=.03){
    const start=lights.ends.at(-1)??0
    lights.panel(color,x-depth*.5,y,z,depth,r*1.5,r*1.5)
    ranges.push([start,lights.ends.at(-1),y*scale,z*scale,r*scale])
    jets.push([x*scale,y*scale,z*scale,r*scale])
  }
  // A style brings its own skin. It may dress the finished mesh with more
  // attributes and tick with the drive. The lamps stay a second draw.
  function finish({skin=laminate,lamps=indicators}={}){
    const main=jets.length>0
    if(rig){
      rig.finish(hull,lights)
      lights.drive=rig.drive
    }
    const coat=main?skin(style):null
    const armor=hull.mount(group,name+' · armor',coat?.material??new T.MeshStandardMaterial({
      vertexColors:true,fog:false,roughness:.43,metalness:.28,flatShading:true}))
    if(main)plateDetail(armor,hull.ends)
    coat?.dress?.(armor,hull.ends)
    const lamp=main?lamps(lights,ranges,group,name,style):null
    const power=coat?.tick?(t,gain)=>{lamp(t,gain);coat.tick(t,gain)}:lamp
    if(!main)lights.mount(group,name+' · running lights',new T.MeshBasicMaterial({
      vertexColors:true,fog:false,color:new T.Color(3.2,3.2,3.2)}))
    return {jets,armor,ends:hull.ends,power,coat:coat?.prepare,trim:coat?.trim}
  }
  return {...hull,lights,nozzle,vent,finish}
}
