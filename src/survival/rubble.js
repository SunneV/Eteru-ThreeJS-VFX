import * as T from 'three'
import {lcgStep} from '../core/rng.js'
import {createBatch} from './enemies/batch.js'
import {flakes} from './grove/palette.js'

// An impact is a single immutable event. Evaluate the fragments from its
// local clock so pauses, replays, offscreen travel and LOD changes agree.
const bark=[0x362022,0x522414,0x7f4530,0x2d1f24]
const stone=[0x414759,0x586579,0x848286,0x272b35]
const limit=384
const gravity=15.3

export function createRubble(root){
  const shards=createBatch(root,'Meteor rubble',new T.DodecahedronGeometry(1),limit,new T.MeshLambertMaterial())
  const pose=new T.Object3D(),color=new T.Color(),ember=new T.Color(4,.59,.041)
  function show(run,lod,view){
    let used=0
    for(const w of run.rubble||[]){
      const seconds=run.airTime-w.time
      const moving=seconds<3.6
      if((w.x-run.x)**2+(w.z-run.z)**2>(moving?37:23)**2)continue
      if(view&&!view.visible(w.x,1.3,w.z,moving?8:3))continue
      const tree=w.site==='tree',leaves=flakes[w.leaves]
      const chips=moving?11+lod*6:6
      let bits=w.mark
      for(let i=0;i<chips&&used<limit;i++){
        bits=lcgStep(bits)>>>0
        const flake=tree&&i>7
        const a=bits*1.46291808e-9,rx=Math.sin(a),rz=Math.cos(a)
        const r=(bits&255)/255,p=((bits>>>8)&255)/255,q=((bits>>>16)&255)/255
        const s=(i<6?.097+.155*r:.049+.086*p)*(flake?.88:1)
        const lift=w.height*(flake?.87:.18+.61*q)
        const speed=(i<6?.63:1.04)*(.48+2.61*r)*w.power
        const up=(1.34+p*3.2)*w.power
        const t=Math.max(0,seconds-.05*q)*(flake?.56:1)
        const fall=Math.sqrt(up*up+2*gravity*lift)
        const impact=(up+fall)/gravity,bounce=fall*.23
        const arc=Math.min(t,impact),after=Math.max(0,Math.min(t-impact,2*bounce/gravity))
        const rise=lift+arc*(up-.5*gravity*arc)+after*(bounce-.5*gravity*after)
        const reach=(arc+.52*after)*speed
        const along=tree?0:(q-.5)*2.6
        const x=w.x+(w.turn?0:along)+(rx+w.vx*.86)*reach
        const z=w.z+(w.turn?along:0)+(rz+w.vz*.86)*reach
        const spin=(arc+after)*(.4+r)*5.2
        const size=i<6?s:s*(1-T.MathUtils.smoothstep(seconds,2.1,3.55))
        if(size<.005)continue
        const glow=1-T.MathUtils.smoothstep(seconds,0,.62+q*1.14)
        color.set((tree?flake?leaves:bark:stone)[bits%(flake?2:4)]).lerp(ember,glow*(i>5?.62:.18))
        pose.position.set(x,rise+size*.39,z)
        pose.rotation.set(a+spin*.8,spin*r,a+spin)
        pose.scale.set(size*(tree&&!flake?2.54:1.53),size*(flake?.1:.67),size*(tree?.68:1))
        shards.put(pose,color)
        used++
      }
    }
    shards.flush()
  }
  return {show}
}
