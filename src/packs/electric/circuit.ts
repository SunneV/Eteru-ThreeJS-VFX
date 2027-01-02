import {chain,contactsFor,variantId} from './catalog.js'

const {sin,cos,PI}=Math,tau=2*PI
export const ring=(angle,d,y)=>[cos(angle)*d,y,sin(angle)*d]
export const center=[0,2.65,0]
export function circuit(k){
  const paths=[],poles=[],hits=contactsFor(k)
  function path(a,b,{from=0,to=0,off=1,width:w=1,mode:m=0,index:i=0,total:n=1}={}){
    paths.push({a,b,from,to,off,w,m,i,n})
  }
  function pole(p,size,on=0,off=1){poles.push({p,size,on,off})}
  const up=[0,5.87,0],low=[0,.17,0]
  if(k===variantId.summit||k===variantId.skyStrike||k===variantId.barrage){
    hits.forEach(({point,at},i)=>{
      const x=point[0]+(k===variantId.skyStrike?.78:.48*sin(i*9.34))
      const a=[x,5.94,-.34]
      const life=k===variantId.barrage?.175:k===variantId.summit?.225:.39
      path(a,point,{from:at-(k===variantId.barrage?.115:k===variantId.summit?.123:.20),to:at,off:at+life,width:1.35})
      pole(a,k===variantId.barrage?.41:.66,Math.max(0,at-.25),at+life)
    })
  }
  if(k===variantId.vertical||k===variantId.horizontal||k===variantId.ionBeam||k===variantId.contactSpark){
    const x=k===variantId.contactSpark?.67:3.57
    const a=k===variantId.vertical?up:[-x,k===variantId.contactSpark?2.4:2.52,0],b=k===variantId.vertical?low:[x,a[1],0]
    const beam=k===variantId.ionBeam
    pole(a,beam?.65:.27);pole(b,.23)
    path(a,b,{from:beam?.39:k===variantId.contactSpark?.16:0,to:beam?.55:k===variantId.contactSpark?.32:0,off:k===variantId.contactSpark?.81:beam?.86:1,width:beam?1.54:1})
    if(beam)for(let i=0;i<3;i++)path(a,b,{from:.42,to:.55,off:.81,width:.62,mode:8,index:i,total:3})
  }
  if(k===variantId.upwardLeader||k===variantId.fivePronged){
    const top=[.17,3.54,.18]
    const pivot=k===variantId.upwardLeader?[.12,2.32,0]:top
    path(k===variantId.upwardLeader?low:up,pivot,{from:.18,to:k===variantId.upwardLeader?.36:.31,off:.83,width:1.27})
    for(let i=0;i<(k===variantId.upwardLeader?3:5);i++){
      const point=k===variantId.upwardLeader?[(i-1)*2.6,5.78-.33*i,sin(i*3.94)]:hits[i].point
      const end=k===variantId.upwardLeader?.59+.027*i:hits[i].at
      path(pivot,point,{from:k===variantId.upwardLeader?.36:.31,to:end,off:.83,width:.88})
      if(k===variantId.upwardLeader)pole(point,.37,end-.04,.88)
    }
    pole(k===variantId.upwardLeader?low:up,.44,0,.81)
  }
  if(k===variantId.helix){
    pole(low,.39);pole(up,.39)
    for(let i=0;i<2;i++)path(low,up,{from:0,to:0,off:1,width:.95,mode:1,index:i,total:2})
  }
  if(k===variantId.chain){
    chain.forEach((v,i)=>{
      pole(v,.4,i===0?0:.14+i*.13,.96)
      if(i)path(chain[i-1],v,{from:.22+.13*(i-1),to:hits[i-1].at,off:.94,width:.98})
    })
  }
  if(k===variantId.tesla){
    const cap=[0,3.52,0]
    pole(cap,.83)
    for(let i=0;i<7;i++)path(cap,ring(i*tau/7,3.31,2.39+2.06*sin(i*1.41)),{from:0,to:0,off:1,width:.83,mode:0,index:i,total:7})
    path(low,cap,{from:0,to:0,off:1,width:.49,mode:9})
  }
  if(k===variantId.overload){
    pole(center,.97,0,.8)
    for(let i=0;i<6;i++){
      const a=tau*i/6
      const p=[2.6*cos(a),2.65+2.42*sin(a),.9*cos(i*4.32)]
      pole(p,.32,0,.72)
      path(p,center,{from:.17+i*.017,to:.43,off:.65,width:.6})
    }
    for(let i=0;i<13;i++){
      const a=tau*i/13
      path(center,[4.11*cos(a),2.65+2.48*sin(a),1.81*sin(i*4.65)],{from:.54,to:.63,off:.94,width:.91})
    }
  }
  if(k===variantId.ballLightning){
    pole(center,.72)
    for(let i=0;i<8;i++)path(center,center,{from:0,to:0,off:1,width:.67,mode:2,index:i,total:8})
    for(let i=0;i<4;i++)path(center,ring(i*tau/4,3.11,2.52+1.68*cos(i*3.1)),{from:0,to:0,off:1,width:.54,mode:0,index:i,total:4})
  }
  if(k===variantId.aura)for(let i=0;i<7;i++)path(low,up,{from:0,to:0,off:1,width:.74,mode:3,index:i,total:7})
  if(k===variantId.lichtenberg){
    pole(low,.73,.01,.68)
    for(let i=0;i<10;i++)path(low,ring(i*tau/10,3.5+.81*sin(i*2.7),.12),{from:.17,to:.54+.08*sin(i),off:.98,width:.67,mode:0,index:i,total:10})
  }
  if(k===variantId.cage){
    for(let i=0;i<8;i++)path(ring(i*tau/8,2.38,.29),ring(i*tau/8,2.38,4.76),{from:0,to:0,off:1,width:.57})
    for(let i=0;i<2;i++)path([0,i?.29:4.76,0],center,{from:0,to:0,off:1,width:.81,mode:4,index:i,total:2})
  }
  if(k===variantId.ladder)path(low,up,{from:0,to:0,off:1,width:1.22,mode:5})
  if(k===variantId.pulse){
    pole([0,.44,0],.72,0,.65)
    for(let i=0;i<3;i++)path(low,up,{from:.36,to:.36,off:.96,width:.83,mode:6,index:i,total:3})
  }
  if(k===variantId.cyclone)for(let i=0;i<4;i++)path(low,up,{from:0,to:0,off:1,width:.72,mode:7,index:i,total:4})
  return {paths,poles,hits}
}
