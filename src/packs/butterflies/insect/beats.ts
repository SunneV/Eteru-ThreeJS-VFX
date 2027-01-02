import {dice} from '../../../core/formKit/recipe.js'

// Seconds per approach beat, time folded before the main stroke, time
// to spread, response of the hinge, and the gesture that releases the lift.
// The world always receives the main beat at the authored hit.
const rhythm={
  admiral:   [.39,.088,.172,1.08,'check'],
  malachite: [.55,.178,.227,.94,'coast'],
  peacock:   [.48,.234,.123,1.14,'display'],
  oakleaf:   [.66,.104,.213,.91,'turn'],
  luna:      [.64,.18,.268,.85,'coast'],
  comet:     [.45,.056,.179,.97,'turn'],
  owl:       [.68,.192,.197,.91,'display'],
  atlas:     [.76,.296,.318,.79,'soar'],
  morpho:    [.52,.12,.185,1.02,'check'],
  glasswing: [.318,.055,.132,1.23,'double'],
  frost:     [.35,.106,.157,1.12,'display'],
  swordtail: [.453,.08,.173,1.02,'turn'],
  monarch:   [.49,.061,.215,.95,'check'],
  jay:       [.307,.043,.115,1.29,'double'],
  sunset:    [.58,.222,.197,.92,'display'],
  birdwing:  [.71,.231,.286,.83,'soar']
}

// The first downstroke has its own contact. A heavy species spends longer
// extracting and bracing the two wing pairs before driving through the air.
export function launchAt(record,own){
  const period=rhythm[record.form][0]
  return record.birth+.837+period*.509+(own.size-1)*.39
}

export function beats({record,recipe,own}){
  const [period,hold,down,response,style]=rhythm[record.form]
  const {birth,hit,shed,duration}=record
  const roll=dice(recipe.seed,831+recipe.variant)
  const pace=period*roll.range(.934,1.079)*own.size
  const launch=launchAt(record,own),span=launch-birth
  const unfolds=span*.579
  const keys=[],strokes=[]
  const beat=(at,width,high,low,force)=>{
    keys.push([at-width*.44,high],[at-width*.37,high],[at,low])
    strokes.push([at,width*1.41,force])
  }
  const close=hit-down-hold
  const first=close-Math.max(.29,.76*pace)
  // Brace in a shallow V, gather over the back and snap open. Allow for
  // spring lag so the two front hinges reach the air together on launch.
  const strike=launch-.05/response,swipe=.128+period*.091
  keys.push([birth+.21*span,1.21],[strike-swipe-.168,.42],[strike-swipe,1.17],
    [strike,-.415],[launch+.129,-.134],[launch+.226,.16])
  strokes.push([launch,span*.86,1.08])
  const steps=Math.max(0,Math.min(5,1+Math.floor((first-launch-.245-.44*pace)/pace)))
  for(let i=steps-1;i>=0;i--){
    const amount=1-i/steps
    beat(first-pace*i,pace,.49+amount*.55+roll.range(-.071,.071),-.148-.144*amount,.29+.3*amount)
  }

  // A heavier wing has to move sooner. The reference pose of a full
  // extension reaches the hinge before contact so that the rim can catch up.
  const catchUp=.044/response
  const drive=hit-catchUp
  const high=style==='soar'?1.26:1.415
  keys.push([close-catchUp,high],[drive-down,high],[drive,style==='display'?-.203:-.414])
  strokes.push([hit,down+hold+.64,1.3])
  if(style==='double'){
    beat(hit+pace*.96,.94*pace,1.18,-.34,.83)
    keys.push([hit+.59,.18])
    beat(hit+.82+pace,pace,.79,-.171,.47)
  }else if(style==='soar'){
    keys.push([hit+.13,-.234],[hit+.62,.126],[hit+1.12,.31])
  }else if(style==='display'){
    keys.push([hit+.216,.015],[hit+.71,-.044])
    beat(hit+1.23,pace,.62,-.13,.37)
  }else if(style==='coast'){
    keys.push([hit+.39,.43],[hit+.72,.11],[hit+1.34,.28])
  }else if(style==='turn'){
    keys.push([hit+.243,.27])
    beat(hit+.88,pace,1.04,-.23,.65)
  }else{
    keys.push([hit+.22,.31])
    beat(hit+.64,pace,.86,-.22,.55)
    beat(hit+1.25,pace,.71,-.15,.42)
  }
  keys.push([shed+.17,.204],[duration,roll.range(.09,.61)])
  const shiver=[birth+.284,strike-swipe-.03]
  return {keys,strokes,unfolds,shiver,roll,response}
}
