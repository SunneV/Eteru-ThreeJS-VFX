import * as T from 'three'
import {createModel} from './batch.js'
import {TAU} from '../arena.js'
import {edgeX,edgeZ} from '../count/scythe.js'

const brass=0xe6ac52,iron=0x343448

// The same rigid shapes are worn by the live rig and its distant pose.
function headpiece(type,accent){
  const m=createModel()
  if(type==='skeleton'||type==='cultist'||type==='zombie'){
    const hood=type==='cultist'
    const fabric=hood?0x372250:type==='skeleton'?0x566879:0x50443e
    m.part(new T.SphereGeometry(.24,12,5,0,TAU,0,1.33),fabric,0,0,0)
    m.part(new T.CylinderGeometry(.243,.25,.041,12),hood?brass:iron,0,.068,0)
    if(hood){
      m.part(new T.ConeGeometry(.22,.31,8),fabric,0,.275,-.053,1,1,1,-.32)
      m.part(new T.OctahedronGeometry(1),accent,0,.104,.238,.052,.092,.037)
    }else if(type==='skeleton'){
      m.box(iron,0,.105,0,.053,.29,.408)
      m.box(accent,0,.23,-.025,.036,.086,.25)
    }else{
      m.box(accent,-.095,.133,.204,.039,.106,.017,0,.29)
    }
  }else if(type==='elite_oracle'){
    m.part(new T.TorusGeometry(.36,.024,5,30),brass,0,.06,-.12)
    m.part(new T.TorusGeometry(.30,.012,4,24),accent,0,.06,-.11)
    for(let i=0;i<8;i++){
      const a=i/8*TAU
      m.part(new T.OctahedronGeometry(1),i%2?brass:accent,
        .4*Math.cos(a),.06+.4*Math.sin(a),-.12,.13,.04,.05,0,0,a)
    }
    m.box(iron,0,.058,.195,.38,.12,.08)
    m.part(new T.OctahedronGeometry(1),accent,0,.067,.25,.056,.12,.06)
  }else if(type==='elite_gargoyle'||type==='bat'){
    for(const side of [-1,1]){
      m.part(new T.ConeGeometry(.102,.38,5),iron,.207*side,.233,0,1,1,1,-.28,0,-.43*side)
      m.part(new T.ConeGeometry(.055,.185,5),accent,.273*side,.342,-.028,1,1,1,-.28,0,-.43*side)
    }
  }else{
    const boss=type==='boss_count'
    if(boss){
      m.part(new T.CylinderGeometry(.264,.259,.097,12),0x57112b,0,.079,0)
      m.part(new T.CylinderGeometry(.271,.26,.021,12),brass,0,.033,0)
      for(const s of [-1,1]){
        m.part(new T.ConeGeometry(.102,.366,5),0x51132e,.263*s,.202,-.018,1,1,1,-.28,0,-.8*s)
        m.part(new T.ConeGeometry(.071,.271,6),brass,.352*s,.355,-.077,1,1,1,-.21,0,-.24*s)
        m.part(new T.OctahedronGeometry(1),brass,.195*s,-.033,.136,.04,.176,.048,0,0,-.42*s)
        m.part(new T.OctahedronGeometry(1),accent,.277*s,.193,.054,.041,.08,.04,0,0,-.68*s)
      }
    }
    m.part(new T.CylinderGeometry(.259,.248,.096,10),boss?brass:iron,0,boss?.146:.108,0)
    for(let i=0;i<6;i++){
      const a=i/6*TAU
      m.part(new T.ConeGeometry(.091,i%2?.21:.35,4),i%2?brass:accent,
        Math.sin(a)*.222,.233,Math.cos(a)*.222,1,1,1,.22*Math.cos(a),a,-.22*Math.sin(a))
    }
    m.part(new T.OctahedronGeometry(1),accent,0,.085,.261,.064,.10,.045)
  }
  return m.build()
}

