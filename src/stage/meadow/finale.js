import * as T from 'three'
import {lcg} from '../../core/rng.js'
import {smooth} from '../stageProgress.js'
import {rockGeometry} from '../ruin.js'
import {bumped} from './land.js'

// The last flower stands in the ash. When the butterfly has settled, the first
// green comes back around it.
export function createFinale(group,land,{at,seed,greenAt}){
  const random=lcg(seed+61),root=new T.Group(),[X,,Z]=at,matrix=new T.Matrix4(),q=new T.Quaternion(),axis=new T.Vector3(),place=new T.Vector3(),size=new T.Vector3()
  root.position.set(X,0,Z)
  root.name='finale_bed'
  group.add(root)
  const stone=new T.MeshStandardMaterial({color:0x585257,roughness:.95,flatShading:true}),dust=new T.MeshStandardMaterial({color:0x767178,roughness:1})
  const geo=new T.PlaneGeometry(4.4,4.4,96,96).rotateX(-Math.PI/2),p=geo.attributes.position,color=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z),ripple=.020*Math.sin(x*9+2.2*Math.sin(z*4.1))*Math.sin(z*7.3+1.3*Math.sin(x*5.2)),grain=.010*random()
    p.setY(i,.012+smooth(d/.3)*(.035+ripple+grain)+.05*Math.exp(-(((d-.62)/.3)**2))*(.5+.5*Math.sin(Math.atan2(z,x)*3+1))-.16*smooth((d-1.35)/.8))
    const shade=.62+.30*(ripple+.02)/.04+.35*random()*.5
    color.set([shade,shade*.985,shade*1.03],i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(color,3))
  geo.computeVertexNormals()
  dust.vertexColors=true
  land.teach(dust,{key:'bed',vertexHead:'varying vec3 vPlace;varying vec2 vBed;\n',begin:'vec3 transformed=position;vPlace=(modelMatrix*vec4(position,1.)).xyz;vBed=position.xz;',
    fragmentHead:'varying vec3 vPlace;varying vec2 vBed;float bedHigh;vec3 bedSun;\n',
    color:`{
      vec2 p=vBed;float d=length(p),flake=strata(vec3(p*9.,3.)),grit=lattice(vec3(p*70.,2.)),fine=lattice(vec3(p*190.,7.));
      vec2 crack=fissure(p*3.7+.55*vec2(lattice(vec3(p*3.1,9.)),lattice(vec3(p*3.1,19.)))+.10*vec2(lattice(vec3(p*17.,4.)),lattice(vec3(p*17.,14.))));
      float gap=(1.-smoothstep(.0,.055,crack.x))*smoothstep(1.5,.5,d),life=smoothstep(.95,.10,d+.35*(flake-.5));
      vec3 ashen=mix(vec3(.17,.155,.15),vec3(.46,.43,.42),smoothstep(.25,.8,flake))*(.66+.5*grit)*(.8+.4*fine);
      vec3 earth=mix(vec3(.055,.038,.024),vec3(.17,.12,.075),flake)*(.6+.8*grit);
      vec3 c=mix(ashen,earth,smoothstep(.35,.7,life+.25*(crack.y-.5)))*(1.-.72*gap);
      c=mix(c,vec3(.055,.115,.022)*(.45+1.1*grit)*(.7+.6*fine),.82*smoothstep(.48,.62,strata(vec3(p*5.,11.))+.22*life)*smoothstep(0.,1.,(now-${(greenAt-.6).toFixed(2)})/3.4-d*1.1)*life);
      diffuseColor.rgb=c;
      bedHigh=.006*flake+.0042*grit+.0022*fine-.012*gap;
      // A spot of sun through moving cloud.
      float pool=smoothstep(1.05,.20,length(p-vec2(-.05,-.02))+.28*(strata(vec3(p*1.7,now*.12))-.5));
      bedSun=c*vec3(1.,.74,.46)*pool*1.3;
    }`,emissive:'totalEmissiveRadiance+=bedSun;',bump:bumped('bedHigh','1.4')})
  root.add(new T.Mesh(geo,dust))
  const crumbs=new T.InstancedMesh(rockGeometry(12,7),stone,340)
  for(let i=0;i<crumbs.count;i++){
    const a=random()*6.2832,r=.10+1.15*random()**.8,s=.004+.022*random()**3
    q.setFromAxisAngle(axis.set(random()-.5,random()-.5,random()-.5).normalize(),random()*6)
    crumbs.setMatrixAt(i,matrix.compose(place.set(Math.cos(a)*r,.03+.02*random(),Math.sin(a)*r),q,size.set(s*1.3,s,s)))
  }
  root.add(crumbs)
  const rock=new T.Mesh(rockGeometry(27,10),stone)
  rock.name='finale_charred_rock'
  rock.position.set(.52,.05,-.16)
  rock.scale.set(.30,.21,.24)
  rock.rotation.set(.15,.6,-.12)
  root.add(rock)
  // Shoots: three narrow leaves each, growing one after another.
  const position=[],index=[]
  for(let k=0;k<3;k++){
    const a=k*2.094,c=Math.cos(a),s=Math.sin(a),n=position.length/3
    for(let j=0;j<=3;j++){const v=j/3,w=.09*(1-v*v)+.004,r=.42*v*v;position.push(c*r-s*w,v,s*r+c*w,c*r+s*w,v,s*r-c*w);if(j<3)index.push(n+j*2,n+j*2+1,n+j*2+2,n+j*2+2,n+j*2+1,n+j*2+3)}
  }
  const leaf=new T.BufferGeometry()
  leaf.setAttribute('position',new T.Float32BufferAttribute(position,3))
  leaf.setIndex(index)
  leaf.computeVertexNormals()
  const shoots=new T.InstancedMesh(leaf,new T.MeshLambertMaterial({color:0x7fae34,emissive:0x4c7a14,emissiveIntensity:.34,side:T.DoubleSide}),320)
  const spots=Array.from({length:shoots.count},()=>{const a=random()*6.2832,r=.07+1.0*random()**1.25;return {x:Math.cos(a)*r,z:Math.sin(a)*r,turn:random()*6,tall:.016+.050*random()**1.6,late:r*2.1+random()*.9}})
  shoots.name='finale_shoots'
  shoots.frustumCulled=false
  root.add(shoots)
  let last=-1
  return {root,update(t,ash){
    root.visible=ash>.5
    const age=Math.max(0,Math.min(9,t-greenAt))
    shoots.visible=root.visible&&age>0
    if(!shoots.visible||age===last)return
    last=age
    spots.forEach((s,i)=>{
      const k=smooth((age-s.late)/1.5),h=s.tall*k*(1+.12*Math.sin(Math.min(1,k)*Math.PI))
      q.setFromAxisAngle(axis.set(0,1,0),s.turn)
      shoots.setMatrixAt(i,matrix.compose(place.set(s.x,.03,s.z),q,size.set(h*(.4+.6*k),h,h*(.4+.6*k))))
    })
    shoots.instanceMatrix.needsUpdate=true
  }}
}
