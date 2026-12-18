import {frontierCraft} from './craft.js'
import {forceStage,frontierScore} from './score.js'
import * as T from 'three'

// Rows and action scores correspond by index. The material code sets a physical
// colour ramp only; the motion, silhouette and timing live in the score below.
// Uppercase = large technique, lowercase = medium, number = tenths of a second.
export function frontierCatalog(){
  const pigments={
    s:['Metal','141c29 f29346 fff3c4'],p:['Metal','1b2b35 96c6d6 ffeaa5'],
    c:['Earth','351e1c cb8550 ffe6b5'],d:['Earth','4c2b21 e7bb6b fff8d8'],
    f:['Fire','420e0d f5490d ffd364'],a:['Fire','370f2b fa7424 fff3ba'],
    w:['Air','1e273c 9dc5c8 fff8d5'],t:['Lightning','29173c 7988f6 cafaff'],
    i:['Ice','0e233e 51bad2 e0ffff'],o:['Water','0b2937 17a6ad a5f8ee'],
    m:['Nature','222517 7fa450 fde690'],v:['Poison','202139 7bb832 f0fc87'],
    n:['Shadow','110e24 8b4974 f7986d'],g:['Light','5d291c f9ac40 fff5ce'],
    b:['Blood','370c1c d33331 f1b98a'],k:['Arcane','181935 5d7cb9 ffc478']
  }
  const rows=`S28|Groaning Gate|Iron jaws close on a shield wedge. Recoil pries up the cobbles.
p20|Bolt Deflection|A bolt skips off a fan of plates and dives into sand.
c25|Skipping Slab|A stone slab skips off the ground and sweeps under the guard.
P27|Veteran’s Shell|Rows of bucklers encircle the impact and repel incoming fire.
s23|Watch Hooks|Paired hooks stretch a steel curtain and tear it sideways.
G28|Bull Front|Two horns knock a strike upward. A headbutt lifts the ground.
c21|Shield Heel|A buried shield rim catapults stones above the guard.
s22|Offered Steel|An open guard catches a spearhead and spins it back at its source.
W29|Drawing Bastion|Air collapses behind a wall of shields and jets through its center.
S31|Breach the Stockade|A wedge forces through two lines of stakes and clears a corridor.
s21|Hip Throw|A low grip swings high and ends in a sideways slam.
B24|Uphill Suplex|A skid sweeps the legs. A backward arch drives a crater into stone.
p24|Elbow Lock|An interlocking grip snaps in a short shoulder twist.
C27|Grapple Mill|A sweeping ground spin turns into an overhead toss and heavy fall.
b19|Tendon Sweep|A low hook buckles the knee and a second blow drives it down.
p23|Bridge Pincers|Twin clamps catch a target before a ripping lift scatters filings.
S28|Saddle Drag|A taut line drags a captive along stone and abruptly lets go.
c24|Lever Roll|A roll shifts weight to the far end of a lever and splits the ground.
n22|Blind Angle|A grip vanishes just before contact. The throw returns from behind.
G32|Double Hoist|Two overhead throws cross and collide in midair.
w17|Falcon Vault|A toe launch leads to a diagonal vault and descending heel.
p19|Breath of the Fist|A squeeze of air shoots through a guard and bursts behind it.
b22|Rib Triangle|Knee, elbow and palm close a triangular trail.
W27|Heel Windmill|Kicks rotate around two rising axes with a fan of dust.
S21|Muffled Clinch|A clinch hides the flash. A delayed wave drives the block away.
c22|Knuckle Press|A fist rakes the paving and lifts a diagonal seam of rubble.
p19|Switch Guard|A hand trail stops at a crossing where a fast hook picks it up.
W24|Inverted Compass|A hand plant anchors two overhead kick arcs of different radii.
b21|Ram Shoulders|A forward burst shoves the guard aside and a spin blocks escape.
C30|Quarry Fist|A palm lifts a pillar, breaks the crown and scatters its core.
s24|Warden’s Pendulum|A chain weight swings twice and grazes the paving in a spray of sparks.
P29|Windlass|Three coils reel in an anchor and cast it backward.
c25|Sand Anchor|A buried hook tears out a block of sandstone and hauls it back.
s26|Parted Chain|A taut chain breaks at the middle. Both loose ends lash the ground.
N28|Hunter’s Noose|A ground snare snaps upward and frays into dark strands.
s23|Cliff Rebound|A weight rebounds off a pillar, winds around another and hits stone.
B29|Two Sharp Ends|Chains fly apart, swing around and cross low.
p21|Hanging Hook|A high hook drives a swinging vault into a long slide.
S31|Chain Cage|Four anchors tighten a cage. One corner releases and pivots the rest.
T30|Conduit Links|Current runs between anchors, blows out the links and calls a sky strike.
D32|Dune Gallop|Hoofbeats converge on a dune crest. The final stride kicks up sand.
S27|Crossfield Lance|A lance skims the dust, snaps and splits into two points.
C30|Axle Bounce|Parallel ruts vanish at a ledge and resume with a heavy landing.
A32|Incendiary Canister|A lobbed shell breaks open and scatters burning fragments.
S30|Ballista Tension|Ballista arms snap forward. A heavy bolt pierces two standing slabs.
D29|Trampled Bank|A rear charge crushes a ridge outward from the middle.
C34|Counterweight Sling|A short swing hurls a boulder above a wall. Debris ricochets back.
F35|Pitch Cask|A rolling cask spills twin trails that ignite from their tips.
S32|Scythed Wheels|Twin rims slice stone, break free and collide on a turn.
G37|The Last Gate|Three ram blows buckle iron doors and shear their hinges.
D31|Mantle of Sand|A gust pulls a sandy curtain upward and opens a narrow passage.
d25|Dune Runner|A serpentine furrow cuts the slope and burrows under the surface.
C34|Sandstone Bridge|Stone teeth form an arch that breaks from its keystone.
d24|Dune Edge|Wind strips the topsoil and exposes a razor ridge.
D31|Caravan Sinkhole|The ground sinks in a spiral. Gravel pours over its broken rim.
D30|Walking Columns|Wandering sand columns meet and braid around a shared axis.
C28|Fault Step|Fault plates slip in opposite directions and eject rubble.
d23|Dry Rain|A gust lifts gravel high. It rains down in a wave from the left.
D32|Buried Edges|A drifting bank exposes a fan of stone blades folding inward.
C36|Canyon Ribs|A crack races down a valley, heaving up curved ribs of stone.
F28|Heart of the Forge|Bellows stir the coals. An angled strike squeezes out a fan of metal.
a25|Split Crucible|Two streams of molten metal escape onto cold stone.
F31|Firebrand Horseshoe|Fire races along a horseshoe and shoots from its open ends.
a25|Quench|A glowing blade dips through the surface and hides in hissing steam.
F33|Burnt Span|A suspended span of flame snaps and falls onto its supports.
f23|Ember Vent|A vent releases a hot jet sheared by a crosswind.
A29|Rolling Mill|Two fiery rollers pinch a strip of hot metal and launch it sideways.
F30|Underground Fuse|Sparks sink underground and light a staircase of burning flues.
a27|Field Furnace|Four tongues of heat draw in air and merge into a plume of sparks.
F35|Flaming Crown|Raised brands lean together and the burning tip bursts outward.
I31|Icefall Break|A split runs through an ice shelf and breaks out its center.
t23|Wet Armor Arc|A flash skates across a curved guard and arcs behind it.
O29|Tidal Flail|A jet rises into a loop and splits into spray at two heights.
I27|Rime on the String|A freezing bowstring snaps and releases diverging ice needles.
T34|Walking Thunder|A discharge skips between iron stakes and grounds at either end.
i24|Icicle Shear|A descending icicle shatters in midair under a side blow.
W30|Mountain Pass Gust|Opposing winds funnel a broad front into a narrow jet.
O32|Dam Break|A wave strikes a rock wedge and curls around both flanks.
T28|Forked Charge|A descending flash splits into low forking streams.
I36|Ridge Prison|A cold wave raises slanted pillars. An inner impact breaks their tips.
m25|Thorn Barb|A rising barb drags tangled roots up from the soil.
V31|Venom Blister|A vapor blister swells in a shallow bowl and pops under a downward jab.
m24|Harpoon Retrieval|A harpoon catches the rim. Its vibrating line pries the point loose.
N28|Ash Walker|Each footprint sinks into dark dust. A silent knife springs from the last.
v23|Toxic Spatter|A thrown vial shatters against stone and covers it with settling mist.
M32|Root Nest|Crawling tendrils weave over loose wood and pin it down.
n26|Shadow Stepover|Rushing tracks cross. Their impacts register a moment later.
V29|Censer Swarm|Smoke spirals upward and releases a swarm of spinning venom needles.
m26|Bent Bough|A loaded branch springs free and sends splinters uphill.
N31|Rook Wings|Two dark veils rise from the battlefield and dive on a shared mark.
G35|Dawn Standard|A standard springs from the soil and unfurls three bands of light.
K34|Astrolabe Turn|Inclined orbits intersect and mark a vertical strike.
S29|Riven Mail|A mesh of metal links pulls apart and opens a central hole.
K32|The Absorber|Incoming projectiles freeze on a thin wall. It returns their energy in one blow.
B30|Crimson Trail|Three stacked trails merge at the base and split a stone slab.
W33|Inverted Hurricane|A broad funnel narrows above and drops in two opposing spirals.
G34|Solar Bracer|A moving lens gathers light into a wedge and burns a fissure into earth.
T33|Lightning Rod|A metal spike rises at the center to intercept lateral discharges.
K36|The Broken Hourglass|Two cones meet in midair. A diagonal slash releases their core.
A39|Siege End|Pillars buckle under fire. A final blast lifts a burning gate off its hinges.`
  return rows.split('\n').map((row,variant)=>{
    const [spec,short,name]=row.split('|')
    const [element,colors]=pigments[spec[0].toLowerCase()]
    return {id:3001+variant,cat:'vanguard-combat',kind:'frontier',short,name,variant,
      duration:Number(spec.slice(1))*.1,loop:false,size:1,energy:1,mods:[],element,
      inspiration:'Vanguard Combat',scaleTag:spec[0]===spec[0].toUpperCase()?'epic':Number(spec.slice(1))<22?'small':'medium',
      colors:colors.split(' ').map(c=>'#'+c)}
  })
}

