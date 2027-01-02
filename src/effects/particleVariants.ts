// Restored particle IDs are a compatibility contract shared by the classic
// and cinema renderers. Compile named expressions once, independently of
// the active preset, so switching IDs still reuses the same GLSL program.
export const particlePresets={
  highFog:[91,92],
  splitFog:[92],
  driftingSmoke:[125,126,232,460],
  forkedSmoke:[126],
  gustyWeather:[53,58,59],
  groundSnow:[59],
  darkSnow:[69,785],
  compactSpray:[642],
  broadDroplets:[61],
  longDroplets:[492],
  fineFlakes:[60],
  drizzle:[51],
  foregroundRain:[55],
  lowWind:[115,146],
  flankingWind:[134],
  risingLeaves:[103,574,11],
  fallingLeaves:[104,94,143,236],
  pointedLeaves:[104,94],
  squareLeaves:[133,118,137],
  slenderLeaves:[144,117],
  stillStars:[150],
  descendingMotes:[90,950],
  compactMotes:[994],
  sinuousFlight:[592],
  flutteringWings:[112],
  smallFlameBase:[205],
  leftFlame:[405,420,233],
  compactFlame:[205,201],
  twinFlame:[435],
  invertHeat:[424],
  lowSparks:[37,289],
  tripleBurst:[418],
  spiralShards:[120,584,643],
  lateralShards:[635,452,391],
  rainbowShards:[219],
  raisedRings:[42],
  risingRings:[966],
  tallEmberSpiral:[412],
  slantedSplash:[301,302,309,310],
  narrowFalls:[152,175,186,187,189,190,640],
  splitFalls:[155],
  archedFalls:[179],
  radialFountain:[171],
  sideFountain:[172],
  movingFountain:[956],
  steepFountain:[200],
  muddySplash:[4],
  angledSplash:[6],
  sideSplash:[162],
  elevatedSplash:[606],
  splitWave:[198]
}

const firstStationaryDust=27
const membership=(ids:number[])=>ids.map(id=>'code=='+id+'.').join('||')
export const particleConditions=Object.freeze({
  walkDust:'code<'+firstStationaryDust+'.',
  ...Object.fromEntries(Object.entries(particlePresets).map(([name,ids])=>[name,membership(ids)])) as Record<keyof typeof particlePresets,string>
})
