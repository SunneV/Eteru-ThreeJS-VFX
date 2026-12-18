import {celestia,scoreContacts} from '../celestia/index.js'

// Original shadow techniques. The four names after the duration are
// independent, overlapping cues. A plus suffix means a sustained cast.
export function umbraCatalog(){
  const ink={
    dusk:['Shadow','04061a 4147ce a8f9ff'],elder:['Shadow','100523 832ec4 b9caff'],
    deep:['Arcane','070927 155ec6 7efdee'],void:['Cosmos','09031c 4d33bd f2aeff'],
    fang:['Blood','28041f bc174a ffc088'],steel:['Metal','0f112c 6079ba c6fffb'],
    rot:['Poison','001725 06a783 d5ff75'],grave:['Earth','21102a a45143 ffcb75'],
    spark:['Lightning','0b052d 4b44ff 9afffd'],winter:['Ice','0b123a 1f81d5 e2fdff'],
    flame:['Fire','2d041c dc3346 ffd278'],rotor:['Air','121537 287f98 aeffe8']
  }
  const scores=[
    // Ground-born shades
    'Shadow’s First Breath|dusk 5.2 pitch wisp mask smoke',
    'Crypt Whisper|elder 6.7+ grave smoke eyes rib',
    'Smouldering Battlefield|flame 4.7 fault wisp march embers',
    'Dusk Messenger|dusk 4.3 pitch mask wings comet',
    'Wraith Core|deep 5.8+ smoke rib orb spark',
    'Poisoned Seams|rot 4.9 fissure pitch hands smoke',
    'Watch Awakens|steel 5.2 steps march mask blades',
    'Grave Lights|deep 6.4+ grave lantern wisp flock',
    'Sunless City|void 6.9+ eclipse spire grave smoke',
    'Blood Trace|fang 4.1 claw pitch eyes wolf',
    // Packs and spectral beasts
    'Gaping Night|elder 4.7 eyes jaw smoke bite',
    'Pack Call|dusk 5.1 moon eyes wolf march',
    'Buried Hook|grave 3.9 fault claw sickle rib',
    'Glacier Talon|winter 3.6 fissure claw cross arrow',
    'Night Tracker|deep 5.7+ pitch eyes steps flock',
    'Viper Nest|rot 5.6+ nest coils jaw smoke',
    'Raptor Flight|rotor 3.7 void eyes comet claw',
    'Twin Bite|fang 3.2 sickle jaw bite cross',
    'Fangs Beneath the Ice|winter 4.4 basin rib wolf fissure',
    'Deepwater Fiend|elder 5.5 tide coils eyes jaw',
    // Runic containment
    'Bastion of Seals|deep 6.7+ altar ward mask crown',
    'Thorn Cordon|rot 4.8 fault spire ward chains',
    'Gate for a Night|dusk 6.2+ arch ward lantern rip',
    'Broken Order|spark 4.5 march ward storm cross',
    'Giant’s Cage|steel 5.7 shrine rib chains ward',
    'Cursed Ring|void 5.6+ moon knot ward orb',
    'Red Watch Sigil|fang 4.2 mask ward cross claw',
    'Dawn Trap|grave 3.6 snare steps ward smite',
    'Oathbreaker|elder 4.7 ward shield fissure smoke',
    'Knight’s Trial|steel 5.3 shield duel mask blades',
    // Gravity control
    'Weight of Heaven|void 5.9 sphere weight fissure pitch',
    'Moon Collision|deep 4.8 moon orb weight spark',
    'Whorl in the Armour|steel 4.2 mask coils weight blades',
    'Gravity Pendulum|elder 6.4+ chains orb hour weight',
    'Vacuum Leap|dusk 3.7 steps rip weight comet',
    'Sealed Sky|spark 5.3 storm ward weight smite',
    'Swallowed Spear|void 3.9 spear weight orb eclipse',
    'Space Bend|void 6.7+ arch coils weight rip',
    'Subterranean Star|grave 4.9 fissure weight star spire',
    'Lunar Well|winter 6.5+ basin pitch orb moon',
    // Daggers, velocity and reaping
    'Crossed Daggers|steel 3.1 mask duel cross spark',
    'Throat Mark|fang 2.9 eyes sickle duel bite',
    'Upwind Cut|rotor 3.4 flock dart duel spiral',
    'Blades Behind the Veil|dusk 3.8 veil smoke duel arrow',
    'Black Knife Flight|elder 3.3 duel dart moon rip',
    'Sickle Underfoot|rot 3.2 snare pitch sickle coils',
    'Wing Piercer|steel 4.3 void dart spear feathers',
    'Blade Wake|deep 3.5 dart fissure blades tide',
    'Thunder Unstitched|spark 3.7 storm duel rip spark',
    'Cut Through the Shroud|winter 3.3 smoke claw veil cross',
    // Necropolis
    'Restless Mound|grave 6.2+ grave rib lantern hands',
    'Wraith Harvest|elder 5.7 grave sickle march wisp',
    'Bone Path|dusk 5.1 steps rib jaw pitch',
    'Ossuary Gate|steel 6.6+ arch rib mask chains',
    'Poison Bones|rot 4.7 grave coils rib bite',
    'Soul in a Lantern|deep 6.3+ smoke lantern orb nest',
    'Grave Watch|winter 5.8+ grave mask spear veil',
    'Crypt Under Ice|winter 5.4 basin grave spire fissure',
    'Funeral Flame|flame 5.1 grave wisp smite embers',
    'Book of the Dead|elder 7.3+ books lantern ward march',
    // Ambushes
    'Step Through the Crack|dusk 3.7 fissure steps rip duel',
    'Fog Hunt|rotor 4.4 veil smoke eyes dart',
    'Crystal Bait|winter 3.9 orb snare spire jaw',
    'Bridge Ambush|steel 4.3 steps chains snare spear',
    'Strangler’s Loop|rot 4.7 pitch snare coils hands',
    'Under the Shield|deep 3.8 shield pitch dart claw',
    'Hunter’s Brand|fang 3.5 eyes altar snare bite',
    'Spark Vanish|spark 3.2 mask spark smoke rip',
    'Lightning Net|spark 4.1 snare storm ward chains',
    'Exitless Trap|void 5.3 arch snare weight eclipse',
    // Armies and siege
    'Faceless Parade|dusk 7.3+ pitch march ward smoke',
    'Halberd Charge|steel 4.8 march spear dart spark',
    'Crown of Spears|deep 6.7+ spire march spear crown',
    'Watchtower Siege|grave 5.7 shrine march comet fissure',
    'Rear Guard|winter 5.2 march shield ward arrow',
    'Armoured Wings|steel 5.3 rib mask wings blades',
    'Crypt Archers|elder 4.9 grave bow arrow wisp',
    'Venom Spill|rot 5.5 march fissure pitch coils',
    'Blade Avalanche|winter 4.8 spire blades arrow tide',
    'Assault Throne|fang 5.8 march crown mask duel',
    // Elemental abyss
    'Sea of Burning Shade|flame 6.1+ pitch wisp tide embers',
    'Gale in the Abyss|rotor 5.8+ spiral coils smoke feathers',
    'Permafrost|winter 6.5+ fault spire rib veil',
    'Venom Breath|rot 4.9 jaw smoke dart tide',
    'Dark Voltage|spark 4.2 pitch spark storm orb',
    'Fire in the Seam|flame 4.6 fissure wisp rip sun',
    'Stone Hunger|grave 4.9 fault jaw weight bite',
    'Stellar Soot Rain|void 6.2+ sphere lantern smoke arrow',
    'Shackled Thunder|spark 5.4 chains spark spire storm',
    'Red Tides|fang 5.1 tide claw wisp moon',
    // World-scale releases
    'Eclipse Above the Crypt|void 7.2 grave eclipse jaw wisp',
    'Hunger of the Black Crown|elder 6.6 crown mask weight pitch',
    'Last Gate Breach|steel 6.3 arch march duel fissure',
    'Eyes Over the Battlefield|dusk 8.3+ march eyes smoke moon',
    'Giant from the Depths|grave 7.1 fissure hands rib mask',
    'Storm’s Last Breath|spark 6.3 storm orb void spark',
    'Underground Cataclysm|flame 6.5 weight comet spire wisp',
    'Flight of the Dead|deep 7.5 grave lantern wings flock',
    'Rite of Decay|rot 7.3+ altar rib coils eyes',
    'Extinguishing the Firmament|void 8.4 star orb eclipse fissure'
  ]
  const cues={
    pitch:'Ground shadow',wisp:'Ghost flame',mask:'Helmet',smoke:'Smoke',
    grave:'Gravestones',eyes:'Gaze',rib:'Ribs',march:'March',orb:'Singularity',
    spark:'Discharge',fissure:'Fissure',lantern:'Lanterns',spire:'Spires',
    claw:'Claws',jaw:'Jaws',bite:'Bite',coils:'Coils',ward:'Runes',
    snare:'Snare',duel:'Daggers',weight:'Compression',dart:'Throw',knot:'Knot',
    fault:'Cracks',embers:'Embers',wings:'Wings',comet:'Comet',hands:'Hands',
    steps:'Stairs',blades:'Blades',flock:'Flight',eclipse:'Eclipse',wolf:'Fangs',
    moon:'Moon',sickle:'Sickle',cross:'Slash',arrow:'Arrows',nest:'Cage',
    void:'Membranes',basin:'Vortex',tide:'Wave',altar:'Seal',crown:'Crown',
    chains:'Chains',arch:'Gate',rip:'Rift',storm:'Storm',shrine:'Pillars',
    smite:'Bolt',shield:'Shield',sphere:'Orbit',hour:'Hourglass',spear:'Spear',
    star:'Star',spiral:'Spiral',veil:'Curtain',feathers:'Feathers',books:'Books',
    bow:'Bow',sun:'Sun'
  }
  return scores.map((s,i)=>{
    const [short,config]=s.split('|'),[key,len,...score]=config.split(' ')
    const [element,colors]=ink[key],duration=parseFloat(len)
    const describe=score.map(x=>cues[x]).join(' → ')
    return {id:4101+i,cat:'shadow-monarch',kind:'umbra',short,name:describe,
      colors:colors.split(' ').map(x=>'#'+x),mods:[],size:1,energy:1,duration,loop:len.endsWith('+'),variant:i,
      element,scaleTag:i>=90||duration>=5.2?'epic':'medium',inspiration:'Shadow Monarch',score}
  })
}