// Compile the score into three immutable batches. The CPU never updates mesh
// buffers per frame. GPU time is absolute; jumping to a timestamp is exact.
// An external score receives the same drawing primitives as the native scores.
export function frontier(group,r,score){
  const {sin,cos,hypot,PI,max,min,imul,round,abs}=Math, tau=2*PI
  const i=r.variant??(r.id-3001)
  const prism=r.kind==='prism',psy=r.kind==='psyche'
  const forged=!prism&&!psy,water=forged&&r.element==='Water'
  const hits=[],wards=[],strokes=[]
  const lod=max(0,min(3,r.lod|0)),ink=r.style==='toon',paint=r.style==='stylized',real=r.style==='natural'
  const fine=lod<2&&r.quality!=='eco'
  const quality=(r.density??1)*(ink?.56:paint?.74:real?.92:1)*(r.quality==='eco'?.72:1)
  let state=r.seed>>>0
  const random=()=>((state=imul(state,1664525)+1013904223>>>0)/4294967296)
  const stage=forceStage()
  const {C,G,H,L,R,A,B,both,many,plus,ring,face,mix,bend}=stage
  const batch=()=>({position:[],coord:[],launch:[],event:[],index:[]})
  const lines=batch(),flecks=batch(),chips=batch()
  const push=(b,p,coord,v,life)=>{
    b.position.push(p[0],max(.032,p[1]),p[2]);b.coord.push(...coord);b.launch.push(...v);b.event.push(...life)
  }
  // t and dt use hundredths of the animation length. Trails remember their
  // launch phase at each point along the original curve.
  function path(t,dt,w,fn,kind=0,persist=23,div=42){
    if(forged&&w>.065&&kind<5&&kind!==2)strokes.push({t,dt,w,fn,kind})
    if(water&&(kind===0||kind===4)){
      kind=5;w*=2.6;persist=34
    }
    // Keep discrete lightning and fissure knots intact. Smooth curves alone
    // benefit from extra subdivision when viewed up close.
    const samples=div<=16?[1,1,.78,.62]:[1.64,1.22,.78,.47]
    const n=max(3,round(div*samples[lod])),s=random()
    let v=fn(0),prev=v
    for(let j=0;j<=n;j++){
      const u=j/n,q=j<n?fn((j+1)/n):v
      const k=lines.position.length/3,dir=[q[0]-prev[0],q[1]-prev[1],q[2]-prev[2],kind]
      for(const side of [-1,1])push(lines,v,[u,side,s],dir,[t,dt,w,persist])
      if(j<n)lines.index.push(k,k+1,k+2,k+2,k+1,k+3)
      prev=v;v=q
    }
  }
  const arc=(t,p,q,x=0,y=0,z=.36,w=.17,dt=18,kind=0)=>path(t,dt,w,bend(p,q,[x,y,z]),kind,kind===1?36:23)
  const line=(t,p,q,w=.12,dt=13,kind=0)=>path(t,dt,w,u=>mix(p,q,u),kind,26,12)
  const circle=(t,p,r,tilt=0,dt=20,w=.12,kind=0)=>path(t,dt,w,u=>{
    const a=u*tau;return plus(p,r*cos(a),r*sin(a)*sin(tilt),r*sin(a)*cos(tilt))
  },kind,31,66)
  const spiral=(t,p,q,r1,r2,turns=1.7,dt=30,w=.11,kind=0,start=0)=>{
    path(t,dt,w,u=>ring(mix(p,q,u),start+u*tau*turns,r1+(r2-r1)*u),kind,32,round(46*max(1,Math.abs(turns))))
  }
  function zap(t,p,q,m=1){
    const controls=[]
    for(let j=0;j<=16;j++){
      const a=j===0||j===16?0:m
      controls.push(plus(mix(p,q,j/16),(random()-.5)*a*.66,(random()-.5)*a*.48,(random()-.5)*a*.44))
    }
    path(t,10,.055*m,u=>controls[min(16,round(u*16))],3,21,16)
    if(lod<2)for(let j=3;j<=14;j+=4){
      const o=controls[j],p2=plus(o,random()*1.25-.625,random()*.8-.52,random()-.5)
      arc(t+j*.6,o,p2,.19,-.13,.14,.026,8,3)
    }
  }
  function puff(t,o,v,size,role=0,life=34){
    const k=flecks.position.length/3,s=random(),rot=random()
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])push(flecks,o,[x,y,s],[...v,rot],[t,life,size,role])
    flecks.index.push(k,k+1,k+2,k,k+2,k+3)
  }
  // Local coordinates encode a tapered hexagonal monolith, tumbling rock,
  // triangular flame, or levitating cube. Origin = pivot, v = axis/flight.
  function solid(t,p,v,w,type=0,life=54){
    const s=random(),n=chips.position.length/3
    const sides=type===4?4:type===3?3:type===1?6:5
    for(let j=0;j<sides;j++){
      const a=tau*j/sides+PI*.25
      for(const edge of [0,1]){
        const radial=type===4?1:(edge?(type===1?.44:.51):.93)*(.72+random()*.42)
        const h=type===4?edge:edge?.74+random()*.2:random()*.09
        push(chips,p,[cos(a)*radial,h,sin(a)*radial],[...v,s],[t,life,w,type])
      }
      const k=n+j*2,u=n+((j+1)%sides)*2
      chips.index.push(k,u,k+1,u,k+1,u+1)
      if(j>0&&j<sides-1)chips.index.push(n,k,u,n+1,k+1,u+1)
    }
    if(type!==4){
      const top=n+sides*2
      push(chips,p,[.08,1.14,-.11],[...v,s],[t,life,w,type])
      for(let j=0;j<sides;j++)chips.index.push(top,n+2*j+1,n+2*((j+1)%sides)+1)
    }
  }
  const rock=(t,p,v,w=.43,life=49)=>solid(t,p,v,w,prism?3:psy?4:1,life)
  function dust(t,o,d=[0,.34,0],power=1,n=14){
    for(let j=0;j<max(2,round(n*quality));j++){
      const a=random()*tau,x=random()*power
      puff(t+random()*5,plus(o,.17*cos(a),.12,.17*sin(a)),plus(d,x*cos(a),random()*.87*power,x*sin(a)),(.21+.55*random())*power,1,25+random()*24)
    }
  }
  function hit(t,o=G,m=1,axis=[0,0,0]){
    if(forged)hits.push([t,o,m])
    const low=o[1]<.3
    puff(t-.6,o,[0,0,0],m*.94,2,17)
    puff(t,o,[0,0,0],m*1.52,low?3:4,24)
    const n=round((low?72:62)*quality*m)
    for(let j=0;j<n;j++){
      const a=random()*tau,z=random()*2-1,R=Math.sqrt(1-z*z),speed=(1+random()*6.2)*m
      const v=plus(axis,cos(a)*R*speed,(low?Math.abs(z)+.22:z+.35)*speed,sin(a)*R*speed)
      puff(t+random()*3.5,o,v,.008+random()*.023,0,12+random()*24)
      if(j%5===0)solid(t+random()*3,o,v.map(x=>.74*x),(.03+.091*random())*m,0,30+random()*24)
    }
    dust(t,o,axis.map(x=>.21*x),.84*m,low?16:6)
  }
  function fissure(t,p,q,s=1){
    const pts=Array.from({length:15},(_,j)=>plus(mix(p,q,j/14),s*.23*(random()-.5),0,s*.32*(random()-.5)))
    path(t,13,.057*s,u=>pts[round(u*14)],2,49,14)
    for(let j=2;j<13;j+=4){
      dust(t+j,pts[j],[0,.27,0],.67*s,5)
      if(lod<2)line(t+j,pts[j],plus(pts[j],.64*s*(random()-.5),0,.8*s*(random()-.5)),.029,9,2)
    }
  }
  function burst(t,p=G,m=1){
    hit(t,p,m)
    many(7,a=>fissure(t+2,p,ring(p,a+.22*random(),m*(.98+random())),.82*m))
  }
  function wall(t,o=C,radius=1.64,n=6,tilt=0){
    if(forged)wards.push([t,o,radius,n,tilt])
    many(n,(a,j)=>{
      const p=face(o,a+tilt,radius,-.21),q=face(o,a+tau/n+tilt,radius,-.21)
      line(t+2*j,p,q,.059,10,1)
      line(t+j,o,p,.107,12,4)
      arc(t+j+6,p,q,0,0,.7,.105,11,4)
    })
    puff(t+6,o,[0,0,0],radius,4,36)
  }
  function roar(t,p,q,m=1){
    line(t,p,q,.38*m,13)
    many(7,a=>arc(t,p,q,.66*cos(a)*m,.75*sin(a)*m,.47*sin(a),.043*m,17,3))
    hit(t+15,q,m)
  }
  const lasso=(t,p,q,h=1.05,dt=25)=>path(t,dt,.082,u=>{
    const v=mix(p,q,u),a=u*4*PI,r=h*sin(PI*u)
    return plus(v,.1*r*cos(a),r*sin(a),r*cos(a))
  },1,31,76)
  const eddy=(t,p,h,rad,dir=1)=>many(3,a=>spiral(t,p,plus(p,0,h),.23,rad,dir*1.6,38,.14,0,a))
  function slide(t,p,q,dt=20){
    line(t,p,q,.09,dt,2)
    for(let j=0;j<7;j++)dust(t+dt*j/7,mix(p,q,j/7),[0,.62,0],.7,5)
  }
  const panel=(t,p,h=3)=>{if(i!==44||!forged)solid(t,p,[0,h,0],.82,1,60)}
  const perform=score||frontierScore
  perform(i,{...stage,path,arc,line,circle,spiral,zap,puff,solid,rock,dust,hit,fissure,burst,wall,roar,lasso,eddy,slide,panel,random})
  if(forged){
    // Sample the original splines, then launch a layer of torn filaments,
    // metal filings and wake vortices at the arrival time of each sample.
    const stone=r.element==='Earth',fire=r.element==='Fire'
    for(const {t,dt,w,fn,kind} of strokes.slice(0,fine?36:20)){
      const start=fn(0),end=fn(1),span=hypot(...end.map((x,j)=>x-start[j]))
      const count=max(4,round(quality*(water?57:fire?26:kind===1?10:17)))
      const curl=random()*tau
      for(let j=0;j<count;j++){
        const u=(j+random())/count,p=fn(u),q=fn(min(1,u+.02))
        const v=q.map((x,k)=>x-p[k]),speed=1/max(.005,hypot(...v))
        const force=random()*2.2+.65
        const direction=v.map((x,k)=>x*speed*force+(random()-.5)*(water?4.6:2.1)+(k===1?(water?2.54:fire?2.1:1.13):0))
        puff(t+u*dt,p,direction,(.013+.023*random())*(water?1.57:1),water?5:0,15+random()*18)
        if(j%5===0) puff(t+u*dt,p,direction.map(x=>x*.18),.18+.31*random(),1,18+random()*17)
        if(stone&&j%6===0)solid(t+u*dt,p,direction,.046+.077*random(),0,26)
      }
      if(span<.7||kind===1)continue
      const width=water?.65:fire?.48:.12+w*.91
      path(t+1,dt*1.07,width,u=>plus(fn(u),0,.09*sin(u*8+curl),-.047),water?5:6,28,30)
      for(let j=0;j<(water?5:fine?2:1);j++){
        const a=curl+j*2.39
        path(t+random()*4,dt+random()*2,.019+random()*.048,u=>{
          const b=u*8+a,d=width*(.32+.24*sin(u*PI))*sin(u*PI)
          return plus(fn(u),cos(b)*d,sin(b)*d,cos(b)*d)
        },water?5:7,28,28)
      }
    }
    for(const [t,o,m] of hits){
      if(o[1]<.3){
        puff(t,o,[0,0,0],m*2.23,6,47)
        for(let j=0;j<(fine?10:5);j++){
          const a=j*2.39996
          dust(t+2,ring(o,a,m*.58),[1.9*cos(a),.25,1.9*sin(a)],m*.69,3)
        }
      }
      for(let j=0;j<(fine?16:8);j++){
        const a=j*2.4,d=m*(.72+random()*1.34)
        const x=d*cos(a),y=o[1]<.3?abs(d*sin(a)):d*sin(a)
        path(t+random()*3,9+random()*8,.02+.07*random(),u=>plus(o,u*x,u*y+.38*sin(PI*u),.62*u*sin(a*7)),7,16,12)
      }
    }
    if(i===77){
      // The incoming wall breaks against the wedge into paired curling sheets.
      both(s=>{
        for(let j=0;j<7;j++){
          const a=j*.34+s*.32
          path(23+j*1.64,34,.64-j*.052,u=>[
            s*(.12+3.41*u+.6*sin(PI*u)),2.29*(1-u)+.28+sin(PI*u)*(1.14+.95*sin(a+4*u)+.18*s),
            1.33*u+.31*j+.53*sin(u*tau+a)
          ],5,39,59)
          for(let k=0;k<round(31*quality);k++){
            const u=random(),v=s*(1.2+random()*2.93)
            puff(25+j+u*22,[s*(.22+u*2.43),2.13-u*1.62,1.12+u],[v,1.86+random()*4.25,random()*2],.013+.063*random(),5,42)
          }
        }
        dust(39,[s*1.67,.24,1.21],[s*1.6,1.13,.34],1.29,28)
        puff(49,[s*2,.13,1.34],[0,0,0],2.42,3,44)
      })
    }
  }
  // All three passes share colours in linear RGB. Additive sparks go last,
  // after occluding grit and pressure trails.
  const uniform=value=>({value})
  const [a,b,c]=r.colors.map(x=>new T.Color(x))
  const uniforms={dusk:uniform(a),accent:uniform(b),tip:uniform(c),gust:uniform(new T.Vector2()),time:uniform(0),phase:uniform(0),
    strength:uniform(r.turbulence??1),mode:uniform(real?0:ink?3:paint?2:1),family:uniform(prism?1:psy?2:0)}
  const shared=`
    #define FORCE_DETAIL ${fine?1:0}
    uniform vec3 dusk,accent,tip;
    uniform float time,phase,strength,mode,family;
    uniform vec2 gust;
    varying vec4 v,l;
    varying vec3 localStone;
    float hash12(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise2(vec2 p){
      vec2 f=fract(p),k=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash12(k),hash12(k+vec2(1,0)),f.x),mix(hash12(k+vec2(0,1)),hash12(k+1.),f.x),f.y);
    }
    float sat(float x){return clamp(x,0.,1.);}
    float ending(){return 1.-smoothstep(86.,100.,phase);}
    mat2 rotate2(float a){float co=cos(a),si=sin(a);return mat2(co,si,-si,co);}
    vec3 metal(float f){return mix(dusk,accent,sat(f*1.6)) + tip*pow(sat(f),5.);}
    vec3 hue(float f,float offset){
      vec3 pal=metal(f);
      if(family>1.5)pal=mix(pal,.56+.52*cos(6.283*(f+.22*offset+time*.21+vec3(.0,.32,.67))),.53);
      if(family==1.)pal=mix(pal,mix(accent,tip,step(.66,f)),.27);
      return max(vec3(0.),pal);
    }
  `
  const animateCraft=forged&&frontierCraft(group,r,uniforms,shared,hits,wards,strokes)
  function draw(batch,label,vs,fs,order,solidPass=false){
    if(!batch.index.length)return
    const geometry=new T.BufferGeometry()
    for(const key of ['position','coord','launch','event'])
      geometry.setAttribute(key,new T.Float32BufferAttribute(batch[key],key==='coord'||key==='position'?3:4))
    geometry.setIndex(batch.index)
    const material=new T.ShaderMaterial({
      uniforms,side:T.DoubleSide,transparent:true,depthWrite:solidPass,forceSinglePass:true,
      vertexShader:shared+`
      attribute vec3 coord;
      attribute vec4 launch,event;
      void main(){
        float age=(phase-event.x)/max(.001,event.y);
        vec3 p=position;
        `+vs+`
        gl_Position=projectionMatrix*mv;
        // A ribbon interpolates age across each triangle. Clip only entire
        // particles; moving a single ribbon vertex would stretch its trail.
        ${batch===lines?'':'if(age<0.||age>1.)gl_Position=vec4(3.,3.,1.,1.);'}
      }`,
      fragmentShader:shared+`
      void main(){
        `+fs+`
        if(opacity<.003)discard;
        gl_FragColor=vec4(col,sat(opacity)*ending());
        #include <colorspace_fragment>
      }`
    })
    const mesh=new T.Mesh(geometry,material)
    mesh.name=label;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
  }
  draw(chips,'Frontier · material fragments',`
    float f=sat(age),id=launch.w,size=event.z;
    vec3 axis=launch.xyz;
    vec3 q=coord;
    localStone=coord;
    if(event.w<.5){
      float dt=f*event.y*.025;
      q.y=(q.y-.5)*(1.61+id);
      q.xz=rotate2(id*5.79+dt*9.)*q.xz;
      q.yz=rotate2(dt*4.68+id*8.)*q.yz;
      p+=axis*dt;
      p.y-=5.64*dt*dt;
      if(p.y<.0)p.y=.12*abs(p.y);
      p.xz+=gust*.015*dt;
      p+=q*size*(1.-smoothstep(.58,1.,f));
    }else{
      vec3 k=normalize(axis+vec3(.001,.001,0.));
      vec3 h=normalize(cross(k,abs(k.z)<.88?vec3(0,0,1):vec3(1,0,0)));
      vec3 b=cross(h,k);
      float u=smoothstep(0.,.29,f)*(1.-smoothstep(.71,1.,f));
      if(event.w>3.5){
        q.y=(q.y-.5)*1.41;
        q.yz=rotate2(id*2.7+time*1.1)*q.yz;
        q.xz=rotate2(id*2.4+time*.94)*q.xz;
        p+=q*size*u+axis*(u+.04*sin(7.*time+id));
      }else{
        p+=(q.y*axis+(h*q.x+b*q.z)*size)*u;
      }
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    v=vec4(p,f);l=vec4(event.w,id,q.y,q.x);
  `,`
    vec3 n=normalize(cross(dFdx(v.xyz),dFdy(v.xyz))+vec3(.0000001));
    float face=.51+.47*dot(n,normalize(vec3(.29,.83,.44)));
    // Bind fracture and colour detail to a shard's unrotated coordinates.
    vec2 uv=localStone.xy+localStone.z*vec2(.47,.68)+l.y*5.;
    float grain=noise2(uv*8.);
    #if FORCE_DETAIL
      float dust=noise2(uv*32.+grain);
      grain=mix(grain,dust,.36);
    #endif
    float edge=pow(1.-abs(n.z),4.);
    float outline=smoothstep(.72,1.08,l.z);
    float hot=.5*exp(-5.*v.w)+.78*outline+.17*edge;
    vec3 col=mix(vec3(.055,.041,.032),dusk,.48)*(.3+face*grain*2.7)+hue(hot,l.y)*hot;
    #if FORCE_DETAIL
      float seam=abs(noise2(uv*4.+grain*.61)-.53);
      float vein=1.-smoothstep(.005,.028+fwidth(seam),seam);
      col+=(accent*.56+tip*.18)*vein*(.13+outline+.8*exp(-6.*v.w));
      col*=.83+.41*dust;
    #endif
    if(family>.5||mode>1.5)col=hue(.1+face*.49+.21*hot,l.y)*(.45+face+outline)+tip*outline*.79;
    if(family==1.){
      float tone=face*.63+.26*l.z+.18*l.y;
      vec3 base=mix(dusk,accent,.19+.76*smoothstep(.12,.67,tone));
      base=mix(base,tip,.74*step(.763,l.y)*smoothstep(.26,.65,tone));
      float glint=1.-smoothstep(.0,.038,abs(l.z+l.w*.3+fract(v.w*1.41+l.y)-1.12));
      base*=.87+.28*smoothstep(.35,.52,grain);
      col=base*(.52+tone+.31*step(.47,tone))+tip*(1.71*outline+.39*glint);
    }
    if(family>1.5){
      vec3 tint=hue(.17+.5*face,l.y*3.1);
      vec3 cube=abs(localStone-vec3(0.,.5,0.))*vec3(1.414,2.,1.414);
      float ridge=max(min(cube.x,cube.y),min(cube.z,max(cube.x,cube.y)));
      float rim=smoothstep(.93-fwidth(ridge),1.,ridge)*step(3.5,l.x);
      col=tint*(.16+.86*face)*(.8+.34*grain)+tip*(.58*edge+.23*outline+.87*rim);
    }
    if(mode>2.5)col=mix(dusk,accent,step(.46,face))+.51*tip*step(.77,face);
    float opacity=smoothstep(.0,.024,v.w)*(1.-smoothstep(.91,1.,v.w));
  `,3,true)
  draw(lines,'Frontier · ribbons and chains',`
    age=(phase-event.x-event.y*coord.x)/event.w;
    float f=sat(age),s=coord.z;
    float w=event.z*coord.y*(1.-.43*f);
    if(mode<2.&&launch.w!=1.)w*=1.33;
    if(mode==3.)w*=1.33;
    if(mode==2.)w*=1.16;
    if(mode==0.)w*=.83;
    if(launch.w!=2.){
      p.xz+=gust*.026*f*f;
      p.y+=f*.18*strength*sin(9.*coord.x+s*19.+time);
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vec3 tangent=mat3(modelViewMatrix)*launch.xyz;
    vec2 side=vec2(-tangent.y,tangent.x);
    mv.xy+=w*length(modelViewMatrix[0].xyz)*side/max(.0001,length(side));
    v=vec4(coord,age);l=vec4(launch.w,w,event.y,event.z);
  `,`
    float u=v.x,x=v.y,s=v.z,f=sat(v.w);
    if(v.w<-.028||v.w>=1.)discard;
    vec2 p=vec2(12.*u-time*4.,x*4.+s*33.);
    float noise=noise2(p);
    #if FORCE_DETAIL
      noise=mix(noise,noise2(p*vec2(2.4,3.8)+noise),.32);
    #endif
    float signedDist=x+strength*(noise-.5)*.25;
    float width=abs(signedDist);
    float aa=min(.42,.52*fwidth(signedDist));
    float life=smoothstep(-.028,.002,v.w)*(1.-smoothstep(.27,1.,f));
    float head=exp(-19.*f);
    float center=exp(-6.*width/(1.+aa*2.)) / (1.+aa);
    float masks=1.-smoothstep(.16,.96,width);
    float fade=smoothstep(0.,.12,u)*(1.-smoothstep(.84,1.,u));
    float glare=masks*(.21+.53*noise)+center+head*.34;
    vec3 col=hue(glare,s)*(1.+2.06*center+head)+accent*.46*exp(-29.*abs(width-.54));
    float opacity=life*masks*(.68+noise)*(.23+.77*fade);
    if(l.x==1.){
      float d=length(vec2((fract(u*19.)-.5)*2.,x));
      float bevel=abs(d-.65);
      float chain=1.-smoothstep(.12,.29+min(.24,fwidth(d)),bevel);
      col=mix(dusk,mix(tip,accent,.54),chain)*(.34+noise)+tip*(head+chain*exp(-12.*abs(bevel-.11)));
      opacity=life*masks*(.62+chain);
    }else if(l.x==2.){
      col=mix(vec3(.013,.009,.007),accent*1.42,exp(-8.*width)*(1.-smoothstep(.0,.64,f)));
      opacity=life*(1.-smoothstep(.41,.94,width));
    }else if(l.x==3.){
      col=hue(glare,s)*2.21+tip*center;
    }else if(l.x==4.){
      col=mix(dusk,accent*(.8+head),.17+noise*.54+center*.38);
      opacity=life*masks;
    }
    #if FORCE_DETAIL
      // Separate bright capillaries move at the two margins. The narrow
      // filament fades into the broader scattering lobe as pixels shrink.
      if(l.x==0.||l.x>2.5){
        float hair=width-.47-.14*sin(16.*u+s*13.-time*6.)-.26*(noise-.5);
        float fiber=exp(-abs(hair)*39./(1.+6.*aa))/(1.+5.*aa);
        float flake=noise2(vec2(u*19.-time*3.,x*21.+s*39.));
        float cut=1.-smoothstep(.31,.88,f+.38*width-.32*flake);
        col+=(accent*.53+tip*(.26+flake))*fiber*(.4+fade);
        opacity*=.41+.36*cut+.4*flake;
        opacity+=life*masks*fiber*.58;
      }
    #endif
    if(family==1.)col+=tip*smoothstep(.69,.85,noise)*.61;
    if(family==0.&&l.x==0.)col*=.72;
    if(family>1.5)col+=hue(s,u)*(.23+.2*sin(23.*x+time*9.)*(1.-sat(3.*aa)));
    if(l.x==5.){
      vec2 uv=vec2(8.*u-time*3.,x*1.62+s*19.);
      float eddy=noise2(uv);
      float sheet=noise2(uv*vec2(2.4,3.8)+eddy*3.1+time);
      float lace=noise2(uv*vec2(4.,13.)+sheet*1.9);
      float rim=abs(width-.53-.52*(eddy-.5));
      float bubbles=smoothstep(.43,.88,sheet*.64+lace*.54)*exp(-6.*rim);
      float cap=exp(-19.*rim)*(.34+.68*sheet);
      col=mix(dusk*.81,accent*.79,sheet*.54+.35*eddy)+tip*(bubbles+.47*cap+.23*head);
      opacity=life*masks*(.48+.38*sheet+.69*cap);
    }else if(l.x==6.){
      float torn=noise2(vec2(u*5.-time,x*2.+s*9.)+noise*.92);
      col=mix(dusk,accent,.19+.42*noise)*(.71+torn);
      opacity=life*fade*masks*smoothstep(.19,.79,torn)*.77;
    }else if(l.x==7.){
      col=mix(accent,tip,.36+center)*1.62;
      opacity=life*masks*fade*(.56+.61*noise);
    }
    if(mode==0.){
      col=mix(col,vec3(.86,.76,.65),.34)*.83;
      opacity*=.41+.6*noise;
    }else if(mode==2.){
      float bristles=pow(.5+.5*sin(x*26.+noise*7.),4.);
      opacity*=.68+.54*bristles;col+=accent*bristles*.44;
    }else if(mode==3.){
      col=mix(dusk,mix(accent,tip,step(width,.19)),step(width,.64));
      opacity=life*(1.-smoothstep(.79,.88,width));
    }
  `,6)
  draw(flecks,'Frontier · pressure sparks and ash',`
    float f=sat(age),s=coord.z,role=event.w;
    float dt=f*event.y*.026;
    float size=event.z;
    if(role<.5||role==5.){
      p+=launch.xyz*dt;
      p.y-=dt*dt*4.12;
      if(p.y<.0)p.y=-p.y*.19;
      p.xz+=gust*dt*dt*.03;
    }else if(role<1.5){
      p+=launch.xyz*(1.-exp(-3.*f));
      p.xz+=gust*f*f*.103;
      p.y=max(.064,p.y+.33*f);
      size*=.48+f;
    }else if(role>2.5){
      size*=.18+.91*(1.-pow(1.-f,3.));
      if(role<3.5||role==6.)p.xz+=coord.xy*size;
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float scale=length(modelViewMatrix[0].xyz);
    vec2 q=coord.xy;
    if(role<.5||role==5.){
      vec2 velocity=(mat3(modelViewMatrix)*(launch.xyz-vec3(0.,dt*8.24,0.))).xy;
      vec2 axis=normalize(velocity+vec2(.0001));
      mv.xy+=(vec2(axis.y,-axis.x)*q.x*size+q.y*axis*(.02+.016*length(velocity)))*scale;
    }else if(role<2.5||role==4.)mv.xy+=size*scale*q;
    v=vec4(q,s,f);l=vec4(role,launch.w,0.,0.);
  `,`
    float d=length(v.xy),f=v.w,s=v.z;
    vec3 col=hue(.61+s*.35,s);
    float opacity=1.-smoothstep(.22,1.,f);
    if(l.x==6.){
      float rough=noise2(v.xy*11.+s*8.)-.5;
      float a=atan(v.y,v.x+.00001)*1.751+.38*rough;
      float crack=abs(fract(a)-.5)*d;
      float taper=1.-smoothstep(.57,.97,d+rough*.25);
      float heat=exp(-109.*crack)*(1.-smoothstep(.04,.68,f));
      col=vec3(.012,.008,.006)+accent*1.8*heat;
      opacity=taper*(.38+.76*exp(-41.*crack))*(1.-smoothstep(.54,1.,f));
    }else if(l.x==5.){
      float rim=exp(-13.*abs(d-.74));
      col=accent*.55+tip*(.65*rim+1.6*exp(-7.*length(v.xy-vec2(.26,.33))));
      opacity*=1.-smoothstep(.51,.91,d);
    }else if(l.x<.5){
      col*=1.23+2.7*(1.-f);
      opacity*=1.-smoothstep(.03,.93,d);
    }else if(l.x<1.5){
      vec2 p=rotate2(s*5.+.41*time)*v.xy+63.*s;
      float cloud=noise2(3.*p+f);
      #if FORCE_DETAIL
        cloud=.51*cloud+.29*noise2(7.*p-f+cloud)+.2*noise2(18.*p+cloud*.8+f);
      #endif
      opacity*=smoothstep(.0,.16,f)*smoothstep(.01,.65,1.-d+.84*(cloud-.5))*.46;
      col=mix(dusk,accent,.08+.39*cloud)*(.42+.51*cloud)+vec3(.056);
      if(mode==3.)opacity=step(.24,opacity)*.61;
    }else if(l.x<2.5){
      float streak=exp(-87.*abs(v.y))*exp(-3.*abs(v.x));
      opacity*=exp(-4.83*d)+.68*streak;
      col=(2.51+4.31*exp(-7.*d))*hue(.82,s);
      #if FORCE_DETAIL
        vec2 ray=v.xy/max(.002,d);
        float spray=pow(noise2(ray*15.+s*7.),4.)*exp(-5.*d);
        opacity+=spray*(1.-f)*.7;
      #endif
    }else{
      float w=abs(d-.79+.14*(noise2(v.xy*9.+s*7.)-.5));
      col=hue(.31+.57*exp(-24.*w),s);
      opacity*=(.28*exp(-9.*w)+.75*exp(-59.*w))*(1.-f);
      #if FORCE_DETAIL
        float lace=abs(d-.68+.13*(noise2(v.xy*16.+s+f)-.5));
        float veil=exp(-24.*lace)*(1.-f);
        col+=accent*.73*veil;opacity+=.31*veil;
      #endif
    }
    if(mode==3.&&l.x<.5)opacity=step(.3,opacity);
    opacity*=1.-smoothstep(.81,1.,d);
  `,8)
  return (time,wx=0,wz=0)=>{
    uniforms.time.value=time
    uniforms.phase.value=100*max(0,min(1,time/r.duration))
    if(animateCraft)animateCraft(uniforms.phase.value)
    uniforms.gust.value.set(wx,wz)
  }
}
// Shared with the packs built on this one.
export {forceContacts} from './contacts.js'
