import * as T from 'three'
import {fused} from '../../core/solid.js'
import {buildPillGeometry} from '../dummy.js'
import {beltAt,clasps,collar,cuff,hand,headBall,mantle} from './body.js'
import {clothMaterial,inkMaterial,solidMaterial} from './cloth.js'
import {mageHead} from './head.js'
import {cloak,robe,strands} from './robe.js'

// Who they are. All of them are the practice figure in a coat; the colours,
// the head and the ornament tell them apart from far away.
const looks={
  archmage_ivory:{skin:0xf6f3f0,shade:0x8c7f9c,body:0x2b3d6e,coat:0xeef1f8,lining:0x7a1f2c,trim:0xe6ae4a,rune:0xffa63c,rim:0xbfd4ff,leather:0x5a2a2c,gem:0xff3a1c,ink:0x171a26,
    halo:true,circlet:true,hood:{tail:.19,rise:.035},seed:3},
  archmage_witch:{skin:0x2b3142,shade:0x0e111b,body:0x141827,coat:0x20273c,lining:0x0f5a46,trim:0xb7c4cf,rune:0x38ffa4,rim:0x7fb8d8,leather:0x0f3a30,gem:0x1cf0a0,ink:0x080a11,
    hat:true,collar:true,seed:11},
  archmage_dusk:{skin:0x3a3650,shade:0x15121f,body:0x241c3c,coat:0x4a3470,lining:0x9a2858,trim:0xb8a0e8,rune:0xc06cff,rim:0xc4a4ff,leather:0x5a1f44,gem:0xb060ff,ink:0x0c0914,
    torn:.10,hood:{tail:.42,rise:.06,loose:1.4},seed:23}
}
export const hasMage=style=>Object.hasOwn(looks,style)

