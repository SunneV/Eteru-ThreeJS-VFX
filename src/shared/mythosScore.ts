import {glyphOps} from './mythosMasks.js'
import {spellSchedule} from '../engine/events/flames.js'
import {flies,flightWindow,looseFeathers,onPlume,onWake,onWing} from './mythosFlights.js'

const {sin,cos,pow,PI,abs,max,min}=Math,tau=2*PI
const polar=(a,s,y,z=s)=>[cos(a)*s,y,sin(a)*z]
const stoneOps=['core','field','teeth','hail','gear','rupture','halo','bladeRain']
const dustOps=['rain','pyre','soul','dust','wave','blast','fog','embers']

// Curve definitions do not depend on the caller, seed or detail level. Wings and
// loose feathers are drawn at rest, mythosFlights.js gives them their weight.
type StrokePath=(u:number,i:number,a:number,side:number)=>number[]
type Stroke=[count:number,width:number,spin?:number,path?:StrokePath]
const strokes=new Map<string,Stroke>([
  ['bird',[30,.128,.16,(u,i,a,h)=>{
    const k=i/30,arc=sin(u*PI)
    return [h*(.12+u*(3.92-2.23*k)),1.78+u*(3.76-4.9*k)+arc*.69,.51*sin(a+u*3.)-.47*u]
  }]],
  ['ark',[18,.05,.43,(u,i,a)=>polar(a+.3*sin(PI*u),3.12*cos(u*1.57),.11+4.43*sin(u*1.57))]],
  ['lotus',[16,.147,1.6,(u,i,a)=>polar(a+.22*sin(tau*u),(1.72+i%2*.8)*sin(PI*u),.3+2.88*u+.47*sin(PI*u))]],
  ['shell',[5,.12,.17,(u,i,a)=>[2.62*u*cos(13.*u+.28*i),2.3+2.25*u*sin(13.*u+.28*i),.6*sin(a)+u*.8]]],
  ['cross',[4,.13,0,(u,i,a)=>[cos(a+.57)*4.4*(u-.5)*2.,2.54+sin(a+.57)*(u-.5)*5.5,.4*cos(PI*i)]]],
  ['stream',[12,.087,.09,(u,i,a)=>[(u-.5)*8.,1.5+sin(u*7.7+.3*i)*.79+.41*cos(a),sin(9*u+a)*1.13]]],
  ['roots',[19,.083,.15,(u,i,a)=>polar(a+sin(7.*u+i)*.175,3.41*(1.-u),.087+.08*abs(sin(22*u))+.58*pow(u,7))]],
  ['helix',[6,.127,2.,(u,i,a,h)=>polar(h*PI*.5+14*u+.076*i,.63+1.18*sin(u*PI),.12+5.25*u)]],
  ['sweep',[5,.19,.28,(u,i,a)=>[8*(u-.5),1.41+.34*i+sin(PI*u)*.82,1.-7.*(u-.5)**2]]],
  ['arch',[6,.082,.14,(u,i,a)=>[(2.04+.154*i)*cos(u*PI),.12+(3.91+i*.224)*sin(u*PI),.41*sin(a)]]],
  ['launch',[14,.078,.48,(u,i,a)=>polar(a+.84*u,(.23+.6*(i%3))*pow(1.-u,2.)+.07*u,.11+5.74*u)]],
  ['shower',[15,.079,.01,(u,i,a)=>[4.3*cos(a)*(.65+.35*u)+1.4*(1-u),.07+(5.+.8*sin(a*3.))*(1-u),1.4*sin(a)]]],
  ['grid',[14,.026,.55,(u,i,a,h)=>[h===1?i/2-3:6*u-3,.29+4.54*(h===1?u:(i-1)/12),.37*sin(6*u+a)]]],
  ['rays',[29,.065,.09,(u,i,a)=>[(.31+u*3.86)*cos(a),2.63+(.21+u*2.35)*sin(a),.8*sin(3*a)*u]]],
  ['lace',[4,.108,1.18,(u,i,a)=>[2.36*sin(3*tau*u+a*.15),2.43+2.15*sin(2*tau*u),1.12*cos(5*tau*u+a)]]],
  ['cage',[15,.068,-1.37,(u,i,a)=>polar(a+u*1.33,.21+sin(PI*u)*2.12,.06+4.93*u)]],
  ['snake',[7,.138,.37,(u,i,a)=>[2.27*sin(u*9.)+.36*cos(a),.15+u*4.97+.19*sin(a),1.51*cos(u*9.)+.33*sin(a)]]],
  ['shock',[4,.137,-.91,(u,i,a)=>polar(u*tau,1.48+i*.63,.16+.15*i+.09*sin(u*33.+i))]],
  ['flame',[20,.134,.79,(u,i,a)=>polar(a+.44*sin(9.*u+a),(.43+.49*(i%4))*(1-u*.8),.07+u*(2.5+2.31*sin(a*5.)**2))]],
  ['spokes',[22,.066,1.22,(u,i,a)=>polar(a,.32+3.26*u,.17+.36*(i%3)+.28*u)]],
  ['horizon',[32,.153,.47,(u,i,a)=>[i*.21-3.25,.25+u*(3.21+sin(i*.28)),1.29*cos(i*.24)+.17*sin(u*5.)]]],
  ['arms',[10,.099,2.8,(u,i,a)=>polar(a+6.2*u,.23+3.45*u,2.27+u*sin(a)*1.26+.53*cos(u*6.))]],
  ['bolt',[9,.04,.64,(u,i,a)=>polar(a+.4*sin(71.*u+a),2.85*(1.-u)**2+.33*sin(u*55+i),5.87-5.73*u)]],
  ['cannon',[11,.122,.01,(u,i,a)=>[(.18+.36*sin(u*9.))*sin(a+u*9.),2.79+.23*cos(a+u*7.)-.85*u,-4.76+8.37*u]]],
  ['sword',[8,.103,.38,(u,i,a,h)=>i<6?[h*(.18+.12*(i%3))*abs(sin(PI*u))**.52,.23+5.12*u,.22*cos(a)]:[h*1.36*u,4.27-.4*u,.03]]],
  ['feather',[22,.079]],
  ['snow',[18,.093,.23,(u,i,a,h)=>{
    const angle=tau*Math.floor(i/3)/6+.14,branch=i%3,rad=branch?1.19+.57*u:2.33*u
    const s=(branch-1.5)*u*(branch?1.36:0)
    return [cos(angle)*rad+sin(angle)*s,2.56+sin(angle)*rad-cos(angle)*s,0.]
  }]],
  ['scale',[9,.069,.29,(u,i,a,h)=>i===0?[0.,.17+4.96*u,0.]:i<3?[h*2.56*u,4.54-h*.31*u,0.]:i<7?[h*(2.56+(.82*cos(a*3.))*u),4.54-h*.31-3.*u,0.]:[2.56*h+cos(u*tau)*1.01,1.54-h*.31-.41*sin(PI*u)**2,sin(u*tau)]]],
  ['portal',[8,.061,.17,(u,i)=>[(1.55+i*.129)*cos(u*tau),2.51+(1.38+i*.149)*sin(u*tau),-1.4+i*.357]]],
  ['harp',[16,.034,.44,(u,i,a)=>[(i-7.5)*.28+.18*sin(u*12.+a),.22+u*(3.78+1.3*sin(a)),.52*sin(a)]]],
  ['orbit',[5,.055,1.33,(u,i,a)=>[2.61*cos(tau*u),2.51+sin(a)*sin(tau*u)*2.12,2.13*cos(a)*sin(tau*u)]]],
  ['scythe',[3,.19,.11,(u,i,a)=>[2.92*cos(u*4.16-.46),2.44+2.22*sin(u*4.16-.46)+i*.12,1.22*sin(PI*u)]]],
  ['fan',[14,.083,.34,(u,i,a)=>[(i-6.5)*.6*u,.24+u*(3.55+1.76*sin(i*.238)),sin(a)*u]]],
  ['coil',[4,.081,2.4,(u,i,a)=>polar(a+13.*u,.2+3.14*u,.14+.64*(1-u))]],
  ['jet',[18,.129,.15,(u,i,a,h)=>[h*(.46+2.99*u)+.31*cos(3*a+9*u),4.09-3.85*u+.44*sin(9*u+a)*u,.72*sin(a)+u*.82]]],
  ['whip',[5,.19,-.12,(u,i,a)=>[(u-.5)*8.,2.55+sin(11*u+i*.22)*1.44,.69*cos(15*u+a)+u]]],
  ['ink',[4,.25,.22,(u,i,a)=>[3.28*sin(6.7*u+.14*i)*cos(3.*u),2.57+2.18*cos(9.*u+.06*i),1.31*sin(11.*u+a*.06)]]],
  ['inferno',[24,.181,-2.36,(u,i,a)=>polar(a+u*5.7+.31*sin(u*13.+i),(.4+i%5*.42)*(.91+.42*sin(9.*u+a)),.07+u*(5.17+1.1*cos(4*a)))]],
  ['vortex',[16,.116,1.22,(u,i,a)=>[2.26*cos(a+2.39*u)*(1.+.26*u),2.66+2.02*sin(a+2.39*u)*(1.+.21*u),.6*sin(6.*u+a)]]],
  ['pump',[15,.115,-.32,(u,i,a)=>polar(a+sin(22*u)*.047,2.1-.39*cos(3*a),.16+u*(4.15+1.38*cos(3*a)))]],
  ['wavefront',[16,.13,.14,(u,i,a)=>[3.28*cos(a),.19+u*(3.74+.84*cos(2*a)),sin(a)+2.71*sin(3.91*u-.29)]]],
  ['burst',[29,.145,.83,(u,i,a)=>polar(a+.38*u,.14+u*(2.83+.77*sin(7.*a)),.21+(1.51+sin(a*8.)*.68)*u*(8.-7.58*u))]],
  ['prongs',[6,.25,-.2,(u,i,a,h)=>[h*(.6+.54*(i%3)+sin(PI*u)*1.58),4.58-u*4.32,.5-2.*u+2.*sin(3.56*u)]]],
  ['blaze',[26,.13,.91,(u,i,a)=>polar(a+.41*sin(4.6*u),.38+2.96*pow(u,2.),4.44-4.37*u+.3*sin(6*u+a))]],
  ['firewall',[26,.16,.29,(u,i,a)=>[.27*i-3.45+.22*sin(12*u+2*a),.15+u*(2.79+2.4*sin(5.*a)**2),sin(a+u*2.)]]],
  ['meteor',[12,.11,.08,(u,i,a)=>[4.13*(1-u)+.59*cos(9.*u+a),5.72-5.31*u,-2.67+2.9*u+.58*sin(a+9.*u)]]],
  ['pyramid',[12,.068,.59,(u,i,a)=>polar(PI*.5*(i%4),3.14*(1.-u),.21+u*(4.71-.51*Math.floor(i/4)))]],
  ['crown',[14,.1,-.77,(u,i,a)=>polar(a+u*tau/14,1.8+1.33*sin(PI*u),2.13+(1.36+i%2*.87)*sin(PI*u))]],
  ['lacework',[10,.071,.04,(u,i,a)=>[2.45*sin(PI*u)*cos(a+.55*sin(6.28*u)),2.67+2.45*sin(PI*u)*sin(a+.55*sin(6.28*u)),.37*cos(u*tau)]]],
  ['starseal',[7,.083,.05,(u,i,a)=>[2.43*(cos(a)*(1.-u)+cos(a+tau*3/7)*u),2.67+2.43*(sin(a)*(1.-u)+sin(a+tau*3/7)*u),.04]]],
  ['orrery',[7,.073,-1.37,(u,i,a)=>[3.*cos(u*tau)*cos(a)-sin(a)*sin(u*tau),2.61+2.17*sin(u*tau),3.*cos(u*tau)*sin(a)+cos(a)*sin(u*tau)]]],
  ['thorn',[24,.116,1.34,(u,i,a)=>polar(a+.36*sin(u*PI),2.68-.71*u*u,.05+(.7+u)*(2.18+1.12*(i%2))*u)]],
  ['sigils',[24,.055,.87,(u,i,a)=>polar(a+.19*(u-.5),2.32+.34*sin(9.42*u),1.47+.84*cos(6.28*u)+1.61*(i%2))]],
  ['rings',[7,.063,-.42,(u,i,a)=>polar(tau*u,1.43+1.29*sin(PI*i/6),.17+i*.7)]],
  ['spire',[8,.095,1.2,(u,i,a)=>polar(a+1.71*u,.28+2.18*abs(2.*u-1.)**4,.09+u*5.82)]]
])

