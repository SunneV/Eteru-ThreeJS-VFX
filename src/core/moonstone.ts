import * as T from 'three'

const metals={ivory:0xffbe61,onyx:0xc2a16e,glow:0x40200c}
const ivoryFinish={metal:metals.ivory,shell:0xb5c6e5,lining:0x25334f,gem:0xdb3109,glow:0xdd2707}
const onyxFinish={metal:metals.onyx,shell:0x282442,lining:0x111424,gem:0x11dfbd,glow:0x17edb5}

// Add a ceremonial shell to the floating practice rig. Articulated rigs
// already supply their own clothing, hands and helmet.
function vestments(root,ivory){
  const head=root.getObjectByName('dummy_head_pivot'),body=root.getObjectByName('dummy_torso_pivot')
  if(!head||!body){
    const parts=[]
    root.traverse(node=>{if(node.userData.costume)parts.push(node)})
    if(!parts.length)return null
    return {toggle(classic){for(const part of parts)part.visible=!classic}}
  }
  const face=head.getObjectByName('dummy_head'),torso=body.getObjectByName('dummy_torso')
  if(!face||!torso)return null
  const parts=[]
  const finish=ivory?ivoryFinish:onyxFinish
  const metal=new T.MeshStandardMaterial({color:finish.metal,metalness:.64,roughness:.31,emissive:metals.glow,emissiveIntensity:.39})
  const shell=new T.MeshStandardMaterial({color:finish.shell,metalness:.2,roughness:.44,side:T.DoubleSide})
  const dark=new T.MeshStandardMaterial({color:finish.lining,metalness:.42,roughness:.34,side:T.DoubleSide})
  const gem=new T.MeshStandardMaterial({color:finish.gem,emissive:finish.glow,emissiveIntensity:1.55,roughness:.22,metalness:.4})
  const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
    const part=new T.Mesh(geo,mat)
    part.position.set(x,y,z)
    parent.add(part)
    part.userData.costume=true
    parts.push(part)
    return part
  }
  const band=(parent,r,y,tube=.006,mat=metal)=>{
    const ring=mesh(parent,new T.TorusGeometry(r,tube,6,40),mat,0,y)
    ring.rotation.x=Math.PI/2
    return ring
  }
  const plate=(parent,y0,y1,r0,r1,mat)=>mesh(parent,new T.CylinderGeometry(r1,r0,y1-y0,28,1,true),mat,0,(y0+y1)/2)
  plate(body,.91,1.14,.137,.094,dark)
  const hood=new T.Group()
  head.add(hood)
  const cut=new T.SphereGeometry(.237,40,20,0,Math.PI*2,0,1.30)
  const pos=cut.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)
    pos.setY(i,pos.getY(i)-.12*Math.max(0,1-z/.23)*Math.max(0,.76-pos.getY(i)*3)-.045*Math.exp(-360*x*x)*Math.max(0,z*4))
  }
  cut.computeVertexNormals()
  mesh(hood,cut,shell)
  const trim=[]
  for(let i=pos.count-41;i<pos.count-1;i++)trim.push(new T.Vector3().fromBufferAttribute(pos,i))
  mesh(hood,new T.TubeGeometry(new T.CatmullRomCurve3(trim,true),64,.006,5,true),metal)
  const jewel=mesh(head,new T.OctahedronGeometry(.034),gem,0,.065,.222)
  jewel.scale.y=1.6
  const circlet=band(head,.229,.075,.008)
  circlet.rotation.x+=.075
  for(const s of [-1,1]){
    const fin=mesh(head,new T.ConeGeometry(.049,.30,6),metal,s*.197,.16,-.036)
    fin.rotation.z=-s*.51
    fin.rotation.x=-.44
    const lobe=mesh(head,new T.OctahedronGeometry(.071),shell,s*.198,-.029,.064)
    lobe.scale.set(.55,1.86,.97)
    lobe.rotation.z=s*.28
    mesh(head,new T.OctahedronGeometry(.022),gem,s*.205,-.13,.072)
  }
  if(!ivory){
    const brim=plate(hood,.104,.145,.45,.205,shell)
    brim.rotation.z=-.09
    const rim=band(hood,.45,.104)
    rim.rotation.y=-.09
    const cap=new T.CylinderGeometry(.009,.202,.39,30,9,true)
    const points=cap.attributes.position
    for(let i=0;i<points.count;i++){
      const u=points.getY(i)/.39+.5
      points.setXYZ(i,points.getX(i)+.12*u*u,points.getY(i)-.094*u*u,points.getZ(i)-.14*u*u)
    }
    cap.computeVertexNormals()
    mesh(hood,cap,shell,0,.338,0)
    band(hood,.182,.182,.009)
  }else{
    const halo=mesh(head,new T.TorusGeometry(.23,.008,8,56),metal,0,.206,-.192)
    halo.rotation.x=-.32
    mesh(halo,new T.OctahedronGeometry(.035),gem,0,.23,0)
  }
  plate(body,.03,.69,.32,.201,shell)
  plate(body,.64,.86,.206,.22,dark)
  for(const [r,y] of [[.323,.035],[.315,.078],[.207,.651],[.224,.85],[.18,.957]])band(body,r,y,.009)
  const brooch=mesh(body,new T.OctahedronGeometry(.064),metal,0,.8,.222)
  brooch.scale.y=1.3
  mesh(body,new T.OctahedronGeometry(.032),gem,0,.8,.269)
  function toggle(classic){
    for(const part of parts)part.visible=!classic
  }
  function update(t){
    hood.rotation.x=(ivory?0:.048)+.027*Math.sin(t*2.7)
    gem.emissiveIntensity=1.1+.36*Math.sin(3*t)
  }
  return {toggle,update}
}

