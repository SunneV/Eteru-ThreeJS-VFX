// The renderer has this many lamps for a scene.
export const LAMPS=6
// How much of a lamp reaches the ground under it.
export const onGround=l=>l?(l.intensity??4)/Math.max(1,(l.position?.[1]??0)**2):0
// When more of them burn than that, those stay that light the ground most: a
// wall of far flags does not put out the fire that burns down here.
export const mostLight=lights=>lights.length>LAMPS?[...lights].sort((a,b)=>onGround(b)-onGround(a)).slice(0,LAMPS):lights
