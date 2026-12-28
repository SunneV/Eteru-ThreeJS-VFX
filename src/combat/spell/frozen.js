// What is cold: a block of ice and the frost that pours off it.
import {airs,flow,torn} from '../../core/matter/grit.js'

// Grown, not broken: six-sided needles out of one root, the tall one in the
// middle. `slender` makes the point of an arrow out of the same crystal.
const crystal=`
      float needle(vec3 p,float r,float tall){
        vec2 h=abs(p.yz);
        float hex=max(h.x*.866+h.y*.5,h.y);
        return max(hex-r,(hex+(-p.x-tall)*.42)*.92);
      }
      float block(vec3 p){
        float a=atan(p.z,p.y),l=length(p.yz),d=needle(p,.3,1.12);
        for(int i=0;i<2;i++){
          float n=i==0?5.:8.,part=6.2832/n,o=float(i)*.7+seed,k=floor((a+o)/part+.5),b=a+o-k*part;
          float odd=fract(sin(k*12.99+float(i)*4.7+seed)*437.58),lean=(i==0?.2:.62)+.22*odd;
          vec3 at=vec3(p.x,l*cos(b)-(i==0?.27:.3),l*sin(b));
          at.xy=mat2(cos(lean),sin(lean),-sin(lean),cos(lean))*at.xy;
          d=min(d,needle(at,(i==0?.17:.095)*(.8+.5*odd),(i==0?.86:.72)*(.75+.4*odd)));
        }
        // Behind it is where it has been torn off.
        vec4 chip=grit(p*2.6+seed);
        return max(d,p.x-.42-.75*(chip.x-.5)-.35*l)-.012*(chip.y-.5);
      }`

export const berg={give:0,span:.02,wide:1.15,nose:1.25,steps:58,own:crystal,eps:.006,shape:`
    return block(vec3(x,c))*.62;`,paint:`
    // The eye goes on into the ice: planes where it has cracked inside, milk
    // where air was caught, and blue wherever there is much of it.
    vec3 into=refract(ray,n,.76);
    float planes=0.,milk=0.;
    for(int i=1;i<=3;i++){
      vec3 p2=(q+into*.13*float(i))*2.6+seed;
      vec2 k=broken(p2+(grit(p2*.8).xyz-.5)*.7);
      planes+=exp(-k.x*22.)*(.5+k.y)/float(i);
      milk+=smoothstep(.55,.85,grit(p2*2.3).x)/float(i);
    }
    vec3 key=normalize(vec3(-.35,.85,.42)),back1=reflect(ray3,n3);
    float fresnel=.06+.94*pow(1.-clamp(-dot(ray,n),0.,1.),4.)*seen;
    vec3 inside=mix(uBody*.62,uShade*.5+uBody*.1,smoothstep(.1,.9,deep))+uEdge*planes*.6+mix(uEdge,uCore,.5)*milk*.2;
    inside=inside*(.55+.75*max(0.,n3.y+.35))+uCore*.4*smoothstep(.6,1.,dot(n3,key));
    // Sky above, night below, and between them a hard horizon.
    float sky=smoothstep(-.08,.1,back1.y);
    vec3 around=mix(uShade*.3,mix(uBody,uCore,.45)*(.55+.45*back1.y),sky);
    light=mix(inside,around,fresnel)+uCore*(pow(max(0.,dot(back1,key)),60.)*4.+pow(max(0.,dot(back1,normalize(vec3(.6,.2,-.7)))),34.)*1.3);
    // Sharp edges are chipped and hold the frost.
    float worn=smoothstep(4.,26.,bend1)*seen*(.4+.8*grit(q*16.).x);
    float rime=smoothstep(.5,.72,grit(q*3.1+seed).z+.25*n3.y)*(.35+.65*grit(q*21.).x);
    light=mix(light,uEdge*.8+uCore*.5,clamp(worn*.65+rime*.28,0.,.85))*(.6+.5*heat);`}

// Cold air is heavy. It pours off the ice, hangs together for a while, and
// sinks while it is thinning out. Dust of ice glitters in it.
export const frost={span:.6,wide:1.35,nose:.7,vapour:true,lift:-4.5,own:airs+crystal,wall:'length(q)<1.3&&block(vec3(q.x,q.yz))<.0',shape:`
    float l=length(c);${flow}
    vec3 w=vec3(flow*.9,c*1.55)+seed;${torn}
    float R=(.6+.2*smoothstep(0.,.7,f))*(1.-.4*f);
    float d=join(length(vec3(x*.7-.15,c))-.72,trail(x-.1,l,R),.4);
    return d-mix(.62,1.15,smoothstep(0.,.5,f))*grain-.05*(hair-.5);`,paint:`
    float lit=.5+.5*smoothstep(-.35,.45,grain)+.35*pow(hair,4.);
    light=mix(uShade*.7+uBody*.12,mix(uEdge,uCore,.25)*.85,lit*lit*.8)*(.5+.4*heat);
    float glint=pow(grit(vec3(flow*5.,q.yz*13.)+seed).w,18.)*(.5+.5*sin(uTime*21.+wisp*60.));
    light+=uCore*glint*9.;
    thick*=.19*(1.-f)*(1.-.5*f)*smoothstep(-.7,.4,x)*(.35+1.3*smoothstep(-.2,.5,grain));`}
