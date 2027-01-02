import * as T from 'three'
import {lcg} from '../core/rng.js'

// What breaks and falls. A path is worked out once, when the stage is built,
// and only looked up afterwards: any moment can be shown without its past.
const RATE=30,STEP=1/120,UP=new T.Vector3(0,1,0)
export function flightOf({at,velocity,turn,spin=[0,0,0],reach,lying=false,ground=0,gravity=9.8,bounce=.26,grip=.62,until=7}:{
  at:number[],velocity:number[],turn?:T.Quaternion,spin?:number[],reach:number,lying?:boolean,
  ground?:number|((x:number,z:number)=>number),gravity?:number,bounce?:number,grip?:number,until?:number
}){
  const p=at.slice(),v=velocity.slice(),w=new T.Vector3().fromArray(spin),q=turn?turn.clone():new T.Quaternion().setFromEuler(new T.Euler(spin[2]*.31,spin[0]*.47,spin[1]*.23)),step=new T.Quaternion(),axis=new T.Vector3(),flat=new T.Vector3(),lay=new T.Quaternion(),one=new T.Quaternion()
  const path=[],floor=typeof ground==='function'?ground:()=>ground
  let first=-1,still=0,t=0
  for(let n=0;t<until;n++){
    if(n%(1/STEP/RATE)===0)path.push(p[0],p[1],p[2],q.x,q.y,q.z,q.w)
    if(still>.25)break
    v[1]-=gravity*STEP
    for(let i=0;i<3;i++)p[i]+=v[i]*STEP
    const low=floor(p[0],p[2])+reach
    if(p[1]<low){
      if(first<0)first=t
      p[1]=low
      v[1]=v[1]<-1.1?-v[1]*bounce:0
      const rub=v[1]?grip+.3*(1-grip):Math.exp(-(lying?1.1:3.4)*STEP)
      v[0]*=rub;v[2]*=rub
      // It rolls with the speed it has left.
      w.set(v[2]/reach,w.y*.9,-v[0]/reach)
      if(lying){
        axis.copy(UP).applyQuaternion(q)
        flat.copy(axis).setY(0)
        if(flat.lengthSq()<.01)flat.set(v[2]||1,0,-v[0]||.2)
        lay.setFromUnitVectors(axis,flat.normalize())
        q.premultiply(lay.slerp(one,Math.exp(-7*STEP)))
      }
    }
    const l=w.length()
    if(l>1e-4)q.premultiply(step.setFromAxisAngle(axis.copy(w).divideScalar(l),l*STEP)).normalize()
    still=first>=0&&Math.hypot(v[0],v[2])<.12&&Math.abs(v[1])<.02?still+STEP:0
    t+=STEP
  }
  const frames=path.length/7
  return {first,last:path.slice(-7,-4),end:(frames-1)/RATE,sample(age,position,rotation){
    const x=Math.min(frames-1,Math.max(0,age)*RATE),i=Math.min(frames-2,Math.floor(x)),f=x-i,a=Math.max(0,i)*7,b=Math.min(frames-1,i+1)*7
    position.set(path[a]+(path[b]-path[a])*f,path[a+1]+(path[b+1]-path[a+1])*f,path[a+2]+(path[b+2]-path[a+2])*f)
    rotation.fromArray(path,a+3).slerp(one.fromArray(path,b+3),f)
    one.identity()
  }}
}

// Broken stone: a cube cut by eight planes, so its faces are flat and its
// edges sharp.
export function rockGeometry(seed=5,cuts=9){
  const random=lcg(seed),geo=new T.BoxGeometry(2,2,2,5,5,5).toNonIndexed(),p=geo.attributes.position,v=new T.Vector3()
  const planes=Array.from({length:cuts},()=>({n:new T.Vector3(random()*2-1,random()*2-1,random()*2-1).normalize(),d:.55+.34*random()}))
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    for(const {n,d} of planes){const over=v.dot(n)-d;if(over>0)v.addScaledVector(n,-over)}
    // Split faces are never quite flat.
    const rough=Math.sin(v.x*7.1+v.y*3.7+seed)+Math.sin(v.y*8.3-v.z*5.1)+Math.sin(v.z*6.7+v.x*4.9-seed)
    v.multiplyScalar(1+.022*rough)
    p.setXYZ(i,v.x,v.y*.86,v.z)
  }
  geo.computeVertexNormals()
  return geo
}

