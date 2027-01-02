// What the seed decides in every accent (accentPlan in formKit/recipe.js).
const gained=(count,debris)=>({layout:3,count,debris,direction:true,pattern:true,path:true,size:true})
// What the seed decides in every pair of wings (pinionPlan in formKit/pinions.js).
const winged=count=>({count,layout:3,rhythm:3,shape:true,size:true,path:true,pattern:true,direction:true})
// Authored forms: one module per name in src/effects/forms/. A preset selects
// its form with `form`, which replaces the shared renderer of its kind.
// The value tells what the seed decides: a range of counts, the number of
// versions, or true for a free change. tests/forms.test.mjs checks the claims.
export const forms={
  layeredCrown:{layout:true,path:true,shape:true,debris:true},
  thawingSpell:gained([9,16],[360,520]),
  snowVeil:gained([3,5],[520,740]),
  frozenWave:{layout:3,order:3,count:[3,7],direction:true,pattern:true,path:true,size:true,debris:[60,110]},
  iceBridge:gained([8,13],[320,480]),
  blizzard:gained([2,4],[620,860]),
  flamingHoofprints:{layout:3,count:[3,5],direction:true,rhythm:3,path:true,pattern:true,size:true,debris:[60,110]},
  blackFire:{count:[1,5],layout:3,rhythm:[1,3],direction:true,size:true,path:true,pattern:true,debris:[360,540]},
  lightningBlast:gained([7,12],[320,480]),
  wallOfFire:{layout:4,count:[4,8],order:3,direction:true,size:true,path:true,pattern:true,debris:[420,640]},
  dragonFire:gained([4,7],[420,600]),
  phoenix:{count:[2,3],layout:3,shape:3,tails:[5,9],signs:[8,14],star:[5,8],climb:3,dive:3,sun:3,direction:true,size:true,path:true,pattern:true,debris:[1100,1450]},
  fireSwords:gained([8,14],[420,600]),
  iceMeteor:{count:[9,16],layout:3,direction:true,pattern:[7,12],debris:[18,30],path:true,size:true},
  glacialSpike:{count:[4,8],layout:3,direction:true,pattern:[11,19],debris:[14,26],order:true,size:true},
  goldenBolt:gained([5,8],[440,620]),
  meteorShower:{count:[4,7],layout:3,direction:true,rhythm:true,path:true,size:true,pattern:true},
  swordOfHeaven:gained([5,9],[460,640]),
  firebolt:gained([6,11],[300,440]),
  lightningSpear:gained([6,11],[320,480]),
  shadowBolt:gained([5,9],[440,620]),
  boneSpear:gained([6,10],[460,640]),
  treeAwakening:gained([5,9],[480,680]),
  giantMeteor:{count:[1,6],layout:3,direction:true,pattern:true,debris:[18,30],size:true,ending:true},
  waterPrison:gained([3,5],[420,600]),
  scoutingEye:{count:[3,6],layout:3,shape:4,order:3,direction:true,size:true,path:true,pattern:true,debris:[360,520]},
  tidalWave:gained([5,8],[620,860]),
  entanglingVines:{count:[6,10],layout:3,direction:true,order:true,size:true,debris:[60,110]},
  tinyBlackHole:gained([2,4],[460,640]),
  angelicWings:winged([10,13]),
  searingPinions:winged([10,14]),
  crownwardFlight:winged([11,15]),
  starBurial:winged([9,13]),
  zenithWings:winged([9,12]),
  exilesTears:winged([9,12]),
  letterToTheSky:winged([8,11]),
  ashenStair:winged([10,14]),
  flightAgainstTime:winged([9,12]),
  endlessFlight:winged([11,15]),
  stormFan:winged([10,13]),
  crystalLullaby:winged([8,11]),
  midnightPlume:winged([11,15]),
  moonMoth:{...winged([3,5]),signs:[1,4],tails:true},
  foundryPhoenix:winged([8,11]),
  wingsOfFire:winged([10,14]),
  lightningStrike:gained([6,11],[260,420]),
  rockSpikes:gained([4,7],[460,640]),
  divineHammer:{count:[9,16],layout:3,pattern:[6,11],direction:true,size:true,order:true},
  raiseSkeleton:{count:[5,8],layout:4,pose:4,order:true,size:true,debris:[16,30]},
  voidTentacles:gained([6,9],[460,640]),
  frostNova:gained([14,24],[460,640]),
  fireball:gained([8,13],[380,560]),
  iceLance:gained([7,12],[420,600]),
  swordRain:gained([17,25],[620,840])
}
export const formNames=Object.keys(forms)

