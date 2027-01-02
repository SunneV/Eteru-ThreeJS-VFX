import * as T from 'three'
import {lcg} from '../../core/rng.js'

// Three rings of grass travel with the camera: single blades at its feet,
// broader ones behind them, tufts up to the hills. A place always grows the
// same plant, so nothing slides while the rings move.
const RINGS=[{size:15,count:21000,rows:5,wide:.0105,tall:1,near:[.30,.75]},{size:44,count:30000,rows:3,wide:.026,tall:1.04,inner:15},{size:128,count:27000,rows:2,wide:.085,tall:1.12,inner:44}]
const SUN=[-.10,.13,-1]
const place=`
attribute vec4 seat;
varying vec4 vBlade;varying vec3 vTint;varying float vHot;varying vec3 vPlace;
uniform vec4 breeze;
vec2 ringMid(float ring){
  vec2 ahead=-vec2(viewMatrix[0][2],viewMatrix[2][2]);
  return cameraPosition.xz+ahead/max(.35,length(ahead))*ring*.32;
}
float edgeOf(vec2 p,float ring){vec2 d=abs(p-ringMid(ring))/(ring*.5);return max(d.x,d.y);}
vec2 rootOf(float ring){return (seat.xy+floor(ringMid(ring)/ring-seat.xy+.5))*ring;}
// Wind: slow swells that cross the field, quick trembling, and what hits send.
vec2 swayAt(vec2 root,float dice,out float swell){
  swell=lattice(vec3(root*.075-breeze.xy*now*.55,3.));
  swell=smoothstep(.30,.78,swell+.25*(lattice(vec3(root*.31-breeze.xy*now*1.5,8.))-.5));
  vec2 dir=normalize(breeze.xy);
  return dir*breeze.z*(.16+.62*swell)+vec2(-dir.y,dir.x)*.07*sin(now*3.1+dice*17.+root.x)+dir*.055*sin(now*(4.2+dice*2.)+root.y*1.7+dice*9.)*(.4+swell)+blow(root);
}
// A stem bends as an arc of its own length.
vec3 arc(vec2 lean,float k,float tall){
  float l=length(lean),turn=min(1.52,l);
  vec2 dir=l>1e-4?lean/l:vec2(1.,0.);
  float a=max(turn,.02)*k;
  return vec3(dir.x*(1.-cos(a)),sin(a),dir.y*(1.-cos(a)))/max(turn,.02)*tall;
}
`
const lightThrough=`
{
  // Low sun behind the blades shines through them.
  vec3 eye=normalize(vPlace-cameraPosition);
  float through=pow(max(0.,dot(eye,normalize(vec3(${SUN.map(x=>x.toFixed(2)).join()})))),3.);
  totalEmissiveRadiance+=vTint*vBlade.x*(.10+1.15*through)*sunPower.rgb;
  totalEmissiveRadiance+=vec3(1.,.30,.05)*vHot;
}`
const share={fragmentHead:'varying vec4 vBlade;varying vec3 vTint;varying float vHot;varying vec3 vPlace;uniform vec4 sunPower;\n',emissive:lightThrough}

function blades({count,rows,size},random){
  const position=[],index=[],seat=new Float32Array(count*4),geo=new T.InstancedBufferGeometry()
  for(let j=0;j<=rows;j++){
    const v=j/rows
    if(j===rows)position.push(0,1,0)
    else position.push(-1,v,0,1,v,0)
    if(j<rows-1)index.push(j*2,j*2+1,j*2+2,j*2+2,j*2+1,j*2+3)
    else if(j===rows-1)index.push(j*2,j*2+1,j*2+2)
  }
  // Tufts: seats lie in loose groups instead of an even spread.
  for(let i=0;i<count;){
    const x=random(),z=random(),n=2+Math.floor(random()*7),r=(.05+.16*random())/size
    for(let k=0;k<n&&i<count;k++,i++){
      const a=random()*6.2832,d=Math.sqrt(random())*r*(size>100?6:size>30?2.6:1)
      seat.set([(x+Math.cos(a)*d+1)%1,(z+Math.sin(a)*d+1)%1,random(),random()],i*4)
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(position.length),3))
  geo.setAttribute('seat',new T.InstancedBufferAttribute(seat,4))
  geo.setIndex(index)
  geo.instanceCount=count
  return geo
}