// A piece that never moves, and one that sets off a moment after the others.
export const resting=(at,turn)=>({end:0,first:0,sample(_,p,q){p.fromArray(at);q.copy(turn)}})
export function delayed(late,spec){
  const fly=flightOf({until:9,...spec})
  return {end:fly.end+late,first:fly.first+late,last:fly.last,sample(age,p,q){fly.sample(Math.max(0,age-late),p,q)}}
}

const position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4(),none=new T.Matrix4().makeScale(0,0,0)
// Pieces of one shape that start to move at their own moments. items:
// {from,flight,size:[x,y,z],before}. before keeps a piece in its place until
// it breaks off.
export function pieces(parent,geometry,material,items,{shadow=true,name='Pieces'}={}){
  if(!items.length){geometry.dispose();return {update(){},mesh:null}}
  const mesh=new T.InstancedMesh(geometry,material,items.length)
  mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.castShadow=shadow
  mesh.receiveShadow=true
  geometry.setAttribute('own',new T.InstancedBufferAttribute(Float32Array.from(items,(_,i)=>i*.618034%1),1))
  parent.add(mesh)
  const state=new Float32Array(items.length).fill(-9)
  return {mesh,update(t){
    let changed=false,shown=0
    items.forEach((item,i)=>{
      const age=t-item.from,now=age<0?(item.before?0:-1):Math.min(age,item.flight.end)
      if(now>=0)shown++
      if(state[i]===now)return
      state[i]=now
      changed=true
      if(now<0)mesh.setMatrixAt(i,none)
      else{
        item.flight.sample(now,position,rotation)
        mesh.setMatrixAt(i,matrix.compose(position,rotation,scale.fromArray(item.size)))
      }
    })
    mesh.visible=shown>0
    if(changed)mesh.instanceMatrix.needsUpdate=true
  }}
}

// Rubble a hit throws out: many small ones, few big ones, all away from it.
export function rubbleOf(hits,seed,{ground=0,count=20,tone=1}:{ground?:number|((x:number,z:number)=>number),count?:number,tone?:number}={}){
  const random=lcg(seed),list=[]
  for(const h of hits){
    const n=Math.round(count*(.5+.6*h.power)*Math.min(1.6,h.radius/6))
    for(let i=0;i<n;i++){
      const a=random()*6.2832,big=random()**4,size=(.07+.42*big)*tone*(.7+.3*h.power),r=random()**.6*h.radius*.30,speed=(3.2+6.4*random())*(1-.55*big)*Math.sqrt(h.power)
      const [nx,ny,nz]=h.normal??[0,1,0],lift=(2.6+7.4*random())*(1-.45*big)*Math.sqrt(h.power)
      const at=[h.at[0]+Math.cos(a)*r,Math.max((typeof ground==='function'?ground(h.at[0],h.at[2]):ground)+size,h.at[1]+(ny>.5?0:Math.sin(a)*r)),h.at[2]+Math.sin(a)*r]
      list.push({from:h.t+.012*i/n,size:[size*(.8+.5*random()),size*(.6+.5*random()),size],
        flight:flightOf({at,velocity:[Math.cos(a)*speed*(1-Math.abs(nx)*.4)+nx*speed,lift*(.35+.65*ny),Math.sin(a)*speed*(1-Math.abs(nz)*.4)+nz*speed],spin:[(random()-.5)*16,(random()-.5)*16,(random()-.5)*16],reach:size*.55,ground})})
    }
  }
  return list
}
