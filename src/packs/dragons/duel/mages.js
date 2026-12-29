import {Vector3} from 'three'
import {track} from '../timing.js'
import {COMETS} from './feathers.js'
import {FIVES,LATERS,SHOTS,birdAt,dragonAt} from './flights.js'
import {CHANNELS,gesture} from './gesture.js'
import {phantom} from './phantom.js'
import {BEAT,DUEL,PITCH,SIGNS,eased,held,signAt,struck} from './score.js'
import {BOLTS_AT} from './wards.js'
import {LINES,rideAt} from './water.js'

// How the two who call act, and gesture.js gives it weight. Everything they do drives what happens: they fight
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
// The strokes of each hand that throw something: fire gathers in it before.
const throwsOf=storm=>{
  const both=t=>[[t,0],[t,1]],one1=(t,left)=>[[t,left?1:0]],thrown=storm?BOLTS_AT:COMETS.map(t=>t-.62)
  return [...thrown.map(t=>[t,0]),...LINES.map(t=>[t+.10,0]),...both(meetsA-.72),...one1(rushes+.37),...one1(hitA+1.27,1),...one1(hitB-.33),...one1(hitC-.33,1),...one1(pierces-.03),...(storm?one1(sweeps+.1):[...both(flames+.3),...one1(breaks+.07,1)]),...FIVES.map((t,i)=>[t+.07,i%2]),...SHOTS.filter(q=>q.s===storm).map((q,i)=>[q.from+.13,i%2]),...both(widens-1.55),...both(bursts+.05),...both((storm?dragon:bird)+.1),...both(storm?drinks+.2:reborn+.1),...LATERS.map((t,i)=>[t+.07,i%2])]
}
const {HAND,TURN,LEAN,SWAY,LUNGE,LOOK,WIND,GRIP}=CHANNELS,LATE=.062,SIZE=1.1
export function duelists(group,{uniforms,detail,signs},sides=[0,1]){
  const p=new Vector3(),all=sides.map(storm=>{
    const keys=script(storm),of=k=>track(keys.map(v=>[v[0],v[k]])),ways=[1,2,3,4,5,6].map(of),s=storm?1:-1,YAW=-s*(Math.PI/2-.42),born=storm?dragon:bird
    // What the claw strikes at: first the other mage, then the lake.
    const lit=Array.from({length:SIGNS},(_,i)=>signAt(i,storm).lit),thrown=storm?BOLTS_AT:COMETS.map(t=>t-.62),span=[thrown[0]-.3,thrown.at(-1)+.25],show=phantom(group,{kind:storm,uniforms,detail,signs,size:SIZE})
    // `shoved` sets a mass going, so it takes a moment.
    const after=(t,lasts,T)=>struck(t,lasts,T),shoved=(t,lasts,T)=>eased(t,t+.22,T)*struck(t,lasts,T),fires=throwsOf(storm)
    const strainAt=T=>eased(meets,hushes,T)*(1-eased(hushes,hushes+.1,T))+.8*eased(meetsA-.7,meetsA-.6,T)*(1-eased(meetsA-.02,meetsA,T))+1.3*eased(widens-.05,widens+.1,T)*(1-eased(bursts-.02,bursts,T))
    const blownAt=T=>[[meetsA,.8,.4],[bird,1.1,.5],[dragon,.8,.5],[hitA,.5,.4],[hitB,.6,.4],[breaks,.3,.4],[crash,1.7,.6],[bursts,1.8,.7],[reborn,.9,.5],[last,.8,.6]].reduce((n,[t,much,lasts])=>n+much*after(t,lasts,T),0)
    const galeAt=T=>.34+.12*Math.sin(T*1.9+storm)+.25*eased(tears,meets,T)+.50*strainAt(T)+blownAt(T)
    const strikeAt=T=>(T<lines?thrown:lit).reduce((n,t)=>Math.max(n,struck(t-.03,.13,T)),0)*(T<tears?1:0)
    // How far one of its fires has come: it gathers, stands for a blink, is gone.
    const heldFire=(k,T)=>fires.reduce((n,[t,hand])=>hand!==k||T<t-.6||T>t+.2?n:Math.max(n,eased(t-.55,t-.06,T)*(1-eased(t,t+.14,T))),0)
    const h=[0,0,0,0,0,0]
    const moves=gesture('mage'+storm,take,(t,to)=>{
      // A spring comes late by its own time: it is told earlier.
      const T=t+LATE,early=T<lines,count=(early?thrown:lit).findLastIndex(b=>b<=T+.1),strike=strikeAt(T),strain=strainAt(T),blown=blownAt(t)
      ways.forEach((w,k)=>{h[k]=w(T)})
      const writing=early?eased(span[0],span[0]+.2,T)*(1-eased(span[1],span[1]+.2,T)):eased(writes+.15,writes+.4,T)*(1-eased(tears-.2,tears,T))
      if(writing>0){const a=(count+1)*2.4;h[0]+=writing*(.22*Math.cos(a)+.05);h[1]+=writing*(.30*Math.sin(a*.7)-.34*strike+.25);h[2]+=writing*(early?.45:.22)*strike}
      // It looks for the creature it called and leads it with both hands.
      const sees=eased(bird+.3,bird+1.3,T)*(1-eased(last+.5,fades+.3,T));(T<dragon+.3?birdAt:storm?dragonAt:birdAt)(T,p)
      p.x-=s*PITCH;p.y-=3.6;p.normalize();const lx=Math.cos(YAW)*p.x-Math.sin(YAW)*p.z,lz=Math.sin(YAW)*p.x+Math.cos(YAW)*p.z
      // Nobody stands still: every hand draws a slow figure of its own.
      const idle=.055+.03*Math.sin(T*.37+storm),calm=1-.6*strain
      for(let k=0;k<2;k++){
        const q=k*3,f=k*1.9+storm*2.3
        to[HAND+q]=(k?1:-1)*(h[q]+calm*idle*Math.sin(T*1.31+f))+.20*sees*lx*calm
        to[HAND+q+1]=h[q+1]+calm*idle*1.3*Math.sin(T*1.73+f*1.7)+.16*sees*p.y*calm
        to[HAND+q+2]=h[q+2]+calm*idle*1.2*Math.cos(T*1.12+f)+.10*sees*lz*calm
        // Fingers close while the hand draws back and burst open with the throw.
        const holds=heldFire(k,T)
        to[GRIP+k]=(1-.62*holds+.10*Math.sin(T*2.1+f))*(1-.75*eased(hushes-.2,hushes+.1,T)*(1-eased(born-.05,born+.05,T)))
      }
      const ahead=h[2]-h[5],most=Math.max(h[2],h[5])
      to[TURN]=.40*ahead+.42*sees*lx+.05*Math.sin(T*.83+storm*2)
      to[LEAN]=lean(T)-.10*after(bursts,.4,T)
      to[SWAY]=.10*(h[3]-h[0])+.07*Math.sin(T*1.07+storm*1.3)-.10*ahead+.06*sees*lx
      to[LUNGE]=.55*Math.max(0,most-.5)-.30*blown
      to[LOOK]=.12*Math.sin(T*.9+storm*3)*(1-sees)-.15*writing*Math.cos((count+1)*2.4)*(early?0:1)+sees*(1.05*lx-to[TURN]*.6)
      to[LOOK+1]=nod(T)*(1-.7*sees)-.62*sees*p.y
      // The gale out of the middle tears at them, strongest in a blow.
      const side=.14*Math.sin(T*1.3+storm*2)
      to[WIND]=side+.10*Math.sin(T*2.9);to[WIND+1]=-(.12+.42*Math.min(1.8,galeAt(T)))
    })
    const at=[0,0,0]
    // Where it stands and how it is turned at a second.
    const stood=(T,m)=>{
      const pushed=.75*eased(widens,widens+.4,T)*(1-eased(bursts+2,reborn+1.6,T))+1.6*shoved(bursts+.02,.6,T)+1.3*shoved(crash+.02,.55,T)+.5*shoved(meetsA,.3,T)
      const up=.10*Math.sin(T*1.55+storm*1.7)+.05*Math.sin(T*2.7)+.30*eased(tears+.2,tears+1.0,T)*(1-eased(fades,one,T))+.25*eased(born,born+.3,T)*(1-eased(rushes,rushes+1,T))
      at[0]=s*(PITCH+.9*held(pushed)-.85*m.lunge);at[1]=.62+up+rideAt(T,s*PITCH,0);at[2]=.34*Math.sin(T*.71+storm*2.6)+.4*m.lunge
      return YAW+m.turn
    }
    return {
      stand(T,out){stood(T,moves.at(T));return out.set(at[0],at[1],at[2])},
      // The middle of a palm in the world.
      palm(k,T,out){const m=moves.at(T),yaw=stood(T,m),H=m.hands[k],x=(H[0]+m.sway*1.13)*SIZE,z=(H[2]+m.lean*.8+.12)*SIZE;return out.set(at[0]+Math.cos(yaw)*x+Math.sin(yaw)*z,at[1]+H[1]*SIZE,at[2]-Math.sin(yaw)*x+Math.cos(yaw)*z)},
      act(T){
        const m=moves.at(T),yaw=stood(T,m),strain=strainAt(T),strike=strikeAt(T)
        const drained=eased(hushes,hushes+.1,T)*(1-eased(born-.03,born,T)),calls=after(born,.5,T)+(storm?after(drinks,.6,T):after(reborn,.6,T))
        const power=Math.min(1.6,.28+.7*strike+.35*eased(tears,meets,T)+.5*strain+calls+.6*after(widens,.4,T)+.6*after(gears,.4,T)-.45*drained-.35*eased(fades,one,T))
        const fire=Math.min(1.5,.62+.30*eased(tears,meets,T)+.40*strain+.45*calls+.35*strike-.35*drained-.22*eased(fades,one,T))
        show({...m,at,yaw,stream:.30+.75*Math.min(2,galeAt(T)),power,fire,glow:[0,1].map(k=>Math.min(.24,(.030+.17*heldFire(k,T)+.09*strain+.09*calls)*(1-drained)*(1-eased(fades,one,T))))})
      },dispose:moves.dispose}
  })
  return {tick(T){for(const m of all)m.act(T)},palm:(storm,k,T,out)=>all[storm].palm(k,T,out),stand:(storm,T,out)=>all[storm].stand(T,out),dispose(){for(const m of all)m.dispose()}}
}
