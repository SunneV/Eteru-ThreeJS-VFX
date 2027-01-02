const {PI,cos,sin,pow,abs,max,floor}=Math,Tau=2*PI

function sweeps({flash,main,stroke},shape){
  const k=shape==='scoop'?-1:1,phi=shape==='arc'?-.42:shape==='bell'?.43:shape==='hook'?2.17:1.04
  const sweep=shape==='arc'?3.76:shape==='hook'?5.15:shape==='bell'?2.5:3.37
  const sweepPath=(f,j)=>{const a=phi+sweep*f,rx=(shape==='hook'?3.-1.9*f:3.14)+j*.16
    return [k*rx*cos(a),k*(1.85+j*.18)*sin(a)-.36*k,-1.13+2.55*f+.27*j]}
  stroke(f=>sweepPath(f,0),shape==='hook'?.43:.62,0,0,{segments:73,drift:-.28})
  for(const j of [1,-1,2])stroke(f=>sweepPath(f,j),j===1?.061:.028,1,.05*abs(j),{segments:62})
  flash(sweepPath(.68,0),.81,.36)
  if(main){
    for(let i=0;i<4;i++)stroke(t=>{
      const [x,y,z]=sweepPath(t,-1.7-i*.59)
      return [x+.18*sin(12*t+i),y+.24*cos(7*t+i),z-.48]
    },.051,i%2,.11+i*.05,{segments:53,drift:-.29,glint:.57})
  }
}

function slashes({burst,jitter,line},shape){
  const vertical=shape==='fall'||shape==='reed',sg=shape==='fall'?-1:1
  const a=vertical?[.35,-sg*2.39,-1.14]:[-3.73,-.25,-.68],b=vertical?[-.15,sg*2.75,.95]:[3.63,.37,.52]
  const w=shape==='line'?.058:shape==='dart'?.18:shape==='slice'?.34:.27
  line(a,b,w,0,0,vertical?0:-.16)
  for(let j=0;j<4;j++)line([a[0]+jitter()*.3,a[1]+jitter()*.47,a[2]+jitter()*.68],b,.025,1,.05*j,jitter()*.28)
  if(shape==='dart')burst([1.98,.25,.3],63,0,.4)
  if(shape==='fall')burst(b,72,2,.48)
}

function crosscuts({flash,stroke},shape){
  for(const s of [-1,1]){
    const a=shape==='fork'?[0,0,0]:[s*2.89,shape==='cross'?2.2:-1.6,-1]
    const b=[(shape==='cross'?-1:1)*s*2.6,shape==='cross'?-2.17:1.91,.7]
    stroke(t=>[a[0]+(b[0]-a[0])*t-s*sin(PI*t)*(shape==='twin'?2.27:.66),a[1]+(b[1]-a[1])*t,2*t-.86],.31,0,s===1?.19:0)
  }
  flash([0,.05,.31],1.7)
}

function seals({ellipse,line,polygon,radial},shape){
  const n=shape==='tri'?3:shape==='square'?4:shape==='polygon'?7:6
  polygon(n,2.27,.0,.12);polygon(n,2.01,.07,.042)
  if(shape==='seal'){
    ellipse(1.7,1.7,0,.061);polygon(3,1.35,.17,.13,0)
    radial(28,a=>line([1.84*cos(a),1.84*sin(a),0],[2.12*cos(a),2.12*sin(a),0],.024,1,.25))
  }
}

function shoal({stroke}){
  for(let i=0;i<6;i++)stroke(t=>[3.51*t-1.76,.45*sin(t*6.+i*.36)-1.04+i*.28,.84+.16*sin(PI*t)],.092,i%2,.019*i,{segments:51,drift:.068,glint:.59})
}

function box({line,radial}){
  for(let z of [-1.23,1.23])radial(4,(a,i)=>{
    const p=t=>[2.26*cos(t+.785),2.26*sin(t+.785),z]
    line(p(a),p(a+PI/2),.086,1,.05*i)
    if(z<0){const f=p(a);line(f,[f[0],f[1],-z],.126,0,.19)}
  })
}

