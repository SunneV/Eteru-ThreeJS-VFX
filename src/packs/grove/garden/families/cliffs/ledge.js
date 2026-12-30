import {anchors} from './anchors.js'

// A broken lip in front of a stack of vertical joints. Roots and the rock
// mesh follow the very same edges. The seed can move the faces independently
// without pulling the tree off them. The +X side overlooks the drop.
const tau=Math.PI*2
const local=(x,z,a,r)=>[x+r*Math.cos(a),z+r*Math.sin(a)]
const strata=[[0,.29,-.53],[.18,.71,-.36],[.48,.88,-.14],[.76,1.08,-.13],[.93,1,.04],[1,.87,0]]

function column(g,x,z,rx,rz,top,foot,sides,phase){
  const facets=[]
  const lean=g.between(.61,1.14)
  const rim=g.between(-.15,.12)
  for(let i=0;i<sides;i++){
    const a=phase+tau*(i+g.spread(.16))/sides
    const radius=g.between(.85,1.12)
    const summit=top+.17*Math.sin(a+.73)+rim*Math.sin(3*a)+g.spread(.085)
    facets.push(strata.map(([h,w,k])=>{
      const ridge=w*radius+g.spread(.057)
      const [u,v]=local(0,0,a,ridge)
      return [x+rx*u+k*lean,foot+h*(summit-foot),z+rz*v+k*rim]
    }))
  }
  return {facets,hub:[x,top+.095,z],base:[x-lean*.53,foot,z],shade:g.spread(.15)}
}

export function ledge(g,h){
  const top=column(g,-1.16,0,1.42,1.41,h,.11,15,0)
  const rocks=[top]
  for(let i=0;i<8;i++){
    const a=(i/7-.5)*3.04+Math.PI
    const [x,z]=local(-1.32,0,a,g.between(.94,1.26))
    const b=1-Math.abs(i-3.5)/4
    rocks.push(column(g,x,z,g.between(.56,.91),g.between(.57,.84),
      h-.52+.61*b+g.spread(.49),g.between(.04,.71),6+i%3,.29*i))
  }
  for(const sign of [-1,1]){
    rocks.push(column(g,-.71,sign*1.23,.52,.57,h-g.between(.94,1.63),g.between(.11,.69),7,1))
  }
  // A second fault breaks the pillared outline on the shaded side.
  for(let i=0;i<6;i++){
    const a=1.84+i*.54
    const [x,z]=local(-1.32,0,a,g.between(1.43,1.94))
    rocks.push(column(g,x,z,g.between(.32,.68),g.between(.33,.63),h-g.between(.63,1.78),
      g.between(.08,.47),6,.64*i))
  }
  if(g.refined){
    // A fallen flake and two lower steps break the cliff face. Index zero
    // stays the load-bearing block for both the roots and the camera.
    const facing=g.spread(.22)
    for(const sign of [-1,1]){
      const shelf=column(g,-.91+sign*.16,sign*1.28,.82,.71,
        h*(.61+sign*facing),g.between(.03,.216),8,sign*.77)
      rocks.push(shelf)
    }
    const ledge=rocks[9].facets[2][4]
    rocks.push(column(g,ledge[0]-.21,ledge[2],.63,.69,ledge[1]-.08,.09,7,.55))
  }
  const at=[-.49,h,.0]
  g.mount({rocks,at})
  return {at,top,rocks}
}

const mix=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x))
export function hold(g,{at,top},base,r){
  if(g.refined)return anchors(g,top,base,r)
  const {facets}=top
  for(let i=0;i<12;i++){
    const side=(i*2+12)%15
    const arc=facets[side],next=facets[(side+1)%15]
    const path=[base]
    const reach=2+i%3
    const between=g.between(.04,.43)
    const width=r*g.between(.32,.68)
    const edge=mix(arc[5],next[5],between)
    const p=mix(at,edge,.54)
    p[1]+=.14
    path.push(p)
    for(let j=5;j>=5-reach;j--){
      const v=mix(arc[j],next[j],between+g.spread(.10))
      const inner=j===5-reach
      const lift=inner?-.19:-.005
      v[1]+=j===5?.06:0
      v[0]+=(v[0]+1.16)*lift
      v[2]+=v[2]*lift
      if(j<5){
        const prev=path.at(-1),q=mix(prev,v,.49)
        q[2]+=g.spread(.078)
        q[0]+=g.spread(.059)
        path.push(q)
      }
      path.push(v)
    }
    const from=path[4],tip=mix(next[3],next[2],.57)
    const fork=mix(from,next[3],.51)
    fork[1]-=.098
    g.branch(path,width,.016,{bark:'root',flex:0})
    g.branch([from,fork,tip],width*.47,.009,{bark:'root',flex:0})
  }
}

export function verge(g,{rocks}){
  for(const [i,rock] of rocks.entries()){
    if(i===0||i>11&&(!g.refined||i<17))continue
    const p=rock.facets[1][5],size=g.between(.16,.33)
    if(g.refined&&i%2===0){
      const lip=rock.facets[2][5],fall=rock.facets[2][4]
      const anchor=mix(p,lip,.55)
      const side=mix(fall,rock.facets[2][3],.48)
      side[2]+=Math.sign(side[2])*.083
      g.spray([anchor,lip,fall,side],size*.74,
        {form:'vine',color:'#759448',flex:.21,fixed:true,count:11})
      g.cloud(lip,[size,size*.37,size*.73],
        {shade:-.19,color:'#55773b',openCore:true,flex:.05,fixed:true,density:.61})
    }
    const color=g.pick(['#4d7722','#6c932b','#9dbd36','#49662a'])
    g.cloud(p,[size*1.35,size*.57,size],{shade:-.12,color,flex:.05,fixed:true,density:.64})
    for(let j=0;j<4;j++){
      const a=i*1.48+2.39*j,w=g.between(.17,.33)
      const dir=[Math.cos(a),g.between(.31,1.09),Math.sin(a)]
      const q=p.map((v,k)=>v+dir[k]*w*.51)
      const t=p.map((v,k)=>v+dir[k]*w)
      t[1]-=w*.36
      g.spray([p,q,t],w*.56,{form:'lance',color,flex:.29,fixed:true,count:5})
    }
    if(i%2!==0){
      const rockEdge=rock.facets.reduce((l,r)=>Math.abs(l[5][2])>Math.abs(r[5][2])?l:r)
      const start=rockEdge[5],q=rockEdge[4].slice(),end=rockEdge[3].slice()
      q[2]+=Math.sign(q[2])*.1
      end[2]+=Math.sign(q[2])*.16
      g.spray([start,q,end],.26,{form:'vine',color,flex:.36,fixed:true,count:13})
    }
  }
}
