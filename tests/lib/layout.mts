// LinkeDOM doesn't perform layout. The fixture keeps the same mutable box for
// repeated reads so tests can model a viewport resize between animation frames.
export function mockRect(left:number,top:number,width:number,height:number):DOMRect {
  return {
    left,top,width,height,
    get x(){return this.left},
    get y(){return this.top},
    get right(){return this.left+this.width},
    get bottom(){return this.top+this.height},
    toJSON(){return {x:this.x,y:this.y,width:this.width,height:this.height}}
  }
}