function ground({burst,ellipse},shape){
  const N=shape==='floor'?2:shape==='pool'?6:shape==='roar'?4:5
  for(let i=0;i<N;i++){
    const f=i/N,R=shape==='invert'?2.76-f*2.43:shape==='pool'?1.36+f*1.05:shape==='floor'?2.9-f*.88:1.+2.39*f
    if(shape==='invert'||shape==='waves')ellipse(R,R*.75,0,.112-f*.08,1,{lag:.36*f,tilt:.93,phi:i})
    else{
      const y=shape==='press'?2.36-f*5.2:shape==='lift'?f*5.6-2.22:shape==='roar'?-.52-.6*f:-2.34+.1*f
      ellipse(R,.073+f*.13,0,.082+f*.13,shape==='pool'?2:i%2,{lag:.36*f,y,tilt:R*.84,phi:i})
    }
  }
  if(shape==='roar')burst([0,-.64,0],120,0,.28,3.8)
}

function gates({line,radial,random,stroke},shape){
  if(shape==='dome')radial(12,(a,i)=>stroke(t=>[2.43*cos(a)*sin(t*PI/2),2.1*cos(t*PI/2)*2.-2.26,2.43*sin(a)*sin(t*PI/2)],.077,i%2,i*.012))
  else if(shape==='gate'){
    for(let s of [-1,1]){
      line([s*2,-2.36,0],[s*2,2.3,-.48],.36,0)
      line([s*1.74,-2.36,.1],[s*1.74,2.26,-.33],.069,1,.09)
    }
    line([-2.83,2.06,0],[2.83,2.06,0],.21,0,.27,-.29)
    line([2.6,1.42,0],[-2.6,1.42,0],.095,1,.31)
  }else if(shape==='ribs'){
    for(let i=0;i<5;i++)for(let s of [-1,1])stroke(t=>[s*(.14+(2.5-.19*i)*sin(t*PI*.93)),i*.61-1.42-.86*t,-1.2+2.4*t],.178,0,.048*i)
  }else{
    const n=shape==='bars'?8:18
    for(let i=0;i<n;i++){
      const x=5*(i/(n-1)-.5)
      if(shape==='bars')line([x,-2.24,0],[x,2.14,-.38],.115,1,i*.027)
      else stroke(t=>[x+.34*sin(t*7.+i*.31),2.37-t*4.68,.78*sin(x*1.8+t*4.)],.18,2,.23*random())
    }
  }
}

function orbs({burst,ellipse,flash,line,radial,stroke},shape){
  if(shape==='mirror'){
    for(const s of [-1,1]){
      ellipse(1.33,1.57,.14,.155,0,{lag:s>0?.12:0,x:1.51*s,y:.13*s,tilt:s*.72})
      ellipse(1.44,1.76,.04,.039,1,{lag:.06,x:1.51*s,y:.13*s,tilt:s*.72})
    }
  }else if(shape==='eye'){
    for(const s of [-1,1])stroke(t=>[6*t-3,s*1.41*sin(t*PI),.45*cos(PI*t)],.19,0)
    ellipse(.91,.91,0,.13,1,{lag:.08});ellipse(.28,.65,.15,.25,2,{lag:.16})
  }else if(shape==='orb'||shape==='hole'){
    const dark=shape==='hole'
    for(let i=0;i<8;i++){
      const a=i/8*PI
      stroke(t=>[sin(t*Tau)*cos(a)*1.44,cos(t*Tau)*1.46,sin(a)*sin(t*Tau)*1.44],dark?.47:.087,dark?2:1,i*.023,{segments:60})
    }
    ellipse(1.66,1.66,.35,.089,1,{lag:.13});flash([0,0,0],2.42,.27,dark?5:1)
  }else{
    const R=shape==='palm'?1.12:2.06
    ellipse(R,R,0,.178,0);ellipse(R+.24,R+.24,.03,.046,1,{lag:.1})
    if(shape==='clock'){
      radial(12,a=>line([1.68*cos(a),1.68*sin(a),.2],[1.97*cos(a),1.97*sin(a),.2],.067,1,.16))
      line([0,0,0],[.96,1.42,0],.143,1,.14);line([0,0,0],[-1.24,.23,0],.11,1,.26)
    }
    if(shape==='palm'){flash([0,0,.32],2.01);burst([0,0,0],88,0,.36,2.31)}
  }
}

