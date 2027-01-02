import {tau} from './surface.js'

const {sin,cos,PI}=Math

function cog({panel},x,y,z,r,teeth,motion){
  for(let i=0;i<teeth;i++){
    const a=tau*i/teeth
    panel('metal',4,3,(u,v)=>{
      const t=a+u*tau/teeth,d=r*(.69+.22*v+(u>=.25&&u<=.75?.13:0)*v)
      return [x+cos(t)*d,y+sin(t)*d,z+.03*sin(PI*v)]
    },motion,.91)
    if(i%3===0)panel('metal',2,4,(u,v)=>{
      const w=(u-.5)*.16*r,d=r*(v*.73+.05)
      return [x+cos(a)*d-sin(a)*w,y+sin(a)*d+cos(a)*w,z+.05]
    },motion,.84)
  }
}

// The hour and minute hands share a spindle. On a time reversal they
// retrace the same dial on either side of the impact frame.
function clockFace({panel,ring,jewel},reverse){
  const z=reverse?.82:2.06,cy=2.55,radius=reverse?2.19:1.64
  for(const [w,r] of [[.11,1],[.043,.92],[.035,.74]])ring(radius*r,w,cy,PI/2,z)
  for(let i=0;i<60;i++){
    const major=i%5===0
    panel(major?'rune':'metal',2,2,(u,v)=>{
      const a=i*tau/60+(u-.5)*(major?.042:.014)
      const r=radius*(.91-v*(major?.158:.065))
      return [r*sin(a),cy+r*cos(a),z+.04]
    },0,major?1.52:1)
  }
  for(const hand of [0,1]){
    panel('metal',4,9,(u,v)=>{
      const a=hand?2.12:.17,w=(u-.5)*(.21+.11*hand)*sin(PI*v)
      const r=radius*(v*(hand?.76:1.04)-.17)
      return [r*sin(a)+w*cos(a),cy+r*cos(a)-w*sin(a),z+.12+.04*sin(PI*u)]
    },reverse?13:hand?1:2,1.52)
  }
  jewel(0,cy,z+.19,.18,.27,'ice',0,8)
}

export function slow(g){
  g.shell(2.42,2.4,2.55,'glass',.54)
  clockFace(g,false)
  cog(g,0,2.55,1.88,.94,18,1)
  cog(g,-1.34,2,1.81,.59,12,2)
  cog(g,1.53,3.12,1.76,.66,12,2)
  g.ring(1.71,.14,.15)
}

export function reverse(g){
  clockFace(g,true)
  for(const sign of [-1,1]){
    g.panel('glass',46,9,(u,v)=>{
      const a=sign*PI*u,d=2.04*v
      return [sin(a)*d,2.55+cos(a)*d,.54-.58*(1-v)]
    },13,1.31)
    for(let i=0;i<5;i++)g.panel(i%2?'glass':'silk',4,36,(u,v)=>{
      const a=sign*(v*PI*.78+.61),d=2.36+(i+.67*u)*.12*sin(PI*v)
      return [d*sin(a),2.55+d*cos(a),.28-.76*sin(v*PI)]
    },13,.71)
  }
  cog(g,0,2.55,-.17,1.3,24,2)
}

export function haste({panel,random,shell,jewel}){
  shell(2.18,2.18,2.56,'glass',.71)
  for(let i=0;i<22;i++){
    const a=i*2.39996,h=random(i),tilt=(h-.5)*1.84
    panel(i%3?'silk':'rune',3,32,(u,v)=>{
      const angle=a-v*(1.9+2.42*h),d=2.19+.44*h+.16*(u-.5)
      const sx=d*sin(angle),y=.15*(u-.5)*(1-v)
      return [sx*cos(tilt)-y*sin(tilt),2.55+sx*sin(tilt)+y*cos(tilt),d*cos(angle)]
    },12,.6)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<4;i++)panel('metal',2,15,(u,v)=>{
      const x=sign*(.09+v*1.11),y=3.62-i*.64-.65*v+(u-.5)*.21
      return [x,y,2.3-.17*v]
    },4,1.17)
  }
  jewel(0,4.82,0,.19,.31,'metal')
}
