import * as T from 'three'
import {clothMaterial,solidMaterial} from './cloth.js'
import {headRadius} from '../dummyFace.js'
import {FACE,mageHead} from './head.js'
import {between,boot,elbowOf,gripHand,openHand,pauldron,pauldronEdges} from './limbs.js'
import {cloak,robe,sleeve,strands} from './robe.js'

// Who they are. All of them share one cut, the colours, the head and the
// ornament tell them apart from far away.
const looks={
  archmage_ivory:{coat:0xe9edf6,robe:0x27365c,lining:0x5a1a22,trim:0xe2ab4c,rune:0xffa63c,rim:0xbfd4ff,leather:0x3a2a2c,plate:0xb9c4dc,face:0xe2cdbd,shade:0x7a5148,blush:0xd98a72,lip:0xa65a50,hair:{count:12,spread:.9,length:.42,wide:.020,front:6},hairColor:0xe8ecf4,hairTip:0xffd9a0,
    eye:'#ff5a2c',eyeHot:'#ffe08c',gem:0xff3a1c,halo:true,hood:{peak:.09,deep:.27},seed:3},
  archmage_witch:{coat:0x1b2032,robe:0x10131f,lining:0x0d4a3c,trim:0xb7c4cf,rune:0x38ffa4,rim:0x6fa8c8,leather:0x14161f,plate:0x3c4660,face:0xc8c6da,shade:0x262b48,blush:0x9a86b4,lip:0x3a2450,hair:{count:26,spread:1.75,length:.66,wide:.024,front:4},hairColor:0x20263c,hairTip:0x2ef0a0,
    eye:'#3ef096',eyeHot:'#d2ffe8',gem:0x1cf0a0,hat:true,seed:11},
  archmage_dusk:{coat:0x3a2a55,robe:0x1b1730,lining:0x7c2148,trim:0xa98fd8,rune:0xc06cff,rim:0xc4a4ff,leather:0x211a2b,plate:0x594a7c,face:0xd8c0c4,shade:0x4c2f5c,blush:0xc87c9c,lip:0x8a4468,hair:{count:18,spread:1.2,length:.52,wide:.022,front:6},hairColor:0x5a3a78,hairTip:0xff8ad0,
    eye:'#c478ff',eyeHot:'#f0d4ff',gem:0xb060ff,torn:.10,hood:{peak:.05,deep:.25,loose:1.5},seed:23}
}
export const hasMage=style=>Object.hasOwn(looks,style)

