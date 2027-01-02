import * as T from 'three'
import {createBatch} from './enemies/batch.js'
import {SITE_CAPACITY} from './districts.js'

// Lines in a square seal, centred on the stone. The same small alphabet
// appears on sarcophagi and upright tablets at different scales.
const seals=[
  [[-1,0,0,.76,1,0,0,-.76,-1,0],[0,.58,.47,0,0,-.58,-.47,0,0,.58]],
  [[.56,.94,-.49,.78,-1,.1,-.62,-.72,.41,-1,.88,-.54,-.18,-.34,-.42,.22,.56,.94]],
  [[0,1,.92,-.65,-.92,-.65,0,1],[-.72,.61,0,-1,.72,.61]],
  [[-.92,.97,-.82,-.24,0,-1,.82,-.24,.92,.97],[0,.86,.39,.2,0,-.13,-.39,.2,0,.86]],
  [[-.96,-.31,-.42,.53,0,-.42,.42,.53,.96,-.31],[-.54,-.46,0,-.97,.54,-.46],[-.26,.78,.26,.78]],
  [[0,1,.82,.59,.63,-.44,0,-1,-.63,-.44,-.82,.59,0,1],[0,.5,.26,.12,0,-.32,-.26,.12,0,.5]]
]
const strokes=seals.map(shape=>shape.flatMap(line=>{
  const parts=[]
  for(let i=2;i<line.length;i+=2){
    const x=line[i-2],y=line[i-1],u=line[i]-x,v=line[i+1]-y
    parts.push({x:x+u*.5,y:y+v*.5,length:Math.hypot(u,v),angle:Math.atan2(v,u)})
  }
  return parts
}))
const amber=new T.Color(1.81,.69,.14),aqua=new T.Color(.14,1.35,1.42),rose=new T.Color(1.52,.17,.42)
export function createEpitaphs(root){
  const marks=createBatch(root,'Memorial seals',new T.BoxGeometry(),SITE_CAPACITY*32,new T.MeshBasicMaterial())
  const pose=new T.Object3D()
  function place(w,height,clearance=1){
    const lid=w.site==='crypt'
    const yaw=w.turn?Math.PI*.5:0
    const draw=(seed,cx,cy,cz,scale,tint)=>{
      for(const line of strokes[seed%strokes.length]){
        const x=cx+line.x*scale
        const y=lid?cy:cy+line.y*scale
        const z=lid?cz-line.y*scale:cz
        pose.position.set(w.x+(w.turn?z:x),height*y,w.z+(w.turn?-x:z))
        pose.rotation.set(lid?-Math.PI*.5:0,yaw,line.angle,'YXZ')
        pose.scale.set((line.length+.094)*scale,.141*scale,.011).multiplyScalar(clearance)
        marks.put(pose,tint)
      }
    }
    if(lid)draw(w.mark,0,1.439,0,.335,rose)
    else{
      draw(w.mark,0,.91,.151,.194,aqua)
      draw(w.mark>>>8,-.99,.688,.301,.148,amber)
      draw(w.mark>>>16,.99,.57,.301,.132,amber)
    }
  }
  return {place,flush:marks.flush}
}
