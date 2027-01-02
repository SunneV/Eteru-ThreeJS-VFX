import {MathUtils,Vector3} from 'three'

const p=new Vector3(),u=new Vector3(),v=new Vector3(),normal=new Vector3()
const left=new Vector3(),right=new Vector3(),axial=new Vector3(),cross=new Vector3()
const tau=2*Math.PI

// The source writes a travelling series of ellipses across one stroke.
// Emit closed links along its actual deformed path with alternate bends.
export function linkedStroke(a,budget){
  const pattern=a.object.geometry.userData.gestureChain
  if(!pattern||!a.strips)return null
  const {params,weights}=a.geometry.attributes
  const main=[],rest=[]
  for(const id of a.pool){
    if(params.getX(id)!==pattern.kind)rest.push(id)
    else if(weights.getZ(id)===0)main.push(id)
  }
  if(!main.length)return null
  const rings=pattern.count+Math.ceil(pattern.travel)
  const room=Math.floor(budget*(rest.length?.61:1)/(rings*3*main.length))
  const sides=Math.min(11,room)
  if(sides<6)return null
  const indices=[],vertices=[],circle=[]
  for(let i=0;i<sides;i++)circle.push([Math.cos(i*tau/sides),Math.sin(i*tau/sides)])
  for(let k=0;k<rings;k++)for(let i=0;i<sides;i++)for(let j=0;j<3;j++){
    const a=vertices.length,b=a-j+(j+1)%3,next=i+1===sides?-3*(sides-1):3
    indices.push(a,b,a+next,a+next,b,b+next)
    vertices.push(0)
  }
  return {main,rest,shape:{vertices,indices,links:{circle,rings,pattern}}}
}

function sample(out,w,base,stations,t,column=1){
  const at=MathUtils.clamp(t,0,1)*(stations-1)
  const i=Math.min(stations-2,Math.floor(at)),k=base+12*i+4*column,r=at-i
  return out.set(w[k]*(1-r)+w[k+12]*r,w[k+1]*(1-r)+w[k+13]*r,w[k+2]*(1-r)+w[k+14]*r)
}

export function emitLinks(a,id,base,{circle,rings,pattern},positions,rgba,out,paint){
  const {world:w,n,material}=a
  const {params,weights}=a.geometry.attributes
  const {phase,high,mid}=material.uniforms
  const age=(phase.value-params.getY(id)-weights.getY(id)*pattern.delay)/weights.getW(id)
  if(!(age>0&&age<1))return
  const amp=MathUtils.smoothstep(age,0,.13)*(1-MathUtils.smoothstep(age,.59,1))
  const count=pattern.count,stations=n/3
  const stride=3*circle.length
  for(let i=0;i<rings;i++){
    const link=i+count-rings
    const t=(link+.5+age*pattern.travel)/count,half=.51/count
    if(t<=0||t>=1)continue
    sample(left,w,base,stations,t-half)
    sample(right,w,base,stations,t+half)
    sample(p,w,base,stations,t)
    sample(v,w,base,stations,t,2).sub(p)
    u.subVectors(right,left)
    const length=u.length()*.54,wide=Math.min(v.length()*.55,length*.84)
    if(!(wide>.0001))continue
    u.normalize()
    normal.crossVectors(u,v).normalize()
    v.crossVectors(normal,u).normalize()
    v.applyAxisAngle(u,link%2===0?.34:-.91)
    normal.crossVectors(u,v)
    const wire=Math.min(wide*.27,length*.145)
    const opacity=amp*Math.min(1,Math.min(t,1-t)*count*2)
    let k=out+i*stride
    for(const [x,y] of circle){
      axial.copy(p).addScaledVector(u,length*x).addScaledVector(v,wide*y)
      cross.copy(u).multiplyScalar(x*wide).addScaledVector(v,y*length).setLength(wire)
      for(let j=0;j<3;j++){
        const s=j===0?1:-.5,h=j===0?0:j===1?.866:-.866
        for(let l=0;l<3;l++)positions[k*3+l]=axial.getComponent(l)+s*cross.getComponent(l)+h*wire*normal.getComponent(l)
        const glint=j===0?.55:.88+.12*y
        paint(mid.value,high.value,glint,opacity,rgba,k*4)
        k++
      }
    }
  }
}