function spirals({radial,stroke},shape){
  const n=shape==='drain'?9:shape==='lasso'?1:shape==='spiral'?2:3
  radial(n,(a,i)=>stroke(t=>{
    const R=shape==='hour'?abs(2*t-1)*1.68+.17:shape==='drain'?3.4*(1-t):shape==='lasso'?2.6-2.37*t:shape==='spiral'?.06+2.35*t:shape==='helix'?.92+t*1.29:.61
    const phi=t*Tau*(shape==='drain'?.65:shape==='lasso'?2.41:1.63)+a
    if(shape==='braid')return [6.9*t-3.45,R*cos(phi),R*sin(phi)]
    if(shape==='knot')return [2.4*sin(t*Tau),1.34*sin(t*2*Tau+a*.28),1.24*cos(t*3*Tau+a)]
    if(shape==='spiral'||shape==='drain'||shape==='lasso')return [R*cos(phi),.81*R*sin(phi),t*1.57-.56]
    return [R*cos(phi),t*4.77-2.28,R*sin(phi)]
  },shape==='drain'?.095:.199,i%2,.04*i,{segments:87}))
}

function pages({ellipse,jitter,line,polygon,random,stroke},shape){
  if(shape==='chain'){
    for(let i=0;i<14;i++)ellipse(.335,.152,.43*cos(i*.32),.059,i%2,{lag:i*.023,x:(i-6.5)*.49,y:.65*sin(i*.43),tilt:i%2?.28:.006})
  }else if(shape==='lock'){
    polygon(4,1.44,0,.29,0);ellipse(.86,.86,-.12,.15,1,{lag:.13,y:.76})
    line([0,.3,.11],[0,-.52,.11],.16,2,.37)
  }else if(shape==='pages'){
    for(let i=0;i<7;i++)stroke(t=>[(i-3)*.74+.63*sin(t*4.),4.06*t-1.99,cos(t*4.+i*1.48)*.87],.41,2,i*.034)
  }else if(shape==='script'){
    for(let i=0;i<11;i++){
      const a=Tau*random(),x=1.83*jitter(),y=1.57*jitter()
      line([x,y,0],[x+cos(a),y+sin(a),.16],.127,0,.024*i,.19*sin(a))
    }
  }else if(shape==='quill'){
    // The shaft bends as a whole, a barb goes with its place on the shaft.
    line([-1.53,-2.,0],[1.53,2.,0],.073,1,0,0,[1,0])
    for(let i=0;i<13;i++)for(let s of [-1,1]){
      const x=-1.24+.19*i,y=x*1.3
      line([x,y,0],[x+.34+.54*s,y+.43-.39*s,.21],.081,0,.03*i,-.13*s,[.22,(x+1.53)/3.06])
    }
  }else{
    for(let i=0;i<8;i++)stroke(t=>[t*6.37-3.2,1.05*sin(t*7.61-.75)+i*.09-.32,.45*sin(t*10.+i*.31)],i===0?.37:.062,2,.017*i)
  }
}

function flowers({ellipse,flash,jitter,line,main,radial,random,stroke},shape){
  if(shape==='lotus'||shape==='wreath'){
    const count=shape==='lotus'?8:15
    radial(count,(a,i)=>stroke(t=>{
      const x=(shape==='lotus'?2.17:.66)*sin(PI*t)+(shape==='lotus'?0:1.55)
      const y=(shape==='lotus'?.44:.25)*sin(t*Tau)
      return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),sin(t*PI)*.57+.32*cos(a*3)]
    },shape==='lotus'?.145:.084,i%2,i*.22/count,{segments:28}))
    flash([0,0,.47],1.61,.42)
    if(main&&shape==='lotus'){
      radial(8,(a,i)=>stroke(t=>{
        const d=1.36*sin(PI*t),u=a+.28+.68*sin(Tau*t)
        return [d*cos(u),d*sin(u),.69+.51*sin(PI*t)]
      },.083,i%2,.11+i*.029,{segments:41,drift:.23,glint:.69}))
    }
  }else if(shape==='flake'){
    radial(6,a=>{
      const p=(R,d=0)=>[R*cos(a)-d*sin(a),R*sin(a)+d*cos(a),.22*sin(a)]
      line(p(0),p(2.27),.091,1);for(let z of [1.,1.61])for(let s of [-1,1])line(p(z),p(z+.31,.35*s),.052,1,z*.13)
    })
  }else if(shape==='wings'){
    for(let i=0;i<12;i++)for(let s of [-1,1]){
      const f=i/11
      stroke(t=>[s*t*(3.52-1.6*f),-.52+sin(t*PI)*(.94-.45*f)+t*(2.92-3.68*f),t*1.17-.81*f],.187,i%3===0?1:0,i*.016,{segments:28,wing:[s,f]})
    }
  }else if(shape==='crown'){
    stroke(t=>[sin(t*Tau)*2.,.46+pow(abs(sin(t*PI*9.)),.72)*1.44,cos(t*Tau)*1.54],.153,0,0,{segments:91})
    ellipse(2.01,.1,0,.095,1,{lag:.04,y:.36,tilt:1.54})
  }else {
    for(let i=0;i<14;i++){
      const x=jitter()*2.75,h=.83+random()*3.92,z=1.38*jitter()
      stroke(t=>[x+t*x*.24+sin(7*t+i)*(shape==='thorn'?.41:.035),-2.37+h*t,z+.27*t],shape==='thorn'?.094:.226,i%2,i*.016,{segments:22})
    }
  }
}

