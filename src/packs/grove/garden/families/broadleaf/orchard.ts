import {ink,tangent,tau} from '../../mesh/geometry.js'

// Coordinates run from the stem cavity to the spent flower. Keeping the
// shoulder and the neck on one surface avoids a hard seam on the pear.
const contours={
  pear:[[0,0],[-.08,.24],[.14,.36],[.48,.44],[.91,.56],[1.29,.79],[1.71,.97],[2.12,.95],[2.4,.74],[2.56,.38],[2.49,0]],
  apple:[[0,0],[-.23,.29],[-.28,.58],[-.16,.83],[.11,1],[.46,1.04],[.84,.96],[1.18,.82],[1.42,.61],[1.51,.34],[1.36,0]],
  plum:[[0,0],[.015,.28],[.15,.59],[.37,.81],[.66,.94],[1,.99],[1.31,.91],[1.58,.78],[1.79,.55],[1.93,.27],[2,0]]
}
const blush=ink('#ef962c'),yellow=ink('#d6d255'),wax=ink('#fb9542'),russet=ink('#804724')
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

function calyx(out,base,axis,side,size,a){
  for(let i=0;i<5;i++){
    const ray=side.clone().applyAxisAngle(axis,i*tau/5)
    const cross=axis.clone().cross(ray)
    const tip=base.clone().addScaledVector(axis,.20*size).addScaledVector(ray,.22*size)
    for(const d of [-1,1,0]){
      const p=d===0?tip:base.clone().addScaledVector(cross,d*.098*size)
      const k=out.point(p,axis,.5*d+.5,d===0?1:0,0,-.08,a.weight,0,russet,a.rig)
      if(d===0)out.triangle(k-2,k-1,k)
    }
  }
}

export function orchardFruit(out,at,axis,a,rgb,lod,random){
  const {style,radius:r,weight,rig}=a
  const plum=style==='plum',pear=style==='pear'
  const rows=contours[style],sides=[18,10,6,5][lod],stacks=[10,8,5,4][lod]
  const basis=tangent(axis).applyAxisAngle(axis,random()*tau)
  const hue=pear?yellow:plum?wax:blush
  const tilt=(random()-.5)*(pear?.28:.12)
  const height=(pear?.96:.92)+random()*.15
  let base
  for(let i=0;i<=stacks;i++){
    const t=i/stacks,k=Math.round(t*(rows.length-1))
    const [rise,girth]=rows[k],prev=rows[Math.max(0,k-1)],next=rows[Math.min(rows.length-1,k+1)]
    base=at.clone().addScaledVector(axis,r*rise*height).addScaledVector(basis,r*tilt*t*t)
    if(!girth){
      const normal=axis.clone().multiplyScalar(i?1:-1)
      const k=out.point(base,normal,.5,t,0,-.17,weight,.09,mix(rgb,russet,.45),rig)
      if(i)for(let j=0;j<sides;j++)out.triangle(k-j-2,k-j-1,k)
      continue
    }
    for(let j=0;j<=sides;j++){
      const u=j/sides,angle=u*tau
      const ray=basis.clone().applyAxisAngle(axis,angle)
      const n=ray.clone().multiplyScalar(next[0]-prev[0]).addScaledVector(axis,prev[1]-next[1]).normalize()
      const lobe=plum?-.08*Math.cos(angle*.5)**24:(.045-.024*Math.sin(t*Math.PI))*Math.cos(angle*5)
      const p=base.clone().addScaledVector(ray,r*girth*(1+lobe)).addScaledVector(axis,r*girth*lobe*.56)
      const streak=.5+.5*Math.sin(7*angle+.8*t)
      const fleck=(pear?.26:plum?.12:.27)*(.51+.49*Math.cos(angle))*(.56+.44*streak)
      const color=mix(rgb,hue,plum?fleck+.39*(1-t)**2:fleck)
      const shade=.16+.073*streak-.25*t+.82*lobe+(plum?.12:0)
      const id=out.point(p,n,u,t,0,shade,weight,.22*Math.max(0,n.y),color,rig)
      if(i===1&&j)out.triangle(id-j-1,id-1,id)
      else if(i&&j)out.stitch(id,sides+1)
    }
  }
  if(!plum&&!lod)calyx(out,base,axis,basis,r,a)
}

const pollen=ink('#fcb039'),sakura=ink('#c13c69'),lime=ink('#c98b2a')
const tips=[-1,-.54,-.22,0,.22,.54,1]

function filament(out,at,axis,ray,size,a){
  const cross=axis.clone().cross(ray)
  for(let j=0;j<4;j++){
    const h=[0,.24,.28,.32][j]
    const extent=[.019,.011,.061,.037][j]
    const center=at.clone().addScaledVector(axis,h*size).addScaledVector(ray,h*size*.86)
    for(const d of [-1,1]){
      const p=center.clone().addScaledVector(cross,d*size*extent)
      const id=out.point(p,axis,.5*d+.5,j/3,2,.08,a.weight,.11,pollen,a.rig)
      if(j&&d>0)out.stitch(id,2)
    }
  }
}

export function orchardFlower(out,at,axis,a,rgb,lod,random){
  const {radius,weight,rig}=a
  const cherry=a.style==='sakura',heart=cherry?sakura:lime
  const basis=tangent(axis).applyAxisAngle(axis,tau*random())
  const edges=lod>1?[-1,1]:!cherry||lod?[-1,0,1]:tips
  const steps=[4,3,2,2][lod]
  for(let i=0;i<5;i++){
    const ray=basis.clone().applyAxisAngle(axis,tau*i/5+.12*(random()-.5))
    const cross=axis.clone().cross(ray)
    const len=radius*(.87+.22*random()),lift=.16+.34*random()
    const tilt=(random()-.5)*.51
    for(let j=0;j<=steps;j++){
      const t=j/steps,lobe=Math.sin(t*2.52)
      const half=len*(.05+(cherry?.49:.46)*lobe)
      const center=at.clone().addScaledVector(ray,len*t).addScaledVector(axis,len*t*t*lift)
      for(const d of edges){
        const notch=cherry&&d===0?.14:0
        const rim=.16*d*d+notch
        const p=center.clone().addScaledVector(cross,d*half)
          .addScaledVector(ray,-len*rim*t**3)
          .addScaledVector(axis,half*d*(d*.38+tilt))
        const n=axis.clone().addScaledVector(ray,-2*lift*t).addScaledVector(cross,-.57*d-tilt).normalize()
        const color=j===0?heart:mix(heart,rgb,Math.min(1,t*1.83+.14*Math.abs(d)))
        const id=out.point(p,n,.5*d+.5,t,2,.13*t+(cherry?-.14:.27),weight,.16,color,rig)
        if(j&&d>-1)out.stitch(id,edges.length)
      }
    }
    if(!lod)filament(out,at,axis,ray,len,a)
  }
}
