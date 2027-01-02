import {Vector4} from 'three'
import {classes} from '../combat/space/classes.js'

// Lights are part of the original lamp batch. Only the player's drive
// gets this profile. Ordinary convoy ships keep their own exhaust.
const vanes={
  shrike:3,kestrel:4,manta:5,caldera:6,arbalest:4,vesper:7,
  aerie:9,rampart:8,eclipse:6,monolith:5,meridian:10
}

const nozzle=`
    float side=2.*smoothstep(-.19,.19,seat.z)-1.;
    float turn=max(0.,-side*drive.z);
    float power=clamp(drive.w*(1.-side*drive.z*.22),0.,1.25);
    float start=smoothstep(.015,.27,power);
    if(jet.w>1.5){
      color=tint*(.38+.17*marker+start*(.58+2.4*turn));
    }else{
      float r=length(jet.xy);
      float a=atan(jet.x,jet.y+.00001);
      float hub=step(abs(seat.z),hubSpan);
      float heavy=drive.y;
      float blades=cos(a*(drive.x+4.*hub)+jet.z+shaft);
      float space=1.-smoothstep(.48,.91,blades);
      float ring=.585+.082*power+.025*turn;
      float ceramic=exp(-410.*(r-.766)*(r-.766));
      float iris=exp(-196.*(r-ring)*(r-ring))*space;
      float band=exp(-270.*(r-.395)*(r-.395))*(1.-.6*space);
      float heat=exp(-(13.7-3.5*power)*r*r);
      float pin=exp(-70.*r*r);
      float crown=exp(-119.*(r-.24)*(r-.24));
      float pulse=.95+.05*cos(shaft+jet.z+a*2.);
      color=vec3(.008,.015,.025)+vec3(.084,.102,.136)*ceramic*(.33+.67*space);
      color+=tint*(.064+.86*iris+.34*band*heavy)*(.1+start*.9);
      color+=tint*(1.65*heat+.28*iris)*start*pulse;
      color+=core*(.65*pin+.63*heat+heavy*.53*crown)*start*(.37+.82*power);
      color*=1.-heavy*.985*exp(-58.*r*r);
      if(hub>.5){
        float gap=1.-smoothstep(.06,.68,cos(6.*a-shaft*.37));
        color*=.15+.85*step(.22,r);
        color+=tint*gap*(.11+1.28*start)*exp(-185.*(r-.531)*(r-.531));
        color+=core*(.14+start*.48)*exp(-406.*(r-.258)*(r-.258));
      }
    }`

// The setbacks follow the actual trailing edge of each hull. A light
// overlaps its retaining lip, so both solids can break up with the ship.
// +X is forward and +Z is starboard. Turning right opens the port vanes.
function trim(key,hull,lights,guides){
  const iron='#263240',titanium='#526373',copper='#986144'
  for(const s of [-1,1]){
    const color=s>0?'#d57f3d':'#6dc3dc'
    const side=(x,y,z)=>[x,y,s*z]
    function light(tint,depth,...corners){
      const start=lights.ends.at(-1)??0
      lights.plate(tint,[depth,0,0],...corners)
      guides.push([start,lights.ends.at(-1)])
    }
    function rail(x,y,z,run,rise,h,depth,tint=color){
      const p=(u,v,d)=>side(x-d,y+u*rise+v*h,z+u*run)
      hull.plate(iron,[depth,0,0],p(0,-1,0),p(1,-.44,0),p(1,.7,0),p(0,1,0))
      light(tint,.042,p(.14,-.47,.014),p(.91,-.16,.014),p(.91,.34,.014),p(.14,.49,.014))
    }
    switch(key){
      case 'shrike':
        light(color,.069,side(-1.706,.351,1.492),side(-1.65,.483,1.667),
          side(-1.65,.522,1.667),side(-1.706,.399,1.492))
        break
      case 'kestrel':
        rail(-1.348,.444,1.263,.328,.21,.057,.168)
        break
      case 'manta':
        hull.plate(titanium,[.184,0,0],side(-.711,.269,2.1),side(-.711,.211,2.435),
          side(-.711,.278,2.435),side(-.711,.373,2.1))
        light(color,.044,side(-.73,.326,2.138),side(-.73,.253,2.398),side(-.73,.285,2.138))
        break
      case 'caldera':
        rail(-2.506,-.035,1.072,.22,.036,.053,.204)
        break
      case 'arbalest':
        hull.shard(titanium,side(-3.17,.094,.155),side(-2.535,.058,.147),
          side(-2.689,.207,.134),side(-3.052,.586,.899))
        break
      case 'vesper':
        rail(-3.887,.255,1.397,.326,.065,.057,.19)
        break
      case 'aerie':
        for(let i=0;i<3;i++)rail(-5.112+i*.191,.556+i*.07,.309+i*.222,.16,.055,.077,.397,'#dfa86c')
        break
      case 'rampart':
        rail(-4.474,.654,1.648,.266,.071,.087,.266)
        break
      case 'eclipse':
        rail(-4.445,.488,.455,.493,-.038,.079,.208)
        rail(-3.967,.22,1.856,.32,-.033,.059,.197)
        break
      case 'meridian':
        rail(-6.908,.766,.884,.318,-.077,.065,.445,'#6dc2d9')
        break
      case 'monolith':
        // Paired heat exchangers sweep off the drive spines. Keep the
        // lower blades shorter so their tips clear the equatorial ring.
        for(const v of [1,-.88]){
          const p=(u,h,d=0)=>side(-2.859+u*.36-d,(4.213-1.42*u+h)*v,.97+u*(v>0?2.16:1.75))
          hull.plate(iron,[.48,0,0],p(0,-.489),p(.91,-.32),p(1,.019),p(.72,.391),p(0,.448))
          hull.plate(titanium,[.143,0,0],p(.073,.112,.084),p(1,.012,.084),p(.711,.405,.084),p(.073,.477,.084))
          hull.plate(copper,[.09,0,0],p(.123,.045,.038),p(.86,.011,.038),p(.722,.092,.038),p(.123,.161,.038))
          for(const u of [.243,.407,.571,.735]){
            hull.plate(titanium,[.096,0,0],p(u,-.385,.062),p(u+.055,-.323,.062),
              p(u+.055,.104,.062),p(u,.091,.062))
          }
          light(color,.065,p(.278,-.126,.027),p(.697,-.134,.027),p(.697,-.023,.027),p(.278,.025,.027))
        }
    }
  }
}

export function pilotRig(key){
  const n=vanes[key]
  if(!Number.isFinite(n))return null
  const heavy=classes[key].mass
  const driveState=new Vector4(n,heavy<1?0:heavy<2.5?.47:1,0,0)
  const shaft={value:0},rpm=9.4/Math.sqrt(heavy)
  const guides=[]
  const drive={
    nozzle,declaration:'\nuniform vec4 drive;\nuniform float shaft,hubSpan;',
    uniforms:{drive:{value:driveState},shaft,hubSpan:{value:key==='meridian'?1.67:-1}},
    mark(attribute){
      for(const [start,end] of guides)for(let i=start;i<end;i++)attribute.setW(i,2)
    }
  }
  return {
    drive,
    finish(hull,lights){trim(key,hull,lights,guides)},
    steer(turn,power,dt=0){
      driveState.z=turn
      driveState.w=power
      // Integrate shaft travel so a change in engine load never jumps
      // the vanes to a different phase. A dark turbine parks at zero.
      shaft.value=power>0?(shaft.value+rpm*power*dt)%(2*Math.PI):0
    }
  }
}
