import * as T from 'three'
import {spiritMotif} from './motifs.js'
import {gestureWindows} from './catalog.js'

// A gesture is drawn once into a spline atlas. Quads along each spline grow
// from tip to tail in the vertex shader. Sparks inherit the local tangent.
// Time is absolute so dragging the playhead never accumulates simulation error.
export function spirit(group,r,extras){
  const {sin,cos,PI,abs,pow,min,max,floor,hypot}=Math,Tau=2*PI
  const domain=r.kind==='curse',water=r.kind==='breath',main=r.kind==='spirit'
  const cine=r.style==='cinematic',real=r.style==='natural',cel=r.style==='toon'
  const mood=domain?1:water?2:0
  const palette=r.colors.map(c=>new T.Color(c)),u=value=>({value})
  const mode=cel?3:cine?0:real?1:2
  const uniforms={lo:u(palette[0]),mid:u(palette[1]),hi:u(palette[2]),age:u(0),time:u(0),wind:u(new T.Vector2()),power:u(r.turbulence??1),mode:u(mode),theme:u(mood)}
  let seed=(r.seed??r.id)>>>0
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const jitter=()=>random()*2-1
  const angle0=random()*Tau
  const scale=r.scaleTag==='small'?.81:r.scaleTag==='medium'?.924:1
  const budget=[1,.82,.59,.39][r.lod]??1
  const detail=max(.34,budget*(cel?.91:1)*(r.quality==='ultra'?1.12:1))
  const emission=(r.density??1)*(r.quality==='eco'?.65:1)
  const attr={position:[],pathN:[],record:[],tint:[]},index=[],sm={position:[],flight:[],trail:[],parcel:[]},sidx=[]
  let start=0,span=1,cs=1,sn=0
  const spin=([x,y,z=0])=>[(x*cs-y*sn)*scale,max(.04,2.46+(x*sn+y*cs)*scale),z*scale]
  function particle(pos,vel,at,life,width,style,col=1){
    const j=sm.position.length/3,ms=random()
    for(let k=0;k<4;k++){
      sm.position.push(...pos)
      sm.flight.push(...vel,at)
      sm.trail.push(k%2*2-1,k>1?1:-1,life,width)
      sm.parcel.push(ms,style,col)
    }
    sidx.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  function flash(pos,radius=1,delay=.36,type=1){
    const a=spin(pos),at=start+delay*span
    particle(a,[0,0,0],at-.055*span,.55*span,radius,type)
    if(type===1)particle(a,[0,0,0],at-.055*span,.38*span,radius*1.76,6)
  }
  function burst(pos,count=58,kind=0,delay=.33,extent=1.6){
    const center=spin(pos),at=start+delay*span
    const n=max(3,floor(count*emission))
    for(let i=0;i<n;i++){
      const a=random()*Tau,k=(.27+.94*random())*extent
      const v=[k*cos(a),k*sin(a)*(kind===2?.52:1)+(kind===2?1.26:0),k*jitter()]
      particle(center,v,at+span*random()*.19,span*(.38+.53*random()),kind===3?.17+random()*.34:kind===2?.035+.071*random():.008+.017*random(),kind,random())
    }
  }
  function stroke(curve,width=.2,tone=0,lag=0,segments=46,drift=.0,glint=1){
    // Spend the extra subdivisions on wide flowing contours. Straight
    // filaments and deliberately jagged bolts can use a smaller budget.
    const extra=width>.195&&segments>=22&&!domain?1.31:1
    const n=max(segments>=36?16:3,Math.ceil(detail*segments*extra)),base=attr.position.length/3
    const points=Array.from({length:n+1},(_,i)=>spin(curve(i/n)))
    const salt=random(),begin=start+lag*span,life=max(.08,span*(1-lag*.55))
    const grain=emission*.008/extra*(.56+min(2,width*7))
    let accum=random()
    for(let i=0;i<=n;i++){
      const a=points[max(0,i-1)],p=points[i],b=points[min(n,i+1)],f=i/n
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const inv=1/max(.0001,hypot(dx,dy,dz))
      for(const side of [-1,1]){
        attr.position.push(...p);attr.pathN.push(dx*inv,dy*inv,dz*inv,width*side*scale)
        attr.record.push(f,begin,life,salt)
        attr.tint.push(tone,drift,glint*(r.id===2802?.71:r.id===2892?.8:1))
      }
      if(i<n){
        const j=base+i*2
        index.push(j,j+1,j+2,j+2,j+1,j+3)
      }
      accum+=grain*(.67+1/inv*12)*18
      if(accum>=1){
        accum-=1
        const reach=random()*.75+.18
        const v=[inv*dx*reach+jitter()*.44,inv*dy*reach+jitter()*.46+.17,inv*dz*reach+jitter()*.51]
        const kind=water&&r.element==='Water'&&i%2===0?4:domain&&i%5===0?2:0
        particle(p,v,begin+life*(.04+f*.42),life*(.26+random()*.43),(.008+.019*random())*(kind===2?2.45:1),kind,random())
      }
    }
  }
  const line=(a,b,w=.09,h=1,o=0,bend=0)=>stroke(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+bend*sin(t*PI),a[2]+(b[2]-a[2])*t],w,h,o,12)
  const ellipse=(rx,ry,z,w=.088,h=1,o=0,x=0,y=0,tilt=0,phi=0)=>stroke(t=>{
    const a=phi+t*Tau
    return [x+rx*cos(a),y+ry*sin(a),z+tilt*sin(a)]},w,h,o,66,.08)
  const radial=(n,f)=>{for(let i=0;i<n;i++)f(Tau*i/n,i)}
  const polygon=(n,R,l,w=.08,h=1)=>radial(n,(a,i)=>{
    const point=v=>[R*sin(v),R*cos(v),.32*sin(2*v)]
    line(point(a),point(a+Tau/n),w,h,l+i*.13/n)
  })
  function glyph(shape){
    switch(shape){
    case 'arc':case 'scoop':case 'hook':case 'bell':{
      const k=shape==='scoop'?-1:1,phi=shape==='arc'?-.42:shape==='bell'?.43:shape==='hook'?2.17:1.04
      const sweep=shape==='arc'?3.76:shape==='hook'?5.15:shape==='bell'?2.5:3.37
      const sweepPath=(f,j)=>{const a=phi+sweep*f,rx=(shape==='hook'?3.-1.9*f:3.14)+j*.16
        return [k*rx*cos(a),k*(1.85+j*.18)*sin(a)-.36*k,-1.13+2.55*f+.27*j]}
      stroke(f=>sweepPath(f,0),shape==='hook'?.43:.62,0,0,73,-.28)
      for(const j of [1,-1,2])stroke(f=>sweepPath(f,j),j===1?.061:.028,1,.05*abs(j),62)
      flash(sweepPath(.68,0),.81,.36)
      if(main){
        for(let i=0;i<4;i++)stroke(t=>{
          const [x,y,z]=sweepPath(t,-1.7-i*.59)
          return [x+.18*sin(12*t+i),y+.24*cos(7*t+i),z-.48]
        },.051,i%2,.11+i*.05,53,-.29,.57)
      }
      break}
    case 'line':case 'slice':case 'dart':case 'fall':case 'reed':{
      const vertical=shape==='fall'||shape==='reed',sg=shape==='fall'?-1:1
      const a=vertical?[.35,-sg*2.39,-1.14]:[-3.73,-.25,-.68],b=vertical?[-.15,sg*2.75,.95]:[3.63,.37,.52]
      const w=shape==='line'?.058:shape==='dart'?.18:shape==='slice'?.34:.27
      line(a,b,w,0,0,vertical?0:-.16)
      for(let j=0;j<4;j++)line([a[0]+jitter()*.3,a[1]+jitter()*.47,a[2]+jitter()*.68],b,.025,1,.05*j,jitter()*.28)
      if(shape==='dart')burst([1.98,.25,.3],63,0,.4)
      if(shape==='fall')burst(b,72,2,.48)
      break}
    case 'twin':case 'cross':case 'fork':{
      for(const s of [-1,1]){
        const a=shape==='fork'?[0,0,0]:[s*2.89,shape==='cross'?2.2:-1.6,-1]
        const b=[(shape==='cross'?-1:1)*s*2.6,shape==='cross'?-2.17:1.91,.7]
        stroke(t=>[a[0]+(b[0]-a[0])*t-s*sin(PI*t)*(shape==='twin'?2.27:.66),a[1]+(b[1]-a[1])*t,2*t-.86],.31,0,s===1?.19:0)
      }
      flash([0,.05,.31],1.7)
      break}
    case 'tri':case 'polygon':case 'square':case 'seal':{
      const n=shape==='tri'?3:shape==='square'?4:shape==='polygon'?7:6
      polygon(n,2.27,.0,.12);polygon(n,2.01,.07,.042)
      if(shape==='seal'){
        ellipse(1.7,1.7,0,.061);polygon(3,1.35,.17,.13,0)
        radial(28,a=>line([1.84*cos(a),1.84*sin(a),0],[2.12*cos(a),2.12*sin(a),0],.024,1,.25))
      }
      break}
    case 'shoal':
      for(let i=0;i<6;i++)stroke(t=>[3.51*t-1.76,.45*sin(t*6.+i*.36)-1.04+i*.28,.84+.16*sin(PI*t)],.092,i%2,.019*i,51,.068,.59)
      break
    case 'box':{
      for(let z of [-1.23,1.23])radial(4,(a,i)=>{
        const p=t=>[2.26*cos(t+.785),2.26*sin(t+.785),z]
        line(p(a),p(a+PI/2),.086,1,.05*i)
        if(z<0){const f=p(a);line(f,[f[0],f[1],-z],.126,0,.19)}
      })
      break}
    case 'floor':case 'pool':case 'waves':case 'press':case 'lift':case 'roar':case 'invert':{
      const N=shape==='floor'?2:shape==='pool'?6:shape==='roar'?4:5
      for(let i=0;i<N;i++){
        const f=i/N,R=shape==='invert'?2.76-f*2.43:shape==='pool'?1.36+f*1.05:shape==='floor'?2.9-f*.88:1.+2.39*f
        if(shape==='invert'||shape==='waves')ellipse(R,R*.75,0,.112-f*.08,1,.36*f,0,0,.93,i)
        else{
          const y=shape==='press'?2.36-f*5.2:shape==='lift'?f*5.6-2.22:shape==='roar'?-.52-.6*f:-2.34+.1*f
          ellipse(R,.073+f*.13,0,.082+f*.13,shape==='pool'?2:i%2,.36*f,0,y,R*.84,i)
        }
      }
      if(shape==='roar')burst([0,-.64,0],120,0,.28,3.8)
      break}
    case 'arcane':case 'dome':case 'ribs':case 'gate':case 'bars':case 'veil':{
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
      break}
    case 'clock':case 'halo':case 'eye':case 'mirror':case 'orb':case 'hole':case 'palm':{
      if(shape==='mirror'){
        for(const s of [-1,1]){
          ellipse(1.33,1.57,.14,.155,0,s>0?.12:0,1.51*s,.13*s,s*.72)
          ellipse(1.44,1.76,.04,.039,1,.06,1.51*s,.13*s,s*.72)
        }
      }else if(shape==='eye'){
        for(const s of [-1,1])stroke(t=>[6*t-3,s*1.41*sin(t*PI),.45*cos(PI*t)],.19,0)
        ellipse(.91,.91,0,.13,1,.08);ellipse(.28,.65,.15,.25,2,.16)
      }else if(shape==='orb'||shape==='hole'){
        const dark=shape==='hole'
        for(let i=0;i<8;i++){
          const a=i/8*PI
          stroke(t=>[sin(t*Tau)*cos(a)*1.44,cos(t*Tau)*1.46,sin(a)*sin(t*Tau)*1.44],dark?.47:.087,dark?2:1,i*.023,60)
        }
        ellipse(1.66,1.66,.35,.089,1,.13);flash([0,0,0],2.42,.27,dark?5:1)
      }else{
        const R=shape==='palm'?1.12:2.06
        ellipse(R,R,0,.178,0);ellipse(R+.24,R+.24,.03,.046,1,.1)
        if(shape==='clock'){
          radial(12,a=>line([1.68*cos(a),1.68*sin(a),.2],[1.97*cos(a),1.97*sin(a),.2],.067,1,.16))
          line([0,0,0],[.96,1.42,0],.143,1,.14);line([0,0,0],[-1.24,.23,0],.11,1,.26)
        }
        if(shape==='palm'){flash([0,0,.32],2.01);burst([0,0,0],88,0,.36,2.31)}
      }
      break}
    case 'hour':case 'helix':case 'knot':case 'lasso':case 'drain':case 'spiral':case 'braid':{
      const n=shape==='drain'?9:shape==='lasso'?1:shape==='spiral'?2:3
      radial(n,(a,i)=>stroke(t=>{
        const R=shape==='hour'?abs(2*t-1)*1.68+.17:shape==='drain'?3.4*(1-t):shape==='lasso'?2.6-2.37*t:shape==='spiral'?.06+2.35*t:shape==='helix'?.92+t*1.29:.61
        const phi=t*Tau*(shape==='drain'?.65:shape==='lasso'?2.41:1.63)+a
        if(shape==='braid')return [6.9*t-3.45,R*cos(phi),R*sin(phi)]
        if(shape==='knot')return [2.4*sin(t*Tau),1.34*sin(t*2*Tau+a*.28),1.24*cos(t*3*Tau+a)]
        if(shape==='spiral'||shape==='drain'||shape==='lasso')return [R*cos(phi),.81*R*sin(phi),t*1.57-.56]
        return [R*cos(phi),t*4.77-2.28,R*sin(phi)]
      },shape==='drain'?.095:.199,i%2,.04*i,87))
      break}
    case 'chain':case 'lock':case 'script':case 'pages':case 'quill':case 'brush':{
      if(shape==='chain'){
        for(let i=0;i<14;i++)ellipse(.335,.152,.43*cos(i*.32),.059,i%2,i*.023,(i-6.5)*.49,.65*sin(i*.43),i%2?.28:.006)
      }else if(shape==='lock'){
        polygon(4,1.44,0,.29,0);ellipse(.86,.86,-.12,.15,1,.13,0,.76)
        line([0,.3,.11],[0,-.52,.11],.16,2,.37)
      }else if(shape==='pages'){
        for(let i=0;i<7;i++)stroke(t=>[(i-3)*.74+.63*sin(t*4.),4.06*t-1.99,cos(t*4.+i*1.48)*.87],.41,2,i*.034)
      }else if(shape==='script'){
        for(let i=0;i<11;i++){
          const a=Tau*random(),x=1.83*jitter(),y=1.57*jitter()
          line([x,y,0],[x+cos(a),y+sin(a),.16],.127,0,.024*i,.19*sin(a))
        }
      }else if(shape==='quill'){
        line([-1.53,-2.,0],[1.53,2.,0],.073,1)
        for(let i=0;i<13;i++)for(let s of [-1,1]){
          const x=-1.24+.19*i,y=x*1.3
          line([x,y,0],[x+.34+.54*s,y+.43-.39*s,.21],.081,0,.03*i,-.13*s)
        }
      }else{
        for(let i=0;i<8;i++)stroke(t=>[t*6.37-3.2,1.05*sin(t*7.61-.75)+i*.09-.32,.45*sin(t*10.+i*.31)],i===0?.37:.062,2,.017*i)
      }
      break}
    case 'lotus':case 'flake':case 'wreath':case 'wings':case 'thorn':case 'crown':case 'spires':{
      if(shape==='lotus'||shape==='wreath'){
        const count=shape==='lotus'?8:15
        radial(count,(a,i)=>stroke(t=>{
          const x=(shape==='lotus'?2.17:.66)*sin(PI*t)+(shape==='lotus'?0:1.55)
          const y=(shape==='lotus'?.44:.25)*sin(t*Tau)
          return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),sin(t*PI)*.57+.32*cos(a*3)]
        },shape==='lotus'?.145:.084,i%2,i*.22/count,28))
        flash([0,0,.47],1.61,.42)
        if(main&&shape==='lotus'){
          radial(8,(a,i)=>stroke(t=>{
            const d=1.36*sin(PI*t),u=a+.28+.68*sin(Tau*t)
            return [d*cos(u),d*sin(u),.69+.51*sin(PI*t)]
          },.083,i%2,.11+i*.029,41,.23,.69))
        }
      }else if(shape==='flake'){
        radial(6,a=>{
          const p=(R,d=0)=>[R*cos(a)-d*sin(a),R*sin(a)+d*cos(a),.22*sin(a)]
          line(p(0),p(2.27),.091,1);for(let z of [1.,1.61])for(let s of [-1,1])line(p(z),p(z+.31,.35*s),.052,1,z*.13)
        })
      }else if(shape==='wings'){
        for(let i=0;i<12;i++)for(let s of [-1,1]){
          const f=i/11
          stroke(t=>[s*t*(3.52-1.6*f),-.52+sin(t*PI)*(.94-.45*f)+t*(2.92-3.68*f),t*1.17-.81*f],.187,(i%3===0?1:0),i*.016,28)
        }
      }else if(shape==='crown'){
        stroke(t=>[sin(t*Tau)*2.,.46+pow(abs(sin(t*PI*9.)),.72)*1.44,cos(t*Tau)*1.54],.153,0,0,91)
        ellipse(2.01,.1,0,.095,1,.04,0,.36,1.54)
      }else {
        for(let i=0;i<14;i++){
          const x=jitter()*2.75,h=.83+random()*3.92,z=1.38*jitter()
          stroke(t=>[x+t*x*.24+sin(7*t+i)*(shape==='thorn'?.41:.035),-2.37+h*t,z+.27*t],shape==='thorn'?.094:.226,i%2,i*.016,22)
        }
      }
      break}
    case 'fan':case 'needles':case 'sun':case 'flare':case 'glint':case 'spray':case 'shards':case 'swarm':case 'sky':{
      if(shape==='sun'||shape==='fan'||shape==='needles')radial(20,(a,i)=>{
        const ray=shape==='fan'?a*.36+.45:a,dist=2.1+1.36*random()
        line([cos(ray)*.38,sin(ray)*.38-.36,0],[cos(ray)*dist,sin(ray)*dist*.77-.36,jitter()*1.34],shape==='needles'?.039:.094,i%2,i*.009,shape==='fan'?.42:.0)
      })
      if(shape==='swarm'||shape==='sky'){
        for(let i=0;i<max(21,emission*168);i++){
          const a=random()*Tau,R=.46+random()*2.04
          particle(spin([R*cos(a),R*sin(a)*.96,1.45*jitter()]),[sin(a),-.21+.42*jitter(),cos(a)],start+span*.23*random(),span*(.58+.39*random()),.024+.06*random(),shape==='sky'?1:4,random())
        }
        if(shape==='sky')for(let i=0;i<7;i++)line([cos(i*2.7)*2.1,sin(i*2.7)*1.78,0],[cos((i+1)*2.7)*2.1,sin((i+1)*2.7)*1.78,0],.024,1,i*.036)
      }else{
        flash([0,0,.11],shape==='glint'?.91:1.79,.16)
        burst([0,0,.12],shape==='glint'?17:shape==='spray'?172:89,shape==='shards'?2:0,.14,shape==='glint'?.68:2.86)
      }
      break}
    case 'web':case 'bolt':case 'quake':case 'scar':case 'zig':{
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
        },(i===0?.139:.055)*(shape==='web'?.55:1),i%2,.16*random(),seg,0,1.35)
      })
      if(shape==='web')for(let i=1;i<=3;i++)polygon(9,i*.68,.1*i,.022)
      if(shape==='bolt'||shape==='quake')flash([0,-2.14,0],2.08,.41)
      break}
    case 'mist':case 'plume':case 'flame':case 'jet':case 'foam':case 'rain':case 'wisp':case 'wave':case 'gust':{
      if(shape==='mist'||shape==='plume'||shape==='foam'){
        const cloud=shape==='mist'
        for(let i=0;i<max(4,emission*26);i++){
          const x=jitter()*(cloud?2.54:1.),z=jitter()*.98
          particle(spin([x,-1.96+random()*(cloud?2.94:.23),z]),[jitter()*.63,.58+random()*(cloud?.7:2.59),jitter()*.94],start+span*.19*random(),span*(.63+.32*random()),cloud?.73:.58,3,random())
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
          stroke(t=>[x+sin(t*7.+a)*(shape==='flame'?.49:.12),-2.33+h*t,z+cos(t*5.+a)*.47],.09+.18*random(),i%2,random()*.23,31,.4)
        }
      }else{
        const n=shape==='wave'?9:5
        for(let i=0;i<n;i++)stroke(t=>[t*7.52-3.76,sin(t*6.+i*.22)*.69-.39+i*.18+(shape==='wave'?.67*sin(t*4.):0.),i*.27-.93+.84*sin(t*7.+i*.31)],shape==='wisp'?.054:shape==='wave'?.21:.103,i%2,.027*i,37,.23)
      }
      break}
    case 'comet':case 'droplet':case 'arrow':{
      if(shape==='arrow'){
        stroke(t=>[1.13*sin(t*PI)-1.82,4.27*t-2.15,0],.114,0)
        for(let s of [-1,1])line([-1.82,s*2.15,0],[-2.47,0,0],.041,1)
        line([-2.47,0,0],[3.6,.2,.6],.182,1,.25)
        if(main){
          for(let s of [-1,1]){
            stroke(t=>[-1.88+1.23*sin(PI*t),4.97*t-2.49,.18*s+.33*sin(Tau*t)],.075,0,.043,50)
            stroke(t=>[2.62+.97*t,.2+s*.55*(1.-t),.56],.16,0,.42,24)
            stroke(t=>[-2.2+5.33*t,.19*t+s*.37*sin(PI*t)*sin(11*t),.41*cos(11*t)],.062,1,.27,48)
          }
          burst([3.44,.2,.62],64,0,.68,1.14)
        }
      }else{
        const X=shape==='comet'?-2.8:.23
        for(let i=0;i<6;i++)line([X+.29*jitter(),2.73,jitter()],[0,-2.34,0],i===0?.42:.049,i%2,i*.014,X*.19)
        flash([0,-2.26,0],1.92,.47)
      }
      break}
    default:
      if(extras && extras(shape,{stroke,line,ellipse,radial,polygon,burst,flash,random,jitter}))break
      throw new Error('Unknown spirit gesture '+shape)
    }
  }
  for(const beat of gestureWindows(r)){
    start=beat.start
    span=beat.span
    const angle=beat.rotation*PI/180
    cs=cos(angle);sn=sin(angle);glyph(beat.shape)
  }
  if(r.kind==='spirit'){
    cs=1;sn=0
    spiritMotif(group,r,uniforms,{stroke,ellipse,radial,burst,flash,particle,spin,random,jitter,
      window:(a,b)=>{start=a;span=b}})
  }
  const head=`
    uniform vec3 lo,mid,hi;
    uniform vec2 wind;
    uniform float age,time,mode,theme,power;
    varying vec4 px,ink;
    const float tau=6.28318530718;
    float sat(float x){return clamp(x,0.,1.);}
    float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.zxy+31.71);return fract((v.x+v.z)*v.y);}
    float fog(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float gate(){return smoothstep(.0,.021,age)*(1.-smoothstep(.88,1.,age));}
  `
  function draw(data,indices,sz,vs,fs,order){
    if(!indices.length)return
    const g=new T.BufferGeometry()
    for(const [k,v] of Object.entries(data))g.setAttribute(k,new T.Float32BufferAttribute(v,sz[k]||3))
    g.setIndex(indices)
    const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
      vertexShader:head+vs,fragmentShader:head+fs+'\n#include <colorspace_fragment>\n}'})
    const part=new T.Mesh(g,m);part.name='Spirit · '+order
    part.frustumCulled=false;part.renderOrder=order;group.add(part)
  }
  draw(attr,index,{pathN:4,record:4},`
    attribute vec4 pathN,record;
    attribute vec3 tint;
    void main(){
      float f=record.x,z=(age-record.y)/record.z;
      float delay=f*.425;
      float p=z-delay;
      float begin=smoothstep(.0,.099,p);
      float end=1.-smoothstep(.26,.65,p);
      float alpha=begin*end*gate();
      if(z<0.||z>1.1){gl_Position=vec4(2.,2.,2.,1.);px=ink=vec4(0.);return;}
      vec3 at=position;
      float n=record.w;
      vec3 tangent=pathN.xyz;
      float progress=sat(z);
      float fade=pow(sat(4.*f*(1.-f)),tint.x<.5?.71:.21);
      float off=.023*sin(f*16.+n*48.-time*4.)+.009*cos(f*35.-time*7.5);
      at.xz+=(progress*progress*.065)*wind;
      at+=vec3(off,off*.52,off*1.4)*power*(mode==3.?.17:1.);
      at.y+=tint.y*progress;
      if(theme==1.)at.xz*=1.+.094*sin(z*5.+f*4.)*alpha;
      if(theme==2.)at.y+=.17*sin(f*8.+time*3.1)*progress;
      vec4 mv=modelViewMatrix*vec4(at,1.);
      vec2 dir=normalize((modelViewMatrix*vec4(tangent,0.)).xy+vec2(.0001));
      float side=pathN.w*fade*(.65+.55*begin)*(.55+.45*end);
      side*=mode==3.?1.34:mode==1.?.83:1.;
      mv.xy+=vec2(-dir.y,dir.x)*side*1.28*length(modelViewMatrix[0].xyz);
      px=vec4(f,sign(pathN.w)*1.28,sat(p),alpha);
      ink=vec4(tint.x,n,tint.z,abs(pathN.w));
      gl_Position=projectionMatrix*mv;
    }`,`
    void main(){
      if(px.w<.004)discard;
      float x=px.x,y=px.y,p=px.z;
      vec2 coord=vec2(5.4*x-time*1.71+ink.y*56.,y*4.3);
      float n=.59*fog(coord)+.28*fog(coord*2.72-p*3.12);
      ${budget>.6?'n+=.13*fog(coord*6.35);':'n+=.065;'}
      float tip=1.-smoothstep(.01,.21,p);
      float footprint=clamp(fwidth(y),.006,.6);
      float fine=sin(y*61.+3.7*n-8.*x)*(1.-smoothstep(.03,.24,footprint));
      float turn=theme==2.?.18*sin(x*17.+p*11.):0.;
      float bound=y+turn+.37*(n-.5)*power;
      float rim=abs(bound);
      float cut=smoothstep(.38,.67,p);
      float coverage=1.-smoothstep(.77,1.24,rim+cut*.71);
      float blade=1.-smoothstep(.0,.21,abs(bound-.57));
      float strand=exp(-19.*abs(bound-.37+.09*fine));
      float life=clamp(1.47-.95*rim+.53*(n-.5),0.,1.);
      float intensity=.77+.39*n+.34*tip;
      vec3 color;
      if(ink.x<.5){
        float band=smoothstep(.08,.72,bound+.21*(n-.5));
        color=lo*(.12+1.62*band)+mid*(.072+.96*band+strand)*intensity;
        color+=hi*blade*blade*(1.15+1.75*tip)+mid*.12*max(0.,fine);
        coverage*=.88+.12*n;
      }else if(ink.x<1.5){
        color=mix(mid,hi,pow(life,4.)*.83)*(.68+2.12*life+tip);
        coverage*=life;
      }else{
        color=mix(lo*.17,mid*.46,smoothstep(.42,.93,n+bound*.25));
        color+=hi*.64*strand;
        coverage*=.88;
      }
      float flow=x*11.-time*2.65+ink.y*24.;
      float wake=bound+.167*sin(flow*.52)+.08*(n-.5);
      float fiber=.5+.5*cos(wake*22.+2.8*n+flow*.71);
      float thin=.065/(.065+footprint);
      float threads=smoothstep(.66,.93,fiber)*smoothstep(.16,.71,n)*thin;
      if(ink.w>.12&&mode!=3.){
        float line=abs(wake+.47-.06*fine);
        float etch=(1.-smoothstep(.014,.043+footprint,line))*thin;
        float erode=smoothstep(.36,.88,cut+.42*(1.-n)+.13*fiber);
        color+=mid*.44*threads+hi*etch*(.32+.67*tip);
        color*=.81+.28*n+.11*threads;
        coverage*=1.-.72*erode;
      }
      if(theme==1.){
        float field=bound+.52+.21*sin(x*49.+n*7.);
        float lightning=(1.-smoothstep(.0,.035+footprint,abs(field)))*thin;
        color=mix(lo*.15,color,smoothstep(-.83,.41,bound))+hi*lightning*2.25;
        color+=mid*(exp(-6.*abs(field))*.56+threads*.33);
      }
      if(theme==2.){
        float foam=smoothstep(.48,.74,n)*smoothstep(.11,.8,bound);
        float film=abs(wake-.39+.075*sin(flow*1.9));
        float glint=(1.-smoothstep(.01,.06+footprint,film))*thin;
        color+=hi*(foam*1.28+glint*1.52)+mid*(.28*threads+.24*pow(.5+.5*fine,4.));
      }
      if(mode==3.){coverage=step(.24,coverage);color=ink.x<.5?(bound<.06?lo:(bound>.51?hi:mid)):(life<.51?lo:(life<.87?mid:hi));}
      if(mode==2.)color=mix(color,floor(color*5.)*.2,.78)+mid*.14;
      if(mode==1.){coverage*=.72+.35*n;color=mix(color,mid,.28)*.68;}
      gl_FragColor=vec4(color*ink.z,sat(coverage*px.w));
  `,7)
  draw(sm,sidx,{flight:4,trail:4},`
    attribute vec4 flight,trail;attribute vec3 parcel;
    void main(){
      float p=(age-flight.w)/trail.z;
      if(p<0.||p>1.){gl_Position=vec4(2.,2.,2.,1.);px=ink=vec4(0.);return;}
      float s=parcel.x,type=parcel.y;
      float loft=type==2.?2.47:type==4.?1.12:type==3.?-.51:.49;
      if(type==1.||type==5.||type==6.)loft=0.;
      vec3 at=position+flight.xyz*(1.-pow(1.-p,1.69));
      at.y-=loft*p*p;
      if(at.y<.03)at.y=.03+abs(at.y)*.14;
      at.xz+=wind*(type==3.?.41:.096)*p*p;
      vec4 mv=modelViewMatrix*vec4(at,1.);
      float size=trail.w*length(modelViewMatrix[0].xyz)*(type==3.?.51+.93*p:1.-.57*p);
      vec2 uv=trail.xy;
      if(type==0.){
        vec2 dir=normalize((modelViewMatrix*vec4(flight.xyz-vec3(0.,loft*p,0.),0.)).xy+vec2(.0001));
        uv=dir*uv.x*(1.46+s*3.8)+vec2(-dir.y,dir.x)*uv.y;
      }
      if(type==2.||type==4.)uv=rot(tau*(p*1.3+s))*vec2(uv.x*1.6,uv.y*.76);
      if(type==6.)uv.y*=.083;
      mv.xy+=size*uv;
      px=vec4(trail.xy,p,gate()*smoothstep(.0,.093,p)*(1.-smoothstep(.31,1.,p)));
      ink=vec4(type,s,parcel.z,0.);
      gl_Position=projectionMatrix*mv;
    }`,`
    void main(){
      if(px.w<.004)discard;
      float d=length(px.xy);
      if(d>1.03)discard;
      float n=ink.y,kind=ink.x;
      float lum=max(0.,1.-d);
      vec3 color=mix(mid,hi,ink.z*.7)*2.1;
      float a=lum*lum;
      if(kind<.5){
        float streak=length(vec2(px.x-clamp(px.x,-.41,.4),px.y*.96))-.27;
        float core=1.-smoothstep(.0,.18+fwidth(streak),streak);
        a=sat(.71*lum*lum+.84*core);
        color=mix(color,hi*2.8,.72*core);
      }
      else if(kind<1.5){color=mix(mid,hi,smoothstep(.59,.91,lum))*3.;a=pow(lum,3.2);}
      else if(kind<2.5){float triangle=abs(px.y)+px.x*.34; a=step(triangle,.36);color=mix(lo*.36,mid,smoothstep(.16,.71,triangle+.4*n));}
      else if(kind<3.5){float grain=fog(px.xy*3.1+n*20.+time*.56);a*=.54+.35*grain;color=mix(lo*.51,mid*.54,grain);}
      else if(kind<4.5){
        float tear=length(px.xy-vec2(clamp(px.x,-.46,.21),.0))-.51-.23*px.x;
        a=1.-smoothstep(.0,.11+fwidth(tear),tear);
        color=mix(mid,hi,.54+.31*px.y)+hi*.69*exp(-7.*abs(tear+.13));
      }
      else if(kind<5.5){color=lo*.028;a=1.-smoothstep(.61,.99,d);}
      else{a*=pow(lum,1.3);color=hi*3.;}
      if(mode==3.)a=step(.28,a);
      if(mode==1.)color*=.71;
      gl_FragColor=vec4(color,sat(a*px.w));
  `,9)
  return (time,wx,wz)=>{
    uniforms.time.value=time
    uniforms.age.value=time/r.duration
    uniforms.wind.value.set(wx,wz)
  }
}

