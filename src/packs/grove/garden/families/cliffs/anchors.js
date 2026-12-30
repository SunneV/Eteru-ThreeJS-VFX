// Sample the same diagonal used to triangulate the cliff face. The root
// turns at the lip and follows intersecting faults into a recessed seam.
const mix=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x))
function skin(rock,u,v,relief){
  const n=rock.facets.length
  const i=Math.floor(u),j=Math.min(4,Math.floor(v))
  const a=rock.facets[(i%n+n)%n],b=rock.facets[((i+1)%n+n)%n]
  const x=u-i,y=v-j
  const point=a[j].map((p,k)=>x>y
    ?p*(1-x)+b[j][k]*(x-y)+b[j+1][k]*y
    :p*(1-y)+a[j+1][k]*(y-x)+b[j+1][k]*x)
  const dx=point[0]-rock.hub[0],dz=point[2]-rock.hub[2]
  const distance=Math.max(.001,Math.hypot(dx,dz))
  point[0]+=dx*relief/distance
  point[2]+=dz*relief/distance
  return point
}
function root(g,path,profile,r){
  const sizes=profile.map(v=>r*v)
  g.branch(path,sizes[0],sizes.at(-1),{bark:'root',flex:0,fixed:true,profile:sizes})
}

export function anchors(g,rock,base,r){
  const starts=[-2.94,-1.92,-.31,.84,2.52,3.98,5.63,7.19,8.33,10.36]
  for(const [i,angle] of starts.entries()){
    const u=angle+g.spread(.31),sign=i%2?-1:1
    const width=r*g.between(.32,.54)*(i%3===0?1.32:.93)
    const warp=sign*g.between(.32,.69)
    const lip=skin(rock,u,5,.008)
    lip[1]+=.31*width
    const collar=mix(base,lip,.53)
    collar[1]+=.031
    collar[2]+=sign*.084
    const knee=skin(rock,u+.26*warp,4.59,width*.22)
    const heel=skin(rock,u+.91*warp,4.03,width*.17)
    const joint=skin(rock,u+1.23*warp,3.57,width*.21)
    const hook=skin(rock,u+.71*warp,3.06,width*.11)
    const end=skin(rock,u+.36*warp,2.73,-.125)
    const long=i%3!==1
    const path=[base,collar,lip,knee,heel,joint,hook,end]
    if(!long)path.splice(6,2,skin(rock,u+1.79*warp,3.16,-.084))
    root(g,path,long?[1.24,1.05,.86,.65,.59,.40,.22,.07]:[.97,.91,.65,.59,.38,.26,.061],width)
    const fork=skin(rock,u-.31*warp,4.08,.018)
    const arm=skin(rock,u-.71*warp,3.74,.013)
    const tip=skin(rock,u-1.11*warp,3.38,-.095)
    root(g,[knee,fork,arm,tip],[.41,.31,.21,.038],width)
    if(i%2===0){
      const cross=skin(rock,u+1.42*warp,4.37,.024)
      const sink=skin(rock,u+1.96*warp,4.16,-.079)
      root(g,[heel,cross,sink],[.22,.13,.026],width)
      const tuft=skin(rock,u-1.16*warp,4.18,-.012)
      const tint=g.pick(['#729636','#55753f','#749549'])
      g.cloud(tuft,[width*1.14,width*.56,width*.82],{color:tint,shade:-.08,density:.61,flex:0,
        fixed:true,openCore:true,turn:u})
      const loop=skin(rock,u-.93*warp,3.91,.068)
      const end=skin(rock,u-.41*warp,3.45,.09)
      g.spray([tuft,loop,end],width*.92,{form:'vine',color:tint,fixed:true,count:8})
    }
  }
}
