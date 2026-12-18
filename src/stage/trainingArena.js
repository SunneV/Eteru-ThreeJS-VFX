// Clean circular rune stone dueling dais with distance rings & perimeter boundary pylons.
// Pure deterministic update(tSim, outcome, events), zero ShaderMaterial, full dispose().
import * as T from 'three'

function disposeGroupTree(root){
  const resources=new Set()
  root.traverse(obj=>{
    if(obj.geometry)resources.add(obj.geometry)
    if(!obj.material)return
    for(const m of [].concat(obj.material)){
      resources.add(m)
      for(const field of Object.values(m))if(field?.isTexture)resources.add(field)
    }
  })
  resources.forEach(r=>r.dispose())
  root.removeFromParent()
}

export function createTrainingArena(params={},opts={}){
  const radius=params.radius??6.4
  const pylonCount=params.pylons??8
  const accentHex=params.accentColor??'#4db8ff'
  const group=new T.Group()
  group.name='stage_training_arena'

  const baseMat=new T.MeshStandardMaterial({color:0x1b202b,roughness:0.84,metalness:0.15})
  const deckMat=new T.MeshPhysicalMaterial({color:0x272d3b,roughness:0.42,metalness:0.16,clearcoat:0.25,clearcoatRoughness:0.35})
  const trimMat=new T.MeshStandardMaterial({color:0x7f6c4a,roughness:0.42,metalness:0.62})
  const runeMat=new T.MeshStandardMaterial({
    color:accentHex,emissive:accentHex,emissiveIntensity:1.1,roughness:0.22,metalness:0.2
  })

  // Stepped circular plinth
  const subPlinth=new T.Mesh(new T.CylinderGeometry(radius+0.45,radius+0.68,0.28,48),baseMat)
  subPlinth.position.y=-0.18
  subPlinth.receiveShadow=true
  group.add(subPlinth)

  const mainDeck=new T.Mesh(new T.CylinderGeometry(radius,radius+0.12,0.12,48),deckMat)
  mainDeck.position.y=-0.04
  mainDeck.receiveShadow=true
  group.add(mainDeck)

  // Concentric distance rings (2m, 4m, perimeter)
  for(const r of [2.0,4.0,radius-0.25]){
    const ring=new T.Mesh(new T.TorusGeometry(r,r>radius-1?0.055:0.032,6,48),r===4.0?runeMat:trimMat)
    ring.rotation.x=Math.PI*0.5
    ring.position.y=0.025
    group.add(ring)
  }

  // Radial stone divider spokes (8 spokes)
  for(let i=0;i<8;i++){
    const ang=i*Math.PI*0.25
    const spoke=new T.Mesh(new T.BoxGeometry(0.05,0.016,radius-0.5),trimMat)
    spoke.position.set(Math.sin(ang)*radius*0.5,0.022,Math.cos(ang)*radius*0.5)
    spoke.rotation.y=ang
    group.add(spoke)
  }

  // Central sigil star
  const centerRing=new T.Mesh(new T.RingGeometry(0.72,0.86,24),runeMat)
  centerRing.rotation.x=-Math.PI*0.5
  centerRing.position.y=0.026
  group.add(centerRing)

  // Perimeter boundary pylons
  const pylons=[]
  for(let i=0;i<pylonCount;i++){
    const ang=(i/pylonCount)*Math.PI*2
    const px=Math.sin(ang)*(radius+0.18)
    const pz=Math.cos(ang)*(radius+0.18)
    const pylon=new T.Group()
    pylon.position.set(px,0,pz)
    pylon.rotation.y=ang
    group.add(pylon)

    const plinth=new T.Mesh(new T.BoxGeometry(0.46,0.22,0.46),baseMat)
    plinth.position.y=0.11
    plinth.castShadow=true;plinth.receiveShadow=true
    pylon.add(plinth)

    const pillar=new T.Mesh(new T.CylinderGeometry(0.14,0.18,1.15,6),deckMat)
    pillar.position.y=0.78
    pillar.castShadow=true;pillar.receiveShadow=true
    pylon.add(pillar)

    const band=new T.Mesh(new T.TorusGeometry(0.155,0.022,6,12),runeMat)
    band.rotation.x=Math.PI*0.5
    band.position.y=1.18
    pylon.add(band)

    const cap=new T.Mesh(new T.OctahedronGeometry(0.11,0),runeMat)
    cap.position.y=1.48
    pylon.add(cap)

    pylons.push({cap,phase:i*0.78})
  }

  function update(tSim=0,outcome=null,events=[]){
    const t=Math.max(0,tSim)
    const pulse=1.0+0.25*Math.sin(t*2.4)
    runeMat.emissiveIntensity=pulse
    for(const p of pylons){
      p.cap.position.y=1.48+0.035*Math.sin(t*2.1+p.phase)
      p.cap.rotation.y=t*0.9+p.phase
    }
  }

  update(0,null,[])

  return {
    group,
    preset:'training-arena',
    update,
    dispose:()=>disposeGroupTree(group)
  }
}
