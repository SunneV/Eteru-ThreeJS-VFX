import {plating} from './plating.js'
import {monolith} from './monolith.js'

// The carrier has a negative space down its long axis. Two lit runways
// flank the keel. The escort launch positions follow these local sockets.
const navy='#111924',gunmetal='#2c3743',alloy='#566370',porcelain='#7e8485'
const ochre='#743a2a',gold='#d67a38',blue='#4da2c3',jade='#51a7a5'
const ends=[-1,1]
export const launchRail=[3.78,.44,1.66]

function island({loft,panel,lights},small){
  loft(gunmetal,[-4.36,.74,0,.26,.61],[-3.24,1.36,0,.81,.82],[-2.15,1.08,0,.49,.59],[-.83,.77,0,.2,.29])
  loft(porcelain,[-4.3,1.42,0,.13,.62],[-3.51,1.94,0,.32,1.13],[-2.64,1.89,0,.31,1.21],[-2.03,1.75,0,.11,.73])
  loft(navy,[-4.04,1.9,0,.12,.87],[-3.4,2.1,0,.17,1.17],[-2.74,2.02,0,.14,1.21],[-2.15,1.92,0,.09,1])
  lights.loft(blue,[-3.79,1.89,0,.049,1.06],[-3.44,2.11,0,.053,1.2],[-2.8,2.04,0,.049,1.24],[-2.13,1.94,0,.034,1.03])
  loft(ochre,[-4.12,2.1,0,.091,.8],[-3.56,2.3,0,.16,.91],[-2.58,2.24,0,.084,.74],[-2.16,2.1,0,.047,.38])
  for(const s of ends){
    loft(alloy,[-3.99,2.69,.67*s,.16,.069],[-3.63,2.4,.61*s,.36,.15],[-3.39,2.24,.5*s,.085,.081])
    panel(navy,-3.85,2.7,.67*s,.062,.61,.082)
    lights.panel(ochre,-3.85,3.04,.67*s,.072,.077,.082)
    if(small)continue
    for(let i=0;i<8;i++){
      const x=-3.63+.169*i
      panel(alloy,x,1.46,.57*s,.114,.46,.41)
      lights.panel(gold,x,1.53,.783*s,.083,.05,.052)
    }
  }
}

function collar({loft,panel},x,y,z){
  loft(navy,[x-.41,y-.14,z,.083,.167],[x-.16,y-.09,z,.128,.33],[x+.26,y-.11,z,.13,.24])
  panel(alloy,x,y,z,.39,.081,.423)
  panel(navy,x,y+.04,z,.328,.04,.32)
}

function deckArmor(d,s){
  const {deck,flank,lit}=plating(d,s)
  deck(navy,[.62,-.06],.049,[-2.15,2.77],[-1.42,2.33],[2.87,2.15],[1.68,2.88],[-1.65,3.54])
  deck(gunmetal,[.67,-.05],.11,[-1.33,2.95],[1.68,2.3],[2.49,2.31],[1.52,2.87],[-1.1,3.32])
  deck(ochre,[.53,-.043],.072,[2.22,2.35],[4.12,1.94],[4.38,1.92],[3.17,2.35])
  flank(gunmetal,[3.55,-.15],.046,[-2.25,.04],[.66,.08],[.34,.4],[-1.98,.49])
  // A staggered break in the broadside reveals coolant runs between each
  // rib. The row below is mirrored on the floor of the recovery bay.
  for(let i=0;i<13;i++){
    const x=-2.2+i*.387,z=3.54-.203*x
    deck(i%4===0?porcelain:alloy,[.635,-.072],.081,[x,2.63-.1*x],[x+.23,2.66-.1*x],[x+.46,z-.46],[x+.07,z-.425])
    deck(navy,[-.69,.048],-.094,[x,1.07],[x+.26,1.21],[x+.146,2.41],[x-.108,2.43])
    lit.flank(blue,[3.55,-.15],.061,[x,.157],[x+.203,.154],[x+.24,.196],[x+.04,.206])
  }
  for(let i=0;i<6;i++){
    const x=-4.82+i*.231
    flank(alloy,[3.65,.17],.068,[x,-.34],[x+.122,-.39],[x+.43,.69],[x+.282,.67])
    lit.flank(gold,[3.74,.17],.043,[x+.41,.48],[x+.49,.48],[x+.53,.547],[x+.44,.547])
  }
}