function rays({burst,emission,flash,jitter,line,particle,radial,random,span,spin,start},shape){
  if(shape==='sun'||shape==='fan'||shape==='needles')radial(20,(a,i)=>{
    const ray=shape==='fan'?a*.36+.45:a,dist=2.1+1.36*random()
    line([cos(ray)*.38,sin(ray)*.38-.36,0],[cos(ray)*dist,sin(ray)*dist*.77-.36,jitter()*1.34],shape==='needles'?.039:.094,i%2,i*.009,shape==='fan'?.42:.0)
  })
  if(shape==='swarm'||shape==='sky'){
    for(let i=0;i<max(21,emission*168);i++){
      const a=random()*Tau,R=.46+random()*2.04
      particle(spin([R*cos(a),R*sin(a)*.96,1.45*jitter()]),[sin(a),-.21+.42*jitter(),cos(a)],start+span*.23*random(),span*(.58+.39*random()),.024+.06*random(),{style:shape==='sky'?1:4,color:random()})
    }
    if(shape==='sky')for(let i=0;i<7;i++)line([cos(i*2.7)*2.1,sin(i*2.7)*1.78,0],[cos((i+1)*2.7)*2.1,sin((i+1)*2.7)*1.78,0],.024,1,i*.036)
  }else{
    flash([0,0,.11],shape==='glint'?.91:1.79,.16)
    burst([0,0,.12],shape==='glint'?17:shape==='spray'?172:89,shape==='shards'?2:0,.14,shape==='glint'?.68:2.86)
  }
}

function lightning({flash,jitter,polygon,radial,random,stroke},shape){
  const n=shape==='web'?9:shape==='quake'?11:shape==='bolt'?4:1
  radial(n,(a,i)=>{
    const seg=shape==='zig'?5:39
    let wobble=0
    stroke(t=>{
      wobble=wobble*.51+jitter()*(shape==='bolt'?.24:.12)
      if(shape==='zig')return [t*6.4-3.2,(floor(t*5+.05)%2?1:-1)*1.27,wobble]
      if(shape==='scar')return [wobble+.41*sin(7.*t),4.97*t-2.37,.35*t]
      if(shape==='bolt')return [wobble+t*.35*jitter()+(i===0?0:cos(a)*1.27),2.95-5.26*t,sin(a)*1.08*t]
      return [cos(a)*t*2.95+wobble,shape==='web'?sin(a)*t*2.29+wobble:-2.39+abs(wobble*.28),shape==='quake'?t*sin(a)*2.9+wobble:.5*sin(5*t)]
    },(i===0?.139:.055)*(shape==='web'?.55:1),i%2,.16*random(),{segments:seg,glint:1.35})
  })
  if(shape==='web')for(let i=1;i<=3;i++)polygon(9,i*.68,.1*i,.022)
  if(shape==='bolt'||shape==='quake')flash([0,-2.14,0],2.08,.41)
}

