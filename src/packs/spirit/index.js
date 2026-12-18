import * as T from 'three'
import {spiritMotif} from './motifs.js'

// Spiritual techniques. Each score is a list of timed gestures. The two
// leading digits give the onset in hundredths of the duration. A signed
// suffix rotates a gesture about the focal plane, e.g. 38reed-25.
export function spiritCatalog(){
  const palette={
    ink:'Shadow 080613 a81248 ffdfc1', white:'Light 482940 ffba79 fffff4',
    sea:'Water 022358 00b2cd c7ffee', ghost:'Air 152340 93c5de f2fcff',
    iris:'Arcane 21113e ad57de ffd9ff', gold:'Light 4a1f22 f2a331 fff3ab',
    storm:'Lightning 1a0a5b 616cff 93feff', fire:'Fire 4b0803 ff5714 fff6af',
    rose:'Nature 4d1038 f053a6 ffdcbc', ice:'Ice 172953 48c6ff dcfbff',
    steel:'Metal 1a1b29 8b9ecf fffcee', thorn:'Nature 0e302b 70c968 f0ff9a',
    dusk:'Cosmos 02052e 8a3cfd 9cffff', soil:'Earth 332522 b46647 fcd3a0',
    venom:'Poison 291135 b4ec29 fcffa2', red:'Blood 350519 f42141 ff9167',
    ash:'Shadow 080d1b 595175 bfe1ff', mint:'Arcane 07202c 22f8c3 e1fff9'
  }
  const lines=`Lacquered Dusk|Ink spreads beneath a broken crescent and splits along a luminous edge.|ink 2.85 L 00brush 16scoop 31arc 53scar-17 68spray
Breath Edge|Air contracts before a flat slash releases two gusts.|ghost 2.12 M 00drain 24slice 36wave 58wisp
Return Angle|The edge ricochets off three corners and pierces the enclosed space.|steel 2.48 M 00zig 20tri 41dart 67shards
Broken Pendulum|A swinging arc snaps at its lowest point and releases an upward spear.|gold 2.9 M 00bell 22fall 44reed 63flare
Single Stroke Seal|A drawn spark bisects a square and pushes its halves apart.|white 1.97 S 00square 24glint 33slice 55fork
Comet Scar|A fiery tail gouges a crater and a slash erupts from the hollow.|fire 3.6 L 00comet 21quake 30plume 48scoop-27 67spray
Mirror Split|Twin cuts meet inside a mirror and shatter it into wedges.|ice 2.72 M 00mirror 25twin 44web 60shards
Whispering Sickle|A wake curls into a tight hook, turns back and cuts its own trail.|iris 2.35 M 00wisp 16hook 42arc-46 60glint
Halved Horizon|A vertical blow splits a horizontal front and fans cracks across the ground.|red 2.95 L 00line 14fall 32fork 48quake 63gust
Edge Skip|A zigzag links two edges and folds diagonally back to a point.|storm 1.88 S 00zig 16twin 35dart-25 56drain
Weight of Silence|Layers of pressure settle on the ground and eject stone splinters.|soil 3.55 L 00crown 16press 36floor 49spires 65plume
Empty Bell|A hollow dome rings outward in three stages and its rim dissolves into dust.|gold 4.12 L 00dome 19bell 33waves 56roar 68mist
Breaking Point|Converging ribbons compress a trembling core into a spray of needles.|mint 2.82 M 00drain 20orb 40glint 49needles 66floor
Storm Threshold|Lightning cracks the ground and lifts charged dust from the fractures.|storm 3.17 L 00floor 14bolt 30quake 42plume 64chain
Vacuum Crown|Crown spires turn inward and a reverse pressure wave vanishes into darkness.|ash 3.35 M 00crown 23drain 39invert 56hole
Giant Exhalation|Expanding ribs press a cloud into a long gust across the clearing.|ghost 3.87 L 00ribs 21mist 38gust 59wave
Still Heart|Light hangs between concentric circles before bursting across the ground.|red 3.04 M 00eye 18waves 37orb 60palm 68floor
Pressure Drop|A pearl drops into an empty circle and a fountain of force strikes back.|sea 2.95 S 00droplet 27floor 34jet 55foam
Inverted Weight|Fragments rise in a ring before a vortex hurls them back down.|dusk 4.3 L 00shards 14lift 32helix 55press 71quake
Temple Piston|A stone ceiling descends between pillars and stops on a luminous shield.|soil 3.71 L 00gate 23press 39dome 57palm 69spray
Oath Chain|Links join opposing points, wrap the core and snap a lock shut.|steel 3.39 M 00chain 20lasso 38orb 50lock 68glint
Whisper Cage|Bars emerge from the ground and braid themselves into a vaulted cage.|iris 4.12 L 00floor 13bars 31dome 49braid 67seal
Hunter Loop|A cord loops around the target and tightens into a thorny snare.|thorn 2.9 M 00hook 17lasso 39thorn 61invert
Mirror Knot|Mirrors fold into a knot and release two reflected blades.|ice 3.28 M 00pages 19knot 44mirror 58twin-35
Seal of Seven Shores|A seven-sided seal arrests the water and holds it inside a solid frame.|sea 3.62 L 00wave 18polygon 32shoal 53foam 67invert
Warden Touch|A palm mark calls up a vertical ward that deflects a luminous arrow.|white 2.45 M 00palm 19veil 32arrow 51fork 68glint
Stillness Edict|Wires crisscross the void and stretch tight between the corners of a cage.|red 3.23 M 00line-35 12web 32box 55lock
Judgment Gates|Two portals fold around a spark and a third bolt seals the passage.|gold 4.05 L 00gate 16mirror 34glint 45bars 66seal
Scorched Decree|Letters smoulder before a fiery cross strikes through the decree.|fire 2.57 M 00script 22flame 41cross 65plume
Web of Time|A web catches the falling rain and sends its streaks back skyward.|dusk 3.74 L 00rain 18web 37hour 58lift
Ink Tide|A pool of ink rises into a wave whose crest bursts into droplets.|ink 3.8 L 00pool 17wave 41brush 58foam
Split Reed Script|A narrow reed splits to write broken marks on both sides.|ash 2.81 M 00reed 21fork 38script 59spray
Shadow Beneath Paper|A blot slips beneath sheets of paper and escapes between their edges.|ink 3.09 M 00pages 19pool 35scar 52wisp
Gale Calligraphy|A brush paints a spiral in midair and scatters strokes into the wind.|ghost 2.79 M 00brush 22spiral 40script 66gust
Spilled Firmament|A sliced circle spills a moving night sky across the clearing.|dusk 4.27 L 00halo 18slice 34hole 45sky 67swarm
Vermilion Signature|Three pen strokes form a mark that a red pin pierces through.|red 2.03 S 00script 19seal 38dart-45 54glint
Washed Seal|Water cuts through a symbol, blurring the edges into a pool below.|sea 3.19 M 00seal 21jet 36rain 54pool
White Negative|A dark lens inverts a luminous image and spits out a sharp streak.|white 2.88 M 00mirror 21hole 38invert 55slice
Endless Scroll|A long scroll unwinds and vanishes into a loop made from its own end.|iris 3.89 L 00pages 17braid 30script 47lasso 63drain
Smoke Letters|Thin smoke rises from a scorched mark and knots above it.|ash 4.21 M 00seal 19plume 32wisp 49knot 63mist
Blooming Blades|Crescents unfurl from a bud and disperse as falling petals.|rose 3.74 L 00orb 15lotus 36fan 58swarm
Thorn Choir|Spiny stems enclose a rosette and trap its dust in a living fist.|thorn 3.83 M 00thorn 21lotus 40swarm 58lock
Wings After Rain|Heavy droplets sprout wings tipped with sharp quills.|mint 4.12 L 00rain 21droplet 37wings 54needles 66wisp
Bursting Bud|A coiled stem scatters gilded seeds before its flower opens.|gold 3.53 M 00helix 18orb 33spray 46lotus 64sun
Ash Rose|A flame fades to reveal a delicate flower carried off on a gust.|fire 3.37 M 00flame 20plume 43lotus 64gust
Luminous Spores|A cloud bursts inside a dome and its spores form constellations.|venom 4.64 L 00dome 19mist 38swarm 58sky
Needle Garden|Cracks sprout spines that fire outward in opposing directions.|thorn 3.05 L 00quake 19thorn 34spires 53fork 66needles
Falling Crown|A crown tilts under tumbling petals and breaks against the ground.|rose 3.83 M 00crown-19 17swarm 35press 55shards 67floor
Moon Moth|Paired wings vanish into an eclipse and return as powder.|dusk 4.32 L 00wings 21halo 33hole 57swarm 68mist
Glass Orchid|An ice flower grows from crystals and casts luminous splinters sideways.|ice 3.55 L 00spires 16flake 36lotus 56shards 67wave
Dawn Step|A dash leaves a sharp trace with a sunburst at its tip.|white 1.7 S 00line 14zig 38sun 55gust
Reverse Wake|The afterimage arrives first and its twin catches up at a mirror.|iris 2.45 M 00dart 18mirror 36zig 53invert
Past the Seventh Threshold|A lunge breaks through an angular sign and scatters rays from its center.|gold 2.09 M 00polygon 18arrow 36dart 53sun
Shortcut|Light slips past an edge and springs out from behind the opposite wall.|ash 1.92 S 00slice 19hole 29veil 48fork-30
Lightning Parry|A vertical discharge rebounds from a curved guard and zigzags upward.|storm 2.29 M 00bolt 22hook 34zig-90 58chain
Beyond Sound|A cut bends the edge of vision before a condensation ring catches it.|ghost 2.37 L 00arc 16dart 40roar 61mist
Surface Sprint|A wake skips over water and breaks the surface into rings and foam.|sea 2.95 M 00pool 12zig 26waves 43floor 64foam
Serpent Trail|Trails of earth wind across the ground and rise as twin fangs.|soil 3.05 M 00floor 14braid 31lift 48twin 65spray
Last Breath Dash|A dash draws power from a circle and leaves a fading ember trail.|fire 2.13 M 00drain 18dart 28line 48flame 67wisp
Hollow Reflection|Trails cross without colliding until a delayed pulse cuts their mark.|steel 2.76 M 00zig-14 17zig+34 34glint 53cross 67seal
Lightning in Ice|A spark freezes inside a snowflake before breaking its arms apart.|ice 3.82 L 00flake 21bolt 42orb 60shards
Broken Cascade|An oblique trail cuts through rain and redirects the falling streams.|sea 3.77 L 00rain 22slice-40 38fork 54wave 66foam
Volcanic Flower|Stone spikes part to release a flower of fire and ash.|fire 4.22 L 00spires 20quake 35jet 47flame 64plume
Northern Fang|A wedge of ice pierces a vortex and splits into a crown.|ice 2.96 M 00spiral 22arrow+62 39fork 55crown 70glint
Caged Wind|Wind trapped in a cube lifts a funnel and tears apart its corners.|ghost 3.61 M 00box 17helix 34lift 53shards 66gust
Split Current|Paired edges divide a wave into two colliding currents.|sea 3.1 M 00wave 19twin 35braid 54palm 66foam
Spear of Sparks|Electrical arcs wrap the spearhead before it plunges into the ground.|storm 2.86 M 00chain 20reed 32fall 45bolt 63floor
Vacuum Under Snow|Snow collapses into a dark aperture and leaves a ring of frost.|ice 4.23 L 00rain 18flake 38hole 53drain 65halo
Basalt Scar|A slow fracture turns and drives tall blades out of the ground.|soil 3.47 L 00scar 23zig 35quake 53spires 69mist
Cinder Scythe|Glowing dust gathers into a scythe and falls in a broad curtain.|fire 3.14 M 00plume 23hook 43arc 53veil 71mist
Eclipse Ward|A dark disk swallows incoming rays and returns their light along its rim.|ash 3.9 L 00sun 15hole 37halo 53roar 63spray
Scales of Weight|Paired circles tip beneath a vertical bar of light.|gold 3.68 M 00mirror 17bell 36reed 59press 70floor
Mist Blade|An eye opens in fog and a narrow blade descends through its center.|ghost 3.34 M 00mist 19veil 34eye 54fall 67glint
Clockmaker|Clock hands align and transform the dial into a turning hourglass.|steel 4.25 L 00halo 18clock 39hour 62invert
Last Witness|A pupil widens, absorbs nearby lights and sheds one bright tear.|mint 3.53 M 00eye 20swarm 32drain 55droplet 71floor
Judgment Quill|A falling feather inscribes a glowing sentence where two lines cross.|white 3.94 M 00quill 23cross 35script 57seal 68glint
Sky Strings|Strings stretched between stars vibrate and release fans of light.|dusk 4.1 L 00sky 17bars 30braid 49fan 65sun
Bleeding Band|A broken band rains ruby splinters and closes tight again.|red 3.25 M 00halo 13scar 30rain 49shards 64lasso
Palm Intercept|A small disk stops a cut and bends its force into a counterstroke.|mint 2.3 S 00slice 21palm 36hook 52scoop
Venom Boundary|A ring of fumes grows thorns and admits the haze into its center.|venom 4.18 L 00pool 14mist 37thorn 49invert 66plume
Hollow Masks|Two ellipses spiral around an eye and vanish into its pupil.|ash 4.23 M 00eye 16mirror 32knot 57hole
Blue Breach|A breach widens under storm pressure and erupts in vertical forks.|storm 3.46 L 00scar 19press 33bolt 47fork+90 62jet
Star Well|Stars spiral down a helix and return as reflections on the well.|dusk 4.81 L 00sky 18helix 39pool 52mirror 69glint
Twin Worlds|Two orbits interlace and form an unstable knot of light.|iris 4.15 L 00orb 16halo+42 32knot 49spiral 65spray
Last Window|A frame fills with darkness torn by rays from behind a curtain.|ink 3.34 M 00square 18veil 29hole 44fan 61sun
Shadow Gorge|Rocks part along a fault and open a passage for shadow.|soil 4.21 L 00quake 17spires 32gate 51scar 64hole
Thousand Thread Pattern|Connections between distant points form a spatial net and snap.|mint 4.07 L 00sky 21web 34box 56fork 67spray
Scorched Second|A clock hand carves away part of its dial and ignites the remaining scar.|fire 3.27 M 00clock 23arc 38scar-52 49flame 69mist
Midnight Fold|Sheets of starlight roll together and unfold on the opposite side.|dusk 4.4 L 00pages 18sky 35helix 54fork 64veil
Anchor Break|A chain stretched through a gate snaps at the threshold.|steel 3.14 M 00gate 18chain 34lock 46scar 58shards
Feather Sanctuary|Wings form a vault over a flower and scatter light upon it.|white 5.42 L 00gate 14wings 28dome 42lotus 54rain 73glint
Burial of the Sun|A solar crown turns toward the ground and its rays disintegrate into dust.|gold 5.24 L 00sun 13crown 29press 42quake 56shards 70mist
Shard Tempest|A glass cube collapses into a vortex that ejects shards into the sky.|ice 4.91 L 00box 14web 27spiral 40shards 53lift 70sky
Abyss Awakening|Fractured ground rises around an open eye as shadow wings dim its light.|ink 5.85 L 00quake 12lift 26eye 40wings 57hole 71invert
Tower of Spirits|Stacked rings climb around a column and the summit bursts from within.|iris 5.45 L 00floor 11jet 21lift 33bars 48crown 62sun 75shards
Storm Concerto|Lightning plays across strings suspended between three blows.|storm 4.67 L 00tri 13bars 25bolt 33slice 39cross 52chain 65roar
Litany of Petals|Every sheet folds into a blossom before the scroll dissolves into petals.|rose 5.71 L 00pages 12script 25lotus 42wreath 54swarm 67gust
Book of Tides|Watery pages lift two waves into a canopy above a vortex.|sea 5.36 L 00pool 12pages 23wave 36dome 50helix 60foam 74waves
Ancient Deadbolt|Chains tighten around a rising pillar and a final seal closes off its light.|steel 5.28 L 00reed 13chain 23lasso 38box 51lock 63seal 72glint
Day Without Sky|Dark bands collide above the ground. A fracture uncovers the sun and scatters stars.|dusk 6.05 L 00mirror 14drain 27hole 38scar 49sun 63sky 71roar`.split('\n')
  return lines.map((row,i)=>{
    const [short,name,notes]=row.split('|')
    const [pal,duration,scale,...beats]=notes.split(' ')
    const [element,...swatches]=palette[pal].split(' ')
    return {id:2801+i,cat:'spirit-arts',kind:'spirit',short,name,colors:swatches.map(s=>'#'+s),
      mods:[],size:1,energy:1,duration:+duration,loop:false,variant:i,element,
      scaleTag:{S:'small',M:'medium',L:'epic'}[scale],inspiration:'Spirit Blades',spiritScore:beats.join(' ')}
  })
}