function aerie(d,small){
  const {loft,panel,lights,nozzle}=d
  // Central spar, underslung armored keel and an offset, stepped bridge.
  loft(navy,[-5.37,-.25,0,.65,1.2],[-3.18,-.21,0,1.18,1.66],[.44,-.06,0,.78,.85],[3.58,-.26,0,.42,.33],[5.49,.02,0,.13,.145])
  loft(ochre,[-4.81,-.96,0,.16,.78],[-2.88,-1.27,0,.32,1.25],[.52,-.96,0,.34,.81],[4.4,-.23,0,.11,.18])
  loft(porcelain,[-3,.66,0,.42,.64],[-.61,.71,0,.28,.62],[1.23,.56,0,.26,.53],[5.46,.13,0,.097,.18])
  island(d,small)
  const [exit,deck,bank]=launchRail
  for(const s of ends){
    const side=(c,...pts)=>loft(c,...pts.map(([x,y,z,h,w])=>[x,y,s*z,h,w]))
    // Two catapults cut through the forward forks. No wall closes their
    // opening. Radiator fins and side bays sit below the departure plane.
    side(gunmetal,[-5.28,-.04,1.94,.39,.61],[-3.21,-.19,2.17,.69,1.44],[1.45,-.08,1.77,.51,1.25],[4.45,-.16,1.68,.22,.77],[5.4,.023,1.46,.09,.26])
    side(navy,[-3.07,.23,bank,.16,.73],[.48,.24,bank,.123,.79],[exit+.57,.17,bank,.09,.48])
    side(porcelain,[-4.84,.46,2.66,.15,.43],[-3.04,.79,2.95,.36,.53],[-1.11,.61,2.97,.23,.49],[3.42,.45,2.27,.23,.26],[5.44,.22,1.81,.08,.096])
    side(ochre,[-5.07,-.04,2.85,.19,.38],[-3.01,.36,3.32,.32,.54],[-1.36,.29,3.35,.27,.54],[3.47,.31,2.47,.22,.18],[5.55,.18,1.89,.072,.079])
    side(alloy,[-4.96,-.27,2.64,.18,.57],[-2.83,-.43,3.12,.28,.73],[1.26,-.46,2.97,.39,.43],[4.09,-.26,2.23,.091,.13])
    side(navy,[-4.33,.16,2.19,.47,.69],[-2.87,.32,1.77,.66,.92],[-2.39,.33,bank,.64,.73])
    lights.panel(gold,-2.36,.52,s*bank,.066,.26,1.31)
    for(const edge of ends){
      const offset=s*(bank+edge*.49)
      lights.loft(blue,[-2.42,deck,offset,.027,.039],[1.28,deck,offset,.028,.045],[exit,deck-.053,offset,.021,.029])
      panel(alloy,.51,deck-.07,offset,5.84,.14,.16)
    }
    for(let i=0;i<7;i++){
      const x=-2.12+i*.86,k=i/6,z=s*(3.28-.95*k)
      const w=.41-.18*k
      panel(navy,x,-.32,z,.62,.49,w*2)
      panel(alloy,x,-.74,z,.7,.21,w*2.15)
      lights.panel(blue,x,-.31,z+s*w,.51,.077,.064)
      if(!small){
        for(const m of ends)lights.loft(gold,[x,.408,s*(bank+m*.2),.016,.031],[x+.24,.408,s*bank,.016,.045])
        for(let j=0;j<4;j++)lights.panel(gold,x-.22+j*.14,-.558,z+s*w,.088,.046,.025)
      }
    }
    // Canted twin engine nacelles live outside the axial launch corridor.
    side(ochre,[-5.18,.32,2.15,.42,.52],[-4.38,.67,2.38,.61,.7],[-2.77,.64,2.65,.27,.47])
    side(porcelain,[-5.22,1.72,2.43,.17,.089],[-4.56,1.36,2.29,.57,.17],[-3.01,1.01,2.47,.11,.082])
    side(gunmetal,[-4.32,-1.65,2.39,.13,.084],[-3.25,-1.04,2.26,.61,.17],[-1.61,-.77,2.13,.089,.092])
    nozzle(-5.43,.32,s*2.23,.43)
    nozzle(-5.52,-.26,s*.71,.51)
    nozzle(-4.83,-.37,s*3.04,.23)
    if(!small)deckArmor(d,s)
    collar(d,-1.76,.947,s*2.89)
    collar(d,.27,.867,s*2.767)
  }
  for(const x of [-.42,.84,2.09])collar(d,x,.93-x*.14,0)
  lights.panel(gold,5.56,.088,0,.14,.15,.26)
  return d.finish()
}

