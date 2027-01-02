import * as T from 'three'
import {fieldSpace} from '../shell.js'
import {openSpace} from './skin.js'

// One small sheet repeated by the GPU: x across -1..1, y along 0..1. Rows of
// numbers become instanced attributes of four, in the order of their names.
export function sheets(across,along,rows){
  const g=new T.InstancedBufferGeometry(),pos=[],index=[]
  for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
    pos.push(2*i/across-1,j/along,0)
    const a=j*(across+1)+i
    if(i<across&&j<along)index.push(a,a+1,a+across+1,a+1,a+across+2,a+across+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(index)
  for(const [name,list] of Object.entries<number[][]>(rows))
    g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(list.flat()),4))
  g.instanceCount=Object.values<number[][]>(rows)[0].length
  return g
}
// The pixels of a part read where they sit on it and how awake it is.
export const partLook=fieldSpace+'\n  varying vec4 sheet,state;\n'
export const partSpace=partLook+openSpace+`
  // Parts of a broken field leave with the blow, each at its own moment.
  float loose(vec3 n,float luck){return max(0.,age-stand-.03-.22*distance(n,site)-.16*luck)*ruptured;}
  vec3 thrown(vec3 n,float away,float luck){
    return (n*(.5+.9*luck)-site*(.3+.8*ridge(distance(n,site),1.6)))*away*(1.+luck)*shed;
  }
  void place(vec3 p,vec3 normal){
    vec4 eye=modelViewMatrix*vec4(centre+p*radii,1.);
    vNormal=normalMatrix*(normal/radii);
    vEye=eye.xyz;
    gl_Position=projectionMatrix*eye;
  }
`
export const detail=fx=>fx.options.quality==='eco'||fx.options.lod>=2?2:fx.options.lod===1?1:0
