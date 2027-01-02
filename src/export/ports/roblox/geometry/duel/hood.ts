import {tau,smooth,mix} from './surface.js'

const {sin,cos}=Math
const black=[.008,.006,.014],glass=[.016,.018,.024],ivory=[1.05,1.06,1.15],lilac=[.62,.16,1.7]

// Invert headed(), then undo the shear around the mage's waist.
// Keep eye slits attached to the face in its own frame even in side views.
export function hood(m,u,tier,{violet,cloth,line}){
  const ca=cos(u.uHead.x),sa=sin(u.uHead.x),cb=cos(u.uHead.y),sb=sin(u.uHead.y)
  function head(x,y,z,c,l=1){
    const Y=2.56+1.46*(y*cb-z*sb),Z=y*sb+z*cb
    m.put(1.46*(x*ca+Z*sa)+u.uSway*(Y-1.2),Y,1.46*(Z*ca-x*sa)+u.uLean*(Y-1.5),c,l)
  }
  m.mark('hood')
  const n=[10,12,16,24][tier],at=m.count,t=u.uT
  const rows=4
  m.band(rows,n)
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const a=tau*i/n,x=cos(a),y=sin(a),lit=.8+.42*y-.18*x
    if(j<2){
      const size=j?1.12:1,Y=.185+size*.22*y
      const taper=1+.85*smooth(.02,.32,Y-.185)+.25*smooth(-.05,-.25,Y-.185)
      head(.181*size*x/taper,Y,.245+.03*y-.03*x*x+j*.012,j?line:black,j?.33+.17*u.uPower:.6)
    }else{
      const k=j===rows-1?.68:1,Y=.24+.392*k*y
      head(.272*k*x/(1+.55*smooth(.22,.62,Y)),Y,j===rows-1?-.224:.042,cloth,lit)
    }
  }
  m.fan(m.count,at+n*(rows-1),n,true)
  head(0,.50,-.56,cloth,.52)
  m.fan(m.count,at,n)
  head(0,.200,.247,black)
  m.mark('eyes')
  for(const e of [-1,1]){
    const x=e*.078,light=(.85+.15*sin(t*23+e))*(.8+.6*u.uPower)
    m.jewel()
    head(x,.212,.244,line)
    head(x-.055,.212-e*.020,.26,line,light)
    head(x,.234,.26,violet?lilac:ivory,light)
    head(x+.055,.212+e*.020,.26,line,light)
    head(x,.190,.26,violet?lilac:ivory,light)
    head(x,.212,.274,ivory,2)
  }
  m.mark('crown')
  if(violet){
    const sides=[4,5,7,9][tier],steps=[1,2,3,4][tier]
    const profile=[[.17,.42,.03,.070],[.40,.60,-.03,.055],[.49,.92,.02,.033],[.34,1.34,.20,.002]]
    for(const e of [-1,1]){
      m.band(steps*3,sides)
      for(let j=0;j<steps*3;j++){
        const k=Math.floor(j/steps),v=j/steps-k
        const [x,y,z,r]=profile[k].map((p,d)=>mix(p,profile[k+1][d],v))
        for(let i=0;i<sides;i++){
          const a=tau*i/sides,w=r+.004*sin(y*95)
          head(e*(x+cos(a)*w),y,z+sin(a)*w,
            i===0&&j%steps===0?line:cloth,i===0?.34+.18*u.uPower:1+.64*sin(a))
        }
      }
      m.fan(m.count,m.count-sides,sides)
      head(e*.34,1.34,.20,line,.76)
    }
    return
  }
  for(let i=-6;i<=6;i++){
    const odd=Math.abs(i)%2,a=i*tau/13-t*.22
    const radius=.83+.10*odd+.03*sin(t*2+i*2.4)+.10*u.uPower
    const d=.135+.10*odd,z=-.34+.05*sin(i*4.1+t*1.3)
    const shard=(x,y,h,c,l)=>head(sin(a)*(radius+y)+x*cos(a),.30+cos(a)*(radius+y)-x*sin(a),z+h,c,l)
    if(tier===0){
      const p=m.count
      m.fan(p,p+1,3)
      m.faces?.push(p+1,p+3,p+2)
      shard(0,d,0,line,.66)
      shard(.055,0,.032,glass,1)
      shard(0,-d,0,line,.24)
      shard(-.055,0,.032,black,1)
    }else{
      m.jewel()
      shard(0,d,0,line,.84)
      shard(.055,0,0,glass,1)
      shard(0,0,-.032,line,.20)
      shard(-.055,0,0,glass,1)
      shard(0,0,.032,line,.06)
      shard(0,-d,0,line,.24)
    }
  }
}