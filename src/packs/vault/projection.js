import {Group} from 'three'
import {vault} from './index.js'

// Reuse the authored mesh and stroke buffers on devices without WebGL 2.
// The CPU preview uses the lowest detail and a fixed oblique projection.
export function vaultProjection(){
  let key,group,animate
  return (ctx,s,t,wx,wz)=>{
    const identity=[s.id,s.seed,s.style,s.density,s.turbulence,...s.colors].join('|')
    if(identity!==key){
      group?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
      group=new Group()
      animate=vault(group,{...s,lod:3})
      key=identity
    }
    animate(t,wx,wz)
    group.updateMatrixWorld()
    const base=ctx.globalAlpha
    const [dark,mid,hot]=s.colors
    const surfaces=[],lights=[]
    const project=(m,x,y,z)=>[
      x*m[0]+y*m[4]+z*m[8]+m[12],
      x*m[1]+y*m[5]+z*m[9]+m[13]-.26*(x*m[2]+y*m[6]+z*m[10]+m[14]),
      x*m[2]+y*m[6]+z*m[10]+m[14]]
    group.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.visible||mesh.isInstancedMesh)return
      const {geometry:g}=mesh
      if(g.isInstancedBufferGeometry||g.type==='PlaneGeometry')return
      const m=mesh.matrixWorld.elements,attr=g.attributes
      const p=attr.position.array
      const at=i=>project(m,p[3*i],p[3*i+1],p[3*i+2])
      if(attr.amount){
        const a=attr.amount.array
        for(let i=0;i<g.drawRange.count/6;i++){
          if(g.index.array[6*i]===g.index.array[6*i+1])continue
          lights.push([at(i*2),at(i*2+2),Math.abs(a[8*i+1]),a[8*i+3]])
        }
        return
      }
      const len=Math.min(g.drawRange.count,g.index?.count??attr.position.count)
      const idx=i=>g.index?g.index.array[i]:i
      for(let j=0;j<len;j+=3){
        const a=at(idx(j)),b=at(idx(j+1)),c=at(idx(j+2))
        const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
        const i=c[0]-a[0],k=c[1]-a[1],l=c[2]-a[2]
        const nz=x*k-y*i,nx=y*l-z*k,ny=z*i-x*l
        if(Math.abs(nz)<.00004)continue
        const glow=attr.shading?.array[j*2]??.69
        const value=Math.abs((-.43*nx+.71*ny+.46*nz)/Math.hypot(nx,ny,nz))+.21*Math.abs(glow)
        surfaces.push([a,b,c,a[2]+b[2]+c[2],value])
      }
    })
    ctx.globalCompositeOperation='source-over'
    surfaces.sort((a,b)=>a[3]-b[3])
    for(const [a,b,c,,value] of surfaces){
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath()
      ctx.fillStyle=value>.969?hot:value>.54?mid:dark
      ctx.fill()
    }
    ctx.globalCompositeOperation='lighter'
    for(const [a,b,w,light] of lights){
      if(light<0){
        const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2
        if(w<.001)continue
        const grad=ctx.createRadialGradient(x,y,0,x,y,w)
        grad.addColorStop(0,hot);grad.addColorStop(.24,mid+'65');grad.addColorStop(1,dark+'00')
        ctx.fillStyle=grad;ctx.globalAlpha=base*Math.min(.71,-light)
        ctx.fillRect(x-w,y-w,2*w,2*w)
      }else{
        ctx.globalAlpha=base*Math.min(.83,light*.67)
        ctx.lineWidth=Math.max(.009,w*.59);ctx.strokeStyle=light>.9?hot:mid
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()
      }
    }
  }
}
