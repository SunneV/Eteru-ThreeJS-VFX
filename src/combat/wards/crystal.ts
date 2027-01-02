import {Vector3 as Vector} from 'three'
import {stream} from '../plan.js'
import {breakUniforms,brokenMaterial,brokenPair} from './broken.js'
import {chips,clip,solid,splinters} from './pieces.js'

// Crack: one thick pane cut from a crystal. It holds many blows and keeps the
// mark of each: rays of splinters that sit a little loose and catch the lamps
// one by one, a crushed white heart, dust that falls out of the cracks.
const palette=['#0d1f66','#159bed','#b9f4ff']

function outlineOf(rng,radius){
  const n=7+Math.floor(rng()*4),tall=1.12+.3*rng(),turn=rng()*6.28
  const x=(rng()-.5)*.3*radius,y=(rng()-.35)*.34*radius
  return Array.from({length:n},(_,i)=>{
    const a=turn+(i+(rng()-.5)*.5)*6.2832/n,r=radius*(.88+.2*rng())
    return [x+Math.cos(a)*r*.92,y+Math.sin(a)*r*tall]
  })
}

// What breaks it is seen in how it breaks: few broad flakes under a fireball,
// many needles around the hole of an arrow, two combs along a cut.
const manners={
  slit:{rays:11,step:.22,wide:.13,core:.012},needle:{rays:13,step:.3,wide:.12,core:.014},
  blunt:{rays:8,step:.17,wide:.17,core:.05},plain:{rays:9,step:.24,wide:.15,core:.02}
}

export function createCrystal(root,{seed,radius,compact,shape,turn}){
  const rng=stream(seed,174),outline=outlineOf(rng,radius)
  const manner=manners[shape.half?'slit':shape.pierce?'needle':shape.blunt>.15?'blunt':'plain']
  const cut=splinters(rng,{reach:radius*1.75,rays:Math.ceil(manner.rays*(compact?.65:1))+Math.floor(rng()*5),
    step:manner.step*(compact?1.4:1),wide:manner.wide*(compact?1.8:1),core:manner.core,slit:shape.half?{half:shape.half,turn}:null})
    .map(poly=>clip(poly,outline)).filter(poly=>poly.length>2)
  const pieces=[...cut,...chips(rng,compact?24:90,.034)]
  const onRim=(p,q)=>{
    const x=(p[0]+q[0])/2,y=(p[1]+q[1])/2
    return outline.some(([ax,ay],i)=>{
      const [bx,by]=outline[(i+1)%outline.length]
      return Math.abs((bx-ax)*(y-ay)-(by-ay)*(x-ax))<1e-5*Math.hypot(bx-ax,by-ay)+1e-6
    })
  }
  const place=(x,y,z)=>new Vector(x,y,z-.11*(x*x+y*y)/radius)
  const geometry=solid(pieces,{place,thickness:.075,rng,rim:onRim})
  const uniforms=breakUniforms(palette,seed%97)
  uniforms.span.value=radius*1.25
  const material=brokenMaterial(uniforms,{
    settle:`
      float shake=loose*exp(-wave.z*7.)*sin(wave.z*52.+dice.y*6.28);
      mat3 tilt=tumble(axis,loose*(dice.z-.5)*(.1+.2*damage)+.05*shake);
      arm=tilt*arm*(1.-.02*loose);
      home.z-=loose*(.06*damage*dice.y+.02*shake)+.2*wave.y*exp(-d*d*5.);
      home.xy*=1.+.012*loose*damage;
    `,
    launch:`
      vec2 out2=hub.xy/max(.05,length(hub.xy));
      float far=min(1.,d);
      if(kind.x>2.5){
        // Dust leaves with every blow, most of it back at the attacker.
        start=max(after,strikes[0].w<9.?strikes[0].w:-1.);
        float a=dice.x*6.2832,r=dice.y*crack*.7*span;
        base.xyz+=frame*vec3(cos(a)*r,sin(a)*r,.05);
        push=vec3(cos(a),sin(a),0.)*(.5+3.4*dice.z*dice.z)+vec3(0.,1.2*dice.w,.6+3.*dice.y);
        spin=26.*dice.w+8.;
        delay=.01+.03*dice.w;
      }else{
        delay=.055+wait+.12*far+.03*dice.x;
        push=vec3(out2*(1.1+6.4*pow(dice.y,2.6))*(1.15-.5*far),mix(-1.2-4.2*dice.z,2.4,step(.8,dice.w))*(1.1-.7*far));
        push.y+=.6+2.*dice.x;
        if(pierced>=0.&&d<.055){start=pierced;delay=0.;push=vec3(out2*.7,-7.-5.*dice.y);}
      }
    `,
    matter:crystalMatter
  })
  const {panel,shards}=brokenPair(root,geometry,material,5)
  return {panel,shards,uniforms,geometry,material}
}