// A gesture is drawn once into a spline atlas. Quads along each spline grow
// from tip to tail in the vertex shader. Sparks inherit the local tangent.
// Time is absolute so dragging the playhead never accumulates simulation error.
export function spirit(group,r,extras){
  const {sin,cos,PI,abs,pow,min,max,floor,hypot}=Math,Tau=2*PI
  const domain=r.kind==='curse',water=r.kind==='breath',main=r.kind==='spirit'
  const cine=r.style==='cinematic',real=r.style==='natural',cel=r.style==='toon'
  const mood=domain?1:water?2:0
  const palette=r.colors.map(c=>new T.Color(c)),u=value=>({value})
  const mode=cel?3:cine?0:real?1:2
  const uniforms={lo:u(palette[0]),mid:u(palette[1]),hi:u(palette[2]),age:u(0),time:u(0),wind:u(new T.Vector2()),power:u(r.turbulence??1),mode:u(mode),theme:u(mood)}
  let seed=(r.seed??r.id)>>>0
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const jitter=()=>random()*2-1
  const angle0=random()*Tau
  const scale=r.scaleTag==='small'?.81:r.scaleTag==='medium'?.924:1
  const budget=[1,.82,.59,.39][r.lod]??1
  const detail=max(.34,budget*(cel?.91:1)*(r.quality==='ultra'?1.12:1))
  const emission=(r.density??1)*(r.quality==='eco'?.65:1)
  const attr={position:[],pathN:[],record:[],tint:[]},index=[],sm={position:[],flight:[],trail:[],parcel:[]},sidx=[]
  let start=0,span=1,cs=1,sn=0
  const spin=([x,y,z=0])=>[(x*cs-y*sn)*scale,max(.04,2.46+(x*sn+y*cs)*scale),z*scale]
  function particle(pos,vel,at,life,width,style,col=1){
    const j=sm.position.length/3,ms=random()
    for(let k=0;k<4;k++){
      sm.position.push(...pos)
      sm.flight.push(...vel,at)
      sm.trail.push(k%2*2-1,k>1?1:-1,life,width)
      sm.parcel.push(ms,style,col)
    }
    sidx.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  function flash(pos,radius=1,delay=.36,type=1){
    const a=spin(pos),at=start+delay*span
    particle(a,[0,0,0],at-.055*span,.55*span,radius,type)
    if(type===1)particle(a,[0,0,0],at-.055*span,.38*span,radius*1.76,6)
  }
  function burst(pos,count=58,kind=0,delay=.33,extent=1.6){
    const center=spin(pos),at=start+delay*span
    const n=max(3,floor(count*emission))
    for(let i=0;i<n;i++){
      const a=random()*Tau,k=(.27+.94*random())*extent
      const v=[k*cos(a),k*sin(a)*(kind===2?.52:1)+(kind===2?1.26:0),k*jitter()]
      particle(center,v,at+span*random()*.19,span*(.38+.53*random()),kind===3?.17+random()*.34:kind===2?.035+.071*random():.008+.017*random(),kind,random())
    }
  }
  function stroke(curve,width=.2,tone=0,lag=0,segments=46,drift=.0,glint=1){
    // Spend the extra subdivisions on wide flowing contours. Straight
    // filaments and deliberately jagged bolts can use a smaller budget.
    const extra=width>.195&&segments>=22&&!domain?1.31:1
    const n=max(segments>=36?16:3,Math.ceil(detail*segments*extra)),base=attr.position.length/3
    const points=Array.from({length:n+1},(_,i)=>spin(curve(i/n)))
    const salt=random(),begin=start+lag*span,life=max(.08,span*(1-lag*.55))
    const grain=emission*.008/extra*(.56+min(2,width*7))
    let accum=random()
    for(let i=0;i<=n;i++){
      const a=points[max(0,i-1)],p=points[i],b=points[min(n,i+1)],f=i/n
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const inv=1/max(.0001,hypot(dx,dy,dz))
      for(const side of [-1,1]){
        attr.position.push(...p);attr.pathN.push(dx*inv,dy*inv,dz*inv,width*side*scale)
        attr.record.push(f,begin,life,salt)
        attr.tint.push(tone,drift,glint*(r.id===2802?.71:r.id===2892?.8:1))
      }
      if(i<n){
        const j=base+i*2
        index.push(j,j+1,j+2,j+2,j+1,j+3)
      }
      accum+=grain*(.67+1/inv*12)*18
      if(accum>=1){
        accum-=1
        const reach=random()*.75+.18
        const v=[inv*dx*reach+jitter()*.44,inv*dy*reach+jitter()*.46+.17,inv*dz*reach+jitter()*.51]
        const kind=water&&r.element==='Water'&&i%2===0?4:domain&&i%5===0?2:0
        particle(p,v,begin+life*(.04+f*.42),life*(.26+random()*.43),(.008+.019*random())*(kind===2?2.45:1),kind,random())
      }
    }
  }
  const line=(a,b,w=.09,h=1,o=0,bend=0)=>stroke(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+bend*sin(t*PI),a[2]+(b[2]-a[2])*t],w,h,o,12)
  const ellipse=(rx,ry,z,w=.088,h=1,o=0,x=0,y=0,tilt=0,phi=0)=>stroke(t=>{
    const a=phi+t*Tau
    return [x+rx*cos(a),y+ry*sin(a),z+tilt*sin(a)]},w,h,o,66,.08)
  const radial=(n,f)=>{for(let i=0;i<n;i++)f(Tau*i/n,i)}
  const polygon=(n,R,l,w=.08,h=1)=>radial(n,(a,i)=>{
    const point=v=>[R*sin(v),R*cos(v),.32*sin(2*v)]
    line(point(a),point(a+Tau/n),w,h,l+i*.13/n)
  })
  function glyph(shape){
    switch(shape){
    case 'arc':case 'scoop':case 'hook':case 'bell':{
      const k=shape==='scoop'?-1:1,phi=shape==='arc'?-.42:shape==='bell'?.43:shape==='hook'?2.17:1.04
      const sweep=shape==='arc'?3.76:shape==='hook'?5.15:shape==='bell'?2.5:3.37
      const sweepPath=(f,j)=>{const a=phi+sweep*f,rx=(shape==='hook'?3.-1.9*f:3.14)+j*.16
        return [k*rx*cos(a),k*(1.85+j*.18)*sin(a)-.36*k,-1.13+2.55*f+.27*j]}
      stroke(f=>sweepPath(f,0),shape==='hook'?.43:.62,0,0,73,-.28)
      for(const j of [1,-1,2])stroke(f=>sweepPath(f,j),j===1?.061:.028,1,.05*abs(j),62)
      flash(sweepPath(.68,0),.81,.36)
      if(main){
        for(let i=0;i<4;i++)stroke(t=>{
          const [x,y,z]=sweepPath(t,-1.7-i*.59)
          return [x+.18*sin(12*t+i),y+.24*cos(7*t+i),z-.48]
        },.051,i%2,.11+i*.05,53,-.29,.57)
      }
      break}
    case 'line':case 'slice':case 'dart':case 'fall':case 'reed':{
      const vertical=shape==='fall'||shape==='reed',sg=shape==='fall'?-1:1
      const a=vertical?[.35,-sg*2.39,-1.14]:[-3.73,-.25,-.68],b=vertical?[-.15,sg*2.75,.95]:[3.63,.37,.52]
      const w=shape==='line'?.058:shape==='dart'?.18:shape==='slice'?.34:.27
      line(a,b,w,0,0,vertical?0:-.16)
      for(let j=0;j<4;j++)line([a[0]+jitter()*.3,a[1]+jitter()*.47,a[2]+jitter()*.68],b,.025,1,.05*j,jitter()*.28)
      if(shape==='dart')burst([1.98,.25,.3],63,0,.4)
      if(shape==='fall')burst(b,72,2,.48)
      break}
    case 'twin':case 'cross':case 'fork':{
      for(const s of [-1,1]){
        const a=shape==='fork'?[0,0,0]:[s*2.89,shape==='cross'?2.2:-1.6,-1]
        const b=[(shape==='cross'?-1:1)*s*2.6,shape==='cross'?-2.17:1.91,.7]
        stroke(t=>[a[0]+(b[0]-a[0])*t-s*sin(PI*t)*(shape==='twin'?2.27:.66),a[1]+(b[1]-a[1])*t,2*t-.86],.31,0,s===1?.19:0)
      }
      flash([0,.05,.31],1.7)
      break}
    case 'tri':case 'polygon':case 'square':case 'seal':{
      const n=shape==='tri'?3:shape==='square'?4:shape==='polygon'?7:6
      polygon(n,2.27,.0,.12);polygon(n,2.01,.07,.042)
      if(shape==='seal'){
        ellipse(1.7,1.7,0,.061);polygon(3,1.35,.17,.13,0)
        radial(28,a=>line([1.84*cos(a),1.84*sin(a),0],[2.12*cos(a),2.12*sin(a),0],.024,1,.25))
      }
      break}
    case 'shoal':
      for(let i=0;i<6;i++)stroke(t=>[3.51*t-1.76,.45*sin(t*6.+i*.36)-1.04+i*.28,.84+.16*sin(PI*t)],.092,i%2,.019*i,51,.068,.59)
      break
    case 'box':{
      for(let z of [-1.23,1.23])radial(4,(a,i)=>{
        const p=t=>[2.26*cos(t+.785),2.26*sin(t+.785),z]
        line(p(a),p(a+PI/2),.086,1,.05*i)
        if(z<0){const f=p(a);line(f,[f[0],f[1],-z],.126,0,.19)}
      })
      break}
    case 'floor':case 'pool':case 'waves':case 'press':case 'lift':case 'roar':case 'invert':{
      const N=shape==='floor'?2:shape==='pool'?6:shape==='roar'?4:5
      for(let i=0;i<N;i++){
        const f=i/N,R=shape==='invert'?2.76-f*2.43:shape==='pool'?1.36+f*1.05:shape==='floor'?2.9-f*.88:1.+2.39*f
        if(shape==='invert'||shape==='waves')ellipse(R,R*.75,0,.112-f*.08,1,.36*f,0,0,.93,i)
        else{
          const y=shape==='press'?2.36-f*5.2:shape==='lift'?f*5.6-2.22:shape==='roar'?-.52-.6*f:-2.34+.1*f
          ellipse(R,.073+f*.13,0,.082+f*.13,shape==='pool'?2:i%2,.36*f,0,y,R*.84,i)
        }
      }
      if(shape==='roar')burst([0,-.64,0],120,0,.28,3.8)
      break}
    case 'arcane':case 'dome':case 'ribs':case 'gate':case 'bars':case 'veil':{
      if(shape==='dome')radial(12,(a,i)=>stroke(t=>[2.43*cos(a)*sin(t*PI/2),2.1*cos(t*PI/2)*2.-2.26,2.43*sin(a)*sin(t*PI/2)],.077,i%2,i*.012))
      else if(shape==='gate'){
        for(let s of [-1,1]){
          line([s*2,-2.36,0],[s*2,2.3,-.48],.36,0)
          line([s*1.74,-2.36,.1],[s*1.74,2.26,-.33],.069,1,.09)
        }
        line([-2.83,2.06,0],[2.83,2.06,0],.21,0,.27,-.29)
        line([2.6,1.42,0],[-2.6,1.42,0],.095,1,.31)
      }else if(shape==='ribs'){
        for(let i=0;i<5;i++)for(let s of [-1,1])stroke(t=>[s*(.14+(2.5-.19*i)*sin(t*PI*.93)),i*.61-1.42-.86*t,-1.2+2.4*t],.178,0,.048*i)
      }else{
        const n=shape==='bars'?8:18
        for(let i=0;i<n;i++){
          const x=5*(i/(n-1)-.5)
          if(shape==='bars')line([x,-2.24,0],[x,2.14,-.38],.115,1,i*.027)
          else stroke(t=>[x+.34*sin(t*7.+i*.31),2.37-t*4.68,.78*sin(x*1.8+t*4.)],.18,2,.23*random())
        }
      }
      break}
    case 'clock':case 'halo':case 'eye':case 'mirror':case 'orb':case 'hole':case 'palm':{
      if(shape==='mirror'){
        for(const s of [-1,1]){
          ellipse(1.33,1.57,.14,.155,0,s>0?.12:0,1.51*s,.13*s,s*.72)
          ellipse(1.44,1.76,.04,.039,1,.06,1.51*s,.13*s,s*.72)
        }
      }else if(shape==='eye'){
        for(const s of [-1,1])stroke(t=>[6*t-3,s*1.41*sin(t*PI),.45*cos(PI*t)],.19,0)
        ellipse(.91,.91,0,.13,1,.08);ellipse(.28,.65,.15,.25,2,.16)
      }else if(shape==='orb'||shape==='hole'){
        const dark=shape==='hole'
        for(let i=0;i<8;i++){
          const a=i/8*PI
          stroke(t=>[sin(t*Tau)*cos(a)*1.44,cos(t*Tau)*1.46,sin(a)*sin(t*Tau)*1.44],dark?.47:.087,dark?2:1,i*.023,60)
        }
        ellipse(1.66,1.66,.35,.089,1,.13);flash([0,0,0],2.42,.27,dark?5:1)
      }else{
        const R=shape==='palm'?1.12:2.06
        ellipse(R,R,0,.178,0);ellipse(R+.24,R+.24,.03,.046,1,.1)
        if(shape==='clock'){
          radial(12,a=>line([1.68*cos(a),1.68*sin(a),.2],[1.97*cos(a),1.97*sin(a),.2],.067,1,.16))
          line([0,0,0],[.96,1.42,0],.143,1,.14);line([0,0,0],[-1.24,.23,0],.11,1,.26)
        }
        if(shape==='palm'){flash([0,0,.32],2.01);burst([0,0,0],88,0,.36,2.31)}
      }
      break}
    case 'hour':case 'helix':case 'knot':case 'lasso':case 'drain':case 'spiral':case 'braid':{
      const n=shape==='drain'?9:shape==='lasso'?1:shape==='spiral'?2:3
      radial(n,(a,i)=>stroke(t=>{
        const R=shape==='hour'?abs(2*t-1)*1.68+.17:shape==='drain'?3.4*(1-t):shape==='lasso'?2.6-2.37*t:shape==='spiral'?.06+2.35*t:shape==='helix'?.92+t*1.29:.61
        const phi=t*Tau*(shape==='drain'?.65:shape==='lasso'?2.41:1.63)+a
        if(shape==='braid')return [6.9*t-3.45,R*cos(phi),R*sin(phi)]
        if(shape==='knot')return [2.4*sin(t*Tau),1.34*sin(t*2*Tau+a*.28),1.24*cos(t*3*Tau+a)]
        if(shape==='spiral'||shape==='drain'||shape==='lasso')return [R*cos(phi),.81*R*sin(phi),t*1.57-.56]
        return [R*cos(phi),t*4.77-2.28,R*sin(phi)]
      },shape==='drain'?.095:.199,i%2,.04*i,87))
      break}
    case 'chain':case 'lock':case 'script':case 'pages':case 'quill':case 'brush':{
      if(shape==='chain'){
        for(let i=0;i<14;i++)ellipse(.335,.152,.43*cos(i*.32),.059,i%2,i*.023,(i-6.5)*.49,.65*sin(i*.43),i%2?.28:.006)
      }else if(shape==='lock'){
        polygon(4,1.44,0,.29,0);ellipse(.86,.86,-.12,.15,1,.13,0,.76)
        line([0,.3,.11],[0,-.52,.11],.16,2,.37)
      }else if(shape==='pages'){
        for(let i=0;i<7;i++)stroke(t=>[(i-3)*.74+.63*sin(t*4.),4.06*t-1.99,cos(t*4.+i*1.48)*.87],.41,2,i*.034)
      }else if(shape==='script'){
        for(let i=0;i<11;i++){
          const a=Tau*random(),x=1.83*jitter(),y=1.57*jitter()
          line([x,y,0],[x+cos(a),y+sin(a),.16],.127,0,.024*i,.19*sin(a))
        }
      }else if(shape==='quill'){
        line([-1.53,-2.,0],[1.53,2.,0],.073,1)
        for(let i=0;i<13;i++)for(let s of [-1,1]){
          const x=-1.24+.19*i,y=x*1.3
          line([x,y,0],[x+.34+.54*s,y+.43-.39*s,.21],.081,0,.03*i,-.13*s)
        }
      }else{
        for(let i=0;i<8;i++)stroke(t=>[t*6.37-3.2,1.05*sin(t*7.61-.75)+i*.09-.32,.45*sin(t*10.+i*.31)],i===0?.37:.062,2,.017*i)
      }
      break}
    case 'lotus':case 'flake':case 'wreath':case 'wings':case 'thorn':case 'crown':case 'spires':{
      if(shape==='lotus'||shape==='wreath'){
        const count=shape==='lotus'?8:15
        radial(count,(a,i)=>stroke(t=>{
          const x=(shape==='lotus'?2.17:.66)*sin(PI*t)+(shape==='lotus'?0:1.55)
          const y=(shape==='lotus'?.44:.25)*sin(t*Tau)
          return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),sin(t*PI)*.57+.32*cos(a*3)]
        },shape==='lotus'?.145:.084,i%2,i*.22/count,28))
        flash([0,0,.47],1.61,.42)
        if(main&&shape==='lotus'){
          radial(8,(a,i)=>stroke(t=>{
            const d=1.36*sin(PI*t),u=a+.28+.68*sin(Tau*t)
            return [d*cos(u),d*sin(u),.69+.51*sin(PI*t)]
          },.083,i%2,.11+i*.029,41,.23,.69))
        }
      }else if(shape==='flake'){
        radial(6,a=>{
          const p=(R,d=0)=>[R*cos(a)-d*sin(a),R*sin(a)+d*cos(a),.22*sin(a)]
          line(p(0),p(2.27),.091,1);for(let z of [1.,1.61])for(let s of [-1,1])line(p(z),p(z+.31,.35*s),.052,1,z*.13)
        })
      }else if(shape==='wings'){
        for(let i=0;i<12;i++)for(let s of [-1,1]){
          const f=i/11
          stroke(t=>[s*t*(3.52-1.6*f),-.52+sin(t*PI)*(.94-.45*f)+t*(2.92-3.68*f),t*1.17-.81*f],.187,(i%3===0?1:0),i*.016,28)
        }
      }else if(shape==='crown'){
        stroke(t=>[sin(t*Tau)*2.,.46+pow(abs(sin(t*PI*9.)),.72)*1.44,cos(t*Tau)*1.54],.153,0,0,91)
        ellipse(2.01,.1,0,.095,1,.04,0,.36,1.54)
      }else {
        for(let i=0;i<14;i++){
          const x=jitter()*2.75,h=.83+random()*3.92,z=1.38*jitter()
          stroke(t=>[x+t*x*.24+sin(7*t+i)*(shape==='thorn'?.41:.035),-2.37+h*t,z+.27*t],shape==='thorn'?.094:.226,i%2,i*.016,22)
        }
      }
      break}
    case 'fan':case 'needles':case 'sun':case 'flare':case 'glint':case 'spray':case 'shards':case 'swarm':case 'sky':{
      if(shape==='sun'||shape==='fan'||shape==='needles')radial(20,(a,i)=>{
        const ray=shape==='fan'?a*.36+.45:a,dist=2.1+1.36*random()
        line([cos(ray)*.38,sin(ray)*.38-.36,0],[cos(ray)*dist,sin(ray)*dist*.77-.36,jitter()*1.34],shape==='needles'?.039:.094,i%2,i*.009,shape==='fan'?.42:.0)
      })
      if(shape==='swarm'||shape==='sky'){
        for(let i=0;i<max(21,emission*168);i++){
          const a=random()*Tau,R=.46+random()*2.04
          particle(spin([R*cos(a),R*sin(a)*.96,1.45*jitter()]),[sin(a),-.21+.42*jitter(),cos(a)],start+span*.23*random(),span*(.58+.39*random()),.024+.06*random(),shape==='sky'?1:4,random())
        }
        if(shape==='sky')for(let i=0;i<7;i++)line([cos(i*2.7)*2.1,sin(i*2.7)*1.78,0],[cos((i+1)*2.7)*2.1,sin((i+1)*2.7)*1.78,0],.024,1,i*.036)
      }else{
        flash([0,0,.11],shape==='glint'?.91:1.79,.16)
        burst([0,0,.12],shape==='glint'?17:shape==='spray'?172:89,shape==='shards'?2:0,.14,shape==='glint'?.68:2.86)
      }
      break}
    case 'web':case 'bolt':case 'quake':case 'scar':case 'zig':{
      const n=shape==='web'?9:shape==='quake'?11:shape==='bolt'?4:1
      radial(n,(a,i)=>{
        const seg=shape==='zig'?5:39
        let wobble=0
        stroke(t=>{
          wobble=wobble*.51+jitter()*(shape==='bolt'?.24:.12)
          if(shape==='zig')return [t*6.4-3.2,(floor(t*5+.05)%2?1:-1)*1.27,wobble]
          if(shape==='scar')return [wobble+.41*sin(7.*t),4.97*t-2.37,.35*t]
          if(shape==='bolt')return [wobble+t*.35*jitter()+(i===0?0:cos(a)*1.27),2.95-5.26*t,sin(a)*1.08*t]
          return [cos(a)*t*2.95+wobble,shape==='web'?sin(a)*t*2.29+wobble:-2.39+abs(wobble*.28),shape==='quake'?t*sin(a)*2.9+wobble:.5*sin(5*t)]
        },(i===0?.139:.055)*(shape==='web'?.55:1),i%2,.16*random(),seg,0,1.35)
      })
      if(shape==='web')for(let i=1;i<=3;i++)polygon(9,i*.68,.1*i,.022)
      if(shape==='bolt'||shape==='quake')flash([0,-2.14,0],2.08,.41)
      break}
    case 'mist':case 'plume':case 'flame':case 'jet':case 'foam':case 'rain':case 'wisp':case 'wave':case 'gust':{
      if(shape==='mist'||shape==='plume'||shape==='foam'){
        const cloud=shape==='mist'
        for(let i=0;i<max(4,emission*26);i++){
          const x=jitter()*(cloud?2.54:1.),z=jitter()*.98
          particle(spin([x,-1.96+random()*(cloud?2.94:.23),z]),[jitter()*.63,.58+random()*(cloud?.7:2.59),jitter()*.94],start+span*.19*random(),span*(.63+.32*random()),cloud?.73:.58,3,random())
        }
        burst([0,-1.69,0],shape==='foam'?155:80,shape==='foam'?4:0,.13,2.4)
      }else if(shape==='rain'){
        for(let i=0;i<34;i++){
          const x=jitter()*3.44,z=jitter()*1.86
          line([x,2.86,z],[x+.57,-2.35,z+.48],.025+random()*.048,1,.29*random())
        }
      }else if(shape==='jet'||shape==='flame'){
        for(let i=0;i<11;i++){
          const h=1.84+2.92*random(),x=.8*jitter(),z=jitter(),a=random()*Tau
          stroke(t=>[x+sin(t*7.+a)*(shape==='flame'?.49:.12),-2.33+h*t,z+cos(t*5.+a)*.47],.09+.18*random(),i%2,random()*.23,31,.4)
        }
      }else{
        const n=shape==='wave'?9:5
        for(let i=0;i<n;i++)stroke(t=>[t*7.52-3.76,sin(t*6.+i*.22)*.69-.39+i*.18+(shape==='wave'?.67*sin(t*4.):0.),i*.27-.93+.84*sin(t*7.+i*.31)],shape==='wisp'?.054:shape==='wave'?.21:.103,i%2,.027*i,37,.23)
      }
      break}
    case 'comet':case 'droplet':case 'arrow':{
      if(shape==='arrow'){
        stroke(t=>[1.13*sin(t*PI)-1.82,4.27*t-2.15,0],.114,0)
        for(let s of [-1,1])line([-1.82,s*2.15,0],[-2.47,0,0],.041,1)
        line([-2.47,0,0],[3.6,.2,.6],.182,1,.25)
        if(main){
          for(let s of [-1,1]){
            stroke(t=>[-1.88+1.23*sin(PI*t),4.97*t-2.49,.18*s+.33*sin(Tau*t)],.075,0,.043,50)
            stroke(t=>[2.62+.97*t,.2+s*.55*(1.-t),.56],.16,0,.42,24)
            stroke(t=>[-2.2+5.33*t,.19*t+s*.37*sin(PI*t)*sin(11*t),.41*cos(11*t)],.062,1,.27,48)
          }
          burst([3.44,.2,.62],64,0,.68,1.14)
        }
      }else{
        const X=shape==='comet'?-2.8:.23
        for(let i=0;i<6;i++)line([X+.29*jitter(),2.73,jitter()],[0,-2.34,0],i===0?.42:.049,i%2,i*.014,X*.19)
        flash([0,-2.26,0],1.92,.47)
      }
      break}
    default:
      if(extras && extras(shape,{stroke,line,ellipse,radial,polygon,burst,flash,random,jitter}))break
      throw new Error('Unknown spirit gesture '+shape)
    }
  }
  for(const beat of gestureWindows(r)){
    start=beat.start
    span=beat.span
    const angle=beat.rotation*PI/180
    cs=cos(angle);sn=sin(angle);glyph(beat.shape)
  }
  if(r.kind==='spirit'){
    cs=1;sn=0
    spiritMotif(group,r,uniforms,{stroke,ellipse,radial,burst,flash,particle,spin,random,jitter,
      window:(a,b)=>{start=a;span=b}})
  }
  const head=`
    uniform vec3 lo,mid,hi;
    uniform vec2 wind;
    uniform float age,time,mode,theme,power;
    varying vec4 px,ink;
    const float tau=6.28318530718;
    float sat(float x){return clamp(x,0.,1.);}
    float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.zxy+31.71);return fract((v.x+v.z)*v.y);}
    float fog(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float gate(){return smoothstep(.0,.021,age)*(1.-smoothstep(.88,1.,age));}
  `
  function draw(data,indices,sz,vs,fs,order){
    if(!indices.length)return
    const g=new T.BufferGeometry()
    for(const [k,v] of Object.entries(data))g.setAttribute(k,new T.Float32BufferAttribute(v,sz[k]||3))
    g.setIndex(indices)
    const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
      vertexShader:head+vs,fragmentShader:head+fs+'\n#include <colorspace_fragment>\n}'})
    const part=new T.Mesh(g,m);part.name='Spirit · '+order
    part.frustumCulled=false;part.renderOrder=order;group.add(part)
  }
  draw(attr,index,{pathN:4,record:4},`
    attribute vec4 pathN,record;
    attribute vec3 tint;
    void main(){
      float f=record.x,z=(age-record.y)/record.z;
      float delay=f*.425;
      float p=z-delay;
      float begin=smoothstep(.0,.099,p);
      float end=1.-smoothstep(.26,.65,p);
      float alpha=begin*end*gate();
      if(z<0.||z>1.1){gl_Position=vec4(2.,2.,2.,1.);px=ink=vec4(0.);return;}
      vec3 at=position;
      float n=record.w;
      vec3 tangent=pathN.xyz;
      float progress=sat(z);
      float fade=pow(sat(4.*f*(1.-f)),tint.x<.5?.71:.21);
      float off=.023*sin(f*16.+n*48.-time*4.)+.009*cos(f*35.-time*7.5);
      at.xz+=(progress*progress*.065)*wind;
      at+=vec3(off,off*.52,off*1.4)*power*(mode==3.?.17:1.);
      at.y+=tint.y*progress;
      if(theme==1.)at.xz*=1.+.094*sin(z*5.+f*4.)*alpha;
      if(theme==2.)at.y+=.17*sin(f*8.+time*3.1)*progress;
      vec4 mv=modelViewMatrix*vec4(at,1.);
      vec2 dir=normalize((modelViewMatrix*vec4(tangent,0.)).xy+vec2(.0001));
      float side=pathN.w*fade*(.65+.55*begin)*(.55+.45*end);
      side*=mode==3.?1.34:mode==1.?.83:1.;
      mv.xy+=vec2(-dir.y,dir.x)*side*1.28*length(modelViewMatrix[0].xyz);
      px=vec4(f,sign(pathN.w)*1.28,sat(p),alpha);
      ink=vec4(tint.x,n,tint.z,abs(pathN.w));
      gl_Position=projectionMatrix*mv;
    }`,`
    void main(){
      if(px.w<.004)discard;
      float x=px.x,y=px.y,p=px.z;
      vec2 coord=vec2(5.4*x-time*1.71+ink.y*56.,y*4.3);
      float n=.59*fog(coord)+.28*fog(coord*2.72-p*3.12);
      ${budget>.6?'n+=.13*fog(coord*6.35);':'n+=.065;'}
      float tip=1.-smoothstep(.01,.21,p);
      float footprint=clamp(fwidth(y),.006,.6);
      float fine=sin(y*61.+3.7*n-8.*x)*(1.-smoothstep(.03,.24,footprint));
      float turn=theme==2.?.18*sin(x*17.+p*11.):0.;
      float bound=y+turn+.37*(n-.5)*power;
      float rim=abs(bound);
      float cut=smoothstep(.38,.67,p);
      float coverage=1.-smoothstep(.77,1.24,rim+cut*.71);
      float blade=1.-smoothstep(.0,.21,abs(bound-.57));
      float strand=exp(-19.*abs(bound-.37+.09*fine));
      float life=clamp(1.47-.95*rim+.53*(n-.5),0.,1.);
      float intensity=.77+.39*n+.34*tip;
      vec3 color;
      if(ink.x<.5){
        float band=smoothstep(.08,.72,bound+.21*(n-.5));
        color=lo*(.12+1.62*band)+mid*(.072+.96*band+strand)*intensity;
        color+=hi*blade*blade*(1.15+1.75*tip)+mid*.12*max(0.,fine);
        coverage*=.88+.12*n;
      }else if(ink.x<1.5){
        color=mix(mid,hi,pow(life,4.)*.83)*(.68+2.12*life+tip);
        coverage*=life;
      }else{
        color=mix(lo*.17,mid*.46,smoothstep(.42,.93,n+bound*.25));
        color+=hi*.64*strand;
        coverage*=.88;
      }
      float flow=x*11.-time*2.65+ink.y*24.;
      float wake=bound+.167*sin(flow*.52)+.08*(n-.5);
      float fiber=.5+.5*cos(wake*22.+2.8*n+flow*.71);
      float thin=.065/(.065+footprint);
      float threads=smoothstep(.66,.93,fiber)*smoothstep(.16,.71,n)*thin;
      if(ink.w>.12&&mode!=3.){
        float line=abs(wake+.47-.06*fine);
        float etch=(1.-smoothstep(.014,.043+footprint,line))*thin;
        float erode=smoothstep(.36,.88,cut+.42*(1.-n)+.13*fiber);
        color+=mid*.44*threads+hi*etch*(.32+.67*tip);
        color*=.81+.28*n+.11*threads;
        coverage*=1.-.72*erode;
      }
      if(theme==1.){
        float field=bound+.52+.21*sin(x*49.+n*7.);
        float lightning=(1.-smoothstep(.0,.035+footprint,abs(field)))*thin;
        color=mix(lo*.15,color,smoothstep(-.83,.41,bound))+hi*lightning*2.25;
        color+=mid*(exp(-6.*abs(field))*.56+threads*.33);
      }
      if(theme==2.){
        float foam=smoothstep(.48,.74,n)*smoothstep(.11,.8,bound);
        float film=abs(wake-.39+.075*sin(flow*1.9));
        float glint=(1.-smoothstep(.01,.06+footprint,film))*thin;
        color+=hi*(foam*1.28+glint*1.52)+mid*(.28*threads+.24*pow(.5+.5*fine,4.));
      }
      if(mode==3.){coverage=step(.24,coverage);color=ink.x<.5?(bound<.06?lo:(bound>.51?hi:mid)):(life<.51?lo:(life<.87?mid:hi));}
      if(mode==2.)color=mix(color,floor(color*5.)*.2,.78)+mid*.14;
      if(mode==1.){coverage*=.72+.35*n;color=mix(color,mid,.28)*.68;}
      gl_FragColor=vec4(color*ink.z,sat(coverage*px.w));
  `,7)
  draw(sm,sidx,{flight:4,trail:4},`
    attribute vec4 flight,trail;attribute vec3 parcel;
    void main(){
      float p=(age-flight.w)/trail.z;
      if(p<0.||p>1.){gl_Position=vec4(2.,2.,2.,1.);px=ink=vec4(0.);return;}
      float s=parcel.x,type=parcel.y;
      float loft=type==2.?2.47:type==4.?1.12:type==3.?-.51:.49;
      if(type==1.||type==5.||type==6.)loft=0.;
      vec3 at=position+flight.xyz*(1.-pow(1.-p,1.69));
      at.y-=loft*p*p;
      if(at.y<.03)at.y=.03+abs(at.y)*.14;
      at.xz+=wind*(type==3.?.41:.096)*p*p;
      vec4 mv=modelViewMatrix*vec4(at,1.);
      float size=trail.w*length(modelViewMatrix[0].xyz)*(type==3.?.51+.93*p:1.-.57*p);
      vec2 uv=trail.xy;
      if(type==0.){
        vec2 dir=normalize((modelViewMatrix*vec4(flight.xyz-vec3(0.,loft*p,0.),0.)).xy+vec2(.0001));
        uv=dir*uv.x*(1.46+s*3.8)+vec2(-dir.y,dir.x)*uv.y;
      }
      if(type==2.||type==4.)uv=rot(tau*(p*1.3+s))*vec2(uv.x*1.6,uv.y*.76);
      if(type==6.)uv.y*=.083;
      mv.xy+=size*uv;
      px=vec4(trail.xy,p,gate()*smoothstep(.0,.093,p)*(1.-smoothstep(.31,1.,p)));
      ink=vec4(type,s,parcel.z,0.);
      gl_Position=projectionMatrix*mv;
    }`,`
    void main(){
      if(px.w<.004)discard;
      float d=length(px.xy);
      if(d>1.03)discard;
      float n=ink.y,kind=ink.x;
      float lum=max(0.,1.-d);
      vec3 color=mix(mid,hi,ink.z*.7)*2.1;
      float a=lum*lum;
      if(kind<.5){
        float streak=length(vec2(px.x-clamp(px.x,-.41,.4),px.y*.96))-.27;
        float core=1.-smoothstep(.0,.18+fwidth(streak),streak);
        a=sat(.71*lum*lum+.84*core);
        color=mix(color,hi*2.8,.72*core);
      }
      else if(kind<1.5){color=mix(mid,hi,smoothstep(.59,.91,lum))*3.;a=pow(lum,3.2);}
      else if(kind<2.5){float triangle=abs(px.y)+px.x*.34; a=step(triangle,.36);color=mix(lo*.36,mid,smoothstep(.16,.71,triangle+.4*n));}
      else if(kind<3.5){float grain=fog(px.xy*3.1+n*20.+time*.56);a*=.54+.35*grain;color=mix(lo*.51,mid*.54,grain);}
      else if(kind<4.5){
        float tear=length(px.xy-vec2(clamp(px.x,-.46,.21),.0))-.51-.23*px.x;
        a=1.-smoothstep(.0,.11+fwidth(tear),tear);
        color=mix(mid,hi,.54+.31*px.y)+hi*.69*exp(-7.*abs(tear+.13));
      }
      else if(kind<5.5){color=lo*.028;a=1.-smoothstep(.61,.99,d);}
      else{a*=pow(lum,1.3);color=hi*3.;}
      if(mode==3.)a=step(.28,a);
      if(mode==1.)color*=.71;
      gl_FragColor=vec4(color,sat(a*px.w));
  `,9)
  return (time,wx,wz)=>{
    uniforms.time.value=time
    uniforms.age.value=time/r.duration
    uniforms.wind.value.set(wx,wz)
  }
}

