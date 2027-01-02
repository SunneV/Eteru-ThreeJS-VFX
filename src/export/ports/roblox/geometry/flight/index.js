import {feathers,plume} from './feathers.js'
import {fingers,sails} from './sails.js'

function sheet(a){
  const w=a.indices?.[1],h=a.n/w
  const {uv,seat}=a.geometry.attributes
  return w>=3&&h>=3&&Number.isInteger(h)&&a.indices[0]===0&&a.indices[2]===1&&
    seat?.count===a.count&&seat.itemSize===4&&uv?.count===a.n&&
    uv.getX(0)===0&&uv.getY(0)===1&&uv.getX(a.n-1)===1&&uv.getY(a.n-1)===0
}

function role(a){
  const u=a.material?.uniforms,vs=a.material?.vertexShader
  if(!vs||!u||a.peak!==a.count)return
  const g=a.geometry.attributes
  if(u.uPose&&u.uFrame&&u.uSkin&&vs.includes('poseAt(int row)')){
    if(a.count===1&&g.bone&&g.weight&&vs.includes('attribute vec3 bone,weight')){
      for(let j=0;j<a.n;j++)if(g.bone.getX(j)>9)return 'hide'
      return 'head'
    }
    if(a.count===1&&g.part&&vs.includes('vKind=part-id'))return 'horn'
    if(u.uWeb&&a.count===10&&sheet(a)&&vs.includes('vec3 p=board'))return 'sails'
    if(u.uWeb&&a.count===8&&sheet(a)&&a.indices[1]>=4&&vs.includes('p=finger(k,v)'))return 'fingers'
  }
  if(u.wingMap&&u.bodyMap&&u.mapFrom&&vs.includes('bodyAt(float T,int row)')){
    if(a.count===1&&g.part&&vs.includes('Bearing headAt(float T)')&&vs.includes('void pose(inout'))return 'bird'
    if(sheet(a)&&vs.includes('cloaked(plume'))return 'quills'
    if(sheet(a)&&vs.includes('vec3 p=mantle'))return 'mantle'
  }
}

// Reuse the same vertex allowance, including duplicate passes that only
// restored depth or fog. Every point remains a live source shader sample.
export function flightRows(rows,append,surface){
  const formations=new Map(),claimed=new Set()
  for(const a of rows){
    const part=role(a)
    if(!part)continue
    const u=a.material.uniforms,key=u.uStorm??u.uPose??u.bodyMap
    if(!formations.has(key))formations.set(key,{parts:[],cost:0})
    const group=formations.get(key),other=group[part]
    if(other&&other.object.geometry!==a.object.geometry)group.mixed=true
    if(!other||other.material.colorWrite===false||a.solid&&!other.solid)group[part]=a
    group.parts.push(a)
    group.cost+=a.budget
  }
  for(const g of formations.values()){
    if(g.mixed||!g.hide||!g.head||!g.horn||!g.sails||!g.fingers)continue
    const paired=!!(g.bird&&g.quills&&g.mantle)
    if(!paired&&(g.bird||g.quills||g.mantle))continue
    const dragon=Math.floor(g.cost*(paired?.63:1)),bird=g.cost-dragon
    if(dragon<350||paired&&bird<180)continue
    const shape=paired?feathers(g.quills,Math.floor(bird*.65)):null
    if(paired&&!shape)continue
    for(const a of g.parts)claimed.add(a)
    const put=(a,s)=>{append(a,[0],s);return s.vertices.length}
    const wing=put(g.sails,sails(g.sails,Math.floor(dragon*.31)))
    const bone=put(g.fingers,fingers(g.fingers,Math.floor(dragon*.17)))
    const head=put(g.head,surface(g.head,Math.floor(dragon*.11)))
    const horn=put(g.horn,surface(g.horn,Math.floor(dragon*.12)))
    put(g.hide,surface(g.hide,dragon-wing-bone-head-horn))
    if(paired){
      g.bird.emissive=g.quills.emissive=g.mantle.emissive=true
      const cover=put(g.quills,shape)
      const n=Math.min(g.mantle.pool.length,Math.floor(bird*.16/4))
      append(g.mantle,g.mantle.pool.slice(0,n),plume(g.mantle))
      put(g.bird,surface(g.bird,bird-cover-4*n))
    }
  }
  return rows.filter(a=>!claimed.has(a))
}