// Extra motion channels: rising fire, floor projection, emergence from
// underground and gravitational crush. Materials 6 and 7 use advected ink.
export function umbra(group,r){
  const {PI,sin,cos}=Math,t=2*PI,sides=[-1,1]
  return celestia(group,r,(name,{line,lance,flare,oval,path,bolt,random})=>{
    switch(name){
    case 'pitch':
      for(let j=0;j<20;j++){
        const a=t*j/20,l=1.81+random()*1.14
        path(17,.46+random()*.33,6,11,u=>{
          const b=a+.37*u
          return [u*l*cos(b),.08,u*l*sin(b),.21+.89*sin(PI*u)]
        })
      }
      break
    case 'wisp':
      for(let j=0;j<23;j++){
        const a=t*j/23,h=.95+random()*2.94+.59*cos(a*3),r=1.17+random()*1.11
        path(48,j%2?.28:.49,j%2?7:6,10,u=>{
          const b=a+.55*u+.061*sin(u*12+a),k=r-.53*sin(u*PI)
          return [cos(b)*k,.07+h*u,sin(b)*k,.03+(1-u)*(.88+.21*sin(11*u+a))]
        },j*.003)
      }
      break
    case 'mask':
      for(const s of sides){
        // Cheek plate, crown and horns of an unoccupied battle helm.
        lance([s*1.05,3.8,0],[s*.18,.95,.27],.49,6,12,.24*s)
        lance([s*1.03,3.49,.08],[s*.13,1.58,.58],.18,5,12,.041*s)
        lance([s*.93,3.47,0],[0,4.23,0],.37,5,12,.17*s)
        for(const [w,m] of [[.28,5],[.045,0]])lance([s*.73,3.49,0],[s*1.7,5.28,-.48],w,m,12,.39*s)
        lance([s*.09,2.69,.81],[s*.92,3.13,.53],.081,0,12)
        lance([s*.86,3.46,.75],[s*.12,3,.78],.15,5,12)
        flare(s*.41,2.89,.8,.42,12)
      }
      lance([0,1.39,.8],[0,4.39,.78],.27,5,12)
      line([0,2.6,.89],[0,4.06,.89],.033,0,12)
      break
    case 'smoke':
      for(let i=0;i<13;i++){
        const a=t*i/13,x=2.55*cos(a),z=1.59*sin(a),h=1.95+random()*3.2
        path(52,.5+random()*.54,7,10,u=>[x-.56*sin(u*6+a),.06+h*u,z+.51*cos(u*5+a),.045+.89*sin(PI*u)])
      }
      break
    case 'grave':
      for(let j=0;j<8;j++){
        const a=t*j/8,x=2.39*cos(a),z=1.77*sin(a),h=.89+random()*1.49
        line([x,.09,z],[x,h,z],.41,6,12)
        oval(x,h,z,.37,.39,0,.043,0,12,0,PI)
        line([x,h-.89,z+.03],[x,h+.07,z+.03],.046,0,12)
        line([x-.23,h-.23,z+.05],[x+.23,h-.23,z+.05],.039,0,12)
      }
      break
    case 'eyes':
      for(const s of sides){
        const p=[s*.24,2.66,.25],q=[s*2.61,3.47,-.28]
        for(const k of sides)path(31,.083,0,0,u=>[p[0]+(q[0]-p[0])*u,p[1]+.81*u+k*.37*sin(PI*u),.25-.53*u,.05+sin(PI*u)])
        lance(p,q,.32,6,0)
        lance([s*1.25,2.66,.15],[s*1.27,3.39,.15],.083,0,0)
        flare(s*1.26,3.03,.22,.93)
        lance([s*.46,3.26,.07],[s*2.97,3.95,-.22],.19,5,0,-s*.37)
      }
      break
    case 'rib':
      for(let j=0;j<8;j++)for(const s of sides){
        const w=.85+1.17*sin(PI*j/9),y=1.21+j*.39
        path(28,.11,5,12,u=>[s*w*sin(2.77*u),y-u*u*.9,.84-1.6*cos(2.77*u),.03+.9*(1-u*u)],j*.01)
      }
      line([0,.27,-.82],[0,4.25,-.82],.16,6,12)
      break
    case 'march':
      for(let j=-3;j<=3;j++){
        const x=j*1.04,z=-1.24*Math.abs(j)+1.4,y=2.31+.46*cos(j)
        lance([x,.05,z],[x,y+.6,z],.44,6,12)
        lance([x+.42,.1,z],[x+.64,y+1.34,z],.054,5,12)
        lance([x+.59,y+.73,z],[x+.69,y+1.54,z],.104,5,12)
        for(const s of sides){
          lance([x+s*.05,y-.12,z+.19],[x+s*.31,y+.07,z+.11],.036,0,12)
          lance([x+s*.05,y+.08,z],[x+s*.38,y+.51,z],.071,5,12,.076*s)
        }
        flare(x,y,z+.23,.27,12)
      }
      break
    case 'orb':
      flare(0,2.61,0,1.29,9)
      for(let i=0;i<9;i++){
        const a=i*t/9
        oval(0,2.61,0,1.91,.73,1.16,.037,0,2,a,4.74,a)
        flare(cos(a)*1.91,2.61+sin(a)*1.91,0,.43,2)
      }
      break
    case 'spark':
      for(let j=0;j<8;j++){
        const a=j*t/8,p=[2.6*cos(a),2.6+2.34*sin(a),random()*1.43-.72]
        bolt([0,2.6,0],p,.053,2,.63)
        bolt([p[0]*.63,2.6+1.48*sin(a),p[2]*.63],[p[0]+.53,2.6+1.89*sin(a-.39),p[2]],.025,2,.3)
      }
      flare(0,2.6,0,1.66)
      break
    case 'fissure':
      for(let j=-2;j<=2;j++){
        const points=[]
        for(let i=0;i<=12;i++)points.push([j*.89+random()*.59,.1,3-i*.5])
        for(let i=0;i<12;i++){
          const a=points[i],b=points[i+1]
          line(a,b,.116,6,11)
          if(random()>.58)lance(a,[a[0]+.12,.34+random()*1.44,a[2]],.108,6,10)
        }
      }
      break
    case 'lantern':
      for(let j=0;j<8;j++){
        const a=j*t/8,x=cos(a)*2.1,z=sin(a)*1.78,y=2.57+1.22*sin(3*a)
        for(const s of sides){
          line([x,y+.6,z],[x+s*.31,y,z],.036,5,1)
          line([x,y-.62,z],[x+s*.31,y,z],.036,5,1)
        }
        flare(x,y,z,.73,1)
        lance([x,y-.5,z],[x,y-1.21,z],.058,6,1)
      }
      break
    case 'spire':
      for(let j=0;j<18;j++){
        const a=t*j/18,x=cos(a),z=sin(a),h=1.61+random()*2.61
        const base=[x*1.69,.03,z*1.68],peak=[x*2.83,h,z*2.56]
        lance(base,peak,.39,6,12,x*.04,0,j*.0037)
        lance(base,peak,.036,0,12,x*.04,0,j*.0037)
      }
      break
    case 'claw':
      for(let j=-1;j<=1;j++){
        const p=[-2.52+j*.48,4.42+j*.34,-.6],q=[2.21+j*.48,.86+j*.34,.77]
        lance(p,q,.18,6,6,.58,.35,j*.028+.03)
        lance(p,q,.046,0,6,.59,.42,j*.028+.03)
      }
      break
    case 'jaw':
      for(const s of sides){
        path(60,.24,6,12,u=>[(u-.5)*5.3,2.56+s*(.39+1.64*sin(PI*u)),-.5+sin(PI*u)])
        for(let i=1;i<12;i++){
          const a=i/12,x=(a-.5)*5.3,y=2.56+s*(.39+1.64*sin(PI*a)),z=-.5+sin(PI*a)
          lance([x,y,z],[x*.86,y-s*(.58+(i%4===2?.73:.18)),z+.37],.152,5,12,-.061*x)
        }
      }
      break
    case 'bite':
      for(const s of sides)for(let i=-3;i<=3;i++){
        const x=i*.49,z=.79-.097*i*i
        lance([x,2.6+2.36*s,z],[x*.85,2.6-.42*s,z+.37],.138,5,13,.09*i)
      }
      flare(0,2.6,.88,1.42)
      break
    case 'coils':
      for(let j=0;j<3;j++){
        const a=t*j/3
        for(const [w,m] of [[.216,6],[.031,0]])path(112,w,m,1,u=>{
          const b=a+t*u*1.42,r=1.37+.65*sin(7.5*u)
          return [r*cos(b),.12+4.41*u,r*sin(b),.12+sin(PI*u*.91)]
        })
      }
      break
    case 'ward':
      for(let j=0;j<14;j++){
        const a=t*j/14,x=2.26*cos(a),z=2.26*sin(a),h=.56*cos(a*3)
        line([x,.14,z],[x,3.61+h,z],.302,6,7)
        const p=(u,v)=>[x-u*sin(a),1.87+h*.53+v,z+u*cos(a)]
        const glyph=[[0,.62],[.29,.21],[0,-.51],[-.29,.21],[0,.62]]
        for(let i=0;i<4;i++)line(p(...glyph[i]),p(...glyph[i+1]),.033,0,7)
        line(p(-.29,.03),p(.29,.03),.033,0,7)
        line(p(0,.27),p(0,-.71),.029,0,7)
      }
      for(const y of [.23,.37,3.24])oval(0,y,0,2.26,0,2.26,.05,0,7)
      break
    case 'snare':
      for(let j=0;j<9;j++){
        const a=t*j/9,x=cos(a),z=sin(a)
        lance([x*2.49,.12,z*2.49],[x*1.28,1.71,z*1.28],.12,5,8,x*.56,z*.56)
        line([x*2.43,.13,z*2.43],[2.43*cos(a+2.79),.13,2.43*sin(a+2.79)],.054,0,8)
      }
      oval(0,.14,0,2.58,0,2.58,.078,0,8)
      break
    case 'duel':
      for(const s of sides){
        const p=[s*1.76,.99,.14*s],q=[-s*2.21,4.73,.14*s]
        line([s*2.54,.26,.14*s],p,.106,5,2)
        line([s*1.35,.61,.14*s],[s*2.19,1.41,.14*s],.105,5,2)
        lance(p,q,.236,5,2,s*.32)
        lance(p,q,.051,0,2,s*.51)
        flare(...p,.64,2)
      }
      break
    case 'weight':
      for(let j=-4;j<=4;j++){
        const radius=2.72-.11*j*j
        oval(0,2.61+j*.57,0,radius,0,radius,.069,0,13)
        for(let i=0;i<4;i++){
          const a=t*i/4+j*.43,x=cos(a)*radius,z=sin(a)*radius
          lance([x,2.61+j*.57,z],[x*.76,2.61+j*.48,z*.76],.104,5,13)
        }
      }
      flare(0,2.61,0,1.13,13)
      break
    case 'dart':
      for(let j=-2;j<=2;j++){
        const a=[-3.54,3.1+j*.68,-2.14+j*.26],b=[2.16+j*.51,1.82+j*.12,1.8]
        lance(a,b,.079,6,6,.59*j,.17*j,.026*(j+2))
        lance([b[0]-1.2,b[1]+.48,b[2]-.58],b,.133,5,6)
        flare(...b,.41,6)
      }
      break
    case 'knot':
      for(let j=0;j<3;j++)path(83,.097,6,2,u=>{
        const a=u*t,b=j*t/3,r=1.57+.81*cos(a*2)
        return [r*cos(a+b),2.61+r*sin(a+b),sin(3*a)]
      })
      break
    default:return false
    }
    return true
  })
}
export {scoreContacts}
