import {Surface,grit} from './surface.js'
import {mage} from './mage.js'
import {tornado} from './tornado.js'
import {rivers} from './rivers.js'

const actor='uPower uLean uSway uStream uKind uGrip uGlow uFire uHand uElbow uPalm uCuff uWind uHead'
const weather='uStorm uGuest uWays uFoot'
const stream='uMouthA uMouthB uWhirl uEndA uEndB uRun uAxis uRight uUp deep deep2'
const palette='body glow body2 glow2'
const has=(u,keys)=>keys.split(' ').every(k=>u[k]?.value!=null)

function identify(object,material,count){
  const g=object.geometry,u=material.uniforms,fs=material.fragmentShader,vs=material.vertexShader
  if(!object.isMesh||count!==1||!material.isShaderMaterial||g.attributes.position.count!==24||
    g.index?.count!==36||!u?.uT||!u.uGrit?.value?.image?.data)return
  const {width:n,height,depth}=u.uGrit.value.image
  if(n!==32||height!==n||depth!==n)return
  if(vs.includes('vAt=position')&&fs.includes('vec4 clothAt(vec3 p')&&fs.includes('float tailAt(vec3')&&has(u,actor))return mage
  if(!vs.includes('vAt=mix(uLow')||!has(u,palette))return
  if(fs.includes('Air airOf(vec3 p')&&fs.includes('girth(float y)')&&has(u,weather))return tornado
  if(fs.includes('vec3 river(vec3 p')&&fs.includes('float field(vec3 p')&&has(u,stream))return rivers
}

// The shader's box is only an integration domain. Give its field one
// logical surface with constant vertex identities for the selected range.
export function duelVolume(object,material,count){
  const draw=identify(object,material,count)
  if(!draw)return null
  const source=material.uniforms,noise=grit(source.uGrit.value)
  const keys=Object.keys(source),u:Record<string,unknown> & {uPlayEnvelope?:number}={}
  const update=()=>{for(const k of keys)u[k]=source[k].value}
  update()
  const tiers=[0,1,2,3].map(i=>{
    const mesh=new Surface()
    draw(mesh,u,i,noise)
    return mesh.finish()
  })
  let level=0
  function select(a,i){
    level=i
    const {n,indices,world,colors}=tiers[i]
    Object.assign(a,{n,indices,world,colors,offset:0})
  }
  function read(){
    update()
    const frame=draw===mage?object:object.parent
    const mesh=tiers[level]
    mesh.begin(frame?.matrixWorld.elements,u.uPlayEnvelope??1)
    draw(mesh,u,level,noise)
    if(mesh.count!==mesh.n)throw Error('Changing field topology')
  }
  return {geometry:object.geometry,read,select,tiers,emissive:draw===rivers}
}

// Prefer the complete silhouette at every resolution. A blind decimator
// may remove whole islands such as eyes, hands or the tip of a spell.
// Charge only visible sources, and return unused budget to ordinary layers.
export function fixedSurfaces(items,limit){
  const candidates=items.filter(a=>a.volume?.select&&a.weight[0]>0)
  const pending=items.filter(a=>!a.volume?.select)
  if(!candidates.length)return {fixed:[],pending,remaining:limit}
  const capacity=pending.some(a=>a.best>0)?Math.floor(limit*.30):limit
  const tierSum=t=>candidates.reduce((n,a)=>n+a.volume.tiers[t].n,0)
  const cost=tierSum(0)
  if(cost>limit)return {fixed:[],pending:items,remaining:limit}
  let level=0
  while(level<3&&tierSum(level+1)<=capacity)level++
  let remaining=limit
  for(const a of candidates){
    a.volume.select(a,level)
    a.pool=[0]
    a.unit=a.budget=a.cost=a.n
    remaining-=a.n
  }
  return {fixed:candidates,pending,remaining}
}
