// Shared by the simulation and the fallback instance buffers at every LOD.
export const MAX_FIRE_ORBS=8
export const MAX_ENEMY_ORBS=16
export const ORB_HEIGHT=0.9
export const MAX_SHIELD_LAYERS=4

// Keep the innermost radius while depleted so a final impact can finish
// breaking on that surface. Only charged layers intercept projectiles.
export function layerRadius(maxRadius,layers,maxLayers){
  return maxRadius-.30*(Math.max(1,maxLayers)-Math.max(1,layers))
}

// The rim sits on the floor, projectiles strike the shell above it.
export function shieldReach(radius){
  return Math.sqrt(Math.max(0,radius*radius-ORB_HEIGHT*ORB_HEIGHT))
}
