import {instancedPlane} from '../../core/geometry/instanced.js'
import {waterSurface} from './surfaceShader.js'
import {waterFilaments,waterSpray,waterFoam} from './sprayShader.js'
import {lcgStep} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import * as T from 'three'

export function tide(group,r){
  const k=r.variant??0,mode={natural:1,stylized:2,toon:3}[r.style]||0,lod=Math.min(3,Math.max(r.lod|0,0))
  const U=value=>({value}),[deep,sea,white]=r.colors.map(c=>new T.Color(c))
  const u={deep:U(deep),sea:U(sea),white:U(white),spin:U(0),phase:U(0),life:U(1),kind:U(k),
    wind:U(new T.Vector2()),look:U(mode),chaos:U(r.turbulence??1),lod:U(lod)}
  function draw(g,shader,z,{depthWrite=false,add=false}={}){
    const material=fxMaterial({uniforms:u,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite,
      blending:add?T.AdditiveBlending:T.NormalBlending,chunks:['sat','hash21_a','rot'],
      ...shader})
    const m=new T.Mesh(g,material);m.frustumCulled=false;m.renderOrder=z;group.add(m)
  }
  const main=k===2?9:k===3?13:1
  const grid=[164,116,76,48][lod]
  const cols=k===2?[16,12,10,8][lod]:k===3?6:grid
  const rows=k===3?4:k===2?[32,24,18,14][lod]:Math.floor(grid*.49)
  const geometry=instancedPlane({
    width:1,height:1,segX:cols,segY:rows,count:main,
    attributes:{layer:[Float32Array.from({length:main},(_,i)=>i),1]}
  })
  draw(geometry,waterSurface,5,{depthWrite:true})
  // Crests, foam tendrils and surf spray stay in two batches, even on Ultra.
  let seed=r.seed??4541
  function pool(n,x,y){
    // Use independent streams so changing the line budget preserves droplets.
    const nextSeed=Math.imul(seed^0x91319,2246822507)>>>0
    const props=new Float32Array(4*n)
    for(let i=0;i<props.length;i++)props[i]=(seed=lcgStep(seed)>>>0)/4294967296
    seed=nextSeed
    return instancedPlane({count:n,segX:x,segY:y,attributes:{props:[props,4]}})
  }
  const filaments=pool(Math.floor([56,40,26,17][lod]*(k===0?1:.64)),[64,43,29,18][lod],1)
  draw(filaments,waterFilaments,8,{add:true})
  const density=(r.density??1)*[1570,1220,935,398][mode]*(k===0?1.32:1)
  const spray=pool(Math.max(66,Math.round(density*[1,.85,.67,.53][lod])),1,1)
  draw(spray,waterSpray,9,{add:true})
  if(k===1||k===2||k===4||k===5||k===7){
    const sprays=new T.PlaneGeometry(1,1)
    draw(sprays,waterFoam,6,{add:true})
  }
  return (time,wx=0,wz=0)=>{
    const p=r.loop?(time/r.duration)%1:T.MathUtils.clamp(time/r.duration,0,1)
    u.phase.value=p;u.spin.value=p*Math.PI*2;u.wind.value.set(wx,wz)
    u.life.value=r.loop?1:T.MathUtils.smoothstep(p,.01,.16)*(1.-T.MathUtils.smoothstep(p,.73,.99))
  }
}
