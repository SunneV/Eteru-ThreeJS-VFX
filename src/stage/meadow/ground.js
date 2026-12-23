import * as T from 'three'
import {bumped} from './land.js'

// Soil, turf seen from afar, burnt earth and ash: one surface, and which of
// them shows follows from the hits.
export function createGround(group,land,{radius,eco,heart}){
  const around=eco?168:288,rings=eco?96:170,position=[],index=[]
  // Rings lie close together where the fight digs and far apart at the hills.
  for(let j=0;j<=rings;j++)for(let i=0;i<=around;i++){
    const u=j/rings,r=radius*(.22*u+.78*u**2.9),a=i/around*Math.PI*2
    position.push(Math.cos(a)*r,0,Math.sin(a)*r-3)
    if(j<rings&&i<around){const k=j*(around+1)+i;index.push(k,k+1,k+around+1,k+1,k+around+2,k+around+1)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(position.length).map((_,i)=>i%3===1?1:0),3))
  geo.setIndex(index)
  const material=land.teach(new T.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0}),{key:'ground',own:{heart:{value:new T.Vector4(...heart)}},
    vertexHead:`varying vec3 vPlace;
float soilAt(vec2 p){return hills(p)+dish(p,lattice(vec3(p*.9,4.))).x;}
`,
    normal:`vec3 seated=position;
      seated.y=soilAt(position.xz);
      vec2 e=vec2(.16+.012*length(position.xz),0.);
      vec3 objectNormal=normalize(vec3(soilAt(position.xz-e)-soilAt(position.xz+e),2.*e.x,soilAt(position.xz-e.yx)-soilAt(position.xz+e.yx)));`,
    begin:'vec3 transformed=seated;vPlace=seated;',
    fragmentHead:'varying vec3 vPlace;uniform vec4 heart;float soilHigh;vec3 fire;\n',
    color:`{
      vec2 p=vPlace.xz;
      float far=smoothstep(9.,46.,length(vViewPosition)),ragged=lattice(vec3(p*.9,4.)),wide=strata(vec3(p*.10,2.)),grain=lattice(vec3(p*7.,1.)),fine=lattice(vec3(p*23.,6.)),clod=strata(vec3(p*2.3,3.));
      vec2 bare=dish(p,ragged);vec3 b=burnt(p,ragged);
      vec3 soil=mix(vec3(.075,.050,.032),vec3(.19,.135,.088),clod)*(.62+.6*fine);
      vec3 turf=mix(vec3(.050,.075,.018),vec3(.17,.215,.045),wide)*(.55+.7*grain);
      vec3 field=mix(vec3(.155,.20,.045),vec3(.36,.335,.085),smoothstep(.34,.70,wide))*(.80+.30*lattice(vec3(p*.6,9.)));
      field=mix(field,vec3(.30,.27,.33),.30*smoothstep(.60,.74,strata(vec3(p*.055,14.))));
      vec3 live=mix(turf,field,far);
      live=mix(live,soil,bare.y);
      vec3 coal=mix(vec3(.012,.011,.012),vec3(.060,.052,.050),clod)*(.6+.7*fine);
      vec3 c=mix(live,coal,b.x);
      // Ash settles in drifts, thick where the land is hollow.
      float drift=smoothstep(.30,.72,strata(vec3(p*vec2(.32,.50),5.))+.25*clod-.12);
      vec3 pale=mix(vec3(.17,.165,.18),vec3(.40,.385,.40),drift)*(.80+.28*fine);
      soilHigh=.030*clod*max(bare.y,b.x)+.012*grain+.004*fine;
      fire=embers(p,b.y,ragged,1.-far)*(1.-.85*ash)*(1.+.8*bare.y)+vec3(1.,.42,.10)*smoothstep(.86,1.,b.y)*2.2;
      float since=now-heart.z;
      if(since>0.&&b.x>.01){
        // The great fire wrote its rays into the ground. Close to its middle
        // the soil is baked to slabs, and coals live on in their gaps.
        vec2 off=p-heart.xy;float ring=length(off);vec2 way=off/max(ring,.01);
        float rays=.62*lattice(vec3(way*7.,ring*.045))+.38*lattice(vec3(way*19.,ring*.09+4.));
        float swept=smoothstep(3.,11.,ring)*smoothstep(heart.w,heart.w*.5,ring);
        drift=mix(drift,smoothstep(.36,.66,rays+.16*(clod-.5)),.78*swept);
        float baked=smoothstep(30.,12.,ring+9.*(ragged-.5))*ash;
        vec2 slab=baked>.01?fissure(p*.72+.34*vec2(clod,ragged)+.09*vec2(grain,lattice(vec3(p*6.,17.)))+.03*fine):vec2(1.);
        float gap=1.-smoothstep(.0,.05+.16*grain*clod+.05*fine,slab.x);
        pale*=mix(1.,.62+.7*slab.y,baked);
        soilHigh+=baked*(.10*smoothstep(0.,.22,slab.x)+.05*slab.y);
        c=mix(c,mix(pale,vec3(.020,.018,.022),max(gap*baked,.82*(1.-drift)*swept)),ash*b.x*(.45+.55*max(drift,swept)));
        float lives=smoothstep(.40,.62,strata(vec3(p*.21,31.)))*baked*exp(-max(0.,since-6.)*.055)*(1.-smoothstep(16.5,21.,since));
        float breath=.62+.38*sin(now*1.3+slab.y*40.);
        fire+=lives*breath*(vec3(1.,.30,.05)*gap*gap*3.4+vec3(1.,.13,.02)*(1.-smoothstep(0.,.5,slab.x))*.34);
      }else c=mix(c,pale,ash*b.x*(.40+.60*drift));
      diffuseColor.rgb=c;
      soilHigh+=.05*drift*ash*b.x;
    }`,
    emissive:'totalEmissiveRadiance+=fire;',bump:bumped('soilHigh','1.3')})
  const mesh=new T.Mesh(geo,material)
  mesh.name='meadow_ground'
  mesh.receiveShadow=true
  mesh.frustumCulled=false
  group.add(mesh)
}
