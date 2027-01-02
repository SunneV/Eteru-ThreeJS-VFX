import {lcg} from '../core/rng.js'
import {worldBatches} from './worldBatches.js'
import {finishWorld} from './worldMaterials.js'
import {buildGround,buildWoodland} from './worldGround.js'
import {buildPath,buildFence,buildMeadow} from './worldMeadow.js'
import {buildHorizon,buildLake} from './worldHorizon.js'
import * as THREE from 'three'

const {sin,cos,hypot,PI} = Math, TAU=2*PI
const clamp = x => Math.min(1,Math.max(0,x))
const mul = (c,k) => c.clone().multiplyScalar(k)
const mix = (a,b,t) => a.clone().lerp(b,t)
const plus = ([x,y,z]:readonly number[],dx,dy,dz) => [x+dx,y+dy,z+dz]
const polar = (x,y,z,radius,angle,height=0) => [x+radius*cos(angle),y+height,z-radius*sin(angle)]
const ring=(x,y,z,radius,sides,rotation=0) => Array.from({length:sides},(_,i)=>
  polar(x,y,z,radius,rotation+i*TAU/sides))
function column(batch,[x,y,z],color,{height,base,top,sides=6,rotation=0}) {
  const bottom=ring(x,y,z,base,sides,rotation), cap=ring(x,y+height,z,top,sides,rotation)
  batch.band(bottom,cap,mul(color,.77),color)
  batch.cap(cap,[x,y+height,z],mul(color,1.08))
}
function beam(batch,start,end,width,height,color) {
  const dx=end[0]-start[0], dz=end[2]-start[2], k=.5*width/hypot(dx,dz), vx=dz*k, vz=-dx*k
  const base=[plus(start,-vx,-height/2,-vz),plus(end,-vx,-height/2,-vz),
    plus(end,vx,-height/2,vz),plus(start,vx,-height/2,vz)]
  const top=base.map(p=>plus(p,0,height,0))
  batch.band(base,top,mul(color,.75),color)
  batch.quad(...top,mul(color,1.07))
  batch.quad(...base.reverse(),mul(color,.56))
}

const turf=(x,z) => {
  const d=hypot(x,z)
  const w=clamp((d-2.4)*.58)
  return -.13+w*(.125+.13*sin(.84*x+.34*z)+.115*cos(1.7*z-.72*x)+.035*sin(3*x+z))
}
const pathX=z=>-.59*z-.48+.36*sin(1.64*z+.38)

function contactShadows(extent){
  // Baked contact shading for even the smallest leaves and cobbles.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,1024,1024)
  ctx.translate(512,512)
  ctx.scale(512/extent,512/extent)
  const smudge=ctx.createRadialGradient(0,0,0,0,0,1)
  smudge.addColorStop(0,'#000')
  smudge.addColorStop(.52,'rgba(0,0,0,.68)')
  smudge.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=smudge
  function ao(x,z,rx,rz,k=.51) {
    ctx.save()
    ctx.translate(x,z)
    ctx.scale(rx,rz)
    ctx.globalAlpha=k
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  return {canvas,ao}
}

function faceColors(){
  // Swatches are immutable. Mix and scale a copy when varying a face.
  const swatches=new Map()
  function paint(hex,factor=1){
    if(!swatches.has(hex))swatches.set(hex,new THREE.Color(hex))
    const color=swatches.get(hex)
    return factor===1?color:color.clone().multiplyScalar(factor)
  }
  return paint
}

// One procedural, seeded mesh per material. Coordinates are in metres, Y up.
// Each construction step consumes the same stream, including distant trees.
export function makeWorld(scene) {
  const group = new THREE.Group()
  group.name = 'Polana'
  scene.add(group)
  const rnd = lcg(227)
  const rand = (a,b) => a+(b-a)*rnd()
  const pick = a => a[Math.floor(rnd()*a.length)]
  const extent=11
  const batches=worldBatches(group,extent,rand)
  const {canvas,ao}=contactShadows(extent)
  const site={...batches,clamp,rnd,rand,pick,paint:faceColors(),mul,mix,plus,polar,ring,column,beam,turf,pathX,ao}
  const coast=buildGround(site)
  const woodland=buildWoodland(site)
  buildPath(site,woodland)
  const lamps=buildFence(site,woodland)
  buildMeadow(site,woodland)
  buildHorizon(site,woodland)
  buildLake(site,coast)
  return finishWorld(group,batches,canvas,lamps)
}
