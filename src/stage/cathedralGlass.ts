import * as T from 'three'
import {lcg} from '../core/rng.js'
import {bakeMasonry} from './cathedralBatches.js'

// Generate in sRGB without a canvas so the CLI and the editor use the same
// stained glass. Mipmaps keep the lead lines stable on long camera moves.
function texture(w,h,sample){
  const pixels=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    pixels.set(sample((x+.5)/w,(y+.5)/h),4*(x+y*w))
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),w,h)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

const lead=[14,27,53,255],pearl=[183,222,255,255],brass=[215,168,96,255]
function rose(u,v){
  const x=2*u-1,y=2*v-1
  const r=Math.hypot(x,y),a=Math.atan2(y,x)
  const ray=Math.abs(Math.sin(6*a))
  if(r<.09)return pearl
  if(Math.abs(r-.16)<.012||Math.abs(r-.79)<.01||Math.abs(r-.96)<.01)return brass
  if(Math.abs(r-.2)<.02||Math.abs(r-.83)<.017||r>.98)return lead
  if(r>.83)return Math.cos(a*36)>.18?[117,172,226,255]:lead
  const petal=Math.hypot((r-.485)/.28,ray/.87)
  if(Math.abs(petal-1)<.07||ray<.065)return lead
  if(petal<.22)return pearl
  if(petal<.4)return [111,193,245,255]
  if(petal>1)return [68,83,151,255]
  const glint=31*ray**2+15*Math.cos(r*54)
  return [63+glint,118+glint,200+glint,255]
}

function lancet(u,v){
  const x=Math.abs(2*u-1)
  const edge=x+.95*Math.max(0,(v-.62)/.36)**2
  if(edge>1||v<.05)return lead
  if(edge>.92||v<.08)return [72,98,143,255]
  if(edge>.86||x<.045||v<.105)return lead
  const arch=Math.hypot(x-.45,(v-.63)*4.8)
  const level=.45+.46*v
  if(v>.62&&arch>.39)return [26,54,104,255]
  if(v>.62)return arch<.21?pearl:[56,96,151,255]
  const diamond=Math.cos(15*x)+Math.cos(62*v)
  if(Math.abs(diamond)<.2)return [26,54,88,255]
  const value=diamond>0?1:.72
  return [71*level*value,145*level*value,224*level*value,255]
}

export function slateTexture(){
  const random=lcg(517)
  const slate=texture(128,128,(u,v)=>{
    const rim=Math.min(u,v,1-u,1-v)
    const grain=(random()-.5)*8+3*Math.sin(19*u+6*v)+2*Math.cos(44*v+Math.sin(13*u))
    const edge=rim<.011?37:rim<.027?-21:rim>.052&&rim<.06?14:0
    const base=216+grain+edge
    return [base,base+2,base+7,255]
  })
  slate.anisotropy=4
  return slate
}

