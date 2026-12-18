// Seconds on the emitter clock. The caller applies energy and rate once.
// Continuous systems with independent particle ages use a sampling window.
export function period(e, loop) {
  const {id,kind,seed=id}=e
  const hash=n=>{const x=Math.sin(68.138*n+seed*.671)*31337.375;return x-Math.floor(x)}
  const classic=e.style==='stylized'||(e.style==='toon'||e.style==='cartoon')
  const is=(...ids)=>ids.includes(id)
  if(kind==='slash'||is(254,255,261,296))return is(258,259,260)?1.74:1.28+hash(22)*.39
  if(kind==='projectile'||is(356,391))return 2.32+hash(47)*.44
  if(kind==='meteor')return 1.39+hash(23)
  if(kind==='nova'||kind==='implosion')return is(952,1000,663)?3.1:2.13
  if(kind==='quake'||kind==='crack')return 3.66
  if(kind==='shield')return 1/.41
  if(kind==='crystals'||kind==='vines'||kind==='wall')return 1/.18
  if(kind==='steps')return 1/.36
  if(kind==='shards')return is(120,584,643)?1/.19:1/.64
  if(kind==='splash')return classic?1/.79:1/(is(44,162,340,606)?.56:.71)
  if(kind==='ripple')return 1/.61
  if(kind==='wave')return classic?1/.47:2*Math.PI/1.74
  if(kind==='burst')return classic?1/.67:is(375,376,377)?1.7:id===418?1.48:2.86
  if(kind==='dust')return is(67,116,581)?1/.224:classic?1/.75:1/.57
  if(kind==='sparks'&&is(37,209,230,289,299,311,314,316,339,344,394,523,973))return 1/1.29
  if(kind==='bolt')return classic?6/7:(id===958?12:loop?8:is(501,502,517,329,533,853)?2:4)/3.85
  if(kind==='portal')return classic?3.8:1/.284
  if(kind==='orb')return id===990?1/.43:1/.41
  if(kind==='beam'&&is(409,701,870,711,982,869))return 2*Math.PI/3.1
  if(id===868)return 3.7
  if(kind==='smoke')return 1/.224
  if(kind==='wind'||kind==='leaves')return loop?5:is(30,145,264,295,548)?.84:2
  if(kind==='trail')return loop?4:is(29,31,312,521,851)?.72:2*Math.PI/3
  if(kind==='stars'||kind==='sparks')return loop?4:.92
  if(kind==='heal')return 2.3
  if(kind==='vortex')return loop?6:3.6
  if(id>=951&&id<=965)return 4.5
  return loop?5:2.4
}
