import {instancedFromOwned} from '../../core/geometry/instanced.js'
import {fxMaterial} from '../../core/material.js'
import * as T from 'three'

// Endpoint buffers are private to each draw. Their inputs are shared by all
// passes of the same formation and are sampled once per update.
export function volleyBatch(group,params,{guide,gates,chart,flight},{common,paths,shade}){
  // The formation is immutable. Encode the four-component records once.
  const pack=make=>Float32Array.from(flight.flatMap(make))
  const baseControls={originData:pack(p=>[...p.p0,p.delay]),
    glyph:pack(p=>[chart[p.i].gain,+chart[p.i].breach,chart[p.i].rest,p.hit])}
  const controls:typeof baseControls & {bendA?:Float32Array,bendB?:Float32Array,endData?:Float32Array}=baseControls
  if(guide){
    controls.bendA=pack(p=>[...p.p1,p.wave])
    controls.bendB=pack(p=>[...p.p2,p.spin])
    controls.endData=pack(p=>[...p.end,+p.passes])
  }
  const layers=[]
  function endpointSetter(key){
    let data
    return points=>{
      if(!points&&!data)return
      const attach=!data
      data??=new Float32Array(flight.length*4)
      // Actor sockets may be updated in place. Compare in GPU precision
      // once per formation, independent of how many material passes use it.
      let first=data.length,last=0
      for(let i=0;i<flight.length;i++){
        const point=points?.[i],k=i*4
        const x=point?Math.fround(point.x):0,y=point?Math.fround(point.y):0,z=point?Math.fround(point.z):0,w=point?1:0
        if(data[k]===x&&data[k+1]===y&&data[k+2]===z&&data[k+3]===w)continue
        data[k]=x;data[k+1]=y;data[k+2]=z;data[k+3]=w
        first=Math.min(first,k)
        last=k+4
      }
      if(!last&&!attach)return
      for(const [mesh,per] of layers){
        const {geometry,material}=mesh
        // Standalone volleys keep their original buffers. Install endpoint
        // attributes together on the first attachment and reuse them on seek.
        if(!geometry.attributes.actorOrigin){
          if(!points)continue
          for(const name of ['actorOrigin','actorTarget']){
            geometry.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(flight.length*4),4,false,per))
          }
          material.defines={...material.defines,ACTION_ENDPOINTS:1}
          material.needsUpdate=true
        }
        if(!last)continue
        const attr=geometry.attributes[key]
        for(let j=first;j<last;j++)attr.array[j]=data[j]
        // Several edits may be queued before the next draw. Keep their
        // union as one interval even if the mesh remains hidden.
        const pending=attr.updateRanges[0]
        if(pending){
          const end=Math.max(last,pending.start+pending.count)
          pending.start=Math.min(first,pending.start)
          pending.count=end-pending.start
        }else attr.addUpdateRange(first,last-first)
        attr.needsUpdate=true
      }
    }
  }
  group.userData.setVolleyOrigins=endpointSetter('actorOrigin')
  group.userData.setVolleyTargets=endpointSetter('actorTarget')
  function part(geometry,per,vertex,fragment,{order=4,additive=false,attribs=''}={}){
    const geo=instancedFromOwned(geometry)
    const keys=new Float32Array(per*flight.length),order0=new Float32Array(per*flight.length)
    for(let i=0;i<keys.length;i++){keys[i]=Math.floor(i/per);order0[i]=i%per}
    geo.setAttribute('index0',new T.InstancedBufferAttribute(keys,1))
    geo.setAttribute('order0',new T.InstancedBufferAttribute(order0,1))
    for(const [name,data] of Object.entries(controls)){
      if(name==='glyph'&&!vertex.includes('glyph.'))continue
      // The public attribute arrays remain independent between passes.
      geo.setAttribute(name,new T.InstancedBufferAttribute(data.slice(),4,false,per))
    }
    geo.instanceCount=per
    const mat=fxMaterial({uniforms:params,transparent:true,side:T.DoubleSide,
      depthWrite:order===5,forceSinglePass:true,toneMapped:false,
      blending:additive?T.AdditiveBlending:T.NormalBlending,chunks:['sat'],
      vertex:common+paths+'attribute float order0;'+attribs+'\nvoid main(){schedule();'+
        'if(dt>1.||'+(gates?'clock<start':'dt<0.')+'){vis=0.;gl_Position=vec4(3.,3.,3.,1.);return;}'+vertex+'}',
      fragment:common+shade+`
        void main(){
          if(vis<.002) discard;
          vec3 col=c1;
          float alpha=1.;
          vec2 p=coord*2.-1.;
          float d=length(p);
          ${fragment}
          float opacity0=sat(alpha*vis);
          if(opacity0<.003) discard;
          gl_FragColor=vec4(col,opacity0);
        }`
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.frustumCulled=false;mesh.renderOrder=order
    group.add(mesh)
    layers.push([mesh,per])
    return mesh
  }
  return {layers,part}
}
