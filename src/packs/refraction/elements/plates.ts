import {DoubleSide,Mesh,Vector3} from 'three'
import {buildGeometry} from '../../../core/geometry/attributes.js'
import {fxMaterial} from '../../../core/material.js'
import {lighting,wander} from '../../../core/formKit/glsl.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from './matter.js'

// Build the dual of an irregular triangulation. Three neighbours really
// share each corner, so no strips of daylight open until the shell breaks.
function plates(count,rows,roll){
  const node=p=>({p,corners:[]})
  const north=node(new Vector3(0,1,0)),south=node(new Vector3(0,-1,0))
  const rings=Array.from({length:rows},(_,j)=>Array.from({length:count},(_,i)=>{
    const a=2*Math.PI*(i+.5*j+roll.range(-.32,.32))/count
    const b=Math.PI*(j+1+roll.range(-.27,.27))/(rows+1),r=Math.sin(b)
    return node(new Vector3(r*Math.cos(a),Math.cos(b),r*Math.sin(a)))
  }))
  function join(a,b,c){
    const p=a.p.clone().add(b.p).add(c.p).normalize()
    a.corners.push(p)
    b.corners.push(p)
    c.corners.push(p)
  }
  for(let i=0;i<count;i++){
    const k=(i+1)%count
    join(north,rings[0][i],rings[0][k])
    join(south,rings.at(-1)[i],rings.at(-1)[k])
    for(let j=1;j<rows;j++){
      const a=rings[j-1],b=rings[j]
      join(a[i],a[k],b[i])
      join(a[k],b[i],b[k])
    }
  }
  return [north,...rings.flat(),south]
}

function geometry({own,recipe,detail},{rows,project,depth}:{rows:number,project:(point:Vector3)=>Vector3,depth:number}){
  const roll=dice(recipe.seed,633),points=[],centres=[],stats=[],rims=[],supports=[],index=[]
  for(const {p,corners} of plates(own.count,rows,roll)){
    const x=new Vector3().crossVectors(p,Math.abs(p.y)<.8?new Vector3(0,1,0):new Vector3(0,0,1)).normalize()
    const y=new Vector3().crossVectors(p,x)
    const angle=c=>Math.atan2(c.dot(y),c.dot(x))
    const outline=corners.sort((a,b)=>angle(a)-angle(b)).map(project)
    const top=project(p)
    const inset=depth*roll.range(.72,1.19)
    const pivot=top.clone().addScaledVector(p,-.5*inset)
    const data=[roll.next(),roll.next(),roll.next(),roll.next()]
    // Rotating this normal to +Y puts the lowest actual corner on the floor.
    const floor=outline.reduce((m,q)=>Math.max(m,pivot.dot(p)-q.dot(p)+inset),inset*.5)
    const vertex=(v,rim)=>{
      points.push(v.x,v.y,v.z)
      centres.push(pivot.x,pivot.y,pivot.z)
      stats.push(...data)
      supports.push(p.x,p.y,p.z,floor)
      return rims.push(rim)-1
    }
    const add=(a,b,c)=>index.push(a,b,c)
    const outside=vertex(top,1),inside=vertex(top.clone().addScaledVector(p,-inset),1)
    const bevel=detail.level<2
    const edge=outline.map(q=>{
      const front=vertex(q,0),back=vertex(q.clone().addScaledVector(p,-inset),0)
      const lip=bevel?vertex(q.clone().lerp(top,.09).addScaledVector(p,.021),.12):front
      return {front,back,lip}
    })
    for(let i=0;i<edge.length;i++){
      const a=edge[i],b=edge[(i+1)%edge.length]
      add(outside,a.lip,b.lip)
      add(inside,b.back,a.back)
      add(a.back,b.back,a.front)
      add(a.front,b.back,b.front)
      if(bevel){add(a.lip,a.front,b.front);add(a.lip,b.front,b.lip)}
    }
  }
  return buildGeometry({position:[points,3],aPivot:[centres,3],aData:[stats,4],aSupport:[supports,4],aRim:[rims,1]},index)
}

const shared=frame+`
varying vec3 rest,spot,centre,eye;
varying vec4 data;
varying float ridge;
`

export function shell(stage,{name,rows,project,depth,shape,paint,transparent=false}){
  const {group,detail,uniforms}=stage
  const mesh=new Mesh(geometry(stage,{rows,project,depth}),fxMaterial({
    uniforms,defines:{OCTAVES:detail.pick(4,3,1)},side:DoubleSide,transparent,
    vertex:shared+wander+`
      attribute vec3 aPivot;
      attribute vec4 aData,aSupport;
      attribute float aRim;
      `+shape+`
      void main(){
        rest=position;centre=aPivot;data=aData;ridge=aRim;
        spot=piece(position);
        eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(spot,1.);
      }`,
    fragment:shared+lighting+paint+`
      void main(){
        vec3 n=normalize(cross(dFdx(spot),dFdy(spot))+1e-8);
        vec3 v=normalize(eye-spot)*.99999;
        gl_FragColor=facet(n,v);
        if(gl_FragColor.a<.004)discard;
      }`
  }))
  mesh.name=name
  mesh.frustumCulled=false
  group.add(mesh)
  return mesh
}
