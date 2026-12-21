import * as T from 'three'

// Bake the pauldrons, cuirass, trim and wings into one vertex-coloured draw.
// Each upgrade extends the visible index range without rebuilding the mesh.
export function createArmor({torso,left,right,outfit}){
  const silver=0xd4e1f3,steel=0x687d96,ink=0x2a3753,gold=0xffc34a
  const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.37,roughness:.31,side:T.DoubleSide})
  const vertices=[],colors=[],indices=[],ends=[0]
  const color=new T.Color()
  function bake(geometry,tint){
    const first=vertices.length/3,position=geometry.attributes.position
    color.set(tint)
    for(let i=0;i<position.count;i++){
      vertices.push(position.getX(i),position.getY(i),position.getZ(i))
      colors.push(color.r,color.g,color.b)
    }
    const index=geometry.index
    for(let i=0;i<(index?.count??position.count);i++)indices.push(first+(index?index.getX(i):i))
    geometry.dispose()
  }
  function shell(rows,tint,arc=Math.PI){
    const profile=rows.map(([r,y])=>new T.Vector2(r,y))
    bake(new T.LatheGeometry(profile,24,-arc,arc*2),tint)
  }
  for(const s of [-1,1]){
    bake(new T.SphereGeometry(1,16,8,0,Math.PI*2,0,1.8)
      .scale(.174,.134,.184).rotateZ(-s*.34).translate(s*.246,.846,0),silver)
    bake(new T.TorusGeometry(.164,.019,6,16).rotateX(Math.PI/2)
      .rotateZ(-s*.34).translate(s*.244,.817,0),steel)
  }
  ends.push(indices.length)
  shell([[.221,.447],[.24,.553],[.226,.708],[.198,.859]],steel,1.55)
  shell([[.239,.514],[.248,.573],[.229,.738],[.206,.812]],ink,1.05)
  for(const s of [-1,1]){
    bake(new T.OctahedronGeometry(1).scale(.062,.194,.039)
      .rotateZ(-s*.62).translate(s*.093,.663,.198),silver)
  }
  ends.push(indices.length)
  shell([[.247,.392],[.25,.456],[.24,.484]],outfit.fabric)
  shell([[.245,.384],[.251,.408]],gold)
  bake(new T.OctahedronGeometry(1).scale(.086,.119,.039).translate(0,.448,.25),gold)
  bake(new T.OctahedronGeometry(1).scale(.059,.092,.032).translate(0,.448,.269),outfit.trim)
  ends.push(indices.length)
  for(const s of [-1,1]){
    bake(new T.TorusGeometry(.171,.02,6,16).rotateX(Math.PI/2)
      .rotateZ(-s*.34).translate(s*.25,.836,0),gold)
    for(let i=0;i<3;i++){
      bake(new T.OctahedronGeometry(1).scale(.053,.21-i*.016,.049)
        .rotateZ(-s*(.6+i*.28)).translate(s*(.339+i*.017),.965-i*.061,-.062-i*.024),i===1?gold:silver)
    }
  }
  ends.push(indices.length)
  for(const s of [-1,1]){
    bake(new T.OctahedronGeometry(1).scale(.074,.236,.062)
      .rotateZ(-s*.47).translate(s*.302,1.042,-.067),gold)
    bake(new T.OctahedronGeometry(1).scale(.047,.154,.052)
      .rotateZ(-s*.47).translate(s*.302,1.042,-.024),outfit.trim)
    bake(new T.OctahedronGeometry(1).scale(.046,.206,.029)
      .rotateZ(-s*.53).translate(s*.084,.681,.225),gold)
  }
  bake(new T.OctahedronGeometry(1).scale(.064,.112,.046).translate(0,.758,.235),outfit.light)
  ends.push(indices.length)

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const armor=new T.Mesh(geometry,material)
  armor.name='hero_armor'
  armor.castShadow=true
  // Submit an empty range once with the starting outfit. Compiling the
  // metal shader on the first reward otherwise stalls the running game.
  let ready=false
  armor.onAfterRender=()=>{
    ready=true
    armor.visible=geometry.drawRange.count>0
  }
  torso.add(armor)
  const cuffGeometry=new T.TorusGeometry(.11,.022,6,16)
  const cuffMaterial=new T.MeshStandardMaterial({color:gold,metalness:.42,roughness:.33})
  const cuffs=[left,right].map(hand=>{
    const cuff=new T.Mesh(cuffGeometry,cuffMaterial)
    cuff.name='hero_gauntlet'
    cuff.rotation.x=Math.PI*.5
    hand.add(cuff)
    return cuff
  })
  return value=>{
    const level=T.MathUtils.clamp(Math.floor(value),0,ends.length-1)
    armor.visible=level>0||!ready
    geometry.setDrawRange(0,ends[level])
    for(const cuff of cuffs)cuff.visible=level>=3
  }
}
