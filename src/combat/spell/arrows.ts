// What flies on an arrow and what it leaves behind.
//
// An arrow cuts the air, it does not push a ball through it. So the matter on
// its point is small, and nearly everything else stays where it was shed: the
// place on the way (s) decides the pattern, and the time since the arrow was
// there (f) opens it, wears it and lets it rise or fall. Nothing is towed.
import {fire} from './burning.js'
import {berg} from './frozen.js'
import {airs,flow,torn} from '../../core/matter/grit.js'
import {gale} from './masses.js'
import {ink} from './moonlit.js'

// How far the arrow turns on its way, in radians for one body size. The band is
// laid down by what stands on the point, so both ask here.
export const twist=.42
const turned=`
    float a=(state.z-max(x,.55))*${twist.toFixed(3)}+seed,ca=cos(a),sa=sin(a);
    vec2 r=mat2(ca,-sa,sa,ca)*c;`

// A young moon lies across the point, its horns swept back.
const sickle={give:0,span:.02,wide:1.,nose:.75,shape:turned+`
    vec2 p=vec2(x,r.x);
    float flat1=max(length(p-vec2(.36,0.))-.86,.86-length(p-vec2(.66,0.)));
    return (flat1+abs(r.y)*1.7)*.5;`,paint:`
    // Ground silver: bright towards the edge that cuts, night at its back.
    float cut=smoothstep(.35,-.45,x-.55*dot(q.yz,q.yz)),sky=.5+.5*n3.y;
    light=mix(uBody*.35,mix(uEdge,uCore,.6),cut*(.45+.55*sky))+uCore*(pow(max(0.,dot(reflect(ray3,n3),normalize(vec3(-.35,.85,.42)))),18.)*1.6+.9*pow(cut,5.));
    light+=uEdge*pow(rim,3.)*.8;light*=.7+.5*heat;`}

// From its two horns runs one band of light. It is woven of threads. It stands
// in the air where it was spun, opens slowly, and the threads let go one by one.
const band=(open,sway,from='.84',to='.5',by='3.5')=>`
    float age1=f*f;
    vec2 off=(grit(vec3(s*.13,0.,seed)).xy-.5)*${sway}*age1+(grit(vec3(s*.5,3.,seed)).xy-.5)*${sway}*.4*age1;
    c-=off;`+turned+`
    float A=mix(${from},${to},smoothstep(.4,${by},x))+${open}*f;
    wide1=abs(r.x)/A;side=r.x;
    float over=max(max(0.,.22-x),x-len);
    float d=max(abs(r.y)-.035-.05*f,abs(r.x)-A);`
const silk={span:.52,wide:1.35,nose:.2,vapour:true,lift:1.6,own:'float wide1,side;',shape:band('.42','1.5')+`
    grain=0.;
    return over>0.?length(vec2(max(0.,d),over)):d;`,paint:`
    float t1=grit(vec3(s*.16,side*8.,seed)).x*.6+grit(vec3(s*.4,side*23.,seed+3.)).y*.4,lip=exp(-(1.-wide1)*13.)*step(wide1,1.02);
    float left=smoothstep(f*.95-.12,f*.95+.1,t1*.75+.35*lip);
    float thread=smoothstep(.42,.72,t1);
    light=mix(uBody*.55,uEdge*.95,thread)*(.3+.8*thread)+(uEdge*.5+uCore*1.5)*lip*(1.-.6*f);
    // Dust of the moon hangs in it and flashes as it turns.
    light+=uCore*pow(grit(vec3(s*2.6,q.yz*12.)+seed).w,16.)*(.5+.5*sin(uTime*15.+t1*80.))*9.;
    light*=(.65+.45*heat);
    // The horns spin it. Between them the threads only find each other later.
    thick*=((.1+.75*thread)*smoothstep(.3,2.6,x+1.2*t1)+1.1*lip)*left*(1.-f);`}

// A long needle of ice has grown around the shaft.
const icicle={...berg,span:.02,wide:.6,nose:.9,own:'float unused;',steps:46,eps:.005,shape:turned+`
    float hex=max(max(abs(r.x)*.866+abs(r.y)*.5,abs(r.y)),abs(r.x)*.866+abs(r.y)*.5);
    float tip=(hex+(-x-.72)*.24)*.97,d=max(hex-.17,tip);
    // Two smaller ones have grown out of it.
    float side1=abs(r.x)-.02,hex2=max(abs(side1-.12-.16*(x+.1))*.9+abs(r.y)*.5,abs(r.y));
    d=min(d,max(max(hex2-.07,(hex2+(-x-.25)*.2)),x-.75));
    return max(d,x-1.1+.5*hash(floor(r*9.)))*.7;`}
