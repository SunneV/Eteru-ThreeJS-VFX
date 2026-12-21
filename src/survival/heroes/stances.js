// All poses are expressed in the actor's local aim frame. Weapon orientation
// drives the second hand on long hafts, even halfway through a dash.
export function signatureGrip({id,left,right},point,direction,twist){
  const r=right.position,l=left.position
  const {sin,cos,PI}=Math
  return ({cast:c,phase:t,guard,dash,hop,swing,recoil,ultimate})=>{
    const y=hop+.039*swing+.13*guard+.14*ultimate
    const z=.31-.11*recoil+.19*dash
    l.set(.365,.91+y+.12*c,z-.09)
    r.set(-.35-.07*dash,.87+y,z)
    if(id==='weaver'){
      // Lift the needles into a halo, then release with an open palm.
      r.set(-.39-.16*c,1.01+y+.54*c,z+.17*c)
      l.set(.39+.22*c,.922+y+.65*c,z)
      point(-.43+.64*c,.41+.64*c,.82-.56*c)
      twist(t*c*PI*2)
    }else if(id==='shinobi'){
      const spin=(t-.32)*PI*2.35
      r.set(-.42+.59*c*cos(spin),.864+y+.27*c,z+.424*c)
      l.set(.38-.42*c,.913+y+.21*c,z+.133*c)
      point(-.39+.72*c,.25-.41*c,.74+.26*c)
      twist(-.44+c*PI*1.76)
    }else if(id==='caller'){
      r.set(-.48+.172*c,.785+y+.49*c,z-.17*c)
      point(-.19-.11*c,.88+.16*c,.23-.1*c)
      l.copy(r).addScaledVector(direction,.51)
    }else if(id==='binder'){
      r.set(-.366+.194*c,.794+y+.255*c,z+.36*c)
      point(-.49+.58*c,.79-.77*c,.22+.89*c)
      l.copy(r).addScaledVector(direction,.438)
      twist(.54*PI+.17*c)
    }else if(id==='duelist'){
      const cut=(t-.49)*PI
      r.set(-.388+.31*c+.43*c*sin(cut),.871+y+c*(.27+.54*sin(cut)),z+.37*c)
      point(-.4*(1-c)+c*sin(cut*1.65),.74*(1-c)+.96*sin(cut*2.1)*c,.41+.48*c)
      twist(-1.22+.84*c)
    }else if(id==='titan'||id==='breaker'){
      const heavy=id==='titan'
      const drop=1/(1+Math.exp(-(t-.44)*32))
      const slam=heavy?.58:.42
      r.set(-.415+.35*c,.795+y+c*(.58-.62*drop),z+.23*c)
      point((heavy?-.61:-.29)*(1-c),(.78-.18*dash)*(1-c)+c*(1-(1+slam)*drop),.21+.59*c*drop)
      l.copy(r).addScaledVector(direction,heavy?.33:-.19)
      if(!heavy){
        // Keep the focus palm high and clear of the armour. The last part
        // of the wind-up closes the grip around the sword's pommel.
        const open=1-Math.min(1,c*1.45)
        l.x+=(.478+.075*dash-l.x)*open
        l.y+=(1.04+y+.025*swing-l.y)*open
        l.z+=(.34+.09*guard-l.z)*open
      }
      twist(heavy?.12:.29-.29*c)
    }else if(id==='warden'){
      r.set(-.374+.37*c,.851+y+.26*c,z+.04+.812*c)
      l.set(.367-.147*c,1.007+y,z+.16*c)
      point(.16-.16*c,.069+.2*guard,1)
    }else if(id==='beekeeper'){
      const toss=(t-.56)*PI
      r.set(-.444-.27*c*sin(toss),.735+y+.434*c,z+.16*c)
      point(.66-.92*c,.74-.19*c,.144+.55*c)
      l.copy(r).addScaledVector(direction,.41)
      twist(.24+.54*c)
    }else if(id==='regent'){
      r.set(-.33-.34*c,1.02+y+.44*c,z+.22*c)
      l.set(.323+.39*c,1.02+y+.44*c,z+.22*c)
      point(.08-.83*c,.89-.5*c,.26)
      twist(-.7+1.35*c)
    }
  }
}