export function decorateCathedral(group,S,R,pillars,{stoneDark,stoneMid,stoneRib,goldMat}){
  const put=(parent,geometry,material,x,y,z)=>{
    const mesh=new T.Mesh(geometry,material)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
  // Geometry is immutable. The masonry baker discards a shape only after
  // its last use, including any independently moving pillar pivots.
  const boxes=new Map(),panels=new Map()
  function box({width,height,depth},x,y,z,material){
    const key=width+','+height+','+depth
    if(!boxes.has(key))boxes.set(key,new T.BoxGeometry(width*S,height*S,depth*S))
    return put(group,boxes.get(key),material,x*S,y*S,z*S)
  }
  const rosette=new T.MeshBasicMaterial({map:texture(256,256,rose)})
  const glazing=new T.MeshBasicMaterial({map:texture(64,256,lancet)})
  function windowPanel(x,y,z,width,height,angle){
    const key=width+','+height
    if(!panels.has(key))panels.set(key,new T.PlaneGeometry(width*S,height*S))
    const panel=put(group,panels.get(key),glazing,x*S,y*S,z*S)
    panel.rotation.y=angle
  }

  // Apsidal rose, brass reveals, and lower choir arcade.
  const z=-16.36*S
  const roseWindow=put(group,new T.CircleGeometry(2.42*S,56),rosette,0,5.08*S,z)
  roseWindow.name='apse_rose'
  for(const [radius,thick,mat] of [[2.52,.17,stoneRib],[2.37,.043,goldMat],[2.76,.074,stoneMid]]){
    put(group,new T.TorusGeometry(radius*S,thick*R,6,56),mat,0,5.08*S,z+.025*S)
  }
  for(let i=-5;i<=5;i++)windowPanel(i*.7,1.31,-16.31,.61,2.1,0)
  for(const y of [.22,2.42])box({width:11.9,height:.12,depth:.43},0,y,-16.29,stoneRib)
  for(const side of [-1,1]){
    for(const x of [3.38,4.16])windowPanel(side*x,4.94,-16.31,.67,4.46,0)
    // Side chapels recede behind the two colonnades.
    for(let i=-3;i<3;i++){
      const bay=4.8*(i+.5)
      const wall=side*(8.8-.35*R/S)
      for(const dx of [-1,0,1])windowPanel(wall-side*.055,4.12,bay+dx,.91,5.9,-side*Math.PI/2)
      box({width:.45,height:8.52,depth:.63},wall,4.26,bay-2.4,stoneMid)
      box({width:.55,height:.21,depth:4.75},wall,1.43,bay,stoneRib)
      box({width:.5,height:.23,depth:4.75},wall,6.99,bay,stoneMid)
    }
  }
  // The vault closes the previously open roof. Each band follows the same
  // profile as the pointed arches and stays just outside their stone ribs.
  for(const side of [-1,1]){
    let x=5.13,y=6.2
    for(let i=1;i<=9;i++){
      const a=i/9
      const nextX=5.13*(1-a**1.25),nextY=6.2+3.26*Math.sin(a*Math.PI*.5)
      const dx=nextX-x,dy=nextY-y
      const roof=box({width:Math.hypot(dx,dy)+.05,height:.14,depth:33},side*(x+nextX)*.5,(y+nextY)*.5,-.4,stoneDark)
      roof.rotation.z=Math.atan2(dy,side*dx)
      x=nextX;y=nextY
    }
    box({width:.32,height:.23,depth:32.6},side*4.9,6.37,-.35,stoneMid)
    box({width:.18,height:.09,depth:32.6},side*4.79,6.27,-.35,goldMat)
  }
  const collars=[
    [.53,.61,.09,stoneRib],[.62,.56,.05,stoneDark],[.7,.5,.025,goldMat],[2.88,.5,.033,goldMat]
  ].map(([y,r,h,material])=>({y:y*S,geometry:new T.CylinderGeometry(r*R,r*R,h*S,12),material}))
  const capital=new T.CylinderGeometry(.76*R,.45*R,.32*S,12)
  const rim=new T.CylinderGeometry(.56*R,.56*R,.065*S,12)
  for(const {root,upperPivot} of pillars){
    for(const {y,geometry,material} of collars)put(root,geometry,material,0,y,0)
    put(upperPivot,capital,stoneRib,0,2.98*S,0)
    put(upperPivot,rim,goldMat,0,2.78*S,0)
  }

  // Feather the shafts and reflected floor pools to zero on every border.
  const glow=texture(64,64,(u,v)=>{
    const d=Math.min(1,(2*u-1)**2+(2*v-1)**2)
    return [180,214,255,255*(1-d)**2]
  })
  const beamMap=texture(128,64,(u,v)=>{
    const light=Math.sin(u*Math.PI)**2*Math.sin(v*Math.PI)**.65
    return [150,192,248,255*light*(.63+.2*Math.cos(21*u)+.13*Math.sin(58*u))]
  })
  const softLight=(map,opacity)=>new T.MeshBasicMaterial({
    map,opacity,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    depthWrite:false,blending:T.AdditiveBlending
  })
  const rays=softLight(beamMap,.19),pool=softLight(glow,.26)
  put(group,new T.PlaneGeometry(10.2*S,10.2*S),pool,0,5.08*S,z+.25*S)
  const shaftGeometry=new T.PlaneGeometry(4.22*S,12.7*S)
  const poolGeometry=new T.PlaneGeometry(8.35*S,3.8*S)
  for(const depth of [-9.6,0,9.6]){
    const shaft=put(group,shaftGeometry,rays,-2.61*S,4.61*S,depth*S)
    shaft.rotation.z=.79
    shaft.rotation.y=-.23
    const light=put(group,poolGeometry,pool,1.26*S,.054*R,depth*S)
    light.rotation.x=-Math.PI*.5
    light.rotation.z=.33
  }
  bakeMasonry(group,[glazing,rays,pool])
}
