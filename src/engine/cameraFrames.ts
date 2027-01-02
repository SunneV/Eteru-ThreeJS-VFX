const {sin,cos,PI,tan,hypot}=Math

// Orbit uses a slant distance and an elevation angle. Rail uses a horizontal
// radius and a vertical displacement. Angles are radians except the lens FOV.
export function orbitFrame(targetY,elevation,distance,azimuth,lens=38,targetX=0){
  const radius=distance*cos(elevation)
  const eye=[targetX+radius*sin(azimuth),targetY+distance*sin(elevation),radius*cos(azimuth)]
  return {eye,aim:[targetX,targetY,0],lens,bank:0,rush:0,half:distance*tan(lens*PI/360)}
}

export function railFrame(aim,yaw,height,radius,lens){
  const eye=[aim[0]+radius*sin(yaw),aim[1]+height,aim[2]+radius*cos(yaw)]
  const result={eye,aim,lens,bank:0,half:hypot(height,radius)*tan(lens*PI/360),rush:0}
  return result as typeof result & {fitLens?:number}
}

// Adjust only the new frame. Storyboard and external consumers can keep
// earlier frames or inspect the original aim reference after another seek.
export function setFrameMotion(frame,bank=0,rush=0){
  frame.bank=bank
  frame.rush=rush
  return frame
}