function costume(def,spec,accent){
  const m=createModel(),type=def.archetype
  const band=(y,top,base,h,c)=>m.part(new T.CylinderGeometry(top,base,h,10),c,0,y,0)
  const jewel=(x,y,z,s,c)=>m.part(new T.OctahedronGeometry(1),c,x,y,z,s,s*1.35,s*.57)
  if(spec.slime){
    m.part(new T.IcosahedronGeometry(.073,0),accent,.16,.51,.135)
    m.part(new T.IcosahedronGeometry(.037,0),accent,.192,.33,.15)
    jewel(-.11,.86,.158,.036,accent)
    band(.185,.222,.236,.065,0x3077bf)
  }else if(spec.bat){
    band(.82,.22,.21,.08,0xb43769)
    jewel(0,.70,.2,.09,accent)
  }else if(type==='zombie'){
    band(.7,.19,.228,.38,0x493f3b)
    band(.43,.221,.24,.093,0x34333e)
    for(let i=0;i<3;i++)m.box(i===1?accent:0xb8a789,0,.562+.105*i,.19,.312,.049,.044,0,i===1?-.37:.37)
    jewel(.154,.865,.108,.103,0x655548)
  }else if(spec.spell||def.isBoss){
    const main=def.isBoss?0x7d1530:0x573479
    const lining=def.isBoss?0x351223:0x231b44
    band(.34,.221,.319,.575,main)
    band(.093,.315,.324,.041,brass)
    band(.672,.205,.229,.31,lining)
    band(.828,.31,.215,.158,main)
    band(.943,.32,.298,.092,lining)
    band(.90,.322,.325,.03,brass)
    band(.539,.247,.257,.064,brass)
    for(const s of [-1,1]){
      m.box(brass,s*.092,.767,.235,.037,.27,.034,0,-s*.72)
      m.box(lining,s*.073,.311,.278,.043,.375,.047,0,s*.14)
    }
    if(def.isBoss){
      for(const s of [-1,1]){
        m.part(new T.OctahedronGeometry(1),0x4c0c28,s*.284,.881,0,.231,.132,.224,0,0,.37*s)
        m.part(new T.OctahedronGeometry(1),brass,s*.322,.952,0,.209,.04,.21,0,0,.52*s)
        m.part(new T.OctahedronGeometry(1),accent,s*.374,.888,.173,.035,.071,.047,0,0,.31*s)
        m.box(brass,s*.158,.318,.24,.014,.446,.016,0,s*.164)
        for(let i=0;i<3;i++)jewel(s*(.154+i*.010),.438-.123*i,.251,.021,brass)
      }
      jewel(0,.724,.263,.131,brass)
      jewel(0,.724,.292,.11,0x420424)
      jewel(0,.724,.317,.082,accent)
    }else jewel(0,.706,.243,.087,accent)
    jewel(0,.288,.296,.079,accent)
  }else{
    const basalt=type==='elite_gargoyle'
    const plate=basalt?0x565467:def.isElite?0x954438:0x536a81
    band(.693,.281,.221,.43,iron)
    band(.849,.293,.277,.073,plate)
    band(.413,.237,.241,.092,iron)
    band(.389,.244,.248,.041,def.isElite?brass:plate)
    for(const s of [-1,1]){
      m.part(new T.DodecahedronGeometry(1),plate,.253*s,.799,0,.144,.158,.201)
      for(let i=0;i<3;i++)m.box(plate,.103*s,.549+i*.093,.23,.186,.06,.05,0,s*.41)
      if(basalt)m.part(new T.ConeGeometry(.079,.247,5),accent,.322*s,.947,0,1,1,1,0,0,-s*.57)
    }
    jewel(0,.699,.262,.074,accent)
    jewel(0,.421,.247,.047,brass)
  }
  return m.build()
}

