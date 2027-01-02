import {model} from '../../model.js'
import {buildGeometry} from '../../../../core/geometry/attributes.js'

// Short recurved setae grow on the cheek lobes. Their bases follow
// the same ellipsoids as the glossy parts of the worker's head.
function pile(d,side){
  const count=d.pick(238,81,18),position=[],normal=[]
  for(let i=0;i<count;i++){
    const a=2.39996*i,b=(i+.5)/count
    const y=.364+.631*b,x=Math.sqrt(1-y*y)*Math.cos(a),z=Math.sqrt(1-y*y)*Math.sin(a)
    const u=.632+x*.303,v=.061+y*.266,w=side*(.157+z*.213)
    const l=.017+.029*(1+Math.sin(7.112*i))*.5
    position.push(u-.004,v-.011,w,u+.004,v-.011,w,u+(x-.631)*l,v+y*l,w+side*z*l)
    for(let k=0;k<3;k++)normal.push(x,y,side*z)
  }
  return buildGeometry({position:[position,3],normal:[normal,3]})
}

function head(m,d,s){
  const path=(n,points,w,k?)=>m.line(n,points.map(([x,y,z])=>[x,y,s*z]),w,k)
  m.oval(5,[.632,.061,.157*s],[.303,.266,.213],0,0,d.pick(29,17,11))
  m.add(6,pile(d,s))
  m.oval(7,[.753,.042,.343*s],[.089,.091,.052],.148,.259*s,d.pick(25,15,9))
  path(8,[[.492,.123,.234],[.411,.172,.31],[.371,.197,.34]],q=>.034-.031*q)
  path(8,[[.739,.215,.134],[.823,.178,.116],[.889,.108,.107]],q=>.037-.013*q)
  // Scape, elbow, funiculus and club are separate from the cutting mandible.
  m.oval(9,[.826,.144,.143*s],[.049,.054,.051])
  path(10,[[.826,.146,.152],[.929,.264,.344],[1.139,.346,.539]],q=>.028-.011*q)
  m.oval(10,[1.139,.346,.539*s],[.028,.029,.026])
  path(11,[[1.139,.346,.539],[1.324,.286,.601],[1.58,.149,.637],
    [1.731,.038,.594]],q=>.017+.004*Math.cos(q*59.)+.006*q**4,d.pick(64,39,19))
  path(s>0?14:12,[[.843,-.048,.159],[.961,-.091,.139],[1.049,-.129,.087],
    [1.078,-.148,0]],q=>.087-.075*q,d.pick(21,13,7))
  for(let j=0;j<5;j++){
    const x=.959+.023*j,z=.138-.014*j
    path(s>0?14:12,[[x,-.096-.009*j,z],[x+.026,-.125-.008*j,z-.09+.006*j]],q=>.031-.028*q,5)
  }
  path(13,[[.834,-.118,.11],[.91,-.181,.097],[.94,-.183,.062]],q=>.019-.01*q)
}

export function anatomy(d){
  const m=model(d)
  m.hull(0,[[-.468,-.025,.068,.071,.04],[-.373,.019,.167,.155,.137],
    [-.167,.009,.139,.147,.13],[.026,.03,.183,.182,.162],
    [.183,.043,.202,.191,.179],[.316,.012,.123,.11,.125],[.41,.006,.062,.088,.071]])
  m.oval(1,[-.455,-.013,0],[.147,.094,.084],.23)
  m.oval(1,[-.649,.011,0],[.127,.106,.127],-.131)
  m.hull(2,[[-1.535,-.138,.009,.013,.012],[-1.461,-.068,.151,.137,.121],
    [-1.307,.016,.274,.224,.205],[-1.131,.024,.319,.284,.257],[-.958,.06,.298,.253,.251],
    [-.803,.043,.193,.151,.164],[-.704,.006,.064,.071,.063]])
  m.hull(5,[[.372,.007,.109,.13,.106],[.519,.057,.276,.23,.197],
    [.776,.027,.293,.218,.193],[.916,-.014,.204,.149,.104]])
  for(const s of [-1,1]){
    for(const [x,y,z,length] of [[.188,.141,.129,.184],[.002,.154,.119,.084],[-.29,.129,.109,.157]]){
      m.line(3,[[x,y,z*s],[x-.025,y+length*.66,(z+.062)*s],[x-.109,y+length,(z+.098)*s]],
        u=>.057*(1-u)+.005,11)
    }
    for(let row=0;row<3;row++){
      const x=.281-.277*row
      m.oval(4,[x,-.086,s*.106],[.084,.071,.079])
    }
    head(m,d,s)
  }
  return m.finish()
}
