import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {rockSdf} from '../src/starfield/rockSdf.js'
import {rockSurface} from '../src/starfield/rockSurface.js'

test('minimum-radius diagonal tunnels stay open across both resolutions',t=>{
  const rebuild=rockSurface(),ray=new T.Raycaster()
  const material=new T.MeshBasicMaterial({side:T.DoubleSide})
  t.after(()=>material.dispose())
  for(let i=0;i<14;i++){
    const phase=i*2.39996,y=(i+.5)/7-1,r=Math.sqrt(1-y*y)
    const direction=new T.Vector3(Math.cos(phase)*r,y,Math.sin(phase)*r)
    const offset=new T.Vector3(.29*Math.sin(i),.19*Math.cos(phase),.115*Math.sin(phase))
    const side=direction.clone().cross(new T.Vector3(0,1,0)).normalize()
    const a=offset.clone().addScaledVector(direction,-1.8),b=offset.clone().addScaledVector(direction,1.8)
    const cut={ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,r:.133,time:.25}
    const rock={stone:true,phase,cuts:[cut]}
    let high
    for(const compact of [false,true]){
      const cache={}
      const geometry=rebuild(rock,cache,compact)
      try{
        const mesh=new T.Mesh(geometry,material)
        const position=geometry.attributes.position
        if(!compact)high=geometry.index.count
        else assert.ok(geometry.index.count<high)
        for(const attribute of Object.values<import('three').BufferAttribute>(geometry.attributes))assert.ok(attribute.array.every(Number.isFinite))
        for(let v=0;v<position.count;v+=13){
          const gap=rockSdf(rock,position.getX(v),position.getY(v),position.getZ(v))
          assert.ok(Math.abs(gap)<.065,'vertex diverged from the simulation field')
        }
        for(const k of [-.75,0,.75,1.8]){
          ray.set(a.clone().addScaledVector(side,k*cut.r),direction)
          assert.equal(ray.intersectObject(mesh).length>0,k>1,'phase '+i+', offset '+k+', compact '+compact)
        }
        assert.equal(rebuild(rock,cache,compact),null)
      }finally{geometry.dispose()}
    }
  }
})