function hairMaterial({hairColor,hairTip,rim},cap=false){
  const material=new T.MeshStandardMaterial({color:hairColor,roughness:.42,side:T.DoubleSide}),tip={value:new T.Color(hairTip)},edge={value:new T.Color(rim)}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{tipColor:tip,rimColor:edge})
    shader.vertexShader=(cap?'attribute float edge;varying float vEdge;\n':'')+'varying vec2 vLock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLock=uv;'+(cap?'vEdge=edge;':''))
    shader.fragmentShader=(cap?'varying float vEdge;\n':'')+'varying vec2 vLock;uniform vec3 tipColor,rimColor;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(cap?'if(vEdge<.05*sin(vLock.x*260.))discard;':'')+'float strand=vLock.x*53.,cell=floor(strand),own=mix(fract(sin(cell*311.7)*437.5),fract(sin((cell+1.)*311.7)*437.5),smoothstep(.2,.8,fract(strand)));diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.6*own),tipColor,.65*smoothstep(.45,1.,vLock.y));')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float band=exp(-pow((vLock.y-.22-.06*own)/.05,2.))+.5*exp(-pow((vLock.y-.55)/.06,2.));
        totalEmissiveRadiance+=rimColor*(.16*band+.30*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5))+tipColor*.12*smoothstep(.6,1.,vLock.y);`)
  }
  material.customProgramCacheKey=()=>'mage-hair-'+cap
  return material
}

const shoulderAt=[.158,.972,0]
// A mage on the skeleton of the practice figure. The cloth answers to where
// the body was a moment ago, so any moment can be shown without a past.
export function createMage(skel,{style}){
  const look=looks[style],{frame,bones,sockets}=skel,{dummyRoot,torsoPivot,headPivot}=frame
  const group=new T.Group(),onTorso=new T.Group()
  group.name='mage_costume'
  onTorso.name='mage_torso'
  dummyRoot.add(group)
  torsoPivot.add(onTorso)
  const rim=look.rim,cloth=(color,more={})=>clothMaterial({color,lining:look.lining,trim:look.trim,rune:look.rune,rim,...more})
  const coat=cloth(look.coat,{hem:.026}),inner=cloth(look.robe,{hem:.020,lining:look.robe}),mantleCloth=cloth(look.coat,{hem:.019}),hoodCloth=cloth(look.coat,{hem:.013}),cloakCloth=cloth(look.coat,{hem:.024,seal:.36}),sleeveCloth=cloth(look.coat,{hem:.019}),sash=cloth(look.lining,{lining:look.lining})
  const metal=solidMaterial({color:look.trim,rim,rough:.28,metal:.86,emissive:look.trim,glow:.07}),plate=solidMaterial({color:look.plate,rim,rough:.34,metal:.62}),leather=solidMaterial({color:look.leather,rim,rough:.55}),gem=solidMaterial({color:look.gem,rim,rough:.12,emissive:look.gem,glow:2}),
    face=solidMaterial({color:look.face,rim,rough:.50,painted:true}),hair=hairMaterial(look),cap=hairMaterial(look,true)
  const mesh=(parent,geo,mat,cast=true)=>{
    const m=new T.Mesh(geo,mat)
    m.castShadow=cast
    m.receiveShadow=true
    m.frustumCulled=false
    parent.add(m)
    return m
  }
  // Cloth.
  const under=robe({columns:34,rows:15,grow:.90,low:.015,high:1.03,folds:9,deep:.05,shift:1}),over=robe({columns:52,rows:22,low:.035,gap:.62,folds:11,shift:look.seed})
  mesh(group,under.geo,inner)
  mesh(group,over.geo,coat)
  const cape=cloak({torn:look.torn??0})
  mesh(group,cape.geo,cloakCloth)
  const arms=[1,-1].map(side=>({side,shoulder:new T.Vector3(),elbow:new T.Vector3(),wrist:new T.Vector3(),wide:sleeve({}),tight:sleeve({columns:12,rows:12,wide:.036,tight:.034})}))
  for(const arm of arms){
    mesh(group,arm.wide.geo,sleeveCloth)
    mesh(group,arm.tight.geo,inner)
  }
  // The mantle lies on both shoulders and ends in a point in front.
  const mantle=mantleSheet()
  mesh(onTorso,mantle,mantleCloth)
  mesh(onTorso,collarSheet(),mantleCloth)
  for(const side of [1,-1]){
    mesh(onTorso,pauldron(side),plate)
    mesh(onTorso,pauldronEdges(side),metal,false)
  }
  const belt=mesh(onTorso,new T.CylinderGeometry(1,1,.052,36,1,true),leather),beltEdges=[-.027,.027].map(y=>mesh(onTorso,new T.TorusGeometry(1,.03,6,40),metal,false).translateY(.715+y))
  belt.position.y=.715
  belt.scale.set(.139,1,.107)
  for(const edge of beltEdges){edge.rotation.x=Math.PI/2;edge.scale.set(.139,.107,.16)}
  const brooch=(y,z,s)=>{
    const ring=mesh(onTorso,new T.TorusGeometry(.030*s,.006*s,8,24),metal,false),stone=mesh(onTorso,new T.OctahedronGeometry(.021*s,1),gem,false)
    ring.position.set(0,y,z)
    stone.position.set(0,y,z+.004)
    stone.scale.z=.6
  }
  brooch(.715,.118,1.15)
  brooch(.955,.128,.95)
  const tails=strands([-1,1,-1,1].map((s,i)=>({at:new T.Vector3(s*(.030+.022*(i>1)),.70,.112),out:new T.Vector3(s*.05,-1,.18).normalize(),length:.40+.12*(i>1),wide:.030,stiff:.25,clear:.16+.02*(i>1)})),{rows:9,flat:.12})
  mesh(group,tails.geo,sash)
  // Head, hair and hat.
  const head=mageHead(look,{cloth:hoodCloth,metal,gem,face,hair,cap})
  // Whoever aims at an eye meets the eye of this smaller head.
  for(const side of [1,-1])sockets[side>0?'eye_L':'eye_R']?.position.set(side*.350*headRadius*FACE,-.012-.080*headRadius*FACE,.012+.93*headRadius*FACE)
  headPivot.add(head.pivot)
  head.pivot.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}})
  if(head.locks)mesh(group,head.locks.geo,hair)
  // Hands, legs and boots.
  const right=mesh(skel.hilt,gripHand(),leather),left=mesh(group,openHand(1),leather)
  right.name='mage_hand_R'
  const legs=['L','R'].map(name=>({name,high:new T.Vector3(),knee:new T.Vector3(),low:new T.Vector3(),thigh:mesh(group,new T.CylinderGeometry(.062,.048,1,12),leather),shin:mesh(group,new T.CylinderGeometry(.046,.034,1,12),leather),boot:mesh(group,boot(),leather)}))
  const roots=[group,onTorso,head.pivot,right]
  for(const root of roots)root.traverse(o=>{o.userData.costume=true})
  // The practice figure stays for its shadow and for whoever asks for it.
  const plain=[]
  for(const node of [torsoPivot,headPivot,...dummyRoot.children.filter(c=>/hand|kick/.test(c.name))])node.traverse(o=>{if(o.isMesh&&!o.userData.costume)plain.push(o)})
  const inverse=new T.Matrix4(),point=new T.Vector3(),origin=new T.Vector3(),centre=new T.Vector3(),turn=new T.Quaternion(),matrix=new T.Matrix4(),ahead=new T.Vector3(0,0,1)
  const local=(node,out)=>out.setFromMatrixPosition(node.matrixWorld).applyMatrix4(inverse)
  const pose={base:torsoPivot.position,tilt:torsoPivot.rotation,stretch:1}
  let on=true
  function update({time,air,expression,wind,seed}){
    if(!on)return
    const alt=skel.root.position.y,floor=-alt,mana=expression?.manaSpark??0
    inverse.copy(skel.root.matrixWorld).invert()
    torsoPivot.updateMatrix()
    headPivot.updateMatrix()
    pose.stretch=torsoPivot.scale.y
    // Legs of the full skeleton at the size of this body.
    for(const leg of legs){
      const side=leg.name==='L'?1:-1
      local(bones['thigh'+leg.name],origin)
      leg.high.set(side*.070,.58,0).applyMatrix4(torsoPivot.matrix)
      leg.knee.copy(local(bones['shin'+leg.name],point)).sub(origin).multiplyScalar(.60).add(leg.high)
      leg.low.copy(local(bones['foot'+leg.name],point)).sub(origin).multiplyScalar(.60).add(leg.high)
      leg.low.y=Math.max(leg.low.y,floor+.052)
      between(leg.thigh,leg.high,leg.knee)
      between(leg.shin,leg.knee,leg.low)
      leg.boot.position.copy(leg.low)
      bones['foot'+leg.name].getWorldQuaternion(turn).premultiply(skel.root.getWorldQuaternion(new T.Quaternion()).invert())
      leg.boot.quaternion.copy(turn)
    }
    const body={frame:pose,air,legs,floor,time,seed,wind}
    under.update(body)
    over.update(body)
    cape.update(body)
    for(const arm of arms){
      arm.shoulder.fromArray(shoulderAt).setX(arm.side*shoulderAt[0]).applyMatrix4(torsoPivot.matrix)
      local(sockets[arm.side>0?'hand_L':'hand_R'],arm.wrist)
      const reach=arm.wrist.distanceTo(arm.shoulder)
      elbowOf(arm.shoulder,arm.wrist,Math.max(.50,reach*1.03),arm.side,arm.elbow)
      point.subVectors(arm.wrist,arm.elbow).normalize()
      if(arm.side>0){
        left.position.copy(arm.wrist).addScaledVector(point,-.03)
        left.quaternion.setFromUnitVectors(ahead,point)
      }
      arm.wrist.addScaledVector(point,-.035)
      arm.tight.update(arm,air,time)
      arm.wrist.addScaledVector(point,-.030)
      arm.wide.update(arm,air,time)
    }
    centre.copy(pose.base).setY(pose.base.y+1.0)
    tails.update(torsoPivot.matrix,air,{...body,centre})
    centre.set(headPivot.position.x,headPivot.position.y-.12,headPivot.position.z)
    head.locks?.update(matrix.copy(headPivot.matrix),air,{...body,centre})
    head.update({time,air,mana,expression})
    for(const m of [coat,inner,mantleCloth,hoodCloth,cloakCloth,sleeveCloth])m.userData.mana.value=mana
    gem.emissiveIntensity=1.7+1.6*mana+.25*Math.sin(time*2.7)
  }
  function show(value){
    on=value
    for(const root of roots)root.visible=value
    // Its face switches its own tears, so a hidden part also leaves every layer.
    for(const part of plain){part.visible=!value;part.layers.mask=value?0:1}
  }
  return {update,show}
}

function mantleSheet(){
  const columns=48,rows=7,geo=new T.PlaneGeometry(1,1,columns,rows),p=geo.attributes.position,cloth=new Float32Array(p.count*3)
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const k=j*(columns+1)+i,v=j/rows,a=i/columns*Math.PI*2,s=Math.sin(a),c=Math.cos(a)
    const drop=.10+.085*Math.max(0,c)**10+.05*Math.max(0,-c)**4,wave=Math.sin(a*8)*.5+.5*Math.sin(a*5+2)
    const w=T.MathUtils.lerp(.070,.216,Math.sin(v*1.45)),d=T.MathUtils.lerp(.066,.134,Math.sin(v*1.45)),r=1+.03*v*wave
    p.setXYZ(k,s*w*r,1.052-.030*v-drop*v*v,c*d*r)
    cloth.set([T.MathUtils.clamp(.75+.35*wave,0,1),(1-v)*(.09+drop)+.002,a*.18],k*3)
  }
  geo.setAttribute('cloth',new T.BufferAttribute(cloth,3))
  geo.computeVertexNormals()
  return geo
}
function collarSheet(){
  const columns=30,rows=5,geo=new T.PlaneGeometry(1,1,columns,rows),p=geo.attributes.position,cloth=new Float32Array(p.count*3)
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const k=j*(columns+1)+i,v=j/rows,u=i/columns*2-1,a=Math.PI+u*2.5,r=.070+.052*v*v+.010*v,high=.115*(1-.62*u*u)
    p.setXYZ(k,Math.sin(a)*r*1.05,1.030+high*v,Math.cos(a)*r-.004)
    cloth.set([.8,Math.min((1-v)*high,(1-Math.abs(u))*.25)+.002,u*.2],k*3)
  }
  geo.setAttribute('cloth',new T.BufferAttribute(cloth,3))
  geo.computeVertexNormals()
  return geo
}