function wingGeometry(color,accent){
  const m=createModel(),s=new T.Shape()
  s.moveTo(0,.01)
  s.quadraticCurveTo(.29,.55,.92,.50)
  s.quadraticCurveTo(.71,.34,.77,-.064)
  s.quadraticCurveTo(.53,.04,.46,-.20)
  s.quadraticCurveTo(.24,-.054,.16,-.25)
  s.lineTo(0,-.1)
  s.closePath()
  m.part(new T.ExtrudeGeometry(s,{curveSegments:5,depth:.03,bevelEnabled:false}),color,0,0,0)
  for(const [x,y] of [[.16,-.25],[.46,-.20],[.77,-.064],[.92,.5]]){
    const dx=x-.28,dy=y-.23
    m.box(accent,.28+dx*.5,.23+dy*.5,.017,.024,Math.hypot(dx,dy),.047,0,-Math.atan2(dx,dy))
  }
  m.part(new T.OctahedronGeometry(1),accent,.28,.22,.031,.067,.104,.05)
  return m.build()
}

function armCount(group,trim,accent){
  const guard=createModel()
  guard.part(new T.TorusGeometry(.117,.012,4,12),brass,0,0,.009)
  guard.part(new T.OctahedronGeometry(1),brass,0,0,.102,.069,.094,.035)
  guard.part(new T.OctahedronGeometry(1),accent,0,0,.119,.046,.069,.035)
  for(const s of [-1,1]){
    guard.part(new T.OctahedronGeometry(1),brass,s*.087,0,.068,.025,.085,.029,0,0,-s*.26)
  }
  const both=guard.build()
  for(const side of ['L','R']){
    const mesh=new T.Mesh(both,trim)
    mesh.name='Sanguine gauntlet'
    group.getObjectByName('dummy_hand_'+side).add(mesh)
  }
  const edge=createModel()
  const hot=new T.Color(2.42,.12,.021)
  for(let i=0;i<14;i++){
    const u=i/14,v=(i+1)/14
    const a=edgeX(u),b=edgeX(v),c=edgeZ(u),d=edgeZ(v)
    edge.box(hot,(a+b)*.5,0,(c+d)*.5,Math.hypot(a-b,c-d)*1.13,.052,.027,Math.atan2(c-d,b-a))
  }
  edge.part(new T.OctahedronGeometry(1),brass,0,0,1.04,.119,.08,.157)
  edge.part(new T.OctahedronGeometry(1),accent,0,0,1.04,.086,.099,.098)
  const blade=new T.Mesh(edge.build(),trim)
  blade.name='Scythe of embers'
  group.getObjectByName('weapon_scythe').add(blade)
}

export function dressEnemy(rig,def,spec){
  const {group}=rig,accent=new T.Color(def.eyeColor).multiplyScalar(1.7)
  const head=group.getObjectByName('dummy_head_pivot'),torso=group.getObjectByName('dummy_torso_pivot')
  const trim=def.isBoss?new T.MeshLambertMaterial({vertexColors:true,emissive:0x240408}):new T.MeshBasicMaterial({vertexColors:true})
  const garment=new T.Mesh(costume(def,spec,accent),trim)
  garment.name='Raiment'
  torso.add(garment)
  if(def.isBoss)armCount(group,trim,accent)
  if(spec.slime){
    for(const side of ['L','R'])group.getObjectByName('dummy_hand_'+side).visible=false
  }else{
    const crest=new T.Mesh(headpiece(def.archetype,accent),trim)
    crest.name='Regalia'
    head.add(crest)
  }
  if(!spec.wing)return null
  const wings=wingGeometry(spec.wing,accent)
  const material=new T.MeshLambertMaterial({vertexColors:true})
  const pair=[]
  for(const side of [-1,1]){
    const mesh=new T.Mesh(wings,material)
    mesh.position.set(.13*side,.72,-.12)
    mesh.scale.set(side*spec.span,spec.span,spec.span)
    mesh.name='Pinion'
    torso.add(mesh)
    pair.push(mesh)
  }
  return pair
}