// Petals, leaves and stems of one flower in metres, its foot at the origin.
function flowerGeometry(kind,random){
  const position=[],color=[],index=[]
  const quad=(a,b,c,d,tone)=>{const k=position.length/3;position.push(...a,...b,...c,...d);for(let i=0;i<4;i++)color.push(...(Array.isArray(tone[0])?tone[i]:tone));index.push(k,k+1,k+2,k,k+2,k+3)}
  const {tall,head}=kind
  for(let j=0;j<4;j++)for(const s of [0,1]){
    const a=s*1.57,x=Math.cos(a)*.004,z=Math.sin(a)*.004,y=tall*j/4,Y=tall*(j+1)/4
    quad([-x,y,-z],[x,y,z],[x,Y,z],[-x,Y,-z],[.14,.24,.05])
  }
  for(let k=0;k<3;k++){
    const a=k*2.2+random(),y=.03+.07*k,l=.07+.03*random(),c=Math.cos(a),s=Math.sin(a)
    quad([0,y,0],[c*l*.5-s*.010,y+.035,s*l*.5+c*.010],[c*l,y+.03,s*l],[c*l*.5+s*.010,y+.035,s*l*.5-c*.010],[.15,.27,.06])
  }
  head((ring,tone)=>{
    // ring: rows of [radius,height,half width], drawn for each petal.
    const {n,rows,turn=0,sway=0}=ring
    for(let i=0;i<n;i++){
      const a=i/n*6.2832+turn+sway*(random()-.5),c=Math.cos(a),s=Math.sin(a)
      const at=(r,y,w)=>[c*r-s*w,tall+y,s*r+c*w]
      for(let j=0;j<rows.length-1;j++){
        const [r,y,w]=rows[j],[R,Y,W]=rows[j+1],t0=tone[Math.min(j,tone.length-1)],t1=tone[Math.min(j+1,tone.length-1)]
        quad(at(r,y,-w),at(r,y,w),at(R,Y,W),at(R,Y,-W),[t0,t0,t1,t1])
      }
    }
  })
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('tone',new T.Float32BufferAttribute(color,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(position.length),3))
  geo.setIndex(index)
  return geo
}
const FLOWERS=[
  {tall:.36,share:.36,head(add){
    add({n:13,rows:[[.006,.004,.004],[.024,.008,.0085],[.040,.002,.0055]]},[[.86,.82,.72],[1,.98,.95],[1,.98,.97]])
    add({n:7,rows:[[0,.013,.0042],[.0085,.008,.0045]]},[[1,.66,.06],[.95,.46,.03]])
  }},
  {tall:.44,share:.26,head(add){
    add({n:4,turn:.3,rows:[[.004,.0,.006],[.026,.012,.026],[.044,.036,.030],[.050,.052,.018]]},[[.10,.01,.02],[.80,.05,.02],[1,.15,.04],[1,.28,.08]])
    add({n:6,rows:[[0,.018,.003],[.010,.022,.0028]]},[[.03,.02,.04],[.12,.10,.05]])
  }},
  {tall:.40,share:.22,head(add){
    add({n:6,rows:[[.004,.0,.006],[.020,.010,.017],[.040,.020,.013],[.050,.014,.002]]},[[.55,.45,.80],[.42,.26,.92],[.50,.32,1],[.62,.46,1]])
    add({n:5,rows:[[0,.012,.0035],[.008,.016,.003]]},[[1,.84,.35],[1,.74,.2]])
  }},
  {tall:.34,share:.16,head(add){
    for(let k=0;k<9;k++)add({n:5,turn:k*.63,rows:[[.003,.014*k-.01,.004],[.017-.0012*k,.014*k+.004,.0055],[.019-.0012*k,.014*k+.012,.001]]},[[.24,.20,.55],[.44,.36,.95],[.72,.62,1]])
  }}
]

