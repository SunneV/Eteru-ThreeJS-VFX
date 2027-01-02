import {landingTime} from './stageProgress.js'
import * as T from 'three'
import {movingBatch} from './cathedralBatches.js'

export function createPillars(group,params,{S,R,rng,isMoonlit,showBraziers,rubble,materials}){
  const {stoneMid,stoneRib,stoneDark,ironMat,emberMat}=materials
  // Ribbed gothic stone columns: 14 in large moonlit cathedral, 10 in standard moonlit, 6 in default dungeon mode
  const pillarPositions=isMoonlit
    ?(S>1.3
      ?[
        [-4.9*S,-14.4*S],[4.9*S,-14.4*S],
        [-4.9*S,-9.6*S],[4.9*S,-9.6*S],
        [-4.9*S,-4.8*S],[4.9*S,-4.8*S],
        [-4.9*S,0.0],[4.9*S,0.0],
        [-4.9*S,4.8*S],[4.9*S,4.8*S],
        [-4.9*S,9.6*S],[4.9*S,9.6*S],
        [-4.9*S,14.4*S],[4.9*S,14.4*S]
      ]
      :[
        [-4.8*S,-9.6*S],[4.8*S,-9.6*S],
        [-4.8*S,-4.8*S],[4.8*S,-4.8*S],
        [-4.8*S,0.0],[4.8*S,0.0],
        [-4.8*S,4.8*S],[4.8*S,4.8*S],
        [-4.8*S,9.6*S],[4.8*S,9.6*S]
      ])
    :[
      [-5.2*S,-5.4*S],[5.2*S,-5.4*S],
      [-5.2*S,0.0],[5.2*S,0.0],
      [-5.2*S,5.4*S],[5.2*S,5.4*S]
    ]

  const destructSet=new Set(Array.isArray(params.destructiblePillars)?params.destructiblePillars:(isMoonlit?(S>1.3?[6,7]:[4,5]):[2,3]))
  const grazeIndex=params.grazePillar??(isMoonlit?(S>1.3?7:3):2)
  const pillars=[]
  const lowerH=(isMoonlit?2.45:2.15)*S
  const upperPivotY=(isMoonlit?2.95:2.66)*S
  const upperH=(isMoonlit?3.35:2.85)*S

  // All columns use the same local geometry. Each pivot owns its motion.
  const shapes={
    plinth:new T.BoxGeometry(1.24*R,0.52*S,1.24*R),
    lowerShaft:new T.CylinderGeometry(0.42*R,0.46*R,lowerH,10),
    lowerRib:new T.CylinderGeometry(0.065*R,0.075*R,lowerH-0.02,6),
    upperShaft:new T.CylinderGeometry(0.40*R,0.42*R,upperH,10),
    upperRib:isMoonlit?new T.CylinderGeometry(0.055*R,0.065*R,upperH,6):null,
    capital:new T.BoxGeometry(1.22*R,0.5*S,1.22*R),
    bowl:showBraziers?new T.CylinderGeometry(0.24*R,0.12*R,0.22*R,8):null,
    flame:showBraziers?new T.ConeGeometry(0.14*R,0.34*R,7):null
  }

  for(const [idx,[px,pz]] of pillarPositions.entries()){
    const colRoot=new T.Group()
    colRoot.name='pillar_'+idx
    colRoot.position.set(px,0,pz)
    group.add(colRoot)

    // Plinth & lower intact shaft
    const plinth=new T.Mesh(shapes.plinth,stoneMid)
    plinth.position.y=0.26*S
    plinth.castShadow=true;plinth.receiveShadow=true
    colRoot.add(plinth)

    const lowerShaft=new T.Mesh(shapes.lowerShaft,stoneMid)
    lowerShaft.position.y=0.52*S+lowerH*0.5
    lowerShaft.castShadow=true;lowerShaft.receiveShadow=true
    colRoot.add(lowerShaft)

    // Clustered ribbed Gothic flutes/colonnettes around lower shaft
    const ribCount=isMoonlit?8:6
    for(let r=0;r<ribCount;r++){
      const a=(r/ribCount)*Math.PI*2
      const rib=new T.Mesh(shapes.lowerRib,stoneRib)
      rib.position.set(Math.cos(a)*0.43*R,0.52*S+lowerH*0.5,Math.sin(a)*0.43*R)
      colRoot.add(rib)
    }

    // Upper fracturing section
    const upperPivot=new T.Group()
    upperPivot.position.y=upperPivotY
    colRoot.add(upperPivot)

    const upperShaft=new T.Mesh(shapes.upperShaft,stoneMid)
    upperShaft.position.y=upperH*0.5
    upperShaft.castShadow=true;upperShaft.receiveShadow=true
    upperPivot.add(upperShaft)

    if(isMoonlit){
      for(let r=0;r<ribCount;r++){
        const a=(r/ribCount)*Math.PI*2
        const rib=new T.Mesh(shapes.upperRib,stoneRib)
        rib.position.set(Math.cos(a)*0.40*R,upperH*0.5,Math.sin(a)*0.40*R)
        upperPivot.add(rib)
      }
    }

    const capital=new T.Mesh(shapes.capital,stoneDark)
    capital.position.y=upperH+0.15*S
    capital.castShadow=true
    upperPivot.add(capital)

    const inward=-Math.sign(px)
    const debris=fragments(colRoot,inward,destructSet.has(idx),false)
    const grazeChips=fragments(colRoot,inward,grazeIndex===idx,true)

    let flame=null
    if(showBraziers){
      const brazier=new T.Group()
      brazier.position.set(inward*0.66*R,2.15*S,0)
      colRoot.add(brazier)
      const bowl=new T.Mesh(shapes.bowl,ironMat)
      brazier.add(bowl)
      flame=new T.Mesh(shapes.flame,emberMat)
      flame.position.y=0.2*R
      brazier.add(flame)
    }

    pillars.push({
      index:idx,
      px,
      pz,
      destructible:destructSet.has(idx),
      inward,
      root:colRoot,
      upperPivot,
      updateDebris:debris,updateChips:grazeChips,
      flame
    })
  }

  function fragments(root,inward,enabled,chips){
    const pieces=[]
    const count=chips?10:7,spin=chips?10:6
    for(let i=0;i<count;i++){
      // Keep advancing the seeded stream for inactive pillars. Only pieces
      // that can actually break off need an Object3D and a landing time.
      const size=(chips ? .06+rng()*.11 : .14+rng()*.22)*R
      const start=chips
        ?[inward*.44*R,(1.8+rng()*1.4)*S,(rng()-.5)*.45*R]
        :[inward*.2*R,(2.4+rng()*1.4)*S,((rng()-.5)*.4)*R]
      const vel=chips
        ?[inward*(1.8+rng()*2.6)*R,(1.2+rng()*2.4)*R,(rng()-.5)*3.2*R]
        :[inward*(1.2+rng()*1.8)*R,(1.6+rng()*2.2)*R,(rng()-.5)*2*R]
      const rotSpeed=[(rng()-.5)*spin,(rng()-.5)*spin,(rng()-.5)*spin]
      if(!enabled)continue
      const mesh=new T.Object3D()
      mesh.scale.setScalar(size)
      mesh.castShadow=!chips
      mesh.visible=false
      const groundY=size*(chips ? .7 : .65)
      const land=landingTime(start[1],vel[1],groundY,9.8)
      pieces.push({mesh,start,vel,rotSpeed,land})
    }
    if(!enabled)return
    const sync=movingBatch(root,rubble,chips?stoneRib:stoneMid,pieces)
    const settled=Math.max(...pieces.map(p=>p.land))
    let previous
    return age=>{
      const time=age<0?-1:Math.min(age,settled)
      if(previous===time)return
      previous=time
      updateFragments(pieces,time)
      sync()
    }
  }

  function updateFragments(items,age){
    for(const {mesh,start,vel,rotSpeed,land} of items){
      mesh.visible=age>=0
      if(!mesh.visible)continue
      const dt=Math.min(age,land)
      mesh.position.set(start[0]+vel[0]*dt,start[1]+vel[1]*dt-4.9*dt*dt,start[2]+vel[2]*dt)
      mesh.rotation.set(rotSpeed[0]*dt,rotSpeed[1]*dt,rotSpeed[2]*dt)
    }
  }

  let lastFraction,lastFracture
  function update(t,ageGraze,ageBreak,fracProg){
    const fractured=ageBreak>=0
    // Pillar fracture, graze chips & brazier flicker (pure function of tSim)
    for(const p of pillars){
      if(p.flame)p.flame.scale.setScalar(0.92+0.12*Math.sin(t*11.3+p.index))

      p.updateChips?.(ageGraze)
      p.updateDebris?.(ageBreak)
      if(!p.destructible||lastFraction===fracProg&&lastFracture===fractured)continue
      if(!fractured){
        p.upperPivot.rotation.set(0,0,0)
        p.upperPivot.position.set(0,upperPivotY,0)
      }else{
        p.upperPivot.rotation.z=-p.inward*fracProg*0.42
        p.upperPivot.rotation.x=(p.index%2===0?1:-1)*fracProg*0.14
        p.upperPivot.position.set(p.inward*fracProg*0.35*S,upperPivotY-fracProg*0.58*S,0)
      }
    }
    lastFraction=fracProg
    lastFracture=fractured
  }
  return {pillars,update}
}
