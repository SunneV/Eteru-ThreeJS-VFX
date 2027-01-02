import {pair} from './swept.js'

// The carrier adjusts the incidence of a pair of launch foils one vane
// at a time. Transform each center around the hinge on the aft crossmember.
function vanes(add,t,count){
  for(const s of pair)for(let i=0;i<count;i++){
    const u=i/(count-1),stroke=Math.sin(1.38*t-2.8*u)
    const length=2.537-.816*u
    const tilt=.095+.179*stroke,yaw=-s*(.093+.084*u+.042*stroke)
    const half=.5*length,reach=half*Math.cos(tilt)
    const x=-1.944+.478*u,z=s*(2.623+1.037*u)
    add(x+reach*Math.cos(yaw),.049+half*Math.sin(tilt),z-reach*Math.sin(yaw),
      length,.109,.167,tilt,yaw,-s*(.139+.237*stroke))
  }
}

// Two independently driven magnetic shoes surround the accelerator. Yaw
// places the shoe across the bore, while tilt rolls it around the gun axis.
function induction(add,t,count){
  const step=Math.PI*2/count,r=.486,length=1.81*r*Math.tan(.5*step)
  for(const s of pair)for(let i=0;i<count;i++){
    const a=step*i+t*(s>0?1.287:-.87)
    add(s>0?4.423:3.706,r*Math.cos(a),r*Math.sin(a),length,
      i%3?.117:.177,i===0?.406:.278,a,Math.PI*.5)
  }
}

// [animate, high-detail samples, low-detail samples, mirrored instances]
export const capitalMechanisms={
  eclipse:[vanes,5,3,2],
  rampart:[induction,16,10,2]
}
