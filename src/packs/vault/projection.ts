import {Group} from 'three'
import {disposeTree} from '../../core/dispose.js'
import {vault} from './index.js'

// The fallback uses an oblique projection. Keep full JS precision until the
// Canvas call so the face thresholds and stable depth ordering stay unchanged.
function project(matrix,positions,index,target){
  const x=positions[index],y=positions[index+1],z=positions[index+2]
  const depth=x*matrix[2]+y*matrix[6]+z*matrix[10]+matrix[14]
  target[index]=x*matrix[0]+y*matrix[4]+z*matrix[8]+matrix[12]
  target[index+1]=x*matrix[1]+y*matrix[5]+z*matrix[9]+matrix[13]-.26*depth
  target[index+2]=depth
}

function faces(geometry,points,out){
  const {drawRange,index,attributes}=geometry
  const indices=index?.array,tones=attributes.shading?.array
  const count=Math.min(drawRange.count,index?.count??attributes.position.count)
  for(let j=0;j<count;j+=3){
    const a=indices?indices[j]*3:j*3,b=indices?indices[j+1]*3:a+3,c=indices?indices[j+2]*3:a+6
    const x=points[b]-points[a],y=points[b+1]-points[a+1],z=points[b+2]-points[a+2]
    const i=points[c]-points[a],k=points[c+1]-points[a+1],l=points[c+2]-points[a+2]
    const nz=x*k-y*i
    if(Math.abs(nz)<.00004)continue
    const nx=y*l-z*k,ny=z*i-x*l,glow=tones?.[j*2]??.69
    const value=Math.abs((-.43*nx+.71*ny+.46*nz)/Math.hypot(nx,ny,nz))+.21*Math.abs(glow)
    out.push({points,a,b,c,depth:points[a+2]+points[b+2]+points[c+2],value})
  }
}

function drawLights(ctx,geometry,points,base,[dark,mid,hot]){
  const amount=geometry.attributes.amount.array,ids=geometry.index.array
  for(let i=0;i<geometry.drawRange.count/6;i++){
    const a=i*6,b=a+6
    if(ids[a]===ids[a+1])continue
    const w=Math.abs(amount[i*8+1]),light=amount[i*8+3]
    if(light<0){
      const x=(points[a]+points[b])/2,y=(points[a+1]+points[b+1])/2
      if(w<.001)continue
      const grad=ctx.createRadialGradient(x,y,0,x,y,w)
      grad.addColorStop(0,hot);grad.addColorStop(.24,mid+'65');grad.addColorStop(1,dark+'00')
      ctx.fillStyle=grad;ctx.globalAlpha=base*Math.min(.71,-light)
      ctx.fillRect(x-w,y-w,2*w,2*w)
    }else{
      ctx.globalAlpha=base*Math.min(.83,light*.67)
      ctx.lineWidth=Math.max(.009,w*.59);ctx.strokeStyle=light>.9?hot:mid
      ctx.beginPath();ctx.moveTo(points[a],points[a+1]);ctx.lineTo(points[b],points[b+1]);ctx.stroke()
    }
  }
}

export function vaultProjection(){
  let key,group,animate
  const surfaces=[],lights=[],buffers=new WeakMap()
  function dispose(){
    if(group)disposeTree(group)
    key=group=animate=undefined
    surfaces.length=lights.length=0
  }
  function collect(mesh){
    if(!mesh.isMesh||!mesh.visible||mesh.isInstancedMesh)return
    const g=mesh.geometry
    if(g.isInstancedBufferGeometry||g.type==='PlaneGeometry')return
    const {position,amount}=g.attributes,source=position.array,matrix=mesh.matrixWorld.elements
    let points=buffers.get(mesh)
    if(!points||points.length<source.length){
      points=new Float64Array(source.length)
      buffers.set(mesh,points)
    }
    if(amount){
      // A stroke's two vertices have the same location.
      for(let j=0;j<g.drawRange.count;j+=6)project(matrix,source,j,points)
      lights.push({geometry:g,points})
      return
    }
    const length=g.index?source.length:Math.min(source.length,g.drawRange.count*3)
    for(let j=0;j<length;j+=3)project(matrix,source,j,points)
    faces(g,points,surfaces)
  }
  function draw(ctx,s,t,wx,wz){
    const identity=[s.id,s.variant,s.reliquaryMode,s.seed,s.style,s.duration,s.loop,s.quality,s.density,s.turbulence,...s.colors].join('|')
    if(identity!==key){
      const next=new Group()
      let update
      try{update=vault(next,{...s,lod:3})}
      catch(error){disposeTree(next);throw error}
      dispose()
      group=next;animate=update;key=identity
    }
    animate(t,wx,wz)
    group.updateMatrixWorld()
    const base=ctx.globalAlpha,[dark,mid,hot]=s.colors
    surfaces.length=lights.length=0
    group.traverse(collect)
    ctx.globalCompositeOperation='source-over'
    surfaces.sort((a,b)=>a.depth-b.depth)
    for(const {points,a,b,c,value} of surfaces){
      ctx.beginPath();ctx.moveTo(points[a],points[a+1])
      ctx.lineTo(points[b],points[b+1]);ctx.lineTo(points[c],points[c+1]);ctx.closePath()
      ctx.fillStyle=value>.969?hot:value>.54?mid:dark
      ctx.fill()
    }
    ctx.globalCompositeOperation='lighter'
    for(const {geometry,points} of lights)drawLights(ctx,geometry,points,base,s.colors)
  }
  draw.dispose=dispose
  return draw
}
