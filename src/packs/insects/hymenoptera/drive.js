import {bell,clamp,joint,smooth} from '../../../shared/meadow/motion.js'

// The leading spar reverses first. The rear pair follows a short distance
// beneath it when closing and is fully engaged before the launch stroke.
export const resting={sweep:0,under:0,brake:0,twist:0}

export function jointDrive(p,land,lift,weight){
  const hinge=joint(),cover=joint(),twist=joint()
  const inertia=clamp(p.span*p.span*(.76+.24*weight),.68,1.59)
  return (f,t,closed,drive)=>{
    const trail=clamp(hinge.step(closed,3120,105,inertia))
    f.sweep=smooth(.001,.998,trail)
    f.under=smooth(.003,.998,cover.step(trail,3380,101,inertia))
    f.brake=bell((t-land+.146)*7.96)+.756*bell((t-lift-.119)*6.81)
    f.twist=twist.step(f.flex*drive,4610,93,inertia)
  }
}
