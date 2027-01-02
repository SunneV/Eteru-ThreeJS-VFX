import * as T from 'three'
import {classicHash} from '../classic/period.js'

export const tau=2*Math.PI
const {cos,sin,PI}=Math
export const finish={glass:0,metal:1,ice:2,water:3,fire:4,bone:5,rune:6,silk:7,storm:8,shade:9,stained:10,smoke:11}

// Every patch keeps its own pivot when it detaches. The renderer draws all
// panels, bevels and inlays in a single indexed mesh, including at low LOD.
export function surface(recipe){
  const simple=recipe.lod>=2||recipe.quality==='eco'
  const positions=[],tiles=[],hubs=[],flags=[],indices=[]
  const random=i=>classicHash(recipe.seed??recipe.id,i+531)
  let piece=0
  function panel(material,cols,rows,point,motion=0,strength=1){
    const nx=simple&&cols>6?Math.ceil(cols*.56):cols
    const ny=simple&&rows>6?Math.ceil(rows*.56):rows
    const base=positions.length/3,center=point(.5,.5),key=random(++piece)
    for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
      const u=j/nx,v=i/ny
      positions.push(...point(u,v))
      tiles.push(u,v)
      hubs.push(...center)
      flags.push(finish[material],motion,key,strength)
      if(i<ny&&j<nx){
        const a=base+i*(nx+1)+j,b=a+nx+1
        indices.push(a,b,a+1,b,b+1,a+1)
      }
    }
  }
  function ring(radius,width,y,angle=0,z=0,motion=0,material='rune',strength=1){
    panel(material,80,2,(u,v)=>{
      const a=tau*u,d=radius+width*(v-.5)
      return [cos(a)*d,y+sin(a)*d*sin(angle),z+sin(a)*d*cos(angle)]
    },motion,strength)
  }
  function shell(radius,height,y,material='glass',strength=.72,low=-PI/2,high=PI/2){
    panel(material,52,30,(u,v)=>{
      const a=tau*u,b=low+(high-low)*v
      return [radius*cos(b)*sin(a),y+height*sin(b),radius*cos(b)*cos(a)]
    },0,strength)
  }
  function jewel(x,y,z,r,h,material='ice',motion=0,n=6){
    for(let i=0;i<n;i++)panel(material,1,2,(u,v)=>{
      const a=tau*i/n,b=tau*(i+1)/n,w=r*(1-Math.abs(2*v-1))
      return [x+w*(cos(a)*(1-u)+cos(b)*u),y+h*(2*v-1),z+w*(sin(a)*(1-u)+sin(b)*u)]
    },motion)
  }
  function seal(radius,y,z,n=12){
    ring(radius,.16,y,PI/2,z,1)
    ring(radius*.85,.045,y,PI/2,z,2,'metal')
    for(let i=0;i<n;i++)panel('metal',2,5,(u,v)=>{
      const a=tau*i/n+(.5-u)*sin(PI*v)*.21,d=radius*(.71+.44*v)
      return [sin(a)*d,y+cos(a)*d,z+.1*sin(PI*v)]
    },1)
  }
  function geometry(){
    const geo=new T.BufferGeometry()
    for(const [name,data,size] of [['position',positions,3],['uv',tiles,2],['hub',hubs,3],['traits',flags,4]] as const){
      geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
    }
    geo.setIndex(indices)
    return geo
  }
  return {panel,ring,seal,jewel,shell,random,simple,geometry}
}
