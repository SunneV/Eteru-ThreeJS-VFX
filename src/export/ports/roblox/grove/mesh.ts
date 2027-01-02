import {Box3,Vector2,Vector3,Vector4} from 'three'
import {paint,pigmentMap} from './pigment.js'
import {bindWind} from './wind.js'
import {detailMap} from './marks.js'
import {snowRim} from './snow.js'
import {colorAtlas} from './atlas.js'
import {drift} from './drift.js'

interface PlantVertex {
  shape?:string
  kind?:number
  shade?:number
  flex?:number
  cover?:number
}


const passes=new Set(['Cliff','Wood','Sprays','Foliage','Flowers and fruit','Snow'])
const MAX_FACES=19500

function vertex(){
  const result={at:new Vector3(),normal:new Vector3(),uv:new Vector2(),tint:new Vector3(),
    rig:new Vector4(0,0,0,0),color:new Vector3(),phase:0,card:false}
  return result as typeof result & PlantVertex
}

// Expand the authored crossed leaf instances, including the arch around
// the diagonal midrib. They retain their local axes from every camera.
function brush(a,u,plant){
  const legacy=!!a.cardAt,x=new Vector3(),y=new Vector3(),rib=new Vector3(),delta=new Vector3()
  const origin=new Vector3(),axis=new Vector3(),stamps=new Map()
  const {width,height}=u.sheet.image
  return i=>{
    const v=vertex(),j=Math.floor(i/a.position.count),k=i%a.position.count
    const {position,uv}=a
    const along=a.cardX??a.alongShade,across=a.cardY??a.acrossFlex
    const center=a.cardAt??a.centerSize,face=a.cardFace??a.faceLoad
    x.fromBufferAttribute(along,j);y.fromBufferAttribute(across,j)
    origin.fromBufferAttribute(center,j);axis.fromBufferAttribute(face,j)
    const span=Math.max(.00001,x.length()+y.length())
    const phase=center.getW(j)
    const kind=legacy?face.getW(j):a.tintKind.getW(j)%8
    const stamp=legacy?0:Math.floor(a.tintKind.getW(j)/8)
    const brushIndex=kind===4?5:kind>6?4:stamp
    if(!stamps.has(brushIndex)){
      const cell=u.cells[brushIndex===5?2:brushIndex===4?1:0]
      const tiled=!legacy&&brushIndex<4,side=tiled?.5:1
      const x=cell.x+(tiled?stamp%2*cell.z*.5:0),y=cell.y+(tiled?Math.floor(stamp/2)*cell.w*.5:0)
      stamps.set(brushIndex,[x*width,y*height,side*cell.z*width,side*cell.w*height])
    }
    v.shape=stamps.get(brushIndex)
    v.kind=kind;v.card=true;v.shade=along.getW(j)
    v.phase=legacy?phase:phase*2-1
    v.flex=legacy?.63:across.getW(j)
    if(legacy)v.tint.set(-1,0,0)
    else{
      v.tint.fromBufferAttribute(a.tintKind,j)
      v.rig.fromBufferAttribute(a.elastic,j)
    }
    v.cover=legacy?0:face.getW(j)*plant.snow
    delta.copy(x).multiplyScalar(position.getX(k)).addScaledVector(y,position.getY(k))
    const arch=(.86+.37*phase)*(1-.26*v.cover)
    rib.crossVectors(x,y).multiplyScalar(position.getZ(k)*arch/span)
    v.at.copy(origin).add(delta).add(rib)
    v.at.y+=.015*plant.height*v.cover
    v.normal.copy(axis).addScaledVector(delta,legacy?0:1.75/span).normalize()
    v.uv.fromBufferAttribute(uv,k)
    return v
  }
}

function surface(layer,a,plant){
  return i=>{
    const v=vertex()
    v.at.fromBufferAttribute(a.position,i);v.normal.fromBufferAttribute(a.normal,i).normalize()
    v.kind=a.pigment?.getX(i)??0
    v.shade=a.pigment?.getY(i)??a.mineral?.getX(i)??0
    v.flex=a.pigment?.getZ(i)??(a.limb?.getY(i)===0?.12:.41)
    v.cover=(a.pigment?.getW(i)??v.normal.y)*plant.snow
    if(a.tint)v.tint.fromBufferAttribute(a.tint,i)
    if(a.limb)v.tint.fromBufferAttribute(a.limb,i)
    if(a.uv)v.uv.fromBufferAttribute(a.uv,i)
    if(a.elastic)v.rig.fromBufferAttribute(a.elastic,i)
    if(layer==='Cliff')v.rig.w=-1
    if(layer==='Wood'){
      v.uv.y*=a.limb?1:Math.max(.88,-v.tint.x)
      v.cover*=.64
    }
    if(layer==='Sprays'&&(v.kind<2.5||v.kind>4.5))v.cover*=.69
    if(layer==='Snow')v.at.y+=plant.height*.012*v.cover
    return v
  }
}

