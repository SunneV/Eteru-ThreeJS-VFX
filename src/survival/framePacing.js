// Frame pacing as the display delivers it. The gaps between the timestamps
// of animation frames are the frames the player gets, whatever the arena
// does with its own clock. Buffers are fixed, so a frame costs one write.
const FRAMES=1024,WINDOW=1000
export const COLUMNS=66,STEP=80

// A phone with a display of 120 Hz wavers between one and two refreshes a
// frame, runs hot and then slows down for good. Even steps at no less than
// the given rate feel smoother and leave the arena a reserve for hard moments.
export function createCadence(rate=60){
  let last=0,drawn=0,refresh=0,shorter=0
  function due(now){
    const gap=now-last
    last=now
    // The shortest usual gap is the refresh. One odd timestamp proves nothing,
    // and the estimate may grow again when the display slows down.
    if(gap>1&&gap<250){
      shorter=gap<refresh*.94?shorter+1:0
      if(!refresh||shorter>3)refresh=gap
      else if(!shorter)refresh=Math.min(gap,refresh+.02)
    }
    const skip=refresh?Math.max(1,Math.floor(1000/rate/refresh+.06)):1
    if(skip>1&&now-drawn<(skip-.5)*refresh)return false
    drawn=now
    return true
  }
  return {due}
}

export function createFramePacing(){
  const gaps=new Float32Array(FRAMES),columns=new Float32Array(COLUMNS)
  let last=0,count=0,cursor=0,worst=0,filled=0
  // Returns true when a column of the graph is complete.
  function push(now){
    const gap=now-last
    if(!last||!(gap>0)){
      last=now
      return false
    }
    last=now
    gaps[count++%FRAMES]=gap
    // A column keeps its slowest frame. A long freeze takes as many columns
    // as it lasted, so the graph stays true to time.
    worst=Math.max(worst,gap)
    filled+=gap
    if(filled<STEP)return false
    for(let n=Math.min(COLUMNS,Math.floor(filled/STEP));n>0;n--)columns[cursor++%COLUMNS]=worst
    filled%=STEP
    worst=0
    return true
  }
  // Rates over the last second, always with at least the newest frame.
  function read(out){
    let time=0,frames=0
    const known=Math.min(count,FRAMES)
    while(frames<known&&(!frames||time+gaps[(count-1-frames)%FRAMES]<=WINDOW))time+=gaps[(count-1-frames++)%FRAMES]
    out.fps=time?frames*1000/time:0
    out.ms=frames?time/frames:0
    out.time=time
    return out
  }
  // Slowest frame of a column, 0 being the oldest one.
  const column=n=>columns[(cursor+n)%COLUMNS]
  function rest(){last=0}
  function clear(){
    last=count=cursor=worst=filled=0
    columns.fill(0)
  }
  return {push,read,column,rest,clear}
}
