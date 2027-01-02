import * as T from 'three'
import {createModel} from './enemies/batch.js'

const gold=0xffd074,quarter=Math.PI*.5

// One forged four-point star. The open eye and back bevel remain visible
// from below during a cinematic. Its unit tip radius is the damage radius.
export function shuriken(){
  const m=createModel()
  const edge=new T.Color(.98,2.4,2.8),rune=new T.Color(.06,1.45,2.8)
  const steel=0x6190c2,ink=0x183558
  const root=[.13,0,-.19],elbow=[.52,0,-.16],tip=[1,0,.2]
  const hook=[.42,0,.12],heel=[.2,0,.26]
  tip[0]=Math.sqrt(1-tip[2]**2)
  const spine=[.48,.082,-.034],base=[.225,.097,.027]
  const faces=[
    [root,elbow,spine,steel],[root,spine,base,ink],[base,spine,hook,rune],
    [spine,elbow,tip,edge],[spine,tip,hook,steel],[base,hook,heel,edge],[root,base,heel,steel]
  ] as const
  for(const [a,b,c,tint] of faces){
    const points=[...a,...b,...c]
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.computeVertexNormals()
    if(g.attributes.normal.getY(0)<0){g.setIndex([0,2,1]);g.computeVertexNormals()}
    for(let i=0;i<4;i++){
      const mat=new T.Matrix4().makeRotationY(i*quarter)
      m.append(g,mat,tint)
      m.append(g,mat.scale(new T.Vector3(1,-1,1)),ink)
    }
    g.dispose()
  }
  m.part(new T.TorusGeometry(.193,.082,6,12),ink,0,0,0,1,1,1,quarter)
  for(const side of [-1,1]){
    m.part(new T.TorusGeometry(.187,.04,4,12),gold,0,side*.084,0,1,1,1,quarter)
    m.part(new T.TorusGeometry(.129,.026,4,12),rune,0,side*.068,0,1,1,1,quarter)
  }
  return m.build()
}