function compileLayer(mesh,plant,wind,box,maps,parts){
  const {name,geometry,material}=mesh,a=geometry.attributes
  const u=Object.fromEntries(Object.entries<import('three').IUniform>(material.uniforms).map(([k,v])=>[k,v.value]))
  const texture:(ReturnType<typeof detailMap> | ReturnType<typeof pigmentMap>) & Partial<Pick<ReturnType<typeof detailMap>,'locate'|'mask'>>=name==='Sprays'||name==='Flowers and fruit'?detailMap(name,a):pigmentMap(name,u)
  const map=texture?maps.push(texture):0
  const read=name==='Foliage'?brush(a,u,plant):surface(name,a,plant)
  const snow=name==='Snow'?snowRim(geometry,read,plant.height):null
  const vertices=[],stride=a.position.count
  const point=i=>{
    if(vertices[i])return vertices[i]
    const v=snow?snow.point(i):read(i)
    paint(name,u,v,v.color)
    texture?.locate?.(v)
    v.weights=wind.bind(v)
    v.at.multiply(plant.dimensions);v.at.y+=plant.elevation
    box.expandByPoint(v.at)
    return vertices[i]=v
  }
  const index=snow?.faces??geometry.index?.array,n=index?.length??stride
  let part,ids
  function add(id){
    if(ids.has(id))return ids.get(id)
    const i=part.points.push(point(id))-1
    ids.set(id,i)
    return i
  }
  for(let j=0;j<(geometry.instanceCount??1);j++){
    for(let i=0;i<n;i+=3){
      const offset=j*stride
      const x=offset+(index?.[i]??i),y=offset+(index?.[i+1]??i+1),z=offset+(index?.[i+2]??i+2)
      if(!part||part.faces.length>=3*MAX_FACES){
        part={name,map,points:[],faces:[]}
        parts.push(part)
        ids=new Map()
      }
      part.faces.push(add(x),add(y),add(z))
    }
  }
  if(texture?.mask)maps[map-1]=colorAtlas(geometry,vertices,texture)
}

const faces=g=>(g.index?.count??g.attributes.position.count)/3*(g.instanceCount??1)
const cost=list=>list.reduce((n,m)=>n+Math.ceil(faces(m.geometry)/MAX_FACES),0)

// Reserve an editable mesh for the airborne strokes and headroom for the
// client while compacting each part. Only switch layers which actually save
// a mesh. The pack keeps the same seed, knots and sockets at every detail.
function fit(plant){
  const layers=plant.group.children.filter(m=>m.visible&&passes.has(m.name))
  const reduced=[]
  for(let lod=1;lod<=3&&cost(layers)>6;lod++){
    const lower=plant.detail(lod)
    for(const name of ['Wood','Sprays','Flowers and fruit','Snow','Foliage']){
      if(cost(layers)<=6)break
      const i=layers.findIndex(m=>m.name===name),next=lower.getObjectByName(name)
      if(i<0||!next||cost([next])>=cost([layers[i]]))continue
      layers[i]=next
      reduced.push({name,lod})
    }
  }
  return {layers,reduced}
}

export function assemble(plant,spec){
  const parts=[],maps=[],bounds=new Box3(),wind=bindWind(plant)
  const {layers,reduced}=fit(plant)
  for(const mesh of layers)compileLayer(mesh,plant,wind,bounds,maps,parts)
  if(bounds.isEmpty())throw Error('The selected plant has no geometry')
  const box={center:bounds.getCenter(new Vector3()).toArray(),span:Math.max(...bounds.getSize(new Vector3()).toArray())*1.12}
  const motion=wind.animate(spec)
  return {parts,maps,box,motion,reduced,air:drift(plant,motion.poses,spec)}
}