const shoulderAt=[.19,.80,0],ahead=new T.Vector3(0,0,1),up=new T.Vector3(0,1,0)
// A mage on the skeleton of the practice figure. The cloth answers to where
// the body was a moment ago, so any moment can be shown without a past.
export function createMage(skel,{style}){
  const look=looks[style],{frame,sockets}=skel,{dummyRoot,torsoPivot,headPivot}=frame
  const group=new T.Group(),onTorso=new T.Group()
  group.name='mage_costume'
  onTorso.name='mage_torso'
  dummyRoot.add(group)
  torsoPivot.add(onTorso)
  const {rim,trim,torn=0}=look,cloth=(color,more={})=>clothMaterial({color,lining:look.lining,trim,rune:look.rune,rim,...more})
  const coat=cloth(look.coat,{hem:.026}),short=cloth(look.coat,{hem:.021}),headCloth=cloth(look.coat,{hem:.017}),cloakCloth=cloth(look.coat,{hem:.024,seal:.36}),sash=cloth(look.lining,{lining:look.lining})
  const metal=solidMaterial({color:trim,rim,rough:.28,metal:.86,emissive:trim,glow:.12}),leather=solidMaterial({color:look.leather,rim,rough:.5}),gem=solidMaterial({color:look.gem,rim,rough:.12,emissive:look.gem,glow:2}),
    skin=solidMaterial({color:0xffffff,rim,rough:.46,painted:true}),body=solidMaterial({color:look.body,rim,rough:.62}),ink=inkMaterial(look.ink)
  // Every closed part has its dark line. That line is no part of the shadow.
  function mesh(parent,geo,mat,line=true){
    const m=new T.Mesh(geo,mat)
    m.receiveShadow=true
    parent.add(m)
    if(line)parent.add(new T.Mesh(geo,ink))
    return m
  }
  mesh(onTorso,buildPillGeometry(),body)
  const over=robe({shift:look.seed,torn}),cape=cloak({torn})
  mesh(group,over.geo,coat)
  mesh(group,cape.geo,cloakCloth,false)
  mesh(onTorso,mantle(torn*.7),short)
  if(look.collar)mesh(onTorso,collar(),short)
  const {metal:rings,stones,belt}=clasps()
  mesh(onTorso,belt,leather,false)
  mesh(onTorso,fused(rings),metal,false)
  mesh(onTorso,fused(stones),gem,false)
  const tails=strands([-1,1,-1,1].map((s,i)=>({at:new T.Vector3(s*(.026+.020*Number(i>1)),beltAt-.02,.238),out:new T.Vector3(s*.05,-1,.18).normalize(),length:.27+.09*Number(i>1),wide:.036,stiff:.25,clear:.24+.02*Number(i>1)})),{rows:9,flat:.12})
  mesh(group,tails.geo,sash,false)
  // Two loose hands, each with the end of a sleeve behind it.
  const hands=[1,-1].map(side=>{
    const root=new T.Group(),sleeve=new T.Group()
    root.name='mage_hand_'+(side>0?'L':'R')
    group.add(root)
    root.add(sleeve)
    mesh(root,hand(look,side),skin)
    mesh(sleeve,cuff(torn*.5),short)
    return {side,root,sleeve,socket:sockets[side>0?'hand_L':'hand_R'],shoulder:new T.Vector3()}
  })
  const ball=mesh(headPivot,headBall(look),skin),line=headPivot.children.at(-1)
  ball.name='mage_face'
  const head=mageHead(look,{cloth:headCloth,metal,gem,ink})
  headPivot.add(head.pivot)
  const roots=[group,onTorso,head.pivot,ball,line]
  for(const root of roots)root.traverse(o=>{
    o.userData.costume=true
    if(!o.isMesh)return
    o.castShadow=o.material!==ink
    o.frustumCulled=false
  })
  // What the costume replaces. The eyes and the tears of the figure stay: they
  // are its whole face.
  const plain=[]
  for(const node of [torsoPivot,...headPivot.children.filter(c=>/^dummy_head/.test(c.name)),...dummyRoot.children.filter(c=>/hand|kick/.test(c.name))])node.traverse(o=>{if(o.isMesh&&!o.userData.costume&&!/shadow/.test(o.name))plain.push(o)})
  const inverse=new T.Matrix4(),point=new T.Vector3(),centre=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),basis=new T.Matrix4()
  const pose={base:torsoPivot.position,tilt:torsoPivot.rotation,stretch:1,width:1},mana=[coat,short,headCloth,cloakCloth].map(m=>m.userData.mana)
  let on=true
  function update({time,air,expression,wind,seed}){
    if(!on)return
    const floor=-skel.root.position.y,spark=expression?.manaSpark??0
    inverse.copy(skel.root.matrixWorld).invert()
    torsoPivot.updateMatrix()
    pose.stretch=torsoPivot.scale.y
    pose.width=torsoPivot.scale.x
    const state={frame:pose,air,floor,time,seed,wind}
    over.update(state)
    cape.update(state)
    for(const h of hands){
      h.root.position.setFromMatrixPosition(h.socket.matrixWorld).applyMatrix4(inverse)
      h.shoulder.fromArray(shoulderAt).setX(h.side*shoulderAt[0]).applyMatrix4(torsoPivot.matrix)
      // The sleeve points from the shoulder to the hand and trails its way.
      z.subVectors(h.root.position,h.shoulder).normalize().addScaledVector(air[1],.035).normalize()
      x.crossVectors(up,z)
      if(x.lengthSq()<.01)x.set(1,0,0)
      x.normalize()
      y.crossVectors(z,x)
      h.sleeve.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
      h.sleeve.rotateZ(.05*Math.sin(time*2.2+h.side+seed))
      h.root.children[0].quaternion.setFromUnitVectors(ahead,point.copy(z))
    }
    centre.copy(pose.base).setY(pose.base.y+1.0)
    tails.update(torsoPivot.matrix,air,{...state,centre})
    head.update(time,air[1],spark)
    for(const m of mana)m.value=spark
    gem.emissiveIntensity=1.7+1.6*spark+.25*Math.sin(time*2.7)
  }
  function show(value){
    on=value
    for(const root of roots)root.visible=value
    // A part that switches itself, like the kick, also leaves every layer.
    for(const part of plain){part.visible=!value;part.layers.mask=value?0:1}
  }
  return {update,show}
}
