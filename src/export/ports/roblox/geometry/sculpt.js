// These meshes write depth in Three.js. Their only alpha is a common
// envelope. Keep that envelope on the whole part so that live opaque
// fragments occlude glow and smaller stones throughout the impact.
export function sculptFade(material){
  const u=material.uniforms
  if(material.depthWrite&&material.transparent&&u?.fade&&u.grain&&u.salt&&
    material.fragmentShader?.includes('float a=fade;')&&
    material.fragmentShader.includes('float broad=rock(p*2.)'))return u.fade
}

// The basic rock and spark polyhedra have one copy of each corner per
// face for flat normals. Their transforms depend only on position. Under
// pressure, retain the whole shape before spending slots on split normals.
export function weldedHull(a){
  const {geometry:g}=a
  if(!a.fade||g.index||a.n>60||a.n<12||a.indices.length!==a.n||
    !['IcosahedronGeometry','OctahedronGeometry'].includes(g.type))return null
  const p=g.attributes.position
  const ids=new Map(),vertices=[],indices=[]
  for(const i of a.indices){
    const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i)
    if(!ids.has(key))ids.set(key,vertices.push(i)-1)
    indices.push(ids.get(key))
  }
  if(vertices.length!==a.n/6+2)return null
  return {vertices,indices}
}
