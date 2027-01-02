import {forge,steel as s} from './dockForge.js'
import {portDetail} from './dockDetail.js'

function turntable(d){
  d.drum(s.void,0,-.146,0,3.33,.16,64)
  d.drum(s.gun,0,.014,0,2.52,.071,48,2.36)
  function belt(tint,r,w,y,h,u,v){
    const edge=(a,b)=>[Math.cos(a)*b,Math.sin(a)*b]
    d.plate(tint,y,h,edge(u,r),edge(u,r+w),edge(v,r+w),edge(v,r))
  }
  for(let i=0;i<56;i++){
    const a=i*Math.PI/28,b=a+Math.PI/28
    belt(i%7?s.iron:s.alloy,2.76,.54,.044,.05,a,b-.009)
    belt(i%7?s.blue:s.brass,2.46,.17,.035,.038,a,b-.005)
    if(i%7<4)belt(s.release,2.71,.035,.035,.026,a,b)
    belt(i%7===0?s.glass:s.alloy,3.18,.076,.055,.021,a,a+.012)
  }
  for(const z of [-1,1])for(let i=0;i<5;i++){
    const x=(i-2)*.49
    d.box(s.iron,x,.083,z*1.42,.39,.008,.53)
    d.box(s.alloy,x,.091,z*1.42,.26,.009,.038)
  }
}

// Fixed pitch guide lights, transfer rails and the same size doors in
// every berth give small craft and supercarriers a common scale.
function tracks(d,z,start,count){
  const length=count*1.72
  const x=start+length*.5
  d.box(s.void,x,-.062,z,length,.16,.47)
  d.box(s.alloy,x,.033,z+.202,length,.064,.05)
  d.box(s.gun,x,.033,z-.203,length,.064,.05)
  for(let i=0;i<count;i++){
    const a=start+i*1.72
    d.box(s.iron,a+.86,.026,z,1.52,.035,.33)
    d.box(s.chase,a+.95,.05,z,1.23,.02,.062)
    d.box(s.alloy,a+.09,.052,z,.09,.024,.31)
    d.lamp(s.chase,a+1.3,.091,z,.43)
  }
}

function bed(d){
  // A segmented keel leaves a clear channel between the vacuum rails.
  d.box(s.void,1.7,-.99,0,22.2,1.44,7.15)
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const x=-9.15+i*3.64,z=side
      d.plate(i%3===0?s.gun:s.iron,-.011,.32,[x,.025*z],[x+3.46,.025*z],
        [x+3.6,.18*z],[x+3.6,3.11*z],[x+3.44,3.37*z],[x+.22,3.37*z],[x,3.12*z])
      d.plate(s.iron,-.036,.32,[x+.22,3.82*z],[x+3.59,3.82*z],[x+3.59,6.51*z],
        [x+3.33,6.81*z],[x,6.81*z],[x,4.07*z])
      d.box(s.gun,x+1.8,-.52,5.25*z,3.52,.42,3.16)
      d.box(s.void,x+1.78,-.024,4.27*z,2.25,.04,.48)
      for(let j=0;j<8;j++)d.box(s.gun,x+.84+j*.27,.006,4.27*z,.119,.024,.38)
      d.box(s.alloy,x+1.9,-.009,6.29*z,3.19,.062,.047)
      d.box(s.warm,x+3.27,.064,6.29*z,.19,.051,.056)
    }
    tracks(d,side*3.56,-9.6,19)
    d.box(s.iron,6.74,-.61,side*3.56,32.68,1.04,.5)
    d.box(s.iron,5.3,-1.03,side*9.65,33.2,1.84,3.6)
    d.box(s.alloy,5.3,-.24,side*7.81,33.2,.51,.22)
    d.box(s.gun,7.26,-1.64,side*4.05,35.6,1.12,1.7)
    for(let i=0;i<8;i++){
      const x=-9.6+4.26*i
      d.box(s.gun,x,-.11,side*9.48,3.83,.24,2.63)
      d.beam(s.iron,[x-1.6,-1.39,side*3.65],[x+1.6,-.61,side*8.46],.62,.66)
      d.beam(s.alloy,[x-1.6,-1.01,side*3.65],[x+1.6,-.26,side*8.46],.14,.11)
      for(let j=0;j<3;j++)d.box(s.brass,x-1.35+.24*j,.02,side*8.65,.116,.03,.69)
      d.box(s.void,x,.04,side*10.4,3.21,.17,.29)
      d.box(s.ice,x-.47,.132,side*10.4,1.72,.026,.07)
      d.lamp(s.ice,x-.74,.16,side*10.4,.74)
    }
    // A cold outer runway with open water between the ribs.
    d.box(s.gun,21.5,-1.18,side*9.94,20.2,1.03,1.51)
    d.box(s.iron,25.5,-.35,side*9.94,12.12,.66,.56)
    tracks(d,side*9.94,19.5,7)
    for(let i=0;i<5;i++){
      const x=14.45+i*3.72
      d.beam(s.iron,[x,-1.2,side*10.6],[x-1.4,-3.11,0],.83,.79)
      d.beam(s.gun,[x,-.73,side*10.51],[x-1.4,-2.62,0],.85,.08)
      d.beam(s.alloy,[x,-.65,side*10.51],[x-1.4,-2.54,0],.085,.08)
      d.box(s.warm,x,-.55,side*9.08,.22,.21,.23)
      d.lamp(s.warm,x,-.44,side*9.08,.83)
    }
  }
  turntable(d)
}

