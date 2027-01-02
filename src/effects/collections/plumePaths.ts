import {glslFloat} from './profileBatch.js'

const foundryHeight=1.08,locomotiveHeight=.73

// Family order comes from plumesCatalog. Each profile couples the transport
// path with its particle budget and optical density.
export const plumePaths=[
  // Foundry stack
  {count:34,opacity:.92,cap:foundryHeight,vent:.241,path:`pos.y=${glslFloat(foundryHeight)}-.037+4.94*u;
      pos.xz=polar(angle)*(.03+.2*u)*e;
      pos.xz+=wind*(.11*u+.92*u*u);
      rad=(.33+u*1.32)*(.88+.23*f);
      fade=(1.-smoothstep(.56,1.,u));`},
  // Fireplace
  {count:24,opacity:.66,path:`pos.y=.39+4.15*u;
      pos.xz=polar(angle)*(.16+.27*u)*b+wind*u*u*.62;
      rad=.39+.87*u;
      fade*=.89;`},
  // Forge
  {count:24,opacity:.72,path:`float beat=.68+.32*cos((t-u*3.)*5.61);
      pos.y=.25+u*(3.52+.22*beat);
      pos.xz=polar(angle)*(.12+c*.64)*(.55+u)+wind*u*u*.71;
      rad=(.36+1.02*u)*(.61+.54*beat);
      fade*=.87*beat;`},
  // Steam locomotive
  {count:38,opacity:.95,cap:locomotiveHeight,vent:.327,path:`float box=floor(i*7.);
      u=fract(box/7.+t*.256*rate)+.018*(d-.5);
      fade*=smoothstep(.0,.036,u)*(1.-smoothstep(.54,.97,u));
      pos.y=${glslFloat(locomotiveHeight)}+3.46*u+.21*e;
      pos.xz=polar(angle)*u*.42+wind*.21*u;
      pos.x-=u*3.47;
      rad=.32+.91*u;
      spin+=u*2.42;`},
  // Incense
  {count:47,opacity:.77,path:`pos.y=.058+u*4.86;
      pos.xz=polar(2.12*t-11.2*u)*u*.34*swirl+wind*u*u*.51;
      pos.xz+=.033*polar(angle);
      rad=.087+.61*u*u;
      stretch=vec2(.73,1.52);
      fade*=.71;`},
  // Smoldering ruins
  {count:30,opacity:1.1,path:`float pocket=floor(e*4.);
      pos.y=.16+4.36*u;
      pos.xz=vec2(pocket-1.44,.32*cos(pocket*7.))+wind*(.85*u*u+.14*u);
      pos.xz+=polar(angle)*.35*c;
      rad=.55+1.31*u;`},
  // Forest fire
  {count:31,opacity:1.03,path:`pos.y=.42+5.25*u;
      pos.xz=vec2(4.28*(e-.5),cos(e*6.41)*.37)+wind*(.21*u+.53*u*u);
      rad=.68+1.47*u;
      spin+=u*1.6;`},
  // Volcano
  {count:34,opacity:1.16,path:`float head=smoothstep(.48,.84,u);
      pos.y=.28+4.76*(1.-pow(1.-u,1.57));
      pos.xz=polar(angle)*(.13+.44*u+1.66*head)*(.31+d);
      pos.xz+=wind*(.22*u+.38*u*u);
      rad=.69+u*.88+head*.74;
      stretch=vec2(1.+.39*head,1.-.24*head);
      fade*=1.24;`},
  // Lava fountain
  {count:23,opacity:.71,path:`pos.y=.27+4.56*u;
      pos.xz=polar(angle)*(.24+.87*u)+wind*.64*u*u;
      rad=.54+u*1.23;
      fade*=.87;`},
  // Magma field
  {count:18,opacity:.64,path:`pos.y=.065+2.68*u;
      pos.xz=polar(angle)*(.31+1.62*e)+wind*u*u*.63;
      rad=.34+.72*u;
      fade*=.67;`},
  // Ashfall
  {count:14,opacity:.34,path:`pos=vec3(8.*(e-.5),.37+3.93*c,(d-.5)*5.31);
      pos.xz+=wind*(u-.5)*1.3;
      stretch=vec2(1.61,.91);
      rad=1.28+u*.88;
      fade*=.39;`},
  // Fumarole
  {count:24,opacity:.65,path:`pos.y=.14+1.82*u*u;
      pos.xz=vec2(.47*cos(angle),1.2*(c-.5))+wind*(.66*u+.81*u*u);
      rad=.4+.89*u;
      stretch=vec2(1.43,.67);`},
  // Valley fog
  {count:17,opacity:.56,path:`pos=vec3(7.7*(d-.5),.22+.42*b+u*.21,6.12*(c-.5));
      pos.xz+=wind*(u-.5)*1.78;
      rad=1.47+u*1.11;
      stretch=vec2(1.68,.47);
      fade*=.56;`},
  // Urban smog
  {count:14,opacity:.63,path:`pos=vec3(7.1*(c-.5),.24+2.48*d,5.63*(f-.5));
      pos.xz+=wind*(u-.5)*2.12;
      rad=1.77+u*1.28;
      stretch=vec2(1.44,.92);
      fade*=.57;`},
  // Sandstorm
  {count:18,opacity:.74,path:`pos=vec3((e-.5)*5.91,.12+pow(c,2.)*3.64,(d-.5)*5.94);
      pos.xz+=wind*(u-.5)*1.74;
      pos.x+=4.*(u-.5);
      rad=.79+u*1.45;
      stretch=vec2(1.91,.66);
      spin*=.35;`},
  // Dust devil
  {count:39,opacity:.72,path:`float helix=angle+u*7.94+t*3.21*rate;
      pos.y=4.79*u;
      pos.xz=polar(helix)*(.24+.79*u+.44*exp(-u*17.));
      pos.xz+=wind*.31*u*u;
      rad=.49+.47*u;
      spin+=u*6.;`},
  // Blizzard
  {count:19,opacity:.58,path:`pos=vec3((b-.5)*7.55,.14+pow(d,3.)*2.96,5.91*(f-.5));
      pos.xz+=wind*(u-.5)*1.81;
      pos.x+=(u-.5)*4.81;
      rad=.58+1.17*u;
      stretch=vec2(2.2,.53);
      fade*=.69;`},
  // Wall collapse
  {count:27,opacity:.87,path:`pos.xz=vec2((d-.5)*4.13,(e-.5)*.81)+polar(angle)*reach*(1.+c);
      pos.y=2.61*(1.-step(.4,e))*max(0.,1.-u*3.86)+.13+reach*.67+u*f;
      rad=.28+reach*(.91+.76*b);
      stretch=vec2(1.21,.91);`},
  // Volcanic eruption
  {count:29,opacity:1.24,path:`float head=smoothstep(.11,.51,u);
      pos.y=.23+4.74*reach+.61*u;
      if(e<.46){pos.y*=.036+2.01*e;head*=e*1.36;}
      pos.xz=polar(angle)*reach*(.23+head*(.49+1.68*b));
      pos.xz+=wind*u*u*.47;
      rad=.49+1.28*reach+.66*head;
      stretch=vec2(1.+.48*head,1.);
      fade*=1.34;`},
  // Ground impact
  {count:25,opacity:.79,path:`pos.xz=polar(angle)*reach*(2.76+1.14*b);
      pos.y=.06+u*(.74+.78*c);
      rad=.24+.97*reach;
      stretch=vec2(1.13,.69);`},
  // Avalanche
  {count:24,opacity:1.04,path:`pos.xz=vec2((b-.5)*4.82,-2.62+u*6.97)+polar(angle)*reach*.84;
      pos.y=.18+e*1.58*(1.-u);
      rad=.62+reach*1.27;
      stretch=vec2(1.29,.89);
      spin+=u*3.91;`},
  // Boiler rupture
  {count:21,opacity:.87,path:`pos.xz=polar(angle)*reach*(.53+d*2.91);
      pos.y=.42+reach*(.48+2.71*c)+u*.8;
      rad=.32+reach*1.21;`},
  // Footfall
  {count:19,opacity:.94,path:`pos.xz=polar(angle)*reach*(.46+.76*d);
      pos.x-=.76*reach;
      pos.y=.048+u*(.21+.53*c);
      rad=.108+.61*reach;
      stretch=vec2(1.22,.69);`},
  // Steam jet
  {count:27,opacity:.86,path:`pos.xz=polar(angle)*reach*(.15+1.01*e);
      pos.y=.17+reach*4.58*c+u*1.09;
      rad=.23+reach*.94;
      stretch=vec2(.89,1.33);`},
  // Landslide
  {count:23,opacity:.81,path:`pos.xz=vec2(-2.61+5.2*u,(e-.5)*2.43);
      pos.y=.27+2.57*(1.-u)*(1.-u)+.56*d;
      rad=.51+.81*reach;
      spin+=u*3.31;`}
]
