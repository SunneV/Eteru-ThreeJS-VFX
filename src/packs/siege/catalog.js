import {score} from './score.js'

const inks={
  fire:'Fire 561416 ff5919 fff3a8', ice:'Ice 112c71 40c7ff e3fffe',
  sun:'Light 512009 ffb538 fff5cf', jade:'Nature 06383d 1be69f e7ffa5',
  void:'Cosmos 1f0854 885cff 8afffa', rose:'Arcane 581036 fd4683 fff5b4',
  wave:'Water 143076 119eeb 83fff0', iron:'Metal 213554 79aada ffebaf',
  ash:'Shadow 431655 b856eb ffc38d', plasma:'Lightning 2a1975 5286ff dbfcff'
}
const actions=[
  ['Interception','Reflection'],
  ['Convergence','Overload'],
  ['Bombardment','Detonation'],
  ['Bounces','Focus'],
  ['Release','Penetration'],
  ['Arc transfer','Discharge'],
  ['Transit','Exit'],
  ['Infall','Ejection']
]
// Each line is a separate score in score.js. Names describe the interaction,
// including the action after the first collision.
const rows=`sun 6.4|Aegis reversal|A convex aegis turns a lance back on its launcher.
plasma 5.9|Battery splitter|A single pulse rebounds in three arcs at the battery.
rose 6.1|Double guard|Twin volleys meet on the shield before a single counterstrike.
fire 5.7|Broken bulwark|Shots score the ward before a final shell breaks through to the ground.
ice 6.7|Ice fan|A wall freezes at the contact point, then fans out a volley of splinters.
plasma 6.2|Storm pincers|Opposing cannons trap a core and drive it straight down.
fire 5.8|Siege furnace|Three barrels compress a charge that bursts at gun height.
iron 6.6|Fortress scissors|Crossed trails connect lower and upper cannons. Shots return to the axis.
void 6.5|Escape the vise|Two guns trap a sphere before it deflects toward a flank.
jade 6.9|Artillery crown|Five suspended cannons feed a core. A secondary shot spirals down.
fire 6.6|Powder train|A mortar shell starts a five-mine chain reaction across the field.
rose 6.4|Crossfire at the keep|Two opposing barrages join in a central charge.
sun 6.8|Golden umbrella|A shell opens at its apex. Submunitions trace a ring on the ground.
ash 7.1|Rampart staircase|A barrage climbs the levels of a trap and blasts its crown.
wave 6.2|Harbor defense|Shells on both sides raise fountains that converge in the middle.
ice 6.9|Mirror zigzag|A ray skips between four mirrors and burns through the final lens.
sun 6.7|Solar triangle|A ray tours three lenses before bouncing into the triangle.
jade 6.3|Defensive rosette|Five star points route a beam to a central mirror.
rose 6.1|Broken axis|Twin lenses split the shot and cross their fire near the ground.
plasma 6.4|Moat crossing|Tilted gates carry the beam over a moat and direct it downward.
iron 6.5|Spirit stake|Three lances hit a single seal in turn. A breach exposes a second target.
sun 6.4|Pike wall|A vertical rank of spears cuts through a veil and strikes a shield.
ash 6.7|Castle fangs|Two wings of lances descend into one fissure.
ice 6.8|Ballista frost|A giant bolt lodges in a charm and releases smaller blades downward.
jade 6.3|Sylvan trap|Javelins spring from the ground and close above the target.
plasma 6.7|Five conductors|A discharge connects five relays in a wave. The last fires downward.
void 7.1|Tempest knot|Lightning branches down two arms and braids under the junction.
rose 6.2|Fractured crest|A suspended rail feeds four ground strikes.
fire 6.6|Ember cage|Five hooks collect current from the center, then squeeze it back into the core.
wave 6.7|Bay serpents|Twin currents skip between cradles and strike opposite ends.
void 6.4|The far gate|A bolt vanishes into a low gate and falls vertically from the vault.
sun 6.6|Flank exchange|Gates redirect shots toward the opposite flanks.
jade 7.2|Well of arrows|An inlet captures one bolt. Three exits fire a curved volley.
ash 6.9|False loop|A projectile slips through a rift twice. Its third flight ends in a strike.
ice 6.3|Frost spire|Twin low gates take a charge. An upper gate ejects ice lances.
void 7.2|Heart of collapse|Orbiting fragments fall into a dark core. Rebound strikes the ground.
rose 6.9|Rose pulsar|A double spiral feeds opposing jets.
ice 6.5|Shattered orbit|Frozen rings feed the oblique ejection of two ice cores.
fire 7.1|Coronal eruption|Four tongues of flame hit a sun that ejects a molten shower.
sun 7.6|Fall of the citadel|Six beacons collapse into the center. The final shock radiates outward.`.trim().split('\n')

export function siegeCatalog(){
  return rows.map((line,variant)=>{
    const [key,short,name]=line.split('|')
    const [tone,length]=key.split(' '),[element,...colors]=inks[tone].split(' ')
    const {cine,contacts,hinge}=score(variant)
    const [b,d]=actions[Math.floor(variant/5)]
    const phases=[[0,'Deployment'],[cine.launch,b],[hinge,d],[cine.hit,'Impact'],[cine.wave,'Shock wave'],[.88,'Decay']]
    return {id:4641+variant,kind:'siege',cat:'sieges',variant,short,name,element,colors:colors.map(x=>'#'+x),
      inspiration:'Sieges',scaleTag:'epic',loop:false,mods:[],shockRadius:1,spall:1,size:1,energy:1,duration:+length,cine,contacts,phases}
  })
}