// The interceptor has crescent winglets swept forward around a glass
// pressure pod, two needle guns and a single ventral turbine.
function kestrel(d,small){
  const {loft,panel,lights,nozzle,finish}=d
  loft(navy,[-1.96,0,0,.19,.21],[-1.12,-.08,0,.46,.61],[.51,-.06,0,.31,.52],[1.93,-.02,0,.097,.14],[2.43,.034,0,.042,.063])
  loft(alloy,[-1.88,.18,0,.074,.21],[-.48,.2,0,.234,.47],[.84,.14,0,.11,.36],[2.28,.071,0,.037,.081])
  loft('#1f454d',[-1.03,.31,0,.057,.26],[-.32,.414,0,.174,.372],[.21,.39,0,.14,.34],[.87,.245,0,.04,.16])
  for(const s of ends){
    const wing=(c,...sections)=>loft(c,...sections.map(([x,y,z,h,w])=>[x,y,z*s,h,w]))
    wing(gunmetal,[-1.88,.22,.69,.085,.18],[-.95,.07,1.11,.17,.78],[-.21,.02,1.23,.138,.96],[.58,.11,1.83,.104,.43],[1.79,.56,2.24,.04,.072])
    wing(porcelain,[-1.62,.29,.73,.081,.19],[-.88,.235,1.19,.095,.64],[.08,.177,1.5,.061,.61],[1.79,.608,2.24,.036,.079])
    wing('#205055',[-1.07,.34,1.14,.043,.128],[-.21,.246,1.46,.067,.19],[1.66,.6,2.26,.029,.054])
    wing(navy,[-1.76,-.43,.61,.052,.11],[-1.09,-.27,.72,.24,.21],[1.22,-.11,.71,.097,.17],[2.1,-.068,.66,.036,.072])
    lights.loft(jade,[-.42,.23,2.06*s,.031,.061],[.47,.24,2.23*s,.041,.07],[1.84,.616,2.29*s,.061,.062])
    lights.panel(jade,2.12,-.066,.67*s,.095,.101,.123)
    nozzle(-1.83,-.238,.685*s,.176)
    const {deck,flank,lit}=plating(d,s)
    deck(navy,.119,.047,[-1.41,.4],[-.81,.399],[.53,1.07],[.28,1.28],[-1.08,.87])
    deck(alloy,.157,.046,[-1.21,.47],[-.76,.45],[.42,.97],[.3,1.13],[-.83,.77])
    flank(gunmetal,[.78,.061],.065,[-1.78,.622],[-1.16,.145],[-.44,.14],[-1.19,.636])
    flank(porcelain,[.84,.061],.018,[-1.721,.609],[-1.43,.41],[-.901,.436],[-1.21,.612])
    lit.flank(jade,[.28,-.109],.076,[-.479,.37],[.47,.267],[.46,.3],[-.332,.435])
    if(small)continue
    for(let i=0;i<6;i++){
      const x=-1.022+.128*i
      deck(i%2?alloy:gunmetal,[.27,-.042],.043,[x-.05,1.09],[x+.017,1.064],[x+.26,1.663],[x+.173,1.707])
      panel(navy,x,-.18,.88*s,.063,.137,.17)
    }
    deck(alloy,[.174,-.112],.042,[.81,.23],[1.714,.127],[1.998,.416],[1.45,.486])
    wing('#163139',[-1.397,.076,.532,.131,.186],[-.643,.085,.59,.071,.148],[.724,.05,.596,.039,.037])
    lights.panel(jade,-1.394,.082,.557*s,.055,.119,.188)
  }
  loft(navy,[-.778,.462,0,.049,.334],[-.703,.471,0,.053,.362],[-.653,.425,0,.032,.347])
  loft(gunmetal,[-.897,.471,0,.075,.037],[-.38,.575,0,.042,.024],[.282,.503,0,.045,.02],[.867,.267,0,.076,.017])
  nozzle(-2.01,-.026,0,.293)
  lights.panel(jade,2.46,.029,0,.07,.07,.094)
  return finish()
}
export const carrier={aerie,kestrel,monolith}
