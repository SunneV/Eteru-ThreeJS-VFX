import {stdBudgets,num,int,bool,str,en,contactPlane,freezeBlock} from './parameters.js'

const ground=num(0,-40,40,'Floor height','World height of the floor below the spell. Sparks bounce on it.')
const intensity=num(1,.1,2,'Intensity','Brightness of the spell and of the light it casts.')
const ends={
  from:str('','From','Socket the spell leaves from, for example mage.staff_orb.'),
  to:str('','To','Socket the spell flies to.')
}
const aim={
  yaw:num(90,-180,180,'Yaw','Direction without a target in degrees.'),
  pitch:num(0,-90,90,'Pitch','Elevation without a target in degrees.'),
  length:num(9,1,60,'Length','Length without a target in metres.')
}
const common={anchors:{origin:[0,0,0]},actions:['start','stop','fade']}

export const spellBlocks=[
  {
    id:'blk-force-beam',
    name:'Force Beam',
    description:'A beam of wound plasma strands with a torn sheath, pressed-air rings and sparks that fall off it.',
    type:'beam',role:'attack',archetype:'beam-ray',element:'Light',scale:'large',playback:'once',duration:1.8,
    params:{...ends,...aim,
      radius:num(.14,.02,2,'Radius','Radius of the white heart in metres.'),
      matter:en('fire',['fire','frost','volt'],'Matter','How sparks and threads behave.'),
      splash:bool(true,'Splash','Throw sparks where the beam ends.'),
      intensity
    },
    ...common,anchors:{origin:[0,0,0],impact:[0,1.3,0]},
    events:[{at:.24,type:'impact',power:1,span:.3}],
    budgets:stdBudgets(4,9000,340)
  },
  {
    id:'blk-spell-circle',
    name:'Spell Circle',
    description:'A circle written in the air: a pen of light runs round it, its signs catch fire one by one, charges circle on its rims.',
    type:'sigil',role:'support',archetype:'ground-seal',element:'Arcane',scale:'medium',playback:'once',duration:2.4,
    params:{
      radius:num(1.6,.3,16,'Radius','Radius of the outer rim in metres.'),
      stackCount:int(2,1,6,'Circles','Number of circles behind each other.'),
      stackSpacing:num(.24,0,3,'Distance','Distance between the circles in metres.'),
      glyphDensity:int(14,8,24,'Signs','Number of signs on the rim.'),
      spinSpeed:num(1,-4,4,'Spin','Speed and direction of the turn.'),
      tiltX:num(0,-180,180,'Tilt X','Turn of the plane in degrees.'),
      tiltY:num(0,-180,180,'Tilt Y','Turn of the plane in degrees.'),
      tiltZ:num(0,-180,180,'Tilt Z','Turn of the plane in degrees.'),
      writeTime:num(.7,.1,6,'Writing','Seconds until the circle is written.'),
      breaks:bool(true,'Breaks loose','The circle widens and burns away at its end.'),
      ground,intensity
    },
    ...common,events:[{at:.86,type:'cast',power:.6,span:.14}],
    budgets:stdBudgets(2,40,180)
  },
  {
    id:'blk-sun-orb',
    name:'Small Sun',
    description:'A small sun wound up out of threads of fire. It boils, throws loops of plasma and can drain into the next spell.',
    type:'charge',role:'charge',archetype:'energy-core',element:'Fire',scale:'medium',playback:'once',duration:2.6,
    params:{
      radius:num(1,.1,12,'Radius','Radius of the sun in metres.'),
      growTime:num(1.4,.05,8,'Growth','Seconds until it is full.'),
      storm:num(1.4,.4,3,'Storm','Height of its loops of plasma.'),
      feed:num(0,0,1,'Drain','How much of it runs into the next spell.'),
      ground,intensity
    },
    ...common,events:[{at:.55,type:'cast',power:.8,span:.2}],
    budgets:stdBudgets(4,7000,320)
  },
  {
    id:'blk-ward-glass',
    name:'Ward of Glass',
    description:'Panes of glass that mirror the room. Every hit runs through them as a wave, cracks them and can break them to splinters.',
    type:'barrier',role:'defense',archetype:'shield-barrier',element:'Arcane',scale:'medium',playback:'once',duration:2.2,
    params:{
      shape:en('wall',['single','wall'],'Shape','One pane or thirteen.'),
      radius:num(1.3,.3,12,'Radius','Half the width of the ward in metres.'),
      stress:num(.65,0,1,'Stress','How far the cracks run.'),
      breach:bool(false,'Breaks','The ward gives way and leaves as splinters.'),
      breachAt:num(.82,.05,.98,'Break moment','Moment on the local 0–1 timeline.'),
      ...contactPlane
    },
    ...common,events:[{at:.35,type:'impact',power:.8,span:.3}],
    budgets:stdBudgets(5,900,420)
  },
  {
    id:'blk-comet-volley',
    name:'Comet Volley',
    description:'Shots that leave a moving hand, swing out and close in. Each draws a torn tail with wound wires and ends in its own hit.',
    type:'volley',role:'attack',archetype:'projectile-volley',element:'Arcane',scale:'large',playback:'once',duration:2.6,
    params:{...ends,...contactPlane,
      count:int(8,1,12,'Shots','Number of shots.'),
      spread:num(.55,0,14,'Spread','How far from the target the outer shots land in metres.'),
      radius:num(.07,.01,.8,'Radius','Size of one shot in metres.'),
      flight:num(.55,.08,4,'Flight','Seconds a shot is in the air.'),
      trailLength:num(.4,.05,1,'Tail','Length of the tail as a share of the way.'),
      swing:num(.8,0,12,'Swing','How far the ways bend out in metres.'),
      winding:num(.25,-3,3,'Winding','Turns a shot makes round the straight way.'),
      late:num(1,.3,3,'Turning in','Above 1 the shots turn in later.'),
      lift:num(0,-6,12,'Lift','How far the ways rise in metres.'),
      power:num(1,.2,3,'Hit','Size of every single hit.'),
      matter:en('frost',['fire','frost','volt','light','wind'],'Matter','What the shots are made of.')
    },
    ...common,events:[{at:.35,type:'impact',power:.5,span:.3}],
    budgets:stdBudgets(6,14000,760)
  },
  {
    id:'blk-wind-crescent',
    name:'Wind Crescent',
    description:'A blade of pressed air: a hot thin edge, threads torn off behind it and a slipstream that drags the mist along.',
    type:'slash',role:'attack',archetype:'slash-blade',element:'Air',scale:'large',playback:'once',duration:1.6,
    params:{...ends,...aim,
      radius:num(1.4,.2,12,'Radius','Radius of the blade in metres.'),
      thickness:num(.3,.02,3,'Thickness','Depth of the blade in metres.'),
      tilt:num(18,-180,180,'Tilt','Angle of the blade in degrees.'),
      roll:num(40,-360,360,'Roll','How far it turns on its way in degrees.'),
      trail:num(2.4,.2,16,'Slipstream','Length of the slipstream in metres.'),
      launchAt:num(.2,.02,.8,'Launch','Moment on the local 0–1 timeline.'),
      intensity
    },
    ...common,events:[{at:.9,type:'impact',power:.7,span:.1}],
    budgets:stdBudgets(3,6000,120)
  },
  {
    id:'blk-flight-wake',
    name:'Flight Wake',
    description:'The way of a flying body as torn silk: a hot heart, veils that wind round it, fine threads and falling sparks.',
    type:'trail',role:'movement',archetype:'aura-trail',element:'Air',scale:'large',playback:'once',duration:3,
    params:{
      from:ends.from,
      width:num(.35,.04,6,'Width','Width of the wake in metres.'),
      trailSpan:num(.8,.1,4,'Seconds','How many seconds of the way stay visible.'),
      sparkCount:int(90,0,400,'Sparks','Sparks that fall out of the wake.'),
      matter:en('fire',['fire','frost','wind'],'Matter','Torn fire, fine frost or soft air.'),
      intensity
    },
    ...common,events:[{at:.02,type:'cast',power:.3,span:.2}],
    budgets:stdBudgets(4,15000,110)
  },
  {
    id:'blk-force-clash',
    name:'Clash of Forces',
    description:'Fire against storm. The place where two beams meet is fought over, swells and throws both forces out to the sides.',
    type:'beam',role:'attack',archetype:'beam-ray',element:'Arcane',scale:'epic',playback:'once',duration:3.2,
    params:{...ends,...aim,
      leftColor:str('#ff8a18','Left colour','Colour of the force that comes from the start.'),
      rightColor:str('#28a8ff','Right colour','Colour of the force that comes from the target.'),
      rightShade:str('#10205c','Right shade','Dark tone of the right force.'),
      clashRatio:num(.5,.1,.9,'Meeting place','Where the beams meet on the line between both ends.'),
      struggle:num(.09,0,.4,'Struggle','How far the meeting place is pushed to and fro.'),
      meetAt:num(.16,.03,.8,'Meeting','Moment on the local 0–1 timeline.'),
      beamRadius:num(.5,.05,4,'Beam radius','Radius of both beams in metres.'),
      sphereRadius:num(1.2,.1,12,'Core radius','Radius the core swells to in metres.'),
      height:num(0,-40,40,'Height','Height of the meeting place above the origin of the effect.'),
      intensity
    },
    ...common,anchors:{origin:[0,0,0],impact:[0,0,0]},
    events:[{at:.16,type:'impact',power:1.2,span:.4},{at:.96,type:'blast',power:1.6,span:.04}],
    budgets:stdBudgets(13,30000,900)
  },
  {
    id:'blk-twin-gale',
    name:'Twin Gale',
    description:'Two funnels of air that turn against each other. Strands run from the throat to the mouth and drag splinters along.',
    type:'vortex',role:'defense',archetype:'elemental-channel',element:'Air',scale:'large',playback:'once',duration:2.4,
    params:{
      radius:num(1.8,.2,14,'Radius','Radius of both mouths in metres.'),
      depth:num(4.4,.4,24,'Depth','Length of one funnel in metres.'),
      gap:num(.5,0,12,'Gap','How far the throats stand from the middle.'),
      spin:num(1.3,-5,5,'Spin','Turns a second. The other funnel turns against it.'),
      yaw:num(90,-180,180,'Yaw','Direction of the common axis in degrees.'),
      height:num(0,-40,40,'Height','Height of the common axis above the origin of the effect.'),
      leftColor:str('#3888ff','First colour','Colour of the first funnel.'),
      rightColor:str('#36f0b0','Second colour','Colour of the second funnel.'),
      intensity
    },
    ...common,events:[{at:.05,type:'cast',power:.8,span:.3}],
    budgets:stdBudgets(12,28000,520)
  },
  {
    id:'blk-nova-burst',
    name:'Nova',
    description:'The end of a small sun: it draws in, bursts, throws a shell of light and torn fire over the ground and cools in black smoke.',
    type:'explosion',role:'impact',archetype:'explosion-blast',element:'Fire',scale:'epic',playback:'once',duration:4,
    params:{
      radius:num(4,.5,30,'Radius','Radius of the ball of fire in metres.'),
      drawIn:num(.35,0,3,'Drawing in','Seconds in which it shrinks before it bursts.'),
      cold:str('','Cold force','Colour of a second force that bursts out with the fire. Empty for fire alone.'),
      height:num(4,0,40,'Height','Height of its middle above the floor, for the arcs that reach down.'),
      ground,intensity
    },
    ...common,anchors:{origin:[0,0,0],impact:[0,0,0]},
    events:[{at:.09,type:'blast',power:2,span:.5}],
    budgets:stdBudgets(16,42000,1500)
  },
  {
    id:'blk-event-horizon',
    name:'Event Horizon',
    description:'A hole in the air. A disc of burning matter circles it, light bends round its shadow, dust and sparks fall in until it closes with a flash.',
    type:'vortex',role:'control',archetype:'vortex-gravity',element:'Void',scale:'large',playback:'once',duration:3,
    params:{
      radius:num(1,.1,14,'Radius','Radius of the black middle in metres.'),
      tilt:num(13,3,80,'View of the disc','Small values show the disc from its edge, large ones from above.'),
      roll:num(-16,-180,180,'Roll','Slant of the disc in the picture in degrees.'),
      intensity
    },
    ...common,events:[{at:.05,type:'cast',power:.9,span:.3},{at:.93,type:'blast',power:1,span:.07}],
    budgets:stdBudgets(6,14000,420)
  }
].map(freezeBlock)
