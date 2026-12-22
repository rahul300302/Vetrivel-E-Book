// Project a flexible sheet from its gutter outwards. Each strip has a
// different tangent, so the free edge lifts before the rest of the page.
export function turn(stage:HTMLElement, incoming:HTMLElement[], forward:boolean, signal:AbortSignal) {
  const spread=incoming.length===2;
  const old=Array.from(stage.children);
  const near=spread && forward ? 1 : 0;
  const far=spread ? 1-near : 0;
  const outgoing=old[near];
  const arriving=incoming[far];
  const front=outgoing.querySelector('canvas');
  const back=arriving.querySelector('canvas');
  if(!front || !back)return;
  const sheet=document.createElement('canvas');
  const context=sheet.getContext('2d');
  if(!context)return;
  const width=stage.clientWidth/incoming.length;
  const height=stage.clientHeight;
  const density=Math.min(devicePixelRatio,1.5,1200/height);
  const gutter=spread ? width : 0;
  const direction=spread && !forward ? -1 : 1;
  const segments=48;
  const slice=width/segments;
  sheet.width=Math.ceil(stage.clientWidth*density);
  sheet.height=Math.ceil(height*1.4*density);
  sheet.className='turning-paper';
  sheet.setAttribute('aria-hidden','true');
  context.scale(density,density);
  // For one page, reveal the following sheet or return the previous one.
  if(spread || forward)outgoing.replaceWith(incoming[near]);
  stage.append(sheet);

  return new Promise<void>(resolve=>{
    let frame=0;
    const finish=()=>{
      cancelAnimationFrame(frame);
      signal.removeEventListener('abort',finish);
      sheet.remove();
      resolve();
    };
    signal.addEventListener('abort',finish,{once:true});
    const start=performance.now();
    function draw(now:number) {
      const time=Math.min(1,Math.max(0,(now-start)/(spread?670:490)));
      // A smooth, reversible half turn. In single-page mode the other
      // half is beyond the left edge of the visible book.
      const easing=time*time*(3-2*time);
      const progress=spread ? easing : (forward?easing:1-easing)*.62;
      const bend=Math.sin(progress*Math.PI);
      const theta=progress*Math.PI;
      const ctx=context!;
      ctx.clearRect(0,0,width*incoming.length,height*1.4);
      let x=0,z=0;
      for(let i=0;i<segments;i++){
        const t=(i+.5)/segments;
        const angle=theta+bend*(t-.5)*1.18;
        const cos=Math.cos(angle);
        const left=gutter+direction*x/(1-z/(width*9));
        x+=slice*cos;
        z+=slice*Math.sin(angle);
        const scale=1/(1-z/(width*9));
        const right=gutter+direction*x*scale;
        const image=cos>0?front!:back!;
        const index=direction*cos>0?i:segments-i-1;
        const dx=Math.min(left,right),dy=height*(.7-scale*.5);
        const dw=Math.abs(right-left)+.8,dh=height*scale;
        ctx.drawImage(image,image.width*index/segments,0,image.width/segments,image.height,dx,dy,dw,dh);
        ctx.fillStyle='rgba(40,23,9,'+((1-Math.abs(cos))*.29)+')';
        ctx.fillRect(dx,dy,dw,dh);
      }
      if(time===1)finish();
      else frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  });
}
