import * as T from 'three'

const plain=T.Object3D.prototype.updateMatrixWorld

function visit(node,force){
  if(node.updateMatrixWorld!==plain){node.updateMatrixWorld(force);return}
  if(node.matrixAutoUpdate)node.updateMatrix()
  if(node.matrixWorldNeedsUpdate||force){
    if(node.matrixWorldAutoUpdate)node.matrixWorld.multiplyMatrices(node.parent.matrixWorld,node.matrix)
    node.matrixWorldNeedsUpdate=false
    force=true
  }
  visitChildren(node,force)
}

function visitChildren(node,force){
  for(const child of node.children){
    if(child.visible)visit(child,force)
    // Whoever shows it later finds the flag and catches up with its parents.
    else if(force)child.matrixWorldNeedsUpdate=true
  }
}

// The pools of a run keep hundreds of hidden objects in the scene. Three
// walks all of them in every frame, this scene only what can be seen.
export function skipHiddenMatrices(scene){
  scene.updateMatrixWorld=function(force){
    if(this.matrixAutoUpdate)this.updateMatrix()
    if(this.matrixWorldNeedsUpdate||force){
      this.matrixWorld.copy(this.matrix)
      this.matrixWorldNeedsUpdate=false
      force=true
    }
    visitChildren(this,!!force)
  }
}