export function compileScore(score,{kind,style,eco,pathSegments,density,random,seed=1,hold}){
  const stars=[],stones=[],masks=[],points=[],dirs=[],uvs=[],states=[],indices=[]
  const schedules=spellSchedule(kind)
  // `way` in place of a spin marks what flies, `motes` 0 leaves the sparks out.
  const pen=(tick,count,width,spin,path,{window=schedules[tick],way,share=1,motes=1}:{
    window?:number[],way?:(index:number)=>number,share?:number,motes?:number
  }={})=>{
    const [start,span]=window
    const N=max(5,Math.round(pathSegments*share)),weight=style===3?1.26:style===2?1.18:style===1?.79:1.
    for(let i=0;i<count;i++){
      const sign=i%2===0?1:-1,offset=motes?random():(i*.618+.31)%1,a=tau*i/count
      let front=path(0,i,a,sign),back=front
      const nstars=motes&&Math.ceil((9+58*min(1,width*6))*density),flown=way?.(i)
      const v0=points.length/3,first=start+offset*.035*span
      for(let j=0;j<=N;j++){
        const f=j/N,next=j===N?front:path((j+1)/N,i,a,sign)
        for(let side=-1;side<=1;side+=2){
          points.push(...front)
          dirs.push(next[0]-back[0],next[1]-back[1],next[2]-back[2])
          uvs.push(f,side,width*weight,offset)
          states.push(first,span-.035*span,flown??spin,tick)
        }
        if(j<N){
          const k=v0+j*2
          indices.push(k,k+1,k+2,k+2,k+1,k+3)
        }
        back=front;front=next
      }
      for(let j=0;j<nstars;j++){
        const x=random(),p=path(x,i,a,sign)
        stars.push(...p,.008+.028*random()**3,first,span,flown??spin,x,random(),random(),random(),flown==null?0:20+tick)
      }
    }
  }
  function cue(key,stage){
    const [start,span]=schedules[stage]
    // The contact plate is evaluated on the ground, independently of camera tilt.
    // Its bright rim first opens just as the tip reaches the target.
    const impactAge={bolt:.39,meteor:.39,bladeRain:.5,detonate:.13,shock:.19,teeth:.13}[key]
    if(impactAge){
      const size=key==='detonate'?4.87:key==='bolt'?2.46:3.47
      const delay=impactAge-.038
      masks.push(0,.078,0,size,start+delay*span,span*.48,15,random(),1,-.4,0,0)
    }
    const type=glyphOps.indexOf(key),rock=stoneOps.indexOf(key),dust=dustOps.indexOf(key)
    if(['flame','inferno','firewall','blaze','jet'].includes(key)){
      const plume=(x,y,size,tilt)=>masks.push(x,y,-.55,size,start,span,14,random(),0,tilt,0,0)
      if(key==='jet'){
        plume(-1.88,2.18,2.51,-.67)
        plume(1.88,2.18,2.51,.67)
      }else if(key==='firewall'){
        plume(-1.81,1.88,2.12,.15)
        plume(1.81,1.88,2.12,-.15)
        if(!eco)plume(0.,2.1,2.37,0)
      }else plume(0,2.29,key==='inferno'?3.26:2.52,0)
    }
    if(type!==-1){
      const size=[1.49,1.84,2.1,1.11,2.7,3.8,2.41,2.,1.95,2.5,2.,2.15,2.5,3.15][type]
      const y=type===5?.08:type===8?1.89:type===4?3.11:type===13?2.16:2.55
      masks.push(0,y,-.46,size,start,span,type,random(),0,1,1,0)
      if(type===13){
        for(let i=0;i<268*density;i++){
          const a=tau*random(),d=.61+.73*random()
          stars.push(d*cos(a),1.81,d*sin(a),.024+.036*random(),start,span,0,random(),random(),random(),random(),6)
        }
      }
      if(type===12)for(let k=0;k<3;k++)masks.push(0,.15+1.58*k,-.05,size*(.76+k*.12),start+span*k*.052,span*(1-k*.052),12,random(),1,-1+k,2,k)
      if(type===0||type===1||type===2||type===6||type===12)
        for(let i=0;i<155*density;i++){
          const a=random()*tau,d=size*(.55+.47*random())
          stars.push(cos(a)*d,y+sin(a)*d,.23,.015+.02*random(),start,span,0,random(),random(),random(),random(),type===1?9:0)
        }
      return
    }
    if(rock!==-1){
      const count=rock===0?1:max(6,Math.round([1,15,24,46,16,112,25,11][rock]*(rock===4?1:density)))
      for(let i=0;i<count;i++){
        const a=tau*i/count,sz=random()
        stones.push(a,sz,random(),random(),start,span,rock,i/count,random(),random(),random(),random())
      }
      return
    }
    if(dust!==-1){
      const count=[440,580,511,306,620,702,58,760][dust]
      for(let i=0;i<count*density;i++){
        const a=random()*tau,d=random(),b=random()
        stars.push(cos(a)*d,dust===5?1.68:0.,sin(a)*d,dust===6?.75:.016+.043*b*b,start,span,0,random(),random(),random(),b,dust+1)
      }
      return
    }
    const stroke=strokes.get(key)
    if(!stroke)throw Error('Unknown mythos cue '+key)
    if(flies(key)){
      const window=flightWindow(kind,stage,key,hold),[count,width,,path]=stroke
      if(path)pen(stage,...stroke,{window,way:i=>onWing((i>>1)/(count/2-1))})
      else{
        const loose=looseFeathers(seed+stage)
        pen(stage,count,width*.56,0,(u,i)=>loose[i].wake(u),{window,way:onWake,share:.7})
        pen(stage,count,width*1.7,0,(u,i)=>loose[i].plume(u),{window,way:onPlume,share:.24,motes:0})
      }
      return
    }
    pen(stage,...stroke)
  }
  score.split(' ').forEach((beat,k)=>beat.split('+').forEach(op=>cue(op,k)))
  return {stars,stones,masks,points,dirs,uvs,states,indices}
}