// Rectangular stations in a twisting arch around the launch axis.
function arch(d,x,side,stop){
  function section(a,r,w,h){
    const b=x+2.52*Math.sin(a)-.61*Math.cos(a*2)
    const v=(dx,dr)=>[b+dx,(r+dr)*Math.sin(a)-.62,side*(r+dr)*Math.cos(a)]
    return [v(-w,-h),v(w,-h),v(w,h),v(-w,h)]
  }
  function sweep(tint,r,w,h,a,b){d.bridge(tint,section(a,r,w,h),section(b,r,w,h))}
  const count=Math.ceil(stop*8)
  for(let i=0;i<count;i++){
    const a=stop*i/count,b=stop*(i+1)/count
    sweep(s.iron,12.41,.57,.53,a,b)
    sweep(i%4?s.gun:s.alloy,11.74,.81,.21,a+.005,b-.004)
    sweep(s.void,11.48,.54,.075,a,b)
    sweep(i%4?s.ice:s.warm,11.37,.052,.042,a+.02,b-.019)
    sweep(s.gun,12.42,.84,.16,a+.011,b-.002)
    sweep(s.alloy,12.06,.96,.045,a+.022,b-.007)
    sweep(s.alloy,13.16,.85,.23,a,b-.01)
    sweep(s.gun,12.47,1.03,.96,a,a+.02)
    sweep(i%3?s.iron:s.brass,12.48,1.064,.59,a+.002,a+.009)
    sweep(s.glass,12.49,.89,.036,a+.043,b-.037)
    if(i%2===0){
      const p=section(a+.04,11.27,0,0)[0]
      d.lamp(i%4?s.ice:s.warm,...p,1.71)
    }
  }
  const [a,y,z]=section(stop,12.3,0,0)[0]
  d.box(s.gun,a,y,z,1.85,.94,1.45)
  d.box(s.beacon,a,y+.51,z,.45,.16,.37)
  d.lamp(s.beacon,a,y+.63,z,1.52)
}

export function port(){
  const d=forge()
  bed(d)
  portDetail(d)
  // The slot between the crowns stays open for a vertical dreadnought.
  for(const x of [-10.4,5.61,15.2,27.7])arch(d,x,-1,x>10?1.282:1.04)
  for(const x of [18.4,27.7])arch(d,x,1,x>24?1.18:.81)
  return d
}
