import {Quaternion,Vector3} from 'three'

// Snapshot only the moving parts of the floating rig. The root translation
// comes from the next approach, so a change of guard never holds up a dash.
export function recoveryPose(skeleton,dummy){
  const {root,frame,sockets,hilt}=skeleton
  const exit=root.position.clone()
  const rotation=root.quaternion.clone()
  const pivots=[frame.torsoPivot,frame.headPivot].map(node=>({
    node,position:node.position.clone(),rotation:node.quaternion.clone(),scale:node.scale.clone()
  }))
  const hands=[[dummy.handLNode,sockets.hand_L],[dummy.handRNode,sockets.hand_R]].map(([node,socket])=>({
    node,socket,position:node.position.clone()
  }))
  const point=new Vector3(),inverse=new Quaternion(),current=new Quaternion()
  const localHilt=root.getWorldQuaternion(new Quaternion()).invert().multiply(hilt.getWorldQuaternion(current))
  return {
    bind(){exit.sub(root.position)},
    apply(weight){
      root.position.addScaledVector(exit,weight)
      root.quaternion.slerp(rotation,weight)
      for(const p of pivots){
        p.node.position.lerp(p.position,weight)
        p.node.quaternion.slerp(p.rotation,weight)
        p.node.scale.lerp(p.scale,weight)
      }
      root.updateMatrixWorld(true)
      // Both the rendered hand and its physical grip must follow the same
      // arc. Interpolate the weapon in actor space to avoid inherited spins.
      root.getWorldQuaternion(inverse).invert()
      hilt.getWorldQuaternion(current).premultiply(inverse).slerp(localHilt,weight)
      current.premultiply(inverse.invert())
      for(const hand of hands){
        hand.node.position.lerp(hand.position,weight)
        root.localToWorld(point.copy(hand.node.position))
        hand.socket.position.copy(hand.socket.parent.worldToLocal(point))
      }
      hilt.quaternion.copy(current).premultiply(hilt.parent.getWorldQuaternion(inverse).invert())
      root.updateMatrixWorld(true)
    }
  }
}
