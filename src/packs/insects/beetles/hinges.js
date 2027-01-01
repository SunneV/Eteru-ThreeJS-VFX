import {bell,clamp,hz,joint,mix,smooth} from '../../../shared/meadow/motion.js'

export function hinges(form,profile,p,mass,{land,walk,open,fan,lift}){
  const left=joint(1),right=joint(1),elbow=joint(1),tip=joint(1)
  const spar=joint(),web=joint()
  const slip=form==='rosechafer'
  const duration=walk-land
  const caseSpan=fan-open
  return (f,t,rise)=>{
    const after=(t-land)/duration
    const thrust=bell((t-lift+.11)*7)
    const close=(1-smooth(.565,.88,after))
    const liftCase=delay=>close+smooth(open+delay,open+caseSpan*.693+delay,t)
    const hold=1-.065*thrust-.096*smooth(lift+.23,lift+.74,t)
    // Cetonia uses the permanent scallop beneath the shoulder. Lock both
    // elytra on the abdomen for the entire take, even at full wing speed.
    f.left=slip?0:Math.max(0,left.step(liftCase(-p.stagger)*hold,261,23,mass))
    f.right=slip?0:Math.max(0,right.step(liftCase(p.stagger)*hold,269,23,mass))
    f.sweep=1-smooth(.263,.62,after)+smooth(fan-.159,fan+.263,t)
    f.inner=elbow.step(1-smooth(.184,.486,after)+smooth(fan+.019,fan+.382,t),597,31,.81*mass)
    f.outer=tip.step(1-smooth(.096,.308,after)+smooth(fan+.17,fan+.619,t),563,24,.75*mass)
    f.drive=1-smooth(land-.172,land+.246,t)+smooth(fan+.663,lift-.038,t)
    const beat=profile.beat*p.rhythm+.241*clamp(rise,0,3)+.53*thrust+.37*(mass-profile.mass)
    f.phase+=Math.PI*2*mix(.83,beat,f.drive)/hz
    const lead=spar.step(f.phase,26900,179)
    f.lag=web.step(lead,15531,127,p.span*.57)-lead
    f.clearance=1-smooth(.62,.95,after)-smooth(lift+.043,lift+.531,t)+smooth(fan-.241,fan+.038,t)
  }
}
