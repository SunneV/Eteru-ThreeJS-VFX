import {route} from '../../../shared/meadow/motion.js'
import {water,end} from '../hornet/score.js'
import {perchStart,walkLength} from '../hornet/motion.js'
import {contact,timetable} from './scores.js'

function guide({land,lift},arrival,flight,unwind=0){
  return route([
    [0,-5.3,1.92,-17,1.18],[.41,-4.52,2.1,-13,1.18],...arrival,
    [land,perchStart,2.691,-1.171,.028],[lift,perchStart+walkLength,2.631,-1.14,.043],
    ...flight,
    [11.77,2.19,3.85,-1.94,11.903-unwind],[12.41,5.74,4.72,-12,11.213-unwind],[end,7.51,5.32,-18,11.143-unwind]
  ])
}

// The predator holds station facing the viewer and drops almost vertically.
// It leaves the pond on a much steeper line than the lighter wasps.
export function asianhornet(p,mass){
  const k=p.path,z=(p.layout-1)*.152,level=water+p.size*(.991-.063*mass)
  const [inside,outside]=contact.asianhornet
  return guide(timetable.asianhornet,[
    [1.052,-2.16*k,4.02,-4.23,1.063],[1.345,-1.47,3.239,-1.491,.76],
    [1.557,-1.413,3.121,-1.236,.163]
  ],[
    // Clear the rising reed tip before rolling to face the pool.
    [4.326,.054,3.634,-.163,1.408],[4.721,-.603*k,3.929,.379,2.168],
    [5.126,-.836*k,3.643,.331,1.407],[5.477,-.782,3.817+z,.422,.886],
    [5.942,-.656,3.664,.486,.837],[6.2,-.53,2.699,.238,.329],
    [inside.start,-.228,level,.014,-.08],[outside.end,.408,level+.049,-.039,.089],
    [7.373,.871,3.389,.27,.754],[7.841,1.289*k,3.96,.68,1.771],
    [8.44,.494,3.488+z,1.009,2.974],[9.071,-.76*k,3.116,.771,3.746],
    [9.58,-1.144,3.291,.213,4.912],[10.16,-.577,3.179,-.166,6.182],
    [10.742,.236,2.872,.551,7.214],[11.306,1.273*k,3.342,.199,6.145],
    [11.614,1.76,3.698,-1.037,5.761]
  ],2*Math.PI)
}

export function yellowjacket(p,mass){
  const k=p.path,z=(p.layout-1)*.17,level=water+p.size*(.963-.065*mass)
  const [first,second]=contact.yellowjacket
  return guide(timetable.yellowjacket,[
    [.98,-2.08*k,3.76,-3.56,1.121],[1.265,-1.734,3.451,-1.678,.96],
    [1.584,-1.713,3.36,-1.376,.116],[1.893,-1.371,2.864,-1.178,.184]
  ],[
    [4.174,.314,3.286,-.093,1.373],[4.502,.02,3.82,.122,2.886],
    [4.879,-.937*k,3.443,.004,3.248],[5.22,-1.644*k,3.744,-.637,5.319],
    [5.52,-1.393*k,3.246+z,-.281,6.936],[5.939,-1.081*k,2.496,-.091,6.419],
    [first.start,-.491,level,.096,6.48],[first.end,-.138,level+.042,.142,6.557],
    [6.666,.236,level+.272,.184,6.23],[second.start,.602,level+.021,.153,6.151],
    [second.end,1.035,level+.103,.194,6.517],[7.357,1.198*k,2.863,.617,7.698],
    [7.862,.783*k,3.619,.721,9.107],[8.276,.098,3.212,.621,8.739],
    [8.714,-.412,3.357,1.007,9.578],[9.258,-1.137*k,3.072+z,.234,10.837],
    [9.742,-1.196*k,3.39,-.578,12.254],[10.173,-.276,2.82,-.166,13.479],
    [10.618,.237,3.246,.463,13.099],[11.15,1.062*k,3.676,.178,12.079]
  ])
}

// Longer tarsi can reach the water with the thorax higher above it.
// The two feet trace different radii on the same shallow curve.
export function paperwasp(p,mass){
  const k=p.path,z=(p.layout-1)*.192,level=water+p.size*(1.34-.078*mass)
  const [inside,outside]=contact.paperwasp
  return guide(timetable.paperwasp,[
    [.926,-2.151*k,3.877,-3.95,1.061],[1.174,-1.762,3.448,-1.765,.581],
    [1.425,-1.45,3.106,-1.242,.119]
  ],[
    [4.802,.033,3.648,-.29,1.633],[5.329,-.762*k,3.668,.33,3.321],
    [5.752,-1.442*k,3.531,-.104,4.947],[6.157,-1.257,3.16+z,-.51,6.542],
    [6.59,-.988,2.726,-.411,6.999],[inside.start,-.297,level,-.156,6.917],
    [7.515,.251,level+.027,.248,6.543],[inside.end,.773,level+.068,.302,6.233],
    [outside.end,1.15,level+.147,.231,6.044],[8.569,1.351*k,3.472,.581,7.537],
    [8.986,.857*k,3.644,.91,9.051],[9.44,-.682,3.136+z,.836,9.827],
    [9.88,-1.312*k,3.214,.073,10.913],[10.36,-.772,3.266,-.232,12.693],
    [10.74,.117,2.974,.621,13.448],[11.297,1.059,3.489,.229,12.253]
  ])
}
