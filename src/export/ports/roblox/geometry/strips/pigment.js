import {BufferAttribute} from 'three'

// These painted strokes use a signed width for the two outside vertices.
// Linear interpolation makes the inserted centre lose the width entirely.
// Sample the travelling bright ridge between the two edges, preserving the
// original width for the pigment shader and a real 3D offset for its spine.
export function strokeMaterial(material,g){
  const vs=material.vertexShader
  const {pathN,tint}=g.attributes
  if(pathN?.itemSize!==4||!tint||pathN.count!==tint.count||pathN.count%3||
    !vs.includes('sign(pathN.w)*1.28')||!vs.includes('abs(pathN.w)')||
    !material.fragmentShader.includes('abs(bound-.57)'))return material
  const widths=new Float32Array(pathN.count)
  for(let i=0;i<widths.length;i+=3){
    const l=Math.abs(pathN.getW(i)),r=Math.abs(pathN.getW(i+2))
    const type=tint.getX(i+1),w=.5*(l+r)
    widths[i]=l
    widths[i+1]=w
    widths[i+2]=r
    pathN.setW(i+1,w*(type<.5?.41:type<1.5?0:.24))
  }
  g.setAttribute('rbWidth',new BufferAttribute(widths,1))
  const wrapper=Object.create(material)
  wrapper.vertexShader='attribute float rbWidth;\n'+vs
    .replace('sign(pathN.w)*1.28','pathN.w/max(rbWidth,1e-6)*1.28')
    .replace('abs(pathN.w)','rbWidth')
  return wrapper
}