// Clear glass is seen by what it mirrors, by its rim and by its cracks.
export const crystalMatter=`
  float dist=off(rest,hole,slit)*span;
  float edgeOn=pow(1.-abs(dot(n,toEye)),4.);
  float open=max(loose,sort.y);
  vec3 wave=waves(rest);
  float uneven=noise(rest.xy*7.+roll.xy*9.);
  float w=.0015+.010*uneven*uneven*(.3+damage);
  float line=(1.-smoothstep(w*.4,w+fwidth(gap)*1.2+.0008,gap))*open;
  float slope=(1.-smoothstep(.0,.03+.03*roll.y,gap))*open;
  vec3 m=normalize(n+bevel*slope*(.35+.8*roll.x)+vec3(noise(rest.xy*3.+seed)-.5,noise(rest.yx*3.-seed)-.5,0.)*.12);
  float mirror=hall(reflect(-toEye,m)),lit=lampAt(m);
  float glint=mirror*mirror*(.07+.9*edgeOn+.55*loose*roll.y*roll.y+.75*flying);
  // The cracks are hot at the blow, blue later, white only under strain.
  float ember=exp(-dist*2.4)*damage;
  float tense=strain*smoothstep(1.15,.1,dist-.5*strain);
  float heat=wave.x*(1.15-.6*dist)+tense*.95+loose*(.05+.2*ember)*(.75+.25*sin(clock*5.+roll.x*30.));
  heat*=.45+.85*uneven;
  // A pane broken by one blow gets everything at once. It stays glass, not a lamp.
  heat/=1.+.55*max(0.,heat);
  vec3 vein=heated(heat,deep,body,pale);
  if(sort.x>2.5){
    light=vein*.4+pale*(.2+1.9*mirror*mirror);
    cover=.8;
  }else if(sort.x>1.5){
    // The wall of a crack: dark glass with one bright lip and long ripples.
    float ripple=noise(vec2(gap*5.+dist*16.,roll.x*40.+dist*3.));
    float lip=exp(-gap*7.);
    light=vein*(.22+1.1*heat)*(lip+.35*ripple)+body*(.05+.2*ripple*ripple)+mix(body,pale,.7)*mirror*(.25+.7*lip);
    float seen=max(sort.y*(.35+.4*wave.x),max(loose*.55,flying));
    light*=seen;cover=seen*.8;
  }else{
    float scatter=loose*(.03+.17*roll.w*roll.w*roll.w)+flying*.07;
    light=body*(.012+.05*edgeOn+scatter)+deep*(.03+.35*flying+.2*loose*roll.y);
    light+=mix(body,pale,.8)*glint*1.7;
    // Light runs in the cracks and dies off into the glass.
    light+=vein*line*(.25+2.4*heat)+vein*exp(-gap*34.)*open*heat*.5;
    light+=mix(body,pale,.4)*lit*(1.*wave.x+.7*tense)*(.12+.88*roll.z*roll.z);
    float crushed=smoothstep(.55,.8,fbm(rest.xy*24.+seed)+.35-dist*(5.2-3.4*damage))*step(.01,crack)*(1.-flying);
    light+=pale*crushed*(.12+.7*heat);
    cover=.05+.12*edgeOn+.55*glint+line*.6+scatter+loose*.16*roll.y+.3*crushed+.18*wave.x+flying*.42;
  }
`
