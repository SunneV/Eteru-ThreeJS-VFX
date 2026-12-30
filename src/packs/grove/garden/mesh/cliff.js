import {BufferGeometry,Float32BufferAttribute} from 'three'
import {vec} from './geometry.js'

// Follow a chipped ledge into its recessed seam. Adjacent triangles share
// these coordinates, including the last-to-first edge of every column.
function cleave(column,hub,base,k){
  const axis=[hub[0],0,hub[2]]
  const rim=(a,b,t,offset)=>a.map((v,i)=>{
    const value=v+(b[i]-v)*t
    if(i===1)return value
    const spine=axis[i]+(base[i]-axis[i])*.34
    return value+(value-spine)*offset
  })
  const a=column[2],b=column[3],breakAt=.39+.115*Math.sin(k*1.4)
  return [column[0],column[1],a,rim(a,b,breakAt-.12,.009),rim(a,b,breakAt,-.11),
    rim(a,b,breakAt+.145,.087),b,column[4],column[5]]
}

// Split the surface on actual cleavage planes. Only the small deviation
// within a single facet is smoothed, preserving the silhouette from below.
export function cliffGeometry(plant,lod){
  const pos=[],norm=[],strata=[]
  const rocks=plant.mount.rocks
  function face(a,b,c,shade,neighbor){
    const p=vec(a),u=vec(b).sub(p),v=vec(c).sub(p)
    const n=u.cross(v).normalize()
    if(neighbor)n.lerp(neighbor,.62).normalize()
    for(const corner of [a,b,c]){
      pos.push(...corner)
      norm.push(n.x,n.y,n.z)
      strata.push(shade)
    }
    return n
  }
  for(const [k,{hub,base,facets,shade}] of rocks.entries()){
    if(lod===3&&k>8)continue
    for(let i=0;i<facets.length;i++){
      const left=facets[i],right=facets[(i+1)%facets.length]
      const tint=shade+Math.sin(k*346+i*68)*.072
      face(hub,right[5],left[5],tint)
      face(base,left[0],right[0],tint-.09)
      if(plant.refined&&lod<2){
        const a=cleave(left,hub,base,k),b=cleave(right,hub,base,k)
        for(let j=0;j<a.length-1;j++){
          const colour=tint+(j===3?-.166:j===4?-.07:j===5?.06:0)
          const n=face(a[j],a[j+1],b[j+1],colour)
          face(a[j],b[j+1],b[j],colour,n)
        }
        continue
      }
      for(let j=0;j<5;){
        const next=j+(lod>1&&j===1?2:1)
        const n=face(left[j],left[next],right[next],tint)
        face(left[j],right[next],right[j],tint,n)
        j=next
      }
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new Float32BufferAttribute(norm,3))
  geo.setAttribute('mineral',new Float32BufferAttribute(strata,1))
  return geo
}