// The band of the ice is frozen the moment it is spun. Then it cracks, and its
// splinters come loose one after the other and drop.
const glass={span:.6,wide:1.45,nose:.2,vapour:true,lift:0,own:'float wide1,side;vec2 piece;',shape:`
    vec2 down=vec2(aside.y,cross(aside,fore).y);
      float a0=(state.z-max(x,.55))*${twist.toFixed(3)}+seed,y0=dot(mat2(cos(a0),-sin(a0),sin(a0),cos(a0))*c,vec2(1.,0.));
    vec2 cell1=broken2(vec2(s*.42,y0*2.3)+seed);
    float loose=cell1.y,since=max(0.,f*.6-.1-.26*loose);
    c+=down*(since*since*17.)+(fract(loose*vec2(17.3,31.7))-.5)*since*2.2;`+band('.1','.0','.12','.62','3.6')+`
    // The older the crack, the wider it stands open.
    float seam=cell1.x*.6;
    piece=vec2(loose,seam);grain=since;
    d=max(d,(.02+.9*since-seam)*.5);
    return over>0.?length(vec2(max(0.,d),over)):d;`,paint:`
    float lip=.7*exp(-(1.-wide1)*16.)*step(wide1,1.02),cut=exp(-piece.y*20.),face=fract(piece.x*7.3+.25*sin(s*.7+side*3.));
    float glint=pow(max(0.,sin(piece.x*40.+grain*34.)),12.);
    light=mix(uShade*.6,uBody*.9,face)*.6+uEdge*(.3*face+cut*.9)+uCore*(lip*1.1+cut*.35+glint*1.7*step(.001,grain));
    light*=(.55+.5*heat);
    thick*=(.22+.35*face+.8*cut+.9*lip)*(1.-smoothstep(.72,1.,f));`}

// Fire on a point is blown out into a lance. It is torn, and it rises.
const torch={...fire,span:.4,wide:.95,nose:.7,lift:9,shape:`
    float l=length(c);${flow}
    vec3 w=vec3(flow*1.15,c*2.7)+seed;${torn}
    float R=(.26+.1*smoothstep(0.,.5,f))*pow(1.-f,.6)-.1*smoothstep(.7,1.,f);
    float d=join(length(vec3((x-.1)*.42,c))-.22,trail(x,l,R),.3);
    return d-mix(mix(.06,.28,smoothstep(-.4,.6,x)),.62,smoothstep(.02,.45,f))*grain-.03*(hair-.5);`,paint:fire.paint.replace('-.5*f','-.95*f')}

const dusk={...ink,span:.46,wide:1.05,nose:.8,lift:0,shape:`
    float l=length(c);${flow}
    // It winds itself in, tighter the older it is.
    float in1=s*.5+f*5.+seed;
    c-=vec2(cos(in1),sin(in1))*.3*smoothstep(0.,.25,f)*(1.-.7*f);l=length(c);
    vec3 w=vec3(flow*.9,c*2.4)+seed;${torn}
    float R=.3*pow(1.-f,.7);
    float d=join(length(vec3((x-.05)*.45,c))-.22,trail(x,l,R),.3);
    return d-mix(mix(.05,.2,smoothstep(-.4,.6,x)),.5,smoothstep(.02,.45,f))*grain;`}

// Light goes straight. A lance, and around it rings that are left standing at
// even steps, each wider and fainter than the one before.
const lance={span:.34,wide:1.25,nose:.9,vapour:true,lift:0,own:'float ring,core1;',shape:`
    float l=length(c),step1=3.4,k=floor(s/step1+.5),off=abs(s-k*step1);
    float R=(.2+.85*sqrt(f))*(1.+.25*mod(k,2.));
    ring=length(vec2(off,l-R))-.045;
    core1=trail(x+.55,l,.1*pow(1.-f,.6)*(1.-exp(-3.*max(0.,x+.72))));
    grain=0.;
    return min(core1,x>.5?ring:9.)-.02;`,paint:`
    float line=smoothstep(.02,-.07,core1),hoop=smoothstep(.04,-.02,ring);
    light=(uEdge*.7+uCore*1.6)*line*(1.-.6*f)+mix(uBody,uEdge,.6)*hoop*2.4*(1.-f);
    light*=.6+.6*heat;
    thick*=.5*line+.85*hoop*(1.-f)*(1.-f);`}

// Three thin blades of air, wound tightly at the point and let go behind it.
const drill={...gale,span:.36,wide:1.25,nose:1.,shape:gale.shape.replace('(.16+.78*smoothstep(-1.05,.9,x))','(.1+.34*smoothstep(-1.,1.5,x)+.5*f)').replace('(.3-.2*f)','(.15-.09*f)')}

export const arrows={fire:[torch],ice:[icicle,glass],wind:[drill],light:[lance],lunar:[sickle,silk],eclipse:[dusk]}
