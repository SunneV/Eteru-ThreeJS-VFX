import {track} from '../timing.js'
import {phantom} from './phantom.js'
import {BEAT,DUEL,PITCH,SIGNS,eased,held,signAt,struck} from './score.js'

// How the two who call act. Everything they do drives what happens: a claw
// writes each sign, both arms lift the stones, open ring after ring, push the
// wheels together, tear the summons out and then press with all they have
// behind the beams. `x` of a hand counts away from the body.
const {take,writes,tears,builds,meets,hushes,bird,dragon,stops,cries,charges,passes,misses,above,falls,locks,parts,draws,spits,widens,bursts,climbs,folds,hits,fades}=DUEL
// [second, right hand x y z, left hand x y z]
const script=storm=>{
  const born=storm?dragon:bird,ring=k=>builds+BEAT*2*k
  return [[0,.42,1.78,.34,.42,1.78,.34],[writes-.1,.40,2.05,.62,.50,1.80,.36],[tears-.25,.42,2.15,.70,.55,1.95,.42],
    [tears+.15,.46,1.62,.58,.46,1.62,.58],[tears+.9,.74,2.92,.42,.74,2.92,.42],[builds-.3,.70,2.86,.40,.70,2.86,.40],
    ...[0,1,2].flatMap(k=>[[ring(k)+.12,.12,2.20,.58,.12,2.12,.62],[ring(k)+.52,.96,2.42+.12*k,.30,.96,2.42+.12*k,.30]]),
    [meets-.12,.62,2.20,.05,.62,2.20,.05],[meets+.08,.27,2.36,.98,.27,2.36,.98],[hushes-.35,.25,2.42,1.04,.25,2.42,1.04],[hushes+.1,.13,2.06,.44,.13,2.00,.44],
    [born-.10,.15,2.00,.40,.15,1.96,.40],[born+.12,.92,3.16,.12,.92,3.16,.12],[born+1.1,.86,3.04,.20,.86,3.04,.20],...(storm?[]:[[dragon+.4,.80,2.95,.24,.80,2.95,.24]]),
    [stops-.1,.80,2.90,.22,.80,2.90,.22],[stops+.1,.30,2.52,1.06,.70,1.96,-.16],[cries+1,.34,2.46,1.02,.66,1.92,-.10],
    [charges-.2,.62,2.75,-.10,.60,1.96,.10],[charges+.12,.20,2.40,1.08,.60,2.00,.20],[passes+.2,.95,2.20,.40,.20,2.34,.90],[passes+1.3,.55,2.60,.70,.80,2.20,.30],
    [misses-.1,.70,2.70,.10,.60,2.10,.30],[misses+.1,.28,2.52,1.06,.60,2.06,.20],[above+.1,.50,3.10,.50,.50,2.10,.50],[falls+.2,.46,1.70,.86,.60,1.90,.30],[locks,.36,2.20,.92,.36,2.20,.92],
    [parts-.05,.20,2.20,.90,.20,2.20,.90],[parts+.15,.96,2.50,.05,.96,2.50,.05],[draws+.5,.14,1.98,.26,.24,1.92,.20],[spits-.12,.12,1.96,.10,.22,1.90,.06],[spits+.08,.24,2.40,1.06,.26,2.34,1.04],
    [widens-.05,.24,2.38,1.00,.26,2.32,.98],[widens+.1,.27,2.46,1.10,.29,2.38,1.08],[bursts-.05,.25,2.48,1.12,.27,2.40,1.10],[bursts+.14,.98,2.72,-.42,.98,2.60,-.46],[bursts+1.2,.80,2.10,.10,.80,2.10,.10],
    [climbs+.6,.72,2.70,.36,.72,2.70,.36],[folds,.62,3.18,.34,.62,3.18,.34],[hits-.1,.50,3.10,.40,.50,3.10,.40],[hits+.08,.05,2.40,.62,.02,2.24,.66],[fades,.14,2.34,.56,.10,2.20,.60],[fades+1.4,.46,1.80,.26,.46,1.80,.26],[take,.44,1.76,.24,.44,1.76,.24]].sort((a,b)=>a[0]-b[0])
}
const lean=track([[0,0],[writes,.04],[tears+.1,.14],[tears+.9,-.10],[builds,-.05],[meets-.1,-.10],[meets+.1,.26],[hushes-.2,.30],[hushes+.15,.12],[bird-.05,.16],[bird+.2,-.24],[stops-.1,-.20],[stops+.12,.22],[charges,.16],[passes,.20],[passes+.5,-.05],[misses+.1,.14],[locks,.10],[parts-.05,.10],[parts+.14,-.22],[draws+.6,-.06],[spits-.1,-.12],[spits+.1,.22],[widens-.04,.22],[widens+.1,.12],[widens+.5,.34],[bursts-.05,.40],[bursts+.14,-.36],[bursts+1.2,-.05],[climbs+.6,-.10],[folds,-.18],[hits-.08,-.18],[hits+.10,.12],[hits+.5,-.16],[fades,-.08],[fades+1.4,.05],[take,.05]])
const nod=track([[0,.06],[writes,.02],[tears,.10],[tears+.9,-.22],[builds,-.10],[meets,.10],[hushes+.1,.30],[bird-.05,.34],[bird+.2,-.34],[stops,-.26],[stops+.2,-.12],[charges,-.10],[passes,.04],[above,-.40],[falls,-.30],[locks,-.22],[parts,.02],[draws+.6,.12],[spits,-.16],[bursts-.05,-.10],[bursts+.15,-.40],[climbs,-.30],[folds,-.48],[hits,-.30],[hits+.2,.10],[fades+.4,-.18],[take,.16]])
export function duelists(group,{uniforms,detail,signs},sides=[0,1]){
  const all=sides.map(storm=>{
    const keys=script(storm),of=k=>track(keys.map(v=>[v[0],v[k]])),ways=[1,2,3,4,5,6].map(of),s=storm?1:-1
    const lit=Array.from({length:SIGNS},(_,i)=>signAt(i,storm).lit),show=phantom(group,{kind:storm,uniforms,detail,signs})
    const pose={at:[0,0,0],yaw:-s*(Math.PI/2-.42),wind:[0,0,0],hands:[[0,0,0],[0,0,0]],head:[0,0]}
    return T=>{
      const strike=lit.reduce((n,t)=>Math.max(n,struck(t-.03,.13,T)),0)*(T<tears?1:0),last=lit.findLastIndex(t=>t<=T+.1),born=storm?dragon:bird
      const strain=eased(meets,hushes,T)*(1-eased(hushes,hushes+.1,T))+1.3*eased(widens-.05,widens+.1,T)*(1-eased(bursts-.02,bursts,T)),shake=k=>strain*.022*Math.sin(T*(53+k*7)+k*2)
      const h=ways.map((w,k)=>w(T-(k>2?.03:0))+shake(k))
      // The claw that writes jumps to each sign and strikes it.
      if(T>writes-.2&&T<tears){const a=(last+1)*2.4,w=eased(writes-.2,writes,T)*(1-eased(tears-.2,tears,T));h[0]+=w*(.22*Math.cos(a)+.05);h[1]+=w*(.30*Math.sin(a*.7)-.34*strike+.25);h[2]+=w*.22*strike}
      pose.hands[0][0]=-h[0];pose.hands[0][1]=h[1];pose.hands[0][2]=h[2];pose.hands[1][0]=h[3];pose.hands[1][1]=h[4];pose.hands[1][2]=h[5]
      // The gale out of the middle tears at them, strongest in a blow.
      const gale=.34+.12*Math.sin(T*1.9+storm)+.25*eased(tears,meets,T)+.50*strain+1.1*struck(bird,.5,T)*(T>bird?1:0)+.8*struck(dragon,.5,T)+.7*struck(stops,.4,T)+.6*struck(passes,.4,T)+.9*struck(parts,.4,T)+1.5*struck(bursts,.6,T)+1.7*struck(hits,.6,T)
      const pushed=.75*eased(widens,widens+.4,T)*(1-eased(bursts+1.4,climbs+1.6,T))+1.3*struck(bursts+.02,.55,T)+1.1*struck(hits+.02,.6,T)
      const up=.10*Math.sin(T*1.55+storm*1.7)+.05*Math.sin(T*2.7)+.30*eased(tears+.2,tears+1.0,T)*(1-eased(fades,fades+1.6,T))+.25*eased(born,born+.3,T)*(1-eased(stops,charges,T))
      pose.at[0]=s*(PITCH+.9*held(pushed));pose.at[1]=.62+up;pose.at[2]=0
      pose.lean=lean(T)-.10*struck(bursts,.4,T);pose.stream=.30+.75*gale;pose.grip=1-.75*eased(hushes-.2,hushes+.1,T)*(1-eased(born-.05,born+.05,T))
      const side=.14*Math.sin(T*1.3+storm*2);pose.wind[0]=side+.10*Math.sin(T*2.9);pose.wind[2]=-(.12+.42*Math.min(1.8,gale))
      pose.head[0]=.12*Math.sin(T*.9+storm*3)+(T>writes&&T<tears?-.30*Math.cos((last+1)*2.4)*.5:0);pose.head[1]=nod(T)
      pose.power=Math.min(1.6,.28+.7*strike+.35*eased(tears,meets,T)+.5*strain+1.0*struck(born,.5,T)+.7*struck(stops,.4,T)+.8*struck(widens,.4,T)-.45*eased(hushes,hushes+.1,T)*(1-eased(born-.03,born,T))-.35*eased(fades,fades+1.6,T))
      pose.fire=Math.min(1.5,.62+.30*eased(tears,meets,T)+.40*strain+.45*struck(born,.6,T)+.35*strike-.35*eased(hushes,hushes+.1,T)*(1-eased(born-.03,born,T))-.22*eased(fades,fades+1.8,T))
      show(pose)
    }
  })
  return {tick(T){for(const act of all)act(T)}}
}
