// What the body of a projectile is made of, one entry per element.
//
// `shape` gets q in body sizes: x runs back along the flight, c lies across it,
// f goes from the head (0) to the end of the tail (1) and s is the place in the
// air, so folds stay where they were left. It answers with a distance and tells
// in `share` how much of it is tail, and in `grain` what its folds do.
// `paint` sets `light` for a spot with the normal n (n3 in the world), the rim,
// and how deep the mass is behind it. `span` is the time the tail reaches back.
// `vapour` is looked through, `hollow` has only walls.

export const masses={
  // Boiling fire. Lumps roll back over the ball, stretch and pinch off.
  fire:{span:.4,wide:1.35,nose:1.2,vapour:true,shape:`
    float l=length(c);
    vec3 w=vec3(state.z*.95-x*mix(2.5,.95,pull),c*mix(2.7,2.3,pull))+seed;
    w+=.8*sin(w.yzx*1.15+s*.45);
    grain=gyre(w);
    float fine=gyre(w*vec3(1.8,2.6,2.6)+grain*1.5),hair=gyre(w*vec3(3.4,5.6,5.6)-fine*1.3);
    // Long tongues, each with a side of the tail to itself.
    float tongue=gyre(vec3(c/max(.05,l)*1.7,s*.42)+seed*3.);
    float R=.66*pow(1.-f,.6)*(1.+.5*f*tongue)-.3*smoothstep(.6,1.,f);
    float d=join(length(vec3(x*(x<0.?1.:.72),c))-.64,trail(x,l,R),.5);
    // The head boils in round lumps, the tail is torn into points.
    d-=(.06+.2*pull*min(1.,f*1.5))*grain+mix(.13*abs(fine)-.05,.2-.42*abs(fine),smoothstep(0.,.45,f))+(.022+.03*f)*hair;
    grain+=.6*fine+.4*hair;
    return d;`,paint:`
    // Fine threads of flame lie along the pull and part around the folds.
    vec3 g=vec3(s*1.5,q.yz*FINE)+seed+grain*vec3(.6,1.7,1.7);
    float thread=gyre(g+1.1*sin(g.zxy*.55)),thin=thread+.55*gyre(g*2.1+thread);
    float h=.56-.86*f+.8*max(0.,-d)+.24*grain+.2*thin*(.45+f)+.5*smoothstep(.15,-.8,x);
    vec3 col=mix(uShade*.55,uBody*.95,smoothstep(-.35,.12,h));
    col=mix(col,uEdge*1.15,smoothstep(.2,.72,h));
    col=mix(col,uCore*2.4,smoothstep(.86,1.45,h));
    // Soot turns in the folds, on the tail more than on the head.
    col*=mix(1.,.08+.92*smoothstep(-1.1,.45,grain+.35*thin),min(1.,.5+f));
    light=col*(.5+.55*heat);
    thick*=(1.-.72*f)*(1.-.75*f*smoothstep(.2,-.9,thin));`},
  // Frozen together: slabs with straight faces that have grown into one root.
  ice:{give:0,span:.27,wide:1.15,nose:1.1,shape:`
    float a=atan(c.y,c.x),R=.56*pow(1.-f,.8),l=length(c);
    vec3 w=vec3(s*.8,c*1.6)+seed;
    // The faces are cut by planes. Which plane is near changes in steps.
    float k=floor(s*.55+a*1.27+seed),turn=hash(vec2(k,floor(seed*7.)));
    vec2 e1=vec2(cos(turn*6.28),sin(turn*6.28));
    float flat1=max(abs(dot(c,e1)),abs(dot(c,vec2(-e1.y,e1.x))*.8+.35*dot(c,e1)));
    // The point is ground, not broken.
    float cut=mix(max(flat1,l*.82),l*.9,smoothstep(-.05,-.5,x));
    float d=join(length(vec3(x*.9,c))*.5+.5*max(abs(x)*.8+cut*.5,cut)-.5,trail(x,cut,R),.22);
    // Splinters stand off to the back. They come out of the same block.
    float n5=6.,b=a+.6*floor(s*.9),q5=(fract(b*n5/6.2832+.5)-.5)*6.2832/n5,row=fract(s*.9)-.5;
    vec3 t=vec3(row/.9,l-R*.9,l*sin(q5));
    float lean=t.x-t.y*1.5,thick=.15*(1.-f)*smoothstep(1.,.7,f)*(1.-smoothstep(0.,.62*(1.-f),t.y));
    d=join(d,max(max(abs(lean)*.75,abs(t.z))-thick,-t.y-.3),.09);
    grain=turn;
    return d*.55;`,paint:`
    // Each face is a mirror of its own: dark, clear or blinding.
    vec3 face=normalize(floor(n3*3.2+.5)+.001);
    float cut=hash(face.xy*7.+face.z*3.+floor(grain*9.)),glint=pow(max(0.,dot(reflect(ray3,face),normalize(vec3(.3,.8,.5)))),9.);
    vec3 glass=mix(uShade*.55,uBody,.25+.7*cut);
    glass=mix(glass,uEdge,smoothstep(.5,1.,cut)*.6+.4*deep);
    light=glass*(.45+.5*max(0.,face.y))+mix(uEdge,uCore,.65)*rim*rim*1.1+uCore*(glint*2.2+.5*(1.-share)*deep);
    light*=(.62+.5*heat)*(1.-.45*f);`},
  // Air that is wrung like a cloth. Three strands run out of one nose.
  wind:{span:.38,wide:1.35,nose:1.25,hollow:true,shape:`
    float ring=(.16+.78*smoothstep(-1.05,.9,x))*(1.-.35*f)*smoothstep(-1.1,-.4,x),turn=s*1.55+uTime*9.;
    vec2 r=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*c;
    float a=atan(r.y,r.x),third=2.0944;
    float b=a-third*floor(a/third+.5),l=length(r);
    vec2 at=l*vec2(cos(b),sin(b));
    float thin=(.3-.2*f)*(1.+.25*sin(s*3.+floor(a/third+.5)*2.));
    float d=length((at-vec2(ring,0.))*vec2(1.,.62))-thin;
    // Between the strands the skin is drawn tight, so they stay one body.
    d=join(d,abs(l-ring*.93)-.012-.05*(1.-f),.3);
    d=join(d,length(vec3((x+.62)*.8,c))-.2,.42);
    d=max(d,-x-.95+.25*l);
    d=max(d,x-len+.6*sin(a*3.+s));
    grain=sin(b*17.+s*5.)*.5+.5*gyre(vec3(s*1.6,at*4.)+seed);
    return d*.7;`,paint:`
    light=mix(uBody*.9,uEdge*1.15,.5+.4*grain)*(.32+.5*(1.-share))+uCore*max(0.,grain)*.4*(1.-f);
    light*=(.5+.6*heat)*(1.-.5*f);`},
  // Liquid gold. Five threads are drawn out of the drop, bow out evenly and
  // meet again in one point.
  light:{give:.8,span:.37,wide:1.85,nose:1.25,shape:`
    float bow=sin(3.1416*pow(f,.72)),ring=.62*bow,turn=uTime*.9+seed;
    vec2 r=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*c;
    float a=atan(r.y,r.x),part=1.5708,b=a-part*floor(a/part+.5),l=length(r);
    vec2 at=l*vec2(cos(b),sin(b))-vec2(ring,0.);
    // Beads run back along the threads at an even pace.
    float bead=pow(.5+.5*cos(s*3.1416),6.),R=(.1+.075*bead)*pow(1.-f,.35);
    float d=trail(x,length(at),R);
    d=join(d,trail(x,l,(.3*(1.-f)+.05)*(1.-.55*bow)),.3);
    d=join(d,length(vec3(x*(x<0.?.82:.62),c))-.44,.46);
    // The rays of the crown stand at fixed angles and breathe one after another.
    float spoke=6.2832/11.,e=atan(c.y,c.x)-uTime*.35,k=floor(e/spoke+.5),g=e-spoke*k,l2=length(c);
    float even=mod(k+22.,2.),tall=mix(1.5,.95,even)*(1.+.14*sin(uTime*9.+k*2.4))*mix(.55,1.,pull);
    float tilt=x-.16*(l2-.4),up1=clamp((l2-.3)/max(.1,tall-.3),0.,1.);
    d=join(d,max(length(vec2(tilt,l2*sin(g)))-.1*(1.-up1)-.014,l2-tall),.13);
    grain=bead;
    return d*.8;`,paint:`
    // Molten metal: a hard line between the dark and the bright, and white
    // where it is thickest.
    float sky=dot(reflect(ray3,n3),normalize(vec3(.2,.9,.35))),band=smoothstep(-.05,.12,sky)*(.55+.45*smoothstep(.25,.5,sky));
    vec3 gold=mix(uBody*.38,uEdge*1.15,band);
    light=mix(gold,uCore*1.7,clamp(.9*deep*(1.-1.7*f)+.4*grain*(1.-f)+.6*smoothstep(.75,.95,sky),0.,1.));
    light+=uEdge*rim*rim*.7;light*=.55+.6*heat;`},
  // The moon melts. What runs off it is the same silver, lit by the same sun.
  lunar:{give:.18,span:.52,wide:1.35,nose:1.05,shape:`
    float slow=s*.6,l=length(c),a=atan(c.y,c.x)+slow*1.1+.5*sin(slow*1.3+seed);
    // Seen from behind the silk is a wheel of three folds that curl.
    a+=l*(1.5+.9*sin(slow*.9+seed));
    float third=2.0944,k=floor(a/third+.5),b=a-third*k;
    float W=mix(.2,1.,pull)*(.4+.62*smoothstep(0.,.4,f))*pow(1.-f,.72)*(1.+.22*sin(slow*2.3+k*2.1+seed)),thick=.05+.13*(1.-f)*(1.-.6*l/max(.2,W));
    float silk=length(vec2(l*sin(b*.92),max(0.,l-W)))-thick;
    silk=join(silk,l-.26*pow(1.-f,.7),.2);
    float over=max(max(0.,.25-x),x-len);
    silk=over>0.?length(vec2(max(0.,silk),over)):silk;
    grain=sin(l*9.-slow*3.+k);
    silk-=.035*grain*f+.03*f*gyre(vec3(slow*4.,c*3.)+seed);
    float ball=length(vec3(x,c))-.8;
    share=SLIM==1?1.:clamp(.5+.5*(ball-silk)/.3,0.,1.);
    return join(ball,silk,.34)*.55;`,paint:`
    float phase=mix(1.7,.35,smoothstep(0.,1.,mood.w));
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up3=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),back=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
    vec3 sun=normalize(right*sin(phase)*.93+up3*sin(phase)*.36+back*cos(phase));
    float lit=dot(n3,sun);
    // The stone has seas and craters, the silver that leaves it is smooth.
    vec3 g=q*1.9+seed;
    g.yz=mat2(cos(uTime*.4),sin(uTime*.4),-sin(uTime*.4),cos(uTime*.4))*g.yz;
    float seas=smoothstep(-.5,.45,gyre(g*1.3)+.45*gyre(g*3.1)+.25*gyre(g*6.7));
    float stone=mix(.52+.42*seas+.8*crater(g*1.7)+.5*crater(g*3.9+5.),.95,share);
    float day=smoothstep(-.06,.16,lit+(seas-.5)*.12*(1.-share));
    vec3 silver=mix(mix(uEdge,uCore,.72),mix(uBody,mix(uEdge,uCore,.3),.8-.55*f),smoothstep(.1,.8,share));
    light=silver*stone*day*(.16+.9*max(0.,lit));
    light+=mix(uShade*.18,uBody*.42,.3+.5*share)*(1.-day)*mix(.35+.9*stone,1.,share)+uEdge*.1*stone*(1.-day)*(1.-share);
    // Silk shines in long lines along the pull.
    float shine=pow(max(0.,dot(reflect(ray3,n3),sun)),mix(9.,16.,share));
    light+=mix(uEdge,uCore,.6)*shine*share*(1.-.6*f)+(uEdge*.7+uCore*.35)*pow(rim,2.6)*(.35+.7*day);
    light*=.5+.5*heat;`},
  // Tar out of a hole. It is black all through, only its skin burns.
  eclipse:{span:.47,wide:1.4,nose:1.1,shape:`
    float l=length(c);
    vec3 w=vec3(state.z*.8-x*mix(2.4,.8,pull),c*2.4)+seed;
    w+=.85*sin(w.zxy*1.1+s*.5);
    grain=gyre(w);
    float fine=gyre(w*vec3(1.7,2.7,2.7)-grain),tongue=gyre(vec3(c/max(.05,l)*2.1,s*.36)+seed*3.);
    // Torn into rags from behind, and every rag is still part of it.
    float R=.68*pow(1.-f,.5)*(1.+mix(.15,1.05,pull)*min(1.,f*1.7)*tongue)-.34*smoothstep(.6,1.,f);
    float d=join(length(vec3(x,c))-.63,trail(x-.1,l,R),.45);
    float torn=min(1.,f*1.5);
    d-=(.08+.12*pull)*torn*grain+(.01+.12*torn*pull)*fine;
    return d*.42;`,paint:`
    float burn=smoothstep(-.1,.7,fold(vec3(s*1.3,q.yz*2.6)+seed));
    float edge=pow(rim,3.6),crack=exp(-abs(grain+.2)*15.)*smoothstep(.1,.45,f)*(1.-.6*f);
    light=uShade*.03+uBody*(edge*1.25+crack*1.2)+uEdge*(edge*edge*(.4+2.4*burn)+crack*burn*1.3)+uCore*pow(rim,6.)*burn*(.35+.9*heat);
    light*=.55+.65*heat;`}
}

