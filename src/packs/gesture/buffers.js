import * as T from 'three'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {chainPattern} from './strokeShader.js'
import {lcgStep} from '../../core/rng.js'
import {gestureBeatWindows} from './catalog.js'

const paths='spark slash wings field stalk fan leaves feathers spiral crash lake arc mirrors drops cage orbit bloom flare wound ribbon claws cracks dash zigzag stars eye glyphs chains ash stalagmites shards fist wave blast storm braid column forks wall circle threads mist lance arrows ink sword sparks reverberate twin crossing fish rain clock'.split(' ')
const widths=[.03,.22,.115,.028,.075,.09,.04,.055,.091,.073,.028,.11,.081,.035,.057,.037,.119,.034,.1,.152,.147,.025,.06,.044,.033,.059,.046,.048,.045,.147,.046,.113,.119,.044,.038,.051,.056,.037,.088,.034,.022,.18,.091,.073,.101,.12,.028,.054,.04,.15,.101,.032,.044]
const counts=[13,3,14,24,11,14,28,21,5,21,5,4,8,31,9,7,12,22,6,4,5,12,20,7,24,5,9,8,24,17,27,6,7,25,11,6,8,12,14,4,22,13,5,11,8,3,24,5,2,4,6,19,12]
// Broad painted silhouettes share the same centre lines with their
// highlights and luminous wakes. Mirrors and chains need room for facets.
const broad={wings:.29,fan:.21,feathers:.18,mirrors:.47,orbit:.127,glyphs:.105,chains:.143,
  stalk:.132,leaves:.093,threads:.056,ink:.193,stalagmites:.239,lance:.203,twin:.12,clock:.13,
  claws:.23,ribbon:.27,slash:.32,braid:.133,bloom:.28,storm:.083,wall:.136,sword:.26,arc:.198}
const impacts={fist:.60,crash:.15,cracks:.16,blast:.13,reverberate:.16,stalagmites:.19,storm:.19,wave:.36}

const shapes=new Map(paths.map((shape,id)=>[shape,{
  id,width:broad[shape]??widths[id]*1.51,count:counts[id],impact:impacts[shape],
  // Broad fields and mist already cover the stage. Delicate facets keep a single edge.
  allowEcho:!['mirrors','chains','glyphs','mist','field'].includes(shape)
}]))

function planStrokes(recipe,lod,mode){
  const density=recipe.density??1
  const factor=Math.min(1.31,.61+.39*density)
  const cloud=Math.round((mode===3?72:mode===2?195:452)*density)
  const copies=lod<2&&mode!==3?3:2
  let strokes=0,particles=0
  const beats=gestureBeatWindows(recipe).map(({start,span,shape})=>{
    const spec=shapes.get(shape)
    if(!spec)throw Error('Unknown stroke in '+recipe.id)
    const {id,width,impact,allowEcho}=spec
    const count=Math.max(2,Math.round(spec.count*factor))
    const per=Math.max(2,Math.ceil(cloud/count))
    const echo=copies===3&&allowEcho
    strokes+=count*(copies+Number(echo))
    particles+=count*per+Number(impact!==undefined)
    return {start,span,id,width,impact,count,per,echo}
  })
  return {beats,copies,strokes,particles}
}

function vec4(data,index,x,y,z,w){
  const i=index*4
  data[i]=x
  data[i+1]=y
  data[i+2]=z
  data[i+3]=w
}

function strokeGrid(res){
  const geometry=new T.InstancedBufferGeometry()
  const p=[],indices=[]
  for(let i=0;i<=res;i++){
    p.push(i/res,-1,0,i/res,1,0)
    if(i<res){const k=i*2;indices.push(k,k+1,k+2,k+2,k+1,k+3)}
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  return geometry
}

// Allocate the two instance buffers once. The seed used for each stroke
// must remain independent of particle count and rendering detail.
export function gestureBuffers(recipe,lod,mode){
  const {beats,copies,strokes,particles}=planStrokes(recipe,lod,mode)
  const params=new Float32Array(strokes*4),weights=new Float32Array(strokes*4)
  const origins=new Float32Array(particles*4),sparks=new Float32Array(particles*4),layers=new Float32Array(particles*4)
  const weight=mode===3?1.19:mode===1?.85:1
  let stroke=0,particle=0,rand
  const next=()=>((rand=lcgStep(rand)>>>0)/4294967296)
  for(const {start,span,id,width,impact,count,per,echo} of beats){
    rand=((recipe.seed??recipe.id)^Math.imul(id+71,2654435761))>>>0
    for(let i=0;i<count;i++){
      const salt=next()
      for(let j=0;j<copies;j++){
        vec4(params,stroke,id,start,i/count,i)
        vec4(weights,stroke++,width*weight,salt,j,span)
      }
      const resume=rand
      for(let index=0;index<per;index++){
        const key=next(),a=next(),b=next(),c=next()
        const plate=key<.105?1:key<.163?2:0
        vec4(origins,particle,id,start,i/count,i)
        vec4(sparks,particle,width,salt,plate,span)
        vec4(layers,particle++,a,b,c,plate)
      }
      if(!i&&impact!==undefined){
        vec4(origins,particle,id,start,0,0)
        vec4(sparks,particle,width,.5,3,span)
        vec4(layers,particle++,.5,impact,next(),3)
      }
      rand=resume
      if(echo){
        vec4(params,stroke,id,start,i/count,i)
        vec4(weights,stroke++,width,salt,3,span)
      }
    }
  }
  const geometry=strokeGrid([94,68,46,29][lod])
  geometry.setAttribute('params',new T.InstancedBufferAttribute(params,4))
  geometry.setAttribute('weights',new T.InstancedBufferAttribute(weights,4))
  geometry.instanceCount=strokes
  if(beats.some(beat=>beat.id===shapes.get('chains').id))
    geometry.userData.gestureChain={kind:shapes.get('chains').id,...chainPattern}
  const cloud=instancedPlane({count:particles,attributes:{params:[origins,4],weights:[sparks,4],spread:[layers,4]}})
  return {geometry,cloud}
}