function weather({burst,emission,jitter,line,particle,random,span,spin,start,stroke},shape){
  if(shape==='mist'||shape==='plume'||shape==='foam'){
    const cloud=shape==='mist'
    for(let i=0;i<max(4,emission*26);i++){
      const x=jitter()*(cloud?2.54:1.),z=jitter()*.98
      particle(spin([x,-1.96+random()*(cloud?2.94:.23),z]),[jitter()*.63,.58+random()*(cloud?.7:2.59),jitter()*.94],start+span*.19*random(),span*(.63+.32*random()),cloud?.73:.58,{style:3,color:random()})
    }
    burst([0,-1.69,0],shape==='foam'?155:80,shape==='foam'?4:0,.13,2.4)
  }else if(shape==='rain'){
    for(let i=0;i<34;i++){
      const x=jitter()*3.44,z=jitter()*1.86
      line([x,2.86,z],[x+.57,-2.35,z+.48],.025+random()*.048,1,.29*random())
    }
  }else if(shape==='jet'||shape==='flame'){
    for(let i=0;i<11;i++){
      const h=1.84+2.92*random(),x=.8*jitter(),z=jitter(),a=random()*Tau
      stroke(t=>[x+sin(t*7.+a)*(shape==='flame'?.49:.12),-2.33+h*t,z+cos(t*5.+a)*.47],.09+.18*random(),i%2,random()*.23,{segments:31,drift:.4})
    }
  }else{
    const n=shape==='wave'?9:5
    for(let i=0;i<n;i++)stroke(t=>[t*7.52-3.76,sin(t*6.+i*.22)*.69-.39+i*.18+(shape==='wave'?.67*sin(t*4.):0.),i*.27-.93+.84*sin(t*7.+i*.31)],shape==='wisp'?.054:shape==='wave'?.21:.103,i%2,.027*i,{segments:37,drift:.23})
  }
}

function projectiles({burst,flash,jitter,line,main,stroke},shape){
  if(shape==='arrow'){
    stroke(t=>[1.13*sin(t*PI)-1.82,4.27*t-2.15,0],.114,0)
    for(let s of [-1,1])line([-1.82,s*2.15,0],[-2.47,0,0],.041,1)
    line([-2.47,0,0],[3.6,.2,.6],.182,1,.25)
    if(main){
      for(let s of [-1,1]){
        stroke(t=>[-1.88+1.23*sin(PI*t),4.97*t-2.49,.18*s+.33*sin(Tau*t)],.075,0,.043,{segments:50})
        stroke(t=>[2.62+.97*t,.2+s*.55*(1.-t),.56],.16,0,.42,{segments:24})
        stroke(t=>[-2.2+5.33*t,.19*t+s*.37*sin(PI*t)*sin(11*t),.41*cos(11*t)],.062,1,.27,{segments:48})
      }
      burst([3.44,.2,.62],64,0,.68,1.14)
    }
  }else{
    const X=shape==='comet'?-2.8:.23
    for(let i=0;i<6;i++)line([X+.29*jitter(),2.73,jitter()],[0,-2.34,0],i===0?.42:.049,i%2,i*.014,X*.19)
    flash([0,-2.26,0],1.92,.47)
  }
}

export const gestures={
  arc:sweeps,scoop:sweeps,hook:sweeps,bell:sweeps,
  line:slashes,slice:slashes,dart:slashes,fall:slashes,reed:slashes,
  twin:crosscuts,cross:crosscuts,fork:crosscuts,
  tri:seals,polygon:seals,square:seals,seal:seals,
  shoal,
  box,
  floor:ground,pool:ground,waves:ground,press:ground,lift:ground,roar:ground,invert:ground,
  arcane:gates,dome:gates,ribs:gates,gate:gates,bars:gates,veil:gates,
  clock:orbs,halo:orbs,eye:orbs,mirror:orbs,orb:orbs,hole:orbs,palm:orbs,
  hour:spirals,helix:spirals,knot:spirals,lasso:spirals,drain:spirals,spiral:spirals,braid:spirals,
  chain:pages,lock:pages,script:pages,pages,quill:pages,brush:pages,
  lotus:flowers,flake:flowers,wreath:flowers,wings:flowers,thorn:flowers,crown:flowers,spires:flowers,
  fan:rays,needles:rays,sun:rays,flare:rays,glint:rays,spray:rays,shards:rays,swarm:rays,sky:rays,
  web:lightning,bolt:lightning,quake:lightning,scar:lightning,zig:lightning,
  mist:weather,plume:weather,flame:weather,jet:weather,foam:weather,rain:weather,wisp:weather,wave:weather,gust:weather,
  comet:projectiles,droplet:projectiles,arrow:projectiles
}