// What version 2 changes in the take of the original: the seconds a one-shot
// gains before it to gather and after it to fade, and how many times longer
// the way of a shot is. A shot covers at least ten metres.
export const takes={
  divineHammer:{lead:.35,tail:.9},
  swordRain:{lead:.5,tail:1.6},
  boneSpear:{lead:.6,tail:.9,reach:1.63},
  shadowBolt:{lead:.6,tail:1.1,reach:1.63},
  swordOfHeaven:{lead:.6,tail:1},
  goldenBolt:{lead:.6,tail:.8,reach:1.63},
  tidalWave:{lead:.4,tail:.9},
  treeAwakening:{lead:.4,tail:.8},
  rockSpikes:{lead:.45,tail:.4},
  glacialSpike:{tail:.7},
  scoutingEye:{round:3},
  frostNova:{tail:1.3},
  iceLance:{lead:.6,tail:1.1,reach:1.63},
  giantMeteor:{lead:.45,tail:.7},
  iceMeteor:{lead:.45,tail:.7},
  phoenix:{lead:5,tail:18.175},
  searingPinions:{tail:3.8},crownwardFlight:{tail:3.4},starBurial:{tail:1.6},zenithWings:{tail:2.4},letterToTheSky:{tail:2.6},ashenStair:{tail:2},
  flightAgainstTime:{tail:1},endlessFlight:{tail:1.2},stormFan:{tail:3.6},midnightPlume:{tail:2.9},moonMoth:{tail:2.9},foundryPhoenix:{tail:.8},
  angelicWings:{round:2},exilesTears:{round:1},crystalLullaby:{round:1.4},wingsOfFire:{round:2},
  fireSwords:{lead:.6,tail:.8},
  firebolt:{lead:.5,tail:.5,reach:1.63},
  fireball:{lead:.65,tail:.9,reach:1.63},
  lightningSpear:{lead:.6,reach:1.63},
  lightningStrike:{lead:.6,tail:1.1},
  lightningBlast:{lead:.6,tail:.3}
}
const plain=Object.freeze({lead:0,tail:0,reach:1})
// Where a form that replaced its original reaches the ground: share of the
// take and power, or a list of them. Without an entry the contacts of the kind hold.
const wingbeat=[.5,.42]
export const landings={
  angelicWings:wingbeat,searingPinions:wingbeat,crownwardFlight:[.56,.42],starBurial:wingbeat,zenithWings:[.52,.42],
  exilesTears:wingbeat,letterToTheSky:wingbeat,ashenStair:wingbeat,flightAgainstTime:wingbeat,endlessFlight:wingbeat,
  stormFan:[.58,.5],crystalLullaby:wingbeat,midnightPlume:wingbeat,moonMoth:[.52,.3],foundryPhoenix:wingbeat,
  wingsOfFire:wingbeat,
  // The stroke that throws it off, where it stops dead, the blow.
  phoenix:[[6.1/18.6,.34],[10.3/18.6,.72],[14.4/18.6,.81]]
}
export function takeOf(s){
  const own=s.form&&takes[s.form]
  if(!own)return plain
  return {lead:s.loop?0:own.lead??0,tail:(s.loop?own.round:own.tail)??0,reach:own.reach??1}
}
