import {tau,vec,unit,plus,cross,clamp,smooth} from './surface.js'

const {cos,sin}=Math
const black=[.016,.017,.022],pale=[.30,.24,.42],white=[1.05,1.06,1.13]
export function arms(m,u,tier,{violet,cloth,line}){
  const n=[4,5,7,10][tier],bone=violet?pale:black
  const shoulder=[u.uSway*1.13,0,u.uLean*.8]
  for(let i=0;i<2;i++){
    const e=i?1:-1
    const S=plus(shoulder,[e*.34,2.33,0]),E=plus(shoulder,vec(u.uElbow[i]))
    const H=plus(shoulder,vec(u.uHand[i])),C=plus(shoulder,vec(u.uCuff[i]))
    const forearm=unit(plus(H,E,-1)),W=plus(H,forearm,-.10)
    const F=vec(u.uPalm[i]),R=unit(cross(F,[0,1,.01-.6*F[1]])),U=cross(R,F)
    const lateral=unit(cross(forearm,[0,1,.01-.6*forearm[1]])),up=cross(forearm,lateral)
    const point=(p,c,l=1,a=1)=>m.put(p[0],p[1],p[2],c,l,a)
    m.mark('arm'+i)
    const rings:[number[],number][]=[[S,.135],[E,.110],[W,.15]]
    if(tier)rings.splice(2,0,[plus(W,forearm,-.085),.147])
    m.band(rings.length,n)
    for(const [p,r] of rings)for(let k=0;k<n;k++){
      const a=tau*k/n,hem=r===.15
      point(plus(plus(p,lateral,cos(a)*r),up,sin(a)*r),hem?line:cloth,hem?.44+.18*u.uPower:.78+.43*sin(a))
    }
    const cuff=m.count-n
    m.fan(m.count,cuff,n)
    m.mark('wrist'+i)
    point(H,bone)
    // The hem hangs from the forearm. The solver already supplies the tip.
    if(tier){
      m.fan(m.count,cuff,n,true)
      point(C,cloth,.52)
    }else{
      m.faces?.push(cuff,cuff+1,m.count,cuff+1,cuff+2,m.count)
      point(C,cloth,.52)
    }
    // Claws use the same local palm frame and grip response as map().
    if(tier>=1){
      const fingers=tier===1?[0,3,4]:[0,1,2,3,4]
      for(const j of fingers){
        const t=j-1.5,thumb=j===4,g=.12+clamp(u.uGrip[i]+.13*sin(u.uT*2.3+j*1.1+e)-.12)
        const a=plus(plus(H,R,thumb?-e*.058:t*.041),F,thumb?-.01:.055)
        const b=plus(plus(plus(a,F,.125),R,thumb?-e*.105:t*.046*g),U,.036)
        const c=plus(plus(plus(b,F,(.175-.022*Math.abs(t))*(.50+.50*g)),R,t*.022*g),U,-(.115-.070*g))
        const s=tier===1?2:3
        m.band(2,s,s>2)
        for(const [p,r] of [[a,.0185],[b,.014]] as const)for(let k=0;k<s;k++){
          const angle=tau*k/s
          point(plus(plus(p,R,r*cos(angle)),U,r*sin(angle)),bone,.65+.55*Number(k===0))
        }
        if(s===2)m.faces?.push(m.count-2,m.count-1,m.count)
        else m.fan(m.count,m.count-s,s)
        point(c,line,.8)
      }
    }
    const G=plus(H,F,.16),glow=u.uGlow[i],alpha=smooth(.018,.06,glow)
    m.mark('palm'+i)
    m.jewel()
    for(const [v,k] of [[F,-1],[R,1],[U,1.25],[R,-1],[U,-1.25],[F,1]]){
      point(plus(G,v,k*glow),v===F?white:line,v===F?1.5:.66+.25*u.uPower,alpha)
    }
  }
}