function stoneSurface(mat){
  if(!mat.isMeshStandardMaterial||mat.transparent)return
  if(mat.emissiveIntensity>0)mat.emissiveIntensity*=.4
  const prior=mat.onBeforeCompile
  mat.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.vertexShader='varying vec3 vMasonry;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 slab=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        slab=instanceMatrix*slab;
      #endif
      vMasonry=(modelMatrix*slab).xyz;
      #include <project_vertex>
    `)
    shader.fragmentShader='varying vec3 vMasonry;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 pStone=vMasonry;
      float fissure=sin(dot(pStone,vec3(3.2,1.54,.87))+.69*sin(7.*pStone.z+3.*pStone.y));
      float veining=smoothstep(.86,1.,abs(fissure))*.06;
      float weather=sin(pStone.y*7.+sin(pStone.x*5.))*sin(pStone.z*3.1+pStone.x*2.6);
      float feet=.71+.29*smoothstep(.0,2.4,pStone.y);
      diffuseColor.rgb*=vec3(.78,.89,1.08)*feet*(.89+.098*weather-veining);
    `).replace('#include <opaque_fragment>',`
      float aerial=1.-exp(-.027*max(0.,length(vViewPosition)-7.));
      outgoingLight=mix(outgoingLight,vec3(.021,.048,.095),aerial*.81);
      #include <opaque_fragment>
    `)
  }
  mat.customProgramCacheKey=()=> 'moonstone-v1'
}

export function moonstone(stage,actors,classic=true){
  const changed=new Set()
  stage?.group?.traverse(obj=>{
    const mat=obj.material
    if(!mat||changed.has(mat))return
    changed.add(mat)
    if(mat.transparent&&mat.isMeshStandardMaterial&&mat.emissive?.b>.65){
      mat.color.multiplyScalar(.45)
      mat.emissive.multiplyScalar(.18)
    }
    if(mat.isMeshBasicMaterial&&mat.map&&mat.color)mat.color.multiplyScalar(.45)
    stoneSurface(mat)
  })
  const updates=[]
  for(const [key,rig] of actors){
    if(!rig.group)continue
    if(rig.dress?.(!classic)){
      updates.push({toggle:plain=>rig.dress(!plain)})
      continue
    }
    const fn=vestments(rig.group,key.startsWith('ivory'))
    if(fn)updates.push(fn)
  }
  function setClassic(value){
    classic=Boolean(value)
    for(const outfit of updates)outfit.toggle(classic)
  }
  setClassic(classic)
  return {
    setClassic,
    get classic(){return classic},
    update(time){if(!classic)for(const outfit of updates)outfit.update?.(time)}
  }
}