// The rock of a meteor: a crust that has cracked, and the same crust turned to
// slag and flame where the air tears it off.
export const rock={...masses.fire,vapour:false,give:0,span:.3,wide:1.45,shape:`
    float l=length(c);
    vec3 w=vec3(s*.8,c*2.)+seed,g=q*2.1+seed;
    w+=.7*sin(w.yzx*1.2+s*.35);
    grain=gyre(w);
    float fine=gyre(w*vec3(1.7,2.5,2.5)+grain*1.3),tongue=gyre(vec3(c/max(.05,l)*1.7,s*.42)+seed*3.);
    float R=.84*pow(1.-f,.55)*(1.+.45*f*tongue)-.3*smoothstep(.65,1.,f);
    float lump=gyre(g),pit=gyre(g*2.2+lump);
    float ball=length(vec3(x,c))-.8-.07*lump+.05*max(0.,pit),tail=trail(x-.35,l,R)-(.05+.2*f)*grain-mix(.03,.2-.42*abs(fine),smoothstep(.05,.5,f));
    share=clamp(.5+.5*(ball-tail)/.6,0.,1.);
    grain+=.6*fine;
    return join(ball,tail,.6)*.5;`,paint:`
    vec3 g=q*2.1+seed;
    float vein=abs(gyre(g*2.7+.9*sin(g.zxy*2.3))),crack=exp(-vein*7.),front=max(0.,-n.x);
    vec3 g2=vec3(s*1.5,q.yz*7.)+seed+grain*vec3(.6,1.7,1.7);
    float thread=gyre(g2+1.1*sin(g2.zxy*.55)),thin=thread+.55*gyre(g2*2.1+thread);
    float h=.95-.95*f-.5*rim*rim+.3*deep+.22*grain+.2*thin*(.4+f);
    vec3 col=mix(uShade*.55,uBody*.95,smoothstep(-.35,.12,h));
    col=mix(col,uEdge*1.15,smoothstep(.2,.72,h));
    col=mix(col,uCore*2.2,smoothstep(.86,1.45,h));
    col*=mix(1.,.08+.92*smoothstep(-1.1,.45,grain+.35*thin),min(1.,.5+f));
    // Slag on the head, white hot where it meets the air.
    vec3 crust=vec3(.05,.035,.03)*(.5+.8*max(0.,n3.y))+uShade*.08;
    crust+=(uBody*1.2+uEdge*1.3*crack)*crack*(.7+.9*front)+mix(uEdge,uCore,front)*pow(front,5.)*1.5+uBody*rim*rim*.9;
    light=mix(crust,col,smoothstep(.25,.75,share))*(.5+.58*heat);
    cover*=1.-.8*smoothstep(.6,1.,f+.25*rim);`}