export function plantMeadow(group,land,{seed,eco,flowerAt,wind}){
  const random=lcg(seed+77),thin=eco?.42:1,breeze={value:new T.Vector4(...wind,1,0)},sunPower={value:new T.Vector4(1,.86,.52,1)},own={breeze,sunPower}
  const add=(geo,material,name)=>{const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=false;group.add(mesh);return mesh}
  const meshes=RINGS.map((ring,i)=>add(blades({...ring,count:Math.round(ring.count*thin)},random),land.teach(new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide}),{
    key:'blade'+i,own,defines:{RING:ring.size.toFixed(1),INNER:(ring.inner??0).toFixed(1)},vertexHead:place,...share,
    normal:`
      vec2 root=rootOf(RING);
      float k=position.y,dice=seat.z,more=seat.w,edge=edgeOf(root,RING),away=distance(root,cameraPosition.xz);
      float size=smoothstep(1.,.80,edge)${ring.near?`*smoothstep(${ring.near[0].toFixed(2)},${ring.near[1].toFixed(2)},away)`:'*smoothstep(.72,.96,edgeOf(root,INNER))'};
      float ragged=lattice(vec3(root*.9,4.)),lush=strata(vec3(root*.10,2.)),swell;
      vec2 bare=dish(root,ragged);vec3 b=burnt(root,ragged);
      float grey=smoothstep(3.4,2.2,distance(root,vec2(${flowerAt[0].toFixed(1)},${flowerAt[2].toFixed(1)}))),char1=b.x;
      size*=(1.-smoothstep(.25,.7,bare.y))*(1.-b.z)*(1.-grey*step(.5,ash));
      float tall=(.16+.24*lush+.20*more*more)*${ring.tall.toFixed(2)}*size*mix(1.,.20+.34*more,char1);
      vec2 lean=swayAt(root,dice,swell)*mix(1.,.35,char1)+(vec2(fract(dice*7.3),fract(more*9.1))-.5)*.85;
      float turn=dice*6.2832,wide=${ring.wide.toFixed(4)}*(.7+.7*more)*size*(1.-.80*k*k);
      vec3 side=vec3(cos(turn),0.,sin(turn)),spine=arc(lean,k,tall);
      vec3 bladeAt=vec3(root.x,hills(root)+bare.x-.012,root.y)+spine+side*position.x*wide;
      vec3 face=normalize(cross(side,normalize(arc(lean,min(1.,k+.12),tall)-arc(lean,k-.12,tall)+vec3(0.,1e-4,0.))));
      vec3 objectNormal=normalize(face*sign(face.y+1e-4)*.55+vec3(0.,.9,0.)+side*position.x*.35);
      vec3 young=mix(vec3(.105,.20,.030),vec3(.23,.30,.055),lush),dry=vec3(.46,.38,.12);
      vTint=mix(young,dry,smoothstep(.52,.80,lattice(vec3(root*.33,6.))+.35*(more-.5))*.75)*(.72+.5*fract(dice*3.7));
      vTint=mix(vTint,vTint*1.55+vec3(.05,.045,.01),swell*k*.75);
      vTint=mix(vTint,vec3(.016,.014,.015)+.03*more,char1);
      vBlade=vec4(k*(1.-char1),position.x,more,swell);
      vHot=smoothstep(.45,1.,b.y)*k*k*5.+b.y*step(.86,more)*k*1.2*(.6+.4*sin(now*5.+dice*40.));`,
    begin:'vec3 transformed=bladeAt;vPlace=bladeAt;',
    color:'diffuseColor.rgb*=vTint*mix(.20,1.25,max(vBlade.x,.25));'
  }),'meadow_grass_'+i))
  const plants=eco?1500:3400
  FLOWERS.forEach((kind,i)=>{
    const geo=flowerGeometry(kind,random),count=Math.round(plants*kind.share),seat=new Float32Array(count*4)
    for(let n=0;n<count;){
      const x=random(),z=random(),many=1+Math.floor(random()*6)
      for(let k=0;k<many&&n<count;k++,n++)seat.set([(x+(random()-.5)*.05+1)%1,(z+(random()-.5)*.05+1)%1,random(),random()],n*4)
    }
    geo.setAttribute('seat',new T.InstancedBufferAttribute(seat,4))
    geo.instanceCount=count
    meshes.push(add(geo,land.teach(new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide}),{
      key:'flower'+i,own,defines:{RING:'34.0',TALL:kind.tall.toFixed(3)},vertexHead:'attribute vec3 tone;\n'+place,...share,
      normal:`
      vec2 root=rootOf(RING);
      float dice=seat.z,more=seat.w,away=distance(root,cameraPosition.xz),swell,ragged=lattice(vec3(root*.9,4.));
      vec2 bare=dish(root,ragged);vec3 b=burnt(root,ragged);
      float size=(.8+.7*more)*smoothstep(1.,.86,edgeOf(root,RING))*smoothstep(.35,.9,away)*(1.-smoothstep(.2,.6,bare.y))*(1.-min(1.,b.x*3.))*(1.+.045*max(0.,away-5.));
      // Every kind keeps to its own patches.
      size*=smoothstep(.40,.56,lattice(vec3(root*.16,${(i*7+3).toFixed(1)}))+.22*(more-.4));
      vec2 lean=swayAt(root,dice,swell)*.9+(vec2(fract(dice*5.1),fract(more*3.7))-.5)*.5;
      float k=min(1.,position.y/TALL),turn=dice*6.2832,c=cos(turn),s=sin(turn);
      vec3 local=vec3(position.x*c-position.z*s,position.y-TALL*k,position.x*s+position.z*c);
      float tip=min(1.45,length(lean));vec2 dir=lean/max(length(lean),1e-4);
      // The head turns with the end of its stem.
      vec3 axis=vec3(dir.x*sin(tip*k),cos(tip*k),dir.y*sin(tip*k)),ax=normalize(vec3(axis.y,-axis.x,0.)+vec3(1e-4,0.,0.)),az=cross(ax,axis);
      vec3 bladeAt=vec3(root.x,hills(root)+bare.x,root.y)+(arc(lean,k,TALL)+ax*local.x+axis*local.y-az*local.z)*size;
      vec3 objectNormal=normalize(axis+.3*(ax*local.x-az*local.z)/.04);
      vTint=tone*(.85+.3*fract(more*7.));vBlade=vec4(step(TALL*.99,position.y)*.75+.1,0.,more,swell);vHot=smoothstep(.7,1.,b.y)*2.;`,
      begin:'vec3 transformed=bladeAt;vPlace=bladeAt;',color:'diffuseColor.rgb*=vTint;'
    }),'meadow_flowers_'+i))
  })
  return {breeze,sunPower,
    // Nothing alive is left once the great fire has passed.
    show(on){for(const mesh of meshes)mesh.visible=on}}
}
