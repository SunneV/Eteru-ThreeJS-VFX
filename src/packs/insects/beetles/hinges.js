import {bell,clamp,hz,joint,mix,smooth} from '../../../shared/meadow/motion.js'

// A small elastic release of the folded packet precedes the first beats.
// The folded tip opens last. After contact the covers catch the leading
// edges and guide them back, while the abdomen takes up the remaining silk.
export function hinges(form,profile,p,mass,{land,walk,open,fan,lift}){
  const left=joint(1),right=joint(1),root=joint(1),elbow=joint(1),tip=joint(1)
  const spar=joint(),web=joint()
  const slip=form==='rosechafer',stag=form==='stagbeetle'
  const duration=walk-land,span=fan-open
  const pause=slip?.223:stag?.439:.481
  const preload=slip?.023:.119
  const start=slip?open+.033:fan-.217
  const strain=clamp(.19*(mass/profile.mass-1),-.042,.049)
  const plate=(t,after,delay)=>{
    const close=1-smooth(.292+delay,.862+delay,after)
    return close+smooth(open+delay,open+span*.583+delay,t)
  }
  return (f,t,rise)=>{
    const after=(t-land)/duration
    const thrust=bell((t-lift+.11)*7)
    const hold=1-.041*thrust-.053*smooth(lift+.23,lift+.74,t)
    // Cetonia raises only the lateral lip of each cover about the closed
    // midline. Its wing travels through a subhumeral notch.
    f.left=slip?0:Math.max(0,left.step(plate(t,after,-p.stagger)*hold,291,24,mass))
    f.right=slip?0:Math.max(0,right.step(plate(t,after,p.stagger)*hold,293,24,mass))
    f.slot=slip?1-smooth(.438,.852,after)+smooth(open-.071,fan+.042,t):0
    const released=smooth(start,start+preload,t)
    const swing=smooth(fan-.067,fan+(slip?.241:.391)+strain,t)
    const close=1-smooth(slip?.389:.349,slip?.783:.732,after)
    const free=slip?1:smooth(.714,.926,Math.min(f.left,f.right))
    const target=close+free*(pause*released+(1-pause)*swing)
    const moving=1-smooth(.821,.977,after)+smooth(start-.142,start,t)
    f.sweep=clamp(root.step(target,794,31,mass),0,1.021)*moving
    const unlocked=slip?smooth(.61,.812,f.sweep):free
    const spread=unlocked*smooth(fan+.019,fan+.322+strain,t)
    const unfurl=free*smooth(fan+.195,fan+.543+strain,t)
    f.inner=clamp(elbow.step(1-smooth(.224,.551,after)+spread,643,32,.81*mass))
    f.outer=clamp(tip.step(1-smooth(.111,.409,after)+unfurl,467,21,.75*mass))
    f.drive=1-smooth(land-.153,land+.243,t)+smooth(fan+.483,lift-.038,t)
    const tremor=smooth(fan-.099,fan+.229,t)*(1-smooth(fan+.463,lift-.038,t))
    f.prime=free*tremor*(slip?.331:.496)
    const beat=profile.beat*p.rhythm+.241*clamp(rise,0,3)+.53*thrust+.37*(mass-profile.mass)
    f.phase+=Math.PI*2*mix(.83,beat,clamp(f.drive+1.53*f.prime))/hz
    const lead=spar.step(f.phase,26900,179)
    f.lag=web.step(lead,15531,127,p.span*.57)-lead
    f.clearance=1-smooth(.62,.95,after)-smooth(lift+.043,lift+.531,t)+smooth(fan-.241,fan+.038,t)
  }
}
