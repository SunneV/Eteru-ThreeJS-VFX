export const tau=Math.PI*2
export const turn=2.39996323
export const out=([x,y,z]:readonly number[],a,r,h=0,side=0)=>[
  x+r*Math.cos(a)-side*Math.sin(a),y+h,z+r*Math.sin(a)+side*Math.cos(a)
]
export const polar=(a,r,h)=>out([0,0,0],a,r,h)
export const mix=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x))
export function wood(g,path,profile,options={}){
  g.branch(path,profile[0],profile.at(-1),{profile,...options})
}

export const styles={
  heartOak:{arms:7,span:21,fork:18,h:44,r:7.9,twist:.93,heart:true},
  skyOak:{arms:6,span:15,fork:25,h:56,r:6.7,twist:.56,spire:true},
  tideOak:{arms:6,span:23,fork:11,h:30,r:8.2,twist:-1.17,wave:true},
  goldOak:{arms:8,span:24,fork:16,h:39,r:8.3,twist:-.89,heart:true,aurora:true},
  moonOak:{arms:6,span:18,fork:21,h:45,r:7.3,twist:.65,gate:true},
  stormOak:{arms:6,span:20,fork:17,h:38,r:7.3,twist:.47,storm:true},
  veilOak:{arms:7,span:24,fork:19,h:38,r:7.4,twist:1.04,draped:true},
  emberOak:{arms:7,span:19,fork:21,h:48,r:7.1,twist:1.46,heart:true,helix:true}
}
