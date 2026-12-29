import {track} from '../timing.js'
import {COMETS} from './feathers.js'
import {FIVES,LATERS,SHOTS} from './flights.js'
import {phantom} from './phantom.js'
import {BEAT,DUEL,PITCH,SIGNS,eased,held,signAt,struck} from './score.js'
import {BOLTS_AT} from './wards.js'
import {LINES} from './water.js'

// How the two who call act. Everything they do drives what happens: they fight
// each other first, then a claw writes each sign, both arms lift the stones,
// push the wheels together, tear the summons out and then throw every blow of
// the fight above them. `x` of a hand counts away from the body.
const {take,bolts,comets,lines,meetsA,writes,tears,builds,meets,hushes,bird,dragon,faces,cries,rushes,hitA,hitB,hitC,rains,pierces,sweeps,swept,flames,breaks,storms,five,locks,crash,duels,gathers2,widens,gears,bursts,reborn,drinks,again,winds,above,last,fades,one}=DUEL
// [second, right hand x y z, left hand x y z]
const thrust=(t,left=false)=>[[t-.26,.66,2.62,-.12,.60,1.96,.12],[t+.07,.18,2.44,1.08,.60,2.02,.18],[t+.55,.46,2.30,.62,.56,2.10,.36]].map(([a,x,y,z,u,v,w])=>left?[a,u,v,w,x,y,z]:[a,x,y,z,u,v,w])
const same=(t,x,y,z)=>[t,x,y,z,x,y,z]
const script=storm=>{
  const born=storm?dragon:bird,ring=k=>builds+BEAT*2*k,wards=storm?[comets-.35,lines-.15]:[bolts-.4,comets-.75]
  const keys=[same(0,.42,1.78,.34),same(wards[0],.34,2.24,.98),same(wards[1],.36,2.20,.94),
    // The lines: scooped up from the water and thrown.
    ...LINES.flatMap((t,k)=>[same(t-.22,.62,1.36,.10),[t+.10,.24,2.60,1.02,.66,1.9,.2],[t+.7,.5,2.2,.5,k%2?.3:.5,2.2,.6]]),
    same(meetsA-.85,.20,2.05,.40),same(meetsA-.72,.20,2.36,1.08),same(meetsA-.06,.22,2.40,1.12),same(meetsA+.12,.90,2.50,-.20),
    [writes+.35,.40,2.05,.62,.50,1.80,.36],[tears-.25,.42,2.15,.70,.55,1.95,.42],same(tears+.15,.46,1.62,.58),same(tears+.9,.74,2.92,.42),same(builds-.3,.70,2.86,.40),
    ...[0,1,2].flatMap(k=>[[ring(k)+.12,.12,2.20,.58,.12,2.12,.62],same(ring(k)+.52,.96,2.42+.12*k,.30)]),
    same(meets-.12,.62,2.20,.05),same(meets+.08,.27,2.36,.98),same(hushes-.35,.25,2.42,1.04),same(hushes+.1,.13,2.06,.44),
    same(born-.10,.15,2.00,.40),same(born+.12,.92,3.16,.12),same(born+1.1,.86,3.04,.20),same(faces,.62,2.5,.4),same(cries+(storm?1.6:0)+.1,.84,2.96,-.10),...thrust(rushes+.3),
    ...thrust(hitA+1.2,true),...thrust(hitB-.4),...thrust(hitC-.4,true),...(storm?[]:[same(rains+.3,.7,2.9,.0),same(rains+.8,.4,2.5,.95),same(rains+3,.6,2.8,.4),same(rains+4.2,.35,2.5,.95)]),...thrust(pierces-.1),
    ...(storm?[same(sweeps-.2,.5,2.6,-.1),[sweeps+.1,.16,2.40,1.10,.5,2.1,.4],[swept,.30,2.30,1.06,.5,2.1,.4]]:[same(flames,.3,2.0,.3),same(flames+.3,.24,2.38,1.08),same(breaks-.4,.26,2.40,1.10)]),...(storm?[]:thrust(breaks,true)),
    ...(storm?[same(storms-.5,.6,3.2,.0),same(storms+.1,.5,1.5,.9),same(storms+1.4,.72,3.2,-.05),same(storms+1.7,.55,1.5,.9)]:[same(storms+1,.5,2.2,.5)]),...FIVES.flatMap((t,i)=>thrust(t,i%2>0).slice(0,2)),
    same(locks+.3,.14,2.36,.86),same(crash-.3,.12,2.30,.80),same(crash+.12,.20,2.10,.42),same(crash+1.6,.42,1.8,.3),...SHOTS.filter(q=>q.s===storm).flatMap((q,i)=>thrust(q.from+.06,i%2>0)),
    same(gathers2+1.4,.60,2.2,-.10),same(widens-1.75,.14,2.0,.28),same(widens-1.55,.22,2.36,1.02),same(widens-.05,.24,2.36,1.02),same(widens+.1,.27,2.46,1.10),same(gears-.1,.26,2.44,1.08),same(gears+.1,.24,2.50,1.14),same(bursts-.05,.25,2.48,1.12),same(bursts+.14,.98,2.70,-.44),same(bursts+1.2,.60,1.7,.10),
    ...(storm?[same(drinks-.4,.4,1.7,.4),same(drinks+.2,.92,3.16,.05),same(again-.8,.88,3.10,.10)]:[same(reborn-.3,.40,1.4,.4),same(reborn+.1,.95,3.18,.10),same(reborn+2,.86,3.04,.15)]),...LATERS.flatMap((t,i)=>thrust(t,i%2>0)),
    same(winds+.2,.70,2.8,.3),same(above-.3,.80,3.1,.2),same(last-1.4,.62,3.0,.3),same(last+.1,.18,2.4,.66),same(fades,.14,2.34,.56),same(one,.46,1.80,.26),same(take,.44,1.76,.24)].sort((a,b)=>a[0]-b[0])
  // Two hands cannot be in two places: of marks that fall together the later stays.
  return keys.filter((k,i)=>i===keys.length-1||keys[i+1][0]-k[0]>.05)
}
const lean=track([[0,0],[bolts,.06],[lines-.2,-.08],[lines+.1,.16],[meetsA-.7,.24],[meetsA-.03,.30],[meetsA+.14,-.26],[writes+.7,.04],[tears+.1,.14],[tears+.9,-.10],[builds,-.05],[meets-.1,-.10],[meets+.1,.26],[hushes-.2,.30],[hushes+.15,.12],[bird-.05,.16],[bird+.2,-.24],[cries-.1,-.20],[rushes,.10],[rushes+.4,.20],[hitA,.20],[hitA+.4,-.12],[hitB-.3,.18],[hitC,.12],[rains+1,-.06],[pierces,.16],[sweeps,.14],[swept,.20],[flames,-.10],[flames+.4,.26],[breaks,-.16],[storms,-.10],[five,.16],[locks,.10],[crash-.1,.18],[crash+.14,-.34],[crash+1.6,.10],[duels,.10],[gathers2,.05],[gathers2+1.4,-.18],[widens-1.5,.14],[widens-.04,.18],[widens+.1,.10],[widens+.6,.32],[gears,.36],[gears+.12,.22],[gears+.6,.40],[bursts-.05,.42],[bursts+.14,-.38],[bursts+1.4,.18],[reborn,-.18],[drinks,-.20],[again,.14],[winds,.05],[above,-.22],[last-.1,-.22],[last+.12,.10],[fades,-.08],[one,.05],[take,.05]])
const nod=track([[0,.06],[bolts,-.02],[meetsA,-.06],[writes+.4,.02],[tears,.10],[tears+.9,-.22],[builds,-.10],[meets,.10],[hushes+.1,.30],[bird-.05,.34],[bird+.2,-.34],[cries,-.28],[rushes,-.18],[hitA,-.22],[rains,-.36],[pierces,-.30],[sweeps,-.06],[flames,-.22],[storms,-.40],[five,-.34],[locks,-.42],[crash,.02],[crash+1.6,.12],[duels,-.26],[widens-1.5,-.22],[bursts-.05,-.20],[bursts+.15,-.40],[bursts+1.4,.24],[reborn+.1,-.36],[again,-.36],[above,-.50],[last,-.52],[last+.3,.10],[fades+.4,-.10],[take,.16]])
export function duelists(group,{uniforms,detail,signs},sides=[0,1]){
  const all=sides.map(storm=>{
    const keys=script(storm),of=k=>track(keys.map(v=>[v[0],v[k]])),ways=[1,2,3,4,5,6].map(of),s=storm?1:-1
    // What the claw strikes at: first the other mage, then the lake.
    const lit=Array.from({length:SIGNS},(_,i)=>signAt(i,storm).lit),thrown=storm?BOLTS_AT:COMETS.map(t=>t-.62),throws=[thrown[0]-.3,thrown.at(-1)+.25],show=phantom(group,{kind:storm,uniforms,detail,signs})
    const pose={at:[0,0,0],yaw:-s*(Math.PI/2-.42),wind:[0,0,0],hands:[[0,0,0],[0,0,0]],head:[0,0]}
    return T=>{
      const early=T<lines,beats=early?thrown:lit,strike=beats.reduce((n,t)=>Math.max(n,struck(t-.03,.13,T)),0)*(T<tears?1:0),count=beats.findLastIndex(t=>t<=T+.1),born=storm?dragon:bird
      const strain=eased(meets,hushes,T)*(1-eased(hushes,hushes+.1,T))+.8*eased(meetsA-.7,meetsA-.6,T)*(1-eased(meetsA-.02,meetsA,T))+1.3*eased(widens-.05,widens+.1,T)*(1-eased(bursts-.02,bursts,T)),shake=k=>strain*.022*Math.sin(T*(53+k*7)+k*2)
      const h=ways.map((w,k)=>w(T-(k>2?.03:0))+shake(k))
      const writing=early?eased(throws[0],throws[0]+.2,T)*(1-eased(throws[1],throws[1]+.2,T)):eased(writes+.15,writes+.4,T)*(1-eased(tears-.2,tears,T))
      if(writing>0){const a=(count+1)*2.4;h[0]+=writing*(.22*Math.cos(a)+.05);h[1]+=writing*(.30*Math.sin(a*.7)-.34*strike+.25);h[2]+=writing*(early?.45:.22)*strike}
      pose.hands[0][0]=-h[0];pose.hands[0][1]=h[1];pose.hands[0][2]=h[2];pose.hands[1][0]=h[3];pose.hands[1][1]=h[4];pose.hands[1][2]=h[5]
      const after=(t,lasts)=>struck(t,lasts,T),blown=[[meetsA,.8,.4],[bird,1.1,.5],[dragon,.8,.5],[hitA,.5,.4],[hitB,.6,.4],[breaks,.3,.4],[crash,1.7,.6],[bursts,1.8,.7],[reborn,.9,.5],[last,.8,.6]].reduce((n,[t,much,lasts])=>n+much*after(t,lasts),0)
      // The gale out of the middle tears at them, strongest in a blow.
      const gale=.34+.12*Math.sin(T*1.9+storm)+.25*eased(tears,meets,T)+.50*strain+blown
      const pushed=.75*eased(widens,widens+.4,T)*(1-eased(bursts+2,reborn+1.6,T))+1.6*after(bursts+.02,.6)+1.3*after(crash+.02,.55)+.5*after(meetsA,.3)
      const up=.10*Math.sin(T*1.55+storm*1.7)+.05*Math.sin(T*2.7)+.30*eased(tears+.2,tears+1.0,T)*(1-eased(fades,one,T))+.25*eased(born,born+.3,T)*(1-eased(rushes,rushes+1,T))
      pose.at[0]=s*(PITCH+.9*held(pushed));pose.at[1]=.62+up;pose.at[2]=0
      pose.lean=lean(T)-.10*after(bursts,.4);pose.stream=.30+.75*Math.min(2,gale);pose.grip=1-.75*eased(hushes-.2,hushes+.1,T)*(1-eased(born-.05,born+.05,T))
      const side=.14*Math.sin(T*1.3+storm*2);pose.wind[0]=side+.10*Math.sin(T*2.9);pose.wind[2]=-(.12+.42*Math.min(1.8,gale))
      pose.head[0]=.12*Math.sin(T*.9+storm*3)-.15*writing*Math.cos((count+1)*2.4)*(early?0:1);pose.head[1]=nod(T)
      const drained=eased(hushes,hushes+.1,T)*(1-eased(born-.03,born,T)),calls=after(born,.5)+(storm?after(drinks,.6):after(reborn,.6))
      pose.power=Math.min(1.6,.28+.7*strike+.35*eased(tears,meets,T)+.5*strain+calls+.6*after(widens,.4)+.6*after(gears,.4)-.45*drained-.35*eased(fades,one,T))
      pose.fire=Math.min(1.5,.62+.30*eased(tears,meets,T)+.40*strain+.45*calls+.35*strike-.35*drained-.22*eased(fades,one,T))
      show(pose)
    }
  })
  return {tick(T){for(const act of all)act(T)}}
}