// Expose the choreography in each locale, including the actual order of events.
export function spiritTechniques(rows,palette,words,kind,cat,base,inspiration){
  const captions={
    arc:'arc',arrow:'arrow',bars:'bars',bell:'bell',bolt:'thunderbolt',
    box:'cube',braid:'braid',brush:'ink stroke',chain:'chain',clock:'clock',
    comet:'comet',cross:'crosscut',crown:'crown',dart:'dart',dome:'dome',
    drain:'drain',droplet:'droplet',eye:'eye',fall:'fall',fan:'fan',
    flake:'snowflake',flame:'flame',flare:'flare',floor:'ground circle',
    foam:'foam',fork:'fork',gate:'gate',glint:'spark',gust:'gust',
    halo:'halo',helix:'helix',hole:'abyss',hook:'hook',hour:'hourglass',
    invert:'inversion',jet:'geyser',knot:'knot',lasso:'lasso',lift:'ascent',
    line:'horizontal cut',lock:'lock',lotus:'lotus',mirror:'reflection',mist:'mist',
    needles:'needles',orb:'sphere',pages:'sheets',palm:'thrust',plume:'plume',
    polygon:'polygon',pool:'pool',press:'pressure',quake:'quake',quill:'quill',
    rain:'rain',reed:'vertical cut',ribs:'ribs',roar:'roar',scar:'scar',
    scoop:'scoop',script:'script',seal:'seal',shards:'shards',sky:'stars',
    slice:'slice',spiral:'spiral',spires:'spires',spray:'spray',square:'square',
    sun:'sun',swarm:'swarm',thorn:'thorns',tri:'triangle',twin:'double strike',
    veil:'veil',wave:'wave',waves:'ripples',web:'web',wings:'wings',wisp:'wisp',
    wreath:'wreath',zig:'zigzag',...words
  }
  return rows.trim().split('\n').map((row,variant)=>{
    const [short,notes]=row.split('|')
    const [pal,duration,scale,...beats]=notes.split(' ')
    const [element,...swatches]=palette[pal].split(' ')
    const name=beats.map(b=>captions[b.match(/[a-z]+/)[0]]).join(' → ')
    return {id:base+variant,cat,kind,short,name,colors:swatches.map(s=>'#'+s),
      mods:[],size:1,energy:1,duration:+duration,loop:false,variant,element,
      scaleTag:{S:'small',M:'medium',L:'epic'}[scale],inspiration,spiritScore:beats.join(' ')}
  })
}

// A cue's duration includes the overlap with its successor. Stroke growth,
// particle launch and the camera use these same normalized windows.
export function gestureWindows(r){
  const score=(r.spiritScore||spiritCatalog()[r.variant%100].spiritScore).split(' ')
  return score.map((token,i)=>{
    const [,onset,shape,rotation]=token.match(/^(\d+)([a-z]+)([-+]\d+)?$/)
    const start=+onset*.01
    const next=i===score.length-1?1:+score[i+1].slice(0,2)*.01
    return {start,shape,rotation:Number(rotation)||0,span:Math.min(1-start,Math.max(.33,next-start+.2))}
  })
}
// Shared with the packs built on this one.
export {spiritContacts} from './contacts.js'
